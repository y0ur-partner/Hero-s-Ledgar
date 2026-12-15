/*
 * shared.js: what the files in js/core/rules/ and js/core/rules.js share (WASD.rulesParts): the abilities, the skills and
 * a few questions about class rules. Only these files use WASD.rulesParts; the rest of the app uses WASD.rules.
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

  // Has a class rule started? A rule is a class level (rageFrom: 1) or { level, ... } in the class data.
  const started = (c, rule) => !!rule && c.level >= (typeof rule === 'number' ? rule : rule.level);

  /**
   * Has an optional class feature replaced this feature? replaced: the names it replaces. A row that names several
   * ("Favored Enemy and Natural Explorer improvements") is replaced when all of them are; "X improvement" goes with X.
   */
  const isReplaced = (name, replaced) => !!replaced && replaced.length > 0 && String(name).replace(/ improvements?$/i, '').split(/ and /i)
    .every((part) => replaced.some((r) => WASD.slug(r) === WASD.slug(part)));
  WASD.isReplaced = isReplaced;

  WASD.rulesParts = { ABILITIES, SKILLS, started, isReplaced };
})(window.WASD);
