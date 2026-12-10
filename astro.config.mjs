import { defineConfig } from 'astro/config';

// SITE_BASE lets the same build run at /agentcraft/ on GitHub Pages or at / elsewhere.
const base = process.env.SITE_BASE ?? '/agentcraft';

export default defineConfig({
  site: process.env.SITE_URL ?? 'https://jojuny.github.io',
  base,
  trailingSlash: 'always',
  markdown: {
    shikiConfig: { theme: 'github-dark-default', wrap: false },
  },
});
