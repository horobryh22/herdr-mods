// ours: pure model for the tree. No herdr/gpui-kit imports, so node --test can load it.

// The "working" mark: a dot breathing in opacity (replaces the spinning arc).
export const BREATH = { from: 0.35, to: 1, period: 1400 };

export const rank = { blocked: 4, done: 3, working: 2, idle: 1 };
export const urgency = (status) => rank[status] ?? 0;
export const topStatus = (statuses) => statuses.reduce((top, next) => (urgency(next) > urgency(top) ? next : top), null);

// A helper's status: its own agent report when it has a pane, else the terminal's word.
export function helperStatus(terminal, listed) {
  return listed.get(terminal.address)
    ?? (terminal.status === "error" ? "blocked" : terminal.status === "done" ? "idle" : terminal.status);
}

// Agents grouped by space, each with its helpers (terminals started by it, recursively)
// as rows with tree guide lines. Helpers never show as top-level agents.
export function agentTree(agentList, terminalList) {
  const listed = new Map(agentList.map((a) => [a.address, a.status]));
  const families = new Map();
  for (const k of terminalList) {
    if (!k.parent || k.state !== "live") continue;
    if (!families.has(k.parent)) families.set(k.parent, []);
    families.get(k.parent).push(k);
  }
  const tree = (parent, lead = [], seen = new Set([parent])) => {
    const members = (families.get(parent) ?? []).filter((k) => !seen.has(k.address));
    return members.flatMap((k, i) => {
      const last = i === members.length - 1;
      const row = { terminal: k, status: helperStatus(k, listed), lines: [...lead, last ? "└" : "├"] };
      return [row, ...tree(k.address, [...lead, last ? "" : "│"], new Set([...seen, k.address]))];
    });
  };
  const helpers = new Map(agentList.map((a) => [a.address, tree(a.address)]));
  const nested = new Set([...helpers.values()].flatMap((rows) => rows.map((r) => r.terminal.address)));
  const bySpace = new Map();
  for (const a of agentList) {
    if (nested.has(a.address)) continue;
    const kids = helpers.get(a.address);
    const state = topStatus([a.status, ...kids.map((k) => (k.status === "done" ? "idle" : k.status))]);
    if (!bySpace.has(a.space)) bySpace.set(a.space, []);
    bySpace.get(a.space).push({ agent: a, state, helpers: kids });
  }
  // agents() already comes in space, tab, pane order; keep it (seq changes with every status).
  return { bySpace, listed };
}

// A repo per machine: the same path on two machines is two repos.
const repoKey = (r) => (r.g ? `${r.w.machine ?? ""}|${r.g.repo}` : null);

// Which space rows open a repo group: the first non-worktree row of each run of one repo.
// rows: [{ w, g, tree }] in display order (g: git info or null).
export function repoHeads(rows) {
  const heads = new Set();
  let previous = null;
  for (const r of rows) {
    const repo = repoKey(r);
    if (repo && !r.tree && repo !== previous) heads.add(r.w.id);
    previous = repo;
  }
  return heads;
}

export { repoKey };

// Which space rows open the "No repo" group: the first non-git row of each run, per machine, once
// that machine shows any repo (without repos the heading says nothing).
// A row whose git check is pending or unsure (nogit === false) is not counted as outside git.
export function otherHeads(rows) {
  const heads = new Set();
  const withRepo = new Set(rows.filter((r) => r.g).map((r) => r.w.machine ?? null));
  const lastOut = new Map(); // machine -> was its previous row outside git
  for (const r of rows) {
    const machine = r.w.machine ?? null;
    const out = !r.g && r.nogit !== false;
    if (out && withRepo.has(machine) && !lastOut.get(machine)) heads.add(r.w.id);
    lastOut.set(machine, out);
  }
  return heads;
}

// Which space rows sit in a heading's block (moved right of its guide line): a row that opens a
// heading, or one that continues the block above it on the same machine (same repo, or outside git
// under a No repo heading). Pending rows and non-git rows on a machine without repos stay out.
export function guidedRows(rows, heads, others) {
  const out = new Set();
  const last = new Map(); // machine -> block key of the previous row, null when it was outside a block
  for (const r of rows) {
    const machine = r.w.machine ?? null;
    const key = r.g ? repoKey(r) : r.nogit !== false ? "no-repo" : null;
    const on = heads.has(r.w.id) || others.has(r.w.id) || (key !== null && last.get(machine) === key);
    if (on) out.add(r.w.id);
    last.set(machine, on ? key : null);
  }
  return out;
}

// Unnamed git rows of one repo on the same branch would all read "master": the first keeps the
// branch, the next get "master 2", "master 3" (Herdr numbers same-named spaces the same way).
export function labelsFor(rows) {
  const labels = new Map(), seen = new Map();
  for (const r of rows) {
    const label = rowLabel(r.w, r.g);
    if (!r.g || r.w.named || label === r.w.name) { labels.set(r.w.id, label); continue; }
    const k = `${repoKey(r)}|${label}`;
    const n = (seen.get(k) ?? 0) + 1;
    seen.set(k, n);
    labels.set(r.w.id, n === 1 ? label : `${label} ${n}`);
  }
  return labels;
}

