/*
 * classes.js: class and race data for Level Up and the guided first-time build.
 * D&D 5e, 2014 rules, checked against the System Reference Document 5.1
 * (SRD 5.1). Summaries are short paraphrases written for this app,
 * not rulebook text.
 *
 * CLASSES (levels 1 to 10, WASD.CLASS_MAX_LEVEL). Each class has:
 *   hitDie, saves, blurb, suggested    basics and the suggested standard-array order
 *   start                              level 1 gear, suggested skills and spells for the guided build
 *   weaponProf, armorProf              SRD proficiencies (weapon categories or ids; light/medium/heavy/shield)
 *   skillChoice: { count, from, expertise }   SRD class skill proficiencies: choose `count` from `from`
 *                                      (null = any skill); Rogue also picks 2 for Expertise
 *   choices: [{ group, level, count }] picks such as invocations or Expertise (js/data/choices.js)
 *   fightingStyle: { from, options }   Fighting Style options (Fighter, Paladin, Ranger)
 *   casting                            spellcasting: ability, type (full, half, pact), cantrips and spells by level;
 *                                      read it with WASD.castingOf(class, subclass): a pack subclass can bring it
 *   resources                          limited uses shown on the Combat card (Rage, Ki points...)
 *   features: { level: [ { name, summary } ] }   class features gained at each level
 *   asi: [4, 8, ...]                   levels with an Ability Score Improvement (a Level Up step)
 *   track: { label: [value at 1, at 2, ...] }    class table numbers that change by level
 *   speedBonus, unarmored, saveAura, halfProf   class rules applied in js/core/rules.js
 *   subclass: { level, title, name, features, critOn, choices, ... }   the SRD's one subclass for
 *                                      the class, taken automatically at `level` (e.g. Fighter 3: Champion)
 *                                      unless a content pack has others: WASD.subclassesFor(class)
 * Classes from content packs (js/packs/packs.js) are added to WASD.classData while their pack is on, in this
 * shape, with `pack` (the pack's name). Code that lists or looks up classes reads WASD.classData each time.
 * RACES:
 *   - Every SRD race: Human, Elf, Dwarf, Halfling, Dragonborn, Gnome,
 *     Half-Elf, Half-Orc, Tiefling. Race and subrace are separate; the SRD
 *     has one subrace for Elf, Dwarf, Gnome and Halfling (see RACES below).
 * A level with no data (above 10) shows "no feature data" in Level Up,
 * so the app never invents rules.
 */
WASD.CLASS_MAX_LEVEL = 10;

/*
 * Fighting Style options (2014 rules, SRD 5.1; short paraphrases). `applied` says the app adds it to
 * the numbers for you (Dueling, Great Weapon Fighting and Two-Weapon Fighting use the equipped weapons);
 * Protection is a reaction, so it is shown as a reminder.
 * A class lists the options it can choose with fightingStyle: { from, options }.
 */
WASD.FIGHTING_STYLES = {
  Archery: { summary: '+2 bonus to attack rolls you make with ranged weapons.', applied: true },
  Defense: { summary: 'While you are wearing armor, +1 bonus to AC.', applied: true },
  Dueling: { summary: 'When you wield a melee weapon in one hand and no other weapons, +2 bonus to damage rolls with that weapon.', applied: true },
  'Great Weapon Fighting': { summary: 'When you roll a 1 or 2 on a damage die for a melee weapon attack with a weapon you wield in two hands, reroll the die and use the new roll. The weapon must be two-handed or versatile.', applied: true },
  Protection: { summary: 'When a creature you can see attacks a target other than you within 5 feet of you, use your reaction to impose disadvantage on the attack roll. You must be wielding a shield.' },
  'Two-Weapon Fighting': { summary: 'When you fight with two weapons, you can add your ability modifier to the damage of the second attack.', applied: true },
};

