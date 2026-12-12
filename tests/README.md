# Testing Hero's Ledger

How to check that the app still works before you push, open a pull request or present.
There are two halves: **automated tests** (one command, a few minutes) and a short **manual check** that only a person can do.

## Quick start

Open a terminal in the project folder (on Windows use **Git Bash**, which comes with Git), then:

```bash
bash tests/run.sh          # quick suites, a few minutes
bash tests/run.sh all      # everything, including the accessibility audit and random testing (5 to 10 minutes)
```

You need **Microsoft Edge or Google Chrome** installed. Nothing else: no Node, no install step.
The script opens the real app in a hidden browser window, clicks through it, and prints a result for each suite:

```
WASD tests using: /c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe
  ok    combat                                     79 checks
  ok    wizards                                    94 checks
  ...
ALL PASSED (1320 checks)
```

When something breaks, you see the failing checks and where the full log is:

```
  FAIL  wizards        63 pass, 9 fail   (log: tests/.out/wizards.log)
          FAIL proficiency +2 -> +3 shown
          FAIL change listed: Stealth +7 +9
```

The exit code is `0` only when everything passed, so the command can also be used in scripts or CI.

## When to run what

| Moment | Run |
|---|---|
| Before every push or pull request | `bash tests/run.sh` (quick) |
| After changing styles, colors, themes, dialogs or anything a screen reader hears | `bash tests/run.sh all` |
| Before handing in or presenting | `bash tests/run.sh all`, then the **manual check** below |

## What each suite checks