const isDetached = (b) => !b || b === "(detached)";
const branchName = (b) => (isDetached(b) ? "detached" : b);

// A row's label: a name someone gave it, else its branch (the repo is in the heading, so the
// row never repeats it), else Herdr's own name (the folder outside git; a detached HEAD too,
// so two of them stay apart).
export function rowLabel(w, g) {
  return !w.named && g && !isDetached(g.branch) ? g.branch : w.name;
}

// What a space row is: its folder is the repo's main checkout, a linked worktree, or outside git.
export const spaceKind = (g) => (!g ? "plain" : g.linked ? "worktree" : "main");

// An agent working outside its space's repo: the heading names the first terminal's repo, so such a
// row says its own folder ("~" for a home folder). null: inside the repo, or nothing to compare.
export function strayFolder(cwd, g) {
  if (!cwd || !g?.top) return null;
  const at = cwd.replace(/\/+$/, "") || "/", top = g.top.replace(/\/+$/, "");
  if (at === top || at.startsWith(`${top}/`)) return null;
  return /^(\/(Users|home)\/[^/]+|\/root)$/.test(at) ? "~" : at.split("/").pop() || "/";
}

// A repo heading's text: the name picked for it (repo.names), else its folder's name.
export const repoLabel = (g, names) => (names?.[g.repo] || g.name);

// second line: the branch under the label, when it is not main/master and the label doesn't already say it.
export function branchOf(r) {
  if (!r.g) return null;
  const b = branchName(r.g.branch);
  if (isDetached(r.g.branch)) return r.w.name.toLowerCase() === b ? null : b;
  if (b === "master" || b === "main") return null; // the gray folder mark says "main checkout on its main branch"
  const name = r.w.name.toLowerCase();
  const label = name.replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, "");
  return b.toLowerCase() === name || b.toLowerCase() === label ? null : b;
}

// Project icons: a picked image, else the repo's own logo, else a monogram in a color hashed from the name.
// Files looked for in a repo's top folder, first found wins (no globs: the list is the whole search).
export const ICON_FILES = [
  ".idea/icon.svg", ".idea/icon.png",
  "public/favicon.svg", "public/logo.svg", "public/icon.svg", "public/favicon.png", "public/logo.png",
  "public/apple-touch-icon.png", "public/favicon.ico",
  "app/icon.svg", "app/icon.png", "src/app/icon.svg", "src/app/icon.png", "app/favicon.ico", "src/app/favicon.ico",
  "static/favicon.svg", "static/favicon.png", "static/favicon.ico",
  "assets/logo.svg", "assets/logo.png", "assets/icon.svg", "assets/icon.png",
  "docs/logo.svg", "docs/logo.png", ".github/logo.svg", ".github/logo.png",
  "logo.svg", "logo.png", "icon.svg", "icon.png", "favicon.svg", "favicon.png", "favicon.ico",
];

// One or two letters: the first letters of the first two words (kebab, snake, dots, spaces, camelCase).
export function monogram(name) {
  const words = String(name ?? "").replace(/^\p{Extended_Pictographic}️?\s*/u, "")
    .replace(/([a-z])([A-Z])/g, "$1 $2").split(/[\s\-_.]+/).filter((w) => /[\p{L}\p{N}]/u.test(w));
  const first = (w) => [...w].find((c) => /[\p{L}\p{N}]/u.test(c)) ?? "";
  return (words.slice(0, 2).map(first).join("") || "?").toUpperCase();
}

