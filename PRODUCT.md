# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Skyrim Special Edition and Anniversary Edition players on PC, vanilla or modded. Typically someone deep into a long playthrough, often returning after a break, who wants to know what they have finished, what they are in the middle of and what is worth playing next. Nordic Souls players are the best-supported group, not the only audience (confirmed 2026-12-18).

## Product Purpose

Reads a Skyrim save and shows every quest: done, in progress, not started, locked or ended unfinished, with suggestions for what to do next. Success is a first-time visitor dropping in a save, or opening the demo character, and understanding their progress without instructions.

## Positioning

The save file itself is the source. Nothing to install in the game, no checklist to tick by hand, and the save is read inside the browser and never uploaded.

## Operating Context

- Visitors find a `.ess` file in `Documents\My Games\Skyrim Special Edition\Saves`, or in a Mod Organizer profile's `saves` folder. Many arrive on a phone or a computer without the save at hand.
- Chrome and Edge can follow the saves folder, so the page updates while they play.
- A separate Windows app reads a whole Mod Organizer 2 modlist. It shares its quest page with the website.

## Capabilities and Constraints

- A save must never leave the browser. No analytics, external fonts, external scripts or APIs. The Content-Security-Policy enforces it, and allows no inline scripts.
- The quest list is built from Nordic Souls (719 records, 81 plugins). Skyrim's own quests, the DLC and Creation Club quests it contains work for any save. Mods outside Nordic Souls only appear in the Windows app.
- The original 2011 Skyrim, consoles and Vortex (desktop app) are not supported. Quest names are in English only.
- Level gates and start hints are only true for Nordic Souls.
- Saved browser data (`qt_last`, `qt_hist`, `qt_pins`, `qt_rad`, `qt_spoil`, IndexedDB `quest-tracker`) must survive a redesign and a rename.
- Completion dates come from comparing several saves.

## Brand Commitments

- The product is called **Saveborn**: website, Windows app and repository (confirmed 2026-12-19). "Quest Tracker" was its earlier name.
- It should feel like Skyrim, using original artwork only (confirmed 2026-12-19).
- Unofficial fan project. No affiliation with Bethesda, Nordic Souls or any mod author, and no use of their logos or artwork.
- Plain, friendly wording that someone new understands at once.

## Evidence on Hand

- `data/nordic-souls.json`: real quest names, objectives and questlines.
- `docs/screenshot.png`: the journal with the demo character.
- No testimonials, user counts, press or reviews exist. Never invent them.
- Demo characters are made up and must be labelled as a demo.

## Product Principles

1. The save does the work. Never ask the player for something the file already says.
2. Answer "what next?" before showing everything.
3. Explain every state in plain words. A newcomer should never need a legend.
4. Say what is a best guess and what is not supported.
5. Respect spoilers: walkthroughs stay a click away, and the names of locked quests can be hidden.

## Accessibility & Inclusion

State must never depend on colour alone. Keyboard use, visible focus and reduced motion are supported. Text meets WCAG AA contrast.
