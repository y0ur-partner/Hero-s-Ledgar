/*
 * multiclass.js: multiclassing (2014 rules, checked against the SRD 5.1, "Beyond 1st Level").
 *
 * HOW IT IS SAVED. A single-class character is saved as it always was:
 *   identity: { className: 'Fighter', subclass: 'Champion', level: 5 }
 * Only a character with two or more classes also has the list, in the order the classes were taken:
 *   identity: { className: 'Fighter', subclass: 'Champion', level: 5,
 *               classes: [{ name: 'Fighter', level: 3, subclass: 'Champion' }, { name: 'Wizard', level: 2, subclass: '' }] }
 * level is always the CHARACTER level (the sum), className and subclass are always the FIRST class's.
 * A later class from a content pack also keeps its hit die ({ name, level, subclass, hitDie: 10 }), so its
 * Hit Dice still work while the pack is off. The first class's die is always combat.hitDie.
 * Nothing already saved has to be converted, and an older copy of the app can still open every character.
 * What belongs to the first class has no class name on it; what belongs to a later class does:
 *   spellcasting.spells[].cls              the class the spell is known or prepared with
 *   spellcasting.pact = { used }           Pact Magic slots used (a single-class Warlock uses `slots`)
 *   combat.hitDiceOther = { 6: 1 }         Hit Dice spent, by die size, other than combat.hitDie
 *   choices.fightingStylesOf = { Paladin: ['Defense'] }
 *
 * Read the list with WASD.classesOf(raw); add a level with WASD.gainLevel(raw, className).
 *
 * MULTICLASS, per class:
 *   needs        the Multiclassing Prerequisites table: every group must be met, by any one ability in it
 *   weaponProf, armorProf, tools   the Multiclassing Proficiencies table (instead of the class's starting ones)
 *   choices      picks gained with the first level in the class (js/data/choices.js)
 *   skipChoices  starting picks that a later class doesn't give
 */
WASD.MULTICLASS = {
  Barbarian: { needs: [['str']], weaponProf: ['simple', 'martial'], armorProf: ['shield'] },
  Bard: {
    needs: [['cha']], weaponProf: [], armorProf: ['light'],
    skipChoices: ['bardInstruments'],
    choices: [{ group: 'bardSkill', level: 1, count: 1 }, { group: 'bardInstruments', level: 1, count: 1 }],
  },
  Cleric: { needs: [['wis']], weaponProf: [], armorProf: ['light', 'medium', 'shield'] },
  Druid: { needs: [['wis']], weaponProf: [], armorProf: ['light', 'medium', 'shield'] },
  Fighter: { needs: [['str', 'dex']], weaponProf: ['simple', 'martial'], armorProf: ['light', 'medium', 'shield'] },
  Monk: { needs: [['dex'], ['wis']], weaponProf: ['simple', 'shortsword'], armorProf: [], skipChoices: ['monkTool'] },
  Paladin: { needs: [['str'], ['cha']], weaponProf: ['simple', 'martial'], armorProf: ['light', 'medium', 'shield'] },
  Ranger: {
    needs: [['dex'], ['wis']], weaponProf: ['simple', 'martial'], armorProf: ['light', 'medium', 'shield'],
    choices: [{ group: 'rangerSkill', level: 1, count: 1 }],
  },
  Rogue: {
    needs: [['dex']], weaponProf: [], armorProf: ['light'], tools: ['Thieves’ tools'],
    // Expertise is a class feature, so a later Rogue gets it too (a starting Rogue picks it in the guided build).
    choices: [{ group: 'rogueSkill', level: 1, count: 1 }, { group: 'expertise', level: 1, count: 2 }],
  },
  Sorcerer: { needs: [['cha']], weaponProf: [], armorProf: [] },
  Warlock: { needs: [['cha']], weaponProf: ['simple'], armorProf: ['light'] },
  Wizard: { needs: [['int']], weaponProf: [], armorProf: [] },
};
WASD.MULTICLASS_SCORE = 13;

/**
 * A character's classes in the order taken: [{ name, level, subclass }]. Works for every saved character.
 * An older copy of the app raises only identity.level; those levels are the first class's.
 */
WASD.classesOf = function (raw) {
  const id = raw.identity;
  if (Array.isArray(id.classes) && id.classes.length > 1) {
    const list = id.classes.map((c) => ({ name: c.name, level: c.level, subclass: c.subclass || '', ...(c.hitDie ? { hitDie: c.hitDie } : {}) }));
    list[0].level += Math.max(0, id.level - list.reduce((n, c) => n + c.level, 0));
    return list;
  }
  return [{ name: id.className, level: id.level, subclass: id.subclass || '' }];
};