| Suite | What it does | Group |
|---|---|---|
| `start` | First visit with empty storage: the tutorial opens by itself, the start screen, Help and "What's new", nothing breaks without a character, creating the first character, and a reload | quick |
| `combat` | Hub, HP damage/heal/temp HP and its limits, bad input, attack rolls, critical hits, equipment and tabs, coins, dice roller, Delete character | quick |
| `wizards` | Level Up 4 → 5 (every changed number, missing level data, Cancel, Escape) and the New character build, step by step | quick |
| `demo` | One play session from start to finish: import Kira, combat, equipment, Level Up, guided build, themes, level history | quick |
| `features` | Every SRD race and subrace (Dragonborn breath weapon, Half-Elf picks), HP undo, death saves and instant death, short and long rests, spell slots, conditions and exhaustion, export/import (including rejected files), Full width (one card, and all cards from Edit layout) | quick |
| `practice` | Guided practice: the practice character is never saved, each task finishes through the real controls, Show me, Skip, End practice, focus after redraws | quick |
| `choices` | Class choices: invocations and their prerequisites (locked ones last, with the reason), Pact Boon and Tome cantrips, Expertise, Lore skills, Circle of the Land spells, bonus cantrips, Magical Secrets, Metamagic, Ranger and High Elf choices in New character, the Features card dialog and the Level Up step | quick |
| `gear` | SRD weapons and armor: Add an item, Remove, weapon properties and proficiency, Dueling, Great Weapon Fighting, off-hand attacks, armor Strength, Stealth disadvantage, armor proficiency | quick |
| `qol` | Parchment and Volcanic themes, the Back to hub button, click to roll (abilities, saves, skills), and ability score methods: standard array, 4d6 drop lowest, 3d6, reroll 1s, typed | quick |
| `classes` | All 12 SRD classes to level 20 through the real Level Up dialog and by hand-worked checks (slots to 9th level, capstones, unlimited Rage): features, subclass at its level, Ability Score Improvements (and Constitution HP), class table values, and rules like Unarmored Defense, Martial Arts, Jack of All Trades and Aura of Protection | quick |
| `powers` | Class and race powers as buttons: Brutal Critical and Savage Attacks dice, Rage (damage, advantage, heavy armor, frenzy, 0 HP and Undo), healing powers, Divine Smite, Sacred Weapon, slot recovery, Flexible Casting, ki, rerolls after a save, and Compact mode | quick |
| `multiclass` | Several classes: the saved format and import check, prerequisites, proficiencies, the SRD's own examples (ranger 4 / wizard 3 slots, Hit Dice, Channel Divinity), pact slots beside shared slots, casting with each class's ability, Hit Dice by size, the Level Up "Class" step, and every pair of classes drawn on every card | quick |
| `spells` | SRD spell data (cantrips to 9th level), spell picker filters (level, school, what it does, chosen or not, Clear), Mystic Arcanum and high-level healing, slots from the class tables (Level Up, Paladins at 2, Warlock pact slots on a short rest), picking spells (limits, Find a spell, always-prepared domain spells, Change spells, Level Up), and casting: attack and save rolls, damage and healing with cantrip and higher-slot scaling, darts and rays, rituals, concentration | quick |
| `extra` | Rules math against hand-worked examples (Fighter Hill Dwarf, Cleric Lightfoot Halfling, Rogue High Elf, Human Wizard, Hill Dwarf Level Up), SRD cantrips and Life Domain, Quick Page order, header stat choice, browser Back, a real page reload | quick |
| `packs` | Content packs with made-up content: the page (import box on top, packs folded when there are two or more, long option lists shortened with Show all), checking files, the subclass and spell forms, the Subclass step in Level Up and New character, a subclass's skills, tools, languages and cantrip picks, what the app applies, casting a pack spell, editing and renaming, packs that are off or missing, Change subclass, names used twice, export and import, full storage, and newer subclass rules (a saving throw or one instead, weapons by name, whole class lists, a short list of cantrips, short-rest regain, attacks, powers switched on, kinds to choose from, feats that need a race) and companions (checking, choosing one, numbers by level, replaced by an optional feature, only for one subclass, damage, heal and rolls on the Combat card, long rest, the form), subclass bonuses (an ability modifier, from a level, only in heavy armor), extra damage rows and companion AC by level and double-proficiency skills, weapon and skill-or-language picks with later picks, a chosen damage type, other speeds, items with any of several bases, and the rule to move race increases (the forms too), counters a long rest sets to a number, cantrips for a subclass of a class that doesn't cast, invocations from a feat, the Small race prerequisite, packs inside character files (what goes in, the export question, import adding a pack or only what is missing, the file field), the player's own conditions (checking, rolls, speed and Armor Class, levels, the countdown, a short rest, pack off, the form), and a campaign setting (classes and races offered, a class's spell list, weapons by name, the setting's words, the dialog, two settings) | quick |
| `library` | The Library page with the SRD and a made-up pack: finding by name and by what is inside (features, options), Show and From, 30 at a time, every entry’s text complete, what is open kept, packs that are off, Add to the character for items, feats and conditions, no character; and importing several packs at once (one save, one question for packs already there, a result for each file, full storage, the most packs) | quick |
| `notes` | The Notes page (writing, searching, kinds, done, a cancelled text kept, Delete), the character’s picture (made smaller, described, changed, removed), notes and picture in character files and through level restore, full storage, favorites on both cards, and the Print page with each option | quick |
| `wild-shape` | Wild Shape: every SRD beast’s numbers checked against its dice, which beasts a druid level allows, the dialog, the sheet in a form (scores, skills, Armor Class, speeds, attacks), damage carrying over, turning back, rests, Undo, what is blocked in a form (casting, Level Up), the beasts in the Library, the box with the last beasts, and (with a made-up circle) what a druid subclass from a pack changes: challenge limits, healing with slots, elementals, powers that share the counter | quick |
| `forms` | Forms a content pack’s feat lets a character change into, with made-up content: checking files, the buttons on the Combat card, scores, Armor Class, speeds and natural weapons in a form, an SRD beast’s statistics with your own hit points, regaining, exhaustion, Undo, what is blocked (casting, Level Up), Wild Shape, print, the feat form and the Library | quick |
| `items` | Magic items and items with their own numbers: the Add and Edit dialogs, bonuses for one weapon only, extra damage, attunement (three at most), charges and rests, Constitution items and hit points (also through Level Up), custom weapons, armor and shields, older saved items | quick |
| `feats` | Feats, backgrounds and items in content packs, with made-up content: checking files, every form, a feat in Level Up and with Add a feat, its hit points, picks and spells, Remove, packs that are off, renaming, a background in New character and Edit details, items from a pack, export and import | quick |
| `races` | Races, subraces and option lists in content packs, with made-up content: checking files, the forms, a pack race and a new subrace for an SRD race in New character (ability and skill picks, speed, traits, natural armor, spells, cantrip picks), what is read from the pack later, packs that are off, renaming, option lists picked through a feat, subclass or race, Metamagic and fighting styles from a feat, a list added to Eldritch Invocations (prerequisites, spells, counters, the form), lists added to Metamagic, Pact Boon, Fighting Style (by class) and another pack's list, options that teach cantrips or a pick from a list, proficiency-bonus counters and counters that join another (the form too) | quick |
| `pack-classes` | Whole classes in content packs, with a made-up class, and subclass tables (uses and dice from a column, Unlimited): checking files, the class form and a subclass for it, New character and Level Up with it (hit points, gear, the class table, limited uses from a column, fighting style, option list picks), multiclassing into it, renaming, a pack that is off, choosing a subclass added later, and magic item rules (more attunement by level, saves per attuned item, Intelligence for magic weapons, twice an ability modifier, options that need a level), and optional class features (turned on per character, what they replace with its picks, counters and extra damage, bonuses by level, picks at two levels, spells, the Features card, Level Up, the form, renaming, pack off) | quick |
| `pack-casting` | Spellcasting in content packs, with made-up classes and subclasses: checking files, slot tables for each caster type (half rounded up, third, pact), multiclass slots, a pact caster joining a Warlock's level, New character and Level Up with a pack caster, the class and subclass forms, page notes, renaming and a pack that is off | quick |
| `saved-data` | Old-format, corrupt and unknown saved data must never break the app; a character saved by the one-character version moves into the Characters list | quick |
| `layout` | 320, 360 and 640px wide, normal, with Large text, in Compact mode and with three classes: nothing may scroll sideways | quick |
| `audit` | axe-core (WCAG 2.2 AA + best practice) plus our own checks (duplicate ids, heading order, focus inside dialogs) on 1,074 screen states: every card, tab, dialog and wizard step in all 6 themes, plus death saves, conditions, spell slots, race choices, a full-width card, the start screen, every tutorial step, Help, Characters, Level history, the spell pickers, the Cast dialog, a spellcaster's card, Add an item, class choices, the guided practice panel, class powers and their dialogs, a pack race and a pack class in New character, ammunition on the Combat and Equipment cards, earlier rolls, every feature open, and Compact mode | all |
| `monkey` | Random testing: 1,200 random keyboard-user actions per run (four runs, two with multiclass characters and one of those with a content pack whose class, race, feat, background, items and option list the characters get), checking after every step that nothing errors, HP stays in range, nothing goes negative, screen and saved data agree, and focus is never lost | all |

