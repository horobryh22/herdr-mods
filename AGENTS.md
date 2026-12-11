# AGENTS.md — herdr-mods

Mods and layouts for the Herdr desktop app. Each top-level item folder (`side-tree/`) is one gallery entry: `mods/<name>/`, optional `layouts/<name>.json`, `RECIPE.md`, `preview.png`. `scripts/sync.sh` copies them into the Herdr home (`~/.config/herdr-app`, or `$HERDR_APP_HOME`).

| Item | What | Origin |
|---|---|---|
| `side-tree/mods/side-tree` | Sidebar tree: machine > repo > worktree > agents > sub-agents | `mod.clone` of shipped `sheet-side` |
| `side-tree/layouts/side-tree.json` | Layout that uses it | `layout.clone` of shipped `main` |

Spec of current behavior: `docs/side-tree.md`. Baselines and re-apply notes: `UPSTREAM.md`.

## Read first

- The Herdr home's `AGENTS.md` (sections Layouts, Mods, Check before you finish) and its type files `herdr.d.ts`, `gpui-kit.d.ts`. Herdr rewrites them on every start; they are the truth for the installed version. Do not copy API facts into this repo.
- Shipped sources of the cloned mods: `<herdr home>/mods/<name>/`, or `defaults/mods/<name>/` in github.com/herdrdev/herdr-app at the tag in `UPSTREAM.md`.

## Rules

- Edit only here, then `scripts/sync.sh [mod]`. Never edit the Herdr home's copies directly; never symlink (hot reload does not follow symlinks).
- Do not drive the person's live Herdr beyond what a check needs: `herdr-app check`, `status`, `shot` and `layout.switch` are fine; no restarts, no killing terminals you did not start.
- Clones: keep the shipped file names; put new logic in new files; keep edits to shipped files small and mark them `// ours:`. Bump a baseline in `UPSTREAM.md` only after porting that version's changes, and list derived files in `NOTICE`.
- Mod code: no host calls at module level (state in `init`); no `setTimeout` (use `cx.timer`); batch `exec` calls; poll gently and slower while `window()?.active === false`; never write `shared()` or storage from `render`.
- Pure logic goes in files without `herdr`/`gpui-kit` imports so `node --test` can load it (`side-tree/mods/side-tree/tree.js`).
- Icons: reference only paths that exist; keep copies inside the mod (`mods/<mod>/icons/`).
- Behavior changes update `RECIPE.md` and `docs/<item>.md` in the same commit; visual changes also `preview.png` (neutral demo data only, no personal names or paths).

## Shared state keys

| Key | Owner | Notes |
|---|---|---|
| `space.colors`, `machines.folded` | shipped sheet-side (shared with side-tree on purpose) | same colors in Picker |
| `setAgentOrder` (one global order) | side-tree on every render | another mod that also sets it fights; last painter wins |
| `tree.folded` (localStorage) | side-tree | folded space ids |
| `repo.icons`, `repo.names` | side-tree | project icon and name per repo key `[machine, commonDir]`; the folder is never renamed |

## Checks before finishing

1. `node scripts/validate.mjs`, then `scripts/sync.sh` and `scripts/check.sh` must print `all checks passed`.
2. Visual change: `herdr-app shot /tmp/herdr-shot.png` and look at it; say what you could not try.
3. Surfaces: local and remote machine, wide sidebar and rail (< 160 px), agent states working / blocked / done / idle, paneless sub-agents (`hc run --bg`), worktree vs main checkout, space outside git.

## Updating after a Herdr release

`scripts/upstream.sh` lists changes in the shipped mods behind our clones; port them, sync, check, then update `UPSTREAM.md`, `NOTICE` and `CHANGELOG.md`.

## Commits

Conventional Commits in English.
