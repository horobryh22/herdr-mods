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
