/*
 * packs.js: content packs, the player's own classes, subclasses, optional class features, spells, feats, backgrounds,
 * items, races, subraces and option lists (from a book they own, or homebrew). The app itself only has SRD content. A pack is typed in on the
 * Content packs page (js/pack-page.js, with the dialogs in js/pack-forms.js, js/pack-classes.js, js/class-options.js,
 * js/feats.js, js/items.js, js/races.js and js/lists.js) or imported from a file, and is kept in this browser only.
 *
 * A pack file (JSON, data only, never code). Every list is optional:
 *   { format: 'heros-ledger-pack', version: 1, id, name,
 *     classes: [{ name, blurb, hitDie: 10, saves: ['dex', 'int'], primary: ['dex', 'con'],   best scores first
 *       armorProf, weaponProf: ['simple', 'longsword'], tools, skills: { count: 3, from: [...] (none: any skill) },
 *       start: { armor: 'leather', weapon: 'longsword' },             ids in js/data/equipment.js
 *       asi: [4, 8, 12, 16, 19], subclass: { level: 3, title: 'Order' },
 *       fightingStyle: { from: 2, options: ['Archery', 'Dueling'] },
 *       features: { 1: [{ name, summary }] },                          by class level
 *       columns: [{ label: 'Lantern die', values: { 1: 'd4', 5: 'd6' } }],   the class table: a value lasts until the next
 *       resources: [{ name, from, uses | ability | prof | column: 'Flares', die: 'Lantern die', recharge }],   die: a column to show;
 *                     with ability, times: 2 makes it twice the modifier (at least 2)
 *                     A column value "Unlimited" makes uses counted from it unlimited from that level.
 *       listPicks: [{ list, count, level }],
 *       casting: CASTING,
 *       ARTIFICE (optional, for a class or subclass):
 *         attunement: { 10: 4, 14: 5 },                               magic items you can attune to, by class level (3 before)
 *         attunedSaves: 20,                                            from this level, +1 to saving throws per attuned magic item
 *         magicWeapons: { ability: 'int', level: 3 },                  that ability for attacks and damage with magic weapons, if better
 *       multiclass: { needs: [['str', 'dex'], ['wis']], armorProf, weaponProf, tools, skills: 1 } }],
 *                     needs: every group, by any one score in it, at 13
 *     CLASS RULES (a class's): unarmored: { base: 10, add: ['dex', 'wis'], noShield: true } (AC without armor),
 *       speedBonus: { column: 'Unarmored Movement', needs: 'noArmor' | 'noHeavyArmor', name } (feet by level, from a column),
 *       saveAura: { level: 6, ability: 'cha', min: 1 } (that modifier on the character's saves), attacks: [ATTACK]
 *     CASTING, the spellcasting of a class (or of a subclass, for a class that doesn't cast):
 *       { ability: 'int', type: 'full' | 'half' | 'halfUp' | 'third' | 'pact', from: 1,     the class level it starts at
 *         prepare: 'known' | 'level' | 'halfLevel',     a table of spells known, or prepare the ability modifier + level (or half)
 *         cantrips: { 1: 2, 10: 3 }, known: { 1: 2, 2: 3 },               by class level, each lasting until the next
 *         pactSlots: { 1: 1, 2: 2 }, pactLevel: { 1: 1, 3: 2 },          for 'pact': how many slots, and their level
 *         pactShare: 'third' | 'half' | 'all',                         for 'pact', optional: with another Pact Magic class
 *                                                                        (a Warlock), add this share of its levels to that
 *                                                                        class's level and use that class's slots instead
 *         lists: ['Wizard'], spells: ['Cure Wounds'], ritual: true }     its spell list: other classes' lists, and more spells
 *       Slots (WASD.slotsAt in js/data/classes.js): full, the full casters' table; half, the Paladin's; halfUp, the full table at
 *       half the class level rounded up; third, at a third rounded up. With other classes it counts its level, half (rounded
 *       down, or up for halfUp) or a third (rounded down). Pact slots are its own and come back on a short rest.
 *     subclasses: [{ class: 'Bard', name, blurb,                       the class can be a pack class
 *       features: { 3: [{ name, summary }] },                          by class level
 *       armorProf: ['medium'], weaponProf: ['martial', 'scimitar'],   categories or weapon ids
 *       save: { ability: 'wis', level: 3, instead: ['int', 'cha'] },  a saving throw; one of instead (the player chooses) if they have it
 *       critOn: { level: 3, roll: 19 },
 *       columns: [{ label: 'Superiority dice', values: { 3: 4, 7: 5 } }],   its own table, by class level, like a class's
 *       resources: [{ name, from: 3, uses: 2 | ability: 'cha' | prof: true | prof: 2 (twice it) | column, die, recharge: 'short' | 'long',
 *                     again: { slot: 2 } | { counter: 'Psionic Energy' }, shortRegain: 1, shortIfEmpty: true, longRestTo: 1 }],  again: once spent, used again by spending
 *                     a spell slot of that level or higher (1: any) or one use of another counter. die: a column, or a fixed 'd6'.
 *                     shortRegain: with recharge 'long', a short rest gives back this many (shortIfEmpty: only when none are left);
 *                     longRestTo: a long rest sets it to this many instead of full (Regain adds one, like gaining a power surge)
 *       attacks: [ATTACK], powers: [POWER], companions: [COMPANION], extraDamage: [EXTRA], modifiers: [BONUS],
 *       alwaysPrepared: { 3: ['Bless'] },                              don't count against the limit
 *       spellList: ['Fireball'],                                       more spells to choose from
 *       spellLists: ['Cleric'],                                        whole class lists to choose from too (a class that casts)
 *       listPicks: [{ list: 'Maneuvers', count: 3, level: 3 }],        choices from an option list, by class level
 *       skills: ['Arcana'], tools: ['Disguise kit'], languages: ['Draconic'],   given at the level the subclass comes
 *       pick: { skills: 2, languages: 2, tools: 1, cantrips: 1,       chosen at that level, each in a choice group of its own
 *         weapons: 2, skillOrLanguage: 1 },                            weapons (one already known can be chosen); a skill or a language
 *       pickLater: { weapons: { 6: 1, 11: 1 } },                       more of a pick at later class levels
 *       weaponFilter: { without: ['heavy', 'special'], also: ['longbow'] },   the weapons to pick from
 *       speeds: [SPEEDS],
 *       skillsFrom: ['Arcana', 'History'], skillExpertise: true,       only these skills (none: any); they get expertise too
 *       toolKind: 'artisan',                                           a key of WASD.TOOLS (none: any tool)
 *       cantripClass: 'Druid',                                         the list the cantrips come from (none: the class's own)
 *       cantripsFrom: ['Light', 'Sacred Flame'],                       or only these cantrips
 *       cantripAbility: 'int',                                         their spellcasting ability (needed for a class that doesn't cast)
 *       kinds: { title: 'Patron’s element', level: 1, options: [        a kind the player picks (2 to 8), each adding its own
 *         { name, summary, features: { 1: [...] }, alwaysPrepared: { 1: [...] }, spellList: [...] }] },   features and spells
 *       casting: CASTING,                                              only for a class that doesn't cast (a Fighter who learns spells)
 *       ARTIFICE (as a class's, from the subclass's level) }],
 *     ATTACK, a row on the Combat card: { name, level, ability: 'dex' | ['str', 'dex'] (the better), spell: true (a spell attack),
 *       dice: '1d6' | die: 'Martial Arts' or a column of its table, count: 1, type: 'fire', range, noMod: true (no ability
 *       modifier on the damage), extra: { dice: '1d4', type: 'cold' }, note }
 *     POWER, switched on and off on the Combat card: { name, level, text, spends: 'a counter's name', armor: 'none' | 'light',
 *       noShield: true, modifiers: [{ stat: 'ac', ability: 'int' } | { stat: 'speed', value: 10 }],   counted while it is on
 *       tempPerLevel: 4,                                               starting it gives 4 temporary hit points for each class level
 *       advantage: ['attack', 'check', 'save'],                        advantage on these d20 rolls
 *       weapon: 'halfProf' | 1 to 5,                                   this much to hit and damage with weapons, natural weapons and unarmed strikes, when it is more than the weapon's own bonus
 *       stays: true,                                                   rests don't end it
 *       group: 'Moon Shapes', freeSwitch: 10 }                         one of a group is on at a time; from that level changing to another is free
 *       An ATTACK or EXTRA with power: 'Its name' shows only while that power is on.
 *     WILD SHAPE, a Druid subclass's: wildShape: { cr: { 2: 1, 6: 2 } (the highest challenge by level, instead of the class's),
 *       bonusAction: true, heal: '1d8' (for each level of a spell slot spent in a beast's form), elementals: 10 (from this level, for 2 uses) }
 *     EXTRA, damage added to a hit, a row on the Combat card: { name, level, dice: '1d6' | die: a column of its table, count,
 *       bonus: 2 | 'prof' | 'level' | 'halfLevel' | 'cha' (an ability modifier), type: 'fire' | 'weapon' (the weapon's)
 *       | types: ['necrotic', 'radiant'] (the player chooses one, choice group <subclass or option key>-type-<name>), note }
 *     SPEEDS: { kind: 'climb' | 'swim' | 'fly', feet: 30 | 'walk' (equal to the walking speed), level, note }; also for races,
 *       subraces (by character level), feats (no level), optional class features and kinds
 *     BONUS, a subclass's: { stat (not an ability score), value: 10 | ability: 'cha' (the modifier), level: 9,
 *       armor: 'none' | 'light' (light or none) | 'heavy' }       counted from that class level, only in that armor
 *     COMPANION, a creature beside you with its own hit points on the Combat card (two or more: the player picks one):
 *       { name, level, kind: 'Medium beast', feature: 'the feature that gives it' (replaced with it), ac: 13, acProf: true (+ your
 *         proficiency bonus), acAt: { 15: 2 } (more AC from a class level), hp: { base: 5, perLevel: 5 (x your level in the class), ability: 'wis' (+ your modifier),
 *         higher: true (the higher of base and the rest, not both) }, speed: '40 ft.', scores: { str: 14, ... },
 *         saves: ['dex'], skills: ['Perception'] (+ your proficiency bonus), expertSkills: ['Perception'] (+ twice it), traits: [{ name, text }] (4 at most),
 *         attacks: [{ name, hit: 'spell' (your spell attack) | 'str' (its modifier + your proficiency bonus) | 3, hitProf: true
 *           (a number + your proficiency bonus), dice: '1d8', bonus: 2, damageProf: true, type, range, note }] (2 at most) }
 *     classOptions: [{ class: 'Ranger', name, level: 1, summary,        OPTION: an optional class feature, which a player turns on
 *       replaces: ['Favored Enemy'],                                   features it replaces: hidden, with their picks (WASD.FEATURE_GROUPS),
 *                                                                        counters, extra damage and companions (js/rules.js isReplaced)
 *       subclass: 'Hunter',                                            only for characters with that subclass
 *       attacks: [ATTACK], powers: [POWER], companions: [COMPANION], extraDamage: [EXTRA],
 *       features: { 6: [{ name, summary }] },                          later parts, by class level
 *       columns: [{ label: 'Uses', values: { 2: 1, 6: 2 } }],          its own table, by class level, like a subclass's
 *       resources: [{ name, from, uses | ability | prof | column, recharge, again }],
 *       modifiers: [{ stat: 'speed', value: 5, level: 6 }],            bonuses from a class level
 *       pick: { skills: { 3: 1, 10: 1 }, expertise, languages, tools },   how many at which class level (a number: at its level)
 *       classSkills: true | skillsFrom: ['Arcana'],                    the skills to pick from: the class's list, or these
 *       spellList: ['Aid'],                                            more spells for the class's list
 *       spellsAt: { 3: ['Speak with Animals'] } }],                    always known; once per long rest without a slot, and with slots
 *     spells: [{ name, level, school, classes, castingTime, range, components, duration, ritual,
 *       concentration, text: [paragraphs], higher, roll }],            the shape of js/data/spells.js
 *     feats: [{ name, summary, prerequisite: { str: 13 }, prerequisiteText,
 *       prerequisiteRace: ['Elf', 'Half-Elf'],                         one of these races or subraces
 *       prerequisiteSize: 'small',                                     or any Small race
 *       prerequisiteAny: true,                                         one of the scores is enough (Int or Wis 13), not all
 *       prerequisiteCasts: true, prerequisiteArmor: 'medium',          can cast a spell; is proficient with that armor
 *       prerequisiteClassCasting: true,                                has the Spellcasting or Pact Magic feature (from a class)
 *       prerequisiteLevel: 8, prerequisiteFeats: ['Moon Sense'],       this character level; all of these feats
 *       pair: 'Moon',                                                  two of this group, or one and +1 to a score, for one Ability Score Improvement
 *       repeatable: true,                                              can be taken more than once
 *       raise: { from: ['str', 'dex'], by: 1, save: true },            one of these scores, to 20 at most
 *       modifiers: [{ stat: 'initiative', value: 5 }],
 *       armorProf, weaponProf, skills, saves, tools, languages,
 *       pick: { skills: 3, skillsOrTools: 3, expertise: 1, tools: 1, languages: 1, weapons: 4, cantrips: 2, spells: 1, invocations: 1 },
 *                                                                        skillsOrTools: any mix; invocations: Eldritch Invocations, one with a
 *                                                                        prerequisite only for a warlock who meets it
 *       unarmedDie: 'd4', unarmedDex: true,                            unarmed strikes deal this die + Strength (a row on the Combat card); or Dexterity, in light or no armor
 *       forms: [{ name, text, modifiers: [{ stat: 'str', set: 17 }], ac: 16, speeds,      FORM to change into on the Combat card (js/transform.js); ac: at least this
 *         beast: 'Tiger',                                              a beast of the free rules whose statistics replace yours (not the hit points)
 *         attacks: [{ name, ability: ['str', 'dex'], dice: '1d8', type: 'slashing', ranged, range, note }],   natural weapons, proficient
 *         noSpells: true, regain: 5, exhaustion: 1 }],                 no casting; regain + Con at half HP or less, each turn; levels when it ends
 *       powerAttack: { weapons: 'heavy' | 'ranged', hit: -5, damage: 10 },   a second row for those weapons (heavy: melee only)
 *       resources: [{ name, uses | ability | prof, recharge, addsTo: 'Superiority Dice' }],   addsTo: joins that counter if there is one
 *       powers: [POWER],                                               no level: on from the moment the feat is taken
 *       spells: ['Bless'], spellAbility: 'wis', spellSlots: true,
 *       spellCosts: [{ spell: 'Bless', counter: 'Charges', cost: 1, perLevel: 1, to: 3 }],
 *                                                                        spends one of this feat's counters instead of once per long rest: cost at the
 *                                                                        spell's own level, perLevel more for each higher level up to `to`; cost 0: at will
 *       spellClass: 'Wizard',                                          the class list the picked cantrips and spells come from (any class name)
 *       cantripsAttack: true,                                          the picked cantrips must need an attack roll (roll.attack)
 *       mediumArmor: { maxDex: 3, stealth: true },                     in medium armor: Dexterity added to AC up to 3, no Stealth disadvantage
 *       listPicks: [{ list: 'Metamagic', count: 2 }] }],
 *     backgrounds: [{ name, blurb, skills, tools, languages, feature: { name, summary },
 *       pick: { skills: 2, languages: 2, artisan: 1, instruments: 1, gaming: 1 },
 *       skillsFrom: ['Athletics', 'History'],                          the skills to pick from (none: any skill)
 *       equipment: ['Rope'], consumables: [{ name, qty }], gold: 10,
 *       characteristics: { personality: [], ideal: [], bond: [], flaw: [] } }],
 *     items: [{ name, kind: 'weapon' | 'armor' | 'shield' | 'accessory' | 'gear', text, weight,
 *       base: 'longsword' (an id in js/data/equipment.js), or bases: ['longsword', 'scimitar'] | 'any' (the player picks one
 *       when adding it to a character), or stats: { ... } with its own numbers,
 *       modifiers: [{ stat: 'ac', value: 1 }, { stat: 'str', set: 19 }], extra: [{ dice: '2d6', type: 'fire' }],
 *       attunement: true, charges: { max: 7, recharge: 'long' | 'short' | 'none' }, consumable }],
 *     races: [{ name, blurb, size: 'small' (or left out: medium), speed: 30,
 *       bonuses: { dex: 2 }, abilityPicks: { count: 2, by: 1, others: true },    others: not those in bonuses
 *       | abilityPicks: { spread: true },          +2 to one score and +1 to another, or +1 to three (the player chooses)
 *       skills, languages, tools, armorProf, weaponProf: ['martial', 'longsword'] (categories or weapon ids),
 *       pick: { skills: 2, languages: 1, tools: 1, cantrips: 1 }, cantripClass: 'Wizard' (or any class),
 *       heavyArmorNoSlow: true, unarmored: { base: 13, dex: true },             natural armor
 *       feat: true,                                                             one feat of the player's choice at 1st level (New character)
 *       modifiers, features: [{ name, summary }], resources: [{ name, from: 3, uses | ability | prof, recharge }],
 *       cantrips: ['Light'], spellsAt: { 3: ['Bless'] }, spellAbility: 'wis',  by character level, once per long rest
 *       (spellAbility: ['int', 'wis', 'cha']: the player chooses one, in the choice group raceAbility-<race>)
 *       listPicks: [{ list: 'Maneuvers', count: 1, level: 1 }] }],               by character level
 *       pick.skills with skillsFrom: ['Athletics', 'History'] (none: any skill), for a race or a subrace
 *     subraces: [{ race: 'Elf', name, ...the same as a race but no size or abilityPicks;
 *       speed, when given, replaces the race's }],
 *     conditions: [{ name, summary, attack: 'adv' | 'dis', check: 'adv' | 'dis', saveAdv / saveDis / saveFail: ['str'],   CONDITION
 *       speed: 'zero' | 'half' | 10 (feet less), modifiers: [{ stat: 'ac', value: -2 }] (not ability scores),
 *       levels: [{ summary, ...the same effects }] (level 2, 3...: each adds to the ones before, like exhaustion),
 *       duration: { amount: 3, unit: 'rounds' | 'minutes' | 'hours' } (counted down on the Combat card),
 *       ends: 'short' | 'long' }],                 the rest that ends it (short: either rest)
 *     setting: { classes: ['Fighter'], races: ['Human'],    SETTING: the free rules' classes and races offered (none given: all),
 *       spellLists: { Bard: ['Vicious Mockery'] },        a class (the free rules' or a pack's) chooses only from these spells,
 *       weaponProfs: { Rogue: ['Pistol', 'Rapier'] },     more weapon proficiencies (the free rules' names or a pack item's),
 *       words: true },                                    say Creations, Tricks and Creativity instead of Spells, Cantrips, Spellcasting
 *     rules: { moveRaceIncreases: true },        optional rules for every character while the pack is on (PACK_RULES)
 *     lists: [{ name: 'Maneuvers', blurb, options: [{ name, summary, level }] }] }      option lists; level: the level in the
 *                                                                                      class (character level for a race or feat) it needs
 *       addsTo: 'Eldritch Invocations',          its options join a class's own picks instead (ADDABLE_LISTS); then an option can have
 *         pact: 'blade', needsSpell: 'Eldritch Blast',   a Pact Boon, a spell you know,
 *         needsAny: ['Hex', 'Sign of Ill Omen'],          one of: a spell you know, a feature you have or an option you chose,
 *         spell: 'Invisibility', cast: 'atWill' | 'once' | 'free',   a spell it gives: at will, once per long rest with a slot, or without one
 *         cantrips: { count: 2, from: 'Cleric' },          cantrips to pick from that class's list, as spells of the class
 *                                                            that chose the option; with the free rules' lists only (ADDABLE_LISTS),
 *         listPicks: [{ list: 'Maneuvers', count: 1 }],    like this one: choices from an option list
 *         uses: 1 | prof: true (2: twice it), recharge: 'short' | 'long', die: 'd6',   a counter (any option), with its die
 *         joins: 'Superiority Dice'                        its uses join that counter when the character has it
 * The free rules' lists that listPicks can name too: Metamagic and Fighting Style (SRD_LISTS).
 * The stats in modifiers are STAT_LABELS in js/rules.js.
 *
 * Everything read from a file or from storage goes through clean...(): it copies only the fields above
 * and refuses anything else that is wrong, so the rest of the app can trust it.
 *
 * Names: an SRD name always wins, then the first pack in the list that is on. An entry that loses is
 * kept but not used, and the page says so (clashOf).
 *
 *   WASD.packs.list()                      [{ id, name, on, subclasses, spells, feats, backgrounds, items, races, subraces, lists }]
 *   WASD.packs.change((packs) => { ... })  change, save and redraw; false if the browser couldn't save
 *   WASD.packs.check(text)                 { pack } or { error: 'reason in plain words' }
 *   WASD.packs.subclassesFor(class)        the pack subclasses in use, in the shape of classData[x].subclass
 *   WASD.packs.classOptionsFor(class)      the optional class features in use; a character's are turned on in the choice
 *                                          group optional-<class> (one more pick for each, from its level), read in js/rules.js
 *   WASD.packs.items()                     the pack items in use. A character gets a copy (js/items.js)
 * WASD.classData, WASD.MULTICLASS, WASD.spells, WASD.FEATS, WASD.backgrounds and WASD.raceData hold the SRD's plus the
 * packs' in use (those have `pack`, the pack's name). A pack class without subclasses yet has a stand-in subclass
 * ({ level, title, none: true }) so the code that asks for the subclass level works; WASD.subclassesFor leaves it out. A pack subrace joins its race's `subraces`, an SRD race's too (on a copy: the SRD data never changes).
 * An option list in use is a choice group (WASD.CHOICE_GROUPS and CHOICE_ORDER, id list-<slug of its name>).
 * So is a feat's pick of cantrips or 1st-level spells (ids feat-<slug>-cantrips and feat-<slug>-spells): each feat has
 * its own, with its class list and ability. And a subclass's picks (ids sub-<class>--<subclass>-skills, -languages,
 * -tools, -cantrips, -save, -kind, -companion), placed before Expertise; an optional feature's companion is
 * opt-<class>--<feature>-companion.
 */
