/*
 * load.js: part of the sheet (js/core/rules.js): the optional weight rule. What the character carries, and what it does
 * to speed and rolls.
 *   loadOf({ raw, items, scores, form }) -> { loadMode, loadState, load }
 *   loadMode: 'off' | 'capacity' | 'variant'; loadState: 'none' | 'encumbered' | 'heavy' | 'over'; form: Wild Shape's beast.
 */
(function (WASD) {
  'use strict';

  function loadOf({ raw, items, scores, form }) {
    // Optional rule: weight. 'capacity' shows carrying capacity (Strength x 15); 'variant' is the SRD's
    // Variant: Encumbrance (over 5 x Strength: speed -10; over 10 x Strength: speed -20 and disadvantage
    // on Strength, Dexterity and Constitution checks, attacks and saves; it replaces armor's Strength column).
    const loadMode = form ? 'off' : (raw.options && raw.options.encumbrance) || 'off';
    const weightOf = (i) => {
      if (typeof i.weight === 'number') return i.weight;
      const w = (i.kind === 'weapon' && WASD.weaponData && WASD.weaponData(i.srd, i.id, i.name))
        || ((i.armor || i.kind === 'shield') && WASD.armorData && WASD.armorData(i.srd, i.id, i.name));
      return w && typeof w.weight === 'number' ? w.weight : null;
    };
    const coinCount = Object.values(raw.equipment.coins || {}).reduce((t, n) => t + (Number(n) || 0), 0);
    const carried = items.reduce((t, i) => t + (weightOf(i) || 0) * (i.qty || 1), 0) + coinCount / 50;
    const unweighed = items.filter((i) => weightOf(i) === null).map((i) => i.name);
    const capacity = scores.str * 15;
    let loadState = 'none';
    let loadSpeed = 0;
    if (loadMode !== 'off') {
      if (carried > capacity) loadState = 'over';
      else if (loadMode === 'variant' && carried > scores.str * 10) loadState = 'heavy';
      else if (loadMode === 'variant' && carried > scores.str * 5) loadState = 'encumbered';
      if (loadMode === 'variant') loadSpeed = loadState === 'heavy' || loadState === 'over' ? -20 : loadState === 'encumbered' ? -10 : 0;
    }
    const load = {
      mode: loadMode, weight: Math.round(carried * 100) / 100, capacity, pushDrag: scores.str * 30,
      encumberedAt: scores.str * 5, heavyAt: scores.str * 10, state: loadState, speed: loadSpeed, unweighed,
      weightOf: Object.fromEntries(items.map((i) => [i.id, weightOf(i)])),
    };
    return { loadMode, loadState, load };
  }

  Object.assign(WASD.rulesParts, { loadOf });
})(window.WASD);
