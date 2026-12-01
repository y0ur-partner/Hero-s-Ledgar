# Design note: multiclassing and your own rules (content packs)

Status: **proposal, nothing built yet** (2026-11-30, branch `levels-and-homebrew`).
Both features change how a character is saved, so they are designed together here before any code.

## 1. Multiclassing (2014 rules, all in the SRD 5.1)

The SRD 5.1 has the full multiclassing rules (pages 56-58), so no Player's Handbook text is needed.

### What the rules say (SRD 5.1, paraphrased)

| Rule | What it means for the app |
|---|---|
| **Prerequisites**: 13 in the ability scores of both your current class and the new class (Fighter: Str 13 or Dex 13; Monk: Dex 13 and Wis 13; Paladin: Str 13 and Cha 13; Ranger: Dex 13 and Wis 13; the others one score) | Level Up offers a new class only when the scores allow it, and says why when they don't |
| **Character level** = the sum of class levels. Proficiency bonus and XP use it | `derive` needs a total level and a level per class |
| **Hit points**: the 1st-level maximum only for your very first class; after that, each class's die (or average) + Con | Level Up uses the die of the class that gains the level |
| **Hit Dice** of different sizes are kept apart (paladin 5 / cleric 5 = 5d10 + 5d8) | Short rests spend dice by size; the Combat card lists each size |
| **Proficiencies**: a new class gives only some starting proficiencies (Multiclassing Proficiencies table: e.g. Rogue = light armor, one Rogue skill, thieves' tools) | A small table per class; saving throws come only from the first class |
| **Class features** come at each class's own level | Features, resources, choices and tracks are looked up per class level |
| **Extra Attack** from two classes doesn't stack; **Unarmored Defense** only once; **Channel Divinity** uses don't add up | Three small special cases in `rules.js` |
| **Spell slots**: add full-caster levels (Bard, Cleric, Druid, Sorcerer, Wizard) and half of Paladin and Ranger levels (rounded down), then read the Multiclass Spellcaster table (the same as the full-caster table) | One slot pool for all classes with Spellcasting |
| **Spells known and prepared** are worked out per class, each with that class's ability | The Spellcasting card groups spells by class, with each class's save DC and attack bonus |
| **Pact Magic** slots stay separate, but either kind of slot can cast either class's spells | Warlock pact slots shown next to the shared pool |

### How a character would be saved

Today: `identity: { className, subclass, level }`. Proposed (schema 3):

```js
identity: { ...,
  classes: [                        // in the order they were taken; the first is the starting class
    { name: 'Fighter', level: 3, subclass: 'Champion' },
    { name: 'Wizard',  level: 2, subclass: '' },
  ],
}
spellcasting: { spellsByClass: { Wizard: [...] }, slots: [...], concentrating }
```

- `level` (total) and `className` (the first class) stay as derived values, so cards that only show them keep working.
- **Old saves are converted, not dropped:** a schema 2 character becomes `classes: [{ name, level, subclass }]`. Import does the same for old files.
- Level history keeps working: each snapshot is a whole character.

### What changes in the app

1. `rules.js`: every "class level" lookup (features, tracks, resources, choices, cantrip scaling stays on total level) takes the level of that class; slots from the multiclass table.
2. **Level Up**: a first step "Which class gains this level?": your classes, plus new classes you qualify for (with the reason if not). Then the same steps as now, for that class.
3. **Spellcasting card**: one section per casting class (ability, DC, attack, spells), shared slots above.
4. **Combat card**: Hit Dice by size; rests spend the right die.
5. **Identity and header**: "Fighter 3 / Wizard 2".
6. Tests: a multiclass suite with hand-worked examples from the SRD text (the ranger 4 / wizard 3 slot example, paladin 5 / cleric 5 Hit Dice, cleric 6 / paladin 4 Channel Divinity).

Rough size: the biggest change since the start (every rule that reads `level`). Two to three working sessions, done in stages: data model and migration, then rules, then Level Up, then the cards.

## 2. Your own rules: content packs

The app ships only SRD content. Players who own the Player's Handbook (or write homebrew) can add their own
**content pack**: a file they write or are given, kept only in their browser. The app never includes or
uploads that content.

### What a pack can hold (first version)

| Type | Example | Fields (same shapes the app already uses) |
|---|---|---|
| **Subclasses** | College of Valor, Path of the Totem Warrior | `class`, `name`, `level`, `features: { level: [{ name, summary }] }`, optional `alwaysPrepared`, `resources`, `choices` |
| **Races and subraces** | Wood Elf, Mountain Dwarf | `bonuses`, `speed`, `features`, `skills`, optional `cantrips`, `weaponProf` |
| **Spells** | *hex*, *armor of Agathys* | `name`, `level`, `school`, `classes`, `castingTime`, `range`, `components`, `duration`, `concentration`, `ritual`, `text`, optional `roll` |
| **Backgrounds** | Criminal, Soldier | `skills`, `feature: { name, summary }` |
| **Feats** | Sharpshooter | `name`, `prerequisite`, `summary` |

Later, possibly whole classes (they need every table, so they come last).

### File format

```json
{
  "format": "heros-ledger-pack",
  "version": 1,
  "id": "my-phb-subclasses",
  "name": "My Player's Handbook subclasses",
  "note": "Typed from my own book, for my own use.",
  "subclasses": [
    { "class": "Bard", "name": "College of Valor", "level": 3,
      "features": { "3": [{ "name": "Bonus Proficiencies", "summary": "..." }] } }
  ],
  "spells": [ { "name": "Hex", "level": 1, "classes": ["Warlock"], "...": "..." } ]
}
```

### How it works in the app

- **Rules & content page** (`#/content`, linked from Characters and Help): import a pack, see what it adds,
  turn it on or off, delete it, export it. Packs are saved per browser (`wasd.packs.v1`), separate from characters.
- **Choosing a subclass:** today the SRD's one subclass is taken automatically. With a pack, Level Up shows a
  "Choose your subclass" step when there is more than one (SRD first, pack ones marked with the pack's name).
- **Everywhere else** pack content appears next to SRD content, with a text tag naming the pack (never color alone).
- **Characters remember their packs:** an exported character lists the pack ids it uses. Importing it without
  the pack still works, and the app says which pack is missing instead of guessing.
- **Safety:** a pack is data only (JSON), never code. It is checked before it's saved (known fields, text length,
  no `<`, `>` or backticks, like character import), and every text is escaped when shown.
- **Rules effects:** only what the app already knows how to apply (always-prepared spells, resources, choices,
  skills, speed, unarmored AC, critical range). Anything else is shown as text, the same as SRD features today.

### Possible later step: an in-app editor

A form to type a subclass or spell instead of writing JSON (the same checks, then saved as a pack).
More work, but friendlier for players who don't write JSON.

## Suggested order

1. **6th-9th level spells** (needed by levels 11-20, and a pack's spells use the same shape).
2. **Content packs** with subclasses and spells first (a pack page, import and validation, the subclass choice step).
   Then races, backgrounds and feats.
3. **Multiclassing** (schema 3), designed so packs' subclasses work for any of a character's classes.

Packs come before multiclassing because they don't change the saved character shape much (a subclass name and
a list of pack ids), while multiclassing changes almost every rule; doing packs first means the
multiclass work only has to be done once, with packs already in place.
