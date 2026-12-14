# Design note: multiclassing and your own rules (content packs)

Status: **multiclassing** and **content packs** are built (2026-12-08 and 2026-12-09; both sections describe them as they
are). Packs hold classes, subclasses, spells, feats, backgrounds, items, races, subraces and option lists. Pack classes can
cast spells, and a subclass can bring spellcasting to a class that doesn't cast (2026-12-09). Packs inside character files
are still to do.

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
| Content pack casters (not in the SRD) | Counted by their kind: all levels, half rounded down, half rounded up, or a third rounded down (`WASD.CASTER_SHARE`) |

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
2. `js/core/rules.js`: every class rule uses the level in that class; proficiency bonus, cantrip dice and racial traits use the total.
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

The app ships only SRD content. Players who own a rulebook (or write homebrew) can add their own **content pack**.
It is kept only in their browser. The app never includes or uploads that content.

### What was decided

- **Forms first, files for sharing.** Few players would write JSON, so a pack is typed into forms. Export and Import move it.
- **Text plus simple building blocks.** A subclass is features by level. On top of that the player can fill in what the app
  already applies. A pack is data, never code, so any other rule stays text.
- **Order:** subclasses and spells (done), feats, backgrounds and items (done), races and lists of options (done), whole
  classes without spellcasting (done; built with the Blood Hunter in mind at David's request, tested with a made-up class), spellcasting for pack
  classes and subclasses (done; with the Artificer, Eldritch Knight-style subclasses and pact subclasses in mind, tested with made-up
  ones), then packs inside character files.

### What a pack holds now

| Type | Fields |
|---|---|
| **Class** | `name`, `blurb`, `hitDie`, `saves`, `primary` (best scores, for the suggested standard array), `armorProf`, `weaponProf` (categories or SRD weapons), `tools`, `skills` (`count`, `from`; none = any), `start` (an SRD `weapon` and `armor`), `asi` levels, `subclass` (`level`, `title`), `fightingStyle` (`from`, SRD `options`), `features` by class level, `columns` (the class table: `label` and `values` by level, each lasting until the next), `resources` (also `column`: the count from a column), `listPicks` by class level, `casting` (below), `multiclass` (`needs`, `armorProf`, `weaponProf`, `tools`, `skills`) |
| **Subclass** | `class` (an SRD class or a pack class), `name`, `blurb`, `features` by class level, `armorProf`, `weaponProf`, `critOn`, `columns` (its own table by class level, shown with the class's), `resources` (a number, an ability modifier, the proficiency bonus or twice it, or a column of its table, with an optional `die` column to show; short or long rest; a column value of Unlimited means no limit, for classes too), `alwaysPrepared` by level, `spellList` (more spells to choose from), `listPicks` by class level, `casting` for a class that doesn't cast, and at the subclass's level `skills`, `tools`, `languages` and `pick` (skills, optionally only from `skillsFrom` and with `skillExpertise`; languages; tools, optionally of one `toolKind`; cantrips from the class's own list or `cantripClass`'s, with the class's spellcasting ability, not counted against cantrips known). Each pick is a choice group of its own, `sub-<class>--<subclass>-<kind>`, placed before Expertise; renaming the class or subclass moves the saved picks. Also: `weaponProf` can name SRD weapons; `save` (`ability`, `level`, `instead`: a character who already has that saving throw chooses one of these, group `-save`); `spellLists` (whole class lists to choose from); `cantripsFrom` (only these cantrips for the cantrip pick); `kinds` (`title`, `level`, 2 to 8 `options` with their own `features`, `alwaysPrepared` and `spellList`: the player picks one, group `-kind`); counters with a fixed `die` and `shortRegain` (a long-rest counter that gives back some uses on a short rest); `attacks`, `powers`, `companions` and `extraDamage` (below); `pick.weapons` (any weapon, even one the class knows, optionally filtered with `weaponFilter`: `without` properties, `also` weapon ids), `pick.skillOrLanguage` (one skill, from `skillsFrom` if given, or one language per pick), `pickLater` (more of a pick at later class levels, in the same choice group); `cantripAbility` (cantrips for a class that doesn't cast, from `cantripsFrom` or `cantripClass`, with this ability); counters with `longRestTo` (a long rest sets the count to that number, not full; Regain adds one) and `shortIfEmpty` (the short-rest regain only when none are left); `speeds` (below); `modifiers` (bonuses to anything but ability scores: a number or an ability modifier, from a class `level`, optionally only in some `armor`: none, light or none, heavy; added once the ability modifiers are known) |
| **Optional class feature** (`classOptions`) | `class` (an SRD class or a pack class), `name`, `level` (the class level it can be turned on), `summary`, `replaces` (up to 5 feature names), `features` (later parts by class level), `resources` (from a class level), `modifiers` (each with the class `level` it starts), `pick` (skills, expertise, languages, tools: how many at which class level, `{ 3: 1, 10: 1 }`; skills from the class's list with `classSkills`, or `skillsFrom`), `spellList` (more spells for the class's list), `spellsAt` (by class level: always known, once per long rest without a slot, and with slots), `subclass` (only characters with that subclass can turn it on; others see "Needs <subclass>"), `attacks`, `powers`, `companions` and `extraDamage` (below). A class that doesn't cast can't have spells |
| **Attack** (`attacks`) | A row on the Combat card: `name`, `level`, `ability` (one, or several: the better), `spell` (a spell attack), `dice` or `die` (a column of its table, or the Monk's Martial Arts die) with `count`, `type`, `range`, `noMod`, `extra` dice, `note`. Proficient; adds the to-hit and damage bonuses (spell attack bonuses for a spell attack) |
| **Power** (`powers`) | Switched on and off on the Combat card: `name`, `level`, `text`, `spends` (a counter's name: its Use button starts it), `armor` (`none` or `light`), `noShield`, `modifiers` (any stat but ability scores; a number or an ability modifier, at least 1). Saved in `combat.active` as `pack-<class>-<power>`; ended by a long rest |
| **Other speeds** (`speeds`) | Climb, swim or fly: `kind`, `feet` (a number or `walk`: the walking speed now), `level` (class level; character level for a race; none for a feat), `note`. For races, subraces, feats, subclasses, kinds and optional features. The highest of each kind is shown under Speed on the Combat card; conditions and exhaustion change it like walking |
| **Extra damage** (`extraDamage`) | Damage added to a hit, a row on the Combat card with Roll damage only (like the SRD's Divine Strike): `name`, `level`, `dice` or `die` (a column of its table) with `count`, `bonus` (a number, `prof`, `level`, `halfLevel` or an ability modifier), `type` (a damage type, or `weapon`: the weapon's) or `types` (the player chooses one, choice group `-type-<name>`), `note` (when it applies). Dice, a bonus or both |
| **Companion** (`companions`) | A creature that fights beside the character, with a stat block on the Combat card: `name`, `level`, `kind`, `feature` (the feature that gives it: an optional feature that replaces it takes the companion away), `ac` (+ proficiency bonus with `acProf`; `acAt`: more from a class level), `hp` (`base`, `perLevel` × the level in that class, plus an `ability` modifier of the character's; with `higher`, the higher of `base` and the rest), `speed` (text), `scores`, `saves` and `skills` (+ proficiency bonus; `expertSkills`: + twice it), up to 4 `traits` and 2 `attacks` (`hit`: `spell` for the character's spell attack, an ability of the companion's (its modifier + proficiency bonus) or a number (+ proficiency bonus with `hitProf`); `dice`, `bonus`, `damageProf`, `type`, `range`, `note`). Two or more: the player picks one (group `-companion`) |
| **Spellcasting** (`casting`) | `ability`, `type` (`full`, `half`, `halfUp`, `third` or `pact`), `from` (class level), `prepare` (`known`, `level` or `halfLevel`), `cantrips` and `known` by level, `pactSlots` and `pactLevel` by level, `pactShare` (`third`, `half` or `all`: joins another Pact Magic class), `lists` (other classes whose spells it chooses from), `spells` (more spells on its list), `ritual` |
| **Spell** | The shape of `js/data/spells.js`, with `roll` limited to attack, save, damage, healing, dice for higher slots and cantrip growth |
| **Feat** | `summary`, `prerequisite` (ability scores: all of them, or one of them with `prerequisiteAny`), `prerequisiteCasts` (can cast at least one spell), `prerequisiteArmor` (light, medium or heavy), `prerequisiteLevel` (character level; in Level Up the new one), `prerequisiteFeats` (all of them; a new name is followed), `prerequisiteText` (shown, not checked), `pair` (a group name: two feats of the group, or one and +1 to a score, for one Ability Score Improvement in Level Up; the first counts when the second needs it), `repeatable` (can be taken more than once), `raise` (one of these scores, to 20 at most, with its saving throw if wanted), `prerequisiteRace` (one of these races or subraces), `prerequisiteSize: 'small'` (or any Small race), `prerequisiteClassCasting` (the Spellcasting or Pact Magic feature from a class), `pick.invocations` (Eldritch Invocations in a group of its own, `feat-<name>-invocations`, offering the Warlock list; one with a prerequisite only for a warlock who meets it, checked at the warlock level), `spellClass` (the class list its cantrip and spell picks come from, any class name; none = any; the page warns if no class has that name), `cantripsAttack` (its cantrip picks must need an attack roll: `roll.attack`), `mediumArmor` (`maxDex`: Dexterity added to AC in medium armor, instead of 2; `stealth`: no Stealth disadvantage in medium armor), `unarmedDie` (an Unarmed strike row: that die + Strength; a Monk's Martial Arts row is kept instead), `unarmedDex` (that strike can use Dexterity, in light or no armor), `forms` (shapes to change into, see below), `powerAttack` (`weapons`: heavy (melee attacks) or ranged, `hit`, `damage`: a second attack row for those weapons the character is proficient with), `pick.weapons` (proficiency with SRD weapons, group `featWeapons`), `listPicks`, and the shared effects below |
| **Background** | `blurb`, `skills`, `tools`, `languages`, `pick` (also `pick.skills`, from `skillsFrom` or from any skill; a choice group of its own, `background-<name>-skills`), `feature`, starting gear and gold, tables for traits |
| **Item** | Based on an SRD weapon or armor (`base`), any of several (`bases`: ids, or `any`: the player picks one when adding it, and the character's copy keeps that one as its `base`) or with its own numbers (`stats`); `modifiers`, `extra` damage dice, `attunement`, `charges`, `text`, `weight` |
| **Race** | `blurb`, `size` (Small or Medium), `speed`, `bonuses` (ability score increases), `abilityPicks` (scores the player chooses, optionally not those with an increase), `skills`, `languages`, `tools`, `armorProf`, `weaponProf` (categories or SRD weapons), `pick` (skills, languages, tools, cantrips from one class's list or any), `feat` (one feat of the player's choice, picked in New character after the ability scores), `heavyArmorNoSlow`, `unarmored` (natural armor), `features` (traits), `cantrips`, `spellsAt` (by character level, once per long rest), `spellAbility`, `listPicks` by character level, and the shared effects below |
| **Subrace** | `race` (an SRD race or a pack race) and the same as a race, without `size`, `abilityPicks` or skill picks. Its `speed`, if given, replaces the race's |
| **Condition** (`conditions`, the user's decision 2026-12-11: in packs) | `name` (not a free-rules condition's), `summary`, `attack` / `check` (`adv` or `dis`), `saveAdv` / `saveDis` / `saveFail` (abilities), `speed` (`zero`, `half` or feet less), `modifiers` (not ability scores), `levels` (level 2, 3…: each adds its own effects to the ones before, like exhaustion), `duration` (`amount`, `unit`: rounds, minutes or hours: a countdown on the Combat card, ending at 0), `ends` (`short`: either rest; `long`). A character has them in `combat.customConditions` (`{ name, level, left }`); `js/core/rules.js` adds their bonuses with the feats', their rolls to the roll sources and their speed after the free rules' conditions. One whose pack is off is kept and does nothing. Form in `js/packs/forms/conditions.js` |
| **Option list** | `name`, `blurb`, `options` (`name`, optional `summary`, optional `level`: the level in the class that chooses it, or character level for a race or feat; earlier it is shown but can't be chosen; optional `uses` and `recharge`: a counter). `listPicks` can also name the SRD's Metamagic and Fighting Style. With `addsTo` the options join another list instead: the free rules' `Eldritch Invocations`, `Metamagic`, `Pact Boon` or `Fighting Style`, or another pack's list by its name (Maneuvers). An option can also have `pact` (chain, blade, tome or a pack Pact Boon's name), `needsSpell`, `needsAny` (up to 5 names: a spell you know, a feature you have or an option you chose) and `spell` with `cast` (`atWill`, `once` with a slot, `free` once per long rest without one); a fighting style can have `classes` (none: every class with a Fighting Style). An option added to one of the free rules' lists can also have `cantrips` (`{ count, from: class }`: picked from that class's list, as spells of the class that chose it, in a group of its own) and `listPicks` (`[{ list, count }]`); a class's own Fighting Style gives these too. Any option's counter can be `prof` (`true` or `2`) instead of `uses`, and `joins` adds it to a counter of that name when the character has one |

Shared effects, applied in `js/core/rules.js`: `modifiers` (AC, saves, checks, initiative, passive Perception, speed, hit points,
weapon and spell attacks, spell save DC, ability scores), proficiencies, `pick` (how many skills, tools, languages or spells the
player chooses; a feat can also offer skills or tools in any mix), `resources` (limited uses: a number, an ability modifier, the proficiency bonus or twice it (`prof: 2`); a feat's can join a counter of
another name with `addsTo`, such as a subclass's Superiority Dice; `again` lets a spent counter be used again by spending a spell slot of
a level or higher (`{ slot: 2 }`, 1 for any) or a use of another counter (`{ counter: 'Name' }`), with a Use again button on the Combat card;
with an ability modifier, `times: 2` makes it twice that, at least 2). A class or subclass can also have magic item rules: `attunement` (how
many magic items, 4 to 10, by class level; 3 otherwise), `attunedSaves` (from that level, +1 to saving throws for each attuned magic item) and
`magicWeapons` (`ability`, `level`: that ability for attack and damage rolls with magic weapons when it is higher; a weapon item is magic when it
has bonuses, extra damage, attunement, charges or a description) and `spells`. The tool lists include vehicles (land, water). The full file format: `content-pack-format.md`.

**Campaign setting** (`setting`, the user's decision 2026-12-11, for a One Piece campaign; only the first pack that is on with one counts, and the page says so): `classes` and `races` (the free rules' ones New character and Level Up offer; a pack's own always; characters keep theirs), `spellLists` (by class name, the free rules' or a pack's: that class's spell picker offers only these, cantrips too), `weaponProfs` (by class: more weapons by name, a free-rules weapon or a pack weapon item matched by its name, `name:<slug>` in `weaponProfs`), `words` (`js/packs/setting-words.js`: Creations, Tricks, Creativity in text, `aria-label`, `title` and announcements, after each render through a MutationObserver; the free rules' spell descriptions are kept, in `.spell-details > p` and `[data-keep-words]`). Edited in a dialog from each pack's section (Add a setting / Change setting). The user chose to keep the app's own Barbarian, Bard, Fighter and Rogue (their automation) and layer the setting's changes, instead of replacing them.

**Pack rules** (`rules`): optional rules for every character while the pack is on, turned on per pack on the Content packs page. `moveRaceIncreases`: in New character, each ability score increase of the race or subrace can go to another ability score; two increases (moved or picked) never go to the same one, and no score goes above 20 that way. Only the ability scores: languages and proficiencies stay as the race has them.

### How it works

- **Library** (`#/library`, `js/pages/library.js`): everything in use to look up and read, the free rules and the packs that are
  on, from the same data and describers as the rest of the app (nothing is copied). Entries the app doesn't use (a name
  already taken, a missing class or race) are left out. Items, feats and conditions can be added to the character there,
  through the cards' own dialogs.
- **Importing several files** (`importMany` in `js/pages/pack-page.js`): each file is checked by itself, all good ones are saved
  in one step, one question covers every pack that is already there (Cancel keeps those and adds the new ones), and the
  page lists what happened to each file.
- **Content packs page** (`#/content`, `js/pages/pack-page.js`): add, edit, turn on or off, rename, export, import, delete.
  Saved as `wasd.packs.v1`, apart from characters.
- **Choosing a subclass:** Level Up has a Subclass step (New character: the Class step) only when a pack gives a choice.
  Without packs nothing changed. **Change subclass** on the Identity card is for characters that already took the SRD's one.
- **Characters save names, not pack ids.** `identity.subclass` is the subclass's name, as before. Renaming an entry in the
  form renames it in every saved character and earlier level.
- **Features are read from the pack**, so a correction shows up at once. A copy is also saved with the character, and that
  copy is shown when the pack is off or missing. The sheet then says what is missing, and nothing is deleted.
- **The same name twice:** the SRD wins, then the first pack that is on. The page marks the entry that isn't used.
- **Feats and backgrounds** are read from the pack by name, like subclasses. Without the pack, a feat's text stays and its
  effects stop.
- **A feat's cantrip and spell picks** are a choice group of its own (`feat-<name>-cantrips`, `feat-<name>-spells`), with
  its class list and its ability. Picks saved before in the shared groups (`featCantrips`, `featSpells`) are read until the
  player picks again. Renaming the feat moves its picks.
- **A feat taken twice** (`repeatable`) is saved twice. Its bonuses and picks count twice (an option list gives a pick for
  each, such as a damage type), but it has one counter for its uses and one copy of its spells.
- **A feat's forms** (`forms`, `js/play/transform.js`) are shapes the character changes into with a button on the Combat card:
  ability scores and bonuses, an Armor Class it can't be lower than, speeds, natural weapons (proficient), no spells, hit
  points back at the start of a turn, levels of exhaustion when it ends, and `beast`: an SRD beast whose body replaces the
  character's, with the same rules as Wild Shape except that the hit points stay the character's own. Saved as
  `raw.combat.form = { feat, name, gear }`; a form whose feat or pack is gone does nothing. Anything else a form does
  (size, senses, resistances, how long it lasts) is its text.
- **Wild Shape in a druid subclass** (`wildShape`, `js/play/wild-shape.js`): `cr` (the highest challenge by druid level; the
  limits on flying and swimming stay), `bonusAction`, `heal` (dice for each level of a spell slot spent in a form) and
  `elementals` (the four SRD elementals in `js/data/elementals.js`, from that level, for two uses).
- **A feat's powers** (`powers` on a feat) work like a subclass's, without a level; "for each level" is the character's.
  Any power can also give `advantage` (attack rolls, ability checks, saving throws) and a `weapon` bonus (half the
  proficiency bonus, or a number) to hit and damage with weapon items, unarmed strikes (also a pack's attack row that
  says it is one), a form's natural weapons and a beast's attacks. It doesn't add to a magic weapon's own bonus: the higher one counts.
  `stays`: rests don't end it.
- **Powers that share a counter** (`spends`) each have their own button, also when the counter has one already (Wild Shape).
  `group`: only one of a group is on; `freeSwitch`: from that level changing within the group is free; `tempPerLevel`:
  temporary hit points when it starts. An attack or extra damage with `power` shows only while that power is on.
- **Items are copied** to the character, so they keep working without the pack. Editing the pack's item doesn't change them.
- **Item bonuses** count while the item is equipped and, if it needs it, attuned (three at most). A weapon's bonus to hit and
  damage is for that weapon only. Items saved before attunement was tracked count as attuned.
- **Hit points:** the saved maximum is what the levels gave. What feats and items add is worked out each time, so removing one
  takes its hit points away again.
- **A feat's spells:** cantrips at will, others once per long rest without a slot, and with slots too if the feat says so.
- **Races and subraces** are chosen in New character, like the SRD's. A pack subrace can join an SRD race (a new Elf
  subrace). What a race gives at creation is saved with the character: ability score increases, speed, skills and traits
  (`identity.racePack` / `subracePack` remember where they came from). The rest is read from the pack each time:
  proficiencies, languages, natural armor, bonuses, limited uses, spells and choices. Traits are read from the pack too, like a
  subclass's features, with the saved copy shown when the pack is off. An SRD subrace's name can't be a race's (old saves
  stored "High Elf" as the race).
- **Classes** are added to `WASD.classData` (and their multiclassing rules to `WASD.MULTICLASS`) while their pack is on, in
  the shape of the SRD's, so New character, Level Up, the rules and the cards use them like the SRD's. A class without a
  subclass in any pack has a stand-in subclass (`none`) so its subclass level is known; `WASD.subclassesFor` leaves it out.
  A character saves the class's name, its hit die (`combat.hitDie`, or `hitDie` on a later class in `identity.classes`),
  saving throws, skills, starting gear and level 1 features. The rest is read from the pack each time: proficiencies,
  features (the saved copy is shown when the pack is off), the class table, limited uses, fighting style and choices.
  Without the pack, the character still opens; Level Up says the class needs its pack. A character file with a class the app
  doesn't know is accepted, since it can come from a pack that isn't on this device.
- **Subclasses for a pack class** are checked when packs are read: one whose class isn't on (or has no subclass level) isn't
  used, and the page says why. A character that passed the subclass level before the pack had a subclass gets **Choose
  subclass** on the Identity card.
- **Spellcasting** is read with `WASD.castingOf(class, subclass)`: the class's own, or else its subclass's (a Fighter subclass
  that learns spells). Slots come from `WASD.slotsAt` (`js/data/classes.js`): `full` and `half` read the SRD tables;
  `halfUp` reads the full table at half the class level rounded up (slots from 1st level); `third` at a third rounded up;
  `pact` from the pack's own two columns (how many, which level), back on a short rest and apart from the shared slots.
  With other classes they count all their levels, half (rounded down, or up for `halfUp`) or a third (rounded down).
  A `pact` caster with `pactShare` joins another pact class (a Warlock): that share of its levels (rounded down) is added
  to the other class's level, and the other class's table gives one pool of pact slots (`WASD.PACT_SHARE`, `WASD.slotsFor`).
  Cantrips and spells known stay per class.
  The form shows the slots by level so the player can check them against their book. Spells are chosen like the SRD's:
  known from a table, or prepared (ability modifier + level or half level), from the class's own pack spells, other
  classes' lists and spells ticked one by one. A subclass's spellcasting starts at the subclass level or later; Level Up
  offers its cantrips and spells in the same dialog where the subclass is chosen.
- **Option lists** become choice groups (`list-<name>` in `WASD.CHOICE_GROUPS`), so they are chosen like invocations: in Level
  Up, New character, or with Choose on the Features card. Picks are saved by the option's name, so renaming an option drops
  it. Renaming a list moves the picks. Metamagic from a feat adds to the Sorcerer's own choices. A fighting style from a feat
  or race works like a class's, and one the class already has can't be picked twice.
  A list that adds to another is not a group of its own: its options are added to a copy of the SRD group (`invocations`,
  `metamagic`, `pactBoon`, `extraFightingStyle`) or to the other pack's `list-<name>` group (the first name wins; a
  duplicate is skipped), keep that group's place in `CHOICE_ORDER`, and can't be named by `listPicks`. Lists that add are
  read after every list of its own, so the order of packs doesn't matter; one whose list isn't on isn't used, and the page
  says so. Fighting styles also join `WASD.FIGHTING_STYLES` and the `fightingStyle.options` of the classes they name (on
  copies), so a class's own Fighting Style can be one. Renaming a list follows in the lists that add to it. Turning the
  pack off leaves the picks saved but unused.
- **Optional class features** (`js/packs/forms/class-options.js`, `WASD.packs.classOptionsFor`) are turned on per character, as the
  book has it ("consulting with your DM"): each class that has some gets a choice group `optional-<class>` with one more
  pick for each feature from its level, so Level Up shows a new one when it opens. It is a checkbox list that is never
  counted as open (`optional`), first in `CHOICE_ORDER`. `js/core/rules.js` reads which are on from the save, before anything
  else (`c.opts`). A feature it `replaces` (`WASD.isReplaced`: by name; "X improvement" goes with X, and a row naming
  several, "Favored Enemy and Natural Explorer improvements", only when all are replaced) is hidden on the Features card
  with its choice groups (`WASD.FEATURE_GROUPS`: Favored Enemy, Natural Explorer), its counters and its extra damage row
  (Divine Strike). Its own features are listed as "<class> <level>" from the pack. Its picks are choice groups
  `opt-<class>--<feature>-<kind>` (expertise after Expertise, the rest before it). Renaming the feature or its class moves
  what was turned on and picked. One with a `subclass` counts only for that subclass (renaming the subclass follows).
- **Companions** are worked out in `js/core/rules.js` each time (`ch.companions`): their numbers follow the character's level in
  that class, proficiency bonus and abilities. Only the damage each has taken is saved (`combat.companions[id].lost`), so a
  new level raises the maximum without healing it. A long rest brings them to full. Their attacks use the Roll to hit and
  Roll damage buttons, with the roll mode but not the character's conditions, Halfling Lucky or improved critical range.
- **Safety:** a file or saved pack is copied field by field (`clean...` in `js/packs/check-*.js`): known fields only, limits on
  length, no `<`, `>` or backticks. Every text is escaped when shown. Saved packs that can't be read are kept, not deleted.

### Limits

- Spellcasting from a pack: no spellbook (Wizard-style) option; prepared spells are the ability modifier plus the level or
  half of it. Rules about which schools a subclass's spells come from are text. If two classes have Pact Magic and neither
  joins the other (`pactShare`), only the first class's pact slots count. Joined, cantrips known still add up per class. A subclass's spellcasting is ignored when its class casts already (the page says so).
  The Features card doesn't show cantrips or spells known; add a column to the class table for that.
- A pack class doesn't start as a copy of an SRD class: the form starts empty, with the usual Ability Score Improvement
  levels checked.
- What a class feature does beyond the building blocks (spending hit points, adding a die to weapon damage, extra attacks) is
  text. The die is shown with the class table on the Features card and in Level Up.
- The class form shows two multiclassing prerequisites. An imported class can need more; those are kept unless the two
  fields are changed.
- An optional class feature can't change a number of the class's own (more uses of Channel Divinity, a bigger die): that is
  text, or a counter of its own. Spells it gives are once per long rest without a slot (not at will).
- A subclass's picks all come at its first level (no later levels). Extra damage is a row to roll, not added to a weapon's own damage; when it applies (once per turn, while raging) is a note. A bonus can depend on the armor worn, not on other conditions (while raging is a power).
- A companion has no temporary hit points, death saves, conditions or rests of its own; its saves and skills aren't rolled (shown as numbers). Its traits are text. A feature that brings a dead companion back is text.
- A character's race can't be changed after New character. Skill picks of a race are made there only.
- Racial luck, extra critical dice, breath weapon damage and other speeds (flying, swimming) are text for pack races.
- Eldritch Invocations can't be chosen from a list outside the Warlock (their prerequisites need warlock levels).
- A spell cast from an item is text plus a charge counter. A feat's `prerequisiteText` is shown but not checked, and a feat
  whose prerequisite is lost later keeps working.
- The feat form asks for one score or one of two with the same score. An imported feat that needs more is kept as it is
  unless those fields are changed.
- Spells a feat gives by name (`spells`) all use its one `spellAbility`.
- A feat's spells can spend one of its own counters instead of one cast per long rest (`spellCosts`, built 2026-12-11): a
  cost at the spell's level, optionally more for each higher level up to a limit, or 0 for at will. It is set in the pack's
  file only. The feat form says the costs and keeps them, but has no fields for them. Subclasses, races and options don't have it.
- A character file doesn't include its packs.

### Packs inside character files (built 2026-12-11)

The user decided: a file carries only what the character uses, the player is asked at each export, and an import adds
only what is missing.

- **What goes in** (`WASD.packs.packsFor(raws)`): the class, subclass, optional class features turned on, race, subrace,
  feats and background that come from packs; then, in a few rounds, the option lists named by those entries, added to by
  them or picked from in the character's choices, and the spells named anywhere in them or in the character's
  spellcasting, plus the spells on a pack class's own list. Items are left out (a character has its own copy). Pack-level
  `rules` are left out. Each entry comes from the first pack that is on and has it, or any pack. The result is small packs
  in the pack format (`packs` in the file, next to `character` or `characters`).
- **Export** (`js/pages/characters.js`): when there is pack content, a dialog lists it in words (`packsText`) and asks Include
  (checked) or Leave out, with a note about book text; Cancel exports nothing. Export all asks once for all characters.
- **Import** (`WASD.checkImport`, then `WASD.packs.mergeIn` before the characters are added): the packs are checked like a
  pack file (`checkPacks`); a damaged one refuses the whole file. A pack this browser has (same id) keeps what it has and
  gets only the entries it lacks (same name, and class or race); one it doesn't have is added, turned on. The message says
  what was added. The file can be up to 5 MB.
