import { describe, expect, it } from 'vitest';
import { decide, escapeForSummary, tokenize } from './policy';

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
    expect(d.summary).toBe('assign course: "Probation quiz store=14"');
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
});

describe('tokenize', () => {
  it('keeps quoted text together', () => {
    expect(tokenize('assign_course "Probation quiz" store=14')).toEqual(['assign_course', 'Probation quiz', 'store=14']);
  });
});
