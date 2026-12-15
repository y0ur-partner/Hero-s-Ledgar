/*
 * speeds.js: part of the sheet (js/core/rules.js): the walking speed and other speeds (climb, swim, fly).
 *   speedsOf({ raw, classes, form, shift, b, armorItem, shieldOn, heavyArmor, armorSpeed, load, customConditions, conditions, exhaustion,
 *     raceParts, raceSub, split, level, featDefs })  -> { speed: { speed, note }, otherSpeeds: [{ kind, name, feet, note }] }
 */
(function (WASD) {
  'use strict';

  const { CONDITIONS } = WASD.rulesParts;

  const SPEED_KINDS = ['climb', 'swim', 'fly'];
  /** Speed after conditions and exhaustion: { speed, note }. */
  function speedRule(base, conditions, exhaustion) {
    const zero = conditions.find((c) => c === 'grappled' || c === 'restrained');
    if (zero) return { speed: 0, note: `${CONDITIONS.find((c) => c.id === zero).name}: speed 0` };
    if (exhaustion >= 5) return { speed: 0, note: 'Exhaustion 5: speed 0' };
    if (exhaustion >= 2) return { speed: Math.floor(base / 2), note: `Exhaustion ${exhaustion}: speed halved` };
    return { speed: base, note: '' };
  }

  /** The walking speed with its note, and the other speeds. */
  function speedsOf({ raw, classes, form, shift, b, armorItem, shieldOn, heavyArmor, armorSpeed, load, customConditions, conditions, exhaustion,
    raceParts, raceSub, split, level, featDefs }) {
    // Class speed bonuses: Barbarian Fast Movement (no heavy armor), Monk Unarmored Movement (no armor, no shield).
    const classSpeed = classes.reduce((sum, c) => {
      const sb = c.cd && c.cd.speedBonus;
      const applies = sb && ((sb.needs === 'noArmor' && !armorItem && !shieldOn) || (sb.needs === 'noHeavyArmor' && !heavyArmor));
      return sum + (applies ? sb.values[Math.min(c.level, sb.values.length) - 1] || 0 : 0);
    }, 0);
    // The player's own conditions: feet less, halved or zero, after the free rules' (each says so in the note).
    const customSpeed = (sp) => customConditions.filter((c) => !c.missing).reduce((out, c) => c.fx.speeds.reduce((o, v) => {
      if (v === 'zero') return { speed: 0, note: [o.note, `${c.name}: speed 0`].filter(Boolean).join('; ') };
      if (v === 'half') return { speed: Math.floor(o.speed / 2), note: [o.note, `${c.name}: speed halved`].filter(Boolean).join('; ') };
      return { speed: Math.max(0, o.speed - v), note: [o.note, `${c.name}: ${v} feet less`].filter(Boolean).join('; ') };
    }, out), sp);
    const walk = !form ? raw.combat.speed + b('speed') + classSpeed + armorSpeed + load.speed : form.speeds.walk ? form.speeds.walk + b('speed') + classSpeed : 0;
    const speed = customSpeed(speedRule(walk, conditions, exhaustion));
    // Other speeds (climb, swim, fly) from a pack race, feat, subclass, kind or optional feature: the highest of each kind.
    // 'walk': equal to your walking speed (as it is now). Conditions and exhaustion change them like walking.
    const shiftSpeeds = shift && shift.speeds ? [{ list: shift.speeds, lv: 20, from: shift.name }] : [];
    const speedSources = form ? [{ list: form.speeds.other, lv: 20, from: '' }, ...shiftSpeeds] : [
      ...shiftSpeeds,
      ...raceParts.map((p) => ({ list: p.speeds, lv: level, from: p === raceSub ? split.subrace : split.race })),
      ...featDefs.map((d) => ({ list: d.speeds, lv: 20, from: d.name })),
      ...classes.flatMap((c) => [c.sub, ...c.opts].filter(Boolean).map((src) => ({ list: src.pack ? src.speeds : null, lv: c.level, from: src.name }))),
    ];
    const otherSpeeds = [...SPEED_KINDS, ...(form ? ['burrow'] : [])].map((kind) => {
      const all = speedSources.flatMap((x) => (x.list || []).filter((y) => y.kind === kind && x.lv >= (y.level || 1)).map((y) => ({ ...y, from: x.from })));
      if (!all.length) return null;
      const feetOf = (y) => (y.feet === 'walk' ? speed.speed : customSpeed(speedRule(y.feet, conditions, exhaustion)).speed);
      const best = all.reduce((a, y) => (feetOf(y) > feetOf(a) ? y : a));
      return { kind, name: kind[0].toUpperCase() + kind.slice(1), feet: feetOf(best), note: [best.note, best.from].filter(Boolean).join('. ') };
    }).filter(Boolean);
    return { speed, otherSpeeds };
  }

  Object.assign(WASD.rulesParts, { speedsOf });
})(window.WASD);
