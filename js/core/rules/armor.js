/*
 * armor.js: part of the sheet (js/core/rules.js): the Armor Class, and the armor's rules shown as notes on the Combat card.
 *   armorClassOf({ raw, classes, raceParts, featOnce, equipped, mods, b, form, shift, hasStyle })
 *     -> { armorItem, shieldOn, armorInfo, inMedium, mediumRule, armorClass, shiftAc }
 *   armorNotesOf({ armorItem, armorInfo, shieldOn, inMedium, mediumRule, scores, loadMode, raceParts, split, knowsArmor })
 *     -> { armorNotes, armorSpeed, stealthDisadvantage, lacks }
 *   form: Wild Shape's beast; shift: a feat's form; hasStyle(name): a fighting style the character has;
 *   loadMode: the weight rule in use (loadOf, js/core/rules/load.js); knowsArmor(cat): proficient with that armor.
 */
(function (WASD) {
  'use strict';

  function armorClassOf({ raw, classes, raceParts, featOnce, equipped, mods, b, form, shift, hasStyle }) {
    // Armor Class: the equipped armor's base + Dex (capped for medium armor), or 10 + Dex unarmored.
    const armorItem = equipped.find((i) => i.armor);
    const shieldOn = equipped.some((i) => i.kind === 'shield'); // its +2 AC is an item modifier
    // The armor's table entry (an item can carry its own numbers, item.stats: one that isn't in the SRD tables).
    const armorInfo = armorItem && WASD.armorData ? armorItem.stats || WASD.armorData(armorItem.srd, armorItem.id, armorItem.name) : null;
    // A pack feat's medium armor rule: more Dexterity to AC, no Stealth disadvantage. Several feats: the best of each.
    const inMedium = !!(armorInfo && armorInfo.cat === 'medium');
    const mediumRule = featOnce.filter((d) => d.mediumArmor).reduce((o, d) => ({
      maxDex: Math.max(o.maxDex, d.mediumArmor.maxDex || 0), stealth: o.stealth || (d.mediumArmor.stealth ? d.name : ''),
    }), { maxDex: 0, stealth: '' });
    let armorClass;
    if (armorItem) {
      const a = armorItem.armor;
      const most = a.maxDex != null && inMedium && mediumRule.maxDex ? Math.max(a.maxDex, mediumRule.maxDex) : a.maxDex;
      const dex = most == null ? mods.dex : Math.min(mods.dex, most);
      armorClass = a.base + (a.addDex === false ? 0 : dex);
      if (hasStyle('Defense')) armorClass += 1; // Defense: +1 AC while wearing armor
    } else {
      // Unarmored: 10 + Dex, or a class/subclass rule such as Unarmored Defense
      // (Barbarian 10 + Dex + Con, Monk 10 + Dex + Wis) or Draconic Resilience (13 + Dex).
      // A Monk's Unarmored Defense doesn't work with a shield (Barbarian's does).
      // With several ways to work out AC you use the best one. Unarmored Defense counts from one class only.
      const ways = [{ base: 10, add: ['dex'] }];
      // Natural armor from a pack race: its own base, with or without Dexterity. A shield still adds.
      raceParts.filter((p) => p.unarmored && !form).forEach((p) => ways.push({ base: p.unarmored.base, add: p.unarmored.dex ? ['dex'] : [] }));
      let hasDefense = false;
      classes.forEach((c) => {
        const defense = !!(c.cd && c.cd.unarmoredDefense);
        const rule = c.first ? raw.combat.unarmored : (c.sub && c.sub.unarmored) || (c.cd && c.cd.start && c.cd.start.unarmored);
        if (rule && !(defense && hasDefense) && !(c.cd && c.cd.unarmoredNoShield && shieldOn)) ways.push(rule);
        if (defense) hasDefense = true;
      });
      armorClass = Math.max(...ways.map((w) => w.base + w.add.reduce((sum, k) => sum + mods[k], 0)), form ? form.beast.ac : 0);
    }
    // A pack feat's form: the Armor Class can't be lower than the form's, or the beast's when the armor is worn over it.
    const fromShift = shift ? Math.max(shift.ac || 0, form ? form.beast.ac : 0) : 0;
    const shiftAc = fromShift > armorClass;
    if (shiftAc) armorClass = fromShift;
    armorClass += b('ac');
    return { armorItem, shieldOn, armorInfo, inMedium, mediumRule, armorClass, shiftAc };
  }

  function armorNotesOf({ armorItem, armorInfo, shieldOn, inMedium, mediumRule, scores, loadMode, raceParts, split, knowsArmor }) {
    // Armor rules from the SRD table: Strength requirement (speed -10 ft), Stealth disadvantage,
    // and what happens without proficiency. Shown as notes on the Combat card.
    const armorNotes = [];
    let armorSpeed = 0;
    if (armorInfo && armorInfo.str && scores.str < armorInfo.str && loadMode === 'variant') {
      armorNotes.push(`${armorItem.name} needs Strength ${armorInfo.str}, but the encumbrance rule replaces that (your carried weight sets your speed).`);
    } else if (armorInfo && armorInfo.str && scores.str < armorInfo.str) {
      if (raceParts.some((p) => p.heavyArmorNoSlow)) armorNotes.push(`${armorItem.name} needs Strength ${armorInfo.str}, but heavy armor doesn’t slow you (${split.race}).`);
      else { armorSpeed = -10; armorNotes.push(`${armorItem.name} needs Strength ${armorInfo.str}: speed −10 feet (included).`); }
    }
    const noStealthPenalty = inMedium && armorInfo.stealth && mediumRule.stealth;
    const stealthDisadvantage = armorInfo && armorInfo.stealth && !noStealthPenalty ? armorItem.name : '';
    if (stealthDisadvantage) armorNotes.push(`${armorItem.name}: disadvantage on Stealth checks.`);
    if (noStealthPenalty) armorNotes.push(`${armorItem.name}: no disadvantage on Stealth checks (${mediumRule.stealth}).`);
    const lacks = [];
    if (armorInfo && !knowsArmor(armorInfo.cat)) lacks.push(`${armorInfo.cat} armor`);
    if (shieldOn && !knowsArmor('shield')) lacks.push('shields');
    if (lacks.length) armorNotes.push(`Not proficient with ${lacks.join(' or ')}: disadvantage on ability checks, saving throws and attack rolls that use Strength or Dexterity, and you can’t cast spells.`);
    return { armorNotes, armorSpeed, stealthDisadvantage, lacks };
  }

  Object.assign(WASD.rulesParts, { armorClassOf, armorNotesOf });
})(window.WASD);
