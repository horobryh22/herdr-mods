# herdr-mods

Mods and layouts for the [Herdr](https://herdr.dev) desktop app. Each folder is one gallery item, laid out like a Herdr home (`mods/<name>/`, `layouts/<name>.json`) with its `RECIPE.md` and `preview.png`.

| Item | What |
|---|---|
| [`side-tree`](side-tree) | Layout with a sidebar that shows one tree: machine > repo > worktree > agents > sub-agents |

Requires Herdr 0.1.21 or newer.

## Install

Ask the agent in your Herdr window: "Read AGENTS.md, then add the side-tree layout from github.com/horobryh22/herdr-mods". Or by hand: copy `side-tree/mods/side-tree` into `~/.config/herdr-app/mods/` and `side-tree/layouts/side-tree.json` into `~/.config/herdr-app/layouts/`, then `herdr-app do layout.switch --name side-tree` (`--name main` goes back).

## Develop

```sh
scripts/sync.sh      # copy every item's mods and layouts into ~/.config/herdr-app (HERDR_APP_HOME overrides)
scripts/check.sh     # herdr-app check per mod, installed copy equals repo, icon paths, node tests, app status
scripts/upstream.sh  # what changed in the shipped Herdr mods our clones come from
```

Rules for agents working here: `AGENTS.md`.

## License

Apache-2.0. Parts are derived from Herdr's shipped mods; see `NOTICE`.
