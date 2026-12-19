// @ts-check
import { defineConfig } from 'astro/config'

// Fully static: `astro build` writes plain HTML/CSS/JS to ./dist, served by Cloudflare
// Workers static assets (see wrangler.jsonc).
export default defineConfig({
  // Canonical URL, Open Graph, robots.txt and sitemap.xml all derive from this.
  site: 'https://saveborn.com',
  // /nordic-souls without a slash at the end, so every page has one address
  build: { format: 'file' },
  vite: {
    // Never inline scripts: the Content-Security-Policy in public/_headers only allows files.
    build: { assetsInlineLimit: 0 },
  },
})
