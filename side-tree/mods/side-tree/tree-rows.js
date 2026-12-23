// ours: Tree rows: repo heading, agents under their space, the active space marked by an accent bar.

import { div, svg, image } from "gpui-kit";
import { v_flex, h_flex, HoverCard } from "gpui-base";
import { agents, terminals, focused, run, setAgentOrder, layoutOptions, spaces, shared } from "herdr";
import { age, appIcon, mark, labelsFor } from "./agents.js";
import { BREATH, agentTree, repoHeads, otherHeads, guidedRows, labelsFor as rowLabels, repoKey, repoLabel, strayFolder, topStatus, urgency, monogram, monogramColors, isStale, waitingLong, stateCounts, STALE_MS } from "./tree.js";

// Everything the rows need, read once per render of the list. Runs in the rail too,
// so agent.next / agent.prev always follow the order the tree shows.
export function treeContext(rows, ps, sp, collapsed = false, icons = {}) {
  const list = agents();
  const { bySpace, listed } = agentTree(list, terminals());
  const folded = foldedSpaces();
  setAgentOrder(rows.filter((r) => !folded.has(r.w.id)).flatMap((r) => (bySpace.get(r.w.id) ?? []).map((i) => i.agent.address)));
  if (collapsed) return null; // the rail needs only the order
  const heads = repoHeads(rows), others = otherHeads(rows);
  return {
    bySpace, listed, now: Date.now(),
    labels: labelsFor(list, ps, sp),
    shown: focused()?.agent,
    heads, others, ps,
    guided: guidedRows(rows, heads, others), // ours: rows right of a heading's guide line
    rowLabels: rowLabels(rows), // ours: branch labels, numbered when two would read the same
    foldHelpers: layoutOptions().helpers === "folded",
    folded,
    icons, picked: shared("repo.icons") ?? {}, iconMode: layoutOptions().project_icons ?? "auto",
    names: shared("repo.names") ?? {}, // ours: project names picked from the heading's menu
    repoSpaces: countBy(rows, repoKey),
    projectOf: new Map(rows.filter((r) => r.g).map((r) => [r.w.id, repoLabel(r.g, shared("repo.names") ?? {})])),
    stale: staleSpaces(sp, list, bySpace),
  };
}

const countBy = (rows, key) => {
  const counts = new Map();
  for (const r of rows) { const k = key(r); if (k) counts.set(k, (counts.get(k) ?? 0) + 1); }
  return counts;
};

// Each space's most urgent agent state (helpers included), for the status order.
export function spaceStates() {
  const { bySpace } = agentTree(agents(), terminals());
  return new Map([...bySpace].map(([id, items]) => [id, topStatus(items.map((i) => i.state))]));
}

// Spaces drawn faded (layout option fade_idle). First sightings are kept per viewer, written
// only when a new space shows up.
function staleSpaces(sp, list, bySpace) {
  if ((layoutOptions().fade_idle ?? "on") === "off") return new Set();
  let seen;
  try { seen = JSON.parse(localStorage.getItem("tree.seen") ?? "{}") ?? {}; } catch { seen = {}; }
  const now = Date.now();
  // Spaces out of sight (a machine away) keep their entry; entries older than a month go.
  if (sp.some((s) => !(s.id in seen))) {
    const live = new Set(sp.map((s) => s.id));
    seen = Object.fromEntries([...Object.entries(seen).filter(([id, at]) => live.has(id) || now - at < 30 * STALE_MS),
      ...sp.filter((s) => !(s.id in seen)).map((s) => [s.id, now])]);
    try { localStorage.setItem("tree.seen", JSON.stringify(seen)); } catch {}
  }
  const times = new Map();
  for (const a of list) if (a.since != null) times.set(a.space, [...(times.get(a.space) ?? []), a.since]);
  const busy = new Set([...bySpace].filter(([, items]) => items.some((i) => i.state !== "idle")).map(([id]) => id));
  return new Set(sp.filter((s) => isStale(s, times.get(s.id) ?? [], seen[s.id], now, busy.has(s.id))).map((s) => s.id));
}

