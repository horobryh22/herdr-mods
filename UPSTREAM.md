# Upstream baselines

Each clone tracks one shipped Herdr mod or layout. `scripts/upstream.sh` reads the table rows.

| Clone | Shipped | Baseline |
|---|---|---|
| side-tree | sheet-side | 0.1.21 |

## Layout `side-tree` (clone of `main` 0.1.21)

Edits on top of `main`: `sidebar-top`, `spaces`, `sidebar-footer` blocks use `"mod": "side-tree"`; the `agents` block is removed from `sidebar-lists`.

## side-tree edits

Our code lives in `tree.js` and `tree-rows.js`; edits in shipped files are marked `// ours:` (see `docs/side-tree.md`). Unmarked mechanical changes to re-apply after porting a new sheet-side:
- icon paths: `sed -i '' 's#mods/workspace-chrome/#mods/side-tree/icons/#g' side-tree/mods/side-tree/*.js`, then copy any new icon into `icons/`;
- overlay names `mod: "side-tree"` (written by `mod.clone`).

## Log

- 2026-12-10: first public version, baseline 0.1.21.
