# Side Tree

One sidebar instead of two lists: machine, repo, worktree, then the agents in each worktree and the sub-agents they started, as one scrolling tree. Repos show their logo or a colored monogram, spaces can order themselves by who needs you, and pull requests, waiting time and a Dock badge say where to look. A clone of Herdr's sheet-side (0.1.21).

![Side Tree](preview.png)

## What you see

The left column of the `main` layout, 268px wide by default, theme `chrome` background, top to bottom:

- **Top row (46px)** and **footer (32px)**: as shipped: search field and sidebar button on top; machine picker and Settings at the bottom.
- **Spaces heading** with the order button (lit when not manual) and the `+` (new space), then one scrolling list that fills the rest of the column. There is no Agents block under it any more.

Inside the list, with an example repo `demo` that has a main checkout and two worktrees `feat-login` and `fix-bug`:

```
This computer                              (only when other machines exist)
▌[DM] demo                                 repo heading with its icon; bar: raised by the order
┌───────────────────────────────────────┐  active space: framed
│ ■ demo                  [primary] ⌄   │
│   [tile] claude   Refactor auth   4m  │
└───────────────────────────────────────┘
    ⑂ feat-login              ↑2 [⑂ 14] ⌄  PR badge (option pull_requests)
      [tile] codex  Add login form   <1m
        └ ◌ ⚙ tests                        helper started by that agent
    ⑂ fix-bug                 (1)(2)   ›   folded: a count per state
      ⑂ hotfix/crash                       branch line (name differs)
notes                                      non-git space: no heading
```

