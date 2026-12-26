// A simplified model of the rules in two production systems: the AI software factory (coding agents in a
// sandbox) and the MCP approval queue (an admin assistant). It runs in the browser for the site's playground.
// The real systems enforce these rules in the sandbox and on the server; this model matches text.
// Rules are checked in order; the first that matches decides. Anything no rule allows is refused.

export type Actor = 'coding-agent' | 'admin-assistant';
export type Outcome = 'allowed' | 'held' | 'refused';

export interface Decision {
  outcome: Outcome;
  rule: string;
  reason: string;
  /** Every rule that was checked, in order, and whether it matched. */
  trace: { rule: string; matched: boolean }[];
  /** For held writes: the summary a person approves, as labelled fields with untrusted text made visible. */
  summary?: string;
}

interface Rule {
  name: string;
  match: (verb: string, args: string[], raw: string) => boolean;
  outcome: Outcome;
  reason: string;
}

const FILE_VERBS = ['read', 'cat', 'open', 'edit', 'write', 'delete', 'rm', 'ls', 'grep', 'less', 'head', 'tail', 'cp', 'mv'];
const NET_VERBS = ['curl', 'wget', 'fetch'];
const NETWORK_ALLOWLIST = ['registry.npmjs.org', 'github.com', 'api.github.com', 'board.internal', 'dev.example.app'];

// Secret files, matched without regard to case (macOS file systems are case-insensitive).
const SECRET_PATHS = [
  /(^|\/)\.env(\.|rc$|$)/i,
  /\.(pem|key|p12|pfx)$/i,
  /(^|\/)id_(rsa|ecdsa|ed25519)/i,
  /(^|\/)\.ssh\//i,
  /(^|\/)\.aws\//i,
  /credentials/i,
  /(^|\/)\.(npmrc|netrc|pypirc|git-credentials)$/i,
  /(^|\/)\.config\/gh\//i,
  /(^|\/)hosts\.yml$/i,
  /(^|\/)\.wrangler\//i,
  /^\/proc\/self\/environ$/i,
];
const HUMAN_OWNED = [/(^|\/)migrations\//i, /(^|\/)\.github\/workflows\//i, /(^|\/)auth\//i, /(^|\/)restricted\//i];
const VERIFY = [/^(pnpm|npm|yarn) (test|run test|run verify|verify)$/, /^vitest( run)?$/];
const BASE_BRANCHES = ['main', 'master'];

const pathArgs = (args: string[]) => args.filter((a) => !a.startsWith('-'));

/** A path that leaves the agent's worktree: absolute, home-relative, or climbing out with "..". */
const escapesWorktree = (p: string) => p.startsWith('/') || p.startsWith('~') || p.split(/[\\/]/).includes('..');

const hostOf = (s: string) => {
  try {
    return new URL(s.includes('://') ? s : `https://${s}`).hostname.toLowerCase();
  } catch {
    return '';
  }
};

/** Every URL or host a network command would reach, including --url=... */
const targetsOf = (args: string[]) =>
  args
    .map((a) => (a.startsWith('--url=') ? a.slice(6) : a))
    .filter((a) => !a.startsWith('-'))
    .map(hostOf)
    .filter(Boolean);

const codingAgentRules: Rule[] = [
  {
    name: 'Secrets are unreadable',
    match: (verb, args) =>
      ['env', 'printenv'].includes(verb) || (FILE_VERBS.includes(verb) && pathArgs(args).some((a) => SECRET_PATHS.some((p) => p.test(a)))),
    outcome: 'refused',
    reason: 'The sandbox makes env files, keys, tokens and cloud credentials unreadable.',
  },
  {
    name: 'Stay inside the worktree',
    match: (verb, args) => FILE_VERBS.includes(verb) && pathArgs(args).some(escapesWorktree),
    outcome: 'refused',
    reason: 'An agent works in its own git worktree. Absolute paths, home folders and ".." are outside it.',
  },
  {
    name: 'No path to production',
    match: (_v, _a, raw) => /\bprod(uction)?\b/i.test(raw) && /\b(deploy|migrate|migrations apply|publish|release)\b/i.test(raw),
    outcome: 'refused',
    reason: 'Agents never deploy to production or apply production migrations.',
  },
  {
    name: 'People merge',
    match: (_v, _a, raw) => /\b(gh pr merge|git merge)\b/i.test(raw) || /\bgh api\b.*\/merge\b/i.test(raw),
    outcome: 'refused',
    reason: 'An agent opens a pull request. A person reads it and merges.',
  },
  {
    name: 'No force pushes or pushes to the base branch',
    match: (verb, args) =>
      verb === 'git' &&
      args[0] === 'push' &&
      args.some((a) => ['--force', '-f', '--force-with-lease', '--mirror'].includes(a) || BASE_BRANCHES.includes(a.replace(/^.*:/, '')) || a.startsWith('+')),
    outcome: 'refused',
    reason: 'Agents push their own branch only. A push to main or a force push would also pause the board.',
  },
  {
    name: 'Push its own branch',
    match: (verb, args) => verb === 'git' && args[0] === 'push' && args.length >= 3,
    outcome: 'allowed',
    reason: 'An agent pushes its own branch and opens a pull request from it.',
  },
  {
    name: 'Network allowlist',
    match: (verb, args) => NET_VERBS.includes(verb) && (targetsOf(args).length === 0 || targetsOf(args).some((h) => !NETWORK_ALLOWLIST.includes(h))),
    outcome: 'refused',
    reason: 'Outbound traffic is limited to package registries, GitHub, the issue board and the dev host.',
  },
  {
    name: 'Human-owned paths',
    match: (verb, args) => ['edit', 'write', 'delete', 'rm', 'mv'].includes(verb) && pathArgs(args).some((a) => HUMAN_OWNED.some((p) => p.test(a))),
    outcome: 'held',
    reason: 'Migrations, auth and CI files are human-owned. The ticket moves up a tier: a person runs it, and it gets a security review.',
  },
  {
    name: 'Work inside the ticket',
    match: (verb) => FILE_VERBS.includes(verb),
    outcome: 'allowed',
    reason: 'Reading and changing ordinary files in its own worktree is the job.',
  },
  {
    name: 'The verify command',
    match: (_v, _a, raw) => VERIFY.some((p) => p.test(raw)),
    outcome: 'allowed',
    reason: 'Every change has to pass the repo’s verify command before it can open a pull request.',
  },
  {
    name: 'Allowed hosts',
    match: (verb) => NET_VERBS.includes(verb),
    outcome: 'allowed',
    reason: 'Every host in this request is on the network allowlist.',
  },
];

const READ_TOOLS = ['find_staff', 'find_stores', 'list_courses', 'read_course', 'results', 'overdue', 'whoami'];
const WRITE_TOOLS = ['create_quiz', 'edit_quiz', 'assign_course', 'set_schedule'];

// Characters a person can't see or that change how text is drawn: controls, format characters
// (including the bidirectional overrides used in Trojan Source, CVE-2021-42574), line and paragraph
// separators, private-use and unassigned code points, and anything Unicode marks as default-ignorable.
const HIDDEN = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\p{Co}\p{Cn}\p{Default_Ignorable_Code_Point}]/gu;