/**
 * Is a saved class list sound? Used when a file is imported. '' = yes, else what is wrong.
 * A class the app doesn't know can be from a content pack that isn't on this device, so any name is kept.
 */
WASD.checkClasses = function (id) {
  if (id.classes === undefined) return '';
  const list = id.classes;
  if (!Array.isArray(list) || !list.length) return 'no classes';
  const ok = list.every((c) => c && typeof c === 'object' && typeof c.name === 'string' && c.name.trim() && c.name.length <= 60 && !(c.name in Object.prototype)
    && Number.isInteger(c.level) && c.level >= 1 && (c.subclass === undefined || typeof c.subclass === 'string')
    && (c.hitDie === undefined || [6, 8, 10, 12].includes(c.hitDie)));
  if (!ok) return 'unknown class or level';
  if (new Set(list.map((c) => c.name)).size !== list.length) return 'the same class twice';
  if (list.reduce((n, c) => n + c.level, 0) > id.level) return 'class levels that don’t add up to the level';
  return list[0].name === id.className ? '' : 'a different first class';
};

/** The abilities a class still needs, from a sheet: [] = met, else e.g. ['Strength 13 or Dexterity 13']. */
WASD.missingForClass = function (ch, className) {
  const score = (k) => ch.abilities.find((a) => a.key === k).score;
  return WASD.MULTICLASS[className].needs.filter((any) => !any.some((k) => score(k) >= WASD.MULTICLASS_SCORE))
    .map((any) => any.map((k) => `${WASD.rules.abilityName(k)} ${WASD.MULTICLASS_SCORE}`).join(' or '));
};

/** Do the classes a character already has let it take another one? '' = yes, else the reason in plain words. */
WASD.whyNoNewClass = function (ch) {
  const have = ch.identity.classes.map((c) => c.name);
  if (have.some((n) => !WASD.MULTICLASS[n])) return 'This app has no rules for your class, so it can’t add another.';
  const short = have.find((n) => WASD.missingForClass(ch, n).length);
  return short ? `To take another class besides ${short}, you need ${WASD.missingForClass(ch, short).join(' and ')}.` : '';
};

/**
 * Can this character take its first level in className? The prerequisites of every class it has
 * already count too. Returns '' when it can, else the reason in plain words.
 */
WASD.whyNotClass = function (ch, className) {
  if (ch.identity.classes.some((c) => c.name === className)) return 'You already have this class.';
  const missing = WASD.missingForClass(ch, className);
  return missing.length ? `${className} needs ${missing.join(' and ')}.` : WASD.whyNoNewClass(ch);
};

/** The proficiencies a class gives when it isn't your first, in words: ['light armor', 'one skill from the rogue list']. */
WASD.multiclassGives = function (className) {
  const words = {
    light: 'light armor', medium: 'medium armor', shield: 'shields', simple: 'simple weapons', martial: 'martial weapons', shortsword: 'shortswords',
    bardSkill: 'one skill of your choice', bardInstruments: 'one musical instrument', rangerSkill: 'one skill from the ranger list', rogueSkill: 'one skill from the rogue list',
  };
  const m = WASD.MULTICLASS[className];
  // A content pack's class can name single weapons, and gives skills from its own list.
  const weapon = (k) => { const w = !words[k] && WASD.weaponData && WASD.weaponData(k); return w ? `${w.name.toLowerCase()}s` : words[k]; };
  const skills = (c) => words[c.group] || (/^classSkill-/.test(c.group) ? `${c.count === 1 ? 'one skill' : `${c.count} skills`} from the ${className} list` : '');
  return [...m.armorProf.map((k) => words[k]), ...m.weaponProf.map(weapon), ...(m.choices || []).map(skills)].filter(Boolean).concat((m.tools || []).map((t) => t.toLowerCase()));
};

/**
 * Class features that overlap with another class's: Unarmored Defense can't be gained twice, and
 * Extra Attack and Channel Divinity uses don't add up.
 *   ch: the sheet before the level; features: what the class gives -> { features, notes: [text] }
 */
