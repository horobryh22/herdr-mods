import { test } from "node:test";
import assert from "node:assert/strict";
import { agentTree, repoHeads, topStatus } from "../side-tree/mods/side-tree/tree.js";

const agent = (address, space, status, extra = {}) => ({ address, space, status, tab_index: 0, seq: 0, ...extra });

test("helpers nest under their parent and never show at the top", () => {
  const list = [agent("t1", "s1", "working"), agent("t2", "s1", "idle", { seq: 1 })];
  const terms = [
    { address: "t3", parent: "t1", state: "live", status: "working" },
    { address: "t4", parent: "t3", state: "live", status: "error" },
    { address: "t5", parent: "t1", state: "exited", status: "done" },
  ];
  const { bySpace } = agentTree(list, terms);
  const items = bySpace.get("s1");
  assert.deepEqual(items.map((i) => i.agent.address), ["t1", "t2"]);
  assert.deepEqual(items[0].helpers.map((h) => [h.terminal.address, h.lines.join(""), h.status]), [["t3", "└", "working"], ["t4", "└", "blocked"]]);
  assert.equal(items[0].state, "blocked");
});

test("an agent that is itself a helper (has a pane) shows only under its parent", () => {
  const list = [agent("t1", "s1", "idle"), agent("t2", "s1", "working")];
  const { bySpace } = agentTree(list, [{ address: "t2", parent: "t1", state: "live", status: "working" }]);
  assert.deepEqual(bySpace.get("s1").map((i) => i.agent.address), ["t1"]);
  assert.equal(bySpace.get("s1")[0].helpers[0].status, "working");
});

test("parent loops do not recurse forever", () => {
  const list = [agent("t1", "s1", "idle")];
  const terms = [{ address: "t2", parent: "t1", state: "live" }, { address: "t1", parent: "t2", state: "live" }];
  assert.equal(agentTree(list, terms).bySpace.get("s1")[0].helpers.length, 1);
});

test("repo headings open each run of one repo; worktrees and non-git spaces get none", () => {
  const g = (repo, linked = false) => ({ repo, name: repo, linked });
  const rows = [
    { w: { id: "a" }, g: g("r1"), tree: false },
    { w: { id: "b" }, g: g("r1", true), tree: true },
    { w: { id: "c" }, g: g("r2", true), tree: false },
    { w: { id: "d" }, g: null, tree: false },
    { w: { id: "e" }, g: g("r2"), tree: false },
  ];
  assert.deepEqual([...repoHeads(rows)], ["a", "c", "e"]);
});

test("top status picks the most urgent", () => {
  assert.equal(topStatus(["idle", "working", "done"]), "done");
  assert.equal(topStatus([]), null);
});

test("agents keep model order (no reshuffle by seq)", () => {
  const list = [agent("t1", "s1", "idle", { seq: 5 }), agent("t2", "s1", "idle", { seq: 9 })];
  assert.deepEqual(agentTree(list, []).bySpace.get("s1").map((i) => i.agent.address), ["t1", "t2"]);
});

test("the same repo path on two machines is two groups", () => {
  const g = { repo: "r", name: "r", linked: false };
  const rows = [{ w: { id: "a", machine: null }, g, tree: false }, { w: { id: "b", machine: "mini" }, g, tree: false }];
  assert.deepEqual([...repoHeads(rows)], ["a", "b"]);
});

test("branch line shows only what the name does not say", async () => {
  const { branchOf } = await import("../side-tree/mods/side-tree/tree.js");
  assert.equal(branchOf({ w: { name: "fix" }, g: { branch: "fix" } }), null);
  assert.equal(branchOf({ w: { name: "api" }, g: { branch: "main" } }), null); // the gray folder says it
  assert.equal(branchOf({ w: { name: "api" }, g: { branch: "feature/x" } }), "feature/x");
  assert.equal(branchOf({ w: { name: "~" }, g: null }), null);
});

test("branch line: detached HEAD and emoji names", async () => {
  const { branchOf } = await import("../side-tree/mods/side-tree/tree.js");
  assert.equal(branchOf({ w: { name: "x" }, g: { branch: null } }), "detached");
  assert.equal(branchOf({ w: { name: "🚀 fix" }, g: { branch: "fix" } }), null);
});

test("helperStatus maps terminal words and prefers the agent report", async () => {
  const { helperStatus } = await import("../side-tree/mods/side-tree/tree.js");
  const listed = new Map([["t9", "working"]]);
  assert.equal(helperStatus({ address: "t1", status: "error" }, listed), "blocked");
  assert.equal(helperStatus({ address: "t1", status: "done" }, listed), "idle");
  assert.equal(helperStatus({ address: "t9", status: "idle" }, listed), "working");
});

test("agent state ignores a done helper and picks up a blocked grandchild", () => {
  const list = [agent("t1", "s1", "working")];
  const done = agentTree(list, [{ address: "t2", parent: "t1", state: "live", status: "done" }]);
  assert.equal(done.bySpace.get("s1")[0].state, "working");
  const deep = agentTree(list, [
    { address: "t2", parent: "t1", state: "live", status: "working" },
    { address: "t3", parent: "t2", state: "live", status: "error" },
  ]);
  assert.equal(deep.bySpace.get("s1")[0].state, "blocked");
});

test("worktree repos are per machine", () => {
  const g = (linked) => ({ repo: "r", name: "r", linked });
  const rows = [{ w: { id: "a", machine: "mini" }, g: g(true), tree: true }];
});

