import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import { getProcessEnv, resolveSiteUrl } from './src/lib/env.ts';
import { SITE_URL } from './src/lib/site.ts';

const site = resolveSiteUrl(SITE_URL, getProcessEnv());

export default defineConfig({
  output: 'static',
  integrations: [
    sitemap({
      filter: (page) => page === `${site}/`,
    }),
  ],
  site,
  trailingSlash: 'always',
  build: { format: 'directory' },
  vite: { plugins: [tailwindcss()] },
});
