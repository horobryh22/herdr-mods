import { test } from "node:test";
import assert from "node:assert/strict";
import { orderGroups, holdOrder } from "../side-tree/mods/side-tree/tree.js";

// a: repo main + worktree a2; b: lone space; c: repo main + worktree c2; d: lone space
const rows = [["a", false], ["a2", true], ["b", false], ["c", false], ["c2", true], ["d", false]].map(([id, tree]) => ({ w: { id }, tree }));
const ids = (list) => list.map((r) => r.w.id);
const states = { a: "working", a2: null, b: "idle", c: null, c2: "blocked", d: "done" };
const stateOf = (id) => states[id] ?? null;

test("manual keeps the order", () => {
  const { rows: out, raised } = orderGroups(rows, stateOf, "manual");
  assert.deepEqual(ids(out), ["a", "a2", "b", "c", "c2", "d"]);
  assert.equal(raised.size, 0);
});

test("attention moves only groups with a blocked agent, worktrees with their repo", () => {
  const { rows: out, raised } = orderGroups(rows, stateOf, "attention");
  assert.deepEqual(ids(out), ["c", "c2", "a", "a2", "b", "d"]);
  assert.deepEqual([...raised], ["c"]);
});

test("status orders blocked, done, working, idle, then no agents, ties in given order", () => {
  const more = [...rows, { w: { id: "e" }, tree: false }];
  const { rows: out } = orderGroups(more, (id) => ({ ...states, e: "idle" })[id] ?? null, "status");
  assert.deepEqual(ids(out), ["c", "c2", "d", "a", "a2", "b", "e"]);
});

test("a blocked group already on top is not marked as raised", () => {
  const { raised } = orderGroups(rows, (id) => (id === "a" ? "blocked" : null), "attention");
  assert.equal(raised.size, 0);
});

test("holding keeps the last drawn order and puts new rows last", () => {
  const now = [{ w: { id: "x" } }, { w: { id: "a" } }, { w: { id: "b" } }];
  assert.deepEqual(ids(holdOrder(now, ["b", "a"])), ["b", "a", "x"]);
});
