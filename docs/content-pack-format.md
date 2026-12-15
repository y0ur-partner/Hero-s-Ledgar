# What a content pack file looks like

A pack is one JSON file: data only, never code. Every list is optional. The app checks each field when it reads the file
(`js/packs/check-*.js`): it copies only the fields below and refuses anything that is wrong. The names in capitals are shapes
that several kinds share. How packs work, and why: `design-multiclass-and-content-packs.md`.

```
  { format: 'heros-ledger-pack', version: 1, id, name,
    classes: [{ name, blurb, hitDie: 10, saves: ['dex', 'int'], primary: ['dex', 'con'],   best scores first
      armorProf, weaponProf: ['simple', 'longsword'], tools, skills: { count: 3, from: [...] (none: any skill) },
      start: { armor: 'leather', weapon: 'longsword' },             ids in js/data/equipment.js
      asi: [4, 8, 12, 16, 19], subclass: { level: 3, title: 'Order' },
      fightingStyle: { from: 2, options: ['Archery', 'Dueling'] },
      features: { 1: [{ name, summary }] },                          by class level
      columns: [{ label: 'Lantern die', values: { 1: 'd4', 5: 'd6' } }],   the class table: a value lasts until the next
      resources: [{ name, from, uses | ability | prof | column: 'Flares', die: 'Lantern die', recharge }],   die: a column to show;
                    with ability, times: 2 makes it twice the modifier (at least 2)
                    A column value "Unlimited" makes uses counted from it unlimited from that level.
      listPicks: [{ list, count, level }],
      casting: CASTING,
      ARTIFICE (optional, for a class or subclass):
        attunement: { 10: 4, 14: 5 },                               magic items you can attune to, by class level (3 before)
        attunedSaves: 20,                                            from this level, +1 to saving throws per attuned magic item
        magicWeapons: { ability: 'int', level: 3 },                  that ability for attacks and damage with magic weapons, if better
      multiclass: { needs: [['str', 'dex'], ['wis']], armorProf, weaponProf, tools, skills: 1 } }],
                    needs: every group, by any one score in it, at 13
    CLASS RULES (a class's): unarmored: { base: 10, add: ['dex', 'wis'], noShield: true } (AC without armor),
      speedBonus: { column: 'Unarmored Movement', needs: 'noArmor' | 'noHeavyArmor', name } (feet by level, from a column),
      saveAura: { level: 6, ability: 'cha', min: 1 } (that modifier on the character's saves), attacks: [ATTACK]
    CASTING, the spellcasting of a class (or of a subclass, for a class that doesn't cast):
      { ability: 'int', type: 'full' | 'half' | 'halfUp' | 'third' | 'pact', from: 1,     the class level it starts at
        prepare: 'known' | 'level' | 'halfLevel',     a table of spells known, or prepare the ability modifier + level (or half)
        cantrips: { 1: 2, 10: 3 }, known: { 1: 2, 2: 3 },               by class level, each lasting until the next
        pactSlots: { 1: 1, 2: 2 }, pactLevel: { 1: 1, 3: 2 },          for 'pact': how many slots, and their level
        pactShare: 'third' | 'half' | 'all',                         for 'pact', optional: with another Pact Magic class
                                                                       (a Warlock), add this share of its levels to that
                                                                       class's level and use that class's slots instead
        lists: ['Wizard'], spells: ['Cure Wounds'], ritual: true }     its spell list: other classes' lists, and more spells
      Slots (WASD.slotsAt in js/data/classes.js): full, the full casters' table; half, the Paladin's; halfUp, the full table at
      half the class level rounded up; third, at a third rounded up. With other classes it counts its level, half (rounded
      down, or up for halfUp) or a third (rounded down). Pact slots are its own and come back on a short rest.
    subclasses: [{ class: 'Bard', name, blurb,                       the class can be a pack class
      features: { 3: [{ name, summary }] },                          by class level
      armorProf: ['medium'], weaponProf: ['martial', 'scimitar'],   categories or weapon ids
      save: { ability: 'wis', level: 3, instead: ['int', 'cha'] },  a saving throw; one of instead (the player chooses) if they have it
      critOn: { level: 3, roll: 19 },
      columns: [{ label: 'Superiority dice', values: { 3: 4, 7: 5 } }],   its own table, by class level, like a class's
      resources: [{ name, from: 3, uses: 2 | ability: 'cha' | prof: true | prof: 2 (twice it) | column, die, recharge: 'short' | 'long',
                    again: { slot: 2 } | { counter: 'Psionic Energy' }, shortRegain: 1, shortIfEmpty: true, longRestTo: 1 }],  again: once spent, used again by spending
                    a spell slot of that level or higher (1: any) or one use of another counter. die: a column, or a fixed 'd6'.
                    shortRegain: with recharge 'long', a short rest gives back this many (shortIfEmpty: only when none are left);
                    longRestTo: a long rest sets it to this many instead of full (Regain adds one, like gaining a power surge)
      attacks: [ATTACK], powers: [POWER], companions: [COMPANION], extraDamage: [EXTRA], modifiers: [BONUS],
      alwaysPrepared: { 3: ['Bless'] },                              don't count against the limit
      spellList: ['Fireball'],                                       more spells to choose from
      spellLists: ['Cleric'],                                        whole class lists to choose from too (a class that casts)
      listPicks: [{ list: 'Maneuvers', count: 3, level: 3 }],        choices from an option list, by class level
      skills: ['Arcana'], tools: ['Disguise kit'], languages: ['Draconic'],   given at the level the subclass comes
      pick: { skills: 2, languages: 2, tools: 1, cantrips: 1,       chosen at that level, each in a choice group of its own
        weapons: 2, skillOrLanguage: 1 },                            weapons (one already known can be chosen); a skill or a language
      pickLater: { weapons: { 6: 1, 11: 1 } },                       more of a pick at later class levels
      weaponFilter: { without: ['heavy', 'special'], also: ['longbow'] },   the weapons to pick from
      speeds: [SPEEDS],
      skillsFrom: ['Arcana', 'History'], skillExpertise: true,       only these skills (none: any); they get expertise too
      toolKind: 'artisan',                                           a key of WASD.TOOLS (none: any tool)
      cantripClass: 'Druid',                                         the list the cantrips come from (none: the class's own)
      cantripsFrom: ['Light', 'Sacred Flame'],                       or only these cantrips
      cantripAbility: 'int',                                         their spellcasting ability (needed for a class that doesn't cast)
      kinds: { title: 'Patron’s element', level: 1, options: [        a kind the player picks (2 to 8), each adding its own
        { name, summary, features: { 1: [...] }, alwaysPrepared: { 1: [...] }, spellList: [...] }] },   features and spells
      casting: CASTING,                                              only for a class that doesn't cast (a Fighter who learns spells)
      ARTIFICE (as a class's, from the subclass's level) }],
    ATTACK, a row on the Combat card: { name, level, ability: 'dex' | ['str', 'dex'] (the better), spell: true (a spell attack),
      dice: '1d6' | die: 'Martial Arts' or a column of its table, count: 1, type: 'fire', range, noMod: true (no ability
      modifier on the damage), extra: { dice: '1d4', type: 'cold' }, note }
    POWER, switched on and off on the Combat card: { name, level, text, spends: 'a counter's name', armor: 'none' | 'light',
      noShield: true, modifiers: [{ stat: 'ac', ability: 'int' } | { stat: 'speed', value: 10 }],   counted while it is on
      tempPerLevel: 4,                                               starting it gives 4 temporary hit points for each class level
      advantage: ['attack', 'check', 'save'],                        advantage on these d20 rolls
      weapon: 'halfProf' | 1 to 5,                                   this much to hit and damage with weapons, natural weapons and unarmed strikes, when it is more than the weapon's own bonus
      stays: true,                                                   rests don't end it
      group: 'Moon Shapes', freeSwitch: 10 }                         one of a group is on at a time; from that level changing to another is free
      An ATTACK or EXTRA with power: 'Its name' shows only while that power is on.
    WILD SHAPE, a Druid subclass's: wildShape: { cr: { 2: 1, 6: 2 } (the highest challenge by level, instead of the class's),
      bonusAction: true, heal: '1d8' (for each level of a spell slot spent in a beast's form), elementals: 10 (from this level, for 2 uses) }
    EXTRA, damage added to a hit, a row on the Combat card: { name, level, dice: '1d6' | die: a column of its table, count,
      bonus: 2 | 'prof' | 'level' | 'halfLevel' | 'cha' (an ability modifier), type: 'fire' | 'weapon' (the weapon's)
      | types: ['necrotic', 'radiant'] (the player chooses one, choice group <subclass or option key>-type-<name>), note }
    SPEEDS: { kind: 'climb' | 'swim' | 'fly', feet: 30 | 'walk' (equal to the walking speed), level, note }; also for races,
      subraces (by character level), feats (no level), optional class features and kinds
    BONUS, a subclass's: { stat (not an ability score), value: 10 | ability: 'cha' (the modifier), level: 9,
      armor: 'none' | 'light' (light or none) | 'heavy' }       counted from that class level, only in that armor
    COMPANION, a creature beside you with its own hit points on the Combat card (two or more: the player picks one):
      { name, level, kind: 'Medium beast', feature: 'the feature that gives it' (replaced with it), ac: 13, acProf: true (+ your
        proficiency bonus), acAt: { 15: 2 } (more AC from a class level), hp: { base: 5, perLevel: 5 (x your level in the class), ability: 'wis' (+ your modifier),
        higher: true (the higher of base and the rest, not both) }, speed: '40 ft.', scores: { str: 14, ... },
        saves: ['dex'], skills: ['Perception'] (+ your proficiency bonus), expertSkills: ['Perception'] (+ twice it), traits: [{ name, text }] (4 at most),
        attacks: [{ name, hit: 'spell' (your spell attack) | 'str' (its modifier + your proficiency bonus) | 3, hitProf: true
          (a number + your proficiency bonus), dice: '1d8', bonus: 2, damageProf: true, type, range, note }] (2 at most) }
    classOptions: [{ class: 'Ranger', name, level: 1, summary,        OPTION: an optional class feature, which a player turns on
      replaces: ['Favored Enemy'],                                   features it replaces: hidden, with their picks (WASD.FEATURE_GROUPS),
                                                                       counters, extra damage and companions (isReplaced in js/core/rules/shared.js)
      subclass: 'Hunter',                                            only for characters with that subclass
      attacks: [ATTACK], powers: [POWER], companions: [COMPANION], extraDamage: [EXTRA],
      features: { 6: [{ name, summary }] },                          later parts, by class level
      columns: [{ label: 'Uses', values: { 2: 1, 6: 2 } }],          its own table, by class level, like a subclass's
      resources: [{ name, from, uses | ability | prof | column, recharge, again }],
      modifiers: [{ stat: 'speed', value: 5, level: 6 }],            bonuses from a class level
      pick: { skills: { 3: 1, 10: 1 }, expertise, languages, tools },   how many at which class level (a number: at its level)
      classSkills: true | skillsFrom: ['Arcana'],                    the skills to pick from: the class's list, or these
      spellList: ['Aid'],                                            more spells for the class's list
      spellsAt: { 3: ['Speak with Animals'] } }],                    always known; once per long rest without a slot, and with slots
    spells: [{ name, level, school, classes, castingTime, range, components, duration, ritual,
      concentration, text: [paragraphs], higher, roll }],            the shape of js/data/spells.js
    feats: [{ name, summary, prerequisite: { str: 13 }, prerequisiteText,
      prerequisiteRace: ['Elf', 'Half-Elf'],                         one of these races or subraces
      prerequisiteSize: 'small',                                     or any Small race
      prerequisiteAny: true,                                         one of the scores is enough (Int or Wis 13), not all
      prerequisiteCasts: true, prerequisiteArmor: 'medium',          can cast a spell; is proficient with that armor
      prerequisiteClassCasting: true,                                has the Spellcasting or Pact Magic feature (from a class)
      prerequisiteLevel: 8, prerequisiteFeats: ['Moon Sense'],       this character level; all of these feats
      pair: 'Moon',                                                  two of this group, or one and +1 to a score, for one Ability Score Improvement
      repeatable: true,                                              can be taken more than once
      raise: { from: ['str', 'dex'], by: 1, save: true },            one of these scores, to 20 at most
      modifiers: [{ stat: 'initiative', value: 5 }],
      armorProf, weaponProf, skills, saves, tools, languages,
      pick: { skills: 3, skillsOrTools: 3, expertise: 1, tools: 1, languages: 1, weapons: 4, cantrips: 2, spells: 1, invocations: 1 },
                                                                       skillsOrTools: any mix; invocations: Eldritch Invocations, one with a
                                                                       prerequisite only for a warlock who meets it
      unarmedDie: 'd4', unarmedDex: true,                            unarmed strikes deal this die + Strength (a row on the Combat card); or Dexterity, in light or no armor
      forms: [{ name, text, modifiers: [{ stat: 'str', set: 17 }], ac: 16, speeds,      FORM to change into on the Combat card (js/play/transform.js); ac: at least this
        beast: 'Tiger',                                              a beast of the free rules whose statistics replace yours (not the hit points)
        attacks: [{ name, ability: ['str', 'dex'], dice: '1d8', type: 'slashing', ranged, range, note }],   natural weapons, proficient
        noSpells: true, regain: 5, exhaustion: 1 }],                 no casting; regain + Con at half HP or less, each turn; levels when it ends
      powerAttack: { weapons: 'heavy' | 'ranged', hit: -5, damage: 10 },   a second row for those weapons (heavy: melee only)
      resources: [{ name, uses | ability | prof, recharge, addsTo: 'Superiority Dice' }],   addsTo: joins that counter if there is one
      powers: [POWER],                                               no level: on from the moment the feat is taken
      spells: ['Bless'], spellAbility: 'wis', spellSlots: true,
      spellCosts: [{ spell: 'Bless', counter: 'Charges', cost: 1, perLevel: 1, to: 3 }],
                                                                       spends one of this feat's counters instead of once per long rest: cost at the
                                                                       spell's own level, perLevel more for each higher level up to `to`; cost 0: at will
      spellClass: 'Wizard',                                          the class list the picked cantrips and spells come from (any class name)
      cantripsAttack: true,                                          the picked cantrips must need an attack roll (roll.attack)
      mediumArmor: { maxDex: 3, stealth: true },                     in medium armor: Dexterity added to AC up to 3, no Stealth disadvantage
      listPicks: [{ list: 'Metamagic', count: 2 }] }],
    backgrounds: [{ name, blurb, skills, tools, languages, feature: { name, summary },
      pick: { skills: 2, languages: 2, artisan: 1, instruments: 1, gaming: 1 },
      skillsFrom: ['Athletics', 'History'],                          the skills to pick from (none: any skill)
      equipment: ['Rope'], consumables: [{ name, qty }], gold: 10,
      characteristics: { personality: [], ideal: [], bond: [], flaw: [] } }],
    items: [{ name, kind: 'weapon' | 'armor' | 'shield' | 'accessory' | 'gear', text, weight,
      base: 'longsword' (an id in js/data/equipment.js), or bases: ['longsword', 'scimitar'] | 'any' (the player picks one
      when adding it to a character), or stats: { ... } with its own numbers,
      modifiers: [{ stat: 'ac', value: 1 }, { stat: 'str', set: 19 }], extra: [{ dice: '2d6', type: 'fire' }],
      attunement: true, charges: { max: 7, recharge: 'long' | 'short' | 'none' }, consumable }],
    races: [{ name, blurb, size: 'small' (or left out: medium), speed: 30,
      bonuses: { dex: 2 }, abilityPicks: { count: 2, by: 1, others: true },    others: not those in bonuses
      | abilityPicks: { spread: true },          +2 to one score and +1 to another, or +1 to three (the player chooses)
      skills, languages, tools, armorProf, weaponProf: ['martial', 'longsword'] (categories or weapon ids),
      pick: { skills: 2, languages: 1, tools: 1, cantrips: 1 }, cantripClass: 'Wizard' (or any class),
      heavyArmorNoSlow: true, unarmored: { base: 13, dex: true },             natural armor
      feat: true,                                                             one feat of the player's choice at 1st level (New character)
      modifiers, features: [{ name, summary }], resources: [{ name, from: 3, uses | ability | prof, recharge }],
      cantrips: ['Light'], spellsAt: { 3: ['Bless'] }, spellAbility: 'wis',  by character level, once per long rest
      (spellAbility: ['int', 'wis', 'cha']: the player chooses one, in the choice group raceAbility-<race>)
      listPicks: [{ list: 'Maneuvers', count: 1, level: 1 }] }],               by character level
      pick.skills with skillsFrom: ['Athletics', 'History'] (none: any skill), for a race or a subrace
    subraces: [{ race: 'Elf', name, ...the same as a race but no size or abilityPicks;
      speed, when given, replaces the race's }],
    conditions: [{ name, summary, attack: 'adv' | 'dis', check: 'adv' | 'dis', saveAdv / saveDis / saveFail: ['str'],   CONDITION
      speed: 'zero' | 'half' | 10 (feet less), modifiers: [{ stat: 'ac', value: -2 }] (not ability scores),
      levels: [{ summary, ...the same effects }] (level 2, 3...: each adds to the ones before, like exhaustion),
      duration: { amount: 3, unit: 'rounds' | 'minutes' | 'hours' } (counted down on the Combat card),
      ends: 'short' | 'long' }],                 the rest that ends it (short: either rest)
    setting: { classes: ['Fighter'], races: ['Human'],    SETTING: the free rules' classes and races offered (none given: all),
      spellLists: { Bard: ['Vicious Mockery'] },        a class (the free rules' or a pack's) chooses only from these spells,
      weaponProfs: { Rogue: ['Pistol', 'Rapier'] },     more weapon proficiencies (the free rules' names or a pack item's),
      words: true },                                    say Creations, Tricks and Creativity instead of Spells, Cantrips, Spellcasting
    rules: { moveRaceIncreases: true },        optional rules for every character while the pack is on (PACK_RULES)
    lists: [{ name: 'Maneuvers', blurb, options: [{ name, summary, level }] }] }      option lists; level: the level in the
                                                                                     class (character level for a race or feat) it needs
      addsTo: 'Eldritch Invocations',          its options join a class's own picks instead (ADDABLE_LISTS); then an option can have
        pact: 'blade', needsSpell: 'Eldritch Blast',   a Pact Boon, a spell you know,
        needsAny: ['Hex', 'Sign of Ill Omen'],          one of: a spell you know, a feature you have or an option you chose,
        spell: 'Invisibility', cast: 'atWill' | 'once' | 'free',   a spell it gives: at will, once per long rest with a slot, or without one
        cantrips: { count: 2, from: 'Cleric' },          cantrips to pick from that class's list, as spells of the class
                                                           that chose the option; with the free rules' lists only (ADDABLE_LISTS),
        listPicks: [{ list: 'Maneuvers', count: 1 }],    like this one: choices from an option list
        uses: 1 | prof: true (2: twice it), recharge: 'short' | 'long', die: 'd6',   a counter (any option), with its die
        joins: 'Superiority Dice'                        its uses join that counter when the character has it
```

The free rules' lists that listPicks can name too: Metamagic and Fighting Style (SRD_LISTS).
The stats in modifiers are STAT_LABELS in js/core/rules.js.
