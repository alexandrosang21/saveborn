---
version: 1
slug: "src-pages-index-astro"
primary_target: "src/pages/index.astro"
related_targets: ["shared/ui.js","shared/ui.css","src/web/app.js"]
---

# Saveborn website

Scope: the landing page (Persuade) and the quest journal it opens into (Operate), one page at `/`.

- **Audience:** Skyrim SE/AE players on PC, vanilla or modded, often coming back to a long playthrough.
- **Job:** find out what is finished, what is half done and what to play next.
- **Action:** drop in a save. Second: open the demo character.
- **Proof:** the working journal itself, filled with real quest names and a labelled demo character.
- **Constraints:** nothing leaves the browser, no inline scripts, original art only, saved browser data keeps working.

## Direction contract

THESIS: The page is the game's quest journal, already open in front of a northern night. It refuses the tracker default of a centred headline, a drop box and three feature cards.

OWN-WORLD: Night slate, snow white, northern-light green for finished, dusk gold for where you are now. A labelled quest tree on the night, under an aurora, with lines that grow from branch to branch. One geometric sans (Jost) set large and tight for titles and plain for lists. Hairline rules, small drawn diamonds that fill as quests finish, no rounded cards.

STORY: The visitor sees a half-finished playthrough they recognise, learns the save already knows all of it, and drops theirs in or opens the demo.

FIRST VIEWPORT: The quest tree right of the text, under the aurora: character, kinds of quests, questlines, quests, current step. Every branch opens when clicked. Headline "Pick up where you left off" top left at about 100px on two lines, one sentence below, then the dark drop bar with "Choose a file".

FORM: Journal, candidate 1 of the Skyrim-themed round the user asked for. seed:1cfa1f07570b8f2e

Signature interaction: opening a save moves the visitor into the tree while the journal rises to fill the screen. The tree's lines draw themselves when a branch opens, and snow drifts over the hero. All of it stops for reduced motion.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
