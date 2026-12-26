import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import mdx from '@astrojs/mdx';

export default defineConfig({
  site: 'https://danolaleye.com',
  trailingSlash: 'never',
  build: { format: 'file' },
  markdown: {
    shikiConfig: { theme: 'dark-plus' }, // VS Code's default dark theme; code stays dark in both site themes
  },
  integrations: [mdx(), sitemap({ filter: (page) => !page.includes('/404') })],
});
