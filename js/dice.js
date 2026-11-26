/*
 * dice.js: dice rolling. No DOM.
 *
 *   WASD.dice.roll(2, 6)        -> [3, 5]      (two d6)
 *   WASD.dice.parse('1d6')      -> { count: 1, sides: 6 }
 *   WASD.dice.rollParts(parts)  -> rolls each damage part SEPARATELY (by type)
 *   WASD.dice.rollParts(parts, { crit: true }) -> critical hit: every part's dice
 *                                 are rolled twice, the bonus is added once (2014 rules)
 */
(function (WASD) {
  'use strict';

  /** Random whole number 1..sides, using the browser's secure random source. */
  function die(sides) {
    const buf = new Uint32Array(1);
    const limit = Math.floor(0x100000000 / sides) * sides; // avoid modulo bias
    do { crypto.getRandomValues(buf); } while (buf[0] >= limit);
    return (buf[0] % sides) + 1;
  }

  function roll(count, sides) {
    return Array.from({ length: count }, () => die(sides));
  }

  function parse(expr) {
    const m = /^(\d+)d(\d+)$/.exec(expr);
    return m ? { count: Number(m[1]), sides: Number(m[2]) } : null;
  }

  const sum = (arr) => arr.reduce((a, b) => a + b, 0);

  /**
   * parts: [{ dice:'1d6', bonus:3, type:'piercing' }, ...]
   * returns: [{ type, dice, bonus, rolls:[4], total:7 }, ...]  (one entry per damage type)
   * With { crit: true }, '1d6' is rolled as 2d6 and `dice` says '2d6'.
   */
  function rollParts(parts, opts) {
    const times = opts && opts.crit ? 2 : 1;
    return parts.map((p) => {
      const { count, sides } = parse(p.dice);
      let rolls = (p.rerollLow ? WASD.dice.roll : roll)(count * times, sides); // WASD.dice.roll so tests can set the dice
      const bonus = p.bonus || 0;
      // Great Weapon Fighting (2014): reroll each 1 or 2 once and use the new roll.
      const rerolls = [];
      if (p.rerollLow) {
        rolls = rolls.map((r) => {
          if (r > 2) return r;
          const n = WASD.dice.roll(1, sides)[0];
          rerolls.push({ from: r, to: n });
          return n;
        });
      }
      return { type: p.type, dice: `${count * times}d${sides}`, bonus, rolls, rerolls, total: sum(rolls) + bonus };
    });
  }

  WASD.dice = { roll, parse, sum, rollParts };

  /*
   * Advantage and disadvantage (2014 rules: roll two d20s, keep the higher or the lower).
   * The choice applies to the NEXT d20 roll (attack, check, save, initiative, spell attack)
   * and then goes back to Normal, so it is never left on by mistake.
   */
  WASD.rollMode = 'normal'; // 'normal' | 'advantage' | 'disadvantage'
  /** Roll a d20 with the current mode: { roll, rolls: [a, b?], mode, text }. Resets the mode. */
  WASD.d20 = function (forceDisadvantage) {
    let mode = WASD.rollMode;
    WASD.rollMode = 'normal';
    // Advantage and disadvantage cancel out (2014: one of each means a normal roll).
    if (forceDisadvantage) mode = mode === 'advantage' ? 'normal' : 'disadvantage';
    if (mode === 'normal') { const r = WASD.dice.roll(1, 20)[0]; return { roll: r, rolls: [r], mode, text: `${r}` }; }
    const rolls = [WASD.dice.roll(1, 20)[0], WASD.dice.roll(1, 20)[0]];
    const kept = mode === 'advantage' ? Math.max(...rolls) : Math.min(...rolls);
    return { roll: kept, rolls, mode, text: `${kept} (${mode}: ${rolls[0]} and ${rolls[1]})` };
  };
  WASD.inputs['roll-mode'] = (el) => {
    if (!el.checked) return;
    WASD.rollMode = el.value;
    if (WASD.refresh) WASD.refresh(); // keep the same choice shown on every card
    WASD.announce(el.value === 'normal' ? 'Next d20 roll: normal.' : `Next d20 roll with ${el.value}.`);
  };
  /** The Normal / Advantage / Disadvantage choice. `key` keeps ids and radio groups unique per card. */
  WASD.rollModeHTML = function (key) {
    const opt = (v, label) => `<span class="mode-option"><input type="radio" name="roll-mode-${key}" id="roll-mode-${key}-${v}" value="${v}" data-input="roll-mode"${WASD.rollMode === v ? ' checked' : ''}><label for="roll-mode-${key}-${v}">${label}</label></span>`;
    return `<fieldset class="roll-mode" aria-describedby="roll-mode-${key}-hint"><legend>Next d20 roll</legend>
      ${opt('normal', 'Normal')}${opt('advantage', 'Advantage')}${opt('disadvantage', 'Disadvantage')}
      <p class="hint" id="roll-mode-${key}-hint">Advantage rolls two d20s and keeps the higher, disadvantage the lower. It goes back to Normal after one roll.</p></fieldset>`;
  };
})(window.WASD);