WASD.overlaps = function (ch, className, features) {
  const others = ch.identity.classes.filter((c) => c.name !== className);
  const has = (c, name) => [WASD.classData[c.name], WASD.subclassOf(c.name, c.subclass)].filter(Boolean)
    .some((d) => Object.keys(d.features).some((l) => c.level >= Number(l) && d.features[l].some((x) => x.name === name)));
  const from = (name) => (others.find((c) => WASD.classData[c.name] && has(c, name)) || {}).name;
  const notes = [];
  const list = features.filter((x) => {
    if (x.name === 'Unarmored Defense' && from(x.name)) {
      notes.push(`You already have Unarmored Defense from ${from(x.name)}, and it can’t be gained twice. You keep the one you have.`);
      return false;
    }
    if (x.name === 'Extra Attack' && from(x.name)) notes.push(`You already have Extra Attack from ${from(x.name)}. They don’t add together: you still attack twice, not three times.`);
    return true;
  });
  const channel = others.some((c) => ((WASD.classData[c.name] || {}).resources || []).some((r) => r.id === 'channel')) && ch.combat.resources.some((r) => r.id === 'channel');
  if (channel && list.some((x) => /^Channel Divinity/.test(x.name))) notes.push('You can use the Channel Divinity effects of both classes, but the second class gives no extra uses.');
  return { features: list, notes };
};

/**
 * Give a raw character one level in className (in place): its class list, its character level, the
 * subclass when that class level brings one, and what a new class adds to the attacks.
 * Hit points, features, choices and spells are the Level Up dialog's job.
 *   subclass: the one to take if this level brings it (left out: the SRD's; null: not chosen yet)
 */
WASD.gainLevel = function (raw, className, subclass) {
  const id = raw.identity;
  const list = WASD.classesOf(raw);
  let mine = list.find((c) => c.name === className);
  const isNew = !mine;
  const cd = Object.prototype.hasOwnProperty.call(WASD.classData, className) ? WASD.classData[className] : null;
  if (isNew) { mine = { name: className, level: 0, subclass: '', ...(cd && cd.pack ? { hitDie: cd.hitDie } : {}) }; list.push(mine); }
  mine.level += 1;
  if (cd && cd.subclass && mine.level === cd.subclass.level && !WASD.subclassOf(className, mine.subclass)) {
    // A pack class with no subclass in a pack yet takes none (Change subclass on the Identity card can add it later).
    mine.subclass = subclass === null ? '' : (WASD.subclassOf(className, subclass) || WASD.subclassesFor(className)[0] || { name: '' }).name;
  }
  id.level = list.reduce((n, c) => n + c.level, 0);
  id.className = list[0].name;
  id.subclass = list[0].subclass;
  if (list.length > 1) id.classes = list;
  if (!isNew) return raw;

  // From one class to two, a Warlock's (or another pact caster's) used Pact Magic slots move out of the shared slot list.
  const sc = raw.spellcasting;
  if (sc && list.length === 2 && (WASD.castingOf(list[0].name, list[0].subclass) || {}).type === 'pact') {
    const pact = (WASD.slotTotals(list[0].name, list[0].level, list[0].subclass) || [])[0];
    sc.pact = { used: (pact && ((sc.slots || []).find((s) => s.level === pact.level) || {}).used) || 0 };
    sc.slots = [];
  }
  const start = (cd && cd.start) || {};
  const attacks = raw.combat.attacks;
  if (start.martialArts && !attacks.some((a) => a.special === 'martialArts')) attacks.push({ id: 'unarmed', name: 'Unarmed strike', special: 'martialArts' });
  if (start.sneakAttack && !attacks.some((a) => a.special === 'sneakAttack')) attacks.push({ id: 'sneak', name: 'Sneak Attack', special: 'sneakAttack', note: 'once per turn' });
  return raw;
};

/**
 * Swap a character's subclass for another one (in place): the old one's features go, the new one's come
 * for every level reached, and what it gives without a choice (Draconic Resilience's hit points and AC) follows.
 * Picks made for the old subclass stay saved but don't count, so switching back brings them back.
 */
