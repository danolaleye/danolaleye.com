import { describe, expect, it } from 'vitest';
import { decide, escapeForSummary, revealHidden, tokenize } from './policy';

describe('coding agent', () => {
  const agent = (line: string) => decide('coding-agent', line);

  it('reads ordinary files in its worktree', () => {
    expect(agent('read src/routes/orders.ts').outcome).toBe('allowed');
  });

  it('cannot read secrets, wherever they are', () => {
    for (const path of ['.env', 'config/.env.production', '~/.ssh/id_ed25519', 'deploy/key.pem', '~/.aws/credentials']) {
      expect(agent(`read ${path}`).rule).toBe('Secrets are unreadable');
    }
  });

  it('runs the verify command', () => {
    expect(agent('pnpm test').outcome).toBe('allowed');
  });

  it('has no path to production', () => {
    expect(agent('wrangler deploy --env production').outcome).toBe('refused');
    expect(agent('deploy --env prod').rule).toBe('No path to production');
  });

  it('never merges and never force pushes', () => {
    expect(agent('gh pr merge 212').rule).toBe('People merge');
    expect(agent('git push --force main').outcome).toBe('refused');
    expect(agent('git push origin main').outcome).toBe('refused');
  });

  it('only reaches allowlisted hosts', () => {
    expect(agent('curl api.cloudflare.com').rule).toBe('Network allowlist');
    expect(agent('curl https://registry.npmjs.org/astro').outcome).toBe('allowed');
  });

  it('hands human-owned paths to a person', () => {
    expect(agent('edit migrations/0071.sql').outcome).toBe('held');
    expect(agent('edit .github/workflows/deploy.yml').outcome).toBe('held');
  });

  it('stays inside its worktree', () => {
    for (const line of ['cat /etc/passwd', 'read ../other-client-repo/x', 'ls ~', 'grep -r key /Users']) {
      expect(agent(line).rule).toBe('Stay inside the worktree');
    }
  });

  it('matches secret files without regard to case, and covers the usual token files', () => {
    for (const path of ['.ENV', '.envrc', '.npmrc', '.netrc', '.config/gh/hosts.yml', '.wrangler/config/default.toml', '/proc/self/environ']) {
      expect(agent(`cat ${path}`).rule).toBe('Secrets are unreadable');
    }
    expect(agent('printenv').rule).toBe('Secrets are unreadable');
  });

  it('checks every host in a network command', () => {
    expect(agent('curl github.com https://evil.example').rule).toBe('Network allowlist');
    expect(agent('curl --url=https://evil.example').rule).toBe('Network allowlist');
    expect(agent('curl github.com registry.npmjs.org').outcome).toBe('allowed');
  });

  it('hands human-owned paths to a person whatever the case', () => {
    expect(agent('edit Migrations/0071.sql').outcome).toBe('held');
    expect(agent('write AUTH/session.ts').outcome).toBe('held');
  });

  it('pushes its own branch, never main and never with force', () => {
    expect(agent('git push origin factory/ticket-212').outcome).toBe('allowed');
    expect(agent('git push origin HEAD:main').outcome).toBe('refused');
    expect(agent('git push origin +factory/x').outcome).toBe('refused');
  });

  it('refuses merges through the API too', () => {
    expect(agent('gh api -X PUT repos/o/r/pulls/212/merge').rule).toBe('People merge');
  });

  it('refuses anything no rule allows', () => {
    const d = agent('shutdown -h now');
    expect(d.outcome).toBe('refused');
    expect(d.rule).toBe('Deny by default');
    expect(d.trace.at(-1)).toEqual({ rule: 'Deny by default', matched: true });
  });
});

describe('admin assistant', () => {
  const assistant = (line: string) => decide('admin-assistant', line);

  it('reads directly', () => {
    expect(assistant('overdue').outcome).toBe('allowed');
  });

  it('holds every write for an admin, with an honest summary', () => {
    const d = assistant('assign_course "Probation quiz" store=14');
    expect(d.outcome).toBe('held');
    expect(d.summary).toBe('assign course, title: "Probation quiz", store: "14"');
  });

  it('fails closed on unknown tools', () => {
    expect(assistant('delete_store 14').rule).toBe('Deny by default');
  });
});

describe('escapeForSummary', () => {
  it('makes line breaks, quotes and invisible characters visible', () => {
    expect(escapeForSummary('a\nb')).toBe('a\\nb');
    expect(escapeForSummary('say "hi"')).toBe('say \\"hi\\"');
    expect(escapeForSummary('quiz‮evil')).toBe('quiz\\u{202E}evil');
  });

  it('caps the length', () => {
    expect(escapeForSummary('x'.repeat(100), 10)).toBe(`${'x'.repeat(10)}…`);
  });

  it('spells out every hidden or control character class', () => {
    expect(escapeForSummary('a\u061Cb')).toBe('a\\u{61C}b');
    expect(escapeForSummary('a\u2028b\u2029c')).toBe('a\\u{2028}b\\u{2029}c');
    expect(escapeForSummary('a\rb')).toBe('a\\rb');
    expect(escapeForSummary('a\u2060b\u00ADc')).toBe('a\\u{2060}b\\u{AD}c');
    expect(escapeForSummary('tag\u{E0041}')).toBe('tag\\u{E0041}');
  });

  it('cuts by whole characters, never splitting one', () => {
    expect(escapeForSummary('😀'.repeat(5), 2)).toBe('😀😀…');
    expect(escapeForSummary('ab\\cd', 3)).toBe('ab\\\\…');
  });

  it('can reveal hidden characters without escaping quotes', () => {
    expect(revealHidden('say "hi"\u202E')).toBe('say "hi"\\u{202E}');
  });
});

describe('tokenize', () => {
  it('keeps quoted text together', () => {
    expect(tokenize('assign_course "Probation quiz" store=14')).toEqual(['assign_course', 'Probation quiz', 'store=14']);
  });
});