test("row label: a git space nobody named shows its branch, never the repo's name", async () => {
  const { rowLabel } = await import("../side-tree/mods/side-tree/tree.js");
  const wt = { linked: true, branch: "feature/x" };
  assert.equal(rowLabel({ name: "shop", named: false }, wt), "feature/x");
  assert.equal(rowLabel({ name: "shop-bisect", named: false }, { linked: true, branch: "(detached)" }), "shop-bisect");
  assert.equal(rowLabel({ name: "review", named: true }, wt), "review");
  assert.equal(rowLabel({ name: "shop", named: false }, { linked: false, branch: "master" }), "master");
  assert.equal(rowLabel({ name: "seo-tests", named: true }, { linked: false, branch: "master" }), "seo-tests");
  assert.equal(rowLabel({ name: "~", named: false }, null), "~");
});

test("branch line: git's (detached) reads as detached", async () => {
  const { branchOf } = await import("../side-tree/mods/side-tree/tree.js");
  assert.equal(branchOf({ w: { name: "x" }, g: { branch: "(detached)" } }), "detached");
  assert.equal(branchOf({ w: { name: "detached" }, g: { branch: "(detached)" } }), null);
});

test("a No repo heading opens each run of non-git spaces once the machine shows a repo", async () => {
  const { otherHeads } = await import("../side-tree/mods/side-tree/tree.js");
  const r = (id, repo, machine = null) => ({ w: { id, machine }, g: repo ? { repo } : null, tree: false });
  const rows = [r("home", null), r("a", "x"), r("b", null), r("c", null), r("d", "y"), r("e", null), r("f", null, "box"), r("g", "z", "box"), r("h", null, "box")];
  assert.deepEqual([...otherHeads(rows)], ["home", "b", "e", "f", "h"]);
  assert.deepEqual([...otherHeads([r("a", "x"), r("k", null, "lab")])], []); // lab shows no repo
  assert.deepEqual([...otherHeads([r("k", null), r("l", null)])], []); // no repos at all: no heading
  // Machines are drawn apart: the row above on screen is the last one of the same machine.
  assert.deepEqual([...otherHeads([r("a", "x"), r("m", "y", "box"), r("b", null)])], ["b"]);
});

test("a row whose git check is still pending gets no No repo heading", async () => {
  const { otherHeads } = await import("../side-tree/mods/side-tree/tree.js");
  const rows = [{ w: { id: "a" }, g: { repo: "x" } }, { w: { id: "p" }, g: null, nogit: false }, { w: { id: "n" }, g: null, nogit: true }];
  assert.deepEqual([...otherHeads(rows)], ["n"]);
  assert.deepEqual([...otherHeads([rows[0], rows[1]])], []);
});

test("a branch literally named detached is a branch", async () => {
  const { rowLabel, branchOf } = await import("../side-tree/mods/side-tree/tree.js");
  assert.equal(rowLabel({ name: "shop", named: false }, { linked: true, branch: "detached" }), "detached");
  assert.equal(branchOf({ w: { name: "api" }, g: { branch: "detached" } }), "detached");
});

test("guide line: rows in a heading's block, per machine; pending and repo-less machines stay out", async () => {
  const { guidedRows, repoHeads, otherHeads } = await import("../side-tree/mods/side-tree/tree.js");
  const r = (id, repo, machine = null, nogit = true) => ({ w: { id, machine }, g: repo ? { repo } : null, nogit, tree: false });
  const rows = [r("a", "x"), r("b", "x"), r("p", null, null, false), r("n", null), r("m", null), r("k", null, "box")];
  const guided = guidedRows(rows, repoHeads(rows), otherHeads(rows));
  assert.deepEqual([...guided], ["a", "b", "n", "m"]); // p pending, box has no repo
});

test("labels: unnamed rows of one repo on one branch get numbered; named and other repos don't", async () => {
  const { labelsFor } = await import("../side-tree/mods/side-tree/tree.js");
  const r = (id, name, repo, branch, named = false) => ({ w: { id, name, named, machine: null }, g: repo ? { repo, branch, linked: false } : null });
  const labels = labelsFor([r("a", "shop", "s", "master"), r("b", "shop 2", "s", "master"), r("c", "review", "s", "master", true), r("d", "api", "a", "master"), r("e", "~", null)]);
  assert.deepEqual([...labels.values()], ["master", "master 2", "review", "master", "~"]);
});

test("space kind and project label", async () => {
  const { spaceKind, repoLabel } = await import("../side-tree/mods/side-tree/tree.js");
  assert.equal(spaceKind(null), "plain");
  assert.equal(spaceKind({ linked: false }), "main");
  assert.equal(spaceKind({ linked: true }), "worktree");
  assert.equal(repoLabel({ repo: "k", name: "shop" }, {}), "shop");
  assert.equal(repoLabel({ repo: "k", name: "shop" }, { k: "Shop" }), "Shop");
});

test("an agent outside its space's repo names its own folder", async () => {
  const { strayFolder } = await import("../side-tree/mods/side-tree/tree.js");
  const g = { top: "/Users/me/dev/shop" };
  assert.equal(strayFolder("/Users/me/dev/shop", g), null);
  assert.equal(strayFolder("/Users/me/dev/shop/src/", g), null);
  assert.equal(strayFolder("/Users/me/dev/shop-api", g), "shop-api");
  assert.equal(strayFolder("/Users/me", g), "~");
  assert.equal(strayFolder("/home/me/", g), "~");
  assert.equal(strayFolder("/", g), "/");
  assert.equal(strayFolder(null, g), null);
  assert.equal(strayFolder("/Users/me", null), null);
});
