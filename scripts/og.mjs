// Renders a share image (1200x630) for the home page, every case study and every published post,
// using headless Chrome and scripts/og-template.html. Run from the repo root: `pnpm og`.
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const template = `file://${resolve('scripts/og-template.html')}`;
mkdirSync('public/og', { recursive: true });

const field = (src, key) => {
  const m = src.match(new RegExp(`^${key}:\\s*(.+)$`, 'm'));
  return m ? m[1].trim().replace(/^['"]|['"]$/g, '') : '';
};

const cards = [
  {
    id: 'home',
    kicker: 'danolaleye.com',
    title: 'I build AI agent systems and make them safe to run.',
    sub: 'Senior software engineer in Ottawa. Six years shipping production systems, front end and back end.',
  },
];

for (const [dir, kicker] of [
  ['src/content/work', 'Case study'],
  ['src/content/writing', 'Writing'],
]) {
  for (const file of readdirSync(dir).filter((f) => /\.mdx?$/.test(f))) {
    const src = readFileSync(join(dir, file), 'utf8');
    if (field(src, 'draft') === 'true') continue;
    cards.push({ id: file.replace(/\.mdx?$/, ''), kicker, title: field(src, 'title'), sub: field(src, 'tagline') || field(src, 'summary') });
  }
}

for (const c of cards) {
  const q = new URLSearchParams({ kicker: c.kicker, title: c.title, sub: c.sub });
  execFileSync(chrome, [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--window-size=1200,630',
    '--virtual-time-budget=2000',
    `--screenshot=public/og/${c.id}.png`,
    `${template}?${q}`,
  ], { stdio: 'ignore' });
  console.log(`public/og/${c.id}.png`);
}