(function (WASD) {
  'use strict';

  const KEY = 'wasd.packs.v1';
  const FORMAT = 'heros-ledger-pack';
  const VERSION = 1;
  const MAX = { packs: 50, classes: 50, subclasses: 200, classOptions: 300, spells: 1000, feats: 300, backgrounds: 200, items: 1000, races: 200, subraces: 300, lists: 100, conditions: 200, options: 100, name: 60, line: 200, text: 8000 };
  const SRD_CLASSES = WASD.classData;
  const SRD_MULTICLASS = WASD.MULTICLASS;
  const SRD_SPELLS = WASD.spells;
  const SRD_FEATS = WASD.FEATS;
  const SRD_BACKGROUNDS = WASD.backgrounds;
  const SRD_RACES = WASD.raceData;
  const SRD_STYLES = WASD.FIGHTING_STYLES;
  const SRD_GROUPS = WASD.CHOICE_GROUPS;
  const SRD_ORDER = WASD.CHOICE_ORDER;
  // The free rules' lists a subclass, feat or race can let you choose from, and their choice groups.
  const SRD_LISTS = { Metamagic: 'metamagic', 'Fighting Style': 'extraFightingStyle' };
  // The free rules' class picks a pack list can add options to (addsTo).
  // A list can also add to another pack's list (Maneuvers): addsTo is then that list's name.
  const ADDABLE_LISTS = { 'Eldritch Invocations': 'invocations', Metamagic: 'metamagic', 'Pact Boon': 'pactBoon', 'Fighting Style': 'extraFightingStyle' };
  const PACTS = ['chain', 'blade', 'tome'];
  const CASTS = ['atWill', 'once', 'free'];
  const SCHOOLS = ['abjuration', 'conjuration', 'divination', 'enchantment', 'evocation', 'illusion', 'necromancy', 'transmutation'];
  const DAMAGE = ['acid', 'bludgeoning', 'cold', 'fire', 'force', 'lightning', 'necrotic', 'piercing', 'poison', 'psychic', 'radiant', 'slashing', 'thunder'];
  const ARMOR = ['light', 'medium', 'heavy', 'shield'];
  const WEAPONS = ['simple', 'martial'];
  const ABILITIES = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
  const ABILITY_NAMES = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
  const DIE_SIZES = ['d4', 'd6', 'd8', 'd10', 'd12'];
  const SKILLS = WASD.rules.SKILLS.map((s) => s.name);
  const STATS = Object.keys(WASD.rules.STAT_LABELS);
  const ITEM_KINDS = ['weapon', 'armor', 'shield', 'accessory', 'gear'];
  // What a feat or background lets you pick, and the choice group (js/data/choices.js) that asks for it.
  const FEAT_PICKS = { skills: 'featSkills', skillsOrTools: 'featSkillsOrTools', expertise: 'featExpertise', tools: 'featTools', languages: 'featLanguages', weapons: 'featWeapons', cantrips: 'featCantrips', spells: 'featSpells', invocations: '' };
  const BACKGROUND_PICKS = { skills: '', languages: 'backgroundLanguages', artisan: 'backgroundArtisan', instruments: 'backgroundInstruments', gaming: 'backgroundGaming' };
  // (A background's skill picks get a choice group of their own: rebuild, id background-<name>-skills.)
  // A race's skill picks are chosen on the Race step of New character (skillPicks), like the Half-Elf's.
  const RACE_PICKS = { skills: '', languages: 'extraLanguage', tools: 'raceTools', cantrips: 'raceCantrips' };
  // A subclass's picks each get a choice group of their own (rebuild): ids sub-<class>--<subclass>-<kind>.
  const SUBCLASS_PICKS = { skills: 1, languages: 1, tools: 1, cantrips: 1, weapons: 1, skillOrLanguage: 1 };
  const WEAPON_PROPS = ['ammunition', 'finesse', 'heavy', 'light', 'loading', 'reach', 'special', 'thrown', 'two-handed', 'versatile'];
  // An optional class feature's picks: a choice group each (rebuild), ids opt-<class>--<feature>-<kind>.
  const OPTION_PICKS = { skills: 'skill', expertise: 'expertise', languages: 'language', tools: 'tool' };
  const HIT_DICE = [6, 8, 10, 12];
  const DEFAULT_ASI = [4, 8, 12, 16, 19];
  const CASTER_TYPES = ['full', 'half', 'halfUp', 'third', 'pact'];
  const PREPARE = ['known', 'level', 'halfLevel'];
  const PACT_SHARES = ['third', 'half', 'all']; // WASD.PACT_SHARE in js/data/multiclass.js
  const BAD = /[<>`]/; // the same rule as character import

  const clone = (o) => JSON.parse(JSON.stringify(o));
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  /** Two names are the same when their slugs are: "Dark One's" and "dark one’s". Any alphabet works. */
  const slug = WASD.slug;
  const same = (a, b) => slug(a) === slug(b);
  const newId = () => `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
  /** The SRD's class data, or null for any other name (a pack class, or one like "constructor"). */
  const classOf = (name) => (typeof name === 'string' && own(SRD_CLASSES, name) ? SRD_CLASSES[name] : null);

  // ---------- Checking ----------

  class Problem extends Error {}
  const fail = (message) => { throw new Problem(message); };
  const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const listOf = (v, what, max) => {
    if (v === undefined || v === null) return [];
    if (!Array.isArray(v)) fail(`${what} should be a list.`);
    if (v.length > max) fail(`${what}: more than ${max} entries.`);
    return v;
  };
  function text(v, what, max, optional) {
    if (optional && (v === undefined || v === null || v === '')) return '';
    if (typeof v !== 'string' || !v.trim()) fail(`${what} is missing.`);
    if (BAD.test(v)) fail(`${what} has a character that isn’t allowed (< > or \`).`);
    if (v.trim().length > max) fail(`${what} is too long (over ${max} characters).`);
    return v.trim();
  }
  /** A name on one line, with at least one letter or number in it. */
  function nameOf(v, what) {
    const n = text(v, what, MAX.name).replace(/\s+/g, ' ');
    if (!slug(n)) fail(`${what} needs at least one letter or number.`);
    return n;
  }
  const int = (v, lo, hi, what) => { if (!Number.isInteger(v) || v < lo || v > hi) fail(`${what} should be a whole number from ${lo} to ${hi}.`); return v; };
  const oneOf = (v, options, what) => { if (!options.includes(v)) fail(`${what} should be one of: ${options.join(', ')}.`); return v; };
  const diceOf = (v, what) => {
    const d = typeof v === 'string' ? v.trim().toLowerCase() : '';
    if (!/^([1-9]\d?)d(4|6|8|10|12|20)$/.test(d)) fail(`${what} should look like 2d6.`);
    return d;
  };
  /**
   * Attack rows a subclass or optional class feature adds to the Combat card (ATTACK in the comment at the top).
   * lo: the first class level; columns: its own table, for a die that grows.
   */
  function attacksOf(v, name, lo, columns) {
    return listOf(v, `${name}: attacks`, 6).map((a) => {
      if (!isObject(a)) fail(`${name}: an attack can’t be read.`);
      const n = nameOf(a.name, `${name}: the name of an attack`);
      const ability = known(Array.isArray(a.ability) ? a.ability : a.ability ? [a.ability] : [], ABILITIES, `${n}: the ability`);
      if (!ability.length) fail(`${n}: choose the ability it uses.`);
      let dice;
      if (a.die !== undefined && a.die !== null && a.die !== '') {
        // A column of its table (a die that grows), or the Monk's Martial Arts die.
        const col = (columns || []).find((c) => same(c.label, a.die));
        if (!col && !same(a.die, 'Martial Arts')) fail(`${n}: the table has no column called “${String(a.die).slice(0, 40)}” for the damage die.`);
        dice = { die: col ? col.label : 'Martial Arts', count: int(a.count === undefined ? 1 : a.count, 1, 10, `${n}: the number of dice`) };
      } else dice = { dice: diceOf(a.dice, `${n}: the damage dice`) };
      const extra = a.extra ? { dice: diceOf(a.extra.dice, `${n}: the extra damage`), type: oneOf(a.extra.type, DAMAGE, `${n}: the extra damage type`) } : null;
      return filled({
        name: n, level: int(a.level === undefined ? lo : a.level, lo, 20, `${n}: the level`), ability, spell: !!a.spell, ...dice,
        type: oneOf(a.type, DAMAGE, `${n}: the damage type`), range: text(a.range, `${n}: the range`, 40, true),
        noMod: !!a.noMod, extra, power: a.power ? nameOf(a.power, `${n}: the power it needs`) : '', note: text(a.note, `${n}: the note`, 200, true),
      });
    });
  }
  /**
   * Powers a player switches on (POWER in the comment at the top), like a song of blades: from a level, spending a use
   * of a counter; while on, and while the armor it needs is worn, its bonuses count. A bonus can be an ability modifier
   * (at least 1). Not to ability scores.
   */
  function powersOf(v, name, lo) {
    return listOf(v, `${name}: powers`, 4).map((p) => {
      if (!isObject(p)) fail(`${name}: a power can’t be read.`);
      const n = nameOf(p.name, `${name}: the name of a power`);
      const modifiers = listOf(p.modifiers, `${n}: bonuses`, 6).map((m) => {
        if (!isObject(m)) fail(`${n}: a bonus can’t be read.`);
        const stat = oneOf(m.stat, STATS.filter((k) => !ABILITIES.includes(k)), `${n}: a bonus`);
        if ((m.ability === undefined) === (m.value === undefined)) fail(`${n}: give a bonus a number or an ability, not both.`);
        return m.ability !== undefined ? { stat, ability: oneOf(m.ability, ABILITIES, `${n}: the ability for a bonus`) } : { stat, value: int(m.value, -10, 30, `${n}: a bonus`) };
      });
      return filled({
        name: n, level: int(p.level === undefined ? lo : p.level, lo, 20, `${n}: the level`), text: text(p.text, `${n}: what it does`, MAX.line),
        spends: p.spends ? nameOf(p.spends, `${n}: the counter it spends`) : '',
        armor: p.armor ? oneOf(p.armor, ['none', 'light'], `${n}: the armor it allows`) : '', noShield: !!p.noShield, modifiers,
        tempPerLevel: p.tempPerLevel ? int(p.tempPerLevel, 1, 10, `${n}: the temporary hit points`) : null,
        advantage: known(p.advantage, ['attack', 'check', 'save'], `${n}: what it gives advantage on`), stays: !!p.stays,
        weapon: !p.weapon ? null : p.weapon === 'halfProf' ? 'halfProf' : int(p.weapon, 1, 5, `${n}: the weapon bonus`),
        group: p.group ? nameOf(p.group, `${n}: its group`) : '', freeSwitch: p.group && p.freeSwitch ? int(p.freeSwitch, lo, 20, `${n}: the level changing is free from`) : null,
      });
    });
  }
  /**
   * Creatures that fight beside you (COMPANION in the comment at the top), like a beast or a construct: a small stat
   * block whose numbers can grow with you (your proficiency bonus, your class level, an ability modifier of yours,
   * your spell attack). Two or more: the player picks one.
   */
  function companionsOf(v, name, lo) {
    const list = listOf(v, `${name}: companions`, 6).map((c) => {
      if (!isObject(c)) fail(`${name}: a companion can’t be read.`);
      const n = nameOf(c.name, `${name}: the name of a companion`);
      const scores = {};
      if (c.scores !== undefined && c.scores !== null) {
        if (!isObject(c.scores)) fail(`${n}: the ability scores can’t be read.`);
        Object.keys(c.scores).forEach((k) => { if (!ABILITIES.includes(k)) fail(`${n}: “${String(k).slice(0, 20)}” isn’t an ability (str, dex, con, int, wis or cha).`); scores[k] = int(c.scores[k], 1, 30, `${n}: its ${ABILITY_NAMES[k]}`); });
      }
      const traits = listOf(c.traits, `${n}: traits`, 4).map((t) => {
        if (!isObject(t)) fail(`${n}: a trait can’t be read.`);
        const tn = nameOf(t.name, `${n}: the name of a trait`);
        return { name: tn, text: text(t.text, `${n}: ${tn}`, MAX.line * 4) };
      });
      const attacks = listOf(c.attacks, `${n}: attacks`, 2).map((a) => {
        if (!isObject(a)) fail(`${n}: an attack can’t be read.`);
        const an = nameOf(a.name, `${n}: the name of an attack`);
        // To hit: your spell attack, its ability modifier plus your proficiency bonus, or a number (plus your bonus if hitProf).
        let hit;
        if (a.hit === 'spell' || ABILITIES.includes(a.hit)) hit = a.hit;
        else if (typeof a.hit === 'number') hit = int(a.hit, -5, 20, `${an}: to hit`);
        else fail(`${an}: to hit is 'spell', one of its abilities (like 'str') or a number.`);
        if (ABILITIES.includes(hit) && !(hit in scores)) fail(`${an}: to hit uses its ${ABILITY_NAMES[hit]}, so give it that score.`);
        return filled({
          name: an, hit, hitProf: typeof hit === 'number' && !!a.hitProf, dice: diceOf(a.dice, `${an}: the damage dice`),
          bonus: a.bonus === undefined ? 0 : int(a.bonus, -5, 20, `${an}: the damage bonus`), damageProf: !!a.damageProf,
          type: oneOf(a.type, DAMAGE, `${an}: the damage type`), range: text(a.range, `${an}: the range`, 40, true), note: text(a.note, `${an}: the note`, 200, true),
        });
      });
      const hp = isObject(c.hp) ? c.hp : { base: c.hp };
      return filled({
        name: n, level: int(c.level === undefined ? lo : c.level, lo, 20, `${n}: the level`), kind: text(c.kind, `${n}: its size and type`, 60, true),
        // The feature that gives it: an optional feature that replaces that feature takes the companion away too.
        feature: c.feature ? nameOf(c.feature, `${n}: the feature that gives it`) : '',
        ac: int(c.ac, 1, 30, `${n}: its Armor Class`), acProf: !!c.acProf,
        hp: filled({
          base: int(hp.base === undefined ? 0 : hp.base, 0, 999, `${n}: its hit points`), perLevel: int(hp.perLevel === undefined ? 0 : hp.perLevel, 0, 20, `${n}: hit points for each class level`),
          ability: hp.ability ? oneOf(hp.ability, ABILITIES, `${n}: the ability for its hit points`) : '', higher: !!hp.higher,
        }),
        // AC from a class level on: { 15: 2 } (the highest reached counts).
        acAt: c.acAt === undefined || c.acAt === null ? {} : numbersByLevel(c.acAt, `${n}: more Armor Class by level`, 1, 10),
        speed: text(c.speed, `${n}: its speed`, 80), scores,
        saves: known(c.saves, ABILITIES, `${n}: its saving throws`), skills: known(c.skills, SKILLS, `${n}: its skills`),
        expertSkills: known(c.expertSkills, SKILLS, `${n}: its skills with twice the bonus`),
        traits, attacks,
      });
    });
    list.forEach((c) => {
      if (!c.hp.base && !c.hp.perLevel) fail(`${c.name}: give it hit points.`);
      const both = (c.expertSkills || []).find((k) => (c.skills || []).includes(k));
      if (both) fail(`${c.name}: ${both} is in both skill lists. Keep it in one.`);
    });
    const twice = list.find((c, i) => list.findIndex((x) => same(x.name, c.name)) !== i);
    if (twice) fail(`${name}: two companions are called ${twice.name}.`);
    return list;
  }
  /**
   * A subclass's bonuses (BONUS in the comment at the top): from a class level, a number or an ability modifier,
   * optionally only in some armor. Not to ability scores (js/rules.js adds them once the modifiers are known).
   */
  const BONUS_ARMOR = ['none', 'light', 'heavy'];
  function subBonusesOf(v, name, lo) {
    return listOf(v, `${name}: bonuses`, 10).map((m) => {
      if (!isObject(m)) fail(`${name}: a bonus can’t be read.`);
      const stat = oneOf(m.stat, STATS.filter((k) => !ABILITIES.includes(k)), `${name}: a bonus`);
      const label = `${name}: ${WASD.rules.STAT_LABELS[stat]}`;
      if ((m.ability === undefined) === (m.value === undefined)) fail(`${label}: give a number or an ability, not both.`);
      const most = stat === 'speed' || stat === 'hp' ? 200 : 20;
      const amount = m.ability !== undefined ? { ability: oneOf(m.ability, ABILITIES, `${label}: the ability`) } : { value: int(m.value, -most, most, label) };
      if (amount.value === 0) fail(`${label} should be more or less than 0.`);
      return filled({ stat, ...amount, level: int(m.level === undefined ? lo : m.level, lo, 20, `${label}: the level`),
        armor: m.armor ? oneOf(m.armor, BONUS_ARMOR, `${label}: the armor it needs`) : '' });
    });
  }
  /**
   * Extra damage added to a hit (EXTRA in the comment at the top), a row on the Combat card like Divine Strike: dice, a
   * column of its table, a bonus (a number, the proficiency bonus, the class level or half of it, an ability modifier), or both.
   */
  const EXTRA_BONUS = ['prof', 'level', 'halfLevel'];
  function extraDamageOf(v, name, lo, columns) {
    return listOf(v, `${name}: extra damage`, 4).map((x) => {
      if (!isObject(x)) fail(`${name}: extra damage can’t be read.`);
      const n = nameOf(x.name, `${name}: the name of extra damage`);
      let dice = {};
      if (x.die !== undefined && x.die !== null && x.die !== '') {
        const col = (columns || []).find((c) => same(c.label, x.die));
        if (!col) fail(`${n}: the table has no column called “${String(x.die).slice(0, 40)}” for the die.`);
        dice = { die: col.label, count: int(x.count === undefined ? 1 : x.count, 1, 10, `${n}: the number of dice`) };
      } else if (x.dice !== undefined && x.dice !== null && x.dice !== '') dice = { dice: diceOf(x.dice, `${n}: the dice`) };
      let bonus = '';
      if (x.bonus !== undefined && x.bonus !== null && x.bonus !== '') {
        bonus = typeof x.bonus === 'number' ? int(x.bonus, 1, 20, `${n}: the bonus`) : oneOf(x.bonus, [...EXTRA_BONUS, ...ABILITIES], `${n}: the bonus`);
      }
      if (!dice.dice && !dice.die && !bonus) fail(`${n}: give it dice, a bonus or both.`);
      // types: the player chooses one of these (a choice group); otherwise one type.
      const types = x.types === undefined || x.types === null ? [] : known(x.types, DAMAGE, `${n}: a damage type to choose from`);
      if (x.types !== undefined && x.types !== null && types.length < 2) fail(`${n}: give at least two damage types to choose from, or one type.`);
      return filled({
        name: n, level: int(x.level === undefined ? lo : x.level, lo, 20, `${n}: the level`), ...dice, bonus,
        ...(types.length ? { types } : { type: x.type === 'weapon' ? 'weapon' : oneOf(x.type, DAMAGE, `${n}: the damage type`) }), power: x.power ? nameOf(x.power, `${n}: the power it needs`) : '', note: text(x.note, `${n}: the note`, 200, true),
      });
    });
  }
  /**
   * Other speeds (SPEEDS in the comment at the top): climb, swim or fly, in feet or equal to the walking speed ('walk'),
   * from a level (a class level; a character level for a race; none for a feat), with a note on when it works.
   */
  const SPEED_KINDS = ['climb', 'swim', 'fly'];
  const SPEED_WORD = { climb: 'climbing', swim: 'swimming', fly: 'flying' };
  function speedsOf(v, name, lo) {
    const list = listOf(v, `${name}: other speeds`, 3).map((x) => {
      if (!isObject(x)) fail(`${name}: a speed can’t be read.`);
      const kind = oneOf(x.kind, SPEED_KINDS, `${name}: the kind of speed (climb, swim or fly)`);
      return filled({
        kind, feet: x.feet === 'walk' ? 'walk' : int(x.feet, 5, 120, `${name}: the ${SPEED_WORD[kind]} speed`),
        ...(lo === null ? {} : { level: int(x.level === undefined ? lo : x.level, lo, 20, `${name}: the level of the ${SPEED_WORD[kind]} speed`) }),
        note: text(x.note, `${name}: the note on the ${SPEED_WORD[kind]} speed`, 100, true),
      });
    });
    const twice = list.find((x, i) => list.findIndex((y) => y.kind === x.kind && (y.level || 0) === (x.level || 0)) !== i);
    if (twice) fail(`${name}: two ${SPEED_WORD[twice.kind]} speeds.`);
    return list;
  }
  /** { 3: value } with class levels (or, for a race, character levels) as keys. */
  function byLevel(v, lo, what, each, unit) {
    const out = {};
    if (v === undefined || v === null) return out;
    if (!isObject(v)) fail(`${what} should be sorted by ${unit || 'class level'}.`);
    Object.keys(v).forEach((k) => {
      if (!/^\d+$/.test(k) || Number(k) < lo || Number(k) > 20) fail(`${what}: “${k}” isn’t a level from ${lo} to 20.`);
      const list = listOf(v[k], `${what}, level ${k}`, 20).map((x) => each(x, `${what}, level ${k}`));
      if (list.length) out[Number(k)] = list;
    });
    return out;
  }

  // ---------- Parts that several kinds share ----------

  /** armorProf, skills, saves...: names from a fixed list, each once. */
  const known = (v, options, what) => listOf(v, what, options.length).map((x) => oneOf(x, options, what)).filter((x, i, all) => all.indexOf(x) === i);
  const namesOf = (v, what, max) => listOf(v, what, max || 20).map((x) => nameOf(x, what));
  /** How many uses a limited use has: { uses }, { ability } or { prof } (prof: 2 is twice the proficiency bonus). */
  const usesOf = (r, n) => (r.prof ? { prof: String(r.prof) === '2' ? 2 : true }
    : r.ability ? { ability: oneOf(r.ability, ABILITIES, `${n}: the ability`), ...(String(r.times) === '2' ? { times: 2 } : {}) } : { uses: int(r.uses, 1, 99, `${n}: the number of uses`) });
  /** ARTIFICE above: more attunement, saves per attuned item, an ability for magic weapons. from: the first level allowed. */
  function artificeOf(s, name, from) {
    const out = {};
    const tune = numbersByLevel(s.attunement, `${name}: magic items you can attune to`, 4, 10);
    Object.keys(tune).forEach((k) => { if (Number(k) < from) fail(`${name}: magic items you can attune to at level ${k}: the level is ${from} or higher.`); });
    if (Object.keys(tune).length) out.attunement = tune;
    if (s.attunedSaves !== undefined && s.attunedSaves !== null && s.attunedSaves !== false) out.attunedSaves = int(s.attunedSaves, from, 20, `${name}: the level of saving throws per attuned item`);
    if (s.magicWeapons) {
      if (!isObject(s.magicWeapons)) fail(`${name}: the ability for magic weapons can’t be read.`);
      out.magicWeapons = { ability: oneOf(s.magicWeapons.ability, ABILITIES, `${name}: the ability for magic weapons`), level: int(s.magicWeapons.level, from, 20, `${name}: the level of the ability for magic weapons`) };
    }
    return out;
  }
  /** Once spent, a use can come back by spending a spell slot of this level or higher ({ slot: 1 } is any level), or one use of another counter. */
  function againOf(r, n) {
    if (r.again === undefined || r.again === null || r.again === '') return {};
    if (!isObject(r.again)) fail(`${n}: how it is used again can’t be read.`);
    if (r.again.slot !== undefined) return { again: { slot: int(r.again.slot, 1, 9, `${n}: the spell slot level to use it again`) } };
    const counter = nameOf(r.again.counter, `${n}: the counter spent to use it again`);
    if (same(counter, n)) fail(`${n}: it can’t be used again by spending itself.`);
    return { again: { counter } };
  }
  /** columns: a class's or subclass's table columns, whose numbers can be the count ({ column: 'Flares' }) and whose
   *  other values can be shown as the die ({ die: 'Lantern die' }). */
  function usesList(v, name, each, columns) {
    const list = listOf(v, `${name}: limited uses`, 20).map((r) => {
      if (!isObject(r)) fail(`${name}: a limited use can’t be read.`);
      const n = nameOf(r.name, `${name}: the name of a limited use`);
      let count;
      if (columns && r.column !== undefined) {
        const col = columns.find((c) => same(c.label, r.column));
        if (!col) fail(`${n}: the table has no column called “${String(r.column).slice(0, 40)}”.`);
        if (!Object.values(col.values).some((x) => /^\d+$/.test(x))) fail(`${n}: the ${col.label} column has no numbers to count uses with.`);
        count = { column: col.label };
      } else count = usesOf(r, n);
      if (r.die !== undefined && r.die !== null && r.die !== '') {
        // A column of the table (a die that grows), or a fixed die (a feat's superiority die is a d6, a healer's dice are d6s).
        const col = columns && columns.find((c) => same(c.label, r.die));
        if (col) count.die = col.label;
        else if (columns && !DIE_SIZES.includes(r.die)) fail(`${n}: the table has no column called “${String(r.die).slice(0, 40)}” to show the die from.`);
        else count.die = oneOf(r.die, DIE_SIZES, `${n}: the die`);
      }
      // shortRegain: this many uses come back on a short rest (all of them on a long rest), like Sorcerous Restoration.
      if (r.shortRegain) count.shortRegain = int(r.shortRegain, 1, 20, `${n}: the uses a short rest gives back`);
      // shortIfEmpty: only when none are left (Power Surge). longRestTo: a long rest sets it to this many, not to full.
      if (r.shortIfEmpty) { if (!count.shortRegain) fail(`${n}: say how many a short rest gives back when none are left.`); count.shortIfEmpty = true; }
      if (r.longRestTo !== undefined && r.longRestTo !== null) {
        if (r.recharge !== 'long') fail(`${n}: a count after a long rest needs uses that come back after a long rest.`);
        count.longRestTo = int(r.longRestTo, 0, 20, `${n}: the uses after a long rest`);
      }
      return { name: n, ...each(r, n), ...count, recharge: oneOf(r.recharge, ['short', 'long'], `${n}: the rest`), ...againOf(r, n) };
    });
    if (list.some((r, i) => list.findIndex((x) => same(x.name, r.name)) !== i)) fail(`${name}: two limited uses have the same name.`);
    return list;
  }
  function modifiersOf(v, name) {
    return listOf(v, `${name}: bonuses`, 20).map((m) => {
      if (!isObject(m)) fail(`${name}: a bonus can’t be read.`);
      const stat = oneOf(m.stat, STATS, `${name}: a bonus`);
      const label = `${name}: ${WASD.rules.STAT_LABELS[stat]}`;
      if (m.set) {
        if (!ABILITIES.includes(stat)) fail(`${label} can’t be set to a number. Add a bonus instead.`);
        return { stat, set: int(m.set, 1, 30, label) };
      }
      const most = stat === 'speed' || stat === 'hp' ? 200 : 20;
      if (int(m.value, -most, most, label) === 0) fail(`${label} should be more or less than 0.`);
      return { stat, value: m.value };
    });
  }
  function picksOf(v, options, name) {
    const out = {};
    if (v === undefined || v === null) return out;
    if (!isObject(v)) fail(`${name}: the picks can’t be read.`);
    Object.keys(options).filter((k) => v[k]).forEach((k) => { out[k] = int(v[k], 1, 10, `${name}: the number of ${k} to pick`); });
    return out;
  }
  /** Choices from an option list: [{ list, count, level }]. lo: the first level (a subclass's), or null for a feat (no level). */
  function listPicksOf(v, name, lo) {
    return listOf(v, `${name}: choices from a list`, 10).map((x) => {
      if (!isObject(x)) fail(`${name}: a choice from a list can’t be read.`);
      const list = nameOf(x.list, `${name}: the list to choose from`);
      return { list, count: int(x.count, 1, 10, `${name}: how many to choose from ${list}`), ...(lo == null ? {} : { level: int(x.level || lo, lo, 20, `${name}: the level for ${list}`) }) };
    });
  }
  /** A class table column as 20 values, one per level: { 1: 'd4', 5: 'd6' } -> ['d4' x4, 'd6' ...]. null before the first; numbers as numbers. */
  const tableOf = (values) => {
    const out = [];
    let now = null;
    for (let l = 1; l <= 20; l++) {
      if (values[l] !== undefined) now = /^\d+$/.test(values[l]) ? Number(values[l]) : values[l];
      out.push(now);
    }
    return out;
  };
  /**
   * A limited use as js/rules.js reads it. Counted from a column: a table of 20 numbers, where "Unlimited" is null
   * (no limit, like Rage at 20) and levels before the first value are 0. A die column: the die at each level.
   */
  const resourceOf = (r, track, id) => {
    const out = { ...r, id };
    if (r.column) { delete out.column; out.table = (track[r.column] || []).map((v) => (typeof v === 'number' ? v : /^unlimited$/i.test(String(v)) ? null : 0)); }
    if (r.die && track[r.die]) { delete out.die; out.dieTable = track[r.die].map((v) => (v == null ? '' : String(v))); } // else a fixed die, kept
    const most = out.table ? Math.max(0, ...out.table.filter((v) => v !== null)) : out.uses || 0;
    return most > 6 ? { ...out, pool: true } : out;
  };
  /** Leave out what is empty, so a pack file stays short. */
  const filled = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v !== false && v !== undefined && v !== null && !(Array.isArray(v) && !v.length) && !(isObject(v) && !Object.keys(v).length)));

  /** Whole numbers by class level: { 1: 2, 10: 3 }. */
  function numbersByLevel(v, what, lo, hi) {
    const out = {};
    if (v === undefined || v === null) return out;
    if (!isObject(v)) fail(`${what} should be numbers by class level.`);
    Object.keys(v).forEach((k) => {
      if (!/^\d+$/.test(k) || Number(k) < 1 || Number(k) > 20) fail(`${what}: “${k}” isn’t a level from 1 to 20.`);
      out[Number(k)] = int(v[k], lo, hi, `${what} at level ${k}`);
    });
    return out;
  }
  /** Spellcasting (CASTING above). from: the first class level it can start at (a subclass's level). */
  function cleanCasting(c, name, from) {
    if (!isObject(c)) fail(`${name}: the spellcasting can’t be read.`);
    const type = oneOf(c.type, CASTER_TYPES, `${name}: the kind of spellcaster`);
    const prepare = oneOf(c.prepare, PREPARE, `${name}: how it gets its spells`);
    const out = {
      ability: oneOf(c.ability, ABILITIES, `${name}: the spellcasting ability`), type,
      from: int(c.from === undefined ? from : c.from, from, 20, `${name}: the level spellcasting starts`), prepare,
    };
    const cantrips = numbersByLevel(c.cantrips, `${name}: cantrips known`, 0, 20);
    if (Object.keys(cantrips).length) out.cantrips = cantrips;
    if (prepare === 'known') {
      out.known = numbersByLevel(c.known, `${name}: spells known`, 0, 60);
      if (!Object.values(out.known).some((n) => n > 0)) fail(`${name}: give the number of spells known by class level.`);
    }
    if (type === 'pact') {
      out.pactSlots = numbersByLevel(c.pactSlots, `${name}: pact slots`, 0, 9);
      out.pactLevel = numbersByLevel(c.pactLevel, `${name}: the pact slot level`, 1, 9);
      if (!Object.values(out.pactSlots).some((n) => n > 0)) fail(`${name}: give the number of pact slots by class level.`);
      if (!Object.keys(out.pactLevel).length) fail(`${name}: give the level of the pact slots by class level.`);
      if (c.pactShare !== undefined && c.pactShare !== null && c.pactShare !== '') out.pactShare = oneOf(c.pactShare, PACT_SHARES, `${name}: how its levels join another Pact Magic class`);
    }
    const lists = namesOf(c.lists, `${name}: a class whose spells it can choose`, 12);
    if (lists.length) out.lists = lists;
    const spells = namesOf(c.spells, `${name}: a spell on its list`, 600);
    if (spells.length) out.spells = spells;
    if (c.ritual) out.ritual = true;
    return out;
  }

  // ---------- Each kind ----------

  function cleanSubclass(s, label) {
    if (!isObject(s)) fail(`${label || 'A subclass'} can’t be read.`);
    const name = nameOf(s.name, label ? `${label}: the name` : 'The name');
    const className = nameOf(s.class, `${name}: the class`);
    // An SRD class is checked here. Any other name can be a pack class: when no pack that is on has it,
    // the subclass isn't used and the Content packs page says why (classMissing).
    const cls = classOf(className);
    const from = cls ? cls.subclass.level : 1;
    const out = {
      class: className, name,
      blurb: text(s.blurb, `${name}: the description`, 300, true),
      features: byLevel(s.features, from, `${name}: features`, (x, where) => {
        if (!isObject(x)) fail(`${where}: a feature can’t be read.`);
        const n = nameOf(x.name, `${where}: a feature name`);
        return { name: n, summary: text(x.summary, `${name}: the text of ${n}`, MAX.text) };
      }),
    };
    const armor = known(s.armorProf, ARMOR, `${name}: armor`);
    const weapons = known(s.weaponProf, [...WEAPONS, ...WASD.WEAPONS.map((w) => w.id)], `${name}: weapons`); // categories or weapon ids
    if (armor.length) out.armorProf = armor;
    if (weapons.length) out.weaponProf = weapons;
    // A saving throw it gives from a level; with `instead`, a character that already has it chooses one of those.
    if (s.save !== undefined && s.save !== null) {
      if (!isObject(s.save)) fail(`${name}: the saving throw can’t be read.`);
      const ability = oneOf(s.save.ability, ABILITIES, `${name}: the saving throw`);
      const instead = known(s.save.instead, ABILITIES, `${name}: a saving throw to choose instead`).filter((k) => k !== ability);
      out.save = { ability, level: int(s.save.level === undefined ? from : s.save.level, from, 20, `${name}: the level for the saving throw`), ...(instead.length ? { instead } : {}) };
    }
    if (s.critOn) out.critOn = { level: int(s.critOn.level, from, 20, `${name}: the critical hit level`), roll: int(s.critOn.roll, 18, 19, `${name}: the critical hit roll`) };
    Object.assign(out, artificeOf(s, name, from));
    const columns = columnsOf(s.columns, name, 'subclass table');
    if (columns.length) out.columns = columns;
    const resources = usesList(s.resources, name, (r, n) => ({ from: int(r.from, from, 20, `${n}: the level`) }), columns);
    if (resources.length) out.resources = resources;
    const attacks = attacksOf(s.attacks, name, from, columns);
    if (attacks.length) out.attacks = attacks;
    const powers = powersOf(s.powers, name, from);
    if (powers.length) out.powers = powers;
    // What a druid's subclass changes about Wild Shape (js/wild-shape.js).
    if (s.wildShape !== undefined && s.wildShape !== null) {
      if (!isObject(s.wildShape)) fail(`${name}: what it changes about Wild Shape can’t be read.`);
      if (!same(className, 'Druid')) fail(`${name}: only a Druid subclass can change Wild Shape.`);
      const w = s.wildShape;
      const rules = filled({
        cr: w.cr === undefined || w.cr === null ? {} : numbersByLevel(w.cr, `${name}: the highest challenge by level`, 1, 8), bonusAction: !!w.bonusAction,
        heal: w.heal ? diceOf(w.heal, `${name}: the dice a spell slot heals`) : '', elementals: w.elementals ? int(w.elementals, from, 20, `${name}: the level for elementals`) : null,
      });
      if (Object.keys(rules).length) out.wildShape = rules;
    }
    const companions = companionsOf(s.companions, name, from);
    if (companions.length) out.companions = companions;
    const extraDamage = extraDamageOf(s.extraDamage, name, from, columns);
    if (extraDamage.length) out.extraDamage = extraDamage;
    const modifiers = subBonusesOf(s.modifiers, name, from);
    if (modifiers.length) out.modifiers = modifiers;
    const speeds = speedsOf(s.speeds, name, from);
    if (speeds.length) out.speeds = speeds;
    // A kind the player picks (a patron's element, a storm's place): each brings its own features and spells.
    if (s.kinds !== undefined && s.kinds !== null) {
      if (!isObject(s.kinds)) fail(`${name}: the kinds can’t be read.`);
      const title = nameOf(s.kinds.title, `${name}: what the kinds are called`);
      const kLevel = int(s.kinds.level === undefined ? from : s.kinds.level, from, 20, `${name}: the level the kind is chosen at`);
      const options = listOf(s.kinds.options, `${name}: the kinds`, 8).map((k) => {
        if (!isObject(k)) fail(`${name}: a kind can’t be read.`);
        const kn = nameOf(k.name, `${name}: the name of a kind`);
        return filled({
          name: kn, summary: text(k.summary, `${kn}: what it is`, MAX.line, true),
          features: byLevel(k.features, kLevel, `${kn}: features`, (x, where) => {
            if (!isObject(x)) fail(`${where}: a feature can’t be read.`);
            const fn = nameOf(x.name, `${where}: a feature name`);
            return { name: fn, summary: text(x.summary, `${kn}: the text of ${fn}`, MAX.text) };
          }),
          alwaysPrepared: byLevel(k.alwaysPrepared, kLevel, `${kn}: always prepared spells`, (x, where) => nameOf(x, `${where}: a spell name`)),
          spellList: namesOf(k.spellList, `${kn}: a spell`, 40),
          speeds: speedsOf(k.speeds, kn, kLevel),
        });
      });
      if (options.length < 2) fail(`${name}: add at least two kinds to choose from.`);
      if (options.some((k, i) => options.findIndex((x) => same(x.name, k.name)) !== i)) fail(`${name}: two kinds have the same name.`);
      if (options.some((k) => k.alwaysPrepared || k.spellList) && cls && !cls.casting && !s.casting) fail(`${name}: ${className}s don’t cast spells, so leave out the kinds’ spells.`);
      out.kinds = { title, level: kLevel, options };
    }
    // Spellcasting of its own, for a class that doesn't cast (a pack class is checked when packs are read: rebuild).
    if (s.casting) {
      if (cls && cls.casting) fail(`${name}: ${className}s already cast spells. Leave out the spellcasting, and add spells to the class’s list instead.`);
      out.casting = cleanCasting(s.casting, name, from);
    }
    const always = byLevel(s.alwaysPrepared, from, `${name}: always prepared spells`, (x, where) => nameOf(x, `${where}: a spell name`));
    const extra = listOf(s.spellList, `${name}: extra spells`, 100).map((x) => nameOf(x, `${name}: a spell name`));
    // Whole class spell lists added to the class's (any class name: a pack class's list works once its pack is on).
    const classLists = namesOf(s.spellLists, `${name}: a class spell list`, 6).filter((n) => !same(n, className));
    if ((Object.keys(always).length || extra.length || classLists.length) && cls && !cls.casting && !out.casting) fail(`${name}: ${className}s don’t cast spells, so leave out the spell lists, or give the subclass spellcasting.`);
    if (Object.keys(always).length) out.alwaysPrepared = always;
    if (extra.length) out.spellList = extra;
    if (classLists.length) out.spellLists = classLists;
    const lists = listPicksOf(s.listPicks, name, from);
    if (lists.length) out.listPicks = lists;
    // Skills, tools and languages it gives, and those the player picks, at the level the subclass comes.
    const skills = known(s.skills, SKILLS, `${name}: skills`);
    const tools = namesOf(s.tools, `${name}: a tool`);
    const languages = namesOf(s.languages, `${name}: a language`);
    if (skills.length) out.skills = skills;
    if (tools.length) out.tools = tools;
    if (languages.length) out.languages = languages;
    const pick = picksOf(s.pick, SUBCLASS_PICKS, name);
    if (Object.keys(pick).length) out.pick = pick;
    if (pick.skills) {
      const only = known(s.skillsFrom, SKILLS, `${name}: the skills to choose from`);
      if (only.length && pick.skills > only.length) fail(`${name}: there are only ${only.length} skills to choose ${pick.skills} from.`);
      if (only.length) out.skillsFrom = only;
      if (s.skillExpertise) out.skillExpertise = true;
    }
    if (pick.tools && s.toolKind) out.toolKind = oneOf(s.toolKind, Object.keys(WASD.TOOLS), `${name}: the kind of tools to choose from`);
    // One skill or one language for each pick (the skills from skillsFrom, if given).
    if (pick.skillOrLanguage && !pick.skills) {
      const only = known(s.skillsFrom, SKILLS, `${name}: the skills to choose from`);
      if (only.length) out.skillsFrom = only;
    }
    // Weapons: any weapon, even one the class is proficient with already; optionally without some properties.
    if (pick.weapons && s.weaponFilter !== undefined && s.weaponFilter !== null) {
      if (!isObject(s.weaponFilter)) fail(`${name}: the weapons to choose from can’t be read.`);
      const without = known(s.weaponFilter.without, WEAPON_PROPS, `${name}: a weapon property to leave out`);
      const also = known(s.weaponFilter.also, WASD.WEAPONS.map((w) => w.id), `${name}: a weapon to allow`);
      if (without.length || also.length) out.weaponFilter = filled({ without, also });
    }
    // More picks at later class levels: { weapons: { 6: 1, 11: 1 } } (added to the same choice).
    if (s.pickLater !== undefined && s.pickLater !== null) {
      if (!isObject(s.pickLater)) fail(`${name}: the later picks can’t be read.`);
      const later = {};
      Object.keys(s.pickLater).forEach((k) => {
        if (!(k in SUBCLASS_PICKS)) fail(`${name}: “${String(k).slice(0, 20)}” can’t be picked later.`);
        if (!pick[k]) fail(`${name}: later picks of ${k} need a first pick at level ${from}.`);
        const counts = numbersByLevel(s.pickLater[k], `${name}: later picks of ${k}`, 1, 10);
        Object.keys(counts).forEach((l) => { if (Number(l) <= from) fail(`${name}: later picks of ${k} come after level ${from}.`); });
        if (Object.keys(counts).length) later[k] = counts;
      });
      if (Object.keys(later).length) out.pickLater = later;
    }
    if (pick.cantrips) {
      // A class that doesn't cast: the cantrips need an ability of their own (cantripAbility), like a race's.
      if (s.cantripAbility) out.cantripAbility = oneOf(s.cantripAbility, ABILITIES, `${name}: the spellcasting ability for the cantrips`);
      else if (cls && !cls.casting && !out.casting) fail(`${name}: ${className}s don’t cast spells, so give the cantrips a spellcasting ability, or give the subclass spellcasting.`);
      // Any class name: a pack class's list works once its pack is on.
      if (s.cantripClass) out.cantripClass = nameOf(s.cantripClass, `${name}: the class list for cantrips`);
      // Or only these cantrips (from any list).
      const only = namesOf(s.cantripsFrom, `${name}: a cantrip to choose from`, 20);
      if (only.length && only.length < pick.cantrips) fail(`${name}: there are only ${only.length} cantrips to choose ${pick.cantrips} from.`);
      if (only.length) out.cantripsFrom = only;
      if (cls && !cls.casting && !out.casting && !only.length && !out.cantripClass) fail(`${name}: ${className}s have no spell list, so name the cantrips to choose from (cantripsFrom) or a class list (cantripClass).`);
    }
    return out;
  }

  /**
   * An optional class feature (OPTION above): a player turns it on for their character, on top of the class's own
   * features. It can replace some of them. Everything but the text is optional.
   */
  function cleanClassOption(s, label) {
    if (!isObject(s)) fail(`${label || 'An optional class feature'} can’t be read.`);
    const name = nameOf(s.name, label ? `${label}: the name` : 'The name');
    const className = nameOf(s.class, `${name}: the class`);
    const cls = classOf(className); // null: a pack class (checked when packs are read: rebuild)
    const level = int(s.level === undefined ? 1 : s.level, 1, 20, `${name}: the class level`);
    const out = { class: className, name, level, summary: text(s.summary, `${name}: what it does`, MAX.text) };
    const replaces = namesOf(s.replaces, `${name}: a feature it replaces`, 5);
    if (replaces.length) out.replaces = replaces;
    // Only for characters with this subclass (an option for a subclass's feature).
    if (s.subclass) out.subclass = nameOf(s.subclass, `${name}: the subclass`);
    const features = byLevel(s.features, level, `${name}: later parts`, (x, where) => {
      if (!isObject(x)) fail(`${where}: a part can’t be read.`);
      const n = nameOf(x.name, `${where}: the name of a part`);
      return { name: n, summary: text(x.summary, `${name}: the text of ${n}`, MAX.text) };
    });
    if (Object.keys(features).length) out.features = features;
    // A table of its own, like a subclass's: uses can count from a column (once at 2nd level, twice at 6th).
    const columns = columnsOf(s.columns, name, 'feature’s table');
    if (columns.length) out.columns = columns;
    const resources = usesList(s.resources, name, (r, n) => ({ from: int(r.from === undefined ? level : r.from, level, 20, `${n}: the level`) }), columns);
    if (resources.length) out.resources = resources;
    const attacks = attacksOf(s.attacks, name, level, columns);
    if (attacks.length) out.attacks = attacks;
    const powers = powersOf(s.powers, name, level);
    if (powers.length) out.powers = powers;
    const companions = companionsOf(s.companions, name, level);
    if (companions.length) out.companions = companions;
    const extraDamage = extraDamageOf(s.extraDamage, name, level, columns);
    if (extraDamage.length) out.extraDamage = extraDamage;
    const speeds = speedsOf(s.speeds, name, level);
    if (speeds.length) out.speeds = speeds;
    const extra = namesOf(s.spellList, `${name}: a spell for the class’s list`, 100);
    const spellsAt = byLevel(s.spellsAt, level, `${name}: spells it gives`, (x, where) => nameOf(x, `${where}: a spell name`));
    if ((extra.length || Object.keys(spellsAt).length) && cls && !cls.casting) fail(`${name}: ${className}s don’t cast spells, so leave out the spells.`);
    if (extra.length) out.spellList = extra;
    if (Object.keys(spellsAt).length) out.spellsAt = spellsAt;
    // Picks: how many at which class level ({ 3: 1, 10: 1 }); a number alone is at the feature's level.
    const pick = {};
    if (s.pick !== undefined && s.pick !== null) {
      if (!isObject(s.pick)) fail(`${name}: the picks can’t be read.`);
      Object.keys(OPTION_PICKS).filter((k) => s.pick[k]).forEach((k) => {
        const v = s.pick[k];
        const counts = isObject(v) ? numbersByLevel(v, `${name}: the ${k} to pick`, 0, 10) : { [level]: int(v, 1, 10, `${name}: the number of ${k} to pick`) };
        Object.keys(counts).forEach((l) => { if (Number(l) < level) fail(`${name}: the ${k} to pick at level ${l}: the level is ${level} or higher.`); if (!counts[l]) delete counts[l]; });
        if (Object.keys(counts).length) pick[k] = counts;
      });
    }
    if (Object.keys(pick).length) out.pick = pick;
    if (pick.skills) {
      if (s.classSkills) out.classSkills = true;
      else {
        const only = known(s.skillsFrom, SKILLS, `${name}: the skills to choose from`);
        if (only.length) out.skillsFrom = only;
      }
    }
    const mods = listOf(s.modifiers, `${name}: bonuses`, 20).map((m) => ({ ...modifiersOf([m], name)[0], level: int(isObject(m) && m.level !== undefined ? m.level : level, level, 20, `${name}: the level of a bonus`) }));
    if (mods.length) out.modifiers = mods;
    return out;
  }

  /** The class table: [{ label, values: { 1: 'd4', 5: 'd6' } }]. A value lasts until the next one. */
  function columnsOf(v, name, what = 'class table') {
    const list = listOf(v, `${name}: the ${what}`, 8).map((c) => {
      if (!isObject(c)) fail(`${name}: a column of the ${what} can’t be read.`);
      const label = nameOf(c.label, `${name}: the name of a column`);
      if (!isObject(c.values)) fail(`${name}: the ${label} column needs values by level.`);
      const values = {};
      Object.keys(c.values).forEach((k) => {
        if (!/^\d+$/.test(k) || Number(k) < 1 || Number(k) > 20) fail(`${name}: ${label}: “${k}” isn’t a level from 1 to 20.`);
        const x = c.values[k];
        values[Number(k)] = text(typeof x === 'number' && Number.isInteger(x) ? String(x) : x, `${name}: ${label} at level ${k}`, 12);
        if (/[,;]/.test(values[Number(k)])) fail(`${name}: ${label} at level ${k}: leave out commas.`);
      });
      if (!Object.keys(values).length) fail(`${name}: the ${label} column needs at least one value.`);
      return { label, values };
    });
    const twice = list.find((c, i) => list.findIndex((x) => same(x.label, c.label)) !== i);
    if (twice) fail(`${name}: two columns are called ${twice.label}.`);
    return list;
  }

  function cleanClass(s, label) {
    if (!isObject(s)) fail(`${label || 'A class'} can’t be read.`);
    const name = nameOf(s.name, label ? `${label}: the name` : 'The name');
    if (name in Object.prototype) fail(`${name}: choose another name.`);
    const weaponIds = WASD.WEAPONS.map((w) => w.id);
    const saves = known(s.saves, ABILITIES, `${name}: saving throws`);
    if (!saves.length) fail(`${name}: choose at least one saving throw.`);
    if (!isObject(s.skills)) fail(`${name}: choose how many skills the class gives.`);
    const skills = s.skills;
    const skillFrom = known(skills.from, SKILLS, `${name}: class skills`);
    const skillCount = int(skills.count, 1, 8, `${name}: how many skills`);
    if (skillFrom.length && skillCount > skillFrom.length) fail(`${name}: there are only ${skillFrom.length} skills to choose ${skillCount} from.`);
    if (!isObject(s.start)) fail(`${name}: choose a starting weapon.`);
    const start = { weapon: oneOf(s.start.weapon, weaponIds, `${name}: the starting weapon`) };
    if (s.start.armor) start.armor = oneOf(s.start.armor, WASD.ARMOR.filter((a) => a.cat !== 'shield').map((a) => a.id), `${name}: the starting armor`);
    const asi = s.asi === undefined ? DEFAULT_ASI.slice() : listOf(s.asi, `${name}: Ability Score Improvement levels`, 20)
      .map((x) => int(x, 1, 20, `${name}: an Ability Score Improvement level`)).filter((x, i, all) => all.indexOf(x) === i).sort((a, b) => a - b);
    let subclass = null;
    if (s.subclass) {
      if (!isObject(s.subclass)) fail(`${name}: the subclass can’t be read.`);
      subclass = { level: int(s.subclass.level, 1, 20, `${name}: the subclass level`), title: nameOf(s.subclass.title, `${name}: what its subclasses are called`) };
    }
    let fightingStyle = null;
    if (s.fightingStyle) {
      if (!isObject(s.fightingStyle)) fail(`${name}: the fighting style can’t be read.`);
      const options = known(s.fightingStyle.options, Object.keys(SRD_STYLES), `${name}: fighting styles`);
      if (!options.length) fail(`${name}: choose the fighting styles it can pick from.`);
      fightingStyle = { from: int(s.fightingStyle.from, 1, 20, `${name}: the fighting style level`), options };
    }
    const columns = columnsOf(s.columns, name);
    const mc = s.multiclass === undefined ? {} : s.multiclass;
    if (!isObject(mc)) fail(`${name}: the multiclassing rules can’t be read.`);
    const needs = listOf(mc.needs, `${name}: multiclassing prerequisites`, 6).map((g) => known(g, ABILITIES, `${name}: a multiclassing prerequisite`)).filter((g) => g.length);
    const out = filled({
      name, blurb: text(s.blurb, `${name}: the description`, 300, true),
      hitDie: oneOf(s.hitDie, HIT_DICE, `${name}: the hit die`), saves,
      primary: known(s.primary, ABILITIES, `${name}: the most important abilities`),
      armorProf: known(s.armorProf, ARMOR, `${name}: armor`), weaponProf: known(s.weaponProf, [...WEAPONS, ...weaponIds], `${name}: weapons`),
      tools: namesOf(s.tools, `${name}: a tool`), skills: { count: skillCount, ...(skillFrom.length ? { from: skillFrom } : {}) },
      start, subclass, fightingStyle,
      features: byLevel(s.features, 1, `${name}: features`, (x, where) => {
        if (!isObject(x)) fail(`${where}: a feature can’t be read.`);
        const n = nameOf(x.name, `${where}: a feature name`);
        return { name: n, summary: text(x.summary, `${name}: the text of ${n}`, MAX.text) };
      }),
      columns, resources: usesList(s.resources, name, (r, n) => (r.from ? { from: int(r.from, 1, 20, `${n}: the level`) } : {}), columns),
      listPicks: listPicksOf(s.listPicks, name, 1),
      casting: s.casting ? cleanCasting(s.casting, name, 1) : null,
      ...artificeOf(s, name, 1),
      ...classRulesOf(s, name, columns),
      multiclass: filled({
        needs, armorProf: known(mc.armorProf, ARMOR, `${name}: multiclassing armor`), weaponProf: known(mc.weaponProf, [...WEAPONS, ...weaponIds], `${name}: multiclassing weapons`),
        tools: namesOf(mc.tools, `${name}: a multiclassing tool`), skills: mc.skills ? int(mc.skills, 1, 4, `${name}: multiclassing skills`) : 0,
      }),
    });
    out.asi = asi; // kept when empty: no Ability Score Improvements (left out of a file, it means the usual levels)
    return out;
  }

  /**
   * The free rules' class rules a pack class can have too (CLASS RULES in the comment at the top), applied the same way
   * in js/rules.js: an AC without armor (Unarmored Defense), speed by level (Unarmored Movement, from a column), a bonus
   * to the character's saves from a level (Aura of Protection) and attack rows (a martial art's unarmed strike).
   */
  function classRulesOf(s, name, columns) {
    const out = {};
    if (s.unarmored !== undefined && s.unarmored !== null) {
      if (!isObject(s.unarmored)) fail(`${name}: the AC without armor can’t be read.`);
      out.unarmored = filled({ base: int(s.unarmored.base, 10, 20, `${name}: the AC without armor`), add: known(s.unarmored.add, ABILITIES, `${name}: the abilities added to the AC without armor`), noShield: !!s.unarmored.noShield });
    }
    if (s.speedBonus !== undefined && s.speedBonus !== null) {
      if (!isObject(s.speedBonus)) fail(`${name}: the speed bonus can’t be read.`);
      const col = (columns || []).find((c) => same(c.label, s.speedBonus.column));
      if (!col) fail(`${name}: the speed bonus needs a column of the class table with the feet by level.`);
      if (Object.values(col.values).some((v) => !/^\+?\d+/.test(String(v).replace(/^—$/, '0')))) fail(`${name}: the ${col.label} column should be feet, like 10 or +10 ft.`);
      out.speedBonus = { column: col.label, needs: oneOf(s.speedBonus.needs || 'noArmor', ['noArmor', 'noHeavyArmor'], `${name}: when the speed bonus counts (noArmor or noHeavyArmor)`),
        name: nameOf(s.speedBonus.name || col.label, `${name}: the speed bonus’s name`) };
    }
    if (s.saveAura !== undefined && s.saveAura !== null) {
      if (!isObject(s.saveAura)) fail(`${name}: the bonus to saves can’t be read.`);
      out.saveAura = { level: int(s.saveAura.level, 1, 20, `${name}: the level of the bonus to saves`), ability: oneOf(s.saveAura.ability, ABILITIES, `${name}: the ability of the bonus to saves`), min: int(s.saveAura.min === undefined ? 1 : s.saveAura.min, 0, 5, `${name}: the least bonus to saves`) };
    }
    const attacks = attacksOf(s.attacks, name, 1, columns);
    if (attacks.length) out.attacks = attacks;
    return out;
  }

  function cleanRoll(r, name) {
    if (r === undefined || r === null) return null;
    if (!isObject(r)) fail(`${name}: the rolls can’t be read.`);
    const out = {};
    const bonus = (x) => (x.bonus ? { bonus: int(x.bonus, 1, 200, `${name}: the bonus`) } : {});
    if (r.attack) out.attack = oneOf(r.attack, ['melee', 'ranged'], `${name}: the attack`);
    if (r.save) out.save = oneOf(r.save, ABILITIES, `${name}: the saving throw`);
    const damage = listOf(r.damage, `${name}: damage`, 5).map((p) => {
      if (!isObject(p)) fail(`${name}: the damage can’t be read.`);
      return { dice: diceOf(p.dice, `${name}: the damage dice`), type: oneOf(p.type, DAMAGE, `${name}: the damage type`), ...bonus(p), ...(p.addMod ? { addMod: true } : {}) };
    });
    if (damage.length) out.damage = damage;
    if (r.heal) out.heal = { dice: diceOf(r.heal.dice, `${name}: the healing dice`), ...bonus(r.heal), ...(r.heal.addMod ? { addMod: true } : {}) };
    if (r.upcast) {
      out.upcast = diceOf(r.upcast, `${name}: the extra dice for a higher slot`);
      const base = damage[0] || out.heal;
      if (!base) fail(`${name}: extra dice for a higher slot need damage or healing dice.`);
      // The cast code adds dice to the first roll, so they have to be the same size.
      [damage[0], out.heal].filter(Boolean).forEach((x) => { if (x.dice.split('d')[1] !== out.upcast.split('d')[1]) fail(`${name}: the extra dice for a higher slot have to be d${x.dice.split('d')[1]}s, like the spell’s own dice.`); });
      if (r.upcastEvery) out.upcastEvery = int(r.upcastEvery, 1, 4, `${name}: slot levels for each extra die`);
    }
    if (r.cantripScale) out.cantripScale = true;
    if (r.note) out.note = text(r.note, `${name}: the roll note`, 500);
    return Object.keys(out).length ? out : null;
  }

  function cleanSpell(s, label) {
    if (!isObject(s)) fail(`${label || 'A spell'} can’t be read.`);
    const name = nameOf(s.name, label ? `${label}: the name` : 'The name');
    // A class the app doesn't know is kept as text: nobody can pick the spell for it, and nothing breaks.
    const classes = listOf(s.classes, `${name}: classes`, 30).map((x) => nameOf(x, `${name}: a class name`));
    if (!classes.length) fail(`${name}: choose at least one class.`);
    const paragraphs = (typeof s.text === 'string' ? s.text.split(/\n\s*\n/) : listOf(s.text, `${name}: the text`, 60)).map((p) => text(p, `${name}: the text`, MAX.text));
    if (!paragraphs.length) fail(`${name}: the text is missing.`);
    const roll = cleanRoll(s.roll, name);
    const higher = text(s.higher, `${name}: At Higher Levels`, 2000, true);
    return {
      name, level: int(s.level, 0, 9, `${name}: the spell level`), school: oneOf(s.school, SCHOOLS, `${name}: the school`), ritual: !!s.ritual,
      castingTime: text(s.castingTime, `${name}: the casting time`, MAX.line), range: text(s.range, `${name}: the range`, MAX.line),
      components: text(s.components, `${name}: the components`, 400), duration: text(s.duration, `${name}: the duration`, MAX.line),
      concentration: !!s.concentration, classes, text: paragraphs, ...(higher ? { higher } : {}), ...(roll ? { roll } : {}),
    };
  }

  /** A feat's medium armor rule: { maxDex: 3 } (Dexterity added to AC, instead of 2), { stealth: true } (no disadvantage). */
  function mediumArmorOf(v, name) {
    if (v === undefined || v === null || v === false) return null;
    if (!isObject(v)) fail(`${name}: the medium armor rule can’t be read.`);
    const out = {};
    if (v.maxDex !== undefined && v.maxDex !== null && v.maxDex !== '') out.maxDex = int(v.maxDex, 3, 5, `${name}: the Dexterity added to AC in medium armor`);
    if (v.stealth) out.stealth = true;
    return Object.keys(out).length ? out : null;
  }
  /** A feat's trade of to hit for damage: { weapons: 'heavy' (melee attacks with heavy weapons) | 'ranged', hit: -5, damage: 10 }. */
  function powerAttackOf(v, name) {
    if (!isObject(v)) fail(`${name}: the trade of to hit for damage can’t be read.`);
    return {
      weapons: oneOf(v.weapons, ['heavy', 'ranged'], `${name}: the weapons for the trade of to hit for damage`),
      hit: int(v.hit, -10, -1, `${name}: the to hit penalty`), damage: int(v.damage, 1, 20, `${name}: the damage bonus`),
    };
  }
  /**
   * What a feat's spells cost: [{ spell, counter, cost, perLevel, to }]. The spell and the counter are the feat's own.
   * cost 0: at will. perLevel: that many more for each level above the spell's own, up to level `to`.
   */
  function spellCostsOf(v, name, spells, resources) {
    const list = listOf(v, `${name}: what its spells cost`, 20).map((x) => {
      if (!isObject(x)) fail(`${name}: what a spell costs can’t be read.`);
      const said = nameOf(x.spell, `${name}: the spell that has a cost`);
      const spell = spells.find((n) => same(n, said));
      if (!spell) fail(`${name}: ${said} has a cost, but the feat doesn’t give that spell.`);
      const cost = int(x.cost, 0, 99, `${name}: what ${spell} costs`);
      if (!cost) return { spell, cost };
      const counter = resources.find((r) => same(r.name, x.counter || ''));
      if (!counter) fail(`${name}: ${spell} needs the name of the limited use it spends, one this feat has.`);
      return { spell, counter: counter.name, cost, ...(x.perLevel ? { perLevel: int(x.perLevel, 1, 20, `${name}: what each higher level of ${spell} costs`), to: int(x.to, 1, 9, `${name}: the highest level ${spell} can be cast at`) } : {}) };
    });
    if (list.some((x, i) => list.findIndex((y) => y.spell === x.spell) !== i)) fail(`${name}: a spell has two costs.`);
    return list;
  }

  /** Forms a feat lets you change into (js/transform.js). */
  function formsOf(v, name) {
    const list = listOf(v, `${name}: forms`, 10).map((x) => {
      if (!isObject(x)) fail(`${name}: a form can’t be read.`);
      const n = nameOf(x.name, `${name}: the name of a form`);
      const beast = x.beast ? WASD.BEASTS.find((b) => same(b.name, x.beast)) : null;
      if (x.beast && !beast) fail(`${n}: there is no beast called “${String(x.beast).slice(0, 40)}” in the free rules.`);
      const attacks = listOf(x.attacks, `${n}: natural weapons`, 6).map((a) => {
        if (!isObject(a)) fail(`${n}: a natural weapon can’t be read.`);
        const w = nameOf(a.name, `${n}: the name of a natural weapon`);
        const ability = known(a.ability ? [].concat(a.ability) : [], ABILITIES, `${w}: the ability`);
        if (!ability.length) fail(`${w}: choose the ability it uses.`);
        return filled({ name: w, ability, dice: diceOf(a.dice, `${w}: the damage dice`), type: oneOf(a.type, DAMAGE, `${w}: the damage type`), ranged: !!a.ranged, range: text(a.range, `${w}: the range`, 40, true), note: text(a.note, `${w}: the note`, 200, true) });
      });
      if (attacks.some((a, i) => attacks.findIndex((y) => same(y.name, a.name)) !== i)) fail(`${n}: two natural weapons have the same name.`);
      return filled({
        name: n, text: text(x.text, `${n}: the text`, MAX.text, true), beast: beast ? beast.name : '', modifiers: modifiersOf(x.modifiers, n), ac: x.ac ? int(x.ac, 1, 30, `${n}: the Armor Class`) : null,
        speeds: speedsOf(x.speeds, n, null), attacks, noSpells: !!x.noSpells, regain: x.regain ? int(x.regain, 1, 50, `${n}: the hit points it gives back`) : null, exhaustion: x.exhaustion ? int(x.exhaustion, 1, 5, `${n}: the levels of exhaustion`) : null,
      });
    });
    const twice = list.find((x, i) => list.findIndex((y) => same(y.name, x.name)) !== i);
    if (twice) fail(`${name}: two forms are called ${twice.name}.`);
    return list;
  }
  function cleanFeat(s, label) {
    if (!isObject(s)) fail(`${label || 'A feat'} can’t be read.`);
    const name = nameOf(s.name, label ? `${label}: the name` : 'The name');
    const needs = {};
    if (s.prerequisite !== undefined && !isObject(s.prerequisite)) fail(`${name}: the prerequisite can’t be read.`);
    Object.keys(s.prerequisite || {}).forEach((k) => { needs[oneOf(k, ABILITIES, `${name}: the prerequisite`)] = int(s.prerequisite[k], 1, 30, `${name}: the prerequisite`); });
    let raise = null;
    if (s.raise) {
      const from = known(s.raise.from, ABILITIES, `${name}: the ability score`);
      if (!from.length) fail(`${name}: choose which ability score goes up.`);
      raise = { from, by: int(s.raise.by, 1, 2, `${name}: the ability score increase`), ...(s.raise.save ? { save: true } : {}) };
    }
    const spells = namesOf(s.spells, `${name}: a spell name`);
    const pick = picksOf(s.pick, FEAT_PICKS, name);
    const casts = spells.length || pick.cantrips || pick.spells;
    // addsTo: the name of a counter from another source (a subclass's Superiority Dice) these uses join, when the character has it.
    const resources = usesList(s.resources, name, (r, n) => (r.addsTo ? { addsTo: nameOf(r.addsTo, `${n}: the counter it adds to`) } : {}));
    return filled({
      name, summary: text(s.summary, `${name}: the text`, MAX.text), prerequisite: needs, prerequisiteAny: !!s.prerequisiteAny && Object.keys(needs).length > 1,
      prerequisiteCasts: !!s.prerequisiteCasts, prerequisiteClassCasting: !!s.prerequisiteClassCasting, prerequisiteArmor: s.prerequisiteArmor ? oneOf(s.prerequisiteArmor, ['light', 'medium', 'heavy'], `${name}: the armor it needs`) : '',
      prerequisiteRace: namesOf(s.prerequisiteRace, `${name}: a race it needs`, 6),             // a race or subrace name, any one
      prerequisiteSize: s.prerequisiteSize ? oneOf(s.prerequisiteSize, ['small'], `${name}: the size it needs`) : '',   // or a Small race
      prerequisiteLevel: s.prerequisiteLevel ? int(s.prerequisiteLevel, 1, 20, `${name}: the level it needs`) : null, prerequisiteFeats: namesOf(s.prerequisiteFeats, `${name}: a feat it needs`, 6),
      pair: s.pair ? nameOf(s.pair, `${name}: the group it can be paired in`) : '',
      prerequisiteText: text(s.prerequisiteText, `${name}: the prerequisite`, MAX.line, true), repeatable: !!s.repeatable,
      raise, modifiers: modifiersOf(s.modifiers, name), speeds: speedsOf(s.speeds, name, null), armorProf: known(s.armorProf, ARMOR, `${name}: armor`), weaponProf: known(s.weaponProf, WEAPONS, `${name}: weapons`),
      skills: known(s.skills, SKILLS, `${name}: skills`), saves: known(s.saves, ABILITIES, `${name}: saving throws`),
      tools: namesOf(s.tools, `${name}: a tool`), languages: namesOf(s.languages, `${name}: a language`), pick,
      resources,
      mediumArmor: mediumArmorOf(s.mediumArmor, name),
      unarmedDie: s.unarmedDie ? oneOf(s.unarmedDie, ['d4', 'd6', 'd8', 'd10'], `${name}: the unarmed strike die`) : '', unarmedDex: !!s.unarmedDie && !!s.unarmedDex, forms: formsOf(s.forms, name),
      powerAttack: s.powerAttack ? powerAttackOf(s.powerAttack, name) : null,
      spells, spellAbility: casts ? oneOf(s.spellAbility, ABILITIES, `${name}: the spellcasting ability`) : '', spellSlots: !!casts && !!s.spellSlots,
      spellCosts: spellCostsOf(s.spellCosts, name, spells, resources),
      powers: powersOf(s.powers, name, 1).map(({ level, ...p }) => p),
      // Any class name: a pack class's list works once its pack is on (the Content packs page says when it isn't).
      spellClass: (pick.cantrips || pick.spells) && s.spellClass ? nameOf(s.spellClass, `${name}: the class list for the spells`) : '',
      cantripsAttack: !!pick.cantrips && !!s.cantripsAttack,
      listPicks: listPicksOf(s.listPicks, name, null),
    });
  }

  function cleanBackground(s, label) {
    if (!isObject(s)) fail(`${label || 'A background'} can’t be read.`);
    const name = nameOf(s.name, label ? `${label}: the name` : 'The name');
    if (s.feature && !isObject(s.feature)) fail(`${name}: the feature can’t be read.`);
    const tables = {};
    ['personality', 'ideal', 'bond', 'flaw'].forEach((k) => {
      const list = listOf((isObject(s.characteristics) ? s.characteristics : {})[k], `${name}: the ${k} table`, 20).map((x) => text(x, `${name}: the ${k} table`, 500));
      if (list.length) tables[k] = list;
    });
    const pick = picksOf(s.pick, BACKGROUND_PICKS, name);
    const skills = known(s.skills, SKILLS, `${name}: skills`);
    const skillsFrom = pick.skills ? known(s.skillsFrom, SKILLS, `${name}: the skills to choose from`) : [];
    if (skillsFrom.length && skillsFrom.filter((n) => !skills.includes(n)).length < pick.skills) fail(`${name}: give at least ${pick.skills} ${pick.skills === 1 ? 'skill' : 'skills'} to choose from.`);
    return filled({
      name, blurb: text(s.blurb, `${name}: the description`, 300, true), skills,
      tools: namesOf(s.tools, `${name}: a tool`), languages: namesOf(s.languages, `${name}: a language`), pick, skillsFrom,
      feature: s.feature ? { name: nameOf(s.feature.name, `${name}: the feature’s name`), summary: text(s.feature.summary, `${name}: the feature’s text`, MAX.text) } : null,
      equipment: namesOf(s.equipment, `${name}: an item`, 40),
      consumables: listOf(s.consumables, `${name}: items`, 40).map((x) => {
        if (!isObject(x)) fail(`${name}: an item can’t be read.`);
        return { name: nameOf(x.name, `${name}: an item`), qty: int(x.qty, 1, 999, `${name}: how many`) };
      }),
      gold: s.gold ? int(s.gold, 0, 10000, `${name}: the gold`) : 0, characteristics: tables,
    });
  }

  function cleanWeapon(w, name) {
    if (!isObject(w)) fail(`${name}: the weapon’s numbers can’t be read.`);
    const props = known(w.props, Object.keys(WASD.WEAPON_PROPS).filter((p) => p !== 'special'), `${name}: the properties`);
    const far = w.kind === 'ranged' || props.includes('thrown');
    if (far && !/^\d{1,4}(\/\d{1,4})?$/.test(w.range || '')) fail(`${name}: the range should look like 20/60.`);
    return {
      cat: oneOf(w.cat, WEAPONS, `${name}: the category`), kind: oneOf(w.kind, ['melee', 'ranged'], `${name}: melee or ranged`),
      dice: diceOf(w.dice, `${name}: the damage dice`), type: oneOf(w.type, DAMAGE, `${name}: the damage type`), props,
      ...(far ? { range: w.range } : {}), ...(props.includes('versatile') ? { versatile: diceOf(w.versatile, `${name}: the two-handed damage`) } : {}),
    };
  }
  function cleanArmor(a, name) {
    if (!isObject(a)) fail(`${name}: the armor’s numbers can’t be read.`);
    const cat = oneOf(a.cat, ['light', 'medium', 'heavy'], `${name}: the kind of armor`);
    return { cat, base: int(a.base, 10, 25, `${name}: the Armor Class`), maxDex: { light: null, medium: 2, heavy: 0 }[cat], ...(a.str ? { str: int(a.str, 1, 30, `${name}: the Strength needed`) } : {}), ...(a.stealth ? { stealth: true } : {}) };
  }
  function cleanItem(s, label) {
    if (!isObject(s)) fail(`${label || 'An item'} can’t be read.`);
    const name = nameOf(s.name, label ? `${label}: the name` : 'The name');
    const kind = oneOf(s.kind, ITEM_KINDS, `${name}: the kind of item`);
    const table = kind === 'weapon' ? WASD.WEAPONS : kind === 'armor' ? WASD.ARMOR.filter((a) => a.cat !== 'shield') : null;
    const out = { name, kind };
    if (table && s.stats) out.stats = (kind === 'weapon' ? cleanWeapon : cleanArmor)(s.stats, name);
    else if (table && s.bases !== undefined && s.bases !== null) {
      // Any of these (or 'any'): the player picks one when the item is added to a character (js/items.js).
      out.bases = s.bases === 'any' ? 'any' : known(s.bases, table.map((x) => x.id), `${name}: a ${kind} it can be`);
      if (out.bases !== 'any' && out.bases.length < 2) fail(`${name}: give two or more ${kind === 'weapon' ? 'weapons' : 'kinds of armor'} it can be, or any.`);
    } else if (table) out.base = oneOf(s.base, table.map((x) => x.id), `${name}: the ${kind} it is based on`);
    const { weight } = s;
    if (weight !== undefined && !(Number.isFinite(weight) && weight >= 0 && weight <= 9999)) fail(`${name}: the weight should be a number from 0 to 9999.`);
    if (s.charges && !isObject(s.charges)) fail(`${name}: the charges can’t be read.`);
    Object.assign(out, filled({
      text: text(s.text, `${name}: the description`, MAX.text, true),
      modifiers: kind === 'gear' ? [] : modifiersOf(s.modifiers, name), // only what you equip can change your numbers
      extra: kind === 'weapon' ? listOf(s.extra, `${name}: extra damage`, 3).map((d) => {
        if (!isObject(d)) fail(`${name}: the extra damage can’t be read.`);
        return { dice: diceOf(d.dice, `${name}: the extra damage`), type: oneOf(d.type, DAMAGE, `${name}: the extra damage type`) };
      }) : [],
      attunement: !!s.attunement, consumable: kind === 'gear' && !!s.consumable,
      charges: s.charges ? { max: int(s.charges.max, 1, 99, `${name}: the charges`), recharge: oneOf(s.charges.recharge, ['long', 'short', 'none'], `${name}: when charges come back`) } : null,
    }));
    if (weight !== undefined) out.weight = weight;
    return out;
  }

  /** What a race and a subrace can both have. */
  function racePart(s, name) {
    if (s.bonuses !== undefined && !isObject(s.bonuses)) fail(`${name}: the ability score increases can’t be read.`);
    const bonuses = {};
    Object.keys(s.bonuses || {}).forEach((k) => {
      const v = int(s.bonuses[oneOf(k, ABILITIES, `${name}: an ability score increase`)], -4, 4, `${name}: the ${WASD.rules.abilityName(k)} increase`);
      if (v) bonuses[k] = v;
    });
    const modifiers = modifiersOf(s.modifiers, name);
    const score = modifiers.find((m) => ABILITIES.includes(m.stat));
    if (score) fail(`${name}: put the ${WASD.rules.abilityName(score.stat)} change in the ability score increases, not in the bonuses.`);
    if (s.unarmored && !isObject(s.unarmored)) fail(`${name}: the natural armor can’t be read.`);
    const features = listOf(s.features, `${name}: traits`, 30).map((x) => {
      if (!isObject(x)) fail(`${name}: a trait can’t be read.`);
      const n = nameOf(x.name, `${name}: a trait name`);
      return { name: n, summary: text(x.summary, `${name}: the text of ${n}`, MAX.text) };
    });
    const pick = picksOf(s.pick, RACE_PICKS, name);
    const cantrips = namesOf(s.cantrips, `${name}: a cantrip`, 10);
    const spellsAt = byLevel(s.spellsAt, 1, `${name}: spells`, (x, where) => nameOf(x, `${where}: a spell name`), 'character level');
    const casts = cantrips.length || Object.keys(spellsAt).length || pick.cantrips;
    return {
      blurb: text(s.blurb, `${name}: the description`, 300, true), bonuses, modifiers,
      skills: known(s.skills, SKILLS, `${name}: skills`), languages: namesOf(s.languages, `${name}: a language`), tools: namesOf(s.tools, `${name}: a tool`),
      armorProf: known(s.armorProf, ARMOR, `${name}: armor`), weaponProf: known(s.weaponProf, [...WEAPONS, ...WASD.WEAPONS.map((w) => w.id)], `${name}: weapons`),
      pick, cantripClass: pick.cantrips && s.cantripClass ? oneOf(s.cantripClass, Object.keys(WASD.classData), `${name}: the class list for cantrips`) : '',
      heavyArmorNoSlow: !!s.heavyArmorNoSlow, feat: !!s.feat,
      unarmored: s.unarmored ? { base: int(s.unarmored.base, 10, 20, `${name}: the natural armor’s Armor Class`), dex: !!s.unarmored.dex } : null,
      features, resources: usesList(s.resources, name, (r, n) => (r.from ? { from: int(r.from, 1, 20, `${n}: the level`) } : {})),
      // One ability, or two or three for the player to choose from (a choice group, raceAbility-<race>).
      cantrips, spellsAt, spellAbility: !casts ? '' : Array.isArray(s.spellAbility) ? (() => { const l = known(s.spellAbility, ABILITIES, `${name}: a spellcasting ability to choose from`); if (l.length < 2) fail(`${name}: give two or three spellcasting abilities to choose from, or one.`); return l; })()
        : oneOf(s.spellAbility, ABILITIES, `${name}: the spellcasting ability`),
      listPicks: listPicksOf(s.listPicks, name, 1),
      speeds: speedsOf(s.speeds, name, 1),
      // The skills to pick from (none: any), on the Race step of New character.
      skillsFrom: pick.skills ? known(s.skillsFrom, SKILLS, `${name}: the skills to choose from`) : [],
    };
  }
  function cleanRace(s, label) {
    if (!isObject(s)) fail(`${label || 'A race'} can’t be read.`);
    const name = nameOf(s.name, label ? `${label}: the name` : 'The name');
    const part = racePart(s, name);
    let picks = null;
    if (s.abilityPicks) {
      if (!isObject(s.abilityPicks)) fail(`${name}: the ability scores the player chooses can’t be read.`);
      // spread: +2 to one score and +1 to another, or +1 to three (the player chooses which way).
      if (s.abilityPicks.spread) picks = { spread: true };
      else picks = { count: int(s.abilityPicks.count, 1, 6, `${name}: how many ability scores the player chooses`), by: int(s.abilityPicks.by, 1, 2, `${name}: how much they go up`), ...(s.abilityPicks.others ? { others: true } : {}) };
      if (picks.others && picks.count && picks.count > 6 - Object.keys(part.bonuses).length) fail(`${name}: there aren’t ${picks.count} other ability scores to choose.`);
    }
    return filled({ name, size: s.size === undefined || s.size === 'medium' ? '' : oneOf(s.size, ['medium', 'small'], `${name}: the size`), speed: int(s.speed, 5, 120, `${name}: the speed`), abilityPicks: picks, ...part });
  }
  function cleanSubrace(s, label) {
    if (!isObject(s)) fail(`${label || 'A subrace'} can’t be read.`);
    const name = nameOf(s.name, label ? `${label}: the name` : 'The name');
    const race = nameOf(s.race, `${name}: the race`);
    const part = racePart(s, name);
    return filled({ race, name, speed: s.speed ? int(s.speed, 5, 120, `${name}: the speed`) : undefined, ...part });
  }

  // ---------- Conditions: the player's own, next to the free rules' (CONDITION in the comment at the top) ----------

  const ROLL_EFFECT = ['adv', 'dis'];
  /** What a condition (or one level of it) does: rolls, speed and bonuses. */
  function conditionEffects(x, name) {
    const out = {};
    if (x.attack) out.attack = oneOf(x.attack, ROLL_EFFECT, `${name}: attack rolls (adv or dis)`);
    if (x.check) out.check = oneOf(x.check, ROLL_EFFECT, `${name}: ability checks (adv or dis)`);
    ['saveAdv', 'saveDis', 'saveFail'].forEach((k) => {
      const list = known(x[k], ABILITIES, `${name}: saving throws`);
      if (list.length) out[k] = list;
    });
    if (x.speed !== undefined && x.speed !== null && x.speed !== '') {
      out.speed = x.speed === 'zero' || x.speed === 'half' ? x.speed : int(x.speed, 5, 120, `${name}: feet less speed (or zero or half)`);
    }
    const modifiers = listOf(x.modifiers, `${name}: bonuses`, 6).map((m) => {
      if (!isObject(m)) fail(`${name}: a bonus can’t be read.`);
      const stat = oneOf(m.stat, STATS.filter((k) => !ABILITIES.includes(k)), `${name}: a bonus`);
      const most = stat === 'speed' || stat === 'hp' ? 200 : 20;
      const value = int(m.value, -most, most, `${name}: ${WASD.rules.STAT_LABELS[stat]}`);
      if (!value) fail(`${name}: ${WASD.rules.STAT_LABELS[stat]} should be more or less than 0.`);
      return { stat, value };
    });
    if (modifiers.length) out.modifiers = modifiers;
    return out;
  }
  function cleanCondition(s, label) {
    if (!isObject(s)) fail(`${label || 'A condition'} can’t be read.`);
    const name = nameOf(s.name, label ? `${label}: the name` : 'The name');
    if ((WASD.rules.CONDITIONS || []).some((c) => same(c.name, name)) || same(name, 'Exhaustion')) fail(`${name}: the free rules already have this condition. Choose another name.`);
    const out = { name, summary: text(s.summary, `${name}: what it does`, MAX.text), ...conditionEffects(s, name) };
    // Levels after the first, like exhaustion: each adds its effects to the ones before (level 2 is the first in the list).
    const levels = listOf(s.levels, `${name}: levels`, 9).map((x, i) => {
      if (!isObject(x)) fail(`${name}: level ${i + 2} can’t be read.`);
      return filled({ summary: text(x.summary, `${name}: what level ${i + 2} does`, MAX.line, true), ...conditionEffects(x, `${name} level ${i + 2}`) });
    });
    if (levels.length) out.levels = levels;
    if (s.duration !== undefined && s.duration !== null) {
      if (!isObject(s.duration)) fail(`${name}: how long it lasts can’t be read.`);
      out.duration = { amount: int(s.duration.amount, 1, 600, `${name}: how long it lasts`), unit: oneOf(s.duration.unit, ['rounds', 'minutes', 'hours'], `${name}: rounds, minutes or hours`) };
    }
    if (s.ends) out.ends = oneOf(s.ends, ['short', 'long'], `${name}: the rest that ends it (short or long)`);
    return out;
  }

  function cleanList(s, label) {
    if (!isObject(s)) fail(`${label || 'An option list'} can’t be read.`);
    const name = nameOf(s.name, label ? `${label}: the name` : 'The name');
    if (Object.keys(SRD_LISTS).some((n) => same(n, name)) || Object.keys(ADDABLE_LISTS).some((n) => same(n, name))) fail(`${name}: the free rules already have this list. Choose from it in a subclass, feat or race instead.`);
    // The free rules' class picks (ADDABLE_LISTS), or another pack's list by its name.
    const addsTo = s.addsTo ? Object.keys(ADDABLE_LISTS).find((n) => same(n, s.addsTo)) || nameOf(s.addsTo, `${name}: the list it adds to`) : '';
    if (addsTo && same(addsTo, name)) fail(`${name}: a list can’t add to itself.`);
    const options = listOf(s.options, `${name}: the options`, MAX.options).map((o) => {
      if (!isObject(o)) fail(`${name}: an option can’t be read.`);
      const n = nameOf(o.name, `${name}: an option’s name`);
      const out = { name: n, ...(o.summary ? { summary: text(o.summary, `${name}: the text of ${n}`, MAX.text) } : {}), ...(o.level ? { level: int(o.level, 1, 20, `${n}: the level it needs`) } : {}) };
      // What a class pick can need and give (a Warlock's invocations): only for a list that adds to one.
      if (addsTo) {
        // chain, blade, tome, or the name of a Pact Boon a pack adds.
        if (o.pact) out.pact = PACTS.includes(o.pact) ? o.pact : nameOf(o.pact, `${n}: the Pact Boon it needs`);
        if (o.needsSpell) out.needsSpell = nameOf(o.needsSpell, `${n}: the spell it needs`);
        const any = namesOf(o.needsAny, `${n}: what it needs one of`, 5);
        if (any.length) out.needsAny = any;
        if (o.spell) {
          out.spell = nameOf(o.spell, `${n}: the spell it gives`);
          out.cast = oneOf(o.cast, CASTS, `${n}: how the spell is cast`);
        }
      }
      // A fighting style: the classes that can choose it (none: every class with a Fighting Style).
      if (addsTo === 'Fighting Style') {
        const classes = namesOf(o.classes, `${n}: a class that can choose it`, 12);
        if (classes.length) out.classes = classes;
      }
      // What a free-rules class pick can let you choose next: cantrips from a class's list (they count as spells of the
      // class that chose the option), and options from a list (a fighting style that teaches a maneuver).
      if (ADDABLE_LISTS[addsTo]) {
        if (o.cantrips !== undefined) {
          if (!isObject(o.cantrips)) fail(`${n}: the cantrips can’t be read.`);
          out.cantrips = { count: int(o.cantrips.count, 1, 4, `${n}: how many cantrips`), from: nameOf(o.cantrips.from, `${n}: the class list the cantrips come from`) };
        }
        const lists = listPicksOf(o.listPicks, n, null);
        if (lists.length) out.listPicks = lists;
      }
      // A counter: a number of uses, or the proficiency bonus (prof: 2 is twice it). joins: it adds to that counter
      // from another source when the character has one (a superiority die joins Superiority Dice).
      if (o.uses && o.prof) fail(`${n}: give the uses or the proficiency bonus, not both.`);
      if (o.uses || o.prof) {
        if (o.uses) out.uses = int(o.uses, 1, 20, `${n}: the uses`);
        else out.prof = o.prof === 2 ? 2 : oneOf(o.prof, [true], `${n}: the uses (true: the proficiency bonus, 2: twice it)`);
        out.recharge = oneOf(o.recharge, ['short', 'long'], `${n}: when the uses come back`);
        if (o.joins) out.joins = nameOf(o.joins, `${n}: the counter its uses join`);
        if (o.die) out.die = oneOf(o.die, DIE_SIZES, `${n}: the die`);
      } else if (o.joins || o.die) fail(`${n}: a ${o.joins ? 'counter to join' : 'die'} needs uses.`);
      return out;
    });
    if (!options.length) fail(`${name}: add at least one option.`);
    const twice = options.find((o, i) => options.findIndex((x) => same(x.name, o.name)) !== i);
    if (twice) fail(`${name}: ${twice.name} is in the list twice.`);
    return filled({ name, blurb: text(s.blurb, `${name}: the description`, 300, true), addsTo, options });
  }

  /** The lists in a pack: how an entry is checked and what it is called. A subclass name counts within its class, a subrace's within its race. */
  const KINDS = {
    classes: { one: 'class', many: 'classes', clean: cleanClass },
    subclasses: { one: 'subclass', many: 'subclasses', clean: cleanSubclass },
    classOptions: { one: 'optional class feature', many: 'optional class features', clean: cleanClassOption },
    spells: { one: 'spell', many: 'spells', clean: cleanSpell },
    feats: { one: 'feat', many: 'feats', clean: cleanFeat },
    backgrounds: { one: 'background', many: 'backgrounds', clean: cleanBackground },
    items: { one: 'item', many: 'items', clean: cleanItem },
    races: { one: 'race', many: 'races', clean: cleanRace },
    subraces: { one: 'subrace', many: 'subraces', clean: cleanSubrace },
    lists: { one: 'option list', many: 'option lists', clean: cleanList },
    conditions: { one: 'condition', many: 'conditions', clean: cleanCondition },
  };
  const KIND_NAMES = Object.keys(KINDS);
  const entriesOf = (p) => KIND_NAMES.flatMap((k) => p[k]);
  const sameEntry = (a, b) => same(a.name, b.name) && a.class === b.class && same(a.race || '', b.race || '');

  function cleanPack(p) {
    const name = nameOf(p.name, 'The pack’s name');
    const out = { id: typeof p.id === 'string' && /^[A-Za-z0-9_-]{1,60}$/.test(p.id) ? p.id : newId(), name, on: p.on !== false };
    KIND_NAMES.forEach((k) => {
      const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
      out[k] = listOf(p[k], cap(KINDS[k].many), MAX[k]).map((s, i) => KINDS[k].clean(s, `${cap(KINDS[k].one)} ${i + 1}`));
      const twice = out[k].find((s, i) => out[k].findIndex((x) => sameEntry(x, s)) !== i);
      if (twice) fail(`${twice.name} is in the pack twice.`);
    });
    // Optional rules the pack turns on for every character while it is on (PACK_RULES).
    if (p.rules !== undefined && p.rules !== null) {
      if (!isObject(p.rules)) fail('The pack’s rules can’t be read.');
      Object.keys(p.rules).forEach((k) => { if (!(k in PACK_RULES)) fail(`“${String(k).slice(0, 30)}” isn’t a rule the app knows.`); });
      const rules = Object.fromEntries(Object.keys(PACK_RULES).filter((k) => p.rules[k] === true).map((k) => [k, true]));
      if (Object.keys(rules).length) out.rules = rules;
    }
    if (p.setting !== undefined && p.setting !== null) {
      const setting = cleanSetting(p.setting);
      if (Object.keys(setting).length) out.setting = setting;
    }
    return out;
  }
  /**
   * A campaign setting (SETTING in the comment at the top): which of the free rules' classes and races New character and
   * Level Up offer (a pack's own always), each class's own spell list, more weapon proficiencies by class (weapon names,
   * the free rules' or a pack item's) and the setting's words for spellcasting. Only one setting counts: the first pack
   * that is on with one.
   */
  function cleanSetting(v) {
    if (!isObject(v)) fail('The pack’s setting can’t be read.');
    const out = {};
    if (v.classes !== undefined) out.classes = known(v.classes, Object.keys(SRD_CLASSES), 'The setting: a class of the free rules');
    if (v.races !== undefined) out.races = known(v.races, Object.keys(SRD_RACES), 'The setting: a race of the free rules');
    const byClass = (x, what, most, each) => {
      if (x === undefined || x === null) return {};
      if (!isObject(x)) fail(`The setting: ${what} can’t be read.`);
      const r = {};
      Object.keys(x).slice(0, 60).forEach((c) => { const n = nameOf(c, `The setting: a class for ${what}`); const list = namesOf(x[c], `The setting: ${what} for ${n}`, most).map(each || ((y) => y)); if (list.length) r[n] = list; });
      return r;
    };
    const lists = byClass(v.spellLists, 'spell lists', 600);
    if (Object.keys(lists).length) out.spellLists = lists;
    const weapons = byClass(v.weaponProfs, 'weapon proficiencies', 30);
    if (Object.keys(weapons).length) out.weaponProfs = weapons;
    if (v.words) out.words = true;
    return out;
  }
  /** Optional rules a pack can turn on, with what they let a player do (shown on the Content packs page). */
  const PACK_RULES = {
    moveRaceIncreases: 'Move race ability score increases: in New character, each increase from the race or subrace can go to another ability score (two increases never to the same one).',
  };
  /** The packs that are on with this rule: [pack names]. */
  const ruleFrom = (rule) => (packs || []).filter((p) => p.on && p.rules && p.rules[rule]).map((p) => p.name);
  /** Run a check: { value } or { error }. Anything unexpected also counts as an error. */
  function attempt(fn) {
    try { return { value: fn() }; } catch (e) { return { error: e instanceof Problem ? e.message : 'This can’t be read.' }; }
  }

  /** Check a pack file someone imports. It is untrusted, like a character file. */
  function check(fileText) {
    let data;
    try { data = JSON.parse(fileText); } catch (e) { return { error: 'This file is not a content pack (it is not valid JSON).' }; }
    if (isObject(data) && (data.character || data.characters || data.identity)) return { error: 'This is a character file. Import it on the Characters page.' };
    if (!isObject(data) || data.format !== FORMAT) return { error: 'This file is not a content pack.' };
    if (data.version !== VERSION) return { error: 'This pack was made for a different version of the app.' };
    const r = attempt(() => cleanPack({ ...data, on: true }));
    if (r.error) return { error: r.error };
    if (!entriesOf(r.value).length) return { error: 'This pack is empty.' };
    return { pack: r.value };
  }

  // ---------- Saved packs ----------

  let packs = [];
  let conditionsInUse = [];
  let unreadable = []; // saved packs this version can't open: kept as they are, never deleted
  let inUse = {};      // class -> the pack subclasses in use
  let optionsInUse = {}; // class -> the optional class features in use
  let itemsInUse = [];
  let clashes = new Map(); // entry -> where its name is already taken
  let orphans = new Map(); // subrace -> the name of its race, subclass -> its class, which isn't in use
  let listGroups = {};     // slug of a list's name -> its choice group id, for the lists in use

  function load() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (e) { saved = null; }
    packs = [];
    unreadable = [];
    if (!saved) return;
    (Array.isArray(saved.packs) ? saved.packs : []).concat(Array.isArray(saved.unreadable) ? saved.unreadable : []).forEach((p) => {
      const r = saved.version === VERSION && isObject(p) ? attempt(() => cleanPack(p)) : { error: 'version' };
      if (r.value && !packs.some((x) => x.id === r.value.id)) packs.push(r.value); else unreadable.push(p);
    });
  }
  function save(next) {
    try {
      localStorage.setItem(KEY, JSON.stringify({ version: VERSION, packs: next, unreadable }));
      return true;
    } catch (e) { return false; } // storage full or blocked
  }

  /** Work out what is in use, from the packs that are on. */
  function rebuild() {
    clashes = new Map();
    orphans = new Map();
    const SRD = 'the free rules (SRD)';
    const spellAt = new Map(SRD_SPELLS.map((s) => [slug(s.name), { name: s.name, from: 'the free rules (SRD)' }]));
    const extra = [];
    const on = packs.filter((p) => p.on);
    on.forEach((p) => p.spells.forEach((s) => {
      const taken = spellAt.get(slug(s.name));
      if (taken) { clashes.set(s, taken.from); return; }
      spellAt.set(slug(s.name), { name: s.name, from: `the pack ${p.name}` });
      extra.push({ ...s, pack: p.name });
    }));
    WASD.spells = extra.length ? SRD_SPELLS.concat(extra).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name)) : SRD_SPELLS;
    WASD.rules.resetSpells();
    const names = (list) => (list || []).map((n) => (spellAt.get(slug(n)) || {}).name).filter(Boolean);

    // Option lists become choice groups. A subclass, feat or race that names a list gets choices in its group.
    listGroups = Object.fromEntries(Object.keys(SRD_LISTS).map((n) => [slug(n), SRD_LISTS[n]]));
    const groups = {};
    const optionOf = (o) => ({
      id: slug(o.name), name: o.name, summary: o.summary || '', ...(o.level > 1 ? { level: o.level } : {}),
      ...(o.pact ? { pact: pactId(o.pact) } : {}), ...(o.needsSpell ? { needsSpell: names([o.needsSpell])[0] || o.needsSpell } : {}),
      ...(o.needsAny ? { needsAny: o.needsAny.slice() } : {}),
      // A spell that isn't in use gives nothing. 'free': once per long rest without a slot (like a feat's spells).
      ...(o.spell && names([o.spell]).length ? { spell: names([o.spell])[0], atWill: o.cast === 'atWill', once: o.cast === 'once', innate: o.cast === 'free' } : {}),
      ...(o.uses || o.prof ? { ...(o.uses ? { uses: o.uses } : { prof: o.prof }), recharge: o.recharge, ...(o.joins ? { joins: o.joins } : {}), ...(o.die ? { die: o.die } : {}) } : {}),
    });
    const listFrom = new Map(); // list slug -> where its name is taken
    const adding = []; // lists that add to another: after every list of its own is in
    on.forEach((p) => p.lists.forEach((s) => {
      const taken = listGroups[slug(s.name)] ? (Object.keys(SRD_LISTS).some((n) => same(n, s.name)) ? 'the free rules (SRD)' : groups[listGroups[slug(s.name)]].from) : listFrom.get(slug(s.name));
      if (taken) { clashes.set(s, taken); return; }
      listFrom.set(slug(s.name), `the pack ${p.name}`);
      if (s.addsTo) { adding.push([p, s]); return; }
      const id = `list-${slug(s.name)}`;
      listGroups[slug(s.name)] = id;
      groups[id] = { name: s.name, type: 'option', summary: s.blurb || '', pack: p.name, from: `the pack ${p.name}`, options: s.options.map(optionOf) };
    }));
    // Its options join the class's own picks (a copy: the SRD data never changes), or another pack's list. A name already there is skipped.
    // Fighting styles also join the styles of the classes they name (once the classes are in: below).
    const styles = [];
    adding.forEach(([p, s]) => {
      const id = ADDABLE_LISTS[s.addsTo] || (listGroups[slug(s.addsTo)] && listGroups[slug(s.addsTo)].startsWith('list-') ? listGroups[slug(s.addsTo)] : '');
      if (!id) { orphans.set(s, s.addsTo); return; }
      const g = groups[id] || { ...SRD_GROUPS[id], options: SRD_GROUPS[id].options.slice() };
      s.options.forEach((o) => {
        if (g.options.some((x) => x.id === slug(o.name))) return;
        // What choosing it lets you pick (js/data/choices.js grants these to the class that chose it). Its cantrips are a
        // group of its own; these groups come after the free rules' ones in CHOICE_ORDER, so they are granted in time.
        const grants = [];
        if (o.cantrips) {
          const cg = `${id}--${slug(o.name)}-cantrips`;
          groups[cg] = { name: `Cantrips (${o.name})`, type: 'spell', className: o.cantrips.from, maxLevel: 0, source: o.name, pack: p.name,
            summary: `Cantrips of your choice from the ${o.cantrips.from} spell list, from ${o.name}.` };
          grants.push({ group: cg, count: o.cantrips.count });
        }
        (o.listPicks || []).filter((x) => listGroups[slug(x.list)]).forEach((x) => grants.push({ group: listGroups[slug(x.list)], count: x.count }));
        g.options.push({ ...optionOf(o), pack: p.name, ...(grants.length ? { grants } : {}) });
        if (id === 'extraFightingStyle') styles.push({ ...o, pack: p.name });
      });
      groups[id] = g;
    });
    /** The choice grants for an entry's listPicks. A list that isn't in use gives nothing (missingLists). */
    const listChoices = (s) => (s.listPicks || []).filter((x) => listGroups[slug(x.list)]).map((x) => ({ group: listGroups[slug(x.list)], level: x.level || 1, count: x.count }));
    /**
     * Spellcasting in the shape of js/data/classes.js (`casting`): the numbers as 20 values, one per class level.
     * null for anything that isn't spellcasting (checked entries always are; this keeps the app working otherwise).
     */
    const castingData = (c) => {
      if (!isObject(c) || !CASTER_TYPES.includes(c.type) || !ABILITIES.includes(c.ability)) return null;
      const numbers = (v) => (isObject(v) ? tableOf(v) : Array(20).fill(null));
      return {
        ability: c.ability, type: c.type, from: Number.isInteger(c.from) ? c.from : 1,
        cantrips: isObject(c.cantrips) ? tableOf(c.cantrips) : null,
        ...(c.prepare === 'known' ? { known: numbers(c.known) } : { prepared: c.prepare === 'halfLevel' ? 'halfLevel' : 'level' }),
        ...(c.type === 'pact' ? { pactCount: numbers(c.pactSlots), pactLevel: numbers(c.pactLevel), ...(PACT_SHARES.includes(c.pactShare) ? { pactShare: c.pactShare } : {}) } : {}),
        lists: Array.isArray(c.lists) ? c.lists.slice() : [], spells: names(c.spells), ritual: !!c.ritual,
      };
    };

    // Classes, in the shape of js/data/classes.js, and their multiclassing rules (js/data/multiclass.js).
    const classes = { ...SRD_CLASSES };
    const multiclass = { ...SRD_MULTICLASS };
    const classAt = new Map(Object.keys(SRD_CLASSES).map((n) => [slug(n), SRD]));
    on.forEach((p) => p.classes.forEach((s) => {
      if (classAt.has(slug(s.name))) { clashes.set(s, classAt.get(slug(s.name))); return; }
      classAt.set(slug(s.name), `the pack ${p.name}`);
      const key = slug(s.name);
      const track = Object.fromEntries((s.columns || []).map((c) => [c.label, tableOf(c.values)]));
      // Checked entries always have these; the defaults only keep the app working for data written some other way.
      const start = s.start || {};
      const w = WASD.WEAPONS.find((x) => x.id === start.weapon) || WASD.WEAPONS[0];
      const a = WASD.ARMOR.find((x) => x.id === start.armor && x.cat !== 'shield');
      const primary = [...(s.primary || []), ...['con', 'dex', 'str', 'wis', 'int', 'cha'].filter((k) => !(s.primary || []).includes(k))];
      const sk = s.skills || { count: 2 };
      classes[s.name] = {
        pack: p.name, blurb: s.blurb || '', hitDie: HIT_DICE.includes(s.hitDie) ? s.hitDie : 8, saves: (s.saves || []).slice(),
        skillChoice: { count: sk.count, from: sk.from || null },
        weaponProf: s.weaponProf || [], armorProf: s.armorProf || [], tools: s.tools || [],
        suggested: Object.fromEntries(primary.map((k, i) => [k, WASD.STANDARD_ARRAY[i]])),
        start: {
          armor: a ? { id: a.id, name: a.name, armor: a.cat === 'heavy' ? { base: a.base, addDex: false } : { base: a.base, maxDex: a.maxDex } } : null,
          weapon: { id: w.id, name: w.name, ability: w.kind === 'ranged' ? 'dex' : w.props.includes('finesse') ? 'finesse' : 'str', dice: w.dice, type: w.type, ...(w.kind === 'ranged' ? { range: `${w.range} ft` } : {}) },
          skills: {},
          ...(s.unarmored ? { unarmored: { base: s.unarmored.base, add: (s.unarmored.add || []).slice() } } : {}),
        },
        asi: (s.asi || DEFAULT_ASI).slice(), features: s.features || {}, track,
        ...(s.fightingStyle ? { fightingStyle: { from: s.fightingStyle.from, options: s.fightingStyle.options.slice() } } : {}),
        resources: (s.resources || []).map((r) => resourceOf(r, track, `class-${key}-${slug(r.name)}`)),
        choices: listChoices(s),
        ...(castingData(s.casting) ? { casting: castingData(s.casting) } : {}),
        ...(s.attunement ? { attunement: { ...s.attunement } } : {}), ...(s.attunedSaves ? { attunedSaves: s.attunedSaves } : {}),
        ...(s.magicWeapons ? { magicWeapons: { ...s.magicWeapons } } : {}),
        // The free rules' class rules, in their shape (js/rules.js applies them like the Monk's and the Paladin's).
        ...(s.unarmored ? { unarmoredDefense: true, ...(s.unarmored.noShield ? { unarmoredNoShield: true } : {}) } : {}),
        ...(s.speedBonus && track[s.speedBonus.column] ? { speedBonus: { values: track[s.speedBonus.column].map((v) => Number(String(v || '0').replace(/[^\d]/g, '')) || 0), needs: s.speedBonus.needs, name: s.speedBonus.name } } : {}),
        ...(s.saveAura ? { saveAura: { ...s.saveAura } } : {}),
        ...(s.attacks ? { attacks: s.attacks.map((a) => ({ ...a })) } : {}),
        // The stand-in until a pack has a subclass for it (WASD.subclassesFor leaves it out).
        ...(s.subclass ? { subclass: { level: s.subclass.level, title: s.subclass.title, name: '', features: {}, none: true } } : {}),
      };
      const mc = s.multiclass || {};
      const skillGroup = `classSkill-${key}`;
      if (mc.skills) groups[skillGroup] = { name: `Skill (${s.name})`, type: 'skill', from: s.name, pack: p.name, summary: `Proficiency in a skill from the ${s.name} list, for taking ${s.name} as another class.` };
      multiclass[s.name] = {
        needs: (mc.needs || []).map((g) => g.slice()), weaponProf: mc.weaponProf || [], armorProf: mc.armorProf || [], tools: mc.tools || [],
        ...(mc.skills ? { choices: [{ group: skillGroup, level: 1, count: mc.skills }] } : {}),
      };
    }));
    // Fighting styles from packs: in the styles table, and among the options of the classes they name (or every class with a Fighting Style).
    WASD.FIGHTING_STYLES = { ...SRD_STYLES };
    styles.forEach((o) => {
      WASD.FIGHTING_STYLES[o.name] = { summary: o.summary || '', pack: o.pack };
      Object.keys(classes).filter((c) => classes[c].fightingStyle && (!o.classes || o.classes.some((n) => same(n, c)))).forEach((c) => {
        classes[c] = { ...classes[c], fightingStyle: { ...classes[c].fightingStyle, options: [...classes[c].fightingStyle.options, o.name] } };
      });
    });
    WASD.classData = classes;
    WASD.MULTICLASS = multiclass;
    WASD.CHOICE_GROUPS = { ...SRD_GROUPS, ...groups };
    WASD.CHOICE_ORDER = [...SRD_ORDER, ...Object.keys(groups).filter((k) => !SRD_ORDER.includes(k))]; // invocations with pack options keep their place

    /** Add the packs' entries of one kind to the SRD's, by name: { name: entry }. */
    const merge = (kind, srd, make) => {
      const out = { ...srd };
      const at = new Map(Object.keys(srd).map((n) => [slug(n), 'the free rules (SRD)']));
      on.forEach((p) => p[kind].forEach((s) => {
        if (at.has(slug(s.name))) { clashes.set(s, at.get(slug(s.name))); return; }
        at.set(slug(s.name), `the pack ${p.name}`);
        out[s.name] = { ...make(s), pack: p.name };
      }));
      return out;
    };
    const choicesOf = (s, groups) => Object.keys(s.pick || {}).map((k) => ({ group: groups[k], level: 1, count: s.pick[k] }));
    // A feat's cantrips and 1st-level spells to pick are a choice group of its own: its class list (or any) and its ability.
    // `legacy`: the shared group they were saved in before (featCantrips, featSpells), read until the player picks again.
    const featGroups = {};
    // Conditions: the free rules' names win, then the first pack that is on (js/rules.js reads WASD.packs.conditions()).
    conditionsInUse = Object.values(merge('conditions', Object.fromEntries((WASD.rules.CONDITIONS || []).map((c) => [c.name, c])), (s) => s)).filter((c) => c.pack);
    WASD.FEATS = merge('feats', SRD_FEATS, (s) => {
      const own = { cantrips: `feat-${slug(s.name)}-cantrips`, spells: `feat-${slug(s.name)}-spells`, invocations: `feat-${slug(s.name)}-invocations` };
      const list = s.spellClass ? { className: s.spellClass } : { anyClass: true };
      const common = { type: 'spell', ...list, feat: true, ability: s.spellAbility, source: s.name };
      const pick = s.pick || {};
      if (pick.cantrips) featGroups[own.cantrips] = { ...common, name: `Cantrips (${s.name})`, maxLevel: 0, legacy: 'featCantrips', ...(s.cantripsAttack ? { attackOnly: true } : {}) };
      // Eldritch Invocations from a feat: one with a prerequisite only for a warlock who meets it (js/data/choices.js).
      if (pick.invocations) featGroups[own.invocations] = { name: `Eldritch Invocations (${s.name})`, type: 'option', fromGroup: 'invocations', adept: true, source: s.name,
        summary: `From ${s.name}. One with a prerequisite can be chosen only by a warlock who meets it.` };
      if (pick.spells) featGroups[own.spells] = { ...common, name: `1st-level spells (${s.name})`, exactLevel: 1, innate: true, withSlots: !!s.spellSlots, legacy: 'featSpells' };
      return {
        ...s, spells: names(s.spells),
        spellCosts: (s.spellCosts || []).map((x) => ({ ...x, spell: names([x.spell])[0] })).filter((x) => x.spell),
        choices: [...Object.keys(pick).map((k) => ({ group: own[k] || FEAT_PICKS[k], level: 1, count: pick[k] })), ...listChoices(s)],
        prerequisiteText: WASD.featPrerequisiteText(s),
        resources: (s.resources || []).map((r) => ({ ...r, id: `feat-${slug(s.name)}-${slug(r.name)}` })),
      };
    });
    WASD.CHOICE_GROUPS = { ...WASD.CHOICE_GROUPS, ...featGroups };
    WASD.CHOICE_ORDER = [...WASD.CHOICE_ORDER, ...Object.keys(featGroups)];
    // A background's skills to choose are a choice group of its own, before every other skill pick (so Expertise can use them).
    const backgroundGroups = {};
    WASD.backgrounds = merge('backgrounds', SRD_BACKGROUNDS, (s) => {
      const id = `background-${slug(s.name)}-skills`;
      const fixed = s.skills || [];
      if ((s.pick || {}).skills) backgroundGroups[id] = { name: `Skills (${s.name})`, type: 'skill', ofBackground: true, ...((s.skillsFrom || []).length ? { list: s.skillsFrom.filter((n) => !fixed.includes(n)) } : {}), summary: `Proficiency in skills of your choice, from ${s.name}.` };
      return { ...s, skills: fixed, equipment: s.equipment || [], choices: choicesOf(s, { ...BACKGROUND_PICKS, skills: id }) };
    });
    WASD.CHOICE_GROUPS = { ...WASD.CHOICE_GROUPS, ...backgroundGroups };
    WASD.CHOICE_ORDER = [...Object.keys(backgroundGroups), ...WASD.CHOICE_ORDER];
    itemsInUse = Object.values(merge('items', {}, (s) => s)).sort((a, b) => a.name.localeCompare(b.name));

    // Races, in the shape of js/data/classes.js. An SRD subrace's name can't be a race: old saves have "High Elf" as the race.
    const raceAt = new Map(Object.keys(SRD_RACES).flatMap((n) => [[slug(n), SRD], ...SRD_RACES[n].subraces.map((x) => [slug(x.name), SRD])]));
    const races = { ...SRD_RACES };
    /** What a race and a subrace share, as the rules read it. `key`: the name its limited uses are kept under. */
    // A race whose spellcasting ability the player chooses: a choice group of its own (js/rules.js reads it).
    const raceGroups = {};
    const abilityGroup = (s, key) => {
      if (!Array.isArray(s.spellAbility)) return [];
      const id = `raceAbility-${key}`;
      raceGroups[id] = { name: `Spellcasting ability (${s.name})`, type: 'option', summary: `The ability for the spells of ${s.name}.`, options: s.spellAbility.map((k) => ({ id: k, name: ABILITY_NAMES[k], summary: '' })) };
      return [{ group: id, level: 1, count: 1 }];
    };
    const partOf = (s, key, pack) => ({
      ...s, pack, bonuses: s.bonuses || {}, languages: s.languages || [], tools: s.tools || [], features: s.features || [],
      skills: Object.fromEntries((s.skills || []).map((n) => [n, 'proficient'])),
      choices: [...Object.keys(s.pick || {}).filter((k) => RACE_PICKS[k]).map((k) => ({ group: RACE_PICKS[k], level: 1, count: s.pick[k] })), ...listChoices(s), ...abilityGroup(s, key)],
      cantrips: names(s.cantrips), spellsAt: Object.fromEntries(Object.keys(s.spellsAt || {}).map((l) => [l, names(s.spellsAt[l])])), spellSource: s.name,
      resources: (s.resources || []).map((r) => ({ ...r, id: `race-${key}-${slug(r.name)}` })),
    });
    on.forEach((p) => p.races.forEach((s) => {
      if (raceAt.has(slug(s.name))) { clashes.set(s, raceAt.get(slug(s.name))); return; }
      raceAt.set(slug(s.name), `the pack ${p.name}`);
      races[s.name] = {
        ...partOf(s, slug(s.name), p.name), subraces: [], small: s.size === 'small', skillPicks: (s.pick || {}).skills || 0, ...((s.skillsFrom || []).length ? { skillsFrom: s.skillsFrom.slice() } : {}),
        abilityPicks: s.abilityPicks ? (s.abilityPicks.spread ? { spread: true, count: 3, value: 1, exclude: [] } : { count: s.abilityPicks.count, value: s.abilityPicks.by, exclude: s.abilityPicks.others ? Object.keys(s.bonuses || {}) : [] }) : null,
      };
    }));
    on.forEach((p) => p.subraces.forEach((s) => {
      const key = Object.keys(races).find((k) => same(k, s.race));
      if (!key) { orphans.set(s, s.race); return; }
      const other = races[key].subraces.find((x) => same(x.name, s.name));
      if (other) { clashes.set(s, other.pack ? `the pack ${other.pack}` : SRD); return; }
      if (races[key] === SRD_RACES[key]) races[key] = { ...SRD_RACES[key], subraces: SRD_RACES[key].subraces.slice() };
      races[key].subraces.push({ ...partOf({ ...s, race: key }, `${slug(key)}-${slug(s.name)}`, p.name), skillPicks: (s.pick || {}).skills || 0, ...((s.skillsFrom || []).length ? { skillsFrom: s.skillsFrom.slice() } : {}) });
    }));
    WASD.raceData = races;
    WASD.CHOICE_GROUPS = { ...WASD.CHOICE_GROUPS, ...raceGroups };
    WASD.CHOICE_ORDER = [...WASD.CHOICE_ORDER, ...Object.keys(raceGroups).filter((k) => !WASD.CHOICE_ORDER.includes(k))];

    // Spell names in a subclass or feat are matched to real spells. One that can't be found is left out (missingSpells).
    inUse = {};
    const subGroups = {};
    on.forEach((p) => p.subclasses.forEach((s) => {
      const cd = own(classes, s.class) ? classes[s.class] : null;
      if (!cd || !cd.subclass) { orphans.set(s, s.class); return; } // a pack class that isn't on (or has no subclasses)
      const srd = cd.subclass;
      const list = inUse[s.class] = inUse[s.class] || [];
      const other = list.find((x) => same(x.name, s.name));
      if ((!srd.none && same(srd.name, s.name)) || other) { clashes.set(s, other ? `the pack ${other.pack}` : SRD); return; }
      const always = {};
      Object.keys(s.alwaysPrepared || {}).forEach((l) => { always[l] = names(s.alwaysPrepared[l]); });
      const subTrack = Object.fromEntries((s.columns || []).map((c) => [c.label, tableOf(c.values)]));
      // Its picks of skills, languages, tools and cantrips: a choice group each, granted at the subclass's level.
      const key = subGroupKey(s.class, s.name);
      const pick = s.pick || {};
      const mine = {};
      const TOOL_WORDS = { artisan: 'Artisan’s tools', instruments: 'Musical instruments', gaming: 'Gaming sets', other: 'Tools', vehicles: 'Vehicles' };
      if (pick.skills) {
        mine.skills = {
          name: `Skills (${s.name})`, type: 'skill', ...(s.skillsFrom ? { list: s.skillsFrom.slice() } : {}), ...(s.skillExpertise ? { expertise: true } : {}),
          summary: `${s.skillExpertise ? 'Proficiency and expertise' : 'Proficiency'} in skills of your choice, from ${s.name}.`,
        };
      }
      if (pick.languages) mine.languages = { name: `Languages (${s.name})`, type: 'language', summary: `Languages of your choice, from ${s.name}.` };
      if (pick.skillOrLanguage) {
        mine.skillOrLanguage = { name: `Skill or language (${s.name})`, type: 'skillOrLanguage', ...(s.skillsFrom && !pick.skills ? { list: s.skillsFrom.slice() } : {}),
          summary: `A skill or a language of your choice, from ${s.name}.` };
      }
      if (pick.weapons) {
        mine.weapons = { name: `Weapons (${s.name})`, type: 'weapon', allowKnown: true, ...(s.weaponFilter ? { filter: s.weaponFilter } : {}),
          summary: `Weapons of your choice, from ${s.name}. You become proficient with them.` };
      }
      if (pick.tools) {
        const kind = s.toolKind && WASD.TOOLS[s.toolKind] ? s.toolKind : '';
        mine.tools = { name: `${kind ? TOOL_WORDS[kind] || 'Tools' : 'Tools'} (${s.name})`, type: 'tool', pool: () => (kind ? WASD.TOOLS[kind] : Object.values(WASD.TOOLS).flat()), summary: `Tools of your choice, from ${s.name}.` };
      }
      if (pick.cantrips) mine.cantrips = { name: `Cantrips (${s.name})`, type: 'spell', maxLevel: 0, source: s.name, ...(s.cantripsFrom ? { only: names(s.cantripsFrom) } : { className: s.cantripClass || s.class }), ...(s.cantripAbility ? { ability: s.cantripAbility } : {}) };
      // The saving throw to choose instead, only for a character that already has the subclass's (js/rules.js reads it).
      const saveInstead = s.save && (s.save.instead || []).length ? s.save : null;
      if (saveInstead) {
        mine.save = { name: `Saving throw (${s.name})`, type: 'option', whenProficient: saveInstead.ability, options: saveInstead.instead.map((k) => ({ id: k, name: ABILITY_NAMES[k], summary: '' })),
          summary: `You already have ${ABILITY_NAMES[saveInstead.ability]} saving throws, so ${s.name} gives you one of these instead.` };
      }
      // The kind to pick (js/rules.js reads it and adds that kind's features and spells).
      if (s.kinds) {
        mine.kind = { name: `${s.kinds.title} (${s.name})`, type: 'option', options: s.kinds.options.map((k) => ({ id: slug(k.name), name: k.name, summary: k.summary || '' })),
          summary: `Choose one. Its features and spells are added to ${s.name}.` };
      }
      // The companion to pick, when it has two or more (js/rules.js reads it).
      if ((s.companions || []).length > 1) mine.companion = companionGroup(s.name, s.companions);
      // A damage type to choose for extra damage (js/rules.js reads it), at that damage's level.
      const when = {};
      (s.extraDamage || []).filter((x) => x.types).forEach((x) => { mine[`type-${slug(x.name)}`] = typeGroup(x, s.name); when[`type-${slug(x.name)}`] = x.level; });
      Object.keys(mine).forEach((k) => { subGroups[`${key}-${k}`] = { ...mine[k], pack: p.name }; });
      list.push({
        ...s, level: srd.level, title: srd.title, pack: p.name,
        alwaysPrepared: always, spellList: names(s.spellList),
        choices: [...Object.keys(mine).map((k) => ({ group: `${key}-${k}`, level: when[k] ? when[k] : k === 'save' ? s.save.level || srd.level : k === 'kind' ? s.kinds.level || srd.level : k === 'companion' ? companionLevel(s.companions, srd.level) : srd.level, count: when[k] || ['save', 'kind', 'companion'].includes(k) ? 1 : pick[k] })),
          ...Object.keys(s.pickLater || {}).filter((k) => mine[k]).flatMap((k) => Object.keys(s.pickLater[k]).map((l) => ({ group: `${key}-${k}`, level: Number(l), count: s.pickLater[k][l] }))), ...listChoices(s)],
        // Its own spellcasting counts only for a class that doesn't cast (WASD.castingOf).
        casting: cd.casting ? null : castingData(s.casting),
        track: subTrack,
        resources: (s.resources || []).map((r) => resourceOf(r, subTrack, `pack-${slug(s.class)}-${slug(s.name)}-${slug(r.name)}`)),
      });
    }));
    // Optional class features: each class that has some gets a group to turn them on (optional-<class>), with one
    // more pick for each feature from its level, so Level Up offers a new one. Their picks get groups like a subclass's.
    optionsInUse = {};
    const optGroups = {};
    const optIn = {};
    on.forEach((p) => p.classOptions.forEach((s) => {
      const cd = own(classes, s.class) ? classes[s.class] : null;
      if (!cd) { orphans.set(s, s.class); return; }
      const list = optionsInUse[s.class] = optionsInUse[s.class] || [];
      const other = list.find((x) => same(x.name, s.name));
      if (other) { clashes.set(s, `the pack ${other.pack}`); return; }
      const key = optionGroupKey(s.class, s.name);
      const choices = [];
      Object.keys(s.pick || {}).forEach((k) => {
        const id = `${key}-${k}`;
        const words = { skills: 'Skills', expertise: 'Expertise', languages: 'Languages', tools: 'Tools' }[k];
        optGroups[id] = {
          name: `${words} (${s.name})`, type: OPTION_PICKS[k], pack: p.name,
          ...(k === 'skills' ? (s.classSkills ? { from: s.class } : s.skillsFrom ? { list: s.skillsFrom.slice() } : {}) : {}),
          ...(k === 'tools' ? { pool: () => Object.values(WASD.TOOLS).flat() } : {}),
          summary: `${k === 'expertise' ? 'Expertise in skills you are proficient in' : `${words} of your choice`}, from ${s.name}.`,
        };
        Object.keys(s.pick[k]).forEach((l) => choices.push({ group: id, level: Number(l), count: s.pick[k][l] }));
      });
      (s.extraDamage || []).filter((x) => x.types).forEach((x) => {
        optGroups[`${key}-type-${slug(x.name)}`] = { ...typeGroup(x, s.name), pack: p.name };
        choices.push({ group: `${key}-type-${slug(x.name)}`, level: x.level || s.level, count: 1 });
      });
      if ((s.companions || []).length > 1) {
        optGroups[`${key}-companion`] = { ...companionGroup(s.name, s.companions), pack: p.name };
        choices.push({ group: `${key}-companion`, level: companionLevel(s.companions, s.level), count: 1 });
      }
      const track = Object.fromEntries((s.columns || []).map((c) => [c.label, tableOf(c.values)]));
      list.push({
        ...s, pack: p.name, id: slug(s.name), replaces: s.replaces || [], features: s.features || {}, track,
        spellList: names(s.spellList), spellsAt: Object.fromEntries(Object.keys(s.spellsAt || {}).map((l) => [l, names(s.spellsAt[l])])),
        modifiers: s.modifiers || [], choices,
        resources: (s.resources || []).map((r) => resourceOf(r, track, `opt-${slug(s.class)}-${slug(s.name)}-${slug(r.name)}`)),
      });
      const g = `optional-${slug(s.class)}`;
      optIn[g] = optIn[g] || { name: `Optional class features (${s.class})`, type: 'option', optional: true, cls: s.class, options: [],
        summary: 'From your content packs. Turn on the ones your DM allows; you can turn them off again. One that replaces a feature hides it.' };
      optIn[g].options.push({ id: slug(s.name), name: s.name, summary: s.summary, ...(s.level > 1 ? { level: s.level } : {}), ...(s.subclass ? { subclass: s.subclass } : {}), pack: p.name });
    }));
    // Each class's own grants get one pick per feature, at its level (a copy: the SRD data never changes).
    Object.keys(optIn).forEach((g) => {
      const name = optIn[g].cls;
      classes[name] = { ...classes[name], choices: [...(classes[name].choices || []), ...optIn[g].options.map((o) => ({ group: g, level: o.level || 1, count: 1 }))] };
    });
    // Before Expertise, so a skill picked here can be chosen for it (and one with expertise already isn't offered twice).
    const subIds = [...Object.keys(subGroups), ...Object.keys(optGroups).filter((k) => !k.endsWith('-expertise'))];
    const afterIds = Object.keys(optGroups).filter((k) => k.endsWith('-expertise'));
    WASD.CHOICE_GROUPS = { ...WASD.CHOICE_GROUPS, ...subGroups, ...optGroups, ...optIn };
    if (subIds.length || afterIds.length) {
      const at = WASD.CHOICE_ORDER.indexOf('expertise') + 1;
      WASD.CHOICE_ORDER = [...WASD.CHOICE_ORDER.slice(0, at - 1), ...subIds, 'expertise', ...afterIds, ...WASD.CHOICE_ORDER.slice(at)];
    }
    // The groups to turn features on come first: what they turn on is read from the save (WASD.classOptionsOf).
    WASD.CHOICE_ORDER = [...Object.keys(optIn), ...WASD.CHOICE_ORDER];
  }
  /** The damage type of extra damage, chosen once (js/rules.js uses it). */
  const typeGroup = (x, from) => ({ name: `${x.name}: damage type (${from})`, type: 'option', options: x.types.map((t) => ({ id: t, name: t[0].toUpperCase() + t.slice(1), summary: '' })),
    summary: `Choose the damage type of ${x.name}.` });
  /** The choice of one companion of several (js/rules.js shows the chosen one). */
  const companionGroup = (from, list) => ({ name: `Companion (${from})`, type: 'option', options: list.map((c) => ({ id: slug(c.name), name: c.name, summary: c.kind || '' })),
    summary: `Choose the creature that fights beside you, from ${from}.` });
  /** A choice of companion comes with the first one. */
  const companionLevel = (list, lo) => Math.max(lo || 1, Math.min(...list.map((c) => c.level || lo || 1)));
  /** A Pact Boon an option needs: chain, blade or tome, or the slug of a Pact Boon's name ("Pact of the Chain" is chain). */
  const pactId = (v) => (PACTS.includes(v) ? v : (SRD_GROUPS.pactBoon.options.find((x) => same(x.name, v)) || { id: slug(v) }).id);
  /** The choice group ids of an optional class feature's picks start with this. */
  const optionGroupKey = (className, name) => `opt-${slug(className)}--${slug(name)}`;
  /** The start of a pack subclass's choice group ids. Slugs never have two hyphens in a row, so the class's part can be told apart. */
  const subGroupKey = (className, name) => `sub-${slug(className)}--${slug(name)}`;

  function change(fn) {
    const next = clone(packs);
    fn(next);
    next.forEach((p) => KIND_NAMES.forEach((k) => { p[k] = p[k] || []; }));
    if (!save(next)) return false;
    packs = next;
    rebuild();
    WASD.rederive();
    return true;
  }

  // ---------- Packs inside character files ----------

  /**
   * The pack entries some characters use, and what those need, as small packs: [{ id, name, classes, subclasses, ... }]
   * (the pack format, each with only those entries). Used: the class, subclass, optional class features turned on,
   * race, subrace, feats, background; then the option lists picked from or named, and the spells named or on a pack
   * class's list. An entry comes from the first pack that is on and has it, or else any pack. Items are copied to a
   * character already, so they are left out.
   */
  function packsFor(raws) {
    const picked = new Map(); // pack id -> { kind -> Set of entries }
    const pack = (p) => { if (!picked.has(p.id)) picked.set(p.id, { p, kinds: {} }); return picked.get(p.id); };
    const ordered = () => [...packs.filter((p) => p.on), ...packs.filter((p) => !p.on)];
    const take = (kind, test) => {
      const p = ordered().find((x) => (x[kind] || []).some(test));
      if (!p) return null;
      const s = p[kind].find(test);
      const k = pack(p).kinds;
      (k[kind] = k[kind] || new Set()).add(s);
      return s;
    };
    const has = (kind, s) => [...picked.values()].some((x) => x.kinds[kind] && x.kinds[kind].has(s));
    const chosen = new Set();
    raws.forEach((raw) => {
      const id = raw.identity || {};
      Object.values(raw.choices || {}).forEach((v) => [].concat(v).forEach((x) => { if (typeof x === 'string') chosen.add(x); }));
      (WASD.classesOf ? WASD.classesOf(raw) : []).forEach((c) => {
        take('classes', (x) => same(x.name, c.name));
        if (c.subclass) take('subclasses', (x) => same(x.class, c.name) && same(x.name, c.subclass));
        const on = (raw.choices || {})[`optional-${slug(c.name)}`];
        if (Array.isArray(on)) on.forEach((o) => take('classOptions', (x) => same(x.class, c.name) && slug(x.name) === o));
      });
      if (id.race) take('races', (x) => same(x.name, id.race));
      if (id.subrace) take('subraces', (x) => same(x.name, id.subrace) && (!id.race || same(x.race, id.race)));
      (raw.feats || []).forEach((f) => take('feats', (x) => same(x.name, f.name)));
      if (id.background) take('backgrounds', (x) => same(x.name, id.background));
      ((raw.combat || {}).customConditions || []).forEach((c) => take('conditions', (x) => same(x.name, c.name)));
      chosen.add(JSON.stringify(raw.spellcasting || {}));
    });
    // What they need: option lists (named in listPicks, added to, or picked from) and spells (named, or on a pack class's list).
    const classNames = [...picked.values()].flatMap((x) => [...(x.kinds.classes || [])].map((c) => c.name));
    for (let round = 0; round < 3; round++) {
      const text = [...picked.values()].map((x) => JSON.stringify(Object.values(x.kinds).map((set) => [...set]))).join('') + [...chosen].join('|');
      const quoted = (n) => text.includes(JSON.stringify(n));
      packs.forEach((p) => (p.lists || []).forEach((l) => {
        if (has('lists', l)) return;
        const byName = quoted(l.name) || (l.addsTo && [...picked.values()].some((x) => [...(x.kinds.lists || [])].some((y) => same(y.name, l.addsTo))));
        const byPick = (l.options || []).some((o) => chosen.has(slug(o.name)) || chosen.has(o.name));
        if (byName || byPick) take('lists', (x) => x === l);
      }));
      packs.forEach((p) => (p.spells || []).forEach((sp) => {
        if (has('spells', sp)) return;
        if (quoted(sp.name) || (sp.classes || []).some((c) => classNames.includes(c))) take('spells', (x) => x === sp);
      }));
    }
    return [...picked.values()].map(({ p, kinds }) => ({ id: p.id, name: p.name, ...Object.fromEntries(KIND_NAMES.map((k) => [k, [...(kinds[k] || [])].map((x) => clone(x))])) }))
      .map((x) => Object.fromEntries(Object.entries(x).filter(([, v]) => !Array.isArray(v) || v.length)));
  }
  /** What a list of small packs holds, in words: "Blood Hunter (2020): a class, a subclass and 2 option lists". */
  const packsText = (list) => list.map((p) => `${p.name}: ${WASD.listNames(KIND_NAMES.filter((k) => (p[k] || []).length).map((k) => (p[k].length === 1 ? `a${/^[aeiou]/.test(KINDS[k].one) ? 'n' : ''} ${KINDS[k].one}` : `${p[k].length} ${KINDS[k].many}`)))}`);
  /** Check the packs in a character file (untrusted): { packs } or { error }. */
  function checkPacks(list) {
    if (list === undefined || list === null) return { packs: [] };
    if (!Array.isArray(list) || list.length > MAX.packs) return { error: 'The content packs in this file can’t be read.' };
    const out = [];
    for (const p of list) {
      const r = attempt(() => (isObject(p) ? cleanPack(p) : fail('A content pack in this file can’t be read.')));
      if (r.error) return { error: `A content pack in this file: ${r.error}` };
      out.push(r.value);
    }
    return { packs: out };
  }
  /**
   * Add a character file's packs: a pack this browser has (the same id) keeps what it has and gets only the entries
   * it doesn't have; one it doesn't have is added, turned on. -> { added: [names], extended: [{ name, count }] } or null
   * if the browser couldn't save.
   */
  function mergeIn(list) {
    const added = [];
    const extended = [];
    if (!list.length) return { added, extended };
    const ok = change((all) => {
      list.forEach((q) => {
        const mine = all.find((x) => x.id === q.id);
        if (!mine) { all.push({ ...clone(q), on: true }); added.push(q.name); return; }
        let count = 0;
        KIND_NAMES.forEach((k) => (q[k] || []).forEach((s) => {
          if ((mine[k] || []).some((x) => sameEntry(x, s))) return;
          mine[k] = [...(mine[k] || []), clone(s)];
          count++;
        }));
        if (count) extended.push({ name: mine.name, count });
      });
    });
    return ok ? { added, extended } : null;
  }

  /** The spell names in a subclass, feat, race or subrace that no spell in use has. */
  function missingSpells(s) {
    const have = new Set(WASD.spells.map((x) => slug(x.name)));
    return [...Object.values(s.alwaysPrepared || {}).flat(), ...(s.spellList || []), ...(Array.isArray(s.spells) ? s.spells : []),
      ...(s.cantrips || []), ...Object.values(s.spellsAt || {}).flat(), ...((s.casting || {}).spells || [])].filter((n) => !have.has(slug(n)));
  }

  /** The list names in a subclass, feat, race or subrace (or a list's options) that no list in use has. */
  const missingLists = (s) => [...(s.listPicks || []), ...(s.options || []).flatMap((o) => o.listPicks || [])].map((x) => x.list).filter((n, i, all) => !listGroups[slug(n)] && all.indexOf(n) === i);

  /**
   * Where a name is already used, for the forms ('' = free). Packs that are off count too. `except` is the entry being edited.
   * `owner`: the class of a subclass, or the race of a subrace.
   */
  function takenBy(kind, name, owner, except) {
    const srdRace = Object.keys(SRD_RACES).find((k) => same(k, owner || ''));
    const srd = {
      classes: () => Object.keys(SRD_CLASSES),
      subclasses: () => (classOf(owner) ? [classOf(owner).subclass.name] : []), spells: () => SRD_SPELLS.map((s) => s.name), feats: () => Object.keys(SRD_FEATS),
      backgrounds: () => Object.keys(SRD_BACKGROUNDS), items: () => [...WASD.WEAPONS, ...WASD.ARMOR].map((x) => x.name),
      races: () => Object.keys(SRD_RACES).flatMap((k) => [k, ...SRD_RACES[k].subraces.map((x) => x.name)]),
      subraces: () => (srdRace ? SRD_RACES[srdRace].subraces.map((x) => x.name) : []),
      lists: () => Object.keys(SRD_LISTS),
      classOptions: () => [],
      conditions: () => [...(WASD.rules.CONDITIONS || []).map((c) => c.name), 'Exhaustion'],
    }[kind]();
    if (srd.some((n) => same(n, name))) return 'the free rules (SRD)';
    const mine = (s) => (kind === 'subclasses' || kind === 'classOptions' ? s.class === owner : kind === 'subraces' ? same(s.race, owner) : true);
    const p = packs.find((x) => x[kind].some((s) => s !== except && same(s.name, name) && mine(s)));
    return p ? `the pack ${p.name}` : '';
  }

  WASD.packs = {
    list: () => packs,
    unreadableCount: () => unreadable.length,
    change,
    check,
    newId,
    slug,
    same,
    takenBy,
    missingSpells,
    missingLists,
    /** The choice group of an option list in use ('' when it isn't), and the lists a pick can name. */
    listGroup: (name) => listGroups[slug(name)] || '',
    /** The free rules' class picks a list can add options to, and the choice group of one. */
    addableLists: () => Object.keys(ADDABLE_LISTS),
    addsToGroup: (name) => ADDABLE_LISTS[name] || listGroups[slug(name)] || '',
    /** A list that adds to another pack's list that isn't in use: that list's name ('' when it is). */
    addsToMissing: (entry) => (entry.addsTo && !ADDABLE_LISTS[entry.addsTo] ? orphans.get(entry) || '' : ''),
    /** The start of the choice group ids of a pack subclass's picks: `${subGroupKey(class, name)}-skills`. */
    subGroupKey,
    listNames: () => [...Object.keys(SRD_LISTS), ...packs.flatMap((p) => p.lists.filter((l) => !l.addsTo).map((l) => l.name)).filter((n, i, all) => all.findIndex((x) => same(x, n)) === i)],
    clashOf: (entry) => clashes.get(entry) || '',
    /** A subrace whose race isn't in the app or a pack that is on: that race's name ('' when it is). */
    raceMissing: (entry) => orphans.get(entry) || '',
    /** The same for a subclass whose class isn't (or has no subclasses). */
    classMissing: (entry) => orphans.get(entry) || '',
    subclassesFor: (className) => (own(inUse, className) ? inUse[className] : []),
    packsFor, packsText, checkPacks, mergeIn, // packs inside character files (js/characters.js, js/character-store.js)
    conditions: () => conditionsInUse, // the pack conditions in use: [{ name, summary, ...effects, levels, duration, ends, pack }]
    conditionData: (name) => conditionsInUse.find((c) => same(c.name, name)) || null,
    ruleFrom, // (rule) -> the names of the packs that are on with that optional rule
    setting: () => { const p = packs.find((x) => x.on && x.setting); return p ? { ...p.setting, pack: p.name } : null; }, // the campaign setting in use, or null
    settingPacks: () => packs.filter((x) => x.on && x.setting).map((x) => x.name),
    cleanSetting: (v) => attempt(() => cleanSetting(v)),
    /** Does the setting offer this class / race in New character and Level Up? A pack's own always; one in no setting too. */
    allowsClass: (name) => { const st = packs.find((x) => x.on && x.setting); return !st || !st.setting.classes || !own(SRD_CLASSES, name) || st.setting.classes.includes(name); },
    allowsRace: (name) => { const st = packs.find((x) => x.on && x.setting); return !st || !st.setting.races || !own(SRD_RACES, name) || st.setting.races.includes(name); },
    PACK_RULES,
    /** The optional class features in use for a class (each with id, the slug of its name), and their picks' group ids. */
    classOptionsFor: (className) => (own(optionsInUse, className) ? optionsInUse[className] : []),
    optionGroupKey,
    items: () => itemsInUse,
    entriesOf,
    /** Check one entry: { value } or { error }. */
    checkEntry: (kind, s) => attempt(() => KINDS[kind].clean(s)),
    checkSubclass: (s) => attempt(() => cleanSubclass(s)),
    checkSpell: (s) => attempt(() => cleanSpell(s)),
    /** What Export writes to the file. */
    fileOf: (p) => ({ format: FORMAT, version: VERSION, id: p.id, name: p.name, ...Object.fromEntries(KIND_NAMES.filter((k) => p[k].length).map((k) => [k, p[k]])) }),
    KINDS, KIND_NAMES, SCHOOLS, DAMAGE, MAX, BAD,
  };

  load();
  rebuild();
})(window.WASD);