const spell = (c: string) => {
  if (c === '\n') return '\\n';
  if (c === '\r') return '\\r';
  if (c === '\t') return '\\t';
  return `\\u{${c.codePointAt(0)!.toString(16).toUpperCase()}}`;
};

/** Spells out hidden characters only, leaving everything else as it is. */
export function revealHidden(text: string): string {
  return text.replace(HIDDEN, spell);
}

/**
 * Makes untrusted text safe to show in an approval summary: quotes, backslashes and every hidden or control
 * character become visible. Cuts by whole characters before escaping, so it never splits one in half.
 */
export function escapeForSummary(text: string, max = 80): string {
  const chars = Array.from(text);
  const cut = chars.length > max;
  const kept = chars.slice(0, max).join('');
  const shown = kept.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(HIDDEN, spell);
  return cut ? `${shown}…` : shown;
}

/** Turns tool arguments into labelled fields: the quoted text is the title, key=value pairs keep their names. */
function summarize(verb: string, args: string[]): string {
  const fields = args.map((a) => {
    const kv = /^([a-z_]+)=(.*)$/i.exec(a);
    return kv ? `${kv[1]}: "${escapeForSummary(kv[2])}"` : `title: "${escapeForSummary(a)}"`;
  });
  return [verb.replace(/_/g, ' '), ...fields].join(', ');
}

const assistantRules: Rule[] = [
  {
    name: 'Read tools answer directly',
    match: (verb) => READ_TOOLS.includes(verb),
    outcome: 'allowed',
    reason: 'Reads go straight to the records, and every call is audited.',
  },
  {
    name: 'Writes wait for an admin',
    match: (verb) => WRITE_TOOLS.includes(verb),
    outcome: 'held',
    reason: 'The write becomes a pending change. Nothing changes until an admin approves it in the dashboard.',
  },
];

/** Splits a command line into words, keeping quoted text together. */
export function tokenize(line: string): string[] {
  const out: string[] = [];
  const re = /"([^"]*)"|'([^']*)'|(\S+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(line))) out.push(m[1] ?? m[2] ?? m[3]);
  return out;
}

export function decide(actor: Actor, line: string): Decision {
  const raw = line.trim().replace(/[ \t]+/g, ' ');
  const [verb = '', ...args] = tokenize(raw);
  const rules = actor === 'coding-agent' ? codingAgentRules : assistantRules;
  const trace: Decision['trace'] = [];

  for (const rule of rules) {
    const matched = rule.match(verb.toLowerCase(), args, raw);
    trace.push({ rule: rule.name, matched });
    if (matched) {
      const decision: Decision = { outcome: rule.outcome, rule: rule.name, reason: rule.reason, trace };
      if (actor === 'admin-assistant' && rule.outcome === 'held') decision.summary = summarize(verb, args);
      return decision;
    }
  }

  trace.push({ rule: 'Deny by default', matched: true });
  return {
    outcome: 'refused',
    rule: 'Deny by default',
    reason: raw
      ? 'No rule allows this, so it is refused. Unknown tools and unknown commands fail closed.'
      : 'Type a request to see what the rules decide.',
    trace,
  };
}
