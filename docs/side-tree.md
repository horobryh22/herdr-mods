# side-tree: notes for agents

Clone of shipped `sheet-side` 0.1.21. Same parts (`props.part`: `top`, `spaces`, `foot`, `menu`); the `agents` part is unused by our layout.

## Behavior to preserve

- One list child per space (`treeGroup`): repo heading + body. The scroll-to-active index (`SpaceList.activeAt`) counts direct children, so never return several children for one space.
- Repo heading on the first non-worktree row of each run of one repo, per machine (`repoHeads`, key `machine|repo`). Every git row drops the repo name from its tail.
- Label (`rowLabel`, numbered by `labelsFor`): `named` space name > the branch of any unnamed git space (not when detached; two unnamed rows of one repo on one branch read `master`, `master 2`) > Herdr's name (a detached main checkout then shows the folder name, like its heading). `linked` excludes submodules (`--git-dir`, a separate read, equals the common dir). Display only, never `space.rename` (it pins the name). The card shows the label and, outside git, `place()` (pane cwd), not `w.folder`. Rail tooltips keep `w.name`.
- Kind mark (`spaceKind`, `spaceMark`): main checkout = gray `git-branch`, linked worktree = `git-fork` in the space color, outside git = gray `square-terminal`; tooltip kind · path · branch. A row whose git check is pending (`nogit` false) keeps the color square, so nothing flashes as "outside git". A worktree always shows the fork; other rows keep a letter mark or a leading emoji. All spaces of a repo sit at one level (no worktree indent); the `primary` chip is gone.
- `No repo` heading (`otherHeads`): the first row of each run of known non-git rows, per machine, once that machine shows a repo; pending rows don't count.
- Under a heading the space group moves right by 14px past a 1px `border` guide line at x=15 (`underHeading`); consecutive groups' lines join. Which rows: `guidedRows` (a heading row, or one continuing that block on the same machine); pending rows and non-git rows on a machine without repos don't move.
- Branch: second line inside the space row (clickable, part of drag), plain `dim` text with no icon, when it is not the label (emoji stripped) and not main/master; `detached HEAD` when detached (`branchOf`). The right tail then shows only ↑↓.
- Project heading: a project is the git repo, not a space. Its name is `repoLabel` (`shared("repo.names")[g.repo] || g.name`, keyed like `repo.icons` by `[machine, commonDir]`, not by `repoKey`), its tooltip the repo folder and open-space count. Right-click opens the `repo` menu (`menus.js` `repoItems`): Rename project… (dialog `repo-name.js`, empty = folder name), Reset name, Project icon… (dialog `repo-icon.js`), Remove project icon, Reset project icon. The folder is never renamed.
- Agents under their space in `agents()` order (do not sort: `seq` changes with every status). Helpers (`terminals()` with `parent`) nest under their agent with guide lines and never show at the top. `layoutOptions().helpers === "folded"` hides helpers unless one is blocked.
- `setAgentOrder` follows the tree on every render, rail included, skipping folded machines and folded spaces, so `agent.next`/`agent.prev` match what is shown.
- Age comes from `AgentInfo.since` (blank when null); no render-time localStorage writes. In the rail `treeContext` only sets the agent order.
- Active space: an absolute 2px `accent` bar at the group's left edge (no frame, no fill, so row hover stays visible and rows never shift); the `raised` bar sits further out at left −6.
- Folded machine header shows the most urgent non-idle agent mark.
- Agent row: a 22 px tile tinted by status with the program icon and a corner status badge (dot; working breathes in opacity, `BREATH` in `tree.js`, also used by `mark()`); blocked also gets the "!" pill.
- Space fold: chevron at the row end when the space has agents; folded it shows a count pill per state (blocked, done, working), or the plain count when all idle. Stored in localStorage `tree.folded` (written only on click).
- Project icon in the repo heading: picked (`shared("repo.icons")`, keyed by repo key `[machine, commonDir]`; `""` = removed, straight to the monogram) > repo logo (`ICON_FILES`, local only, copied by `COPY_ICON` to `cache/side-tree/icons`, once per repo per run) > monogram (`monogram`, `monogramColors`). Option `project_icons`.
- Status order: switched off for now (`orderMode()` always returns `manual`, the order button and the layout option `order` are gone). `orderGroups`/`holdOrder` and the `raised` bar in `treeGroup` stay, unused, for a later return.
- Agent row tooltip: project / space / tab (`ctx.projectOf`). An agent whose live folder is outside its space's repo gets a folder chip before the age (`strayFolder`; `~` for home) and `runs in <path>` in the tooltip; it stays in its space. Card: a kind line (icon, "in the main checkout" / "in a worktree" / "outside git", short path).
- Fade (`isStale`, option `fade_idle`, localStorage `tree.seen`), long wait (`waitingLong`, 5 min), PR badges (`refreshPrs`, option `pull_requests`, off by default), details card (`spaceCard` in a `HoverCard`, built only for the hovered row; the `HoverCard` stays in the tree while pressed, only its content goes; right-click sets `menuFor`/`menuAt`: card closed, that row opens none for `MENU_HOLD` or until a left press; order held up to `MENU_HOLD` 10s while the space exists, since no popup-close event exists; no hover card is armed while pressed), Dock badge and `next-blocked` (spaces copy only, `main.js`).
- Rail (< 160 px) is the shipped `compact()` path.
- Icons are local copies in `icons/` (from `workspace-chrome`).

## Lost on purpose (shipped agents block)

Pins, priority / Needs-you sorting and the "N need you" count, the manual helper fold chevron.

## Where our code is

`tree.js` (pure, tested in `tests/*.test.mjs`), `tree-rows.js` (views). Hooks marked `// ours:` in `spaces.js` (imports, icon copy, order and PR helpers, `grouped`, `row`, `dropZone` moved out of `row` so the whole group is a drop target, `gitTail`, machine header), `agents.js` (exports, `labelsFor` params), `main.js` (repaint timer, `next-blocked`, Dock badge, repo-name dialog route; the `+` is back to the shipped button), `menus.js` (Project icon…, repo menu), `repo-name.js` (project name dialog), `repo-icon.js` (project icon picker dialog).