Run one or a few suites by name: `bash tests/run.sh combat layout`.

## Manual check (about 10 minutes, a person has to do this)

Automated tests can't hear a screen reader or feel a keyboard. Do this after big changes.
The steps use Kira: import `demo/kira.json` first (Characters → Import).

**Keyboard only.** Unplug or ignore the mouse.
1. Press Tab from the top. You should see a clear blue focus ring on every stop, in a sensible order, and never get stuck.
2. Open and close a card with Enter. Damage Kira with Tab and Enter, then roll an attack.
3. Open Quick Page, press `5`, then go back with the **Back to hub** link.
4. Level Up with only the keyboard: arrow keys pick the HP option, Enter moves on, Escape cancels. Focus should return to the Level Up button.
5. In Equipment, Tab to the tab strip and switch tabs with the ← → keys.

**Screen reader.** Windows: [NVDA](https://www.nvaccess.org/) (free; Insert+Q quits). Mac/iPhone: VoiceOver (Cmd+F5).
1. Damage Kira and listen: you should hear "Kira took 5 damage. HP 22 of 31."
2. Open the dice roller, roll a d20: the result is read out.
3. Level Up: each step's heading is read ("Step 2 of 4: Proficiency and bonuses"). After confirming you hear "Kira is now level 5."
4. Press H to jump between headings on the Hub: one heading per card, nothing skipped.

**Zoom and themes.**
1. Browser zoom 200% and 400% (Ctrl/Cmd and +): no sideways scrolling, nothing cut off.
2. Gear (top right): try every theme and Large text. Text should stay easy to read everywhere.

**Real phone (if you can).** Open the app on a phone: buttons should be easy to hit and the bottom bar shouldn't cover what you're typing.

Write down anything odd with the step number and what you expected.

## Adding a test

Each suite is a plain script in `tests/suites/` that runs inside the app page after it loads. It drives the app like a user and writes `PASS ...` / `FAIL ...` lines into a `<pre id="test-out">` at the end. The easiest start is to copy a check from `combat.js`:

```js
type('#hp-amount', '5'); await click('#hp-damage');
ok(WASD.raw.combat.hp.current === 22, '5 damage -> 22');
```

- `ok(condition, message)` records a PASS or FAIL.
- `click('#id')` clicks and waits briefly; `type('#id', 'text')` fills a field.
- Before writing a check, work out the expected number **by hand** (from the rules or the design), not by copying what the app shows, otherwise the test only proves the app agrees with itself.
- A new suite file also needs one line in the `run_suite` list in `tests/run.sh`.

When you fix a bug, first add a check that fails because of the bug, then fix it and watch the check pass.

## Options

| Setting | Example | Effect |
|---|---|---|
| `VERBOSE=1` | `VERBOSE=1 bash tests/run.sh combat` | Print every check, not just failures |
| `SHOW=30` | `SHOW=30 bash tests/run.sh` | Show up to 30 failing lines per suite (default 8) |
| `BUDGET_SCALE=3` | `BUDGET_SCALE=3 bash tests/run.sh all` | Give a slow computer 3x more time |
| `BROWSER_BIN` | see Troubleshooting | Use a specific browser |
| `MONKEY_STEPS`, `SEED` | `MONKEY_STEPS=5000 SEED=7 bash tests/run.sh monkey` | Longer random run, or a different random sequence. The same seed always repeats the same actions, so a failure can be reproduced. |

## Troubleshooting

- **"No Edge or Chrome found."** Point the script at your browser:
  `BROWSER_BIN="/c/Program Files/Google/Chrome/Application/chrome.exe" bash tests/run.sh`
  (Mac: `BROWSER_BIN="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"`).
- **"FAIL no output"**: the page didn't finish in time. Try `BUDGET_SCALE=3`. If it still fails, open the generated page `tests/.out/<suite>.html` in your normal browser and look at the console (F12) for an error.
- **Newer Edge on Windows (seen with version 158) prints nothing for `--dump-dom`.** The runner handles this automatically. Every test page also loads `tests/reporter.js`, which copies each result line into the browser console. When the page output is empty, the runner reads those lines from `tests/.out/<suite>-browser.log` instead. You don't need to do anything.
- **Windows: "bash is not recognized"**: use the Git Bash app (Start menu), not PowerShell or Command Prompt.
- **A failure you don't understand**: the full log is in `tests/.out/<suite>.log`. Each FAIL line says what was expected and what the app did.
- **Phone-width accessibility scans:** at narrow widths axe-core reports whichever control happens to sit under the sticky bottom bar. That's a known false positive: axe doesn't scroll the page, and focusing any control scrolls it clear. That's why the `audit` suite runs at desktop width. The `layout` suite covers narrow widths.

`tests/.out/` holds generated pages, logs and temporary browser profiles. It's git-ignored and safe to delete.

## Files

```
tests/
  run.sh                 the test runner (this is what you run)
  reporter.js            copies results to the browser console (fallback for newer Edge)
  fixtures/kira.js       Kira, the test character (no longer in the app); saved before each test page loads
  README.md              this file
  suites/                one script per suite (see the table above)
  vendor/axe.min.js      axe-core 4.10.2 accessibility engine (Deque Systems, MPL-2.0, unmodified)
  .out/                  generated output (git-ignored)
```
