/*
 * choices.js: part of the sheet (js/core/rules.js): what the player picked (worked out by resolveChoices in js/data/choices.js) and
 * what the background, race, classes and feats give without a pick: skills, languages, tools, spells and fighting styles.
 *   choicesOf({ raw, classes, main, level, raceParts, raceDef, raceSub, split, fromRace, featDefs, featOnce, profsOf, weaponProfs, savesBefore })
 *     -> { casters, maxSpellOf, bgDef, fixedLanguages, fixedTools, givenSkills, fsSlots, fsChosen, hasStyle, raceAbility, choices }
 *   It adds the weapons picked for a feat to weaponProfs. casters: the classes that cast at their level; fsChosen: the fighting styles.
 */
(function (WASD) {
  'use strict';

  const { uniq, spellData } = WASD.rulesParts;

  /**
   * The same skill or tool from two sources: the player chooses another of the same kind (SRD 5.1, Backgrounds). Looks at
   * what the race, the starting class and the background give without a pick. -> { counts, defs } for resolveChoices.
   * A background skill that is only in the saved skills (a race's pick, or a background set later) may already have been
   * replaced by hand, so that one is offered but can be left open (skippable). Saved expertise doesn't count: New
   * character saves a background's skill that way.
   */
  function overlapsOf({ raw, first, raceDef, raceSub, raceName, fromRace, profsOf, bgDef }) {
    const bgName = `your ${raw.identity.background} background`;
    const raceSkills = Object.keys({ ...((raceDef && raceDef.skills) || {}), ...((raceSub && raceSub.skills) || {}) });
    const bgSkills = (bgDef && bgDef.skills) || [];
    const both = bgSkills.filter((n) => raceSkills.includes(n));
    const saved = raw.proficiencies.skills || {};
    const maybe = bgSkills.filter((n) => !both.includes(n) && saved[n] === 'proficient');
    const toolsBy = [[raceName, fromRace('tools')], [first ? first.name : '', first ? profsOf(first, 'tools') : []], [bgName, (bgDef && bgDef.tools) || []]];
    const tools = uniq(toolsBy.flatMap(([, list]) => list)).map((n) => ({ n, from: toolsBy.filter(([, list]) => list.includes(n)).map(([who]) => who) })).filter((x) => x.from.length > 1);
    const toolCount = tools.reduce((t, x) => t + x.from.length - 1, 0);
    const say = (from, names) => `${WASD.words.cap(WASD.listNames(from))} ${from.length > 2 ? 'all' : 'both'} give ${WASD.listNames(names)}`;
    const skillCount = both.length + maybe.length;
    const skillText = [
      both.length ? `${say([raceName, bgName], both)}, so you choose ${both.length > 1 ? 'other skills' : 'another skill'} instead.` : '',
      maybe.length ? `You already had ${WASD.listNames(maybe)} when ${bgName} gave ${maybe.length > 1 ? 'them' : 'it'}, so you can choose ${maybe.length > 1 ? 'other skills' : 'another skill'}. Leave this open if you already have.` : '',
    ].filter(Boolean).join(' ');
    return {
      counts: { replaceTools: toolCount, replaceSkills: skillCount },
      defs: {
        replaceTools: { name: toolCount > 1 ? 'Replacement tools' : 'Replacement tool', summary: tools.length ? `${tools.map((x) => say(x.from, [x.n])).join('. ')}, so you choose ${toolCount > 1 ? 'other tools' : 'another tool'} instead.` : '' },
        replaceSkills: { name: skillCount > 1 ? 'Replacement skills' : 'Replacement skill', summary: skillText, skippable: maybe.length },
      },
    };
  }

  function choicesOf({ raw, classes, main, level, raceParts, raceDef, raceSub, split, fromRace, featDefs, featOnce, profsOf, weaponProfs, savesBefore }) {
    // Class, subclass and race choices (js/data/choices.js): Expertise, Lore skills, invocations,
    // Pact Boon, Metamagic, favored enemy and terrain, land, bonus cantrips, Magical Secrets...
    const casters = classes.filter((c) => c.casting && c.level >= c.casting.from);
    /** The highest spell level a class gives on its own table: what it can learn, whatever the shared slots are. */
    const maxSpellOf = (c) => (casters.includes(c) ? WASD.slotsAt(c.casting, c.level).reduce((m, t) => (t.total > 0 ? Math.max(m, t.level) : m), 0) : 0);
    // Background (the SRD has one, Acolyte): skills, a feature and language choices. Any other
    // background is free text and adds nothing by itself.
    const bgDef = WASD.backgroundData ? WASD.backgroundData(raw.identity.background) : null;
    const given = [...(bgDef ? [bgDef] : []), ...featDefs]; // both can give skills, languages and tools
    // Languages and tools that need no choice: race, subrace, class, background.
    // (Druidic and Thieves' Cant are class features, so a class taken later gives them too.)
    // A pack subclass can give skills, tools and languages too (a class taken later gets them all: they aren't the class's own).
    const fromSub = (key) => classes.flatMap((c) => (c.sub && Array.isArray(c.sub[key]) ? c.sub[key] : []));
    const fixedLanguages = uniq([...fromRace('languages'), ...classes.flatMap((c) => (c.cd && c.cd.languages) || []), ...fromSub('languages'), ...given.flatMap((d) => d.languages || [])]);
    const fixedTools = uniq([...fromRace('tools'), ...classes.flatMap((c) => profsOf(c, 'tools')), ...fromSub('tools'), ...given.flatMap((d) => d.tools || [])]);
    // Spells from feats: the ability they use, and whether a spell slot can cast them too.
    const featCaster = featDefs.find((d) => d.spellAbility) || {};
    const givenSkills = [...given.flatMap((d) => d.skills || []), ...fromSub('skills')];
    // Fighting Style (Fighter 1, Paladin 2, Ranger 2; Champion 10 gets a second). Only names the
    // class can choose count, so a hand-edited file can't add anything else.
    // Each class has its own picks, but no style counts twice.
    const fsChosen = [];
    const fsSlots = classes.flatMap((c) => {
      const def = c.cd && c.cd.fightingStyle;
      if (!def || c.level < def.from) return [];
      const saved = raw.choices || {};
      const allowed = 1 + (c.sub && c.sub.extraFightingStyle && c.level >= c.sub.extraFightingStyle ? 1 : 0);
      const mine = [];
      ((c.first ? saved.fightingStyles : (saved.fightingStylesOf || {})[c.name]) || []).forEach((n) => {
        if (mine.length < allowed && def.options.includes(n) && !fsChosen.includes(n)) { mine.push(n); fsChosen.push(n); }
      });
      return Array.from({ length: allowed }, (_, index) => ({ cls: c.name, first: c.first, index, options: def.options, chosen: mine[index] || '' }));
    });
    // Racial spells use the race's ability (High Elf: Intelligence; a pack race says which).
    // A pack race's ability can be the player's choice (raceAbility-<race key> in the choices; the first until then).
    const abilityOfPart = (p, key) => (Array.isArray(p.spellAbility) ? ([].concat((raw.choices || {})[`raceAbility-${key}`] || []).find((k) => p.spellAbility.includes(k)) || p.spellAbility[0]) : p.spellAbility);
    const raceAbility = (raceSub && raceSub.spellAbility && abilityOfPart(raceSub, `${WASD.slug(split.race)}-${WASD.slug(raceSub.name)}`)) || (raceDef && raceDef.spellAbility && abilityOfPart(raceDef, WASD.slug(split.race))) || '';
    const cantripClass = (raceSub && raceSub.cantripClass) || (raceDef && raceDef.cantripClass) || '';
    // Cantrips a pack race or subrace lets you pick: from one class's list, or any.
    const cantripsFrom = raceSub && (raceSub.pick || {}).cantrips ? split.subrace : split.race;
    const groupDefs = { raceCantrips: { className: cantripClass, anyClass: !cantripClass, ability: raceAbility, source: cantripsFrom, name: `Cantrips (${cantripsFrom})` } };
    const overlaps = overlapsOf({ raw, first: classes.find((c) => c.first), raceDef, raceSub, raceName: split.subrace || split.race, fromRace, profsOf, bgDef });
    Object.assign(groupDefs, overlaps.defs);
    const choices = WASD.resolveChoices
      ? WASD.resolveChoices(raw, { level, classes, raceDef, raceSub, given, givenSkills, featCaster, maxSpellOf, languages: fixedLanguages, tools: fixedTools, weaponProfs: main.cd ? weaponProfs : null, groupDefs, replace: overlaps.counts, fightingStyles: fsChosen.slice(),
        styleOwners: fsSlots.filter((x) => x.chosen).map((x) => ({ name: x.chosen, owner: classes.find((c) => c.name === x.cls) })), savesBefore })
      : { groups: [], skills: {}, spells: [], marks: {}, languages: [], tools: [], weapons: [], agonizing: false, landSpells: [], resources: [] };
    // Weapons picked for a feat (ids) count like the others, from here on (attacks: js/core/rules/attacks.js).
    (choices.weapons || []).forEach((id) => { if (!weaponProfs.includes(id)) weaponProfs.push(id); });
    // Spells a feat always gives: cantrips at will, others once per long rest without a slot. A spell with a cost
    // (spellCosts) spends the feat's counter instead, as often as it lasts; cost 0 is at will.
    featOnce.forEach((d) => (d.spells || []).forEach((name) => {
      const leveled = (spellData(name) || { level: 1 }).level > 0;
      const costs = (d.spellCosts || []).find((x) => x.spell === name);
      const counter = costs && costs.cost ? (d.resources || []).find((r) => r.name === costs.counter) : null;
      choices.spells.push({ name, source: d.name, cls: '', ability: d.spellAbility, innate: leveled, withSlots: !!d.spellSlots, atWill: !!costs && !costs.cost && leveled,
        charges: counter ? { id: counter.id, joins: counter.addsTo || '', name: counter.name, cost: costs.cost, perLevel: costs.perLevel || 0, to: costs.to || 0 } : null });
    }));
    // Spells a pack race gives at a character level: once per long rest without a slot (cantrips at will).
    raceParts.forEach((p) => Object.keys(p.spellsAt || {}).filter((l) => level >= Number(l)).forEach((l) => p.spellsAt[l].forEach((name) => {
      choices.spells.push({ name, source: p.spellSource || split.race, cls: '', ability: raceAbility, innate: (spellData(name) || { level: 1 }).level > 0, withSlots: false });
    })));
    // Spells an optional class feature gives at a class level: known, once per long rest without a slot, and with the class's slots.
    classes.forEach((c) => c.opts.forEach((o) => Object.keys(o.spellsAt || {}).filter((l) => c.level >= Number(l)).forEach((l) => o.spellsAt[l].forEach((name) => {
      choices.spells.push({ name, source: o.name, cls: c.name, innate: (spellData(name) || { level: 1 }).level > 0, withSlots: !!c.casting });
    }))));
    // A fighting style chosen from the Fighting Style list (a feat, race or pack subclass) works like a class's.
    ((choices.picked || {}).extraFightingStyle || []).forEach((id) => {
      const n = Object.keys(WASD.FIGHTING_STYLES).find((k) => WASD.slug(k) === id);
      if (n && !fsChosen.includes(n)) fsChosen.push(n);
    });
    const hasStyle = (n) => fsChosen.includes(n);
    return { casters, maxSpellOf, bgDef, fixedLanguages, fixedTools, givenSkills, fsSlots, fsChosen, hasStyle, raceAbility, choices };
  }

  Object.assign(WASD.rulesParts, { choicesOf });
})(window.WASD);
