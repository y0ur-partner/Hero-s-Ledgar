/*
 * shared.js: what the files in js/core/rules/ and js/core/rules.js share (WASD.rulesParts): the abilities, the skills and
 * a few questions about class rules, the conditions and exhaustion, whether an item's magic counts, spell data by name, and
 * what changes one d20 roll.
 * Only these files use WASD.rulesParts; the rest of the app uses WASD.rules.
 */
(function (WASD) {
  'use strict';

  const ABILITIES = [
    { key: 'str', name: 'Strength' },
    { key: 'dex', name: 'Dexterity' },
    { key: 'con', name: 'Constitution' },
    { key: 'int', name: 'Intelligence' },
    { key: 'wis', name: 'Wisdom' },
    { key: 'cha', name: 'Charisma' },
  ];

  const SKILLS = [
    ['Acrobatics', 'dex'], ['Animal Handling', 'wis'], ['Arcana', 'int'],
    ['Athletics', 'str'], ['Deception', 'cha'], ['History', 'int'],
    ['Insight', 'wis'], ['Intimidation', 'cha'], ['Investigation', 'int'],
    ['Medicine', 'wis'], ['Nature', 'int'], ['Perception', 'wis'],
    ['Performance', 'cha'], ['Persuasion', 'cha'], ['Religion', 'int'],
    ['Sleight of Hand', 'dex'], ['Stealth', 'dex'], ['Survival', 'wis'],
  ].map(([name, ability]) => ({ name, ability }));

  /*
   * Conditions (SRD 5.1 appendix PH-A), with short reminders of what they do.
   * Applied for you: speed (speedRule in js/core/rules/speeds.js) and `rolls`, what the condition does to your own
   * d20 rolls: attack / check: 'adv' | 'dis', saveDis: saves with disadvantage, saveFail: saves that
   * fail automatically. The rest is a reminder, because it depends on the situation.
   */
  const NO_STR_DEX = { saveFail: ['str', 'dex'], text: 'Strength and Dexterity saves fail automatically' };
  const CONDITIONS = [
    { id: 'blinded', name: 'Blinded', summary: 'Can’t see; fails checks that need sight. Attacks against you have advantage; your attacks have disadvantage.', rolls: { attack: 'dis', text: 'disadvantage on attack rolls' } },
    { id: 'charmed', name: 'Charmed', summary: 'Can’t attack or harm the charmer. The charmer has advantage on social checks with you.' },
    { id: 'deafened', name: 'Deafened', summary: 'Can’t hear; fails checks that need hearing.' },
    { id: 'frightened', name: 'Frightened', summary: 'Disadvantage on checks and attacks while the source is in sight. Can’t willingly move closer to it.', rolls: { attack: 'dis', check: 'dis', text: 'disadvantage on attack rolls and ability checks while you can see the source' } },
    { id: 'grappled', name: 'Grappled', summary: 'Speed 0. Ends if the grappler is incapacitated or you are moved out of reach.' },
    { id: 'incapacitated', name: 'Incapacitated', summary: 'Can’t take actions or reactions.' },
    { id: 'invisible', name: 'Invisible', summary: 'Can’t be seen without magic. Attacks against you have disadvantage; your attacks have advantage.', rolls: { attack: 'adv', text: 'advantage on attack rolls' } },
    { id: 'paralyzed', name: 'Paralyzed', summary: 'Incapacitated; can’t move or speak. Fails Str and Dex saves. Attacks against you have advantage; hits from within 5 feet are critical.', rolls: NO_STR_DEX },
    { id: 'petrified', name: 'Petrified', summary: 'Turned to stone: incapacitated, can’t move or speak. Fails Str and Dex saves; resistance to all damage.', rolls: NO_STR_DEX },
    { id: 'poisoned', name: 'Poisoned', summary: 'Disadvantage on attack rolls and ability checks.', rolls: { attack: 'dis', check: 'dis', text: 'disadvantage on attack rolls and ability checks' } },
    { id: 'prone', name: 'Prone', summary: 'Crawl or stand up. Disadvantage on your attacks. Attacks from within 5 feet have advantage, from farther away disadvantage.', rolls: { attack: 'dis', text: 'disadvantage on attack rolls' } },
    { id: 'restrained', name: 'Restrained', summary: 'Speed 0. Attacks against you have advantage; your attacks have disadvantage. Disadvantage on Dex saves.', rolls: { attack: 'dis', saveDis: ['dex'], text: 'disadvantage on attack rolls and Dexterity saves' } },
    { id: 'stunned', name: 'Stunned', summary: 'Incapacitated; can’t move; speaks only falteringly. Fails Str and Dex saves. Attacks against you have advantage.', rolls: NO_STR_DEX },
    { id: 'unconscious', name: 'Unconscious', summary: 'Incapacitated, can’t move or speak, drops what it holds and falls prone. Fails Str and Dex saves. Attacks have advantage; hits from within 5 feet are critical.', rolls: NO_STR_DEX },
  ];
  /** Exhaustion levels 1 to 6; each level also has the effects of the levels below it. */
  const EXHAUSTION = [
    '',
    'Disadvantage on ability checks',
    'Speed halved',
    'Disadvantage on attack rolls and saving throws',
    'Hit point maximum halved',
    'Speed reduced to 0',
    'Death',
  ];

  /** A number from saved data, or 0. */
  const num = (v) => (Number.isFinite(v) ? v : 0);

  /** Items saved before attunement was tracked count as attuned. */
  const isAttuned = (item) => !!item.attunement && item.attuned !== false;
  /** Do an item's magic bonuses count now? Without its attunement it is an ordinary item. */
  const isActive = (item) => !!item.equipped && (!item.attunement || isAttuned(item));

  /** An ability score's modifier. */
  const abilityMod = (score) => Math.floor((score - 10) / 2);

  const abilityName = (key) => (ABILITIES.find((a) => a.key === key) || {}).name || key;

  /** The list without empty values and repeats, in its order. */
  const uniq = (xs) => xs.filter((x, i) => x && xs.indexOf(x) === i);

  /** Spell data by name (js/data/spells.js and content packs), built once; resetSpells() when the packs change. */
  let spellIndex = null;
  const resetSpells = () => { spellIndex = null; };
  const spellData = (name) => {
    if (!spellIndex) spellIndex = new Map((WASD.spells || []).map((x) => [x.name, x]));
    return spellIndex.get(name) || null;
  };

  /** The sources that touch one roll. kind: 'attack' | 'check' | 'save' -> { adv: [names], dis: [names], fail: [names] }. */
  function rollEffects(sources, kind, ability, melee) {
    const on = sources.filter((s) => (!s.abilities || s.abilities.includes(ability)) && (!s.melee || melee));
    const names = (test) => on.filter(test).map((s) => s.name);
    if (kind === 'save') return { adv: names((s) => (s.saveAdv || []).includes(ability)), dis: names((s) => (s.saveDis || []).includes(ability)), fail: names((s) => (s.saveFail || []).includes(ability)) };
    return { adv: names((s) => s[kind] === 'adv'), dis: names((s) => s[kind] === 'dis'), fail: [] };
  }

  // Has a class rule started? A rule is a class level (rageFrom: 1) or { level, ... } in the class data.
  const started = (c, rule) => !!rule && c.level >= (typeof rule === 'number' ? rule : rule.level);

  /**
   * Has an optional class feature replaced this feature? replaced: the names it replaces. A row that names several
   * ("Favored Enemy and Natural Explorer improvements") is replaced when all of them are; "X improvement" goes with X.
   */
  const isReplaced = (name, replaced) => !!replaced && replaced.length > 0 && String(name).replace(/ improvements?$/i, '').split(/ and /i)
    .every((part) => replaced.some((r) => WASD.slug(r) === WASD.slug(part)));
  WASD.isReplaced = isReplaced;

  WASD.rulesParts = { ABILITIES, SKILLS, CONDITIONS, EXHAUSTION, abilityMod, abilityName, num, uniq, isAttuned, isActive, started, isReplaced, spellData, resetSpells,
    rollEffects };
})(window.WASD);
