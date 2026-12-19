# Saveborn

See every Skyrim quest you finished, what you left half done and what to play next. Drop in your save and it does the rest.

Works with or without mods, with full support for the [Nordic Souls](https://github.com/Geborgen/nordic-souls) modlist. Free and open source.

![The quest journal: questlines on the left, quests in the middle, and the chosen quest with its steps on the right](docs/screenshot.png)

## What it shows

- **What next:** suggestions based on what your save has unlocked, with the step you are on.
- **Progress per questline:** guilds, DLC, Creation Club, new lands, big quest mods and followers.
- **Every quest:** done, in progress, not started, locked or ended unfinished, with its steps.
- **Dates:** when you finished each quest, worked out from your older saves.
- **My plan:** pin the quests you want to do. You can also hide the names of locked quests to avoid spoilers.

## Two versions

| | Website | Windows app |
| :- | :- | :- |
| You provide | Your newest `.ess` save | Nothing, it finds your save and modlist |
| Skyrim without mods | The base game, its add-ons and many Creation Club quests | No, it needs a Mod Organizer 2 modlist |
| Nordic Souls | Full | Full, plus journal text |
| Other Mod Organizer 2 lists | Skyrim's own quests, and mods that Nordic Souls also has | Should work, but not tested |
| Updates by itself | Chrome and Edge, if you let it follow your saves folder | Yes |

Both need a Special Edition or Anniversary Edition save from a PC. Quest names are in English only. The Windows app does not support Vortex.

A few quests never write to the journal, so their state is a best guess. If something looks wrong, open an issue with the quest name and what you expected.

## Privacy

Your save is never uploaded. The website reads it inside your browser and keeps the result in that browser's storage; "Forget my data" removes it. Its security policy stops the page from sending data to any other site. There is no account and no tracking.

The Windows app only runs on your own PC and never changes your game, mods or saves. Its two files, your chosen folder and the quest dates, are in `%LOCALAPPDATA%\QuestTracker` (the app's earlier name).

Walkthrough links open UESP or a Google search, only when you click them.

## Windows app

1. Download `Saveborn.exe` from the [latest release](https://github.com/alexandrosang21/saveborn/releases/latest).
2. Run it. Your browser opens `http://localhost:4317`.
3. If it does not find your modlist by itself, pick it or paste the folder that has `ModOrganizer.ini` in it.

Keep the black window open while you use the page. Close it to stop.

The app is not code-signed, so Windows SmartScreen may warn you: **More info → Run anyway**. If you would rather not, install [Node.js](https://nodejs.org) 22.12 or newer and run it from source with `npm run app`.

## Development

```sh
nvm use           # Node 24
npm install
npm run dev       # website on localhost:4321
npm test
npm run build     # static website in dist/
npm run build:exe # Windows app in dist-exe/
```

The easiest place to help is `shared/rules.js`: how quests are grouped, how to start them, and what gets recommended. [CLAUDE.md](CLAUDE.md) describes the rest of the code and how to deploy it.

When Nordic Souls updates, run `npm run data` on a PC that has it installed, then commit `data/nordic-souls.json`.

## Credits

An unofficial fan project. Not affiliated with Bethesda, Nordic Souls or any mod author. It contains quest, character, place and item names so it can label your progress, but no game or mod files. The pictures are drawn by `scripts/make-art.js`. The font is [Jost](https://github.com/indestructible-type/Jost), under the [SIL Open Font License](shared/fonts/OFL.txt).

[MIT](LICENSE)
