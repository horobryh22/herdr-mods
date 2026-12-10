import { test } from "node:test";
import assert from "node:assert/strict";
import { ICON_FILES, hue, monogram, monogramColors } from "../side-tree/mods/side-tree/tree.js";

test("monogram takes the first letters of the first two words", () => {
  assert.equal(monogram("tours-selections"), "TS");
  assert.equal(monogram("herdr_mods"), "HM");
  assert.equal(monogram("designSystem"), "DS");
  assert.equal(monogram("brain"), "B");
  assert.equal(monogram("my.cool.app"), "MC");
  assert.equal(monogram("🧠 brain"), "B");
  assert.equal(monogram("--"), "?");
  assert.equal(monogram(""), "?");
});

test("a name keeps its hue, and names spread over the wheel", () => {
  assert.equal(hue("herdr-mods"), hue("herdr-mods"));
  const hues = new Set(["api", "web", "shop", "brain", "docs", "infra", "mobile", "billing"].map(hue));
  assert.ok(hues.size >= 7);
  for (const h of hues) assert.ok(h >= 0 && h < 360);
});

test("monogram colors are hex, the tile with an alpha suffix", () => {
  for (const dark of [true, false]) {
    const { fg, bg } = monogramColors("shop", dark);
    assert.match(fg, /^#[0-9a-f]{6}$/);
    assert.match(bg, /^#[0-9a-f]{8}$/);
  }
});

test("icon candidates are plain relative paths in a known image format", () => {
  for (const f of ICON_FILES) assert.match(f, /^[\w.\-/]+\.(svg|png|ico)$/);
  assert.equal(new Set(ICON_FILES).size, ICON_FILES.length);
  assert.equal(ICON_FILES[0], ".idea/icon.svg");
});

import { prsByBranch, checksOf, isGitHub, githubRepo } from "../side-tree/mods/side-tree/tree.js";

test("PRs map to their branch, newest first, with a state kind", () => {
  const m = prsByBranch([
    { number: 9, state: "OPEN", isDraft: false, headRefName: "a", url: "u9", title: "t", statusCheckRollup: [{ conclusion: "SUCCESS" }, { conclusion: "FAILURE" }] },
    { number: 8, state: "MERGED", isDraft: false, headRefName: "a", url: "u8" },
    { number: 7, state: "OPEN", isDraft: true, headRefName: "b", url: "u7" },
    { number: 6, state: "CLOSED", headRefName: "c", url: "u6" },
    { number: 5, state: "OPEN", headRefName: "d", url: "u5", statusCheckRollup: [{ status: "IN_PROGRESS" }] },
  ]);
  assert.deepEqual([...m].map(([b, p]) => [b, p.number, p.kind]), [["a", 9, "failing"], ["b", 7, "draft"], ["c", 6, "closed"], ["d", 5, "open"]]);
  assert.equal(m.get("d").checks, "pending");
});

test("checks: failing beats pending beats passing; none is null", () => {
  assert.equal(checksOf([{ state: "SUCCESS" }, { state: "PENDING" }]), "pending");
  assert.equal(checksOf([{ conclusion: "SUCCESS" }]), "passing");
  assert.equal(checksOf([]), null);
  assert.equal(checksOf(undefined), null);
});

test("only github.com remotes count", () => {
  assert.equal(isGitHub("https://github.com/a/b.git\n"), true);
  assert.equal(isGitHub("git@github.com:a/b.git"), true);
  assert.equal(isGitHub("ssh://git@github.com/a/b"), true);
  assert.equal(isGitHub("https://stash.example.com/scm/a/b.git"), false);
  assert.equal(isGitHub("https://github.com.evil.io/a"), false);
});

test("PRs from another owner's branch of the same name are left out", () => {
  const m = prsByBranch([
    { number: 3, state: "OPEN", headRefName: "fix", headRepositoryOwner: { login: "stranger" }, url: "u3" },
    { number: 2, state: "OPEN", headRefName: "fix", headRepositoryOwner: { login: "Acme" }, url: "u2" },
  ], "acme");
  assert.equal(m.get("fix").number, 2);
});

test("github remotes give owner/name", () => {
  assert.equal(githubRepo("https://github.com/acme/shop.git"), "acme/shop");
  assert.equal(githubRepo("git@github.com:acme/shop"), "acme/shop");
  assert.equal(githubRepo("https://token@github.com/acme/my.repo.git\n"), "acme/my.repo");
  assert.equal(githubRepo("https://gitlab.com/acme/shop"), null);
});
