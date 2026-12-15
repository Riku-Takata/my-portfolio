import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import { SITE_URL } from './src/lib/site.ts';

export default defineConfig({
  output: 'static',
  integrations: [
    sitemap({
      filter: (page) => page === `${SITE_URL}/`,
    }),
  ],
  site: SITE_URL,
  trailingSlash: 'always',
  build: { format: 'directory' },
  vite: { plugins: [tailwindcss()] },
});
