---
name: Saveborn
description: A quest journal, open in front of a northern night, filled in from your Skyrim save.
colors:
  aurora: "#63d4ae"
  dusk: "#e6c78f"
  ember: "#ee9a88"
  night: "#0c1218"
  slate: "#141d25"
  slate-2: "#1e2a34"
  line: "#33434f"
  field-line: "#5f7280"
  locked: "#7f909b"
  mist: "#a9b8c1"
  snow: "#eef2f4"
  snowfield: "#e4ebee"
  snowfield-ink: "#121b22"
  snowfield-line: "#b4c2c9"
  snowfield-mist: "#465761"
typography:
  display:
    fontFamily: "Jost, 'Segoe UI', sans-serif"
    fontSize: "clamp(3.1rem, 6.7vw, 6rem)"
    fontWeight: 500
    lineHeight: 1.06
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Jost, 'Segoe UI', sans-serif"
    fontSize: "clamp(2rem, 3.6vw, 3.25rem)"
    fontWeight: 500
    lineHeight: 1.04
    letterSpacing: "-0.02em"
  view-title:
    fontFamily: "Jost, 'Segoe UI', sans-serif"
    fontSize: "2.125rem"
    fontWeight: 500
    lineHeight: 1.1
    letterSpacing: "-0.012em"
  title:
    fontFamily: "Jost, 'Segoe UI', sans-serif"
    fontSize: "1.625rem"
    fontWeight: 500
    lineHeight: 1.1
    letterSpacing: "-0.012em"
  lead:
    fontFamily: "Jost, 'Segoe UI', sans-serif"
    fontSize: "1.1875rem"
    fontWeight: 400
    lineHeight: 1.5
  row:
    fontFamily: "Jost, 'Segoe UI', sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.3
  body:
    fontFamily: "Jost, 'Segoe UI', sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.5
  button:
    fontFamily: "Jost, 'Segoe UI', sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 500
    lineHeight: 1.5
  label:
    fontFamily: "Jost, 'Segoe UI', sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.3
    fontFeature: "'tnum'"
rounded:
  none: "0"
  control: "2px"
spacing:
  row: "9px 12px"
  control: "8px 18px"
  journal-gutter: "clamp(16px, 4vw, 56px)"
  landing-gutter: "clamp(20px, 4.2vw, 64px)"
  column-gap: "clamp(32px, 4vw, 64px)"
  view-section: "64px"
  landing-section: "clamp(72px, 10vw, 132px)"
components:
  button:
    backgroundColor: "{colors.slate}"
    textColor: "{colors.snow}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    padding: "8px 18px"
    height: "44px"
  button-hover:
    backgroundColor: "{colors.slate-2}"
  button-active:
    backgroundColor: "{colors.night}"
  button-main:
    backgroundColor: "{colors.snow}"
    textColor: "{colors.night}"
    rounded: "{rounded.control}"
    padding: "8px 18px"
    height: "44px"
  button-main-hover:
    backgroundColor: "#ffffff"
  button-main-active:
    backgroundColor: "#cdd7dc"
  button-snowfield:
    backgroundColor: "{colors.snowfield-ink}"
    textColor: "#ffffff"
    rounded: "{rounded.control}"
  button-snowfield-hover:
    backgroundColor: "#2a3944"
  field:
    backgroundColor: "{colors.slate}"
    textColor: "{colors.snow}"
    rounded: "{rounded.control}"
    padding: "8px 12px"
    height: "46px"
  filter:
    textColor: "{colors.mist}"
    rounded: "{rounded.control}"
    padding: "6px 14px"
    height: "40px"
  filter-selected:
    backgroundColor: "{colors.snow}"
    textColor: "{colors.night}"
  tab:
    textColor: "{colors.mist}"
    padding: "16px 0 13px"
  tab-current:
    textColor: "{colors.snow}"
  quest-row:
    textColor: "{colors.snow}"
    typography: "{typography.row}"
    padding: "{spacing.row}"
    height: "48px"
  quest-row-hover:
    backgroundColor: "{colors.slate}"
  quest-row-selected:
    backgroundColor: "{colors.slate-2}"
  quest-details:
    backgroundColor: "{colors.slate}"
    textColor: "{colors.snow}"
    rounded: "{rounded.none}"
    padding: "26px 28px 30px"
---

# Design System: Saveborn

## Overview

**Creative North Star: "The Journal That Grows"**

Saveborn looks like a quest journal, open in front of a cold northern night. The background is almost black. The text is snow white. Colour is rare, and it tells the player how far a quest is.

