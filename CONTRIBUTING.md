# Help with Saveborn

Thank you for helping. You don't need to be a programmer: telling us that a quest shows the wrong state is already useful.

## Report something or suggest an idea

[Open an issue](https://github.com/alexandrosang21/saveborn/issues/new/choose). Write the name of the quest, what you saw and what you expected. You don't have to attach your save. If you do, everyone can download it.

## Change something yourself

1. Fork this repository and make your change in your copy.
2. Run `npm install`, then `npm test` and `npm run build`. You need [Node.js](https://nodejs.org) 24.
3. Open a pull request and say what you changed and how you checked it.

The tests run by themselves on every pull request. The maintainer looks at each one and decides whether to merge it. Nothing goes on the website without that. For a big change, open an issue first, so you don't do work that can't be used.

### Update the quest list

Nordic Souls gets updates, and each one can add or change quests. If you have the newest version installed:

1. Run `npm run data` on that PC. If it can't find the modlist, set `NS_ROOT` to the modlist's folder first.
2. It rewrites `data/nordic-souls.json`. It only reads your game files and never changes them.
   Only want to add a quest mod from a newer version? Put its `.esp` file in a folder and run `npm run data -- <folder>`.
3. Open a pull request with that file, and write which version of Nordic Souls you have.

### Better tips and suggestions

These are in `shared/rules.js`: how quests are grouped, how to start them, and what to play next. Use your own words, keep it short and avoid spoilers.

### Other mods

The quest list comes from Nordic Souls, so quest mods that it doesn't have are missing. The script can't read other modlists yet. If you want to add a mod or help with that, open an issue and tell us which one.

## What can't be added

- Text from the game or from mods, such as journal entries, books or dialogue. Names of quests, people, places and items are fine.
- Pictures, logos, fonts, music or files from the game or from mods, and copies of them.
- Walkthroughs copied from a wiki or another site.
- Saves (`.ess`).
- Anything that tracks visitors or sends their save somewhere. The save must never leave the browser.

By opening a pull request you agree that your change is shared under the [MIT license](LICENSE).
