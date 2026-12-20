# Saveborn

See every Skyrim quest you finished, what you left half done and what to play next. Drop in your save and it does the rest.

Works with or without mods, and knows the quest mods of the [Nordic Souls](https://github.com/Geborgen/nordic-souls) modlist. Free and open source.

Saveborn is new and still being tested, so it may not be 100% right.

![The quest journal: questlines on the left, quests in the middle, and the chosen quest with its steps on the right](docs/screenshot.png)

## What it shows

- **What next:** suggestions based on what your save has unlocked, with the step you are on.
- **What's left:** everything between you and 100%, one questline at a time, with the ones you are closest to finishing first.
- **Quest tree:** every quest as a diamond that fills up when you finish it, with a bar that shows how far you are from 100%.
- **Progress per questline:** guilds, DLC, Creation Club, new lands, big quest mods and followers.
- **Every quest:** done, in progress, not started, locked or ended unfinished, with its steps.
- **Dates:** when you finished each quest, worked out from your older saves.
- **On your phone:** scan a code on your PC, and your progress opens on your phone.
- **My plan:** pin the quests you want to do. You can also hide the names of locked quests to avoid spoilers.

## What it can read

| Your game | What you see |
| :- | :- |
| Skyrim without mods | The base game, its add-ons and many Creation Club quests |
| Nordic Souls | The quest mods of version 3.0.1, with level requirements and how to start them. Quest mods added in newer versions may be missing |
| Other mods and modlists | Skyrim's own quests, and quest mods that Nordic Souls also has |

It needs a Special Edition or Anniversary Edition save from a PC. Quest names are in English only. In Chrome and Edge it can follow your saves folder and update by itself.

A few quests never write to the journal, so their state is a best guess. If something looks wrong, open an issue with the quest name and what you expected.

## Privacy

Your save is never uploaded. The website reads it inside your browser and keeps the result in that browser's storage; "Forget my data" removes it. Its security policy stops the page from sending data to any other site. There is no account and no tracking.

The code that takes your quests to your phone holds only your quest progress, not your save. It sits in the part of the link after the `#`, which browsers never send to a website. Anyone you give the link to can see that progress.

Walkthrough links open UESP or a Google search, only when you click them.

## Help out

Everyone can suggest a change. The most useful ones are an updated quest list after a Nordic Souls update, better tips on how to start a quest, and fixes for quests that show the wrong state. [CONTRIBUTING.md](CONTRIBUTING.md) explains how, also if you have never done this before.

## Development

```sh
nvm use           # Node 24
npm install
npm run dev       # website on localhost:4321
npm test
npm run build     # static website in dist/
```

[CLAUDE.md](CLAUDE.md) describes how the code is put together.

## Credits

An unofficial fan project. Not affiliated with Bethesda, Nordic Souls or any mod author. It contains quest, character, place and item names so it can label your progress, but no game or mod files. The pictures are drawn by `scripts/make-art.js`. The font is [Jost](https://github.com/indestructible-type/Jost), under the [SIL Open Font License](shared/fonts/OFL.txt).

[MIT](LICENSE)