// Spaces whose agents are folded away: a per-viewer choice, written only on click.
export function foldedSpaces() {
  try { return new Set(JSON.parse(localStorage.getItem("tree.folded") ?? "[]")); } catch { return new Set(); }
}
export function toggleFold(id, cx) {
  const live = new Set(spaces().map((s) => s.id));
  const folded = new Set([...foldedSpaces()].filter((x) => live.has(x)));
  folded.has(id) ? folded.delete(id) : folded.add(id);
  localStorage.setItem("tree.folded", JSON.stringify([...folded]));
  cx.notify();
}

// The chevron at a space row's end, only when the space has agents; folded, it shows how many
// and the most urgent status among them.
export function foldToggle(t, ctx, id) {
  const items = ctx.bySpace.get(id) ?? [];
  if (!items.length) return null;
  const folded = ctx.folded.has(id);
  const state = topStatus(items.map((i) => i.state));
  return h_flex().id(`tree-fold-${id}`).flex_none().h(18).px(3).gap(3).rounded(4).items_center()
    .text_size(11).text_color(t.dim).cursor_pointer().hover((s) => s.bg(t.hover).text_color(t.foreground))
    .tooltip(folded ? "Show agents" : "Hide agents")
    .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
    .on_click((_e, cx) => { cx.stop_propagation(); toggleFold(id, cx); })
    .when(folded, (el) => el.children(countPills(t, items)))
    .child(svg(`mods/side-tree/icons/chevron-${folded ? "right" : "down"}.svg`).size(11));
}

// A folded space's agents at a glance: a colored count per state that needs a look, else how many.
const PILL = { blocked: "blocked", done: "done", working: "working" };
function countPills(t, items) {
  const counts = stateCounts(items);
  const pills = Object.keys(PILL).filter((k) => counts[k] > 0).map((k) => h_flex().h(15).px(5).rounded(8).items_center()
    .text_size(10.5).font_medium().text_color(t[k] ?? t.accent).bg(tint(t[k] ?? t.accent, "26", t.hover))
    .tooltip(`${counts[k]} ${k}`).child(String(counts[k])));
  return pills.length ? pills : [div().child(String(items.length))];
}

// A pull request after the space's name: its number, colored by state; a click opens it.
const PR_TONE = { open: "ansi2", failing: "blocked", draft: "dim", merged: "ansi5", closed: "dim" };
const PR_SAYS = { open: "open", failing: "checks failing", draft: "draft", merged: "merged", closed: "closed" };
export function prBadge(t, pr) {
  const color = t[PR_TONE[pr.kind]] ?? t.dim;
  const checks = pr.kind === "open" && pr.checks ? ` · checks ${pr.checks}` : "";
  return h_flex().id(`tree-pr-${pr.number}`).flex_none().h(16).px(5).mr(2).gap(3).rounded(4).items_center()
    .text_size(10.5).font_medium().text_color(color).bg(tint(color, "1f", t.hover)).cursor_pointer()
    .hover((s) => s.bg(tint(color, "38", t.hover)))
    .tooltip(`#${pr.number} ${pr.title} (${PR_SAYS[pr.kind]}${checks})`)
    .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
    .on_click((_e, cx) => { cx.stop_propagation(); cx.open_url(pr.url); })
    .child(svg(`mods/side-tree/icons/${pr.kind === "merged" ? "git-merge" : "git-pull-request"}.svg`).size(10))
    .child(`${pr.number}${pr.kind === "failing" ? " ✕" : ""}`);
}

