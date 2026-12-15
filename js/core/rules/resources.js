/*
 * resources.js: part of the sheet (js/core/rules.js): limited-use features (Rage, Ki points, an item's charges...).
 *   resourcesOf({ classes, raceParts, featOnce, choices, items, level, mods, pb, usedMap, spellcasting })
 *     -> [{ id, name, max, used, left, pool, unit, recharge, note, ... }]
 *   usedMap: raw.combat.resourcesUsed. It also tells each spell that spends a feat's counter (spellcasting.spells[].charges)
 *   which counter that is now and what is left in it.
 */
(function (WASD) {
  'use strict';

  const { isAttuned, isActive, num, isReplaced } = WASD.rulesParts;

  // Limited-use features (Rage, Ki points, Second Wind, Breath Weapon...): from the class,
  // subclass and race data, with the maximum at this level and the uses left.
  // A class's features count its own level; racial ones the character level.
  function resourcesOf({ classes, raceParts, featOnce, choices, items, level, mods, pb, usedMap, spellcasting }) {
    const resDefs = [
      ...classes.flatMap((c) => [...((c.cd && c.cd.resources) || []), ...((c.sub && c.sub.resources) || [])].filter((d) => !isReplaced(d.name, c.replaced)).map((d) => ({ d, lv: c.level, cd: c.cd }))),
      ...classes.flatMap((c) => c.opts.flatMap((o) => o.resources || []).map((d) => ({ d, lv: c.level, cd: c.cd }))),
      ...raceParts.flatMap((p) => p.resources || []).map((d) => ({ d, lv: level, cd: null })),
      ...featOnce.flatMap((x) => x.resources || []).map((d) => ({ d, lv: level, cd: null })),
      // A pack option you chose (an invocation that works once per rest).
      ...(choices.resources || []).map((d) => ({ d, lv: level, cd: null })),
      // An item's charges, while you can use it.
      ...items.filter((i) => i.charges && (i.kind === 'gear' ? !i.attunement || isAttuned(i) : isActive(i)))
        .map((i) => ({ d: { id: `item-${i.id}`, name: i.name, uses: num(i.charges.max), pool: i.charges.max > 1, unit: i.charges.max > 1 ? 'charges' : '', recharge: i.charges.recharge, item: true }, lv: level, cd: null })),
    ];
    // A feat's uses with addsTo join that counter from another source when there is one (a die from a feat joins a
    // subclass's Superiority Dice); otherwise they are a counter of their own.
    const joinCounters = (list) => list.filter((x) => {
      const to = x.addsTo && list.find((y) => y !== x && !y.addsTo && !y.unlimited && y.name.toLowerCase() === x.addsTo.toLowerCase());
      if (!to) return true;
      to.max += x.max;
      to.used = Math.min(to.max, to.savedUsed);
      to.left = to.max - to.used;
      // A die of another size is named (a d6 from a fighting style joining a Battle Master's d8s).
      to.note = `${to.note ? `${to.note} ` : ''}Includes ${x.max} from ${x.name}${x.die && x.die !== to.die ? ` (${x.max === 1 ? `a ${x.die}` : `${x.die}s`})` : ''}.`;
      return false;
    }).map(({ addsTo, savedUsed, die, ...x }) => x);
    const resources = joinCounters(resDefs.filter((x) => x.lv >= (x.d.from || 1)).map(({ d, lv, cd }) => {
      let max;
      // A null in a table means unlimited (Rage at Barbarian 20, Wild Shape at Druid 20).
      if (d.table && d.table[Math.min(lv, d.table.length) - 1] === null) {
        return { id: d.id, name: d.name, max: 0, used: 0, left: 0, unlimited: true, pool: false, unit: '', recharge: 'long', note: d.note || '' };
      }
      if (d.table) max = d.table[Math.min(lv, d.table.length) - 1] || 0;
      else if (d.perLevel) max = d.perLevel * lv;
      else if (d.levelPool) max = lv;
      else if (d.ability) max = (d.times || 1) * Math.max(d.min || 1, mods[d.ability] + (d.plus || 0)); // times: 2 is twice it (at least 2)
      else if (d.prof) max = d.prof === 2 ? pb * 2 : pb;
      else max = d.uses || 1;
      const used = Math.max(0, Math.min(max, usedMap[d.id] || 0));
      // Its die: from a table column (pack), the class table (SRD), or a fixed one (a pack feat's or option's d6).
      const die = d.dieTable ? d.dieTable[lv - 1] || '' : d.dieFrom && cd && cd.track[d.dieFrom] ? cd.track[d.dieFrom][lv - 1] : typeof d.die === 'string' && /^d\d+$/.test(d.die) ? d.die : '';
      // 'none' (some items): it doesn't come back with a rest.
      const recharge = d.recharge === 'none' ? 'none' : d.recharge === 'short' || (d.shortFrom && lv >= d.shortFrom) ? 'short' : 'long';
      return { id: d.id, name: d.name, max, used, left: max - used, pool: !!d.pool, unit: d.unit || '', recharge, item: !!d.item, addsTo: d.addsTo || '', savedUsed: usedMap[d.id] || 0,
        // A short rest gives back this many (a pack's shortRegain is a number, from the counter's own level).
        shortRegain: typeof d.shortRegain === 'number' ? d.shortRegain : d.shortRegain && lv >= d.shortRegain.level ? d.shortRegain.amount : 0,
        ...(d.shortIfEmpty ? { shortIfEmpty: true } : {}), ...(typeof d.longRestTo === 'number' ? { longRestTo: d.longRestTo } : {}),
        // Once spent, used again by spending a spell slot ({ slot: lowest level }) or a use of another counter ({ counter: name }).
        ...(d.again ? { again: d.again } : {}),
        die,
        note: [die ? `Your die: ${die}.` : d.note || '', typeof d.longRestTo === 'number' ? `A long rest sets it to ${d.longRestTo}${d.shortIfEmpty ? `; a short rest with none left gives ${d.shortRegain}` : ''}.` : ''].filter(Boolean).join(' ') };
    }).filter((x) => x.max > 0 || x.unlimited)
      // Channel Divinity from two classes (Cleric and Paladin) is one pool: the uses don't add up, the higher count is yours.
      .filter((x, i, all) => !all.some((y, k) => y.id === x.id && (y.max > x.max || (y.max === x.max && k < i)))))
      .concat(((spellcasting || {}).spells || []).filter((x) => x.limit).map((x) => ({
        id: x.limit.id, name: `${x.name} (${x.source})`, max: 1, used: x.limit.used ? 1 : 0, left: x.limit.used ? 0 : 1,
        pool: false, unit: '', recharge: x.limit.recharge, spell: true,
        note: x.once ? 'Cast it from the Spellcasting card (uses a spell slot).' : 'Cast it from the Spellcasting card (no spell slot).',
      })));
    // Spells that spend a feat's counter: which counter that is now (it can have joined another one) and what is left in it.
    ((spellcasting || {}).spells || []).filter((x) => x.charges).forEach((x) => {
      const { joins, ...c } = x.charges;
      const r = resources.find((y) => y.id === c.id) || resources.find((y) => joins && y.name.toLowerCase() === joins.toLowerCase());
      x.charges = { ...c, ...(r ? { id: r.id, name: r.name, used: r.used, left: r.left } : { used: 0, left: 0 }) };
    });
    return resources;
  }

  Object.assign(WASD.rulesParts, { resourcesOf });
})(window.WASD);
