# Quest Tracker

See every Skyrim quest you have finished, mod quests included, and what to play next. It reads your newest save and your modlist, and the page updates by itself when you save in game.

Made for the [Nordic Souls](https://github.com/Geborgen/nordic-souls) modlist. Free and open source.

![The "What to do next" page, with quest progress per questline on the left](docs/screenshot.png)

## What it shows

- **What to do next:** suggestions based on what your save has unlocked, with the step you are on.
- **Progress per questline:** guilds, DLC, Creation Club, new lands, big quest mods and followers.
- **Every quest:** done, in progress, not started, not unlocked yet or ended unfinished, with its journal text and objectives.
- **Dates:** when you finished each quest, worked out from your older saves.
- **My plan:** pin the quests you want to do. You can also hide the names of locked quests to avoid spoilers.

## Install

1. Download `QuestTracker.exe` from the [latest release](https://github.com/alexandrosang21/quest-tracker/releases/latest).
2. Run it. Your browser opens `http://localhost:4317`.
3. If it does not find your modlist by itself, pick it or paste the folder that has `ModOrganizer.ini` in it.

Keep the black window open while you use the page. Close it to stop.

The app is not code-signed, so Windows SmartScreen may warn you: **More info → Run anyway**. If you would rather not, run it from source:

```sh
git clone https://github.com/alexandrosang21/quest-tracker.git
cd quest-tracker
npm start
```

That needs [Node.js](https://nodejs.org) 22 or newer and nothing else.

## What works

| Setup | Support |
| :- | :- |
| Nordic Souls | Full, including level requirements and start hints |
| Other Skyrim SE/AE lists in Mod Organizer 2 | Should work, but not tested. Quests and progress are read; Nordic Souls requirements are left out |
| Vortex, or no mod manager | Not supported |
| Skyrim in another language | Not supported yet: quest names are read from the English files |

It shows the character from your newest save. A few quests never write to the journal, so their state is a best guess. If something looks wrong, open an issue with the quest name and what you expected.

## Privacy

Everything stays on your PC. There is no account, no upload and no telemetry, and the page cannot be opened from another computer. It never changes your game, mods or saves. Its own two files, your chosen folder and the quest dates, are in `%LOCALAPPDATA%\QuestTracker`.

Walkthrough links open UESP or a Google search, only when you click them.

## Development

```sh
npm test          # parser and folder detection tests
npm install       # only needed for the next line
npm run build     # dist/QuestTracker.exe
```

| File | Job |
| :- | :- |
| `src/save.js` | Reads `.ess` saves |
| `src/plugins.js` | Reads quests and names from plugins and BSA files |
| `src/curate.js` | Hand-made rules: grouping, start hints, recommendations. The easiest place to help |
| `src/build.js` | Combines them into the page's data |
| `src/config.js` | Finds the modlist and saves |
| `src/server.js`, `src/index.html` | The local page |

`PORT`, `NS_ROOT` (modlist folder), `NS_SAVES` (saves folder) and `NO_OPEN=1` can be set as environment variables. Pushing a `v*` tag builds the `.exe` and publishes a release.

## Credits

An unofficial fan project. Not affiliated with Bethesda, Nordic Souls or any mod author. It contains no game or mod files.

[MIT](LICENSE)
