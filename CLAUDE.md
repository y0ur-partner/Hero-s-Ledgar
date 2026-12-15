# CLAUDE.md

Instructions for AI coding sessions on Hero's Ledger. Read `docs/PLAN.md` for the full plan, accessibility rules and working style.

## Rules edition: D&D 5e 2014 only

This app follows the **Dungeons & Dragons 5th Edition 2014 rules only**: the 2014 Player's Handbook and SRD 5.1. It does **not** follow the 2024 revision.

Everything in the app must reflect 2014: rules, numbers, feature names and terms. In practice:

- Say **race**, not "species". Ability score increases come from **race**, not background.
- No 2024-only rules: origin feats, Weapon Mastery, Cunning Strike, Heroic Inspiration, Bloodied as a rules condition, the Utilize action, "Hit Point Dice", and so on.
- Class features come at their **2014 levels**. For example, Rogue level 5 is Uncanny Dodge and Sneak Attack 3d6 only, and the Cleric picks a Divine Domain at level 1.
- Racial traits, spell effects, and hit point and AC math follow the 2014 text.
- The rules reference is the **SRD 5.1** (attribution in `README.md`). It has 9 races (all in `js/data/classes.js`), with one subrace each for Elf, Dwarf, Halfling and Gnome (High Elf, Hill Dwarf, Lightfoot Halfling, Rock Gnome), one Cleric domain (Life) and one background (Acolyte). Race and subrace are separate fields. Anything outside the SRD needs the user's Player's Handbook, so ask.
- If a stat, rule or feature isn't in the repo's data (`js/data/`), **ask instead of inventing it**.
- Spells (`js/data/spells.js`) are every SRD 5.1 spell, cantrips to 9th level, with the SRD text word for word (CC BY 4.0). They were generated from the SRD PDF and the rolling data (`roll`) was checked by hand. If a spell is wrong, fix that entry, keeping its text identical to the SRD.
- Class data covers all 12 SRD classes to **level 20**: levels 1 to 10 in `js/data/classes.js`, 11 to 20 in `js/data/classes-high.js`, each with its one SRD subclass (taken automatically at its level). Level Up stops at 20.
- Weapons and armor (`js/data/equipment.js`) are the SRD 5.1 tables. Class, subclass and race choices (`js/data/choices.js`: invocations, Expertise, Metamagic, favored enemy, Circle of the Land...) are SRD 5.1, up to level 20. Multiclassing (`js/data/multiclass.js`) is the SRD 5.1 rules: in `js/core/rules.js`, class rules use the level in that class and only proficiency bonus, cantrip dice and racial traits use the total level. How it is saved, and the plan for content packs: `docs/design-multiclass-and-content-packs.md`. Content only in the Player's Handbook (e.g. *hex*) is not included; ask before adding any.
- Where files go: `js/core/` (what everything stands on), `js/data/` (SRD data), `js/packs/` (content packs; their dialogs in `js/packs/forms/`), `js/play/` (what the cards use), `js/cards/`, `js/pages/`, `js/actions/`. A new file needs its `<script>` in `index.html`; the tests and the offline copy read the list from there.
- Text helpers (`cap`, `many`, `orList`, `ORD`, `ordinal`) are in `js/core/words.js` (`WASD.words`), with `WASD.listNames()`. Use them, don't write a new copy. Damage types: `WASD.packs.DAMAGE`.
- The sheet is worked out by `deriveSheet` in `js/core/rules.js`, which calls the parts in order (the order matters: powers need the modifiers, a beast's scores come after the hit points). Put a rule in the file of its part in `js/core/rules/` (functions that get what they need as arguments, shared through `WASD.rulesParts`, which only these files use). The rest of the app uses `WASD.rules`.
- In `js/packs/`: the fields are checked in `check-*.js`, `build.js` puts what is in use into the app's data, `packs.js` is `WASD.packs`. `WASD.packParts` is only for these files. A new field: check it, use it, add it to the form, and write it in `docs/content-pack-format.md`.
- Content packs (`js/packs/`, their dialogs in `js/packs/forms/`, with `js/play/feats.js`, `js/play/items.js` and `js/pages/pack-page.js`) are the player's own classes, subclasses, spells, feats, backgrounds, items, races, subraces, option lists and conditions, kept in their browser. Look subclasses up with `WASD.subclassOf()` / `WASD.subclassesFor()`, not `classData[x].subclass` (that is the SRD's one), feats and backgrounds with `WASD.featData()` / `WASD.backgroundData()`, races with `WASD.raceDef()` / `WASD.raceInfo()`, and a class's spellcasting with `WASD.castingOf(class, subclass)` (a pack subclass can bring spellcasting to a class that doesn't cast). Pack classes, races and option lists are added to `WASD.classData` (and `WASD.MULTICLASS`), `WASD.raceData` and `WASD.CHOICE_GROUPS` when packs change, so don't keep your own copy of those, and look a class up by own property (a character's class can be from a pack that is off). Never put text from a published book in the repo, not even as a test or sample pack: the tests use made-up content.
- Notes and the picture (`js/pages/notes.js`, `js/play/picture.js`) are saved **beside** `raw` on the character's entry, not in it, so level snapshots don't copy them: use `WASD.getNotes()` / `updateNotes()` and `getPicture()` / `setPicture()`. Favorites are in `raw.favorites`.
- Wild Shape (`js/play/wild-shape.js`, beasts in `js/data/beasts.js`, SRD text word for word): `raw.combat.wildshape` is the form. While it is on, `WASD.character.combat.hp` is the beast's and `combat.hp.own` the character's; `raw.combat.hp` is always the character's own. A druid subclass from a pack can change its rules (`wildShape`: read with `WASD.wildShape.rulesOf(raw)`); the elementals are in `js/data/elementals.js`, apart from `WASD.BEASTS`. `raw.combat.beasts` is the last forms taken.
- Forms from a pack's feat (`js/play/transform.js`, the feat's `forms`): `raw.combat.form = { feat, name, gear }`, applied in `js/core/rules.js` (`withForm`). Unlike Wild Shape the hit points are always the character's own, also in a beast's form. The two never go together.
- Roll history (`js/core/roll-log.js`): a new kind of roll in play must reach it. Setting `WASD.lastRoll` does; anything else calls `WASD.rollLog.add()`.
- The Print page (`js/pages/print.js`, `css/print.css`) leaves out what is going on right now (conditions, powers, Wild Shape, forms). If the sheet gets something a player needs on paper, add it there too.
- The Library page (`js/pages/library.js`) lists every kind of content from the data in use. If you add a kind of content or a field a player should read, add it there too.
- Hit point maximum: read `WASD.character.combat.hp.max`. The saved `raw.combat.hp.max` is only what the levels gave; `js/core/rules/abilities.js` adds feats and items (equipped, and attuned if needed).
- The app has **no built-in character** (since 2026-11-25). Guided practice builds a temporary practice character that is never saved. Kira lives only in `tests/fixtures/kira.js` (tests) and `demo/kira.json` (a sample character to import).
  If you aren't sure whether something is 2014 or 2024, say so rather than guessing.

## Other standing rules (details in docs/PLAN.md)

- Plain HTML, CSS and JavaScript. Don't add frameworks or dependencies without asking.
- Accessibility:
  - Real buttons and inputs with labels.
  - Fully keyboard operable, with visible focus.
  - Announce HP, dice and level-up changes through `WASD.announce`.
  - Never rely on color alone.
  - WCAG AA contrast.
  - Works at 200% zoom.
- Before pushing, run `bash tests/run.sh` (or `bash tests/run.sh all` after style, dialog or ARIA changes). See `tests/README.md`.
- After each task, add a short factual row to `AI-DISCLOSURE.md`.
- When a user-facing change ships, add it to "What's new" in `js/data/changelog.js` (plain words for players).
