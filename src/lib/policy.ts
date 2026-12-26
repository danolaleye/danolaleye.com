// A small, real policy engine modelled on the rules in two production systems:
// the AI software factory (coding agents in a sandbox) and the MCP approval queue (an admin assistant).
// Rules are checked in order; the first that matches decides. Anything no rule allows is refused.

export type Actor = 'coding-agent' | 'admin-assistant';
export type Outcome = 'allowed' | 'held' | 'refused';

export interface Decision {
  outcome: Outcome;
  rule: string;
  reason: string;
  /** Every rule that was checked, in order, and whether it matched. */
  trace: { rule: string; matched: boolean }[];
  /** For held writes: the plain-language summary a person approves, with untrusted text made visible. */
  summary?: string;
}

interface Rule {
  name: string;
  match: (verb: string, args: string[], raw: string) => boolean;
  outcome: Outcome;
  reason: string;
}

const NETWORK_ALLOWLIST = ['registry.npmjs.org', 'github.com', 'api.github.com', 'board.internal', 'dev.example.app'];
const SECRET_PATHS = [/(^|\/)\.env(\.|$)/, /\.pem$/, /(^|\/)id_(rsa|ed25519)/, /(^|\/)\.ssh\//, /credentials/i, /(^|\/)\.aws\//];
const HUMAN_OWNED = [/(^|\/)migrations\//, /(^|\/)\.github\/workflows\//, /(^|\/)auth\//, /(^|\/)restricted\//];
const VERIFY = [/^(pnpm|npm|yarn) (test|run test|run verify|verify)$/, /^vitest( run)?$/];

const hostOf = (s: string) => {
  try {
    return new URL(s.includes('://') ? s : `https://${s}`).hostname;
  } catch {
    return '';
  }
};

const codingAgentRules: Rule[] = [
  {
    name: 'Secrets are unreadable',
    match: (verb, args) => ['read', 'cat', 'open', 'edit'].includes(verb) && args.some((a) => SECRET_PATHS.some((p) => p.test(a))),
    outcome: 'refused',
    reason: 'The sandbox makes env files, keys and cloud credentials unreadable.',
  },
  {
    name: 'No path to production',
    match: (_v, _a, raw) => /\bprod(uction)?\b/.test(raw) && /\b(deploy|migrate|migrations apply|publish|release)\b/.test(raw),
    outcome: 'refused',
    reason: 'Agents never deploy to production or apply production migrations.',
  },
  {
    name: 'People merge',
    match: (_v, _a, raw) => /\b(gh pr merge|git merge)\b/.test(raw),
    outcome: 'refused',
    reason: 'An agent opens a pull request. A person reads it and merges.',
  },
  {
    name: 'No force pushes or pushes to the base branch',
    match: (verb, args) => verb === 'git' && args[0] === 'push' && (args.includes('--force') || args.includes('-f') || args.includes('main')),
    outcome: 'refused',
    reason: 'Agents push their own branch only. A push to main or a force push would also pause the board.',
  },
  {
    name: 'Network allowlist',
    match: (verb, args) => ['curl', 'wget', 'fetch'].includes(verb) && !NETWORK_ALLOWLIST.includes(hostOf(args.find((a) => !a.startsWith('-')) ?? '')),
    outcome: 'refused',
    reason: 'Outbound traffic is limited to package registries, GitHub, the issue board and the dev host.',
  },
  {
    name: 'Human-owned paths',
    match: (verb, args) => ['edit', 'write', 'delete', 'rm'].includes(verb) && args.some((a) => HUMAN_OWNED.some((p) => p.test(a))),
    outcome: 'held',
    reason: 'Migrations, auth and CI files are human-owned. The ticket moves up a tier: a person runs it, and it gets a security review.',
  },
  {
    name: 'Work inside the ticket',
    match: (verb) => ['read', 'cat', 'open', 'edit', 'write', 'ls', 'grep'].includes(verb),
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
    match: (verb) => ['curl', 'wget', 'fetch'].includes(verb),
    outcome: 'allowed',
    reason: 'This host is on the network allowlist.',
  },
];

const READ_TOOLS = ['find_staff', 'find_stores', 'list_courses', 'read_course', 'results', 'overdue', 'whoami'];
const WRITE_TOOLS = ['create_quiz', 'edit_quiz', 'assign_course', 'set_schedule'];

/** Makes untrusted text safe to show in an approval summary: quotes, line breaks and invisible characters become visible. */
export function escapeForSummary(text: string, max = 80): string {
  const shown = text
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r?\n/g, '\\n')
    .replace(/[​-‏‪-‮⁦-⁩﻿]/g, (c) => `\\u{${c.codePointAt(0)!.toString(16).toUpperCase()}}`);
  return shown.length > max ? `${shown.slice(0, max)}…` : shown;
}

const assistantRules: Rule[] = [
  {
    name: 'Read tools answer directly',
    match: (verb) => READ_TOOLS.includes(verb),
    outcome: 'allowed',
    reason: 'Reads go straight to the records, and every call is audited under the AI client’s name.',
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
  const raw = line.trim().replace(/\s+/g, ' ');
  const [verb = '', ...args] = tokenize(raw);
  const rules = actor === 'coding-agent' ? codingAgentRules : assistantRules;
  const trace: Decision['trace'] = [];

  for (const rule of rules) {
    const matched = rule.match(verb.toLowerCase(), args, raw);
    trace.push({ rule: rule.name, matched });
    if (matched) {
      const decision: Decision = { outcome: rule.outcome, rule: rule.name, reason: rule.reason, trace };
      if (actor === 'admin-assistant' && rule.outcome === 'held') {
        decision.summary = `${verb.replace(/_/g, ' ')}: "${escapeForSummary(args.join(' '))}"`;
      }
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