WASD.changeSubclass = function (raw, className, name, dragonId) {
  const list = WASD.classesOf(raw);
  const mine = list.find((c) => c.name === className);
  const next = WASD.subclassOf(className, name);
  if (!mine || !next) return raw;
  const before = WASD.subclassOf(className, mine.subclass) || {};
  const gained = [];
  for (let l = next.level; l <= mine.level; l++) gained.push(...(next.features[l] || []).map((x) => ({ name: x.name, source: `${next.name} ${l}`, summary: x.summary })));
  const old = mine.subclass;
  const at = raw.features.findIndex((x) => WASD.fromSubclass(x, old));
  const rest = raw.features.filter((x) => !WASD.fromSubclass(x, old) && !WASD.fromSubclass(x, next.name));
  rest.splice(at < 0 ? rest.length : at, 0, ...WASD.nameDragon(gained, dragonId));
  raw.features = rest;

  mine.subclass = next.name;
  raw.identity.subclass = list[0].subclass;
  if (list.length > 1) raw.identity.classes = list;

  const hp = raw.combat.hp;
  const more = ((next.hpPerLevel || 0) - (before.hpPerLevel || 0)) * mine.level;
  hp.max = Math.max(1, hp.max + more);
  if (hp.current > 0) hp.current = Math.max(1, hp.current + more); // the store keeps it at or below the sheet's maximum
  if (mine === list[0] && (before.unarmored || next.unarmored)) {
    const rule = next.unarmored || WASD.classData[className].start.unarmored;
    if (rule) raw.combat.unarmored = rule; else delete raw.combat.unarmored;
  }
  if (raw.combat.active) { delete raw.combat.active.frenzy; delete raw.combat.active.sacred; } // powers of the old subclass
  return raw;
};

/** The caster levels a class's levels give for shared spell slots, by its type of spellcasting (pact: none). */
WASD.CASTER_SHARE = { full: (n) => n, half: (n) => Math.floor(n / 2), halfUp: (n) => Math.ceil(n / 2), third: (n) => Math.floor(n / 3) };
/** The levels a pack pact caster adds to another pact class's level, by its pactShare (rounded down). */
WASD.PACT_SHARE = { third: (n) => Math.floor(n / 3), half: (n) => Math.floor(n / 2), all: (n) => n };

/**
 * Spell slots for a list of classes ([{ name, level, subclass }]): { slots: [{ level, total }], pact: { level, total } or null }.
 * One class with Spellcasting uses its own table. With more than one, add the Bard, Cleric, Druid,
 * Sorcerer and Wizard levels and half the Paladin and Ranger levels (rounded down), then read the
 * Multiclass Spellcaster table, which is the same as the full casters' table. Pact Magic is separate.
 * Content pack casters count the same way by their type: full, half (rounded down), halfUp (half, rounded up)
 * or third (a third, rounded down). Each type's levels are added before rounding, like the Paladin's and Ranger's.
 * Pact slots: one pact class's own table; with a pack class whose pactShare joins it, its table at the added level.
 */
WASD.slotsFor = function (classes) {
  const casting = (c) => WASD.castingOf(c.name, c.subclass);
  const casters = classes.filter((c) => casting(c) && c.level >= casting(c).from);
  const pacts = casters.filter((c) => casting(c).type === 'pact');
  // A pack pact caster with pactShare joins another pact class (a Warlock): a share of its levels is added to that class's
  // level, and that class's table gives the slots. Without one to join, pact classes stay apart and the first one counts.
  const host = pacts.find((c) => !WASD.PACT_SHARE[casting(c).pactShare]);
  const joining = host ? pacts.filter((c) => c !== host && WASD.PACT_SHARE[casting(c).pactShare]) : [];
  const pactClass = joining.length
    ? { ...host, level: Math.min(WASD.CLASS_MAX_LEVEL, host.level + joining.reduce((n, c) => n + WASD.PACT_SHARE[casting(c).pactShare](c.level), 0)) }
    : pacts[0];
  const regular = casters.filter((c) => casting(c).type !== 'pact');
  let slots = [];
  if (regular.length === 1) slots = WASD.slotTotals(regular[0].name, regular[0].level, regular[0].subclass);
  else if (regular.length > 1) {
    const levels = (type) => classes.filter((c) => casting(c) && casting(c).type === type).reduce((n, c) => n + c.level, 0);
    const casterLevel = Object.keys(WASD.CASTER_SHARE).reduce((n, type) => n + WASD.CASTER_SHARE[type](levels(type)), 0);
    if (casterLevel > 0) slots = WASD.SLOT_TABLES.full[Math.min(casterLevel, WASD.CLASS_MAX_LEVEL) - 1].map((total, n) => ({ level: n + 1, total }));
  }
  return { slots, pact: pactClass ? (WASD.slotTotals(pactClass.name, pactClass.level, pactClass.subclass) || [])[0] || null : null };
};
