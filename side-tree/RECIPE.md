# side-tree

One sidebar instead of two lists: machine, then repo, then each worktree (space), then the agents working in it, then the sub-agents they started. A repo heading opens each repo, its worktrees sit under the main checkout, each space shows its branch on a second line, and every agent is a small status-tinted tile with its program icon right under the space it runs in. The separate Agents list is gone; `agent.next` and `agent.prev` walk the tree in the order you see it. It is a clone of Herdr's shipped `sheet-side` sidebar (0.1.21) and comes with a layout, `side-tree`, cloned from the shipped `main` layout.

![side-tree](preview.png)

## What you see

The left column of the `main` layout, 268px wide by default, theme `chrome` background, top to bottom:

- **Top row (46px)** and **footer (32px)**: as shipped: search field and sidebar button on top; machine picker and Settings at the bottom.
- **Spaces heading** with the `+` (new space), then one scrolling list that fills the rest of the column. There is no Agents block under it any more.

Inside the list, with an example repo `demo` that has a main checkout and two worktrees `feat-login` and `fix-bug`:

```
This computer                              (only when other machines exist)
demo                                       repo heading
┌───────────────────────────────────────┐  active space: framed
│ ■ demo                  [primary] ⌄   │
│   [tile] claude   Refactor auth   4m  │
└───────────────────────────────────────┘
    ⑂ feat-login                    ↑2 ⌄
      [tile] codex  Add login form   <1m
        └ ◌ ⚙ tests                        helper started by that agent
    ⑂ fix-bug                     2 ●  ›   folded: count + top status
      ⑂ hotfix/crash                       branch line (name differs)
notes                                      non-git space: no heading
```

