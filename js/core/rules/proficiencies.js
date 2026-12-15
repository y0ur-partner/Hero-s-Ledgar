/*
 * proficiencies.js: part of the sheet (js/core/rules.js): weapon and armor proficiencies, and half proficiency on checks.
 *   proficienciesOf({ classes, main, fromRace, featDefs, pb }) -> { profsOf, weaponProfs, armorProfs, knowsWeapon, knowsArmor, half }
 *   main: the starting class; fromRace(key): that list from the race and subrace. knowsWeapon(w, name) and knowsArmor(cat): is the
 *   character proficient; half(ability): what half proficiency adds. choicesOf (choices.js) adds weapons the player picks to weaponProfs.
 */
(function (WASD) {
  'use strict';

  const { uniq, started } = WASD.rulesParts;

  function proficienciesOf({ classes, main, fromRace, featDefs, pb }) {
    // Weapon and armor proficiencies (SRD 5.1): class, subclass (Life Domain: heavy armor), race and subrace.
    // A class taken later gives only some of its proficiencies (js/data/multiclass.js).
    const profsOf = (c, key) => ((c.first ? c.cd : WASD.MULTICLASS[c.name]) || {})[key] || [];
    const weaponProfs = uniq([...classes.flatMap((c) => [...profsOf(c, 'weaponProf'), ...((c.sub && c.sub.weaponProf) || [])]), ...fromRace('weaponProf'), ...featDefs.flatMap((d) => d.weaponProf || [])]);
    const armorProfs = uniq([...classes.flatMap((c) => [...profsOf(c, 'armorProf'), ...((c.sub && c.sub.armorProf) || [])]), ...fromRace('armorProf'), ...featDefs.flatMap((d) => d.armorProf || [])]);
    // A campaign setting can give a class more weapons by name: a free-rules weapon's id, or a pack weapon's name ('name:<slug>').
    const setting = WASD.packs && WASD.packs.setting ? WASD.packs.setting() : null;
    if (setting && setting.weaponProfs) {
      classes.forEach((c) => Object.keys(setting.weaponProfs).filter((k) => WASD.slug(k) === WASD.slug(c.name)).forEach((k) => setting.weaponProfs[k].forEach((n) => {
        const w = WASD.WEAPONS.find((x) => WASD.slug(x.name) === WASD.slug(n) || x.id === WASD.slug(n));
        const id = w ? w.id : `name:${WASD.slug(n)}`;
        if (!weaponProfs.includes(id)) weaponProfs.push(id);
      })));
    }
    const knowsWeapon = (w, name) => !main.cd || weaponProfs.includes(w.cat) || weaponProfs.includes(w.id) || (!!name && weaponProfs.includes(`name:${WASD.slug(name)}`));
    const knowsArmor = (cat) => !main.cd || armorProfs.includes(cat);
    // Half proficiency on checks you aren't proficient in: Jack of All Trades (Bard 2, rounded down)
    // and Remarkable Athlete (Champion 7, rounded up, Strength/Dexterity/Constitution only).
    const halfRules = classes.flatMap((c) => [c.cd && c.cd.halfProf, c.sub && c.sub.halfProf].filter((h) => started(c, h)));
    const half = (ability) => Math.max(0, ...halfRules.filter((h) => !h.abilities || h.abilities.includes(ability))
      .map((h) => (h.roundUp ? Math.ceil(pb / 2) : Math.floor(pb / 2))));
    return { profsOf, weaponProfs, armorProfs, knowsWeapon, knowsArmor, half };
  }

  Object.assign(WASD.rulesParts, { proficienciesOf });
})(window.WASD);