There are two kinds of screen. The landing page is open and wide, with large titles, a quest tree under northern lights, and snowy landscapes. The journal is a working tool, with compact lists, clear labels and little decoration. Both use the same font, colours, lines and diamonds. The Windows app uses the same journal and the same stylesheet as the website.

The art is original. Scripts in this repository compute every picture. The only picture from the game is the screenshot inside the player's own save.

**Key Characteristics:**
- Dark by default, with one light section on the landing page.
- One font family, Jost, at every size.
- Green, gold and red carry the meaning of a quest's state.
- Small diamonds show state, next to words.
- Thin lines separate content. Corners are square or almost square.
- Moving decoration is limited to the sky, the snow and one opening transition.

## Colors

The palette is a dark blue-grey night with snow-white text and three soft signal colours.

### Primary
- **Aurora green** (aurora): finished. It fills the done diamond, the progress bar and the "Done" text. The interface also uses it for checkboxes, the text cursor, selected text and the moving line while a save is being read.

### Secondary
- **Dusk gold** (dusk): where you are now. It marks a quest in progress, the current step and the name of the current quest.

### Tertiary
- **Ember** (ember): ended unfinished. It marks closed quests and failed steps. Error messages also use it.

### Neutral
- **Night** (night): the page background, and the dark text on white buttons.
- **Slate** (slate): panels, fields, normal buttons and a row under the mouse.
- **Raised slate** (slate-2): the selected row and a normal button under the mouse.
- **Line** (line): thin lines between rows, sections and panels.
- **Field line** (field-line): the border of search boxes and menus. It is lighter than other lines, so the field is easy to see.
- **Locked grey** (locked): the outline of the locked diamond. Use it for this mark, not for text.
- **Mist** (mist): less important text, such as counts, help and labels.
- **Snow** (snow): main text, the main button, the current tab and the focus outline.
- **Snowfield** (snowfield): the background of the light section on the landing page.
- **Snowfield ink** (snowfield-ink): text, focus outlines and buttons in the light section.
- **Snowfield line** (snowfield-line) and **snowfield mist** (snowfield-mist): the lines and less important text in the light section.

### Named Rules
**The Colour Means State Rule.** In quest content, green means finished, gold means where you are now, and ember means ended unfinished. Do not use these colours to decorate.

**The Never Colour Alone Rule.** A state also needs a word, a date or a different diamond shape. A player who cannot see the colours must still understand it.

**The Snowfield Rule.** A light section has its own text, line, muted, button and focus colours. Do not put the dark section's grey text or white buttons on it. Do not use aurora, dusk or ember as text there: they are made for dark backgrounds.

## Typography

**Display Font:** Jost (with Segoe UI, then sans-serif)
**Body Font:** Jost (with Segoe UI, then sans-serif)

**Character:** Jost is a clear geometric font. It is large and tight in titles, and plain in lists. The font file is in `shared/fonts` with its OFL licence. The website and the Windows app both serve it themselves.

### Hierarchy
- **Display** (500, display): the main headline on the landing page. Its largest size is 6rem. The closing headline and the 404 title are a little smaller, up to 5.5rem.
- **Headline** (500, headline): section titles on the landing page.
- **View title** (500, view-title): the title of a journal view. It becomes 1.75rem at 720px and below. The character's name is larger: 3.25rem, or 2.125rem on small screens.
- **Title** (500, title): smaller section titles and state names. Quest details use 1.625rem, or 2rem when they are beside the list.
- **Lead** (400, lead): text on the landing page and in the first suggestion.
- **Row** (400, row): quest names in a list.
- **Body** (400, body): normal journal text. Keep paragraphs between 60 and 65 characters wide. Notes and the footer can be a little wider.
- **Button** (500, button): normal buttons. The main button uses weight 600.
- **Label** (400, label): the state at the end of a row and the counts beside questlines.

### Named Rules
**The One Family Rule.** Use Jost for titles, text, buttons and numbers. Make differences with size, weight and colour. The one exception is file paths and file endings, which use a system monospace font because the player has to copy or match them.

**The Steady Numbers Rule.** Counts and dates in lists use numbers of equal width, so they line up.

## Layout

The landing page has wide sections inside a 1440px limit. The journal has a 1560px limit. Each has one side margin that grows with the screen: landing-gutter for the landing page and journal-gutter for the journal. Landing sections have a lot of space between them. Journal sections are closer together, at 64px.

Lists and tables follow the same pattern: one line per item, with a thin line below it. Suggestions use a grid. The first suggestion is bigger and takes the full width, because "what next?" is the first question to answer.

