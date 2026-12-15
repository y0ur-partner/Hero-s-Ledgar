/*
 * hit-dice.js: part of the sheet (js/core/rules.js): the Hit Dice, spent and left.
 *   hitDiceOf(raw, classes)  -> [{ die, max, used, left }], the starting class's die first
 */
(function (WASD) {
  'use strict';

  // Hit Dice, one pool per die size: paladin 5 / fighter 5 is 10d10, paladin 5 / cleric 5 is 5d10 + 5d8.
  function hitDiceOf(raw, classes) {
    const hitDicePools = [];
    classes.forEach((c) => {
      // A later class from a pack that is off: the die it was saved with (js/data/multiclass.js).
      const die = c.first ? raw.combat.hitDie : (c.cd && c.cd.hitDie) || c.hitDie || raw.combat.hitDie;
      const pool = hitDicePools.find((p) => p.die === die);
      if (pool) pool.max += c.level; else hitDicePools.push({ die, max: c.level });
    });
    hitDicePools.forEach((p) => {
      const spent = p.die === raw.combat.hitDie ? raw.combat.hitDiceUsed : (raw.combat.hitDiceOther || {})[p.die];
      p.used = Math.max(0, Math.min(p.max, Number(spent) || 0));
      p.left = p.max - p.used;
    });
    return hitDicePools;
  }

  Object.assign(WASD.rulesParts, { hitDiceOf });
})(window.WASD);
