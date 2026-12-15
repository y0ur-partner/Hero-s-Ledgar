/*
 * spellcasting.js: part of the sheet (js/core/rules.js): spell slots, the spells and their numbers, and what each casting
 * class can choose. null for a character without spells.
 *   spellcastingOf({ raw, classes, casters, maxSpellOf, choices, raceParts, raceDef, raceSub, raceAbility, split, main, multi,
 *     mods, pb, b, sources, usedMap })
 *   casters: the classes that cast at their level; maxSpellOf(c): the highest spell level one can cast; choices: what
 *   resolveChoices gave (spells, landSpells, marks, agonizing); sources: what changes d20 rolls now; usedMap: raw.combat.resourcesUsed.
 */
(function (WASD) {
  'use strict';

  const { abilityName, uniq, spellData, rollEffects } = WASD.rulesParts;

  // Spellcasting. Slot totals, cantrips known, spells known and the prepared count come from the
  // class tables (js/data/classes.js); the saved character only keeps which slots are used and
  // which spells it has. Paladins and Rangers start casting at 2nd level. With several classes the
  // slots are shared (js/data/multiclass.js), but each spell belongs to one class and uses its ability.
  function spellcastingOf({ raw, classes, casters, maxSpellOf, choices, raceParts, raceDef, raceSub, raceAbility, split, main, multi,
    mods, pb, b, sources, usedMap }) {
    let spellcasting = null;
    const spellSlug = WASD.slug;
    /**
     * Spells with a limited number of casts: Mystic Arcanum and some invocations (once per long rest),
     * Signature Spells (once per short or long rest without a slot). The use is counted with the other
     * resources (combat.resourcesUsed), so rests bring it back and the Combat card lists it.
     */
    const limitOf = (x) => {
      if (!x.arcanum && !x.once && !x.signature && !x.innate) return null;
      if (x.charges || (x.innate && x.atWill)) return null; // a feat's spell that spends a counter, or costs nothing
      const id = `spell-${spellSlug(x.name)}`;
      return { id, used: (usedMap[id] || 0) > 0, recharge: x.signature ? 'short' : 'long' };
    };
    // Racial cantrips (Tiefling: Thaumaturgy) are always known, even for classes that don't cast.
    const raceCantrips = uniq(raceParts.flatMap((p) => p.cantrips || []));
    const savedCasting = !!raw.spellcasting && !raw.spellcasting.granted; // granted: only the concentration of a feat's spell
    if (savedCasting || casters.length || raceCantrips.length || choices.spells.length) {
      const sc = raw.spellcasting || {};
      const ability = casters.length ? casters[0].casting.ability : (sc.ability || raceAbility || 'cha');
      /** The save DC and attack bonus that go with a spellcasting ability. */
      const numbers = (key) => ({ abilityKey: key, saveDC: 8 + pb + mods[key] + b('spellDC'), attackBonus: pb + mods[key] + b('spellAttack') });

      // Slots. key: how the app finds a slot again, its level or 'pact' for a multiclass Warlock's pact slots.
      const saved = (n) => (sc.slots || []).find((x) => x.level === n) || {};
      const flexible = classes.some((c) => c.cd && c.cd.flexibleCasting);
      // Flexible Casting (Sorcerer): slots made from sorcery points, up to 5th level, gone after a long rest.
      const extraAt = (n) => (flexible && n <= 5 ? Math.max(0, Math.min(9, Math.floor(Number(saved(n).extra) || 0))) : 0);
      let slots;
      if (casters.length) {
        const table = WASD.slotsFor(classes);
        const shared = table.pact && !multi ? [table.pact] : table.slots;
        slots = (flexible ? [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => shared.find((t) => t.level === n) || { level: n, total: 0 }) : shared)
          .map((t) => ({ key: t.level, level: t.level, total: t.total + extraAt(t.level), extra: extraAt(t.level), pact: !!t.pact }))
          .filter((t) => t.total > 0)
          .map((t) => ({ ...t, used: Math.min(t.total, saved(t.level).used || 0) }));
        if (table.pact && multi) slots.push({ key: 'pact', level: table.pact.level, total: table.pact.total, extra: 0, pact: true, used: Math.max(0, Math.min(table.pact.total, Number((sc.pact || {}).used) || 0)) });
      } else {
        slots = (sc.slots || []).map((s) => ({ ...s, key: s.level }));
      }

      // The character's spells with their SRD details. The same spell can be there twice, once per class.
      const classOfSpell = (x) => (x.cls && classes.some((c) => c.name === x.cls) ? x.cls : main.name);
      const castingOf = (name) => { const c = classes.find((k) => k.name === name); return (c && c.casting) || null; };
      const within = (list, name, cls) => list.some((x) => x.name === name && x.cls === cls);
      // Subclass spells that are always prepared (Life Domain, Oath of Devotion, Circle of the Land)
      // are added and don't count against the limits. Only for a class that casts (a pack class may not).
      const always = [];
      const addAlways = (name, cls) => { if (!within(always, name, cls)) always.push({ name, cls }); };
      classes.filter((c) => c.casting).forEach((c) => {
        const table = (c.sub && c.sub.alwaysPrepared) || {};
        Object.keys(table).filter((l) => c.level >= Number(l)).forEach((l) => table[l].forEach((n) => addAlways(n, c.name)));
      });
      choices.landSpells.forEach((n) => addAlways(n, 'Druid'));
      const racial = raceCantrips.filter((n) => !always.some((x) => x.name === n));
      // Spells from choices (bonus cantrips, Magical Secrets, invocations, Pact of the Chain). cls '' = from the race.
      const granted = choices.spells.filter((g, k, all) => !within(always, g.name, g.cls) && !racial.includes(g.name) && all.findIndex((x) => x.name === g.name && x.cls === g.cls) === k);
      // A leveled spell from a feat stays apart from the class's own copy: that one uses slots.
      const own = (sc.spells || []).map((x) => ({ ...x, cls: classOfSpell(x) }))
        .filter((x) => !within(always, x.name, x.cls) && !racial.includes(x.name) && !within(granted, x.name, x.cls) && !within(granted.filter((g) => !g.innate), x.name, ''));
      const spells = own.map((x) => {
        const d = spellData(x.name);
        const lvl = d ? d.level : (x.level || 0);
        // Old Wizard saves have no "prepared" marks: treat every spell as prepared.
        const marked = !!(castingOf(x.cls) || {}).spellbook && own.some((y) => y.cls === x.cls && 'prepared' in y);
        return { name: x.name, level: lvl, prepared: lvl === 0 || !marked || !!x.prepared, always: false, data: d, cls: x.cls };
      }).concat(always.map((x) => { const d = spellData(x.name); return { name: x.name, level: d ? d.level : 1, prepared: true, always: true, data: d, cls: x.cls }; }))
        .concat(racial.map((n) => ({ name: n, level: 0, prepared: true, always: true, source: (raceSub && (raceSub.cantrips || []).includes(n) ? raceSub.spellSource : raceDef.spellSource) || split.race, data: spellData(n), cls: '', uses: raceAbility })))
        .concat(granted.map((g) => {
          const d = spellData(g.name);
          return { name: g.name, level: d ? d.level : 0, prepared: true, always: true, source: g.source, atWill: !!g.atWill, once: !!g.once, ritual: !!g.ritual, counted: !!g.counted, arcanum: !!g.arcanum, innate: !!g.innate, withSlots: !!g.withSlots, ...(g.charges ? { charges: g.charges } : {}), data: d, cls: g.cls, uses: g.ability };
        }))
        // Spell Mastery and Signature Spells mark spells already in the spellbook.
        .map((x) => {
          const m = (choices.marks || {})[x.name];
          if (!m || m.cls !== x.cls) return x;
          return m.mark === 'signature' ? { ...x, prepared: true, signature: true, source: m.source } : { ...x, mastery: true, source: m.source };
        })
        // Each spell has the numbers of its class's ability, or its race's (a High Elf's cantrip uses Intelligence).
        .map(({ uses, ...x }) => ({
          ...x,
          key: x.innate ? `${spellSlug(x.name)}-feat` : multi && x.cls ? `${spellSlug(x.name)}-${spellSlug(x.cls)}` : spellSlug(x.name),
          ...numbers(uses || (castingOf(x.cls) || {}).ability || ability),
          limit: limitOf(x),
        }))
        .sort((x, y) => x.level - y.level || x.name.localeCompare(y.name));

      /** How many spells are chosen, from a list. */
      const counts = (list) => ({
        cantripsChosen: list.filter((x) => !x.always && x.level === 0).length,
        // Magical Secrets spells count as bard spells known (Additional Magical Secrets don't).
        spellsChosen: list.filter((x) => (!x.always || x.counted) && x.level > 0).length,
        countedGranted: list.filter((x) => x.counted && x.level > 0).length,
        // Signature Spells (Wizard 20) are always prepared and don't count.
        preparedCount: list.filter((x) => !x.always && !x.signature && x.level > 0 && x.prepared).length,
      });
      /** What one class can cast, worked out as if it were the only class. */
      const castingIn = (c) => {
        const t = c.casting;
        const i = Math.min(c.level, WASD.CLASS_MAX_LEVEL || 20) - 1;
        return {
          ability: abilityName(t.ability),
          ...numbers(t.ability),
          ...counts(spells.filter((x) => x.cls === c.name)),
          maxSpellLevel: maxSpellOf(c),
          type: t.type,                              // 'full' | 'half' | 'pact', and for content packs 'halfUp' | 'third'
          kind: t.spellbook ? 'spellbook' : t.known ? 'known' : 'prepared', // how it gets spells (js/play/spell-picker.js)
          cantripsKnown: t.cantrips ? t.cantrips[i] : null,
          spellsKnown: t.known ? t.known[i] : null,  // Bard, Ranger, Sorcerer, Warlock
          preparedMax: t.prepared                    // Cleric, Druid, Paladin, Wizard
            ? Math.max(1, mods[t.ability] + (t.prepared === 'halfLevel' ? Math.floor(c.level / 2) : c.level)) : null,
          spellbook: !!t.spellbook,
          ritual: !!t.ritual,                        // a pack class that casts its ritual spells as rituals
          // The classes whose spells it chooses from; a pack subclass can add whole lists (a Sorcerer that can choose Cleric spells).
          lists: [...new Set([c.name, ...(t.lists || []), ...((c.sub && c.sub.spellLists) || [])])],
          extraSpells: [...((c.sub && c.sub.spellList) || []), ...c.opts.flatMap((o) => o.spellList || []), ...(t.spells || [])], // more spells on its list (subclass, optional feature, pack class)
        };
      };
      spellcasting = {
        classCasts: casters.length > 0 || savedCasting, // false: only racial or feat spells (a Tiefling Fighter), so there is nothing to choose
        // The first casting class's numbers: the only one's, for most characters.
        ...(casters.length ? castingIn(casters[0]) : {
          ability: abilityName(ability), ...numbers(ability), ...counts(spells),
          maxSpellLevel: slots.reduce((m, x) => (x.total > 0 ? Math.max(m, x.level) : m), 0),
          type: null, cantripsKnown: null, spellsKnown: null, preparedMax: null, spellbook: false,
        }),
        classes: casters.map((c) => ({ name: c.name, level: c.level, ...castingIn(c) })), // one entry per casting class
        attackEffects: rollEffects(sources, 'attack', ability),
        slots,
        spells,
        // Agonizing Blast: + Charisma modifier to each eldritch blast beam's damage.
        spellBonus: choices.agonizing ? { 'Eldritch Blast': { bonus: mods.cha, from: 'Agonizing Blast' } } : {},
        concentrating: sc.concentrating || null,  // name of the spell being concentrated on
      };
    }
    return spellcasting;
  }

  Object.assign(WASD.rulesParts, { spellcastingOf });
})(window.WASD);
