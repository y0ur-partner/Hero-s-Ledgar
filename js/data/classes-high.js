/*
 * classes-high.js: levels 11 to 20 for every class in js/data/classes.js (2014 rules, checked
 * against the SRD 5.1 class tables and text). Summaries are short paraphrases, not rulebook text.
 *
 * It adds to the level 1-10 data, it doesn't replace it:
 *   track, cantrips, known, speedBonus   10 more values each (levels 11-20)
 *   resources                            longer tables (e.g. Rage) and new limited uses
 *   asi                                  the later Ability Score Improvement levels
 *   features, subclass.features          levels 11-20
 *   choices                              more picks at higher levels (js/data/choices.js)
 * and raises WASD.CLASS_MAX_LEVEL to 20 and the spell slot tables to 9th level.
 *
 * Rules applied in js/core/rules.js (not just listed): Primal Champion (+4 Strength and Constitution,
 * up to 24), Diamond Soul (all saves), Slippery Mind (Wisdom saves), Superior Critical (18-20),
 * Improved Divine Smite (+1d8 radiant on melee weapon hits), Reliable Talent, Supreme Healing,
 * and unlimited Rage (Barbarian 20) and Wild Shape (Druid 20).
 * A value of null in a resource table means "unlimited".
 */
(function () {
  const C = WASD.classData;
  const f = (name, summary) => ({ name, summary });
  const CHOOSE = ' Choose on the Features card.';

  /** Add levels 11-20 to a class: { track: { label: [10 values] }, ... }. */
  function extend(name, x) {
    const c = C[name];
    Object.keys(x.track || {}).forEach((label) => {
      if (!c.track) c.track = {};
      const have = c.track[label] || Array(10).fill(null);
      c.track[label] = have.slice(0, 10).concat(x.track[label]);
    });
    if (x.cantrips) c.casting.cantrips = c.casting.cantrips.slice(0, 10).concat(x.cantrips);
    if (x.known) c.casting.known = c.casting.known.slice(0, 10).concat(x.known);
    if (x.speed) c.speedBonus.values = c.speedBonus.values.slice(0, 10).concat(x.speed);
    if (x.asi) c.asi = c.asi.concat(x.asi);
    (x.resources || []).forEach((r) => {
      const old = (c.resources || []).find((y) => y.id === r.id);
      if (old) Object.assign(old, r); else (c.resources = c.resources || []).push(r);
    });
    Object.assign(c.features, x.features || {});
    if (x.choices) c.choices = (c.choices || []).concat(x.choices);
    if (x.rules) Object.assign(c, x.rules);
    const s = x.subclass;
    if (s) {
      Object.assign(c.subclass.features, s.features || {});
      if (s.choices) c.subclass.choices = (c.subclass.choices || []).concat(s.choices);
      if (s.resources) c.subclass.resources = (c.subclass.resources || []).concat(s.resources);
      if (s.alwaysPrepared) Object.assign(c.subclass.alwaysPrepared, s.alwaysPrepared);
      if (s.rules) Object.assign(c.subclass, s.rules);
    }
  }
  const g = (group, level, count) => ({ group, level, count });

  extend('Barbarian', {
    resources: [{ id: 'rage', table: [2, 2, 3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 6, 6, 6, null] }],
    track: {
      Rages: [4, 5, 5, 5, 5, 5, 6, 6, 6, 'Unlimited'],
      'Rage damage': ['+3', '+3', '+3', '+3', '+3', '+4', '+4', '+4', '+4', '+4'],
    },
    speed: [10, 10, 10, 10, 10, 10, 10, 10, 10, 10],
    asi: [12, 16, 19],
    rules: { scoreBonus: { level: 20, scores: { str: 4, con: 4 }, max: 24, name: 'Primal Champion' } },
    features: {
      11: [f('Relentless Rage', 'While raging, if you drop to 0 hit points and aren’t killed outright, make a DC 10 Constitution save to drop to 1 hit point instead. The DC goes up by 5 each time until you finish a short or long rest.')],
      13: [f('Brutal Critical (2 dice)', 'On a critical hit with a melee attack, roll two additional weapon damage dice (added when you roll damage).')],
      15: [f('Persistent Rage', 'Your rage ends early only if you fall unconscious or choose to end it.')],
      17: [f('Brutal Critical (3 dice)', 'On a critical hit with a melee attack, roll three additional weapon damage dice (added when you roll damage).')],
      18: [f('Indomitable Might', 'If a Strength check total is lower than your Strength score, use the score instead (applied when you roll).')],
      20: [f('Primal Champion', 'Your Strength and Constitution scores each increase by 4, and their maximum is now 24 (added for you).')],
    },
    subclass: {
      features: {
        14: [f('Retaliation', 'When a creature within 5 feet of you damages you, use your reaction to make a melee weapon attack against it.')],
      },
    },
  });

  extend('Bard', {
    cantrips: [4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
    known: [15, 15, 16, 18, 19, 19, 20, 22, 22, 22],
    track: {
      'Bardic Inspiration die': ['d10', 'd10', 'd10', 'd10', 'd12', 'd12', 'd12', 'd12', 'd12', 'd12'],
      'Song of Rest die': ['d8', 'd8', 'd10', 'd10', 'd10', 'd10', 'd12', 'd12', 'd12', 'd12'],
    },
    asi: [12, 16, 19],
    choices: [g('magicalSecrets', 14, 2), g('magicalSecrets', 18, 2)],
    features: {
      13: [f('Song of Rest (d10)', 'Your Song of Rest die becomes a d10.')],
      14: [f('Magical Secrets', `Learn two more spells from any class’s list (a level you can cast, or cantrips); they count as bard spells known.${CHOOSE}`)],
      15: [f('Bardic Inspiration (d12)', 'Your Bardic Inspiration die becomes a d12.')],
      17: [f('Song of Rest (d12)', 'Your Song of Rest die becomes a d12.')],
      18: [f('Magical Secrets', `Learn two more spells from any class’s list; they count as bard spells known.${CHOOSE}`)],
      20: [f('Superior Inspiration', 'When you roll initiative and have no uses of Bardic Inspiration left, you regain one use (added when you roll initiative).')],
    },
    subclass: {
      features: {
        14: [f('Peerless Skill', 'When you make an ability check, you can spend a use of Bardic Inspiration: roll the die and add it, after seeing the d20 roll but before you know the result.')],
      },
    },
  });

  extend('Cleric', {
    cantrips: [5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
    resources: [{ id: 'channel', table: [0, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3] }],
    track: {
      'Channel Divinity uses per rest': [2, 2, 2, 2, 2, 2, 2, 3, 3, 3],
      'Destroy Undead (challenge rating)': ['2 or lower', '2 or lower', '2 or lower', '3 or lower', '3 or lower', '3 or lower', '4 or lower', '4 or lower', '4 or lower', '4 or lower'],
    },
    asi: [12, 16, 19],
    features: {
      11: [f('Destroy Undead (CR 2)', 'Turn Undead destroys undead of challenge rating 2 or lower that fail the save.')],
      14: [f('Destroy Undead (CR 3)', 'Turn Undead destroys undead of challenge rating 3 or lower that fail the save.')],
      17: [f('Destroy Undead (CR 4)', 'Turn Undead destroys undead of challenge rating 4 or lower that fail the save.')],
      18: [f('Channel Divinity (3/rest)', 'You can use Channel Divinity three times between rests.')],
      20: [f('Divine Intervention Improvement', 'Your call for divine intervention succeeds automatically, no roll needed.')],
    },
    subclass: {
      rules: { maxHealDice: 17 }, // Supreme Healing
      features: {
        17: [f('Supreme Healing', 'When you roll dice to restore hit points with a spell, use the highest number possible for each die (applied when you cast).')],
      },
    },
  });

  extend('Druid', {
    cantrips: [4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
    resources: [{ id: 'wildshape', table: [0, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, null] }],
    track: { 'Wild Shape: highest beast CR': ['1', '1', '1', '1', '1', '1', '1', '1', '1', '1'] },
    asi: [12, 16, 19],
    features: {
      18: [
        f('Timeless Body', 'You age only 1 year for every 10 years that pass.'),
        f('Beast Spells', 'You can cast many druid spells in Wild Shape: you can perform their somatic and verbal components, but not material ones.'),
      ],
      20: [f('Archdruid', 'Use Wild Shape an unlimited number of times. Ignore the verbal and somatic components of your druid spells, and material components that have no cost and aren’t used up.')],
    },
    subclass: {
      features: {
        14: [f('Nature’s Sanctuary', 'A beast or plant that attacks you must make a Wisdom save against your spell save DC or choose another target (or miss). On a success it is immune for 24 hours.')],
      },
    },
  });

  extend('Fighter', {
    resources: [
      { id: 'actionsurge', table: [0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2] },
      { id: 'indomitable', table: [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3] },
    ],
    asi: [12, 14, 16, 19],
    features: {
      11: [f('Extra Attack (2)', 'Attack three times, instead of once, when you take the Attack action.')],
      13: [f('Indomitable (two uses)', 'You can use Indomitable twice between long rests.')],
      17: [
        f('Action Surge (two uses)', 'You can use Action Surge twice before a rest, but only once on the same turn.'),
        f('Indomitable (three uses)', 'You can use Indomitable three times between long rests.'),
      ],
      20: [f('Extra Attack (3)', 'Attack four times, instead of once, when you take the Attack action.')],
    },
    subclass: {
      rules: { critOn: [{ level: 3, roll: 19 }, { level: 15, roll: 18 }] },
      features: {
        15: [f('Superior Critical', 'Your weapon attacks score a critical hit on a roll of 18 to 20.')],
        18: [f('Survivor', 'At the start of each of your turns, if you have no more than half your hit points left (but at least 1), regain 5 + your Constitution modifier hit points.')],
      },
    },
  });

  extend('Monk', {
    track: {
      'Ki points': [11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
      'Unarmored Movement': ['+20 ft', '+20 ft', '+20 ft', '+25 ft', '+25 ft', '+25 ft', '+25 ft', '+30 ft', '+30 ft', '+30 ft'],
    },
    speed: [20, 20, 20, 25, 25, 25, 25, 30, 30, 30],
    asi: [12, 16, 19],
    rules: { saveProfAt: [{ level: 14, all: true, name: 'Diamond Soul' }] },
    features: {
      13: [f('Tongue of the Sun and Moon', 'You understand all spoken languages, and any creature that understands a language can understand you.')],
      14: [f('Diamond Soul', 'Proficiency in all saving throws (added for you). When you fail a save, you can spend 1 ki point to reroll it and use the second roll.')],
      15: [f('Timeless Body', 'You suffer none of the frailty of old age, can’t be aged magically, and no longer need food or water.')],
      18: [f('Empty Body', '4 ki points: become invisible for 1 minute, with resistance to all damage but force. 8 ki points: cast astral projection without material components (yourself only).')],
      20: [f('Perfect Self', 'When you roll initiative with no ki points left, you regain 4 ki points (added when you roll initiative).')],
    },
    subclass: {
      features: {
        11: [f('Tranquility', 'At the end of a long rest you gain the effect of a sanctuary spell until your next long rest (save DC 8 + Wisdom modifier + proficiency bonus).')],
        17: [f('Quivering Palm', 'When an unarmed strike hits, spend 3 ki points to start vibrations lasting your monk level in days. Later, as an action, end them: the creature makes a Constitution save or drops to 0 hit points; on a success it takes 10d10 necrotic damage.')],
      },
    },
  });

  extend('Paladin', {
    track: { 'Lay on Hands pool (hit points)': [55, 60, 65, 70, 75, 80, 85, 90, 95, 100] },
    resources: [{ id: 'cleansing', name: 'Cleansing Touch', from: 14, ability: 'cha', min: 1, recharge: 'long' }],
    asi: [12, 16, 19],
    rules: { meleeDamage: { level: 11, dice: '1d8', type: 'radiant', name: 'Improved Divine Smite' } },
    features: {
      11: [f('Improved Divine Smite', 'Your melee weapon hits deal an extra 1d8 radiant damage (added to your melee attacks; Divine Smite adds more on top).')],
      14: [f('Cleansing Touch', 'Action: end one spell on yourself or on a willing creature you touch. Uses: your Charisma modifier (minimum 1) per long rest.')],
      18: [f('Aura improvements', 'Your Aura of Protection and Aura of Courage reach 30 feet.')],
    },
    subclass: {
      alwaysPrepared: { 13: ['Freedom of Movement', 'Guardian of Faith'], 17: ['Commune', 'Flame Strike'] },
      resources: [{ id: 'nimbus', name: 'Holy Nimbus', from: 20, uses: 1, recharge: 'long' }],
      features: {
        15: [f('Purity of Spirit', 'You are always under the effects of a protection from evil and good spell.')],
        20: [f('Holy Nimbus', 'Action, for 1 minute: you shine bright light in a 30-foot radius. Enemies that start their turn in it take 10 radiant damage, and you have advantage on saves against spells cast by fiends or undead. Once per long rest.')],
      },
    },
  });

  extend('Ranger', {
    known: [7, 7, 8, 8, 9, 9, 10, 10, 11, 11],
    asi: [12, 16, 19],
    choices: [g('favoredEnemy', 14, 1)],
    features: {
      14: [
        f('Favored Enemy improvement', `Choose one more favored enemy (and its language).${CHOOSE}`),
        f('Vanish', 'You can Hide as a bonus action, and you can’t be tracked by nonmagical means unless you choose to leave a trail.'),
      ],
      18: [f('Feral Senses', 'No disadvantage on attacks against creatures you can’t see. You know where invisible creatures within 30 feet are, unless they are hidden from you or you are blinded or deafened.')],
      20: [f('Foe Slayer', 'Once on each of your turns, add your Wisdom modifier to the attack roll or the damage roll of an attack against one of your favored enemies.')],
    },
    subclass: {
      choices: [g('huntersMultiattack', 11, 1), g('superiorDefense', 15, 1)],
      features: {
        11: [f('Multiattack', `Choose one: Volley or Whirlwind Attack.${CHOOSE}`)],
        15: [f('Superior Hunter’s Defense', `Choose one: Evasion, Stand Against the Tide or Uncanny Dodge.${CHOOSE}`)],
      },
    },
  });

  extend('Rogue', {
    asi: [12, 16, 19],
    rules: { saveProfAt: [{ level: 15, ability: 'wis', name: 'Slippery Mind' }], reliableTalent: 11 },
    resources: [{ id: 'strokeofluck', name: 'Stroke of Luck', from: 20, uses: 1, recharge: 'short', note: 'After an ability check, the button is under Last roll on the Abilities and Skills cards. Press Use to turn a missed attack into a hit.' }],
    features: {
      11: [f('Reliable Talent', 'On an ability check that uses your proficiency, a d20 roll of 9 or lower counts as 10 (applied when you roll skills).')],
      14: [f('Blindsense', 'If you can hear, you know where any hidden or invisible creature within 10 feet of you is.')],
      15: [f('Slippery Mind', 'Proficiency in Wisdom saving throws (added for you).')],
      18: [f('Elusive', 'No attack roll has advantage against you while you aren’t incapacitated.')],
      20: [f('Stroke of Luck', 'Turn a missed attack into a hit, or a failed ability check into a roll of 20. Once per short or long rest.')],
    },
    subclass: {
      features: {
        13: [f('Use Magic Device', 'You ignore all class, race and level requirements on the use of magic items.')],
        17: [f('Thief’s Reflexes', 'In the first round of combat you take two turns: one at your initiative and one at your initiative minus 10. Not if you are surprised.')],
      },
    },
  });

  extend('Sorcerer', {
    resources: [{ id: 'sorcery', shortRegain: { level: 20, amount: 4 } }], // Sorcerous Restoration
    cantrips: [6, 6, 6, 6, 6, 6, 6, 6, 6, 6],
    known: [12, 12, 13, 13, 14, 14, 15, 15, 15, 15],
    track: {
      'Sorcery points': [11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
      'Metamagic options known': [3, 3, 3, 3, 3, 3, 4, 4, 4, 4],
    },
    asi: [12, 16, 19],
    choices: [g('metamagic', 17, 1)],
    features: {
      17: [f('Metamagic', `Learn one more Metamagic option.${CHOOSE}`)],
      20: [f('Sorcerous Restoration', 'You regain 4 spent sorcery points when you finish a short rest (added when you press Short rest).')],
    },
    subclass: {
      features: {
        14: [f('Dragon Wings', 'Bonus action: sprout dragon wings and gain a flying speed equal to your current speed, until you dismiss them. Not while wearing armor that isn’t made for them.')],
        18: [f('Draconic Presence', '5 sorcery points, action: for 1 minute (concentration), creatures of your choice within 60 feet make a Wisdom save or are charmed (awe) or frightened (fear), your choice.')],
      },
    },
  });

  extend('Warlock', {
    cantrips: [4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
    known: [11, 11, 12, 12, 13, 13, 14, 14, 15, 15],
    track: {
      'Pact Magic slots': [3, 3, 3, 3, 3, 3, 4, 4, 4, 4],
      'Pact slot level': ['5th', '5th', '5th', '5th', '5th', '5th', '5th', '5th', '5th', '5th'],
      'Eldritch invocations known': [5, 6, 6, 6, 7, 7, 7, 8, 8, 8],
    },
    asi: [12, 16, 19],
    resources: [{ id: 'eldritchmaster', name: 'Eldritch Master', from: 20, uses: 1, recharge: 'long' }],
    choices: [g('invocations', 12, 1), g('invocations', 15, 1), g('invocations', 18, 1),
      g('arcanum6', 11, 1), g('arcanum7', 13, 1), g('arcanum8', 15, 1), g('arcanum9', 17, 1)],
    features: {
      11: [f('Mystic Arcanum (6th level)', `Choose one 6th-level warlock spell: cast it once without a spell slot, again after a long rest.${CHOOSE}`)],
      13: [f('Mystic Arcanum (7th level)', `Choose one 7th-level warlock spell, cast once per long rest without a slot.${CHOOSE}`)],
      15: [f('Mystic Arcanum (8th level)', `Choose one 8th-level warlock spell, cast once per long rest without a slot.${CHOOSE}`)],
      17: [f('Mystic Arcanum (9th level)', `Choose one 9th-level warlock spell, cast once per long rest without a slot.${CHOOSE}`)],
      20: [f('Eldritch Master', 'Spend 1 minute entreating your patron to regain all your Pact Magic spell slots. Once per long rest.')],
    },
    subclass: {
      resources: [{ id: 'hurl', name: 'Hurl Through Hell', from: 14, uses: 1, recharge: 'long' }],
      features: {
        14: [f('Hurl Through Hell', 'When you hit a creature with an attack, send it through the lower planes. It returns at the end of your next turn and, unless it is a fiend, takes 10d10 psychic damage. Once per long rest.')],
      },
    },
  });

  extend('Wizard', {
    cantrips: [5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
    asi: [12, 16, 19],
    choices: [g('spellMastery1', 18, 1), g('spellMastery2', 18, 1), g('signatureSpells', 20, 2)],
    features: {
      18: [f('Spell Mastery', `Choose a 1st-level and a 2nd-level wizard spell in your spellbook. While prepared, cast them at their lowest level without a spell slot. Change them with 8 hours of study.${CHOOSE}`)],
      20: [f('Signature Spells', `Choose two 3rd-level wizard spells in your spellbook. They are always prepared, don’t count against your prepared spells, and you can cast each once at 3rd level without a slot per short or long rest.${CHOOSE}`)],
    },
    subclass: {
      features: {
        14: [f('Overchannel', 'When you cast a wizard spell of 1st to 5th level that deals damage, deal maximum damage. Using it again before a long rest deals you 2d12 necrotic damage per spell level, 1d12 more for each further use (no resistance or immunity).')],
      },
    },
  });

  // Spell slots, levels 11-20 (SRD class tables).
  const T = WASD.SLOT_TABLES;
  T.full = T.full.slice(0, 10).concat([
    [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1],
    [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1, 1], [4, 3, 3, 3, 3, 1, 1, 1, 1], [4, 3, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 3, 2, 2, 1, 1],
  ]);
  T.half = T.half.slice(0, 10).concat([
    [4, 3, 3], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2], [4, 3, 3, 3, 2],
  ]);
  T.pactCount = T.pactCount.slice(0, 10).concat([3, 3, 3, 3, 3, 3, 4, 4, 4, 4]);
  T.pactLevel = T.pactLevel.slice(0, 10).concat([5, 5, 5, 5, 5, 5, 5, 5, 5, 5]);

  WASD.CLASS_MAX_LEVEL = 20;
})();