WASD.classData = {
  Barbarian: {
    // Limited uses tracked on the Combat card (Resources). recharge: 'short' = short or long rest.
    resources: [{ id: 'rage', name: 'Rage', table: [2, 2, 3, 3, 3, 4, 4, 4, 4, 4], recharge: 'long' }],
    hitDie: 12,
    saves: ['str', 'con'],
    skillChoice: { count: 2, from: ['Animal Handling', 'Athletics', 'Intimidation', 'Nature', 'Perception', 'Survival'] },
    unarmoredDefense: true, // can't be gained from a second class
    weaponProf: ['simple', 'martial'], // SRD 5.1 class proficiencies: categories or weapon ids (js/data/equipment.js)
    armorProf: ['light', 'medium', 'shield'],
    blurb: 'A fierce warrior who fights in a rage. Huge hit points, tough without armor.',
    suggested: { str: 15, con: 14, dex: 13, wis: 12, cha: 10, int: 8 },
    start: {
      armor: null,
      unarmored: { base: 10, add: ['dex', 'con'] }, // Unarmored Defense
      weapon: { id: 'greataxe', name: 'Greataxe', ability: 'str', dice: '1d12', type: 'slashing' },
      skills: { Athletics: 'proficient', Perception: 'proficient' },
    },
    asi: [4, 8],
    track: {
      Rages: [2, 2, 3, 3, 3, 4, 4, 4, 4, 4],
      'Rage damage': ['+2', '+2', '+2', '+2', '+2', '+2', '+2', '+2', '+3', '+3'],
    },
    speedBonus: { values: [0, 0, 0, 0, 10, 10, 10, 10, 10, 10], needs: 'noHeavyArmor', name: 'Fast Movement' },
    rageFrom: 1, recklessFrom: 2, feralInstinct: 7, indomitableMight: 18,           // used in js/core/rules.js and js/play/powers.js
    critDice: { name: 'Brutal Critical', steps: [[9, 1], [13, 2], [17, 3]] },       // extra weapon dice on a melee critical hit
    features: {
      1: [
        { name: 'Rage', summary: 'Bonus action, no heavy armor: advantage on Strength checks and saves, the Rage damage bonus on Strength melee weapon attacks, and resistance to bludgeoning, piercing and slashing damage. No spells. Lasts 1 minute. Uses per long rest: see Rages in the class table.' },
        { name: 'Unarmored Defense', summary: 'Without armor, your AC is 10 + Dexterity modifier + Constitution modifier (a shield still counts).' },
      ],
      2: [
        { name: 'Reckless Attack', summary: 'On your first attack of the turn, choose advantage on Strength melee weapon attacks this turn; attacks against you have advantage until your next turn.' },
        { name: 'Danger Sense', summary: 'Advantage on Dexterity saves against effects you can see, such as traps and spells, unless blinded, deafened or incapacitated.' },
      ],
      5: [
        { name: 'Extra Attack', summary: 'Attack twice, instead of once, when you take the Attack action.' },
        { name: 'Fast Movement', summary: 'Your speed increases by 10 feet while you aren’t wearing heavy armor (added to your speed).' },
      ],
      7: [{ name: 'Feral Instinct', summary: 'Advantage on initiative rolls. If surprised, you can still act on your first turn if you enter your rage first.' }],
      9: [{ name: 'Brutal Critical', summary: 'On a critical hit with a melee attack, roll one additional weapon damage die (added when you roll damage).' }],
    },
    subclass: {
      level: 3,
      title: 'Primal Path',
      name: 'Path of the Berserker',
      mindlessRage: 6,
      features: {
        3: [{ name: 'Frenzy', summary: 'When you rage you can frenzy: one melee weapon attack as a bonus action on each later turn of the rage. Afterwards you gain one level of exhaustion.' }],
        6: [{ name: 'Mindless Rage', summary: 'While raging you can’t be charmed or frightened; such effects on you are suspended for the rage.' }],
        10: [{ name: 'Intimidating Presence', summary: 'Action: frighten one creature within 30 feet that can see or hear you (Wisdom save, DC 8 + proficiency bonus + Charisma modifier) until the end of your next turn; extend it with your action.' }],
      },
    },
  },

  Bard: {
    // Limited uses tracked on the Combat card (Resources). recharge: 'short' = short or long rest.
    resources: [{ id: 'inspiration', name: 'Bardic Inspiration', ability: 'cha', min: 1, recharge: 'long', shortFrom: 5, dieFrom: 'Bardic Inspiration die' }],
    // Spellcasting (class table): cantrips known by level, spells known (or prepared count rule).
    casting: { ability: 'cha', type: 'full', from: 1, cantrips: [2, 2, 2, 3, 3, 3, 3, 3, 3, 4], known: [4, 5, 6, 7, 8, 9, 10, 11, 12, 14],
      suggested: { cantrips: ['Vicious Mockery', 'Light'], spells: ['Healing Word', 'Charm Person', 'Faerie Fire', 'Thunderwave'] } },
    hitDie: 8,
    saves: ['dex', 'cha'],
    skillChoice: { count: 3, from: null }, // any skill
    weaponProf: ['simple', 'hand-crossbow', 'longsword', 'rapier', 'shortsword'], // SRD 5.1 class proficiencies: categories or weapon ids (js/data/equipment.js)
    armorProf: ['light'],
    choices: [{ group: 'bardInstruments', level: 1, count: 3 }, { group: 'expertise', level: 3, count: 2 }, { group: 'expertise', level: 10, count: 2 }, { group: 'magicalSecrets', level: 10, count: 2 }], // picks on the Features card and in Level Up (js/data/choices.js)
    blurb: 'A magical performer. Inspires allies, knows a bit of everything, casts with Charisma.',
    suggested: { cha: 15, dex: 14, con: 13, wis: 12, int: 10, str: 8 },
    start: {
      armor: { id: 'leather', name: 'Leather armor', armor: { base: 11, maxDex: null } },
      weapon: { id: 'rapier', name: 'Rapier', ability: 'finesse', dice: '1d8', type: 'piercing' },
      skills: { Deception: 'proficient', Performance: 'proficient', Persuasion: 'proficient' },
      spellcasting: { ability: 'cha', slots: [{ level: 1, total: 2, used: 0 }], spells: [] },
    },
    asi: [4, 8],
    halfProf: { level: 2, roundUp: false }, // Jack of All Trades
    track: {
      'Bardic Inspiration die': ['d6', 'd6', 'd6', 'd6', 'd8', 'd8', 'd8', 'd8', 'd8', 'd10'],
      'Song of Rest die': [null, 'd6', 'd6', 'd6', 'd6', 'd6', 'd6', 'd6', 'd8', 'd8'],
    },
    features: {
      1: [
        { name: 'Spellcasting', summary: 'Cast bard spells you know, using Charisma. Choose them on the Spellcasting card.' },
        { name: 'Bardic Inspiration', summary: 'Bonus action: give a creature within 60 feet that can hear you an inspiration die to add to one check, attack or save in the next 10 minutes. Uses equal your Charisma modifier (at least 1) per long rest.' },
      ],
      2: [
        { name: 'Jack of All Trades', summary: 'Add half your proficiency bonus (rounded down) to ability checks that don’t already use it (added to your skills and checks).' },
        { name: 'Song of Rest', summary: 'Friendly creatures who spend hit dice during a short rest while hearing you regain an extra Song of Rest die of hit points.' },
      ],
      3: [{ name: 'Expertise', summary: 'Choose two of your skill proficiencies: your proficiency bonus is doubled for them. Choose on the Features card.' }],
      5: [{ name: 'Font of Inspiration', summary: 'You regain all Bardic Inspiration uses on a short or long rest.' }],
      6: [{ name: 'Countercharm', summary: 'Action: until the end of your next turn, you and friends within 30 feet have advantage on saves against being frightened or charmed.' }],
      10: [
        { name: 'Expertise', summary: 'Choose two more skill proficiencies to double your proficiency bonus for. Choose on the Features card.' },
        { name: 'Magical Secrets', summary: 'Learn two spells from any class’s list (a level you can cast, or cantrips); they count as bard spells known. Choose on the Features card.' },
      ],
    },
    subclass: {
      level: 3,
      title: 'Bard College',
      name: 'College of Lore',
      choices: [{ group: 'loreSkills', level: 3, count: 3 }, { group: 'loreSecrets', level: 6, count: 2 }], // picks on the Features card and in Level Up (js/data/choices.js)
      features: {
        3: [
          { name: 'Bonus Proficiencies', summary: 'Proficiency with three skills of your choice. Choose on the Features card.' },
          { name: 'Cutting Words', summary: 'Reaction: when a creature within 60 feet makes an attack roll, ability check or damage roll, spend a Bardic Inspiration use to subtract the die from it.' },
        ],
        6: [{ name: 'Additional Magical Secrets', summary: 'Learn two spells of your choice from any class (a level you can cast, or cantrips); they don’t count against your spells known. Choose on the Features card.' }],
      },
    },
  },

  Cleric: {
    // Limited uses tracked on the Combat card (Resources). recharge: 'short' = short or long rest.
    resources: [{ id: 'channel', name: 'Channel Divinity', table: [0, 1, 1, 1, 1, 2, 2, 2, 2, 2], recharge: 'short' },
      { id: 'intervention', name: 'Divine Intervention', from: 10, uses: 1, recharge: 'long', note: 'If your deity answers, you can’t use it again for 7 days.' }],
    // Spellcasting (class table): cantrips known by level, spells known (or prepared count rule).
    casting: { ability: 'wis', type: 'full', from: 1, cantrips: [3, 3, 3, 4, 4, 4, 4, 4, 4, 5], prepared: 'level',
      suggested: { cantrips: ['Sacred Flame', 'Guidance', 'Spare the Dying'], spells: ['Guiding Bolt', 'Healing Word', 'Shield of Faith', 'Command'] } },
    hitDie: 8,
    saves: ['wis', 'cha'],
    skillChoice: { count: 2, from: ['History', 'Insight', 'Medicine', 'Persuasion', 'Religion'] },
    weaponProf: ['simple'], // SRD 5.1 class proficiencies: categories or weapon ids (js/data/equipment.js)
    armorProf: ['light', 'medium', 'shield'],
    blurb: 'A divine spellcaster. Heals allies and wears armor. Life Domain.',
    suggested: { wis: 15, con: 14, str: 13, dex: 12, cha: 10, int: 8 },
    start: {
      armor: { id: 'scale-mail', name: 'Scale mail', armor: { base: 14, maxDex: 2 } },
      weapon: { id: 'mace', name: 'Mace', ability: 'str', dice: '1d6', type: 'bludgeoning' },
      skills: { Insight: 'proficient', Religion: 'proficient' },
      spellcasting: {
        ability: 'wis',
        slots: [{ level: 1, total: 2, used: 0 }],
        spells: [
          { name: 'Sacred Flame', level: 0 }, { name: 'Guidance', level: 0 }, { name: 'Spare the Dying', level: 0 },
          { name: 'Cure Wounds', level: 1 }, { name: 'Bless', level: 1 },
        ],
      },
    },
    asi: [4, 8],
    track: {
      'Channel Divinity uses per rest': [null, 1, 1, 1, 1, 2, 2, 2, 2, 2],
      'Destroy Undead (challenge rating)': [null, null, null, null, '1/2 or lower', '1/2 or lower', '1/2 or lower', '1 or lower', '1 or lower', '1 or lower'],
    },
    features: {
      1: [{ name: 'Spellcasting', summary: 'Cast cleric spells using Wisdom. Prepare your spells each day.' }],
      2: [
        { name: 'Channel Divinity', summary: 'Channel divine energy for Turn Undead or your domain’s effect. Uses per short or long rest are in the class table.' },
        { name: 'Channel Divinity: Turn Undead', summary: 'Action: each undead within 30 feet that can see or hear you makes a Wisdom save. On a failure it is turned for 1 minute or until it takes damage.' },
      ],
      5: [{ name: 'Destroy Undead', summary: 'An undead that fails its save against Turn Undead is destroyed if its challenge rating is at or below the value in the class table.' }],
      10: [{ name: 'Divine Intervention', summary: 'Action: ask your deity for help and roll percentile dice. If you roll your cleric level or lower, the deity intervenes; then you can’t use this for 7 days. Otherwise, try again after a long rest.' }],
    },
    subclass: {
      level: 1, // chosen at 1st level in 2014 rules; the Life Domain is the only domain in the SRD
      title: 'Divine Domain',
      name: 'Life Domain',
      armorProf: ['heavy'], // Bonus Proficiency
      strike: { name: 'Divine Strike', steps: [[8, 1], [14, 2]], die: 'd8', type: 'radiant' }, // extra damage once per turn
      // Domain spells: always prepared, don't count against the prepared limit (by cleric level gained).
      alwaysPrepared: { 1: ['Bless', 'Cure Wounds'], 3: ['Lesser Restoration', 'Spiritual Weapon'], 5: ['Beacon of Hope', 'Revivify'], 7: ['Death Ward', 'Guardian of Faith'], 9: ['Mass Cure Wounds', 'Raise Dead'] },
      features: {
        1: [
          { name: 'Divine Domain: Life', summary: 'Your domain. Bless and Cure Wounds are always prepared and don’t count against your prepared spells.' },
          { name: 'Bonus Proficiency', summary: 'Life Domain: proficiency with heavy armor.' },
          { name: 'Disciple of Life', summary: 'Life Domain: when a spell of 1st level or higher restores hit points, the creature regains an extra 2 + the spell’s level.' },
        ],
        2: [{ name: 'Channel Divinity: Preserve Life', summary: 'Action: restore hit points equal to five times your cleric level, split among creatures within 30 feet, none above half its hit point maximum. Not on undead or constructs.' }],
        6: [{ name: 'Blessed Healer', summary: 'When a spell of 1st level or higher that you cast heals someone else, you regain 2 + the spell’s level hit points.' }],
        8: [{ name: 'Divine Strike', summary: 'Once on each of your turns, a weapon hit deals an extra 1d8 radiant damage (2d8 at 14th level).' }],
      },
    },
  },

  Druid: {
    // Limited uses tracked on the Combat card (Resources). recharge: 'short' = short or long rest.
    resources: [{ id: 'wildshape', name: 'Wild Shape', from: 2, uses: 2, recharge: 'short' }],
    // Spellcasting (class table): cantrips known by level, spells known (or prepared count rule).
    casting: { ability: 'wis', type: 'full', from: 1, cantrips: [2, 2, 2, 3, 3, 3, 3, 3, 3, 4], prepared: 'level',
      suggested: { cantrips: ['Produce Flame', 'Guidance'], spells: ['Cure Wounds', 'Entangle', 'Faerie Fire', 'Thunderwave'] } },
    hitDie: 8,
    saves: ['int', 'wis'],
    skillChoice: { count: 2, from: ['Arcana', 'Animal Handling', 'Insight', 'Medicine', 'Nature', 'Perception', 'Religion', 'Survival'] },
    weaponProf: ['club', 'dagger', 'dart', 'javelin', 'mace', 'quarterstaff', 'scimitar', 'sickle', 'sling', 'spear'], // SRD 5.1 class proficiencies: categories or weapon ids (js/data/equipment.js)
    armorProf: ['light', 'medium', 'shield'],
    tools: ['Herbalism kit'], languages: ['Druidic'], // Proficiencies: Tools; Druidic
    blurb: 'A priest of nature. Casts with Wisdom and can take the shape of beasts.',
    suggested: { wis: 15, con: 14, dex: 13, int: 12, cha: 10, str: 8 },
    start: {
      armor: { id: 'leather', name: 'Leather armor', armor: { base: 11, maxDex: null } },
      weapon: { id: 'scimitar', name: 'Scimitar', ability: 'finesse', dice: '1d6', type: 'slashing' },
      skills: { Nature: 'proficient', Perception: 'proficient' },
      spellcasting: { ability: 'wis', slots: [{ level: 1, total: 2, used: 0 }], spells: [] },
    },
    asi: [4, 8],
    track: {
      'Wild Shape: highest beast CR': [null, '1/4, no flying or swimming', '1/4, no flying or swimming', '1/2, no flying', '1/2, no flying', '1/2, no flying', '1/2, no flying', '1', '1', '1'],
    },
    features: {
      1: [
        { name: 'Druidic', summary: 'You know Druidic, the secret language of druids, and can leave hidden messages in it.' },
        { name: 'Spellcasting', summary: 'Cast druid spells using Wisdom; prepare them each day. Choose them on the Spellcasting card.' },
      ],
      2: [{ name: 'Wild Shape', summary: 'Action: turn into a beast you have seen, up to the challenge rating in the class table, for up to half your druid level in hours. Twice per short or long rest.' }],
      4: [{ name: 'Wild Shape improvement', summary: 'Beasts up to challenge rating 1/2, without a flying speed.' }],
      8: [{ name: 'Wild Shape improvement', summary: 'Beasts up to challenge rating 1, now with flying speeds.' }],
    },
    subclass: {
      level: 2,
      title: 'Druid Circle',
      name: 'Circle of the Land',
      choices: [{ group: 'landCircle', level: 2, count: 1 }, { group: 'druidCantrip', level: 2, count: 1 }], // picks on the Features card and in Level Up (js/data/choices.js)
      resources: [{ id: 'naturalrecovery', name: 'Natural Recovery', from: 2, uses: 1, recharge: 'long', note: 'Used during a short rest.' }],
      features: {
        2: [
          { name: 'Bonus Cantrip', summary: 'Learn one extra druid cantrip of your choice. Choose on the Features card.' },
          { name: 'Natural Recovery', summary: 'Once per long rest, during a short rest, recover spent spell slots with a combined level up to half your druid level (rounded up), none of 6th level or higher.' },
          { name: 'Circle Spells', summary: 'Choose a land (arctic, coast, desert, forest, grassland, mountain or swamp). At 3rd, 5th, 7th and 9th level you gain its circle spells, always prepared. Choose on the Features card.' },
        ],
        6: [{ name: 'Land’s Stride', summary: 'Nonmagical difficult terrain costs no extra movement; nonmagical plants don’t slow or hurt you; advantage on saves against magically created plants that impede movement.' }],
        10: [{ name: 'Nature’s Ward', summary: 'Elementals and fey can’t charm or frighten you, and you are immune to poison and disease.' }],
      },
    },
  },

  Fighter: {
    // Limited uses tracked on the Combat card (Resources). recharge: 'short' = short or long rest.
    resources: [{ id: 'secondwind', name: 'Second Wind', uses: 1, recharge: 'short' },
      { id: 'actionsurge', name: 'Action Surge', from: 2, uses: 1, recharge: 'short' },
      { id: 'indomitable', name: 'Indomitable', from: 9, uses: 1, recharge: 'long', note: 'After a saving throw, the reroll button is under Last roll on the Abilities card.' }],
    hitDie: 10,
    saves: ['str', 'con'],
    skillChoice: { count: 2, from: ['Acrobatics', 'Animal Handling', 'Athletics', 'History', 'Insight', 'Intimidation', 'Perception', 'Survival'] },
    weaponProf: ['simple', 'martial'], // SRD 5.1 class proficiencies: categories or weapon ids (js/data/equipment.js)
    armorProf: ['light', 'medium', 'heavy', 'shield'],
    blurb: 'A trained warrior. Heavy armor, strong weapons, hard to take down.',
    suggested: { str: 15, con: 14, dex: 13, wis: 12, cha: 10, int: 8 },
    start: {
      armor: { id: 'chain-mail', name: 'Chain mail', armor: { base: 16, addDex: false } },
      weapon: { id: 'longsword', name: 'Longsword', ability: 'str', dice: '1d8', type: 'slashing' },
      skills: { Athletics: 'proficient', Perception: 'proficient' },
    },
    asi: [4, 6, 8],
    fightingStyle: { from: 1, options: ['Archery', 'Defense', 'Dueling', 'Great Weapon Fighting', 'Protection', 'Two-Weapon Fighting'] },
    features: {
      1: [
        { name: 'Fighting Style', summary: 'Pick a combat specialty: Archery (+2 to hit with ranged weapons), Defense (+1 AC in armor), Dueling, Great Weapon Fighting, Protection or Two-Weapon Fighting. Choose it on the Features card. Everything but Protection is added to your attacks and AC for you.' },
        { name: 'Second Wind', summary: 'Use a bonus action to regain 1d10 + fighter level HP. Then you need a short or long rest to use it again.' },
      ],
      2: [{ name: 'Action Surge', summary: 'On your turn, take one additional action. Once per short or long rest.' }],
      5: [{ name: 'Extra Attack', summary: 'Attack twice, instead of once, when you take the Attack action.' }],
      9: [{ name: 'Indomitable', summary: 'Reroll a saving throw you fail; you must use the new roll. Once per long rest.' }],
    },
    subclass: {
      level: 3,
      title: 'Martial Archetype',
      name: 'Champion',
      critOn: { level: 3, roll: 19 }, // Improved Critical: weapon attacks crit on 19 or 20
      extraFightingStyle: 10,         // Additional Fighting Style
      halfProf: { level: 7, roundUp: true, abilities: ['str', 'dex', 'con'] }, // Remarkable Athlete
      features: {
        3: [{ name: 'Improved Critical', summary: 'Your weapon attacks score a critical hit on a roll of 19 or 20.' }],
        7: [{ name: 'Remarkable Athlete', summary: 'Add half your proficiency bonus (round up) to Strength, Dexterity and Constitution checks that don’t already use it. Running long jumps go farther by your Strength modifier in feet.' }],
        10: [{ name: 'Additional Fighting Style', summary: 'Choose a second Fighting Style option. Choose it on the Features card.' }],
      },
    },
  },

  Monk: {
    // Limited uses tracked on the Combat card (Resources). recharge: 'short' = short or long rest.
    resources: [{ id: 'ki', name: 'Ki points', from: 2, levelPool: true, pool: true, recharge: 'short' }],
    hitDie: 8,
    saves: ['str', 'dex'],
    skillChoice: { count: 2, from: ['Acrobatics', 'Athletics', 'History', 'Insight', 'Religion', 'Stealth'] },
    weaponProf: ['simple', 'shortsword'], // SRD 5.1 class proficiencies: categories or weapon ids (js/data/equipment.js)
    armorProf: [],
    choices: [{ group: 'monkTool', level: 1, count: 1 }], // picks on the Features card
    blurb: 'A martial artist. Fast, hard to hit without armor, strikes with fists and ki.',
    suggested: { dex: 15, wis: 14, con: 13, str: 12, int: 10, cha: 8 },
    start: {
      armor: null,
      unarmored: { base: 10, add: ['dex', 'wis'] }, // Unarmored Defense
      weapon: { id: 'shortsword', name: 'Shortsword', ability: 'finesse', dice: '1d6', type: 'piercing' },
      martialArts: true, // adds an "Unarmed strike" attack with the Martial Arts die
      skills: { Acrobatics: 'proficient', Stealth: 'proficient' },
    },
    asi: [4, 8],
    track: {
      'Ki points': [null, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      'Unarmored Movement': [null, '+10 ft', '+10 ft', '+10 ft', '+10 ft', '+15 ft', '+15 ft', '+15 ft', '+15 ft', '+20 ft'],
    },
    speedBonus: { values: [0, 10, 10, 10, 10, 15, 15, 15, 15, 20], needs: 'noArmor', name: 'Unarmored Movement' }, // no armor and no shield
    unarmoredDefense: true, // can't be gained from a second class
    unarmoredNoShield: true, // Unarmored Defense and Unarmored Movement only work without a shield
    features: {
      1: [
        { name: 'Unarmored Defense', summary: 'Without armor or a shield, your AC is 10 + Dexterity modifier + Wisdom modifier.' },
        { name: 'Martial Arts', summary: 'With unarmed strikes and monk weapons (shortswords, simple melee weapons that aren’t two-handed or heavy): use Dexterity, roll the Martial Arts die for damage, and make one unarmed strike as a bonus action after attacking.' },
      ],
      2: [
        { name: 'Ki', summary: 'Ki points (class table), regained on a short or long rest. Ki save DC = 8 + proficiency bonus + Wisdom modifier. Flurry of Blows (1 ki: two unarmed strikes as a bonus action), Patient Defense (1 ki: Dodge as a bonus action), Step of the Wind (1 ki: Disengage or Dash as a bonus action, double jump).' },
        { name: 'Unarmored Movement', summary: 'Without armor or a shield, your speed goes up (class table; added to your speed).' },
      ],
      3: [{ name: 'Deflect Missiles', summary: 'Reaction: when hit by a ranged weapon attack, reduce the damage by 1d10 + Dexterity modifier + monk level. If it reaches 0, catch the missile and throw it for 1 ki point.' }],
      4: [{ name: 'Slow Fall', summary: 'Reaction: reduce falling damage by five times your monk level.' }],
      5: [
        { name: 'Extra Attack', summary: 'Attack twice, instead of once, when you take the Attack action.' },
        { name: 'Stunning Strike', summary: 'When you hit with a melee weapon attack, spend 1 ki: the target makes a Constitution save or is stunned until the end of your next turn.' },
      ],
      6: [{ name: 'Ki-Empowered Strikes', summary: 'Your unarmed strikes count as magical against resistance and immunity.' }],
      7: [
        { name: 'Evasion', summary: 'When an effect lets you make a Dexterity save for half damage, you take no damage on a success and half on a failure.' },
        { name: 'Stillness of Mind', summary: 'Action: end one effect on yourself that is charming or frightening you.' },
      ],
      9: [{ name: 'Unarmored Movement improvement', summary: 'Move along vertical surfaces and across liquids on your turn without falling.' }],
      10: [{ name: 'Purity of Body', summary: 'You are immune to disease and poison.' }],
    },
    subclass: {
      level: 3,
      title: 'Monastic Tradition',
      name: 'Way of the Open Hand',
      resources: [{ id: 'wholeness', name: 'Wholeness of Body', from: 6, uses: 1, recharge: 'long' }],
      features: {
        3: [{ name: 'Open Hand Technique', summary: 'When a Flurry of Blows attack hits: the target makes a Dexterity save or falls prone, or a Strength save or is pushed 15 feet, or it can’t take reactions until the end of your next turn.' }],
        6: [{ name: 'Wholeness of Body', summary: 'Action: regain hit points equal to three times your monk level. Once per long rest.' }],
      },
    },
  },

  Paladin: {
    // Limited uses tracked on the Combat card (Resources). recharge: 'short' = short or long rest.
    resources: [{ id: 'layonhands', name: 'Lay on Hands', perLevel: 5, pool: true, recharge: 'long', unit: 'hit points' },
      { id: 'divinesense', name: 'Divine Sense', ability: 'cha', plus: 1, min: 1, recharge: 'long' },
      { id: 'channel', name: 'Channel Divinity', from: 3, uses: 1, recharge: 'short' }],
    // Spellcasting (class table): cantrips known by level, spells known (or prepared count rule).
    casting: { ability: 'cha', type: 'half', from: 2, cantrips: null, prepared: 'halfLevel' },
    hitDie: 10,
    saves: ['wis', 'cha'],
    skillChoice: { count: 2, from: ['Athletics', 'Insight', 'Intimidation', 'Medicine', 'Persuasion', 'Religion'] },
    weaponProf: ['simple', 'martial'], // SRD 5.1 class proficiencies: categories or weapon ids (js/data/equipment.js)
    armorProf: ['light', 'medium', 'heavy', 'shield'],
    blurb: 'A holy knight bound by an oath. Heavy armor, healing hands and smiting strikes.',
    suggested: { str: 15, cha: 14, con: 13, wis: 12, dex: 10, int: 8 },
    start: {
      armor: { id: 'chain-mail', name: 'Chain mail', armor: { base: 16, addDex: false } },
      weapon: { id: 'longsword', name: 'Longsword', ability: 'str', dice: '1d8', type: 'slashing' },
      skills: { Athletics: 'proficient', Persuasion: 'proficient' },
    },
    asi: [4, 8],
    saveAura: { level: 6, ability: 'cha', min: 1 }, // Aura of Protection, on your own saves
    track: {
      'Lay on Hands pool (hit points)': [5, 10, 15, 20, 25, 30, 35, 40, 45, 50],
    },
    fightingStyle: { from: 2, options: ['Defense', 'Dueling', 'Great Weapon Fighting', 'Protection'] },
    features: {
      1: [
        { name: 'Divine Sense', summary: 'Action: until the end of your next turn, sense celestials, fiends and undead within 60 feet that aren’t behind total cover, and consecrated or desecrated places. Uses: 1 + your Charisma modifier per long rest.' },
        { name: 'Lay on Hands', summary: 'Action: touch a creature to restore hit points from your pool (five times your paladin level, refilled on a long rest), or spend 5 to cure one disease or poison. Not on undead or constructs.' },
      ],
      2: [
        { name: 'Fighting Style', summary: 'Pick a combat specialty: Defense (+1 AC in armor), Dueling, Great Weapon Fighting or Protection. Choose it on the Features card. Everything but Protection is added to your attacks and AC for you.' },
        { name: 'Spellcasting', summary: 'Cast paladin spells using Charisma; prepare them each day. Choose them on the Spellcasting card.' },
        { name: 'Divine Smite', summary: 'When you hit with a melee weapon attack, spend a spell slot for extra radiant damage: 2d8 for a 1st-level slot, +1d8 per slot level above 1st (up to 5d8), +1d8 against undead or fiends.' },
      ],
      3: [{ name: 'Divine Health', summary: 'You are immune to disease.' }],
      5: [{ name: 'Extra Attack', summary: 'Attack twice, instead of once, when you take the Attack action.' }],
      6: [{ name: 'Aura of Protection', summary: 'You and friendly creatures within 10 feet add your Charisma modifier (at least +1) to saving throws while you are conscious. Added to your own saves.' }],
      10: [{ name: 'Aura of Courage', summary: 'You and friendly creatures within 10 feet can’t be frightened while you are conscious.' }],
    },
    subclass: {
      level: 3,
      title: 'Sacred Oath',
      name: 'Oath of Devotion',
      sacredWeapon: 3,
      // Oath spells: always prepared, don't count against the prepared limit (by paladin level gained).
      alwaysPrepared: { 3: ['Protection from Evil and Good', 'Sanctuary'], 5: ['Lesser Restoration', 'Zone of Truth'], 9: ['Beacon of Hope', 'Dispel Magic'] },
      features: {
        3: [
          { name: 'Oath Spells', summary: 'Always prepared: protection from evil and good and sanctuary (3rd), lesser restoration and zone of truth (5th), beacon of hope and dispel magic (9th).' },
          { name: 'Channel Divinity: Sacred Weapon', summary: 'Action: for 1 minute, add your Charisma modifier (at least +1) to attack rolls with one weapon you hold; it sheds bright light and counts as magical. Once per short or long rest (Channel Divinity).' },
          { name: 'Channel Divinity: Turn the Unholy', summary: 'Action: each fiend or undead within 30 feet that can hear you makes a Wisdom save or is turned for 1 minute or until it takes damage.' },
        ],
        7: [{ name: 'Aura of Devotion', summary: 'You and friendly creatures within 10 feet can’t be charmed while you are conscious.' }],
      },
    },
  },

  Ranger: {
    // Spellcasting (class table): cantrips known by level, spells known (or prepared count rule).
    casting: { ability: 'wis', type: 'half', from: 2, cantrips: null, known: [0, 2, 3, 3, 4, 4, 5, 5, 6, 6] },
    hitDie: 10,
    saves: ['str', 'dex'],
    skillChoice: { count: 3, from: ['Animal Handling', 'Athletics', 'Insight', 'Investigation', 'Nature', 'Perception', 'Stealth', 'Survival'] },
    weaponProf: ['simple', 'martial'], // SRD 5.1 class proficiencies: categories or weapon ids (js/data/equipment.js)
    armorProf: ['light', 'medium', 'shield'],
    choices: [{ group: 'favoredEnemy', level: 1, count: 1 }, { group: 'favoredEnemy', level: 6, count: 1 }, { group: 'favoredTerrain', level: 1, count: 1 }, { group: 'favoredTerrain', level: 6, count: 1 }, { group: 'favoredTerrain', level: 10, count: 1 }], // picks on the Features card and in Level Up (js/data/choices.js)
    blurb: 'A hunter and tracker of the wilds. Skilled with bows, later casts nature spells.',
    suggested: { dex: 15, wis: 14, con: 13, str: 12, int: 10, cha: 8 },
    start: {
      armor: { id: 'leather', name: 'Leather armor', armor: { base: 11, maxDex: null } },
      weapon: { id: 'longbow', name: 'Longbow', ability: 'dex', dice: '1d8', type: 'piercing', range: '150/600 ft' },
      skills: { Perception: 'proficient', Stealth: 'proficient', Survival: 'proficient' },
    },
    asi: [4, 8],
    fightingStyle: { from: 2, options: ['Archery', 'Defense', 'Dueling', 'Two-Weapon Fighting'] },
    features: {
      1: [
        { name: 'Favored Enemy', summary: 'Choose a type of enemy (or two kinds of humanoid): advantage on Survival checks to track them and on Intelligence checks to recall information about them, and you learn one of their languages. Choose on the Features card.' },
        { name: 'Natural Explorer', summary: 'Choose a favored terrain. There your proficiency bonus is doubled on Intelligence and Wisdom checks about it with a skill you’re proficient in. You aren’t slowed by difficult terrain, can’t get lost by nonmagical means, and travel, forage and track better. Choose on the Features card.' },
      ],
      2: [
        { name: 'Fighting Style', summary: 'Pick a combat specialty: Archery (+2 to hit with ranged weapons), Defense (+1 AC in armor), Dueling or Two-Weapon Fighting. Choose it on the Features card. Everything but Protection is added to your attacks and AC for you.' },
        { name: 'Spellcasting', summary: 'Cast ranger spells you know, using Wisdom. Choose them on the Spellcasting card.' },
      ],
      3: [{ name: 'Primeval Awareness', summary: 'Action and a ranger spell slot: for 1 minute per slot level, sense whether aberrations, celestials, dragons, elementals, fey, fiends or undead are within 1 mile (6 in favored terrain).' }],
      5: [{ name: 'Extra Attack', summary: 'Attack twice, instead of once, when you take the Attack action.' }],
      6: [{ name: 'Favored Enemy and Natural Explorer improvements', summary: 'Choose one more favored enemy (and its language) and one more favored terrain. Choose on the Features card.' }],
      8: [{ name: 'Land’s Stride', summary: 'Nonmagical difficult terrain costs no extra movement; nonmagical plants don’t slow or hurt you; advantage on saves against magically created plants that impede movement.' }],
      10: [
        { name: 'Natural Explorer improvement', summary: 'Choose one more favored terrain. Choose on the Features card.' },
        { name: 'Hide in Plain Sight', summary: 'Spend 1 minute making camouflage. While you stay still against a solid surface, you add +10 to Stealth checks; moving or acting ends it.' },
      ],
    },
    subclass: {
      level: 3,
      title: 'Ranger Archetype',
      name: 'Hunter',
      choices: [{ group: 'huntersPrey', level: 3, count: 1 }, { group: 'defensiveTactics', level: 7, count: 1 }], // picks on the Features card and in Level Up (js/data/choices.js)
      features: {
        3: [{ name: 'Hunter’s Prey', summary: 'Choose one: Colossus Slayer (once per turn, +1d8 damage to a creature below its hit point maximum), Giant Killer (reaction attack when a Large or larger creature within 5 feet attacks you) or Horde Breaker (once per turn, an extra attack on another creature within 5 feet of your target). Choose on the Features card.' }],
        7: [{ name: 'Defensive Tactics', summary: 'Choose one: Escape the Horde (opportunity attacks against you have disadvantage), Multiattack Defense (+4 AC against a creature’s later attacks after it hits you this turn) or Steel Will (advantage on saves against being frightened). Choose on the Features card.' }],
      },
    },
  },

  Rogue: {
    hitDie: 8,
    saves: ['dex', 'int'],
    skillChoice: { count: 4, from: ['Acrobatics', 'Athletics', 'Deception', 'Insight', 'Intimidation', 'Investigation', 'Perception', 'Performance', 'Persuasion', 'Sleight of Hand', 'Stealth'], expertise: 2 },
    weaponProf: ['simple', 'hand-crossbow', 'longsword', 'rapier', 'shortsword'], // SRD 5.1 class proficiencies: categories or weapon ids (js/data/equipment.js)
    armorProf: ['light'],
    tools: ['Thieves’ tools'], languages: ['Thieves’ cant'], // Proficiencies: Tools; Thieves' Cant
    choices: [{ group: 'expertise', level: 6, count: 2 }], // picks on the Features card and in Level Up (js/data/choices.js)
    blurb: 'A sneaky expert. Skills, stealth and big hits with Sneak Attack.',
    suggested: { dex: 15, con: 14, wis: 13, int: 12, cha: 10, str: 8 },
    start: {
      armor: { id: 'leather', name: 'Leather armor', armor: { base: 11, maxDex: null } },
      weapon: { id: 'shortsword', name: 'Shortsword', ability: 'finesse', dice: '1d6', type: 'piercing' },
      skills: { Stealth: 'expertise', 'Sleight of Hand': 'expertise', Acrobatics: 'proficient', Perception: 'proficient' },
      sneakAttack: true,
    },
    asi: [4, 8, 10],
    features: {
      1: [
        { name: 'Expertise', summary: 'Double proficiency bonus on two chosen skills.' },
        { name: 'Sneak Attack', summary: 'Once per turn, extra damage when you hit with a finesse or ranged weapon and have advantage, or an ally is next to the target and you don’t have disadvantage.' },
        { name: "Thieves' Cant", summary: 'Secret slang and signs shared by rogues.' },
      ],
      2: [{ name: 'Cunning Action', summary: 'Dash, Disengage, or Hide as a bonus action.' }],
      5: [
        { name: 'Uncanny Dodge', summary: 'When an attacker you can see hits you, use your reaction to halve that attack’s damage.' },
      ],
      6: [{ name: 'Expertise', summary: 'Choose two more skill proficiencies (or one and thieves’ tools): your proficiency bonus is doubled for them. Choose on the Features card.' }],
      7: [{ name: 'Evasion', summary: 'When an effect lets you make a Dexterity save for half damage, you take no damage on a success and half on a failure.' }],
    },
    subclass: {
      level: 3,
      title: 'Roguish Archetype',
      name: 'Thief',
      features: {
        3: [
          { name: 'Fast Hands', summary: 'Use an object or thieves’ tools as a bonus action.' },
          { name: 'Second-Story Work', summary: 'Climb at full speed; longer running jumps.' },
        ],
        9: [{ name: 'Supreme Sneak', summary: 'Advantage on Dexterity (Stealth) checks if you move no more than half your speed that turn.' }],
      },
    },
  },

  Sorcerer: {
    // Limited uses tracked on the Combat card (Resources). recharge: 'short' = short or long rest.
    resources: [{ id: 'sorcery', name: 'Sorcery points', from: 2, levelPool: true, pool: true, recharge: 'long' }],
    // Spellcasting (class table): cantrips known by level, spells known (or prepared count rule).
    casting: { ability: 'cha', type: 'full', from: 1, cantrips: [4, 4, 4, 5, 5, 5, 5, 5, 5, 6], known: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
      suggested: { cantrips: ['Fire Bolt', 'Ray of Frost', 'Light', 'Prestidigitation'], spells: ['Magic Missile', 'Shield'] } },
    hitDie: 6,
    saves: ['con', 'cha'],
    skillChoice: { count: 2, from: ['Arcana', 'Deception', 'Insight', 'Intimidation', 'Persuasion', 'Religion'] },
    weaponProf: ['dagger', 'dart', 'sling', 'quarterstaff', 'light-crossbow'], // SRD 5.1 class proficiencies: categories or weapon ids (js/data/equipment.js)
    armorProf: [],
    choices: [{ group: 'metamagic', level: 3, count: 2 }, { group: 'metamagic', level: 10, count: 1 }], // picks on the Features card and in Level Up (js/data/choices.js)
    blurb: 'Born with magic in the blood. Casts with Charisma and bends spells with sorcery points.',
    suggested: { cha: 15, con: 14, dex: 13, wis: 12, int: 10, str: 8 },
    start: {
      armor: null,
      weapon: { id: 'light-crossbow', name: 'Light crossbow', ability: 'dex', dice: '1d8', type: 'piercing', range: '80/320 ft' },
      skills: { Arcana: 'proficient', Persuasion: 'proficient' },
      spellcasting: { ability: 'cha', slots: [{ level: 1, total: 2, used: 0 }], spells: [] },
      dragonAncestor: true, // the guided build asks for the Draconic Bloodline's dragon
    },
    flexibleCasting: true, // sorcery points to spell slots and back (js/play/powers.js)
    asi: [4, 8],
    track: {
      'Sorcery points': [null, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      'Metamagic options known': [null, null, 2, 2, 2, 2, 2, 2, 2, 3],
    },
    features: {
      1: [{ name: 'Spellcasting', summary: 'Cast sorcerer spells you know, using Charisma. Choose them on the Spellcasting card.' }],
      2: [{ name: 'Font of Magic', summary: 'Sorcery points (class table), regained on a long rest. Flexible Casting: turn a spell slot into sorcery points equal to its level, or create a slot (2 points for 1st level, 3 for 2nd, 5 for 3rd, 6 for 4th, 7 for 5th).' }],
      3: [{ name: 'Metamagic', summary: 'Learn two Metamagic options to change spells with sorcery points: Careful, Distant, Empowered, Extended, Heightened, Quickened, Subtle or Twinned Spell. One per spell (Empowered can combine). Choose on the Features card.' }],
      10: [{ name: 'Metamagic', summary: 'Learn one more Metamagic option. Choose on the Features card.' }],
    },
    subclass: {
      level: 1, // chosen at 1st level; Draconic Bloodline is the only sorcerous origin in the SRD
      title: 'Sorcerous Origin',
      name: 'Draconic Bloodline',
      hpPerLevel: 1, // Draconic Resilience
      hpPerLevelName: 'Draconic Resilience',
      unarmored: { base: 13, add: ['dex'] }, // Draconic Resilience: 13 + Dexterity without armor
      features: {
        1: [
          { name: 'Dragon Ancestor', summary: 'Your dragon ancestor sets a damage type used by later features. You speak Draconic, and double your proficiency bonus on Charisma checks with dragons.' },
          { name: 'Draconic Resilience', summary: 'Your hit point maximum goes up by 1 per sorcerer level, and without armor your AC is 13 + your Dexterity modifier (both added for you).' },
        ],
        6: [{ name: 'Elemental Affinity', summary: 'When you cast a spell of your dragon’s damage type, add your Charisma modifier to one damage roll; spend 1 sorcery point for resistance to that type for 1 hour.' }],
      },
    },
  },

  Warlock: {
    // Spellcasting (class table): cantrips known by level, spells known (or prepared count rule).
    casting: { ability: 'cha', type: 'pact', from: 1, cantrips: [2, 2, 2, 3, 3, 3, 3, 3, 3, 4], known: [2, 3, 4, 5, 6, 7, 8, 9, 10, 10],
      suggested: { cantrips: ['Eldritch Blast', 'Chill Touch'], spells: ['Hellish Rebuke', 'Charm Person'] } },
    hitDie: 8,
    saves: ['wis', 'cha'],
    skillChoice: { count: 2, from: ['Arcana', 'Deception', 'History', 'Intimidation', 'Investigation', 'Nature', 'Religion'] },
    weaponProf: ['simple'], // SRD 5.1 class proficiencies: categories or weapon ids (js/data/equipment.js)
    armorProf: ['light'],
    choices: [{ group: 'invocations', level: 2, count: 2 }, { group: 'invocations', level: 5, count: 1 }, { group: 'invocations', level: 7, count: 1 }, { group: 'invocations', level: 9, count: 1 }, { group: 'pactBoon', level: 3, count: 1 }, { group: 'tomeCantrips', level: 3, count: 3 }], // picks on the Features card and in Level Up (js/data/choices.js)
    blurb: 'Gained magic through a pact with a powerful patron. Few spell slots that come back on a short rest.',
    suggested: { cha: 15, con: 14, dex: 13, wis: 12, int: 10, str: 8 },
    start: {
      armor: { id: 'leather', name: 'Leather armor', armor: { base: 11, maxDex: null } },
      weapon: { id: 'light-crossbow', name: 'Light crossbow', ability: 'dex', dice: '1d8', type: 'piercing', range: '80/320 ft' },
      skills: { Arcana: 'proficient', Deception: 'proficient' },
      spellcasting: { ability: 'cha', slots: [{ level: 1, total: 1, used: 0 }], spells: [] },
    },
    asi: [4, 8],
    track: {
      'Pact Magic slots': [1, 2, 2, 2, 2, 2, 2, 2, 2, 2],
      'Pact slot level': ['1st', '1st', '2nd', '2nd', '3rd', '3rd', '4th', '4th', '5th', '5th'],
      'Eldritch invocations known': [null, 2, 2, 2, 3, 3, 4, 4, 5, 5],
    },
    features: {
      1: [{ name: 'Pact Magic', summary: 'Cast warlock spells you know, using Charisma. All your spell slots are the same level (class table) and come back on a short or long rest. Choose them on the Spellcasting card.' }],
      2: [{ name: 'Eldritch Invocations', summary: 'Learn magical abilities from your patron (number known in the class table). Some need a certain level or Pact Boon. Choose on the Features card.' }],
      3: [{ name: 'Pact Boon', summary: 'Choose one: Pact of the Chain (find familiar, with special forms), Pact of the Blade (summon a magic pact weapon) or Pact of the Tome (a Book of Shadows with three cantrips from any class). Choose on the Features card.' }],
    },
    subclass: {
      level: 1, // chosen at 1st level; the Fiend is the only otherworldly patron in the SRD
      title: 'Otherworldly Patron',
      name: 'The Fiend',
      // Expanded Spell List: more spells to choose from (the spell picker adds them to the warlock list).
      spellList: ['Burning Hands', 'Command', 'Blindness/Deafness', 'Scorching Ray', 'Fireball', 'Stinking Cloud', 'Fire Shield', 'Wall of Fire', 'Flame Strike', 'Hallow'],
      resources: [{ id: 'darkluck', name: 'Dark One’s Own Luck', from: 6, uses: 1, recharge: 'short', note: 'After a check or save, the d10 button is under Last roll on the Abilities and Skills cards.' }],
      features: {
        1: [
          { name: 'Dark One’s Blessing', summary: 'When you bring a hostile creature to 0 hit points, gain temporary hit points equal to your Charisma modifier + warlock level (at least 1).' },
          { name: 'Fiend Expanded Spells', summary: 'Extra spells you can learn as warlock spells: burning hands and command (1st level), blindness/deafness and scorching ray (2nd), fireball and stinking cloud (3rd), fire shield and wall of fire (4th), flame strike and hallow (5th).' },
        ],
        6: [{ name: 'Dark One’s Own Luck', summary: 'Add a d10 to an ability check or saving throw, after seeing the roll but before the result. Once per short or long rest.' }],
        10: [{ name: 'Fiendish Resilience', summary: 'After a short or long rest, choose a damage type to resist until you choose again. Magical or silvered weapons ignore it.' }],
      },
    },
  },

  Wizard: {
    // Limited uses tracked on the Combat card (Resources). recharge: 'short' = short or long rest.
    resources: [{ id: 'arcanerecovery', name: 'Arcane Recovery', uses: 1, recharge: 'long', note: 'Once a day, when you finish a short rest.' }],
    // Spellcasting (class table): cantrips known by level, spells known (or prepared count rule).
    casting: { ability: 'int', type: 'full', from: 1, cantrips: [3, 3, 3, 4, 4, 4, 4, 4, 4, 5], prepared: 'level', spellbook: true,
      suggested: { cantrips: ['Fire Bolt', 'Mage Hand', 'Minor Illusion'], spells: ['Magic Missile', 'Shield', 'Mage Armor', 'Sleep', 'Burning Hands', 'Detect Magic'], prepared: ['Magic Missile', 'Shield', 'Mage Armor', 'Sleep'] } },
    hitDie: 6,
    saves: ['int', 'wis'],
    skillChoice: { count: 2, from: ['Arcana', 'History', 'Insight', 'Investigation', 'Medicine', 'Religion'] },
    weaponProf: ['dagger', 'dart', 'sling', 'quarterstaff', 'light-crossbow'], // SRD 5.1 class proficiencies: categories or weapon ids (js/data/equipment.js)
    armorProf: [],
    blurb: 'A scholar of magic. Fragile, but casts powerful spells from a spellbook.',
    suggested: { int: 15, con: 14, dex: 13, wis: 12, cha: 10, str: 8 },
    start: {
      armor: null,
      weapon: { id: 'quarterstaff', name: 'Quarterstaff', ability: 'str', dice: '1d6', type: 'bludgeoning' },
      skills: { Arcana: 'proficient', Investigation: 'proficient' },
      spellcasting: {
        ability: 'int',
        slots: [{ level: 1, total: 2, used: 0 }],
        spells: [
          { name: 'Fire Bolt', level: 0 }, { name: 'Mage Hand', level: 0 }, { name: 'Minor Illusion', level: 0 },
          { name: 'Magic Missile', level: 1 }, { name: 'Shield', level: 1 },
        ],
      },
    },
    asi: [4, 8],
    features: {
      1: [
        { name: 'Spellcasting', summary: 'Cast wizard spells from your spellbook, using Intelligence.' },
        { name: 'Arcane Recovery', summary: 'Once a day, after a short rest, get back spent spell slots with a combined level up to half your wizard level (rounded up), none of 6th level or higher.' },
      ],
    },
    subclass: {
      level: 2,
      title: 'Arcane Tradition',
      name: 'School of Evocation',
      features: {
        2: [
          { name: 'Evocation Savant', summary: 'Copying an evocation spell into your spellbook takes half the gold and time.' },
          { name: 'Sculpt Spells', summary: 'When you cast an evocation spell, choose up to 1 + the spell’s level creatures you can see: they automatically succeed on its saves and take no damage where they would take half.' },
        ],
        6: [{ name: 'Potent Cantrip', summary: 'A creature that succeeds on a save against your damaging cantrip still takes half its damage, but no other effect.' }],
        10: [{ name: 'Empowered Evocation', summary: 'Add your Intelligence modifier to one damage roll of any wizard evocation spell you cast.' }],
      },
    },
  },

};

/*
 * Spell slots by class level (SRD class tables), levels 1 to 10.
 *   full: Bard, Cleric, Druid, Sorcerer, Wizard     half: Paladin, Ranger (from 2nd level)
 *   pact: Warlock, whose slots are all one level and come back on a short rest.
 * Index 0 = 1st-level slots, index 1 = 2nd-level slots, and so on.
 */
WASD.SLOT_TABLES = {
  full: [[2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2]],
  half: [[], [2], [3], [3], [4, 2], [4, 2], [4, 3], [4, 3], [4, 3, 2], [4, 3, 2]],
  pactCount: [1, 2, 2, 2, 2, 2, 2, 2, 2, 2],
  pactLevel: [1, 1, 2, 2, 3, 3, 4, 4, 5, 5],
};

/**
 * A class's spellcasting (`casting` above): the class's own, or else its subclass's (a content pack subclass can give
 * spellcasting to a class that doesn't cast, like a Fighter who learns spells). null when neither casts.
 */
WASD.castingOf = function (className, subclassName) {
  const c = Object.prototype.hasOwnProperty.call(WASD.classData, className) ? WASD.classData[className] : null;
  if (!c) return null;
  if (c.casting) return c.casting;
  const sub = subclassName ? WASD.subclassOf(className, subclassName) : null;
  return (sub && sub.casting) || null;
};

/**
 * Spell slot totals for a spellcasting (`casting`) at a class level: [{ level: 1, total: 4 }, ...], or null before it starts.
 * The SRD's types read their tables. Content packs can also have 'halfUp' (the full table at half the class level, rounded
 * up, so it has slots at 1st level) and 'third' (at a third, rounded up), and a pact caster with its own table.
 */
WASD.slotsAt = function (t, level) {
  if (!t || level < t.from) return null;
  const T = WASD.SLOT_TABLES;
  const lv = Math.min(level, WASD.CLASS_MAX_LEVEL);
  const i = lv - 1;
  if (t.type === 'pact') {
    const total = (t.pactCount || T.pactCount)[i];
    const at = (t.pactLevel || T.pactLevel)[i];
    return total && at ? [{ level: at, total, pact: true }] : [];
  }
  const row = t.type === 'halfUp' ? T.full[Math.ceil(lv / 2) - 1] : t.type === 'third' ? T.full[Math.ceil(lv / 3) - 1] : (T[t.type] || T.full)[i];
  return (row || []).map((total, n) => ({ level: n + 1, total }));
};

/** Spell slot totals for a class at a level, or null if it doesn't cast. subclassName: for a subclass that brings spellcasting. */
WASD.slotTotals = function (className, level, subclassName) {
  return WASD.slotsAt(WASD.castingOf(className, subclassName), level);
};

/**
 * The features a character of this class gains at `level`: the class's own,
 * plus the subclass's when the character has that subclass. Each has a
 * `source` like "Fighter 5" or "Champion 7". Returns null above the levels we
 * have data for, or for an unknown class, so Level Up can say so instead of inventing.
 */
WASD.featuresAt = function (className, level, subclassName) {
  const c = WASD.classData[className];
  if (!c || level > WASD.CLASS_MAX_LEVEL) return null;
  const own = (c.features[level] || []).map((x) => ({ ...x, source: `${className} ${level}` }));
  const sub = WASD.subclassOf(className, subclassName);
  return own.concat(sub ? (sub.features[level] || []).map((x) => ({ name: x.name, summary: x.summary, source: `${sub.name} ${level}` })) : []);
};

/**
 * Every subclass a class can choose: the SRD's one, then those in the player's content packs (js/packs/packs.js; they have `pack`).
 * A class from a pack has only a stand-in (`none`) until a pack adds subclasses for it.
 */
WASD.subclassesFor = function (className) {
  const c = Object.prototype.hasOwnProperty.call(WASD.classData, className) ? WASD.classData[className] : null;
  if (!c || !c.subclass) return [];
  return [...(c.subclass.none ? [] : [c.subclass]), ...(WASD.packs ? WASD.packs.subclassesFor(className) : [])];
};
/** A subclass's data by name, or null (none chosen yet, or from a pack that is off or not here). */
WASD.subclassOf = (className, name) => (name && WASD.subclassesFor(className).find((s) => s.name === name)) || null;
/** Did this saved feature come from that subclass? Its source is "Champion 7". */
WASD.fromSubclass = (feature, name) => !!name && typeof feature.source === 'string'
  && (feature.source === name || (feature.source.startsWith(`${name} `) && /^\d+$/.test(feature.source.slice(name.length + 1))));

/** Put the chosen dragon (an id from the Dragonborn ancestry table) in the Draconic Bloodline's Dragon Ancestor feature. */
WASD.nameDragon = function (features, dragonId) {
  const d = WASD.raceData.Dragonborn.ancestry.find((a) => a.id === dragonId);
  return features.map((x) => (d && x.name === 'Dragon Ancestor' ? { ...x, summary: `${d.name} dragon: ${d.type} damage. ${x.summary}` } : x));
};

/*
 * RACES: every race in the SRD 5.1, 2014 rules. Race and subrace are kept
 * apart: `subraces` lists the subraces a race has (the SRD has one each for
 * Dwarf, Elf, Gnome and Halfling; the others have none).
 * Some races ask for a choice in the guided build:
 *   ancestry      Dragonborn: the dragon type sets the breath weapon and resistance
 *   abilityPicks  Half-Elf: +1 to two abilities other than Charisma
 *   skillPicks    Half-Elf: proficiency in two skills
 */
const DARKVISION = { name: 'Darkvision', summary: 'See in dim light within 60 feet as if it were bright light, and in darkness as if it were dim light (no colors).' };

WASD.raceData = {
  Human: {
    bonuses: { str: 1, dex: 1, con: 1, int: 1, wis: 1, cha: 1 },
    speed: 30,
    languages: ['Common'], // SRD 5.1 race Languages
    choices: [{ group: 'extraLanguage', level: 1, count: 1 }],
    blurb: '+1 to every ability score.',
    features: [],
    subraces: [],
  },
  Elf: {
    bonuses: { dex: 2 },
    speed: 30,
    languages: ['Common', 'Elvish'], // SRD 5.1 race Languages
    blurb: '+2 Dexterity. Darkvision, keen senses, hard to charm.',
    skills: { Perception: 'proficient' },
    features: [
      DARKVISION,
      { name: 'Keen Senses', summary: 'Proficient in Perception.' },
      { name: 'Fey Ancestry', summary: 'Advantage on saves against being charmed; magic can’t put you to sleep.' },
      { name: 'Trance', summary: 'Meditate for 4 hours instead of sleeping 8.' },
    ],
    subraces: [{
      name: 'High Elf',
      choices: [{ group: 'highElfCantrip', level: 1, count: 1 }, { group: 'extraLanguage', level: 1, count: 1 }], spellAbility: 'int', // Cantrip: one wizard cantrip, Intelligence
      weaponProf: ['longsword', 'shortsword', 'shortbow', 'longbow'], // Elf Weapon Training
      bonuses: { int: 1 },
      blurb: '+1 Intelligence, elf weapon training, one wizard cantrip.',
      features: [
        { name: 'Elf Weapon Training', summary: 'Proficient with the longsword, shortsword, shortbow and longbow.' },
        { name: 'Cantrip', summary: 'You know one wizard cantrip of your choice, cast with Intelligence. Choose on the Features card.' },
      ],
    }],
  },
  Dwarf: {
    bonuses: { con: 2 },
    weaponProf: ['battleaxe', 'handaxe', 'light-hammer', 'warhammer'], // Dwarven Combat Training
    heavyArmorNoSlow: true, // speed not reduced by heavy armor
    speed: 25,
    languages: ['Common', 'Dwarvish'], // SRD 5.1 race Languages
    choices: [{ group: 'dwarfTools', level: 1, count: 1 }],
    blurb: '+2 Constitution. Darkvision, tough against poison. Heavy armor doesn’t slow you.',
    features: [
      DARKVISION,
      { name: 'Dwarven Resilience', summary: 'Advantage on saves against poison, and resistance to poison damage.' },
      { name: 'Dwarven Combat Training', summary: 'Proficient with the battleaxe, handaxe, light hammer and warhammer.' },
      { name: 'Tool Proficiency', summary: 'Proficient with one set of artisan’s tools of your choice: smith’s tools, brewer’s supplies or mason’s tools.' },
      { name: 'Stonecunning', summary: 'On History checks about where stonework came from, you count as proficient and add double your proficiency bonus.' },
    ],
    subraces: [{
      name: 'Hill Dwarf',
      bonuses: { wis: 1 },
      hpPerLevel: 1, // Dwarven Toughness
      blurb: '+1 Wisdom, +1 hit point per level.',
      features: [
        { name: 'Dwarven Toughness', summary: 'Your hit point maximum goes up by 1, and by 1 more every time you gain a level.' },
      ],
    }],
  },
  Halfling: {
    bonuses: { dex: 2 },
    small: true, // Small: disadvantage on attack rolls with heavy weapons
    lucky: true, // rerolls a 1 on the d20 (js/core/dice.js)
    speed: 25,
    languages: ['Common', 'Halfling'], // SRD 5.1 race Languages
    blurb: '+2 Dexterity. Small, lucky and brave.',
    features: [
      { name: 'Lucky', summary: 'When you roll a 1 on an attack, check or save, reroll it and use the new roll. The app does this for you.' },
      { name: 'Brave', summary: 'Advantage on saves against being frightened.' },
      { name: 'Halfling Nimbleness', summary: 'Move through the space of any creature larger than you.' },
    ],
    subraces: [{
      name: 'Lightfoot Halfling',
      bonuses: { cha: 1 },
      blurb: '+1 Charisma, can hide behind larger creatures.',
      features: [
        { name: 'Naturally Stealthy', summary: 'You can try to hide even when only a creature at least one size larger than you is in the way.' },
      ],
    }],
  },
  Dragonborn: {
    resources: [{ id: 'breath', name: 'Breath Weapon', uses: 1, recharge: 'short' }],
    bonuses: { str: 2, cha: 1 },
    speed: 30,
    languages: ['Common', 'Draconic'], // SRD 5.1 race Languages
    blurb: '+2 Strength, +1 Charisma. Breath weapon and a damage resistance from your dragon ancestry.',
    features: [], // Draconic Ancestry, Breath Weapon and Damage Resistance depend on the ancestry (see raceInfo)
    subraces: [],
    ancestry: [
      { id: 'black', name: 'Black', type: 'acid', area: '5 by 30 ft. line', save: 'dex' },
      { id: 'blue', name: 'Blue', type: 'lightning', area: '5 by 30 ft. line', save: 'dex' },
      { id: 'brass', name: 'Brass', type: 'fire', area: '5 by 30 ft. line', save: 'dex' },
      { id: 'bronze', name: 'Bronze', type: 'lightning', area: '5 by 30 ft. line', save: 'dex' },
      { id: 'copper', name: 'Copper', type: 'acid', area: '5 by 30 ft. line', save: 'dex' },
      { id: 'gold', name: 'Gold', type: 'fire', area: '15 ft. cone', save: 'dex' },
      { id: 'green', name: 'Green', type: 'poison', area: '15 ft. cone', save: 'con' },
      { id: 'red', name: 'Red', type: 'fire', area: '15 ft. cone', save: 'dex' },
      { id: 'silver', name: 'Silver', type: 'cold', area: '15 ft. cone', save: 'con' },
      { id: 'white', name: 'White', type: 'cold', area: '15 ft. cone', save: 'con' },
    ],
  },
  Gnome: {
    bonuses: { int: 2 },
    small: true, // Small: disadvantage on attack rolls with heavy weapons
    speed: 25,
    languages: ['Common', 'Gnomish'], // SRD 5.1 race Languages
    blurb: '+2 Intelligence. Small, darkvision, hard to affect with magic.',
    features: [
      DARKVISION,
      { name: 'Gnome Cunning', summary: 'Advantage on Intelligence, Wisdom and Charisma saves against magic.' },
    ],
    subraces: [{
      name: 'Rock Gnome',
      tools: ['Tinker’s tools'], // Tinker
      bonuses: { con: 1 },
      blurb: '+1 Constitution, knows magic items and builds tiny clockwork devices.',
      features: [
        { name: 'Artificer’s Lore', summary: 'On History checks about magic items, alchemical objects or technological devices, add twice your proficiency bonus.' },
        { name: 'Tinker', summary: 'Proficient with tinker’s tools. With 1 hour and 10 gp of materials, build a Tiny clockwork device (toy, fire starter or music box) that lasts 24 hours; up to three at a time.' },
      ],
    }],
  },
  'Half-Elf': {
    bonuses: { cha: 2 },
    speed: 30,
    languages: ['Common', 'Elvish'], // SRD 5.1 race Languages
    choices: [{ group: 'extraLanguage', level: 1, count: 1 }],
    blurb: '+2 Charisma and +1 to two other abilities you choose. Darkvision, hard to charm, two extra skills.',
    features: [
      DARKVISION,
      { name: 'Fey Ancestry', summary: 'Advantage on saves against being charmed; magic can’t put you to sleep.' },
      { name: 'Skill Versatility', summary: 'Proficiency in two skills of your choice.' },
    ],
    subraces: [],
    abilityPicks: { count: 2, value: 1, exclude: ['cha'] },
    skillPicks: 2,
  },
  'Half-Orc': {
    resources: [{ id: 'relentless', name: 'Relentless Endurance', uses: 1, recharge: 'long' }],
    bonuses: { str: 2, con: 1 },
    speed: 30,
    languages: ['Common', 'Orc'], // SRD 5.1 race Languages
    blurb: '+2 Strength, +1 Constitution. Darkvision, menacing, hard to bring down.',
    skills: { Intimidation: 'proficient' },
    critDice: { name: 'Savage Attacks', steps: [[1, 1]] }, // one more weapon die on a melee critical hit
    features: [
      DARKVISION,
      { name: 'Menacing', summary: 'Proficient in Intimidation.' },
      { name: 'Relentless Endurance', summary: 'When you drop to 0 hit points but aren’t killed outright, you can drop to 1 instead. Once per long rest.' },
      { name: 'Savage Attacks', summary: 'On a critical hit with a melee weapon, roll one of the weapon’s damage dice one more time and add it (added when you roll damage).' },
    ],
    subraces: [],
  },
  Tiefling: {
    // Infernal Legacy: the thaumaturgy cantrip is always known (Charisma), not counted against class cantrips.
    cantrips: ['Thaumaturgy'], spellAbility: 'cha', spellSource: 'Infernal Legacy',
    resources: [{ id: 'rebuke', name: 'Hellish rebuke (Infernal Legacy)', from: 3, uses: 1, recharge: 'long' },
      { id: 'darkness', name: 'Darkness (Infernal Legacy)', from: 5, uses: 1, recharge: 'long' }],
    bonuses: { int: 1, cha: 2 },
    speed: 30,
    languages: ['Common', 'Infernal'], // SRD 5.1 race Languages
    blurb: '+2 Charisma, +1 Intelligence. Darkvision, fire resistance, infernal magic.',
    features: [
      DARKVISION,
      { name: 'Hellish Resistance', summary: 'Resistance to fire damage.' },
      { name: 'Infernal Legacy', summary: 'You know the thaumaturgy cantrip. At 3rd level, cast hellish rebuke as a 2nd-level spell once per long rest; at 5th level, darkness once per long rest. Charisma is the spellcasting ability.' },
    ],
    subraces: [],
  },
};

/** A race's data by name, or null (also for names like "constructor"). Content packs add races (js/packs/packs.js). */
WASD.raceDef = (name) => (typeof name === 'string' && Object.prototype.hasOwnProperty.call(WASD.raceData, name) ? WASD.raceData[name] : null);

/**
 * Old saves stored the subrace as the race ("High Elf"). Split it back into
 * { race: 'Elf', subrace: 'High Elf' }. A plain race comes back unchanged.
 */
WASD.splitRace = function (race, subrace) {
  if (WASD.raceDef(race)) return { race, subrace: subrace || '' };
  const key = Object.keys(WASD.raceData).find((k) => WASD.raceData[k].subraces.some((s) => s.name === race));
  return key ? { race: key, subrace: race } : { race, subrace: subrace || '' };
};

/**
 * What the player picks for a race on the Race step of New character:
 * { abilities: { count, value, exclude } | null, skills: 0 }. Half-Elf: two abilities +1 (not Charisma) and two skills.
 */
WASD.racePicks = function (name, subrace) {
  const r = WASD.raceDef(name);
  // A pack subrace can let the player pick skills too, from a short list (skillsFrom), on top of the race's.
  const sub = r && subrace ? r.subraces.find((s) => s.name === subrace) : null;
  return { abilities: (r && r.abilityPicks) || null, skills: ((r && r.skillPicks) || 0) + ((sub && sub.skillPicks) || 0), skillsFrom: (sub && sub.skillsFrom) || (r && r.skillsFrom) || null };
};

/** The race's and subrace's own ability score increases, in order: [{ from, key, value }] (not the ones the player picks). */
WASD.raceIncreases = function (race, subrace) {
  const r = WASD.raceDef(race);
  if (!r) return [];
  const sub = r.subraces.find((s) => s.name === subrace) || null;
  return [...Object.keys(r.bonuses).map((k) => ({ from: race, key: k, value: r.bonuses[k] })),
    ...(sub ? Object.keys(sub.bonuses).map((k) => ({ from: sub.name, key: k, value: sub.bonuses[k] })) : [])];
};

/**
 * A race as the sheet uses it, with the chosen subrace and choices folded in.
 *   WASD.raceInfo('Elf', { subrace: 'High Elf' })
 *   WASD.raceInfo('Dragonborn', { ancestry: 'red' })
 *   WASD.raceInfo('Half-Elf', { abilityPicks: ['dex', 'con'], skillPicks: ['Stealth', 'Insight'] })
 * -> { race, subrace, label, bonuses, bonusParts, speed, skills, hpPerLevel, blurb,
 *      features: [{ name, summary, source }], breath: null | { type, area, save } }
 * Accepts an old-style subrace name too ('High Elf'). Returns null for an unknown race.
 * A race with subraces gets its first (in the SRD, only) subrace when none is given.
 */
WASD.raceInfo = function (name, opts) {
  const o = opts || {};
  const split = WASD.splitRace(name, o.subrace);
  const r = WASD.raceDef(split.race);
  if (!r) return null;
  const sub = r.subraces.find((s) => s.name === split.subrace) || r.subraces[0] || null;

  const bonuses = {};
  const bonusParts = {};
  const addBonus = (from, key, value) => {
    bonuses[key] = (bonuses[key] || 0) + value;
    (bonusParts[key] = bonusParts[key] || []).push({ from, value });
  };
  // o.moves: where each fixed increase goes instead (an optional rule from a pack: WASD.raceIncreases lists them in order).
  WASD.raceIncreases(split.race, sub ? sub.name : '').forEach((x, i) => addBonus(x.from, (o.moves || [])[i] || x.key, x.value));
  // A spread (a pack race's): +2 and +1, or +1, +1 and +1 (o.spread '111'). Otherwise each pick gets the same value.
  const values = r.abilityPicks && r.abilityPicks.spread ? (o.spread === '111' ? [1, 1, 1] : [2, 1]) : null;
  if (r.abilityPicks) (o.abilityPicks || []).filter(Boolean).slice(0, values ? values.length : r.abilityPicks.count || 2).forEach((k, i) => addBonus(split.race, k, values ? values[i] : r.abilityPicks.value));

  const skills = { ...(r.skills || {}), ...((sub && sub.skills) || {}) };
  const skillCount = (r.skillPicks || 0) + ((sub && sub.skillPicks) || 0);
  if (skillCount) (o.skillPicks || []).filter(Boolean).slice(0, skillCount).forEach((s) => { skills[s] = 'proficient'; });

  const features = r.features.map((x) => ({ ...x, source: split.race }));
  let breath = null;
  if (r.ancestry) {
    const a = r.ancestry.find((x) => x.id === o.ancestry);
    if (a) {
      breath = { type: a.type, area: a.area, save: a.save };
      const saveName = a.save === 'dex' ? 'Dexterity' : 'Constitution';
      features.push(
        { name: 'Draconic Ancestry', summary: `${a.name} dragon: ${a.type} damage.`, source: split.race },
        { name: 'Breath Weapon', summary: `Action: exhale ${a.type} in a ${a.area}. Each creature in it makes a ${saveName} save (DC 8 + Constitution modifier + proficiency bonus): 2d6 damage, half on a success. 3d6 at 6th level, 4d6 at 11th, 5d6 at 16th. Once per short or long rest.`, source: split.race },
        { name: 'Damage Resistance', summary: `Resistance to ${a.type} damage.`, source: split.race },
      );
    }
  }
  if (sub) features.push(...sub.features.map((x) => ({ ...x, source: sub.name })));

  return {
    race: split.race,
    subrace: sub ? sub.name : '',
    label: sub ? sub.name : split.race,
    bonuses,
    bonusParts,
    speed: (sub && sub.speed) || r.speed, // a subrace can change it (a pack's, like a fast elf)
    skills,
    hpPerLevel: (sub && sub.hpPerLevel) || 0,
    blurb: r.blurb,
    features,
    breath,
  };
};

/** Standard array for the guided build. Each number is used once. */
WASD.STANDARD_ARRAY = [15, 14, 13, 12, 10, 8];