// ours: the card a space row opens when the pointer rests on it: where it is, its PR, its agents.
// Built only for the row under the pointer (the card's content is part of every render).
const STATE_WORD = { blocked: "needs you", done: "done", working: "working", idle: "idle" };
export function spaceCard(t, w, g, pr, ctx, name = w.name, folder = w.folder, nogit = true) {
  const items = ctx.bySpace.get(w.id) ?? [];
  const line = (...parts) => h_flex().gap(6).items_center().min_w(0).text_color(t.muted).children(parts.filter(Boolean));
  const where = g ? [repoLabel(g, ctx.names), g.branch && g.branch !== "(detached)" ? g.branch : "detached"].join(" · ") : folder || "~";
  const kind = g ? KIND[g.linked ? "worktree" : "main"] : nogit ? KIND.plain : null; // ours: what the folder is; none while git is pending
  const sync = g && (g.ahead || g.behind) ? [g.ahead ? `↑${g.ahead}` : "", g.behind ? `↓${g.behind}` : ""].filter(Boolean).join(" ") : "";
  const changed = Math.max(0, ...(w.tabs ?? []).map((x) => x.changed_at ?? 0), ...items.map((i) => i.agent.since ?? 0));
  return v_flex().w(280).px(11).py(9).gap(5).rounded(9).bg(t.popover ?? t.chrome).border_1().border_color(t.border).shadow_lg()
    .text_size(12).text_color(t.foreground)
    .child(h_flex().gap(6).items_center()
      .child(div().flex_1().min_w(0).truncate().font_semibold().child(name))
      .when(Boolean(w.machine), (el) => el.child(div().flex_none().text_size(11).text_color(t.dim).child(w.machine))))
    .when(Boolean(kind), (el) => el.child(line(svg(`mods/side-tree/icons/${kind.icon}.svg`).size(11).flex_none(), div().flex_none().child(kind.says.replace(/^Space /, "")),
      div().flex_1().min_w(0).truncate().text_size(11).text_color(t.dim).child(shortPath(g?.top ?? folder)))))
    .child(line(svg("mods/side-tree/icons/git-branch.svg").size(11).flex_none(), div().flex_1().min_w(0).truncate().child(where),
      sync && div().flex_none().text_size(11).child(sync)))
    .when(Boolean(pr), (el) => el.child(line(svg("mods/side-tree/icons/git-pull-request.svg").size(11).flex_none(),
      div().flex_1().min_w(0).truncate().child(`#${pr.number} ${pr.title}`),
      div().flex_none().text_size(11).text_color(t.dim).child(pr.kind === "open" && pr.checks ? `checks ${pr.checks}` : pr.kind))))
    .when(items.length > 0, (el) => el.child(div().h(1).my(2).bg(t.border)).children(items.map((i) => h_flex().gap(7).items_center()
      .child(mark(t, i.state, true))
      .child(div().flex_1().min_w(0).truncate().child(agentTitle(i.agent, ctx.labels.get(i.agent.address))))
      .when(i.helpers.length > 0, (row) => row.child(div().flex_none().text_size(11).text_color(t.dim).child(`+${i.helpers.length}`)))
      .child(div().flex_none().text_size(11).text_color(i.state === "blocked" ? t.blocked : t.dim)
        .child(`${STATE_WORD[i.state] ?? i.state}${i.agent.since == null ? "" : ` · ${age(ctx.now - i.agent.since)}`}`)))))
    .when(changed > 0, (el) => el.child(div().text_size(11).text_color(t.dim).child(`Last change ${age(ctx.now - changed)} ago`)));
}

const shortPath = (p) => String(p ?? "").replace(/^\/(Users|home)\/[^/]+/, "~");

export function withCard(row, id, card) {
  return HoverCard.new(`tree-card-${id}`).anchor("top_left").open_delay(700).close_delay(120).trigger(row)
    .when(Boolean(card), (el) => el.content(card));
}

// The most urgent agent among some rows: a folded machine still says when one needs you.
export const foldedMark = (t, ctx, rows) => {
  const state = topStatus(rows.flatMap((r) => (ctx.bySpace.get(r.w.id) ?? []).map((i) => i.state)));
  return state && state !== "idle" ? mark(t, state, true) : null;
};

