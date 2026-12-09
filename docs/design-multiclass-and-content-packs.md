# Design note: multiclassing and your own rules (content packs)

Status: **multiclassing is built** (2026-12-08, section 1 describes it as it is). **Content packs are still a proposal.**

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

### How a character is saved

The first version of this note planned a new format (schema 3) and a conversion of every character. That was
dropped: an older copy of the app (offline, or after going back a version) deletes characters it can't read.
Instead the format only gains fields, and the schema stays 2:

```js
identity: { className: 'Fighter', subclass: 'Champion', level: 5,   // the first class, and the TOTAL level
  classes: [                        // only with two or more classes, in the order they were taken
    { name: 'Fighter', level: 3, subclass: 'Champion' },
    { name: 'Wizard',  level: 2, subclass: 'School of Evocation' },
  ],
}
spellcasting: { spells: [{ name, level, cls: 'Wizard' }], slots: [...], pact: { used: 1 } }
combat:  { hitDiceUsed: 1, hitDiceOther: { 6: 1 } }     // the first class's die, and the other sizes
choices: { fightingStyles: [...], fightingStylesOf: { Paladin: ['Defense'] } }
```

- A single-class character is saved exactly as before, so nothing had to be converted.
- Anything without a class name belongs to the first class.
- If an older copy of the app raises `level`, the extra levels count for the first class.
- Saved characters that this version can't read are kept in the saved list (`unreadable`), not deleted.

### Where it is in the app

1. `js/data/multiclass.js`: the prerequisites and proficiencies tables, `WASD.classesOf(raw)`, `WASD.gainLevel(raw, cls)`,
   `WASD.whyNotClass(ch, cls)`, `WASD.slotsFor(classes)` and the features that don't add up.
2. `js/rules.js`: every class rule uses the level in that class; proficiency bonus, cantrip dice and racial traits use the total.
3. **Level Up**: a "Class" step (which class gains this level, what it brings, why a class isn't open yet). It comes first
   for a character with several classes. With one class it appears after "Choose another class" on the Hit points
   step, so an ordinary level up has no extra step.
4. **Spellcasting card**: shared slots, then one section per class. **Combat card**: Hit Dice by size. **Features card**:
   a table and a Fighting Style per class. **Identity and header**: "Fighter 3 / Wizard 2".
5. Tests: the `multiclass` suite, with the SRD's own examples.

### How unclear rules were read

- **Paladin and Ranger together:** their levels are added, then halved and rounded down, as the SRD sentence reads.
  Some tables halve each class first, which is one lower when both levels are odd.
- **Long rest:** the rules don't say which Hit Dice come back. The largest do first, since they heal the most.

### Not built

- New character makes a level 1 character with one class; further classes come through Level Up.
- Changing the order of classes, or taking a level out of the middle (Level history goes back to a whole saved level).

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

1. **6th-9th level spells**: done (needed by levels 11-20, and a pack's spells use the same shape).
2. **Content packs** with subclasses and spells first (a pack page, import and validation, the subclass choice step).
   Then races, backgrounds and feats.
3. **Multiclassing**: done first after all (2026-12-08). Each class in `identity.classes` has its own `subclass`, so a
   pack's subclass can belong to any of a character's classes.
