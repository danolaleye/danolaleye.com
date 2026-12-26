import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import mdx from '@astrojs/mdx';

export default defineConfig({
  site: 'https://danolaleye.com',
  trailingSlash: 'never',
  build: { format: 'file' },
  markdown: {
    shikiConfig: { themes: { light: 'github-light', dark: 'github-dark-dimmed' }, defaultColor: false },
  },
  integrations: [mdx(), sitemap({ filter: (page) => !page.includes('/404') })],
});
