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
   * With { crit: true }, '1d6' is rolled as 2d6 and `dice` says '2d6'. A part's critExtra adds that many
   * more dice on a critical hit (Brutal Critical, Savage Attacks): 1d12 with critExtra 1 is 3d12.
   * A part with no dice (dice: '', like an unarmed strike's 1 + Strength) is just its bonus, critical or not.
   */
  function rollParts(parts, opts) {
    const times = opts && opts.crit ? 2 : 1;
    return parts.map((p) => {
      if (!parse(p.dice)) return { type: p.type, dice: '', bonus: p.bonus || 0, rolls: [], rerolls: [], total: p.bonus || 0 };
      const { count, sides } = parse(p.dice);
      const n = count * times + (times > 1 ? p.critExtra || 0 : 0);
      let rolls = (p.rerollLow || p.critExtra ? WASD.dice.roll : roll)(n, sides); // WASD.dice.roll so tests can set the dice
      const bonus = p.bonus || 0;
      // Great Weapon Fighting (2014): reroll each 1 or 2 once and use the new roll.
      const rerolls = [];
      if (p.rerollLow) {
        rolls = rolls.map((r) => {
          if (r > 2) return r;
          const now = WASD.dice.roll(1, sides)[0];
          rerolls.push({ from: r, to: now });
          return now;
        });
      }
      return { type: p.type, dice: `${n}d${sides}`, bonus, rolls, rerolls, total: sum(rolls) + bonus };
    });
  }

  WASD.dice = { roll, parse, sum, rollParts };

  /*
   * Advantage and disadvantage (2014 rules: roll two d20s, keep the higher or the lower).
   * The choice applies to the NEXT d20 roll (attack, check, save, initiative, spell attack)
   * and then goes back to Normal, so it is never left on by mistake.
   */
  WASD.rollMode = 'normal'; // 'normal' | 'advantage' | 'disadvantage'
  WASD.rollSkip = false;    // true: the next roll ignores conditions, exhaustion, load and untrained armor
  /** "A, B and C" (or with word 'or': "A, B or C"). */
  const list = (names, word = 'and') => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} ${word} ${names[names.length - 1]}`);
  WASD.listNames = list;
  /**
   * Roll a d20 with the current mode: { roll, rolls: [a, b?], mode, text }. Resets the mode.
   *   effects: { adv: [names], dis: [names] } from the rules (conditions, load...); "Ignore" skips these
   *   always:  a name that always gives disadvantage on this roll (e.g. 'Chain mail' on Stealth)
   *   opts:    { noLuck: true } for a roll that isn't yours (a companion's), so Halfling Lucky doesn't apply
   * 2014 rules: any advantage and any disadvantage together, however many, make a normal roll.
   * Halfling Lucky: a 1 is rerolled once and the new roll counts. With two dice, only one of them is rerolled.
   */
  function luckyReroll(rolls, opts) {
    const i = WASD.character && WASD.character.combat.lucky && !(opts && opts.noLuck) ? rolls.indexOf(1) : -1;
    if (i < 0) return '';
    rolls[i] = WASD.dice.roll(1, 20)[0];
    return `, Lucky rerolled a 1 into ${rolls[i]}`;
  }
  WASD.d20 = function (effects, always, opts) {
    const chosen = WASD.rollMode;
    const now = WASD.rollSkip || !effects ? { adv: [], dis: [] } : effects;
    WASD.rollMode = 'normal';
    WASD.rollSkip = false;
    const advFrom = now.adv;
    const disFrom = [...(always ? [always] : []), ...now.dis];
    const adv = chosen === 'advantage' || advFrom.length > 0;
    const dis = chosen === 'disadvantage' || disFrom.length > 0;
    if (adv === dis) {
      const one = [WASD.dice.roll(1, 20)[0]];
      const luck = luckyReroll(one, opts);
      const r = one[0];
      const why = adv ? `, advantage${advFrom.length ? ` from ${list(advFrom)}` : ''} cancelled by ${disFrom.length ? list(disFrom) : 'disadvantage'}` : '';
      return { roll: r, rolls: [r], mode: 'normal', text: `${r}${luck}${why}` };
    }
    const mode = adv ? 'advantage' : 'disadvantage';
    const from = adv ? advFrom : disFrom;
    const rolls = [WASD.dice.roll(1, 20)[0], WASD.dice.roll(1, 20)[0]];
    const luck = luckyReroll(rolls, opts);
    const kept = adv ? Math.max(...rolls) : Math.min(...rolls);
    return { roll: kept, rolls, mode, text: `${kept} (${mode}: ${rolls[0]} and ${rolls[1]})${luck}${from.length ? `, from ${list(from)}` : ''}` };
  };
  WASD.inputs['roll-skip'] = (el) => {
    WASD.rollSkip = el.checked;
    if (WASD.refresh) WASD.refresh();
    WASD.announce(el.checked ? 'The next d20 roll ignores these effects.' : 'Effects apply to the next d20 roll.');
  };
  WASD.inputs['roll-mode'] = (el) => {
    if (!el.checked) return;
    WASD.rollMode = el.value;
    if (WASD.refresh) WASD.refresh(); // keep the same choice shown on every card
    WASD.announce(el.value === 'normal' ? 'Next d20 roll: normal.' : `Next d20 roll with ${el.value}.`);
  };
  /** What conditions, exhaustion, load and armor do to your rolls now, with a way to ignore it once. */
  function effectsHTML(key) {
    const now = WASD.character ? WASD.character.combat.rollSources : [];
    if (!now.length) return '';
    return `
      <div class="roll-effects">
        <p>Applied to your rolls:</p>
        <ul class="plain-list">${now.map((s) => `<li><strong>${WASD.esc(s.name)}:</strong> ${WASD.esc(s.text)}</li>`).join('')}</ul>
        <div class="choice choice--inline"><input type="checkbox" id="roll-skip-${key}" data-input="roll-skip"${WASD.rollSkip ? ' checked' : ''}><label for="roll-skip-${key}">Ignore these for the next roll</label></div>
      </div>`;
  }
  /** The Normal / Advantage / Disadvantage choice. `key` keeps ids and radio groups unique per card. */
  WASD.rollModeHTML = function (key) {
    const opt = (v, label) => `<span class="mode-option"><input type="radio" name="roll-mode-${key}" id="roll-mode-${key}-${v}" value="${v}" data-input="roll-mode"${WASD.rollMode === v ? ' checked' : ''}><label for="roll-mode-${key}-${v}">${label}</label></span>`;
    return `<fieldset class="roll-mode" aria-describedby="roll-mode-${key}-hint"><legend>Next d20 roll</legend>
      ${opt('normal', 'Normal')}${opt('advantage', 'Advantage')}${opt('disadvantage', 'Disadvantage')}
      <p class="hint" id="roll-mode-${key}-hint">Advantage rolls two d20s and keeps the higher, disadvantage the lower. It goes back to Normal after one roll.</p>${effectsHTML(key)}</fieldset>`;
  };
})(window.WASD);