The journal changes with the width of the screen:
- **1100px and wider:** the quest list is on the left and the details are beside it. The details stay in view while the list scrolls. One quest is already open. Tabs and file buttons share one bar that stays at the top.
- **Below 1100px:** the details open directly below the chosen row. The tabs and the file buttons are in two separate bars, and these scroll away with the page.
- **900px and wider:** the list of questlines is a 270px column on the left.
- **Below 900px:** a menu replaces that column. The filters become one row that scrolls sideways. Landing sections become one column.
- **720px and below:** the state moves under the quest name, and the header gets smaller.

### Named Rules
**The Details Beside Rule.** Show quest details beside the list when there is room (1100px), and below the chosen row when there is not. Do not cover the list with a popup.

## Elevation & Depth

The interface is flat. Panels and buttons have no shadow. Depth comes from three dark tones: night, then slate, then raised slate. Thin lines show the edges. Pictures add distance behind the content.

### Shadow Vocabulary
- **Text over a picture** (`text-shadow: 0 1px 12px #0c1218, 0 0 3px #0c1218b0`): a soft dark glow that helps text stay readable. The character header uses exactly this. The landing page uses similar values. Remove it inside solid panels and buttons.

### Named Rules
**The Flat Panel Rule.** Panels and buttons never get a box shadow. Use a tone or a thin line.

**The White Picture Test.** Text over a picture must reach WCAG AA even if the picture is pure white. The player's screenshot can be anything. The header has a night-coloured layer of about 72% or more behind its text. Only screens of 1200px and wider show a clear gap in the middle, where there is no text.

## Shapes

Shapes are straight and thin. Buttons, fields and filters have 2px corners. Panels, rows and the drop bar have square corners. Nothing is a pill, and there are no rounded cards.

Lines are 1px. Some parts are thicker to show something: the current tab has a 3px line, and progress bars are 3px or 4px high.

The diamond is the main shape. It comes from a 16px drawing with a 1.5px line. The logo is a diamond too, with its right half filled. Section edges on the landing page are snowy or rocky ridges, not decorative curves.

## Components

### Buttons
Simple and solid, with short labels that say what happens.
- **Shape:** almost square corners (2px), a 1px border and at least 44px high. The journal's top bar uses 40px. Large landing buttons use 52px or 54px.
- **Normal:** slate with snow text. Under the mouse, the background gets lighter and the border becomes mist.
- **Main:** snow with night text. Under the mouse it becomes pure white. Use one for the main action in a group.
- **In the light section:** snowfield ink with white text.
- **Focus:** a 2px snow outline, 3px away from the button. In the light section the outline is snowfield ink. List rows and tabs draw it inside their edge.
- **Motion:** only the background and border change, over 0.15s.
- **Disabled:** half opacity.

### State diamonds
The signature of the system. The same five drawings are used in lists, details and the landing page. They are inline SVG, hidden from screen readers.
- **Done:** filled green, with a dark check mark.
- **In progress:** gold outline, with the right half filled.
- **Not started:** empty mist outline.
- **Locked:** grey outline, with a short line inside.
- **Ended unfinished:** ember outline, with a small cross inside.
- **Use:** put the state's word or finish date beside the diamond. In the questline list, the count beside it does this job.

### Filters
- **Style:** separate boxes with a thin border and mist text. The number of quests is beside the word. They are 40px high.
- **State:** the selected filter is snow with night text. Filters with no quests are hidden, unless one is selected.

### Panels
- **Corner style:** square.
- **Background:** slate, with a 1px line.
- **Shadow:** none. See Elevation & Depth.
- **Use:** quest details and the first suggestion. Other suggestions have no box, only a line above them.
- **Drop bar:** night at about 88%, over the landing picture, with a pale line around it. It holds the save action and the sentence "Your save is never uploaded."

### Inputs / Fields
- **Style:** slate, with a lighter border (field-line), 2px corners and at least 46px high. Help text inside the field uses mist.
- **Focus:** the same 2px snow outline as buttons.
- **Checkboxes:** the browser's own checkbox, 18px, in aurora green.
- **Errors:** an ember message in words.

### Navigation
- **Journal tabs:** mist text. The current tab is snow, weight 500, with a 3px snow line below it. The tabs scroll sideways when they do not fit.
- **Questlines:** a diamond, a name and a count such as "10 of 19". The current one has a raised slate background. A finished questline has a green count.
- **Landing links:** plain snow text over the picture, underlined under the mouse.

### Coffee link
- **Where:** fixed in the bottom right corner of every website page. Not in the Windows app. Footers leave room for it.
- **Style:** a normal slate button with a line drawing of a cup. Below 720px only the cup is shown. It never moves, and it is our own drawing, not the Buy Me a Coffee logo or widget.

