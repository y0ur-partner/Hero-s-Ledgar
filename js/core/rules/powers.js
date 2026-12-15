/*
 * powers.js: part of the sheet (js/core/rules.js): the powers of pack subclasses, optional class features and feats, switched on
 * and off on the Combat card (js/play/powers.js).
 *   powersOf({ raw, classes, featOnce, equipped, level, pb, mods, armorKind }) -> { packPowers, powerOn }
 *   armorKind: 'none' | 'light' | 'medium' | 'heavy', the armor worn; powerOn(c, name): is that power of the class on and working?
 */
(function (WASD) {
  'use strict';

  const { num, isReplaced } = WASD.rulesParts;

  function powersOf({ raw, classes, featOnce, equipped, level, pb, mods, armorKind }) {
    // Powers from packs that are switched on (raw.combat.active[id], js/play/powers.js): while what they need is worn (no armor,
    // or light armor; no shield), their bonuses count, a number or an ability modifier (at least 1). Not ability scores,
    // so addLaterBonuses (js/core/rules/bonuses.js) adds them, once the modifiers are known.
    // A feat's powers count from the moment it is taken, and go by the character's level.
    const powerSources = [...classes.flatMap((c) => [c.sub, ...c.opts].map((src) => ({ c, src }))), ...featOnce.map((src) => ({ c: { name: '', level, replaced: [] }, src, feat: true }))];
    const packPowers = powerSources.filter(({ src }) => src && src.powers).flatMap(({ c, src, feat }) => src.powers
      .filter((q) => feat || (c.level >= (q.level || 1) && !isReplaced(q.name, c.replaced)))
      .map((q) => {
        const id = feat ? `pack-feat-${WASD.slug(src.name)}-${WASD.slug(q.name)}` : `pack-${WASD.slug(c.name)}-${WASD.slug(q.name)}`;
        const blocked = [q.armor === 'none' && armorKind !== 'none' ? 'armor' : '', q.armor === 'light' && ['medium', 'heavy'].includes(armorKind) ? `${armorKind} armor` : '',
          q.noShield && equipped.some((i) => i.kind === 'shield') ? 'a shield' : ''].filter(Boolean);
        const parts = (q.modifiers || []).map((m) => ({ stat: m.stat, value: m.ability ? Math.max(1, mods[m.ability]) : num(m.value) }));
        return { id, name: q.name, cls: c.name, level: q.level || 1, spends: q.spends || '', text: q.text || '', source: src.name, on: !!(raw.combat.active || {})[id], blocked, parts,
          temp: (q.tempPerLevel || 0) * c.level, group: q.group || '', freeSwitch: !!q.freeSwitch && c.level >= q.freeSwitch, stays: !!q.stays, feat: !!feat,
          advantage: q.advantage || [], weapon: q.weapon === 'halfProf' ? Math.floor(pb / 2) : num(q.weapon) };
      }));
    // An attack or extra damage that a power gives shows only while that power is on.
    const powerOn = (c, name) => !name || packPowers.some((q) => q.on && !q.blocked.length && q.cls === c.name && WASD.slug(q.name) === WASD.slug(name));
    return { packPowers, powerOn };
  }

  Object.assign(WASD.rulesParts, { powersOf });
})(window.WASD);