- **Machine header (26px)**: only when another machine is known, as shipped (monitor or server icon, name, `+`, connection dot, fold chevron). A folded machine shows, before its dot, the mark of its most urgent non-idle agent (blocked over done over working).
- **Repo heading (24px, 6px above, 1px below, 8px side padding, gap 8)**: a 16px project icon (radius 4), then the repo's name in 12px medium, `muted`, truncated. One per run of rows of the same repo on the same machine; the same path on two machines is two repos. Spaces outside git get no heading. The icon is, first found: an image picked from the space menu (Project icon…); the repo's own logo (layout option `project_icons` = `auto`, this computer only: the first of `.idea/icon.svg`, `public/favicon.svg`, `public/logo.svg`, … `favicon.ico`, see `ICON_FILES` in `tree.js`); else a monogram: one or two letters (first letters of the first two words of the name, camelCase split) in bold on a tile of a hue hashed from the name (FNV-1a), tile at 25% alpha, letters stronger, tuned for a dark or light sidebar. With `project_icons` = `off` the heading is the old text-only 11.5px `dim` line.
- **Space row**: 30px (28px for a worktree), plus 16px when it has a branch line. Main checkout: the shipped color square (or letter mark, layout option `space_marks`, or the name's leading emoji), then the name, `foreground` when active and `muted` otherwise. Worktree: indented 22px with a 13px branch icon in `dim`. After the name: a `primary` chip (16px high, 5px padding, 1px `border` outline, radius 4, 10px `dim`) on a main checkout that has worktrees nested under it; then ahead/behind as `↑2 ↓1` in 11.5px `dim`; the repo name is never repeated in the row since the heading says it. Then, with layout option `pull_requests` on, the branch's newest GitHub pull request: a 16px badge (radius 4) with a 10px pull-request icon and its number, 10.5px medium, text in the state color on its 12% tint: open `ansi2`, checks failing `blocked` with ✕, merged `ansi5`, draft and closed `dim`; tooltip with title, state and checks. At the end, the fold chevron (only when the space has agents).
- **Branch line**: a second line inside the space row, 16px high, indented 24px (44px for a worktree), 11px `git-branch` icon and the branch in 11.5px `dim`. Shown only when the branch says something the name does not: hidden for `main`, `master` and a branch equal to the name (case-insensitive, leading emoji of the name ignored); `detached` when HEAD is detached.
- **Agent row (32px, radius 7)**: indented 30px under a main checkout, 50px under a worktree. A 22px tile with radius 7 holds the program icon (13px). The tile is tinted by status: background is the status color at 20% alpha (`33`), border 1px at 30% (`4d`), using theme tokens `working`, `blocked`, `done`; idle is plain `hover` with no border. In the tile's bottom-right corner sits an 11px `chrome` disc with a status dot: working is a 6px `working` dot breathing in opacity; blocked a 6px `blocked` dot; done a 5px `done` dot; idle has no badge. A blocked agent also gets the shipped `!` pill (18px, `blocked` at 15% behind `blocked` text, 10.5px semibold). Blocked for more than 5 minutes, its tile border turns 2px `blocked` and its age turns `blocked`, medium. Then the title in 12.5px (`muted` when idle and not focused, else `foreground`): the shipped tab/pane label, or the program name when the label is only a number. At the right, a 30px column with the age since the agent's last state change (`<1m`, `4m`, `3h`, `2d`) in 11px `dim`, blank when unknown. The focused agent's row has the `selected` background.
- **Helper row (24px)**: a sub-agent (a terminal whose `parent` is that agent, for example one started with `hc run --bg`) nests 14px further in, with tree guide lines (9px wide, 1.5px `input` lines, the branch corner rounded 6px), its status mark (hollow ring when idle or unknown), its 13px program icon and its name (or template, program, address) in 12px, `muted`, `foreground` when it is the one shown. Helpers of helpers nest again.
- **Active space**: the whole group (space row, its agents, helpers) is framed by a 1px `border` line with radius 9 and 3px padding. Frame only, no fill, so hover on rows inside stays visible. Inactive groups get the same border in transparent, so nothing shifts when the active space changes.
- **Faded space**: a space whose agents are all idle (or that has none), not shown, with no tab change and no agent report for 24 hours draws its box at 50% opacity (layout option `fade_idle`). Its repo heading stays.
- **Raised mark**: a group the order moved up because an agent in it is blocked gets a 2px `blocked` bar along its left edge.
- **Details card**: resting the pointer on a space row for 0.7s opens a 280px card under it (`popover` background, 1px `border`, radius 9, shadow): name and machine, repo · branch and ↑↓, the PR line, each agent with its status mark, helper count, state and age, and the time of the last change.

**Rail**: below 160px the sidebar is the shipped compact rail (76px on macOS, 44px elsewhere): one 32px cell per space with its mark and attention glyph, machine icons, no agent rows.

## How it behaves

- **Agent states**: working breathes (opacity 0.35 to 1 over 1400ms); blocked shows the dot and the `!` pill; done is a solid dot until you look at it, then the agent turns idle; idle has a plain tile and a `muted` title. An agent's tile shows the most urgent state of itself and its helpers (a done helper counts as idle), so a blocked grandchild lights its top agent.
- **Helper status**: the helper's own agent report when it has a pane; otherwise the terminal's word, with `error` read as blocked and `done` as idle. Only live terminals are listed. A helper that is itself an agent with a pane shows only under its parent, never as a top-level row.
- **Layout option `helpers`**: `show` (default) lists helpers; `folded` hides them, except an agent whose helper is blocked keeps all its helpers visible.
- **Order** (layout option `order`, or the heading button, which cycles Manual, Needs you first, By status and keeps the choice in `shared("spaces.order")`): `manual` draws Herdr's order. `attention` moves a repo group (main checkout with its worktrees) or lone space with a blocked agent, helpers included, to the top of its machine; the rest keep their places. `status` sorts groups by their most urgent agent: blocked, done, working, idle, then none. Ties keep the manual order. Only the drawing changes, never the order Herdr stores; dragging is off while a status order is on (a press still selects). While the pointer is over the list the order holds still, so a row never moves away under a click.
- **Project icon**: the space menu's Project icon… opens a file picker (SVG, PNG, JPEG, WebP or ICO up to 512 KB); the file is copied into the icon cache and used for that repo; Reset project icon goes back. A file it can't use shows a warning toast.
- **Pull requests**: off by default. When on, for repos on this computer with a github.com `origin`, `gh pr list --repo <upstream remote, else origin>` for open (100), merged (20) and closed (10) PRs, keeping only PRs whose head branch belongs to origin's owner (a fork's same-named branch is someone else's), one repo at a time, every 2 minutes while the window is in front; after a failure (no gh, logged out, offline) it waits 10 minutes. Clicking the badge opens the PR.
- **Attention outside the sidebar**: the Dock icon shows how many agents are blocked (layout option `dock_badge`, macOS). The palette entry "Next agent that needs you" (command `side-tree.next-blocked`, bindable in keys.json) focuses the next blocked agent after the focused one, in drawn order.
- **Clicks**: a space row selects the space (on mouse up, so a drag can start); right-click opens the shipped space menu. An agent row runs `pane.focus` on its pane; hover shows `space · tab`. A helper row runs `pane.focus` if it has a pane, else `terminal.peek`. The repo heading does nothing.
- **Fold a space**: the chevron at the row end (18px, 11px `dim`, `hover` on hover, tooltip "Hide agents" / "Show agents") hides the space's agents. Folded, it shows a count per state that needs a look (blocked, done, working: 15px pills in the state color on its 15% tint), or the plain number of agents when all are idle, and a right chevron. The choice is kept per viewer in localStorage `tree.folded` and survives restarts; ids of closed spaces are dropped on the next click.
- **Fold a machine**: click its header, as shipped (localStorage `machines.folded`).
- **Drag to reorder**: press a space row and release over another group on the same machine; the whole group, agents included, is the drop target, and a 2px `accent` line marks the side it lands on. It runs `space.move`. Worktrees stay under their main checkout.
- **Keys**: `agent.next`, `agent.prev` and `agent.select:N` follow the tree top to bottom, skipping agents in folded spaces and folded machines; this holds in the rail too.
- **Scrolling**: switching spaces from the keyboard scrolls the list so the active group shows.
- **Ages** repaint every 30 seconds while the window is visible.
- **Fade bookkeeping**: when a space first shows up the sidebar stores the time in localStorage `tree.seen` (entries older than a month and out of sight are dropped), so a space opened today doesn't fade before it had a day.

Lost on purpose compared with `sheet-side`: pins, the priority sort and its "Needs you" group, the "N need you" count, the Agents heading and sort menu, and the per-agent helper chevron. Agents stay in Herdr's order (space, tab, pane) and never jump around.

## Built from

Built against Herdr desktop 0.1.21.

- **Layout** `layouts/side-tree.json`: a clone of shipped `main` (keeps `cloned_from: {name: "main", version: "0.1.21"}` and its options `pane_gaps`, `sidebar_button`, `space_marks`, `helpers`), plus options `project_icons` (auto / letters / off, default auto), `order` (manual / attention / status, default manual), `fade_idle` (on / off, default on), `pull_requests` (off / on, default off), `dock_badge` (on / off, default on). Node tree: `root` row > `sidebar` column (268px, min 44) with `sidebar-top` block (46px, `{mod: "side-tree", props: {part: "top"}}`), `sidebar-lists` column holding only `spaces` block (weight 1, min 90, `part: "spaces"`), `sidebar-footer` block (32px, `part: "foot"`); `work` column unchanged from `main` (`tabs` with shipped `sheet-tabs`, margins, `main` terminals block, hidden `panel` with shipped `files` and `changes`). The `agents` block of `main` is removed.
- **Mod** `mods/side-tree/`: a `mod.clone` of shipped `sheet-side` 0.1.21. `mod.json` is `{"place": "none", "cloned_from": {"name": "sheet-side", "version": "0.1.21"}, "palette": [{"title": "Next agent that needs you", "command": "side-tree.next-blocked", ...}]}`. Same `props.part` roles: `top`, `spaces`, `foot`, `menu` (popups); `agents` still exists in the code but the layout does not use it.
  - `tree.js`: pure model, no `herdr` or `gpui-kit` imports, so `node --test` loads it. `BREATH = {from: 0.35, to: 1, period: 1400}`; `agentTree(agents(), terminals())` groups agents by space with their helper rows and guide lines; `repoHeads`, `reposWithWorktrees`, `repoKey` (`machine|repo`), `branchOf`, `helperStatus`, `topStatus` (blocked 4, done 3, working 2, idle 1); `ICON_FILES`, `monogram`, `hue`, `monogramColors`; `orderGroups`, `holdOrder`; `isStale`, `waitingLong`, `stateCounts`; `prsByBranch`, `checksOf`, `isGitHub`.
  - `tree-rows.js`: views. `treeContext` (reads once per render, calls `setAgentOrder`), `treeGroup` (one list child per space), agent tile and rows, helper rows, `foldToggle` with count pills, `primaryChip`, `branchLine`, `foldedMark`, `projectIcon`, `prBadge`, `spaceCard` and `withCard` (a `HoverCard`), `spaceStates`.
  - `spaces.js` additions: `COPY_ICON` (one `sh -c` that finds the first icon file, copies it to `<app home>/cache/side-tree/icons/<cksum>-<size>.<ext>`, `.ico` through `sips`), `copyIcon`, `iconMode`, `orderMode`, `prsOn`, `refreshPrs`/`prFor`, the status order in `grouped`, the card on `row`.
  - Hooks in shipped files, each marked `// ours:`: `spaces.js` (imports; `grouped` builds the context from visible rows and wraps each row with `treeGroup` and `dropZone`; `row` takes `ctx`, adds the chip, fold toggle and branch line, drops its own fill and drop zone when in the tree; `dropZone` split out of `row`; `gitTail` gets `noBranch`; the folded machine mark), `agents.js` (exports `labelsFor`, `age`, `appIcon`, `mark`; `labelsFor` takes `panes()`/`spaces()` the caller already read; `mark("working")` is the breathing dot instead of the spinner), `main.js` (the 30s repaint timer, the order button, `nextCommand` for `next-blocked`, `setBadge`), `menus.js` (Project icon… and Reset, popup 320px tall). Every `mods/sheet-side` overlay name and `mods/workspace-chrome/` icon path is renamed to `side-tree` and `mods/side-tree/icons/`.
  - Art: `icons/` holds copies of the shipped Lucide SVGs from `workspace-chrome` (branch, git-branch, chevrons, monitor, server, plus, settings, sidebar, pin, and the rest the shipped code names), plus Lucide `image`, `rotate-ccw`, `arrow-down-wide-narrow` and `git-pull-request`.
- **herdr functions**: `agents`, `terminals`, `spaces`, `panes`, `focused`, `machines`, `layout`, `layoutOptions`, `setAgentOrder`, `run`, `shared`, `setShared`, `theme`, `window`, `localStorage`, `openOverlay`, `cx.timer.every`, `exec`, `appHome`, `pickFiles`, `notify`, `setBadge`, `nextCommand`. **gpui-kit**: `div`, `svg`, `image`, `.loop("opacity", BREATH)`, `ScrollHandle` with `track_scroll`/`scroll_to_item`, `HoverCard`, `cx.open_url`. **Commands**: `pane.focus`, `terminal.peek`, `space.select`, `space.move`, `space.new`, `layout.resize`, `agent.focus`. Programs: what shipped `sheet-side` runs (git metadata, `hc` machine discovery), plus `sh` with `wc`, `cksum`, `cp` and macOS `sips` to copy repo logos, `git remote get-url origin`, and with `pull_requests` on, `gh pr list` (network).
- **Tests**: `node --test tests/*.test.mjs` covers helper nesting and loops, headings per repo and machine, top status, model order, branch line rules with emoji and detached HEAD, helper status mapping (`side-tree.test.mjs`); monograms, hues, icon candidates and PR parsing (`icons.test.mjs`); status order per machine, raised marks, holding, fading, long waits and counts (`order.test.mjs`).

## Watch out

- **One list child per space.** `SpaceList.activeAt` counts the list's direct children to scroll the active space into view; machine headers and login notes count too. Return the heading, space row and agents of a space as one `treeGroup` child, never as siblings, or keyboard switching scrolls to the wrong place.
- **Do not sort agents by `seq`.** It changes with every status report, so rows would reshuffle constantly. `agents()` already comes in space, tab, pane order.
- **`setAgentOrder` assumes one writer.** The tree calls it on every render, including the rail (`treeContext(..., collapsed = true)` only sets the order). Any other mod in the same window that also calls it (the shipped `agents` block, another sidebar) will fight over the order, and `agent.next` will follow whichever rendered last.
- **Emoji in branch compare.** A space named `🚀 feat-login` on branch `feat-login` must hide its branch line: strip the leading emoji (the shipped `EMOJI` regex in `spaces.js`, and `\p{Extended_Pictographic}` in `branchOf`) before comparing, case-insensitively.
- **No localStorage writes during render, but one.** `tree.folded` is written only in the chevron's click handler; render only reads it. `tree.seen` is written during render, and only when a space shows up for the first time.
- **Never write the status order back.** `orderGroups` runs in `grouped` on what `ordered()` returns, before `treeContext`, so the open list, the rail and `agent.next` agree; `space.move` stays in `ordered()` (worktree nesting) and the drop handler. Sort within each machine: the list draws machines apart.
- **Icon cache outside `mods/`.** Saving a file under `mods/<name>/` reloads the mod; logos go to `<app home>/cache/side-tree/icons`, named by content so a changed logo is a new path (an image path that was drawn isn't drawn again from new bytes). `image()` takes paths relative to the app home.
- **Commands reach shown copies only.** Only the `spaces` copy listens with `nextCommand()` and sets the badge; with the sidebar hidden (`sidebar_button: hide`) the command does nothing. The chevron stops propagation on mouse down and click so it does not select or drag the space.
- **Drop target is the group.** With agents under a space, a drop zone on the space row alone leaves most of the group dead; put `dropZone` on the group and keep it off the row when `ctx` is set. Drops stay within one machine.
- **Frame, not fill.** The active space must not get the `selected` fill in the tree (the frame says it); otherwise hover on its rows disappears. Inactive groups need the transparent border or rows shift by 1px.
- **Copies, not symlinks.** Herdr writes its shipped mods again on every start and does not reload a mod from a symlinked folder: copy the mod and its icons, never link to `sheet-side` or `workspace-chrome`.
- **Rename every path.** Icon paths and `openOverlay({mod: ...})` must name `side-tree`, or menus and icons open the shipped `sheet-side`.
- **Layout option text.** The inherited `helpers` option description is rewritten for the tree: side-tree has no per-agent helper folds, only the layout-wide choice.
- Assumes git worktrees are detected as shipped `sheet-side` does (git common dir, per machine); an orphan worktree whose main checkout is not open stays top-level and gets its own heading.

## Done when

- `herdr-app check ~/.config/herdr-app/mods/side-tree` passes and, in a clone of this repo, `node --test tests/side-tree.test.mjs` is green.
- `herdr-app do layout.switch '{"name":"side-tree"}'` shows the sidebar with no separate Agents block; `ctrl-shift-l` switches back.
- A repo `demo` with two worktrees `feat-login` and `fix-bug`, each open as a space, shows one `demo` heading, the main checkout with the `primary` chip, both worktrees indented with the branch icon under it, and no repo name repeated in the rows.
- A worktree on a branch that differs from its name shows the branch line; one with a detached HEAD shows `(detached)`; `main`, `master` and `🚀 feat-login` on `feat-login` show none.
- An agent working shows a tinted tile with a breathing dot; waiting for input shows the `blocked` tile, dot and `!` pill; finished in another space shows the `done` dot until you look at it, then an untinted idle tile. The age column counts up.
- `hc run --bg` from an agent's terminal adds a helper row nested under that agent with a guide line; with layout option `helpers` set to `folded` it is hidden unless it is blocked.
- Clicking an agent row focuses its pane; the active space has a border frame and no fill.
- Folding a space with the chevron shows its count and top status, survives a Herdr restart, and `agent.next` then skips its agents.
- Dragging a space onto another group on the same machine moves it.
- Folding the sidebar to under 160px shows the shipped rail, and `agent.next`/`agent.prev` still follow the tree order.
- A repo with `public/favicon.svg` shows it in its heading; one without shows a monogram in the same color on every start; Project icon… replaces it and Reset goes back.
- With the order on Needs you first, a space with a blocked agent at the bottom moves to the top with a red bar while `herdr-app ls` keeps the old order; dragging does nothing, a click still selects.
- A blocked agent waiting over 5 minutes has a red tile border and a red age; a folded space shows a red 1 for it.
- With `pull_requests` on and gh logged in, a worktree on a branch with a GitHub PR shows its number; clicking opens it.
- `herdr-app do side-tree.next-blocked` focuses the blocked agent; the Dock icon shows the number of blocked agents.
