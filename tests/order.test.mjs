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

import { isStale, waitingLong, stateCounts, STALE_MS, WAITING_MS } from "../side-tree/mods/side-tree/tree.js";

test("a space fades after a day without changes, unless shown or busy", () => {
  const now = 10 * STALE_MS;
  const old = now - STALE_MS - 1;
  const space = (extra) => ({ active: false, tabs: [{ changed_at: old }], ...extra });
  assert.equal(isStale(space(), [old], old, now), true);
  assert.equal(isStale(space(), [now - 1000], old, now), false);
  assert.equal(isStale(space({ tabs: [{ changed_at: null }] }), [], now - 1000, now), false);
  assert.equal(isStale(space({ active: true }), [old], old, now), false);
  assert.equal(isStale(space(), [old], old, now, true), false);
  assert.equal(isStale({ active: false, tabs: [] }, [], undefined, now), false);
});

test("a blocked agent gets loud after waiting a while", () => {
  assert.equal(waitingLong("blocked", 0, WAITING_MS + 1), true);
  assert.equal(waitingLong("blocked", 0, WAITING_MS - 1), false);
  assert.equal(waitingLong("working", 0, WAITING_MS + 1), false);
  assert.equal(waitingLong("blocked", null, WAITING_MS + 1), false);
});

test("state counts put unknown states with idle", () => {
  assert.deepEqual(stateCounts([{ state: "blocked" }, { state: "working" }, { state: "working" }, { state: null }]),
    { blocked: 1, done: 0, working: 2, idle: 1 });
});

test("each machine keeps its own section; raised compares places inside it", () => {
  const list = [["l1", null], ["l2", null], ["r1", "box"], ["r2", "box"]].map(([id, machine]) => ({ w: { id, machine }, tree: false }));
  const { rows: out, raised } = orderGroups(list, (id) => (id === "r2" ? "blocked" : null), "attention");
  assert.deepEqual(ids(out), ["l1", "l2", "r2", "r1"]);
  assert.deepEqual([...raised], ["r2"]);
  const { raised: none } = orderGroups(list, (id) => (id === "r1" ? "blocked" : null), "attention");
  assert.equal(none.size, 0);
});

test("a new worktree is held under its repo", () => {
  const now = [{ w: { id: "a" } }, { w: { id: "a3" }, tree: true }, { w: { id: "b" } }];
  assert.deepEqual(ids(holdOrder(now, ["b", "a"])), ["b", "a", "a3"]);
});
