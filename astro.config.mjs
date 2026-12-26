import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import mdx from '@astrojs/mdx';
import { readdirSync, readFileSync } from 'node:fs';

// Last-changed dates for posts, read from their front matter, so the sitemap tells search engines when a post changed.
const postDates = Object.fromEntries(
  readdirSync('./src/content/writing')
    .filter((f) => /\.mdx?$/.test(f))
    .map((f) => {
      const src = readFileSync(`./src/content/writing/${f}`, 'utf8');
      const date = (src.match(/^updated:\s*(\S+)/m) || src.match(/^published:\s*(\S+)/m) || [])[1];
      return [`https://danolaleye.com/writing/${f.replace(/\.mdx?$/, '')}`, date];
    }),
);

export default defineConfig({
  site: 'https://danolaleye.com',
  trailingSlash: 'never',
  build: { format: 'file' },
  markdown: {
    shikiConfig: { theme: 'dark-plus' }, // VS Code's default dark theme; code stays dark in both site themes
  },
  integrations: [
    mdx(),
    sitemap({
      filter: (page) => !page.includes('/404'),
      serialize(item) {
        const date = postDates[item.url.replace(/\/$/, '')];
        if (date) item.lastmod = new Date(date).toISOString();
        return item;
      },
    }),
  ],
});
