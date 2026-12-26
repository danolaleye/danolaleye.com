// After the build: writes the Content Security Policy into dist/_headers. Scripts are locked to the site's
// own files plus the SHA-256 hash of each inline script actually in the built pages, so the policy can
// never drift from the code. Styles allow inline (code highlighting and diagram timing use style attributes;
// inline styles can't run code).
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const walk = (dir) =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.html') ? [p] : [];
  });

const hashes = new Set();
for (const file of walk('dist')) {
  const html = readFileSync(file, 'utf8');
  for (const m of html.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (/type="application\/ld\+json"/.test(m[1])) continue; // data, never executed
    hashes.add(`'sha256-${createHash('sha256').update(m[2]).digest('base64')}'`);
  }
}

const policy = [
  "default-src 'self'",
  `script-src 'self' ${[...hashes].sort().join(' ')}`.trim(),
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  'upgrade-insecure-requests',
].join('; ');

const headers = readFileSync('dist/_headers', 'utf8').replace(/^\s*Content-Security-Policy:.*$/m, `  Content-Security-Policy: ${policy}`);
writeFileSync('dist/_headers', headers);
console.log(`[csp] ${hashes.size} inline script hashes written to dist/_headers`);