- **Machine header (26px)**: only when another machine is known, as shipped (monitor or server icon, name, `+`, connection dot, fold chevron). A folded machine shows, before its dot, the mark of its most urgent non-idle agent (blocked over done over working).
- **Repo heading (22px, 6px above, 2px below, 8px side padding)**: the repo's name in 11.5px medium, `dim`, truncated. One per run of rows of the same repo on the same machine; the same path on two machines is two repos. Spaces outside git get no heading.
- **Space row**: 30px (28px for a worktree), plus 16px when it has a branch line. Main checkout: the shipped color square (or letter mark, layout option `space_marks`, or the name's leading emoji), then the name, `foreground` when active and `muted` otherwise. Worktree: indented 22px with a 13px branch icon in `dim`. After the name: a `primary` chip (16px high, 5px padding, 1px `border` outline, radius 4, 10px `dim`) on a main checkout that has worktrees nested under it; then ahead/behind as `↑2 ↓1` in 11.5px `dim`; the repo name is never repeated in the row since the heading says it. At the end, the fold chevron (only when the space has agents).
- **Branch line**: a second line inside the space row, 16px high, indented 24px (44px for a worktree), 11px `git-branch` icon and the branch in 11.5px `dim`. Shown only when the branch says something the name does not: hidden for `main`, `master` and a branch equal to the name (case-insensitive, leading emoji of the name ignored); `detached` when HEAD is detached.
- **Agent row (32px, radius 7)**: indented 30px under a main checkout, 50px under a worktree. A 22px tile with radius 7 holds the program icon (13px). The tile is tinted by status: background is the status color at 20% alpha (`33`), border 1px at 30% (`4d`), using theme tokens `working`, `blocked`, `done`; idle is plain `hover` with no border. In the tile's bottom-right corner sits an 11px `chrome` disc with a status dot: working is a 6px `working` dot breathing in opacity; blocked a 6px `blocked` dot; done a 5px `done` dot; idle has no badge. A blocked agent also gets the shipped `!` pill (18px, `blocked` at 15% behind `blocked` text, 10.5px semibold). Then the title in 12.5px (`muted` when idle and not focused, else `foreground`): the shipped tab/pane label, or the program name when the label is only a number. At the right, a 30px column with the age since the agent's last state change (`<1m`, `4m`, `3h`, `2d`) in 11px `dim`, blank when unknown. The focused agent's row has the `selected` background.
- **Helper row (24px)**: a sub-agent (a terminal whose `parent` is that agent, for example one started with `hc run --bg`) nests 14px further in, with tree guide lines (9px wide, 1.5px `input` lines, the branch corner rounded 6px), its status mark (hollow ring when idle or unknown), its 13px program icon and its name (or template, program, address) in 12px, `muted`, `foreground` when it is the one shown. Helpers of helpers nest again.
- **Active space**: the whole group (space row, its agents, helpers) is framed by a 1px `border` line with radius 9 and 3px padding. Frame only, no fill, so hover on rows inside stays visible. Inactive groups get the same border in transparent, so nothing shifts when the active space changes.

**Rail**: below 160px the sidebar is the shipped compact rail (76px on macOS, 44px elsewhere): one 32px cell per space with its mark and attention glyph, machine icons, no agent rows.

## How it behaves

- **Agent states**: working breathes (opacity 0.35 to 1 over 1400ms); blocked shows the dot and the `!` pill; done is a solid dot until you look at it, then the agent turns idle; idle has a plain tile and a `muted` title. An agent's tile shows the most urgent state of itself and its helpers (a done helper counts as idle), so a blocked grandchild lights its top agent.
- **Helper status**: the helper's own agent report when it has a pane; otherwise the terminal's word, with `error` read as blocked and `done` as idle. Only live terminals are listed. A helper that is itself an agent with a pane shows only under its parent, never as a top-level row.
- **Layout option `helpers`**: `show` (default) lists helpers; `folded` hides them, except an agent whose helper is blocked keeps all its helpers visible.
- **Clicks**: a space row selects the space (on mouse up, so a drag can start); right-click opens the shipped space menu. An agent row runs `pane.focus` on its pane; hover shows `space · tab`. A helper row runs `pane.focus` if it has a pane, else `terminal.peek`. The repo heading does nothing.
- **Fold a space**: the chevron at the row end (18px, 11px `dim`, `hover` on hover, tooltip "Hide agents" / "Show agents") hides the space's agents. Folded, it shows the top non-idle status mark, the number of agents and a right chevron. The choice is kept per viewer in localStorage `tree.folded` and survives restarts; ids of closed spaces are dropped on the next click.
- **Fold a machine**: click its header, as shipped (localStorage `machines.folded`).
- **Drag to reorder**: press a space row and release over another group on the same machine; the whole group, agents included, is the drop target, and a 2px `accent` line marks the side it lands on. It runs `space.move`. Worktrees stay under their main checkout.
- **Keys**: `agent.next`, `agent.prev` and `agent.select:N` follow the tree top to bottom, skipping agents in folded spaces and folded machines; this holds in the rail too.
- **Scrolling**: switching spaces from the keyboard scrolls the list so the active group shows.
- **Ages** repaint every 30 seconds while the window is visible.

Lost on purpose compared with `sheet-side`: pins, the priority sort and its "Needs you" group, the "N need you" count, the Agents heading and sort menu, and the per-agent helper chevron. Agents stay in Herdr's order (space, tab, pane) and never jump around.

## Built from

Built against Herdr desktop 0.1.21.

- **Layout** `layouts/side-tree.json`: a clone of shipped `main` (keeps `cloned_from: {name: "main", version: "0.1.21"}` and its options `pane_gaps`, `sidebar_button`, `space_marks`, `helpers`). Node tree: `root` row > `sidebar` column (268px, min 44) with `sidebar-top` block (46px, `{mod: "side-tree", props: {part: "top"}}`), `sidebar-lists` column holding only `spaces` block (weight 1, min 90, `part: "spaces"`), `sidebar-footer` block (32px, `part: "foot"`); `work` column unchanged from `main` (`tabs` with shipped `sheet-tabs`, margins, `main` terminals block, hidden `panel` with shipped `files` and `changes`). The `agents` block of `main` is removed.
- **Mod** `mods/side-tree/`: a `mod.clone` of shipped `sheet-side` 0.1.21. `mod.json` is `{"place": "none", "cloned_from": {"name": "sheet-side", "version": "0.1.21"}}`. Same `props.part` roles: `top`, `spaces`, `foot`, `menu` (popups); `agents` still exists in the code but the layout does not use it.
  - `tree.js`: pure model, no `herdr` or `gpui-kit` imports, so `node --test` loads it. `BREATH = {from: 0.35, to: 1, period: 1400}`; `agentTree(agents(), terminals())` groups agents by space with their helper rows and guide lines; `repoHeads`, `reposWithWorktrees`, `repoKey` (`machine|repo`), `branchOf`, `helperStatus`, `topStatus` (blocked 4, done 3, working 2, idle 1).
  - `tree-rows.js`: views. `treeContext` (reads once per render, calls `setAgentOrder`), `treeGroup` (one list child per space), agent tile and rows, helper rows, `foldToggle`, `primaryChip`, `branchLine`, `foldedMark`.
  - Hooks in shipped files, each marked `// ours:`: `spaces.js` (imports; `grouped` builds the context from visible rows and wraps each row with `treeGroup` and `dropZone`; `row` takes `ctx`, adds the chip, fold toggle and branch line, drops its own fill and drop zone when in the tree; `dropZone` split out of `row`; `gitTail` gets `noBranch`; the folded machine mark), `agents.js` (exports `labelsFor`, `age`, `appIcon`, `mark`; `labelsFor` takes `panes()`/`spaces()` the caller already read; `mark("working")` is the breathing dot instead of the spinner), `main.js` (the 30s repaint timer). Every `mods/sheet-side` overlay name and `mods/workspace-chrome/` icon path is renamed to `side-tree` and `mods/side-tree/icons/`.
  - Art: `icons/` holds copies of the shipped Lucide SVGs from `workspace-chrome` (branch, git-branch, chevrons, monitor, server, plus, settings, sidebar, pin, and the rest the shipped code names).
- **herdr functions**: `agents`, `terminals`, `spaces`, `panes`, `focused`, `machines`, `layout`, `layoutOptions`, `setAgentOrder`, `run`, `shared`, `theme`, `window`, `localStorage`, `openOverlay`, `cx.timer.every`. **gpui-kit**: `div`, `svg`, `image`, `.loop("opacity", BREATH)`, `ScrollHandle` with `track_scroll`/`scroll_to_item`. **Commands**: `pane.focus`, `terminal.peek`, `space.select`, `space.move`, `space.new`, `layout.resize`. It runs no programs beyond what shipped `sheet-side` already runs (git metadata and `hc` machine discovery).
- **Tests**: `node --test tests/side-tree.test.mjs` covers helper nesting and loops, headings per repo and machine, top status, model order, branch line rules with emoji and detached HEAD, helper status mapping.

## Watch out

- **One list child per space.** `SpaceList.activeAt` counts the list's direct children to scroll the active space into view; machine headers and login notes count too. Return the heading, space row and agents of a space as one `treeGroup` child, never as siblings, or keyboard switching scrolls to the wrong place.
- **Do not sort agents by `seq`.** It changes with every status report, so rows would reshuffle constantly. `agents()` already comes in space, tab, pane order.
- **`setAgentOrder` assumes one writer.** The tree calls it on every render, including the rail (`treeContext(..., collapsed = true)` only sets the order). Any other mod in the same window that also calls it (the shipped `agents` block, another sidebar) will fight over the order, and `agent.next` will follow whichever rendered last.
- **Emoji in branch compare.** A space named `🚀 feat-login` on branch `feat-login` must hide its branch line: strip the leading emoji (the shipped `EMOJI` regex in `spaces.js`, and `\p{Extended_Pictographic}` in `branchOf`) before comparing, case-insensitively.
- **No localStorage writes during render.** `tree.folded` is written only in the chevron's click handler; render only reads it. The chevron stops propagation on mouse down and click so it does not select or drag the space.
- **Drop target is the group.** With agents under a space, a drop zone on the space row alone leaves most of the group dead; put `dropZone` on the group and keep it off the row when `ctx` is set. Drops stay within one machine.
- **Frame, not fill.** The active space must not get the `selected` fill in the tree (the frame says it); otherwise hover on its rows disappears. Inactive groups need the transparent border or rows shift by 1px.
- **Copies, not symlinks.** Herdr writes its shipped mods again on every start and does not reload a mod from a symlinked folder: copy the mod and its icons, never link to `sheet-side` or `workspace-chrome`.
- **Rename every path.** Icon paths and `openOverlay({mod: ...})` must name `side-tree`, or menus and icons open the shipped `sheet-side`.
- **Layout option text.** The inherited `helpers` option description is rewritten for the tree: side-tree has no per-agent helper folds, only the layout-wide choice.
- Assumes git worktrees are detected as shipped `sheet-side` does (git common dir, per machine); an orphan worktree whose main checkout is not open stays top-level and gets its own heading.

## Done when

- `herdr-app check ~/.config/herdr-app/mods/side-tree` passes and `node --test tests/side-tree.test.mjs` is green.
- `herdr-app do layout.switch '{"name":"side-tree"}'` shows the sidebar with no separate Agents block; `ctrl-shift-l` switches back.
- A repo `demo` with two worktrees `feat-login` and `fix-bug`, each open as a space, shows one `demo` heading, the main checkout with the `primary` chip, both worktrees indented with the branch icon under it, and no repo name repeated in the rows.
- A worktree on a branch that differs from its name shows the branch line; one with a detached HEAD shows `detached`; `main`, `master` and `🚀 feat-login` on `feat-login` show none.
- An agent working shows a tinted tile with a breathing dot; waiting for input shows the `blocked` tile, dot and `!` pill; finished in another space shows the `done` dot until you look at it, then an untinted idle tile. The age column counts up.
- `hc run --bg` from an agent's terminal adds a helper row nested under that agent with a guide line; with layout option `helpers` set to `folded` it is hidden unless it is blocked.
- Clicking an agent row focuses its pane; the active space has a border frame and no fill.
- Folding a space with the chevron shows its count and top status, survives a Herdr restart, and `agent.next` then skips its agents.
- Dragging a space onto another group on the same machine moves it.
- Folding the sidebar to under 160px shows the shipped rail, and `agent.next`/`agent.prev` still follow the tree order.
