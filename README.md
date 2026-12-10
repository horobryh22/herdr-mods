# herdr-mods

Mods and layouts for the [Herdr](https://herdr.dev) desktop app. Each folder is one gallery item, laid out like a Herdr home (`mods/<name>/`, `layouts/<name>.json`) with its `RECIPE.md` and `preview.png`.

![Side Tree: one sidebar tree of machines, repos, worktrees and agents](side-tree/preview.png)

The screenshot uses Herdr's default dark theme (graphite). The layout sets no theme of its own: the sidebar takes its colors from whatever theme you use, and follows your zoom and sidebar width.

| Item | What |
|---|---|
| [`side-tree`](side-tree) | Layout with a sidebar that shows one tree: machine > repo > worktree > agents > sub-agents |

Requires Herdr 0.1.21 or newer. Like the shipped sidebar, side-tree runs `git` (branch and worktree info) and `hc` (machine list) and watches each space's git folder for changes; it makes no network calls.

## Install

Tell the agent in your Herdr window:

```
Read ~/.config/herdr-app/AGENTS.md, then add this layout: https://github.com/horobryh22/herdr-mods/tree/main/side-tree
```

By hand: copy `side-tree/mods/side-tree` into `~/.config/herdr-app/mods/` and `side-tree/layouts/side-tree.json` into `~/.config/herdr-app/layouts/`, then `herdr-app do layout.switch --name side-tree` (`--name main` goes back).

## Uninstall

`herdr-app do layout.switch --name main`, then delete `~/.config/herdr-app/mods/side-tree` and `~/.config/herdr-app/layouts/side-tree.json`.

## Develop

```sh
scripts/sync.sh      # copy every item's mods and layouts into ~/.config/herdr-app (HERDR_APP_HOME overrides)
scripts/check.sh     # herdr-app check per mod, installed copy equals repo, icon paths, node tests, app status
scripts/upstream.sh  # what changed in the shipped Herdr mods our clones come from
```

Rules for agents working here: `AGENTS.md`.

## Contributing

New mods, layouts and fixes are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md), or [propose an idea](https://github.com/horobryh22/herdr-mods/issues/new?template=proposal.yml) first.

## Security

Mods run inside Herdr with your rights. Read an item's `RECIPE.md` and code before you install it. Report vulnerabilities privately: [SECURITY.md](SECURITY.md).

## License

Apache-2.0. Parts are derived from Herdr's shipped mods; see `NOTICE`.
