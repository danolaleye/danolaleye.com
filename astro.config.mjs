import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://danolaleye.com',
  trailingSlash: 'never',
  build: { format: 'file' },
});
