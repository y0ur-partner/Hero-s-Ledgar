/*
 * bonuses.js: part of the sheet (js/core/rules.js): what items, feats, the race and class features add, by stat (STAT_LABELS).
 *   bonusesOf({ classes, equipped, featDefs, raceParts, form, shift })
 *     -> { bonus, featBonus, setTo, addTo, shiftMods, isScore, b, ownBonus }
 *     b(stat): the total so far. form: the beast whose numbers count; shift: a feat's form.
 *   addLaterBonuses({ classes, mods, armorKind, packPowers, customConditions, featBonus, addTo }): adds to the same totals (so b
 *     sees it) what can depend on an ability modifier or on what is switched on: powers, the player's own conditions, subclasses.
 */
(function (WASD) {
  'use strict';

  const { ABILITIES, num, isActive } = WASD.rulesParts;

  const SHIELD_AC = [{ stat: 'ac', value: 2 }];
  const activeMods =(item) => (isActive(item) ? item.modifiers || [] : item.equipped && item.kind === 'shield' ? SHIELD_AC : []);

  function bonusesOf({ classes, equipped, featDefs, raceParts, form, shift }) {
    // Add up the modifiers of feats and of the items in use (equipped, and attuned if they need it), by stat.
    // A magic weapon's own to hit and damage stay with that weapon (ownBonus).
    const bonus = {};      // from items
    const featBonus = {};
    const setTo = {};      // { str: 19 }: the score becomes 19 unless it is already higher
    const ofWeapon = (i, m) => i.kind === 'weapon' && (m.stat === 'toHit' || m.stat === 'damage');
    const addTo = (totals, m) => {
      if (m.set) setTo[m.stat] = Math.max(setTo[m.stat] || 0, num(m.set));
      else totals[m.stat] = (totals[m.stat] || 0) + num(m.value);
    };
    equipped.forEach((i) => activeMods(i).filter((m) => !ofWeapon(i, m)).forEach((m) => addTo(bonus, m)));
    [...featDefs, ...raceParts].forEach((d) => (d.modifiers || []).forEach((m) => addTo(featBonus, m))); // a pack race's bonuses work like a feat's
    // A form's bonuses too. With a beast's statistics its ability scores come later, on top of the beast's.
    const shiftMods = (shift && shift.modifiers) || [];
    const isScore = (m) => ABILITIES.some((a) => a.key === m.stat);
    shiftMods.filter((m) => !(form && isScore(m))).forEach((m) => addTo(featBonus, m));
    // An optional class feature's bonuses, from their class level (Roving: +5 speed at 6th).
    classes.forEach((c) => c.opts.forEach((o) => (o.modifiers || []).filter((m) => c.level >= (m.level || 1)).forEach((m) => addTo(featBonus, m))));
    const b = (stat) => (bonus[stat] || 0) + (featBonus[stat] || 0);
    /** A weapon's own magic: { toHit, damage, extra: [{ dice, type }] }. */
    const ownBonus = (itemId) => {
      const i = equipped.find((x) => x.id === itemId);
      const sum = (stat) => (i ? activeMods(i).filter((m) => ofWeapon(i, m) && m.stat === stat).reduce((n, m) => n + num(m.value), 0) : 0);
      return { toHit: sum('toHit'), damage: sum('damage'), extra: (i && isActive(i) && i.extra) || [] };
    };
    return { bonus, featBonus, setTo, addTo, shiftMods, isScore, b, ownBonus };
  }

  function addLaterBonuses({ classes, mods, armorKind, packPowers, customConditions, featBonus, addTo }) {
    packPowers.filter((q) => q.on && !q.blocked.length).forEach((q) => q.parts.forEach((m) => addTo(featBonus, m)));
    customConditions.filter((c) => !c.missing).forEach((c) => c.fx.modifiers.forEach((m) => addTo(featBonus, m)));
    // A pack subclass's bonuses, from their class level: a number or an ability modifier, some only in some armor
    // (none; light or none; heavy). Like the powers, added once the modifiers are known.
    const armorFits = (need) => !need || (need === 'none' ? armorKind === 'none' : need === 'light' ? ['none', 'light'].includes(armorKind) : armorKind === need);
    classes.filter((c) => c.sub && c.sub.pack && c.sub.modifiers).forEach((c) => c.sub.modifiers
      .filter((m) => c.level >= (m.level || 1) && armorFits(m.armor))
      .forEach((m) => addTo(featBonus, { stat: m.stat, value: m.ability ? mods[m.ability] : num(m.value) })));
  }

  Object.assign(WASD.rulesParts, { bonusesOf, addLaterBonuses });
})(window.WASD);