// FNV-1a: the same name gets the same hue on every machine and every run.
export function hue(name) {
  let h = 0x811c9dc5;
  for (const c of String(name ?? "")) {
    h ^= c.codePointAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h % 360;
}

const hex = (h, s, l) => {
  const f = (n) => {
    const k = (n + h / 30) % 12;
    const c = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(c * 255).toString(16).padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
};

// Letter and tile colors for a dark or light sidebar: a soft tile in the hue, the letters stronger.
export function monogramColors(name, dark) {
  const h = hue(name);
  return dark
    ? { fg: hex(h, 0.8, 0.8), bg: `${hex(h, 0.6, 0.55)}52` }
    : { fg: hex(h, 0.65, 0.36), bg: `${hex(h, 0.6, 0.5)}24` };
}

// Status order, for drawing only: the person's drag order stays the model's order.
// A group is a space with the worktree spaces drawn under it; it moves as one, by its most
// urgent agent. "attention": groups with a blocked agent go first, the rest keep their place.
// "status": blocked, done, working, idle, then spaces without agents. Ties keep the given order.
// rows: [{ w, tree }] in drawn order; stateOf(spaceId) -> status or null.
export const ORDERS = ["manual", "attention", "status"];
export function orderGroups(rows, stateOf, mode) {
  const groups = [];
  for (const r of rows) {
    if (!r.tree || !groups.length) groups.push([]);
    groups[groups.length - 1].push(r);
  }
  const rankOf = (g) => urgency(topStatus(g.map((r) => stateOf(r.w.id))));
  const key = mode === "attention" ? (g) => (rankOf(g) === rank.blocked ? 0 : 1)
    : mode === "status" ? (g) => -rankOf(g) : () => 0;
  // Machines stay apart, as the sidebar draws them: this computer first, then the others by name.
  const machine = (g) => g[0].w.machine ?? "";
  const sorted = groups.map((g, i) => ({ g, i, k: key(g), m: machine(g) }))
    .sort((a, b) => (a.m === b.m ? 0 : a.m < b.m ? -1 : 1) || a.k - b.k || a.i - b.i);
  // Groups drawn higher than their place within their machine, with a blocked agent: a mark says why they moved.
  const place = (list) => new Map(list.map((s, at) => [s, list.slice(0, at).filter((x) => x.m === s.m).length]));
  const before = place([...sorted].sort((a, b) => a.i - b.i)), after = place(sorted);
  const raised = new Set(sorted.filter((s) => after.get(s) < before.get(s) && rankOf(s.g) === rank.blocked).map((s) => s.g[0].w.id));
  return { rows: sorted.flatMap((s) => s.g), raised };
}

// While the pointer is over the list, keep the order it last showed (new rows go last),
// so a row doesn't move away just before a click.
export function holdOrder(rows, previous) {
  const at = new Map(previous.map((id, i) => [id, i]));
  let last;
  const keyed = rows.map((r, i) => {
    // A new worktree stays under the row it follows (its repo), not at the end.
    const k = at.get(r.w.id) ?? (r.tree && last !== undefined ? last + 1e-3 : Infinity);
    last = k;
    return { r, i, k };
  });
  return keyed.sort((a, b) => a.k - b.k || a.i - b.i).map((x) => x.r);
}

// A space nobody touched for a day draws faded. Activity: its tabs' last state change and its
// agents' last report; before either, when this sidebar first saw it. The shown space never fades,
// nor one with an agent working, waiting or just done (busy).
export const STALE_MS = 24 * 60 * 60 * 1000;
export function isStale(space, agentTimes, firstSeen, now, busy = false) {
  if (space.active || busy) return false;
  const times = [...(space.tabs ?? []).map((t) => t.changed_at), ...agentTimes, firstSeen].filter((x) => typeof x === "number");
  return times.length > 0 && now - Math.max(...times) > STALE_MS;
}

// An agent that has been waiting for the person this long gets louder.
export const WAITING_MS = 5 * 60 * 1000;
export const waitingLong = (status, since, now) => status === "blocked" && since != null && now - since > WAITING_MS;

// How many agents of a space are in each state that needs a look, for a folded space.
export function stateCounts(items) {
  const counts = { blocked: 0, done: 0, working: 0, idle: 0 };
  for (const i of items) counts[i.state in counts ? i.state : "idle"]++;
  return counts;
}

// Pull requests (layout option pull_requests): the newest PR for a branch, from `gh pr list --json`.
export const PR_FIELDS = "number,state,isDraft,headRefName,headRepositoryOwner,url,title,statusCheckRollup";
const FAILED = new Set(["FAILURE", "TIMED_OUT", "CANCELLED", "ACTION_REQUIRED", "STARTUP_FAILURE", "ERROR"]);
const RUNNING = new Set(["IN_PROGRESS", "QUEUED", "PENDING", "WAITING", "REQUESTED", "EXPECTED"]);
export function checksOf(rollup) {
  const states = (rollup ?? []).map((c) => c.conclusion || c.state || c.status).filter(Boolean);
  if (states.some((s) => FAILED.has(s))) return "failing";
  if (states.some((s) => RUNNING.has(s))) return "pending";
  return states.length ? "passing" : null;
}
// branch -> { number, kind: open | draft | failing | merged | closed, checks, url, title }; the list comes newest first.
// Only PRs from branches of `owner` (the origin's owner): a fork's "fix" or "patch-1" is someone else's branch.
export function prsByBranch(list, owner = null) {
  const out = new Map();
  for (const p of list ?? []) {
    if (!p?.headRefName || out.has(p.headRefName)) continue;
    if (owner && String(p.headRepositoryOwner?.login ?? "").toLowerCase() !== owner.toLowerCase()) continue;
    const checks = checksOf(p.statusCheckRollup);
    const kind = p.state === "MERGED" ? "merged" : p.state === "CLOSED" ? "closed"
      : p.isDraft ? "draft" : checks === "failing" ? "failing" : "open";
    out.set(p.headRefName, { number: p.number, kind, checks, url: p.url, title: p.title ?? "" });
  }
  return out;
}
// A GitHub remote URL (https or ssh) as "owner/name", else null: only these get PR lookups.
export function githubRepo(url) {
  const m = /^(?:https:\/\/(?:[^@/]+@)?|ssh:\/\/git@|git@)github\.com[/:]([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/.exec(String(url ?? "").trim());
  return m ? `${m[1]}/${m[2]}` : null;
}
export const isGitHub = (url) => githubRepo(url) !== null;
