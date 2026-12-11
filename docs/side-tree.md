# side-tree: notes for agents

Clone of shipped `sheet-side` 0.1.21. Same parts (`props.part`: `top`, `spaces`, `foot`, `menu`); the `agents` part is unused by our layout.

## Behavior to preserve

- One list child per space (`treeGroup`): repo heading + body. The scroll-to-active index (`SpaceList.activeAt`) counts direct children, so never return several children for one space.
- Repo heading on the first non-worktree row of each run of one repo, per machine (`repoHeads`, key `machine|repo`). Every git row drops the repo name from its tail.
- Label (`rowLabel`): `named` space name > an unnamed worktree's branch (not when detached) > Herdr's name. `linked` excludes submodules (`--git-dir`, a separate read, equals the common dir). `Other` skips rows whose git check is pending or unsure (`nogit`). Display only, never `space.rename` (it pins the name). Worktree branch icon also without an open main checkout. Non-git rows after a repo run get an `Other` heading (`otherHeads`, per machine). The card shows the label and, outside git, `place()` (pane cwd), not `w.folder`. Rail tooltips keep `w.name`.
- Branch: second line inside the space row (clickable, part of drag) when it is not the name (emoji stripped) and not main/master; `detached` when HEAD is detached (`branchOf`). The right tail then shows only ↑↓.
- `primary` chip on a main checkout that has worktrees nested under it.
- Agents under their space in `agents()` order (do not sort: `seq` changes with every status). Helpers (`terminals()` with `parent`) nest under their agent with guide lines and never show at the top. `layoutOptions().helpers === "folded"` hides helpers unless one is blocked.
- `setAgentOrder` follows the tree on every render, rail included, skipping folded machines and folded spaces, so `agent.next`/`agent.prev` match what is shown.
- Age comes from `AgentInfo.since` (blank when null); no render-time localStorage writes. In the rail `treeContext` only sets the agent order.
- Active space: an absolute 2px `accent` bar at the group's left edge (no frame, no fill, so row hover stays visible and rows never shift); the `raised` bar sits further out at left −6.
- Folded machine header shows the most urgent non-idle agent mark.
- Agent row: a 22 px tile tinted by status with the program icon and a corner status badge (dot; working breathes in opacity, `BREATH` in `tree.js`, also used by `mark()`); blocked also gets the "!" pill.
- Space fold: chevron at the row end when the space has agents; folded it shows a count pill per state (blocked, done, working), or the plain count when all idle. Stored in localStorage `tree.folded` (written only on click).
- Project icon in the repo heading: picked (`shared("repo.icons")`, keyed by repo key `[machine, commonDir]`) > repo logo (`ICON_FILES`, local only, copied by `COPY_ICON` to `cache/side-tree/icons`, once per repo per run) > monogram (`monogram`, `monogramColors`). Option `project_icons`.
- Status order: `orderGroups` in `grouped()` after `ordered()`, per machine, drawing only (never `space.move`); drag off when not manual; `holdOrder` while hovered. Mode: `shared("spaces.order")` > option `order` > manual.
- Fade (`isStale`, option `fade_idle`, localStorage `tree.seen`), long wait (`waitingLong`, 5 min), PR badges (`refreshPrs`, option `pull_requests`, off by default), details card (`spaceCard` in a `HoverCard`, built only for the hovered row; the `HoverCard` stays in the tree while pressed, only its content goes; right-click sets `menuFor`/`menuAt`: card closed, that row opens none for `MENU_HOLD` or until a left press; order held up to `MENU_HOLD` 10s while the space exists, since no popup-close event exists; no hover card is armed while pressed), Dock badge and `next-blocked` (spaces copy only, `main.js`).
- Rail (< 160 px) is the shipped `compact()` path.
- Icons are local copies in `icons/` (from `workspace-chrome`).

## Lost on purpose (shipped agents block)

Pins, priority / Needs-you sorting and the "N need you" count, the manual helper fold chevron.

## Where our code is

`tree.js` (pure, tested in `tests/*.test.mjs`), `tree-rows.js` (views). Hooks marked `// ours:` in `spaces.js` (imports, icon copy, order and PR helpers, `grouped`, `row`, `dropZone` moved out of `row` so the whole group is a drop target, `gitTail`, machine header), `agents.js` (exports, `labelsFor` params), `main.js` (repaint timer, order button, `next-blocked`, Dock badge), `menus.js` (Project icon…).