// The sidebar is dark when its background is: monogram colors follow.
const isDark = (t) => {
  const c = String(t.chrome ?? t.background ?? "#000000");
  if (!/^#[0-9a-f]{6}/i.test(c)) return true;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b < 140;
};

// A project's mark: the picked image, else the repo's logo, else letters on a tint of the name's hue.
export function projectIcon(t, ctx, g, size = 16) {
  const path = ctx.iconMode === "off" ? null : ctx.picked[g.repo] ?? (ctx.iconMode === "auto" ? ctx.icons[g.repo] : null);
  if (path) return div().size(size).flex_none().rounded(4).overflow_hidden().child(image(path).size(size));
  const { fg, bg } = monogramColors(g.name, isDark(t));
  const letters = monogram(g.name);
  return h_flex().size(size).flex_none().rounded(4).bg(bg).items_center().justify_center()
    .text_size(letters.length > 1 ? size * 0.53 : size * 0.62).font_bold().text_color(fg).child(letters);
}

// The repo's folder from its key (the common git dir, `.git` dropped).
const repoFolder = (g) => { try { return JSON.parse(g.repo)[1].replace(/\/\.git$/, ""); } catch { return g.name; } };
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

// The project: a git repo, not a space. Its name and icon are the mod's own (repo.names, repo.icons),
// set from its menu; the folder stays as it is.
const repoHeading = (t, ctx, r) => {
  const g = r.g, name = repoLabel(g, ctx.names);
  const count = ctx.repoSpaces.get(repoKey(r)) ?? 1;
  return h_flex().id(`tree-repo-${r.w.id}`).h(24).mt(6).mb(1).px(8).gap(8).flex_none().items_center().rounded(6)
    .text_size(ctx.iconMode === "off" ? 11.5 : 12).font_medium().text_color(ctx.iconMode === "off" ? t.dim : t.muted)
    .hover((s) => s.bg(t.hover))
    .tooltip(`Project (git repo) · ${repoFolder(g)} · ${plural(count, "space")} open${name !== g.name ? ` · folder ${g.name}` : ""}`)
    .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
    .on_mouse_down("right", (_e, cx) => { cx.stop_propagation(); ctx.repoMenu?.(r.w, g, cx); })
    .when(ctx.iconMode !== "off", (el) => el.child(projectIcon(t, ctx, g)))
    .child(div().flex_1().min_w(0).truncate().child(name));
};

// ours: spaces outside git get their own heading once the machine shows a repo.
const otherHeading = (t, id) => h_flex().id(`tree-no-repo-${id}`).h(24).mt(6).mb(1).px(8).flex_none().items_center()
  .text_size(11.5).font_medium().text_color(t.dim).tooltip("Spaces whose folder is not in a git repo").child("No repo");

// ours: a space row's mark says what its folder is. Main checkout: a branch; worktree: a fork;
// outside git: a terminal. Only a worktree takes the space's color; the shape says the kind on its own.
const KIND = {
  main: { icon: "git-branch", says: "Space in the main checkout" },
  worktree: { icon: "git-fork", says: "Space in a worktree" },
  plain: { icon: "square-terminal", says: "Space outside git" },
};
export function spaceMark(t, id, kind, fill, where) {
  const k = KIND[kind];
  return h_flex().id(`space-kind-${id}`).w(15).flex_none().items_center().justify_center()
    .tooltip([k.says, ...where].filter(Boolean).join(" · "))
    .child(svg(`mods/side-tree/icons/${k.icon}.svg`).size(14).text_color(kind === "worktree" ? fill : t.dim)); // ours: color only on worktrees
}

// ours: plain text under the label (no icon: the fork mark already means "worktree", a second
// branch-like glyph read as the same thing).
export const branchLine = (t, text, indent) => h_flex().h(16).pl(indent).pr(8).flex_none().items_center()
  .text_size(11.5).text_color(t.dim)
  .child(div().flex_1().min_w(0).truncate().child(text === "detached" ? "detached HEAD" : text));

// Agent tile: the program icon on a tile tinted by status, a small status badge at its corner.
const TILE = 22;
const STATUS_KEY = { working: "working", blocked: "blocked", done: "done" };
const tint = (color, alpha, fallback) => (/^#[0-9a-f]{6}/i.test(String(color)) ? `${String(color).slice(0, 7)}${alpha}` : fallback);

function tileIcon(program, t) {
  if (!program?.icon) return div().size(6).rounded_full().bg(t.dim);
  return program.tint ? svg(program.icon).size(13).flex_none().text_color(t.foreground) : image(program.icon).size(13).flex_none();
}

function statusBadge(t, status) {
  const key = STATUS_KEY[status];
  if (!key) return null;
  const color = t[key] ?? t.accent;
  const inner = status === "working"
    ? div().size(6).rounded_full().bg(color).loop("opacity", BREATH)
    : div().size(status === "blocked" ? 6 : 5).rounded_full().bg(color);
  return h_flex().absolute().right(-3).bottom(-3).size(11).rounded_full().bg(t.chrome).items_center().justify_center().child(inner);
}

export function agentTile(t, program, status, loud = false) {
  const key = STATUS_KEY[status];
  const b = statusBadge(t, status);
  return h_flex().relative().size(TILE).flex_none().rounded(7).items_center().justify_center()
    .bg(key ? tint(t[key] ?? t.accent, "33", t.hover) : t.hover)
    .when(Boolean(key) && !loud, (el) => el.border_1().border_color(tint(t[key] ?? t.accent, "4d", t.border)))
    .when(loud, (el) => el.border_2().border_color(t.blocked ?? t.accent))
    .child(tileIcon(program, t))
    .when(Boolean(b), (el) => el.child(b));
}

function agentTitle(a, entry) {
  const label = entry?.detail ?? entry?.label ?? a.title ?? "";
  return /^\d+$/.test(label) || !label ? a.program?.name || label : label;
}

function agentRow(t, item, ctx, indent, g) {
  const a = item.agent;
  const cwd = ctx.ps.find((p) => p.pane === a.pane)?.cwd;
  const stray = strayFolder(cwd, g);
  const state = item.state ?? a.status;
  const long = waitingLong(a.status, a.since, ctx.now); // ours: waiting on the person for a while

  return h_flex().id(`tree-agent-${a.address}`).h(32).pl(indent).pr(10).gap(6).rounded(7).flex_none().items_center()
    .when(a.focused, (el) => el.bg(t.selected)).hover((s) => s.bg(t.hover)).cursor_pointer()
    .tooltip([ctx.projectOf.get(a.space), a.space_name, a.tab_name].filter(Boolean).join(" / ") + (stray ? ` · runs in ${shortPath(cwd)}` : "")) // ours: project / space / tab
    .on_click(() => run("pane.focus", { pane: a.pane }))
    .child(agentTile(t, a.program, state, long))
    .when(state === "blocked", (el) => el.child(mark(t, "blocked", true)))
    .child(div().flex_1().min_w(0).truncate().text_size(12.5)
      .text_color(a.status === "idle" && !a.focused ? t.muted : t.foreground).child(agentTitle(a, ctx.labels.get(a.address))))
    .when(Boolean(stray), (el) => el.child(div().flex_none().max_w(90).truncate().px(5).rounded(4).bg(t.hover)
      .text_size(10.5).text_color(t.muted).child(stray)))
    .child(div().w(30).flex_none().flex().justify_end().text_size(11).text_color(long ? t.blocked : t.dim)
      .when(long, (el) => el.font_medium()).child(a.since == null ? "" : age(ctx.now - a.since)));
}

function helperRow(t, parent, { terminal: k, status, lines }, ctx, indent) {
  const pic = appIcon(k.program, 13, t);
  const on = k.address === ctx.shown;
  return h_flex().id(`tree-helper-${parent}-${k.address}`).h(24).pl(indent + 10).pr(8).rounded(7).flex_none().items_center()
    .when(on, (el) => el.bg(t.selected)).hover((s) => s.bg(t.hover)).cursor_pointer()
    .on_click(() => run(ctx.listed.has(k.address) ? "pane.focus" : "terminal.peek", { terminal: k.address }))
    .children(lines.map((line) => div().self_start().mt(-4).w(9).h(16).mr(4).flex_none()
      .when(Boolean(line), (el) => el.border_l(1.5).border_color(t.input))
      .when(line === "└" || line === "├", (el) => el.border_b(1.5).rounded_bl(6))))
    .child(div().mr(6).child(mark(t, urgency(status) > 0 ? status : "idle", true))) // no status: hollow ring
    .when(Boolean(pic), (el) => el.child(div().mr(6).child(pic)))
    .child(div().flex_1().min_w(0).truncate().text_size(12).text_color(on ? t.foreground : t.muted)
      .child(k.name || k.template || k.program?.name || k.address));
}

// One space as one list child: [repo heading] + [space row + its agents], marked by an accent bar when active.
// One child per space keeps the list's scroll-to-active index right.
export function treeGroup(t, r, spaceRow, ctx) {
  const indent = 30; // ours: every space of a repo sits at one level; its mark says main or worktree
  const items = ctx.bySpace.get(r.w.id) ?? [];
  const body = v_flex().flex_none().gap(1)
    .child(spaceRow)
    .children((ctx.folded.has(r.w.id) ? [] : items).flatMap((item) => [
      agentRow(t, item, ctx, indent, r.g),
      // The layout's "helpers folded" option hides them, unless one needs you.
      ...(ctx.foldHelpers && !item.helpers.some((h) => h.status === "blocked") ? []
        : item.helpers.map((h) => helperRow(t, item.agent.address, h, ctx, indent + 14))),
    ]));
  // The active space: an accent bar at its left edge (a full frame read as a stuck hover); same box either way.
  const marked = body.relative().p(4) // 4 = old 3px padding + 1px border: rows keep their place
    .when(Boolean(r.w.active), (el) => el.child(div().absolute().left(0).top(6).bottom(6).w(2).rounded(1).bg(t.accent)));
  return v_flex().id(`tree-space-${r.w.id}`).flex_none().relative()
    // Moved up by the status order because an agent in it needs you: a thin bar says why.
    .when(Boolean(ctx.raised?.has(r.w.id)), (el) => el.child(div().absolute().left(-6).top(ctx.heads.has(r.w.id) || ctx.others.has(r.w.id) ? 10 : 6).bottom(6).w(3).rounded(2).bg(t.blocked)))
    .when(ctx.heads.has(r.w.id), (el) => el.child(repoHeading(t, ctx, r)))
    .when(ctx.others.has(r.w.id), (el) => el.child(otherHeading(t, r.w.id)))
    .child(underHeading(t, ctx, r, marked.my(1).when(ctx.stale.has(r.w.id), (el) => el.opacity(0.5))));
}

// ours: under a heading (project or No repo) the spaces move right of a thin guide line that runs
// from the heading's icon down through its spaces, so the group reads as one block. Consecutive
// spaces' lines join; a row outside any heading's block (no repo on its machine, git check pending)
// does not move.
function underHeading(t, ctx, r, body) {
  if (!ctx.guided.has(r.w.id)) return body;
  return div().relative().pl(GUIDE_INDENT)
    .child(div().absolute().left(15).top(0).bottom(0).w(1).bg(t.border))
    .child(body);
}
const GUIDE_INDENT = 14;
