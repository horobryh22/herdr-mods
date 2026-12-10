# Contributing

Fixes to the items here and new mods or layouts are welcome. Not sure an idea fits? Open a [proposal](https://github.com/horobryh22/herdr-mods/issues/new?template=proposal.yml) first.

## What an item looks like

Each top-level folder is one gallery item, laid out like a Herdr home so an agent can copy it as is:

```
<item>/
  RECIPE.md              the brief: another agent builds the item from it in an empty folder
  preview.png            a screenshot of it
  mods/<mod>/            mod.json, main.js, more modules, its own icons
  layouts/<item>.json    only for a layout
  keys.json              only if the mod expects its own keys
```

`side-tree/` is a full example. To start a new mod from a shipped one, use Herdr's own clone (`mod.clone`, `layout.clone`); it records `cloned_from` in `mod.json`.

## Rules

- **RECIPE.md** follows the order in the Herdr home's `AGENTS.md` (section "Layouts and mods other people made"): what you see, how it behaves, built from, watch out, done when. Write it from the real files.
- **preview.png** shows neutral demo data only: no personal names, paths, hosts or tokens.
- **Say what it touches.** The top of `RECIPE.md` (or the item's README row) says if the mod reaches the network, runs programs (`exec`, `hc`, `git`) or reads files outside its own folder. Installing agents tell the person before adding it.
- **Mod code**: no host calls at module level (state in `init`), no `setTimeout` (use `cx.timer`), never write `shared()` or storage from `render`. Pure logic goes in files without `herdr`/`gpui-kit` imports so `node --test` can load it.
- **Derived from a shipped mod?** Keep the shipped file names, mark your edits `// ours:`, and list the files in `NOTICE`.
- A behavior change updates `RECIPE.md` (and `docs/<item>.md` if there is one) and `CHANGELOG.md` in the same pull request; a visual change also updates `preview.png`.

## Check before opening a pull request

```sh
node scripts/validate.mjs     # item structure and manifests (CI runs this too)
node --test tests/*.test.mjs  # unit tests
scripts/sync.sh               # copy into your Herdr home
scripts/check.sh              # herdr-app check per mod, icon paths, app status
```

Say in the pull request which Herdr version you tried it on and what you could not try (remote machine, narrow sidebar, agent states).

## Commits and license

Conventional Commits in English (`feat(side-tree): ...`, `fix: ...`). By opening a pull request you agree that your contribution is licensed under Apache-2.0, like the rest of the repository (Apache-2.0, section 5).

Security problems: see [SECURITY.md](SECURITY.md), not public issues.
