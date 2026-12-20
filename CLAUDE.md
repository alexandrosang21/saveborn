# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Saveborn (earlier name: Quest Tracker) shows Skyrim quest progress from a save, including the quest mods of the Nordic Souls modlist. It has two forms that share their code:

- **Website** (main version): fully static Astro 7 on Cloudflare Workers static assets. Visitors drop in a `.ess` save, which is read in their browser.
- **Windows app** (`Saveborn.exe`): a local Node server that also reads the Mod Organizer 2 modlist, so it works for other lists.

## Commands

Astro 7 needs Node 22.23.4+ (`.nvmrc` pins 24, so run `nvm use` first).

- `npm run dev`: website dev server (localhost:4321)
- `npm run build`: static website to `./dist/`
- `npx wrangler dev`: serve `./dist/` through the Workers runtime, with the real headers and 404 page. Use this, not `astro preview`, to check the Content-Security-Policy
- `npm run deploy`: build and `wrangler deploy`. Only run this when explicitly asked
- `npm test`: Node's test runner, no save files needed
- `npm run data`: rebuild `data/nordic-souls.json`. Only works on a PC with Nordic Souls installed. It also stores the modlist version, which the pages show (README.md has it written out, so update it there too)
- `npm run app`: the desktop app from source (localhost:4317)
- `npm run build:mod`: the page of the Skyrim mod in `dist-mod/`
- `npm run build:exe`: `dist-exe/Saveborn.exe` (on Windows)

## Architecture

- `shared/save.js`: `.ess` parser. Only `Uint8Array`/`DataView`, never `Buffer`, because it runs in browsers. The caller passes in `inflate` (fflate on the website, zlib on the desktop)
- `shared/track.js`: quest status, recommendations and completion dates
- `shared/link.js`: packs the progress of one character into the QR code for the phone (`#p=…` in the address, which browsers never send), and opens it again. Both sides need the same quest list, so the code has a fingerprint of it. Change the format only together with `VERSION`
- `shared/live.js`: turns what the Skyrim mod reads from the running game into the same data as a save
- `shared/rules.js`: hand-made rules (grouping, start hints, recommendations). Keep the wording true for any character
- `shared/ui.js`, `shared/ui.css`: the quest journal. `mount()` once, then `show(data)`. Views follow the address (`#next`, `#left`, `#tree`, `#all`, `#plan`, `#finished`, or a questline's name). `progress()` works out every percentage: 100 only when nothing is left, and quests that the game closed for good don't count
- `shared/demo.js`: the made-up demo character. The landing page is built from it, so both always match
- `src/`: website only. `src/pages/index.astro` is the landing page, `src/web/app.js` handles files, localStorage and following the saves folder, `src/web/landing.js` the quest tree and the snow
- `src/web/tree.js`: what the quest tree on the first screen shows, worked out at build time from `demo.js` and the Nordic Souls data. `landing.js` opens its branches and draws the lines
- `src/web/aurora.js`: the moving northern lights on the first screen (WebGL). They lie over `sky.webp`, which stays when the computer is slow, has no graphics card or asks for less motion. Keep it cheap
- `src/web/night.js`: the moving fog and northern lights at the end of the page (WebGL). Its fog banks, moon position and lights repeat the numbers in `make-art.js`, so change both
- `src/pages/skyrim-quests.astro` and `src/pages/nordic-souls.astro`: public quest lists (the game itself, and all of Nordic Souls), built from the same data with `src/components/QuestList.astro`. New pages also go into `sitemap.xml.ts`
- `src/pages/guides/`: the guides. Each one is listed in `src/web/guides.js` (title, description, date), which also fills `/guides` and the sitemap. Write them in our own words, and check every fact against the game data or two sources
- `scripts/make-art.js`: draws the sky and the landscapes. Turn its PNG files into `src/assets/*.webp` with `cwebp`
- `scripts/make-social.js`: draws the share image of each page (`public/social/`) and the phone icon with Chrome or Edge. A new page gets a line in `CARDS`, then run `npm run social`
- `desktop/`: desktop only. `plugins.js` reads plugins and BSA files, `config.js` finds the modlist
- `mod/`: the Skyrim mod. `src/main.cpp` is an SKSE plugin that reads the quests when the player presses F6 and opens `view/` over the game with [Prisma UI](https://www.prismaui.dev), which players install themselves. It only reads, never changes the game. `npm run build:mod` builds the page; the plugin needs Microsoft's C++ compiler, so `.github/workflows/mod.yml` builds it. The plugin is GPL-3.0 (`mod/LICENSE.md`) because of CommonLibSSE-NG
- `public/lists/`: earlier quest lists, for phone codes made by older versions. `npm run data` adds them. Never delete one
- `data/nordic-souls.json`: quest names, objectives and the names of people, places and items. Journal text is left out on purpose, because it belongs to Bethesda and the mod authors

### Rules

- **A save must never leave the browser.** The page promises this and `connect-src 'self'` in `public/_headers` enforces it. Don't add analytics, external fonts or APIs.
- The CSP allows no inline scripts, so keep `assetsInlineLimit: 0` in `astro.config.mjs` and don't use `is:inline`.
- Website state is in localStorage (`qt_last`, `qt_hist`, `qt_pins`, `qt_rad`, `qt_spoil`, `qt_now`) and the chosen folder is in IndexedDB (`quest-tracker`). Renaming a key loses people's data. If the shape of `qt_last` changes, handle old copies.
- Never commit saves (`.ess`) or `history.json`.
- Use original artwork only. Never add Bethesda's images, logos, fonts or music.
- Never invent user counts, reviews or testimonials. The demo character must stay labelled as a demo.
- `PRODUCT.md` says who this is for, `DESIGN.md` how it looks.

## Deployment

Website: Cloudflare Workers static assets, Worker `saveborn` (`wrangler.jsonc`, serves `dist/`). Live at https://saveborn.com since 2026-12-19 (custom domain, bought at Cloudflare Registrar).

1. Every push to `main` goes live: Cloudflare Workers Builds runs `npm test && npm run build`, then `npx wrangler deploy`. A failing test stops it. Merging a pull request is a release too, so only push or merge when the user wants it online. Then check https://saveborn.com by dropping in a save.
2. Other branches don't publish. `npm run deploy` still works by hand, but the next push to `main` replaces it.
3. Keep routes out of `wrangler.jsonc`. Send `www` to the main address with a redirect, never as a second domain: saved quest data belongs to one address.

- `site` in `astro.config.mjs` (now `https://saveborn.com`) sets the canonical URL, Open Graph URLs, robots.txt and sitemap. Change it if the domain is different.
- The site links to this GitHub repo, so make the repo public before announcing it.
- Don't turn on Cloudflare Web Analytics or other features that inject scripts: the CSP blocks them, and the page says there is no tracking.

Skyrim mod: the workflow builds a zip for every push that changes it (Actions, "Skyrim mod"). It is not published anywhere by itself. Put it on Nexus only when asked, and only after a test in the real game.

Windows app: pushing a `v*` tag runs `.github/workflows/release.yml`, which builds the `.exe` and publishes a GitHub release.

Donations: the link in the footers and the button in the corner of every website page (`Layout.astro`) come from `"funding"` in `package.json`. `.github/FUNDING.yml` has the same name for GitHub's Sponsor button.
