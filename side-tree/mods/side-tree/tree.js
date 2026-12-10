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

// Repos that show worktrees nested under their main checkout (they get the "primary" chip).
export const reposWithWorktrees = (rows) => new Set(rows.filter((r) => r.tree && r.g).map(repoKey));
export { repoKey };

// second line: the branch under the worktree name, when it says something new.
export function branchOf(r) {
  if (!r.g) return null;
  const b = r.g.branch;
  if (!b) return "detached";
  if (b === "master" || b === "main") return null;
  const name = r.w.name.toLowerCase();
  const label = name.replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, "");
  return b.toLowerCase() === name || b.toLowerCase() === label ? null : b;
}
