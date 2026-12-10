#!/usr/bin/env node
// Checks every item's structure and manifests without Herdr installed (runs in CI).
// Usage: node scripts/validate.mjs
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const repo = new URL("..", import.meta.url).pathname;
const places = ["right", "left", "top", "bottom", "none"];
const errors = [];

const json = (file) => {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch (e) {
    errors.push(`${file.slice(repo.length)}: not valid JSON (${e.message})`);
  }
};
const dirs = (dir) => (existsSync(dir) ? readdirSync(dir).filter((n) => statSync(join(dir, n)).isDirectory()) : []);

const items = dirs(repo).filter((n) => existsSync(join(repo, n, "mods")) || existsSync(join(repo, n, "layouts")));
if (items.length === 0) errors.push("no items found");

for (const item of items) {
  const at = (...p) => join(repo, item, ...p);
  for (const f of ["RECIPE.md", "preview.png"]) if (!existsSync(at(f))) errors.push(`${item}: missing ${f}`);

  for (const mod of dirs(at("mods"))) {
    if (!existsSync(at("mods", mod, "mod.json"))) {
      errors.push(`${item}/mods/${mod}: missing mod.json`);
      continue;
    }
    const m = json(at("mods", mod, "mod.json"));
    if (m && m.place !== undefined && !places.includes(m.place))
      errors.push(`${item}/mods/${mod}/mod.json: place must be one of ${places.join(", ")}`);
    if (m && m.size !== undefined && typeof m.size !== "number") errors.push(`${item}/mods/${mod}/mod.json: size must be a number`);
  }

  if (existsSync(at("layouts")))
    for (const f of readdirSync(at("layouts")).filter((n) => n.endsWith(".json"))) json(at("layouts", f));
  if (existsSync(at("keys.json"))) json(at("keys.json"));
}

if (errors.length) {
  for (const e of errors) console.error(`FAIL ${e}`);
  process.exit(1);
}
console.log(`ok: ${items.length} item(s)`);
