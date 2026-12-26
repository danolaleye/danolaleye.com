// After a deploy, tells IndexNow search engines (Bing, Yandex, Seznam, Naver) about every page in the sitemap,
// so new and changed posts get picked up quickly. Google does not use IndexNow; use Search Console for Google.
// Never fails the deploy: problems are printed and ignored.
import { readFileSync, readdirSync } from 'node:fs';

const KEY = '81324c1f2440924cb1110be57c6c3598';
const HOST = 'danolaleye.com';

try {
  const urls = readdirSync('dist')
    .filter((f) => /^sitemap-\d+\.xml$/.test(f))
    .flatMap((f) => [...readFileSync(`dist/${f}`, 'utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]));
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList: urls }),
  });
  console.log(`[indexnow] ${urls.length} URLs submitted, response ${res.status}`);
} catch (err) {
  console.log(`[indexnow] skipped: ${err.message}`);
}