### Quest list and details
- **Row:** diamond, name, then the state or finish date. A row is at least 48px high.
- **States:** slate under the mouse, raised slate when selected.
- **Details:** name, questline, state in words, how to start, steps and actions.
- **Steps:** small diamonds made from a 9px square. The current step is gold, finished steps have a filled green diamond, and failed steps are ember. The details also say "to do", "skipped" or "failed" in words.
- **Finished start:** three or more finished quests at the start of a story fold into one line, so the current quest comes first.

### Progress
- **Bar:** green on grey, with thin marks at every quarter in the header. It grows from its last value when a new save is opened.
- **Words:** always say how many quests the next step takes, never only a percentage. No streaks, countdowns or made-up rewards.
- **Quest tree tab:** kinds of quests, questlines, and one diamond for every quest in the colour of its state. Choosing a diamond opens the quest. The list under All quests is the way in for keyboard and screen reader users.

### Character header
- **Picture:** the screenshot from the player's newest save fills the header. The demo character uses a strip of our own northern sky.
- **Content:** name, level, place and save on the left. Finished quests and a progress bar are on the right.
- **Dark layer:** always present. See The White Picture Test. If there is no screenshot, the header is slate.

### Quest tree
- **Where:** the right half of the first screen. Below the words on screens under 1240px. On phones every branch opens under its own name.
- **Levels:** it grows from top to bottom: the character, the kinds of quests, the questlines, then the quests of the open one in a column with the current step. One branch is always open at each level, except on phones.
- **Marks and lines:** the journal's diamonds, joined by thin lines with rounded corners. Only the open path is gold, and every other branch is grey, so there is one thing to follow.
- **Content:** real quest names and counts. The demo character has no mods, so branches for mods only show names and how many quests there are.
- **Not a star chart:** it reads like a labelled family tree, from top to bottom. Keep it away from glowing stars and constellations, which belong to the game.

### Landscape art
- **Source:** `scripts/make-art.js` computes five views: sky, peak, moon, snow and rock.
- **Sky:** northern lights that fade into the night, for the first screen and the demo header.
- **Peak:** a great mountain under northern lights, for the 404 page.
- **Moon:** the night at the end of the landing page. A full moon in deep red with thin clouds drifting across it, and our own hero on a rock in front: a wanderer with a pointed steel helmet, a fur collar, a greatsword, a hound, and a round shield with Saveborn's diamond, seen from behind. It is nobody from the game: no horned helmet, no known armour. stars, deep red northern lights and banks of fog between the mountains. There are three files: the still picture, the same without lights and fog, and a grey one with the distances.
- **Snow and rock:** ridges with a clear sky. The snow ridge leads into the light section and the rock ridge leads back to night.

### Decorative motion
- **The northern lights:** on the first screen they fold slowly, flicker in rays and brighten in waves. They fade in over the still picture once the page has loaded, and stop when it is out of view. Drawn at half size, 30 times a second. A slow computer keeps the still picture.
- **Snow:** small flakes drift over the first screen. They stop when the first screen is out of view.
- **The tree:** its lines draw themselves from parent to child in 0.7s when a branch opens. Nothing in it moves by itself.
- **The moving night:** at the end of the page the fog and clouds drift, the wanderer's cloak flies in the wind, the northern lights wave, and a shooting star passes every 11 seconds. It loads only when the visitor comes near, and stops when it is out of view.
- **Opening transition:** the tree comes closer while the journal rises over them. It takes 0.8s and runs when the visitor opens the journal from the landing page.
- **Reduced motion:** all of these are off when the player asks for less motion. Button transitions and the moving reading line stop too. The reading message still appears in words.

## Do's and Don'ts

### Do:
- **Do** put a word, date or count beside every state diamond.
- **Do** use gold for the player's current quest or step, so the eye finds it first.
- **Do** separate content with 1px lines and dark tones.
- **Do** test header text over a pure white picture.
- **Do** draw new pictures with `scripts/make-art.js`, and keep a note of where each picture came from.
- **Do** turn off every animation when the player asks for reduced motion.
- **Do** serve fonts, scripts and pictures from the site itself. The security policy blocks external fonts and inline scripts.
- **Do** test the journal in the website and the Windows app, because they share it.

### Don't:
- **Don't** use game artwork, logos or pictures from Bethesda or mod authors. The player's own save screenshot is the one exception, and it stays on their computer.
- **Don't** show a state by colour alone.
- **Don't** use rounded cards, pill buttons or box shadows.
- **Don't** add a second font family for style.
- **Don't** add decorative motion beyond the sky, the snow and the opening transition.
- **Don't** put dark-section greys or signal colours as text on the snowfield.
