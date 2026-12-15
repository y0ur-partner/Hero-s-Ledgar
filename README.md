# Hero's Ledger

Team WASD (David Valle, Arthur Giffen, Sujal Sharma). HCI semester project, TAMU-CC, submitted **December 2, 2026**.
The version that was handed in is the tag `v1.0-submission`; `main` has continued since.

A modular, responsive, accessible redesign of the D&D 5e character sheet. The sheet is a set of
**cards**, ordered by how often players use them at the table. Players can collapse, open and
reorder cards. The visual order is also the screen-reader reading order.

- **Live site:** https://y0ur-partner.github.io/Hero-s-Ledgar/
- **Rules:** D&D 5th edition, **2014 rules only** (System Reference Document 5.1). See [Rules source and attribution](#rules-source-and-attribution).
- **Built with** plain HTML, CSS and JavaScript. No framework, no build step, no dependencies.

## What it does

**Characters**
- No built-in character: a first visit shows a start screen and a short tutorial.
- **New character** (guided build): name, class, race and subrace, class skills, ability scores
  (standard array, 4d6 drop lowest, 3d6, or typed), and spells for 1st-level casters.
- **Characters** page: several characters, switch, delete, export one or all to a file, import.
- **Level Up** to level 20: hit points, Ability Score Improvements, every number that changes,
  new features, class choices and new spells, with a review before anything is saved.
  **Level history** on the Identity card restores an earlier level.
- **Multiclassing** (2014 rules): Level Up can put a level into another class, with the ability score
  requirements, shared spell slots, spells per class and Hit Dice by size worked out for you.
- **Guided practice**: seven real tasks with a practice character that is never saved.

**At the table**
- **Combat:** AC, hit points (damage, heal, temporary HP, undo), death saves, short and long rests,
  initiative roll, attacks (roll to hit and damage, split by damage type, critical hits),
  limited-use resources (Rage, Ki, Second Wind...), conditions and exhaustion.
- **Class powers as buttons:** Rage, Second Wind, Divine Smite, Stunning Strike, Arcane Recovery, Metamagic and more
  spend their use and do the math. Indomitable and similar powers appear after the roll they can change.
- **Click to roll** every check, save and skill. Advantage and disadvantage for the next d20 roll.
  Conditions, exhaustion and a heavy load change the rolls for you, and can be ignored for one roll.
- **Spellcasting:** every SRD spell from cantrips to 9th level (full SRD text), spell slots,
  choosing and preparing spells, casting with attack, save, damage and healing rolls, rituals, concentration.
- **Equipment:** SRD weapons and armor with their properties and proficiency, shields, other gear
  and consumables, and currency. Magic items with bonuses, extra damage, attunement and charges, and weapons or
  armor with their own numbers.
- **Features:** class, subclass and race features, Fighting Style, and every class choice
  (Eldritch Invocations, Pact Boon, Expertise, Metamagic, favored enemy and terrain, Circle of the Land...).
- **Wild Shape:** choose any SRD beast your druid level allows; the sheet shows its hit points, AC, speeds and attacks,
  and damage carries over when the form ends. The last beasts used have a button each. Druid subclasses in content packs
  can allow stronger beasts, elementals and healing with spell slots.
- **Forms from content packs:** a feat can let a character change shape, with a button for each form on the Combat card.
- **Favorites:** star the attacks and spells you use most, so they come first.
- **Notes:** session notes, quests, people and places, with search, saved with the character.
- **Print or save as PDF:** a black-on-white sheet, with feature text, backstory, notes or large print if you want them.
- **Picture:** add one of your character, with a description for screen readers.
- **Library:** look up and read everything in the free rules and your content packs, by name, kind or source, and add
  items, feats and conditions to the character from there.
- **Content packs:** add your own classes, subclasses, spells, feats, backgrounds, items, races, subraces and option
  lists with forms, and export or import them as files.

**For every player**
- Fully keyboard operable, built for screen readers, checked against WCAG 2.2 AA (see `docs/ACCESSIBILITY.md`).
- 6 themes (High contrast by default, Dark, Parchment, Volcanic, Forest, Arcane), Large text and Compact mode.
- Works offline after one visit, and can be installed on a phone or tablet.
- Everything is saved in the browser. Nothing is sent anywhere.

All 12 SRD classes (each with its one SRD subclass) and all 9 SRD races are included, up to level 20.
"What's new" on the Help page lists every change in plain words.

## How to run

No install, no build step.

- **Easiest:** open the live site, or double-click `index.html` to open it in a browser.
- **While editing:** open the folder in VS Code and use the **Live Server** extension
  (right-click `index.html` → *Open with Live Server*). The page reloads on save.
- **Offline:** the service worker only runs over https (e.g. the live site). Opened from disk, the
  app still works but isn't saved for offline use.
- **Demo character:** import `demo/kira.json` (Characters → Import) to get Kira, a level 4 Rogue.

## Folder structure

```
index.html                   Page shell: header / content / action zones, dialogs, script tags
sw.js, manifest.webmanifest  Offline use and "add to home screen" (icons/ has the app icons)
README.md                    This file
AI-DISCLOSURE.md             Record of AI-generated work (course requirement)
CLAUDE.md                    Standing rules for AI coding sessions
demo/kira.json               Demo character to import
docs/
  PLAN.md                    Build plan and status
  ACCESSIBILITY.md           How accessibility was tested, what was fixed, known limits
  content-pack-format.md     Every field a content pack file can have
  design-multiclass-and-content-packs.md   How multiclassing and content packs work, and why
tests/                       Automated tests + how to test: see tests/README.md
fonts/                       Atkinson Hyperlegible (bundled, so the page works offline)
css/
  base.css                   Tokens (colors, spacing in rem), font, focus ring, buttons, helpers
  layout.css                 Header / content / action zones and the responsive card grid
  cards.css                  Card shell + shared content patterns (stat tiles, tables, lists)
  components.css             Combat, tabs, equipment, dialogs, dice, spells, choices, practice panel
  quick-page.css             Quick Page overlay
  print.css                  The sheet on the Print page, on screen and on paper; the character's picture
  themes.css                 Volcanic, Dark, High contrast, Forest and Arcane themes + Large text, Compact mode
js/
  core/                      What everything else stands on
    registry.js              window.WASD namespace, registerCard(), esc(), announce(), icon(), data-action handling
    words.js                 Small text helpers for the whole app: "2 spells", "A, B or C", "3rd"
    dialog.js                WASD.modal() for <dialog>s and WASD.confirm() (yes/no)
    tabs.js                  WASD.tabs.render(): one accessible tab component (Equipment, Features)
    wizard.js                WASD.wizard.open(): step-by-step dialog (Level Up, New character, pickers)
    dice.js                  Dice rolling, advantage and disadvantage (no DOM)
    rules.js                 5e math: WASD.rules.derive(raw) -> the sheet the cards read (mods, saves, AC…)
    rules/                   Parts of the sheet that rules.js puts together (each a file of its own)
      shared.js              Abilities, skills, conditions, exhaustion, spell details, and small questions several parts ask
      proficiencies.js       Weapon and armor proficiencies, and half proficiency
      abilities.js           Ability scores, the hit point maximum, and saving throws
      choices.js             What the player picked: skills, languages, tools, spells, fighting styles
      skills.js              The skills and their bonuses
      bonuses.js             What items, feats, the race and class features add, by stat
      powers.js              Pack powers: which are on, and what they give
      conditions.js          The player's own conditions from content packs
      features.js            Class table numbers, the critical range, and the features shown
      companions.js          Companions from content packs
      armor.js               Armor Class, and the armor's rules shown as notes
      load.js                The optional weight rule: what the character carries
      attacks.js             The attacks: weapons, unarmed strikes, extra damage, Wild Shape and forms
      spellcasting.js        Spell slots, spells and their numbers
      resources.js           Limited uses: Rage, Ki points, an item's charges...
      speeds.js              Walking speed and the other speeds
      hit-dice.js            Hit Dice, spent and left
    character-store.js       Load/save (localStorage), WASD.updateCharacter(), several characters, practice mode
    roll-log.js              Roll history: every roll in play, saved for the open character (no DOM)
    router.js                #/ = Hub, #/card/<id> = Card view, #/characters, #/content, #/library, #/notes, #/print, #/help; moves focus on navigation
  data/                      The free rules (SRD 5.1) and "What's new"
    classes.js               Class and race data, 2014 rules (paraphrased, checked against SRD 5.1)
    classes-high.js          Levels 11 to 20 for every class, spell slots to 9th level
    multiclass.js            Multiclassing: prerequisites, proficiencies, shared spell slots, WASD.classesOf() / gainLevel()
    choices.js               Class/subclass/race choice groups and options, WASD.resolveChoices()
    backgrounds.js           SRD languages, tools, the Acolyte background and the Grappler feat
    equipment.js             SRD 5.1 weapon and armor tables, WASD.weaponData() / WASD.armorData()
    spells.js                Every SRD 5.1 spell, cantrips to 9th level (SRD text, CC BY 4.0)
    beasts.js                Every SRD 5.1 beast (SRD text, CC BY 4.0), for Wild Shape and the Library
    elementals.js            The four SRD 5.1 elementals, for druid subclasses that can become one
    changelog.js             "What's new" entries for the Help page
  packs/                     Content packs, the player's own content. File format: docs/content-pack-format.md
    shared.js                What these files share: the free rules' data as it was, limits, allowed values, small helpers
    check-parts.js           Checking a pack: text, numbers, dice, and parts several kinds have (attacks, powers, picks...)
    check-classes.js         Checking classes, subclasses and optional class features
    check-content.js         Checking spells, feats, backgrounds, items, races, conditions and option lists
    check-pack.js            The kinds of entry (KINDS), and checking a whole pack or an imported file
    build.js                 Puts what the packs that are on contain into the app's data, one step per kind
    packs.js                 WASD.packs, what the rest of the app uses: the saved packs, and packs inside character files
    setting-words.js         A campaign setting's own words for spells and spellcasting
  packs/forms/               The dialogs to type content in
    form-parts.js            Fields shared by the long forms: groups you can add and remove, bonuses, limited uses
    pack-forms.js            The subclass and spell forms, choosing a subclass, Change subclass
    pack-classes.js          The class form for content packs (whole classes, with or without spellcasting)
    pack-casting.js          Spellcasting fields for pack classes and subclasses: caster type, ability, spell list, slot table
    class-options.js         The form for optional class features
    races.js                 The race and subrace forms for content packs
    lists.js                 The option list form for content packs (lists of choices, like maneuvers)
    conditions.js            The condition form for content packs
    entry-form.js            What most content pack dialogs are made of: the steps, Review, saving
    pack-feats.js            The feat form for content packs
    pack-backgrounds.js      The background form for content packs
    pack-items.js            The item form for content packs
  play/                      What the cards use: powers, shapes, spells, feats, items
    powers.js                Class and race powers as buttons (Rage, Second Wind, Divine Smite...)
    wild-shape.js            Wild Shape: choosing a beast, its attacks and numbers, turning back
    transform.js             Forms a content pack's feat lets a character change into
    spell-cast.js            Casting a spell, concentration
    spell-picker.js          Choosing spells (New character, Level Up, Change spells)
    class-choices.js         Choice pickers: Features card section, Level Up step, New character
    feats.js                 Feats: the list in Level Up, the Feats tab, Add a feat
    items.js                 What an item is and does, and putting it on a character
    item-dialogs.js          Add an item and Edit: magic items and items with their own numbers
    favorites.js             The star on attacks and spells
    picture.js               The character's picture: made smaller, described, saved beside the character
  cards/                     One file per card: combat, abilities, skills, spellcasting, equipment, features, identity
  pages/                     Screens and pages
    hub.js                   Hub screen: renders cards, collapse/expand, Edit layout (Up/Down), Full width
    quick-page.js            Quick Page overlay: open/close, keys 1–8, focus in/out, Escape
    characters.js            Start screen, Characters page (#/characters), export and import
    pack-page.js             Content packs page (#/content): on/off, export, import (one or several files), delete
    library.js               Library page (#/library): look up and read everything in the free rules and the packs that are on
    notes.js                 Notes page (#/notes): sessions, quests, people, places
    print.js                 Print page (#/print): the sheet for paper or PDF
    help.js                  Help page (#/help) and the tutorial
    practice.js              Guided practice: practice character (never saved), guide panel, checked tasks
  actions/                   Dialogs opened by the main buttons
    roll.js                  Roll button: dice roller and roll history dialog
    level-up.js              Level Up wizard
    new-character.js         New character wizard
    settings.js              Settings dialog: theme, Large text, Compact mode, header stats
  app.js                     Bootstrap: loads the characters, fills the header, starts the router
```

Script load order in `index.html` matters: core → data → rules → packs → character store → play and pack forms → cards → pages → actions → app. The seven files directly in `js/packs/` also load in the order listed above.

## Changing the character

Cards only **read** `ch` (the derived sheet). To change something, edit the raw inputs through the store:

```js
WASD.updateCharacter((raw) => { raw.combat.hp.current -= 5; });   // saves, recalculates, redraws
```

The redraw keeps keyboard focus on the element with the same `id`, so give buttons inside cards stable ids.
Characters are saved in `localStorage` (`wasd.roster.v1`). If you change the **shape** of the saved
character (rename or move fields), bump `SCHEMA` in `js/core/character-store.js` (and in the test fixture
`tests/fixtures/kira.js`). Old saved data is then ignored instead of breaking the page.
We use plain `<script>` tags (not ES modules) so the page works when opened straight from disk.

## Screens and zones

Every screen has three zones: **header** (character summary), **content**, and **action** (bottom bar:
Quick Page · Roll · Level Up).

| Screen     | Route            | What it shows |
|------------|------------------|---------------|
| Hub        | `#/`             | All 7 cards, each collapsible, with an *Open … page* link. *Edit layout* shows Up/Down buttons, *All cards full width* and *Reset order*. With no character: the start screen. |
| Card view  | `#/card/combat`  | One card full width, with *Back to hub* and the card title as the page `<h1>`. |
| Characters | `#/characters`   | Every character: open, delete, export, import, back up. |
| Help       | `#/help`         | Tutorial, guided practice, keyboard keys, offline use, What's new. |
| Quick Page | overlay          | Numbered list of all cards. Click, or press 1–7 on a keyboard (8 is Notes). Escape closes. |

## How a card module works

Each file in `js/cards/` registers one card:

```js
WASD.registerCard({
  id: 'combat',                 // used in the URL: #/card/combat
  title: 'Combat',              // heading text
  summary(ch) {                 // one plain-text line on the collapsed card. Most-used value FIRST
    return `AC ${ch.combat.armorClass} · ...`;
  },
  render(ch, ctx) {             // returns the card body as an HTML string
    const h = ctx.sub;          // 'h3' on the hub, 'h2' on the card page. Use it for sub-headings
    return `<${h}>Attacks</${h}> ...`;
  },
});
```

Rules:
- **Never hardcode character data in a card.** Read it from `ch` (built by `WASD.rules.derive()` from the open character).
- **No game math in cards.** Add calculations to `js/core/rules.js`.
- **Escape text** from the character with `WASD.esc()` before putting it in HTML.
- **Sub-headings use `ctx.sub`**, never a fixed `<h3>`, so the heading outline is right on both screens.
- Don't put `<h1>`/`<h2>` in a card body. The shell already provides the card heading.

## Code areas

The work was planned around the three usability-test tasks. The `OWNER:` line at the top of a file
names its area.

| Area | Covers | Main files |
|---|---|---|
| **A: Shell & navigation** | Hub, Quick Page, routing, zones, Edit layout, settings, Level Up (task 2) | `index.html`, `css/base.css`, `css/layout.css`, `js/core/registry.js`, `js/pages/hub.js`, `js/core/router.js`, `js/pages/quick-page.js`, `js/actions/settings.js`, `js/app.js`, `js/actions/level-up.js` |
| **B: Combat lookup** | The cards used mid-fight (task 1) and the dice roller | `js/cards/combat.js`, `js/cards/abilities.js`, `js/cards/skills.js`, `js/actions/roll.js` |
| **C: Character content & creation** | Data model, the "story" cards, the guided build (task 3), spells | `js/pages/characters.js`, `js/cards/spellcasting.js`, `js/cards/equipment.js`, `js/cards/features.js`, `js/cards/identity.js`, `js/actions/new-character.js` |

## Naming

- It's **Quick Page** everywhere (UI text, code, docs). Never "Quick Jump".
- Card ids: `combat`, `abilities`, `skills`, `spellcasting`, `equipment`, `features`, `identity`.
- 2014 terms: **race**, not "species".

## Testing

Run the automated tests from the project folder (Git Bash on Windows):

```bash
bash tests/run.sh          # quick suites, a few minutes
bash tests/run.sh all      # + accessibility audit (axe, 6 themes) and random testing
```

You need Edge or Chrome installed; nothing else. **[tests/README.md](tests/README.md)** explains what each
suite checks, how to read the results, the 10-minute manual keyboard and screen-reader check, and how to add a test.

## Accessibility checklist (check before every change)

- [ ] Works with **keyboard only**: Tab to everything, Enter/Space activates, no traps.
- [ ] **Focus is always visible**. Don't remove `:focus-visible` outlines.
- [ ] Sizes in **rem**. Page still works at **200% browser zoom** (laptop drops to one column).
- [ ] One heading per card. Sub-headings via `ctx.sub`.
- [ ] Collapsibles use a `<button>` with correct `aria-expanded`.
- [ ] No information by color or icon alone (e.g. "proficient" is a text tag).
- [ ] Visual order == DOM order (no CSS `order`, no dense grid placement).
- [ ] Status changes (rolls, moves) are announced with `WASD.announce()`.
- [ ] `bash tests/run.sh` passes (use `all` if you touched styles, dialogs or anything announced).

## Rules source and attribution

The rules data in `js/data/` follows D&D 5th edition **2014** rules and was checked against the
System Reference Document 5.1. Class, race, feature, choice and equipment descriptions are our own short
paraphrases; the numbers come from the SRD tables. Spell descriptions (`js/data/spells.js`, cantrips to 9th level)
and beasts (`js/data/beasts.js`) are the SRD 5.1 text, word for word, as its CC BY 4.0 license allows. Content that is only in the
Player's Handbook (other subclasses, other backgrounds and feats, spells such as *hex*) is not included.
Players can type in content from books they own as a content pack, which stays in their browser.
Please don't add packs with text from published books to this repository.

This work includes material taken from the System Reference Document 5.1 ("SRD 5.1") by Wizards of the Coast LLC
and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the
Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode.

Hero's Ledger is a student project. It is not affiliated with or endorsed by Wizards of the Coast.

## Design decisions

- Quick Page numbering follows the player's **hub order**, so the numbers match what they see.
  The alternative was fixed numbers (1 is always Combat) for muscle memory.
- Card order, open cards, full-width cards, theme and settings are saved per browser in `localStorage`.
  *Edit layout → Reset order* restores the default order with every card closed and normal width (useful between usability-test participants).
- Carrying weight and encumbrance are optional, per character, and off by default.
