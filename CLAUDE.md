# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

A Skyrim quest tracker for the Nordic Souls modlist, in two forms that share their code:

- **Website** (main version): fully static Astro 7 on Cloudflare Workers static assets. Visitors drop in a `.ess` save, which is read in their browser.
- **Desktop app** (`QuestTracker.exe`): a local Node server that also reads the Mod Organizer 2 modlist, so it works for other lists.

## Commands

Astro 7 needs Node 22.23.4+ (`.nvmrc` pins 24, so run `nvm use` first).

- `npm run dev`: website dev server (localhost:4321)
- `npm run build`: static website to `./dist/`
- `npx wrangler dev`: serve `./dist/` through the Workers runtime, with the real headers and 404 page. Use this, not `astro preview`, to check the Content-Security-Policy
- `npm run deploy`: build and `wrangler deploy`. Only run this when explicitly asked
- `npm test`: Node's test runner, no save files needed
- `npm run data`: rebuild `data/nordic-souls.json`. Only works on a PC with Nordic Souls installed
- `npm run app`: the desktop app from source (localhost:4317)
- `npm run build:exe`: `dist-exe/QuestTracker.exe` (on Windows)

## Architecture

- `shared/save.js`: `.ess` parser. Only `Uint8Array`/`DataView`, never `Buffer`, because it runs in browsers. The caller passes in `inflate` (fflate on the website, zlib on the desktop)
- `shared/track.js`: quest status, recommendations and completion dates
- `shared/rules.js`: hand-made rules (grouping, start hints, recommendations). Keep the wording true for any character
- `shared/ui.js`, `shared/ui.css`: the quest page. `mount()` once, then `show(data)`
- `src/`: website only. `src/web/app.js` handles files, localStorage and following the saves folder
- `desktop/`: desktop only. `plugins.js` reads plugins and BSA files, `config.js` finds the modlist
- `data/nordic-souls.json`: quest names, objectives and the names of people, places and items. Journal text is left out on purpose, because it belongs to Bethesda and the mod authors

### Rules

- **A save must never leave the browser.** The page promises this and `connect-src 'self'` in `public/_headers` enforces it. Don't add analytics, external fonts or APIs.
- The CSP allows no inline scripts, so keep `assetsInlineLimit: 0` in `astro.config.mjs` and don't use `is:inline`.
- Website state is in localStorage (`qt_last`, `qt_hist`, `qt_pins`, `qt_rad`, `qt_spoil`) and the chosen folder is in IndexedDB (`quest-tracker`). Renaming a key loses people's data. If the shape of `qt_last` changes, handle old copies.
- Never commit saves (`.ess`) or `history.json`.

## Deployment

Website: Cloudflare Workers static assets, Worker `quest-tracker` (`wrangler.jsonc`, serves `dist/`). Not deployed yet as of 2026-12-17.

1. `npm ci && npm run build && npx wrangler deploy`, then check the workers.dev URL by dropping in a save.
2. Connect the repo in Workers Builds: production branch `main`, build `npm run build`, deploy `npx wrangler deploy`.
3. Add the custom domain in the Cloudflare dashboard. Keep routes out of `wrangler.jsonc`, so the domain survives deploys.

- `site` in `astro.config.mjs` (now `https://saveborn.com`) sets the canonical URL, Open Graph URLs, robots.txt and sitemap. Change it if the domain is different.
- The site links to this GitHub repo, so make the repo public before announcing it.
- Don't turn on Cloudflare Web Analytics or other features that inject scripts: the CSP blocks them, and the page says there is no tracking.

Desktop app: pushing a `v*` tag runs `.github/workflows/release.yml`, which builds the `.exe` and publishes a GitHub release.

Donations: add `"funding": "https://buymeacoffee.com/NAME"` to `package.json` and the link appears in both footers. Also add `.github/FUNDING.yml` for GitHub's Sponsor button.
