/*
 * build.js: what the packs that are on change in the app. The free rules' data never changes: the packs' entries are
 * added to copies of it, which replace WASD.classData, WASD.MULTICLASS, WASD.spells, WASD.FEATS, WASD.backgrounds,
 * WASD.raceData, WASD.FIGHTING_STYLES, WASD.CHOICE_GROUPS and WASD.CHOICE_ORDER. Entries from a pack have `pack`, its name.
 *
 * Names: an SRD name always wins, then the first pack in the list that is on. An entry that loses is kept but not used
 * (clashes). So is one whose class, race or list isn't in use (orphans).
 *
 * A pack class without subclasses yet has a stand-in subclass ({ level, title, none: true }), so the code that asks for
 * the subclass level works; WASD.subclassesFor leaves it out. A pack subrace joins its race's `subraces`, an SRD race's
 * too (on a copy).
 * An option list in use is a choice group (WASD.CHOICE_GROUPS and CHOICE_ORDER, id list-<slug of its name>).
 * So is a feat's pick of cantrips or 1st-level spells (ids feat-<slug>-cantrips and feat-<slug>-spells): each feat has
 * its own, with its class list and ability. And a subclass's picks (ids sub-<class>--<subclass>-skills, -languages,
 * -tools, -cantrips, -save, -kind, -companion), placed before Expertise; an optional feature's companion is
 * opt-<class>--<feature>-companion.
 */
(function (WASD) {
  'use strict';

  const { SRD_CLASSES, SRD_MULTICLASS, SRD_SPELLS, SRD_FEATS, SRD_BACKGROUNDS, SRD_RACES, SRD_STYLES, SRD_GROUPS, SRD_ORDER, SRD_LISTS,
    ADDABLE_LISTS, PACTS, ABILITIES, ABILITY_NAMES, FEAT_PICKS, BACKGROUND_PICKS, RACE_PICKS, OPTION_PICKS, HIT_DICE, DEFAULT_ASI, CASTER_TYPES,
    PACT_SHARES, own, slug, same, isObject, tableOf, resourceOf } = WASD.packParts;

  const SRD = 'the free rules (SRD)'; // where a name that loses is already taken (WASD.packs.clashOf)

  // ---------- Names and groups ----------

  /** The damage type of extra damage, chosen once (js/core/rules.js uses it). */
  const typeGroup = (x, from) => ({ name: `${x.name}: damage type (${from})`, type: 'option', options: x.types.map((t) => ({ id: t, name: t[0].toUpperCase() + t.slice(1), summary: '' })),
    summary: `Choose the damage type of ${x.name}.` });
  /** The choice of one companion of several (js/core/rules.js shows the chosen one). */
  const companionGroup = (from, list) => ({ name: `Companion (${from})`, type: 'option', options: list.map((c) => ({ id: slug(c.name), name: c.name, summary: c.kind || '' })),
    summary: `Choose the creature that fights beside you, from ${from}.` });
  /** A choice of companion comes with the first one. */
  const companionLevel = (list, lo) => Math.max(lo || 1, Math.min(...list.map((c) => c.level || lo || 1)));
  /** A Pact Boon an option needs: chain, blade or tome, or the slug of a Pact Boon's name ("Pact of the Chain" is chain). */
  const pactId = (v) => (PACTS.includes(v) ? v : (SRD_GROUPS.pactBoon.options.find((x) => same(x.name, v)) || { id: slug(v) }).id);
  /** The choice group ids of an optional class feature's picks start with this. */
  const optionGroupKey = (className, name) => `opt-${slug(className)}--${slug(name)}`;
  /** The start of a pack subclass's choice group ids. Slugs never have two hyphens in a row, so the class's part can be told apart. */
  const subGroupKey = (className, name) => `sub-${slug(className)}--${slug(name)}`;

  // ---------- Small parts the steps share ----------

  /** The choice grants for an entry's listPicks. A list that isn't in use gives nothing (missingLists). */
  const listChoices = ({ listGroups }, s) => (s.listPicks || []).filter((x) => listGroups[slug(x.list)]).map((x) => ({ group: listGroups[slug(x.list)], level: x.level || 1, count: x.count }));
  /**
   * Spellcasting in the shape of js/data/classes.js (`casting`): the numbers as 20 values, one per class level.
   * null for anything that isn't spellcasting (checked entries always are; this keeps the app working otherwise).
   */
  const castingData = (b, c) => {
    if (!isObject(c) || !CASTER_TYPES.includes(c.type) || !ABILITIES.includes(c.ability)) return null;
    const numbers = (v) => (isObject(v) ? tableOf(v) : Array(20).fill(null));
    return {
      ability: c.ability, type: c.type, from: Number.isInteger(c.from) ? c.from : 1,
      cantrips: isObject(c.cantrips) ? tableOf(c.cantrips) : null,
      ...(c.prepare === 'known' ? { known: numbers(c.known) } : { prepared: c.prepare === 'halfLevel' ? 'halfLevel' : 'level' }),
      ...(c.type === 'pact' ? { pactCount: numbers(c.pactSlots), pactLevel: numbers(c.pactLevel), ...(PACT_SHARES.includes(c.pactShare) ? { pactShare: c.pactShare } : {}) } : {}),
      lists: Array.isArray(c.lists) ? c.lists.slice() : [], spells: b.names(c.spells), ritual: !!c.ritual,
    };
  };
  /** Add the packs' entries of one kind to the SRD's, by name: { name: entry }. */
  const merge = ({ on, clashes }, kind, srd, make) => {
    const out = { ...srd };
    const at = new Map(Object.keys(srd).map((n) => [slug(n), SRD]));
    on.forEach((p) => p[kind].forEach((s) => {
      if (at.has(slug(s.name))) { clashes.set(s, at.get(slug(s.name))); return; }
      at.set(slug(s.name), `the pack ${p.name}`);
      out[s.name] = { ...make(s), pack: p.name };
    }));
    return out;
  };

  // ---------- The steps, in the order build() runs them ----------

  /** Spells: WASD.spells, and names(list): the real names of the spells in a list, without those not in use. */
  function useSpells(b) {
    const { on, clashes } = b;
    const spellAt = new Map(SRD_SPELLS.map((s) => [slug(s.name), { name: s.name, from: SRD }]));
    const extra = [];
    on.forEach((p) => p.spells.forEach((s) => {
      const taken = spellAt.get(slug(s.name));
      if (taken) { clashes.set(s, taken.from); return; }
      spellAt.set(slug(s.name), { name: s.name, from: `the pack ${p.name}` });
      extra.push({ ...s, pack: p.name });
    }));
    WASD.spells = extra.length ? SRD_SPELLS.concat(extra).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name)) : SRD_SPELLS;
    WASD.rules.resetSpells();
    b.names = (list) => (list || []).map((n) => (spellAt.get(slug(n)) || {}).name).filter(Boolean);
  }

  /** Option lists: choice groups, and options added to the free rules' picks or to another list. */
  function useLists(b) {
    const { on, names, clashes, orphans, groups, styles } = b;
    // Option lists become choice groups. A subclass, feat or race that names a list gets choices in its group.
    const listGroups = b.listGroups = Object.fromEntries(Object.keys(SRD_LISTS).map((n) => [slug(n), SRD_LISTS[n]]));
    const optionOf = (o) => ({
      id: slug(o.name), name: o.name, summary: o.summary || '', ...(o.level > 1 ? { level: o.level } : {}),
      ...(o.pact ? { pact: pactId(o.pact) } : {}), ...(o.needsSpell ? { needsSpell: names([o.needsSpell])[0] || o.needsSpell } : {}),
      ...(o.needsAny ? { needsAny: o.needsAny.slice() } : {}),
      // A spell that isn't in use gives nothing. 'free': once per long rest without a slot (like a feat's spells).
      ...(o.spell && names([o.spell]).length ? { spell: names([o.spell])[0], atWill: o.cast === 'atWill', once: o.cast === 'once', innate: o.cast === 'free' } : {}),
      ...(o.uses || o.prof ? { ...(o.uses ? { uses: o.uses } : { prof: o.prof }), recharge: o.recharge, ...(o.joins ? { joins: o.joins } : {}), ...(o.die ? { die: o.die } : {}) } : {}),
    });
    const listFrom = new Map(); // list slug -> where its name is taken
    const adding = []; // lists that add to another: after every list of its own is in
    on.forEach((p) => p.lists.forEach((s) => {
      const taken = listGroups[slug(s.name)] ? (Object.keys(SRD_LISTS).some((n) => same(n, s.name)) ? SRD : groups[listGroups[slug(s.name)]].from) : listFrom.get(slug(s.name));
      if (taken) { clashes.set(s, taken); return; }
      listFrom.set(slug(s.name), `the pack ${p.name}`);
      if (s.addsTo) { adding.push([p, s]); return; }
      const id = `list-${slug(s.name)}`;
      listGroups[slug(s.name)] = id;
      groups[id] = { name: s.name, type: 'option', summary: s.blurb || '', pack: p.name, from: `the pack ${p.name}`, options: s.options.map(optionOf) };
    }));
    // Its options join the class's own picks (a copy: the SRD data never changes), or another pack's list. A name already there is skipped.
    // Fighting styles also join the styles of the classes they name (once the classes are in: below).
    adding.forEach(([p, s]) => {
      const id = ADDABLE_LISTS[s.addsTo] || (listGroups[slug(s.addsTo)] && listGroups[slug(s.addsTo)].startsWith('list-') ? listGroups[slug(s.addsTo)] : '');
      if (!id) { orphans.set(s, s.addsTo); return; }
      const g = groups[id] || { ...SRD_GROUPS[id], options: SRD_GROUPS[id].options.slice() };
      s.options.forEach((o) => {
        if (g.options.some((x) => x.id === slug(o.name))) return;
        // What choosing it lets you pick (js/data/choices.js grants these to the class that chose it). Its cantrips are a
        // group of its own; these groups come after the free rules' ones in CHOICE_ORDER, so they are granted in time.
        const grants = [];
        if (o.cantrips) {
          const cg = `${id}--${slug(o.name)}-cantrips`;
          groups[cg] = { name: `Cantrips (${o.name})`, type: 'spell', className: o.cantrips.from, maxLevel: 0, source: o.name, pack: p.name,
            summary: `Cantrips of your choice from the ${o.cantrips.from} spell list, from ${o.name}.` };
          grants.push({ group: cg, count: o.cantrips.count });
        }
        (o.listPicks || []).filter((x) => listGroups[slug(x.list)]).forEach((x) => grants.push({ group: listGroups[slug(x.list)], count: x.count }));
        g.options.push({ ...optionOf(o), pack: p.name, ...(grants.length ? { grants } : {}) });
        if (id === 'extraFightingStyle') styles.push({ ...o, pack: p.name });
      });
      groups[id] = g;
    });
  }

  /** Classes, their multiclassing rules, and the fighting styles from lists. The choice groups so far go in. */
  function useClasses(b) {
    const { on, clashes, groups, styles } = b;
    // Classes, in the shape of js/data/classes.js, and their multiclassing rules (js/data/multiclass.js).
    const classes = b.classes = { ...SRD_CLASSES };
    const multiclass = { ...SRD_MULTICLASS };
    const classAt = new Map(Object.keys(SRD_CLASSES).map((n) => [slug(n), SRD]));
    on.forEach((p) => p.classes.forEach((s) => {
      if (classAt.has(slug(s.name))) { clashes.set(s, classAt.get(slug(s.name))); return; }
      classAt.set(slug(s.name), `the pack ${p.name}`);
      const key = slug(s.name);
      const track = Object.fromEntries((s.columns || []).map((c) => [c.label, tableOf(c.values)]));
      // Checked entries always have these; the defaults only keep the app working for data written some other way.
      const start = s.start || {};
      const w = WASD.WEAPONS.find((x) => x.id === start.weapon) || WASD.WEAPONS[0];
      const a = WASD.ARMOR.find((x) => x.id === start.armor && x.cat !== 'shield');
      const primary = [...(s.primary || []), ...['con', 'dex', 'str', 'wis', 'int', 'cha'].filter((k) => !(s.primary || []).includes(k))];
      const sk = s.skills || { count: 2 };
      classes[s.name] = {
        pack: p.name, blurb: s.blurb || '', hitDie: HIT_DICE.includes(s.hitDie) ? s.hitDie : 8, saves: (s.saves || []).slice(),
        skillChoice: { count: sk.count, from: sk.from || null },
        weaponProf: s.weaponProf || [], armorProf: s.armorProf || [], tools: s.tools || [],
        suggested: Object.fromEntries(primary.map((k, i) => [k, WASD.STANDARD_ARRAY[i]])),
        start: {
          armor: a ? { id: a.id, name: a.name, armor: a.cat === 'heavy' ? { base: a.base, addDex: false } : { base: a.base, maxDex: a.maxDex } } : null,
          weapon: { id: w.id, name: w.name, ability: w.kind === 'ranged' ? 'dex' : w.props.includes('finesse') ? 'finesse' : 'str', dice: w.dice, type: w.type, ...(w.kind === 'ranged' ? { range: `${w.range} ft` } : {}) },
          skills: {},
          ...(s.unarmored ? { unarmored: { base: s.unarmored.base, add: (s.unarmored.add || []).slice() } } : {}),
        },
        asi: (s.asi || DEFAULT_ASI).slice(), features: s.features || {}, track,
        ...(s.fightingStyle ? { fightingStyle: { from: s.fightingStyle.from, options: s.fightingStyle.options.slice() } } : {}),
        resources: (s.resources || []).map((r) => resourceOf(r, track, `class-${key}-${slug(r.name)}`)),
        choices: listChoices(b, s),
        ...(castingData(b, s.casting) ? { casting: castingData(b, s.casting) } : {}),
        ...(s.attunement ? { attunement: { ...s.attunement } } : {}), ...(s.attunedSaves ? { attunedSaves: s.attunedSaves } : {}),
        ...(s.magicWeapons ? { magicWeapons: { ...s.magicWeapons } } : {}),
        // The free rules' class rules, in their shape (js/core/rules.js applies them like the Monk's and the Paladin's).
        ...(s.unarmored ? { unarmoredDefense: true, ...(s.unarmored.noShield ? { unarmoredNoShield: true } : {}) } : {}),
        ...(s.speedBonus && track[s.speedBonus.column] ? { speedBonus: { values: track[s.speedBonus.column].map((v) => Number(String(v || '0').replace(/[^\d]/g, '')) || 0), needs: s.speedBonus.needs, name: s.speedBonus.name } } : {}),
        ...(s.saveAura ? { saveAura: { ...s.saveAura } } : {}),
        ...(s.attacks ? { attacks: s.attacks.map((a) => ({ ...a })) } : {}),
        // The stand-in until a pack has a subclass for it (WASD.subclassesFor leaves it out).
        ...(s.subclass ? { subclass: { level: s.subclass.level, title: s.subclass.title, name: '', features: {}, none: true } } : {}),
      };
      const mc = s.multiclass || {};
      const skillGroup = `classSkill-${key}`;
      if (mc.skills) groups[skillGroup] = { name: `Skill (${s.name})`, type: 'skill', from: s.name, pack: p.name, summary: `Proficiency in a skill from the ${s.name} list, for taking ${s.name} as another class.` };
      multiclass[s.name] = {
        needs: (mc.needs || []).map((g) => g.slice()), weaponProf: mc.weaponProf || [], armorProf: mc.armorProf || [], tools: mc.tools || [],
        ...(mc.skills ? { choices: [{ group: skillGroup, level: 1, count: mc.skills }] } : {}),
      };
    }));
    // Fighting styles from packs: in the styles table, and among the options of the classes they name (or every class with a Fighting Style).
    WASD.FIGHTING_STYLES = { ...SRD_STYLES };
    styles.forEach((o) => {
      WASD.FIGHTING_STYLES[o.name] = { summary: o.summary || '', pack: o.pack };
      Object.keys(classes).filter((c) => classes[c].fightingStyle && (!o.classes || o.classes.some((n) => same(n, c)))).forEach((c) => {
        classes[c] = { ...classes[c], fightingStyle: { ...classes[c].fightingStyle, options: [...classes[c].fightingStyle.options, o.name] } };
      });
    });
    WASD.classData = classes;
    WASD.MULTICLASS = multiclass;
    WASD.CHOICE_GROUPS = { ...SRD_GROUPS, ...groups };
    WASD.CHOICE_ORDER = [...SRD_ORDER, ...Object.keys(groups).filter((k) => !SRD_ORDER.includes(k))]; // invocations with pack options keep their place
  }

  /** Conditions, feats, backgrounds and items: one entry for each name. */
  function useNamed(b) {
    const { names } = b;
    const choicesOf = (s, groups) => Object.keys(s.pick || {}).map((k) => ({ group: groups[k], level: 1, count: s.pick[k] }));
    // A feat's cantrips and 1st-level spells to pick are a choice group of its own: its class list (or any) and its ability.
    // `legacy`: the shared group they were saved in before (featCantrips, featSpells), read until the player picks again.
    const featGroups = {};
    // Conditions: the free rules' names win, then the first pack that is on (js/core/rules.js reads WASD.packs.conditions()).
    b.conditions = Object.values(merge(b, 'conditions', Object.fromEntries((WASD.rules.CONDITIONS || []).map((c) => [c.name, c])), (s) => s)).filter((c) => c.pack);
    WASD.FEATS = merge(b, 'feats', SRD_FEATS, (s) => {
      const own = { cantrips: `feat-${slug(s.name)}-cantrips`, spells: `feat-${slug(s.name)}-spells`, invocations: `feat-${slug(s.name)}-invocations` };
      const list = s.spellClass ? { className: s.spellClass } : { anyClass: true };
      const common = { type: 'spell', ...list, feat: true, ability: s.spellAbility, source: s.name };
      const pick = s.pick || {};
      if (pick.cantrips) featGroups[own.cantrips] = { ...common, name: `Cantrips (${s.name})`, maxLevel: 0, legacy: 'featCantrips', ...(s.cantripsAttack ? { attackOnly: true } : {}) };
      // Eldritch Invocations from a feat: one with a prerequisite only for a warlock who meets it (js/data/choices.js).
      if (pick.invocations) featGroups[own.invocations] = { name: `Eldritch Invocations (${s.name})`, type: 'option', fromGroup: 'invocations', adept: true, source: s.name,
        summary: `From ${s.name}. One with a prerequisite can be chosen only by a warlock who meets it.` };
      if (pick.spells) featGroups[own.spells] = { ...common, name: `1st-level spells (${s.name})`, exactLevel: 1, innate: true, withSlots: !!s.spellSlots, legacy: 'featSpells' };
      return {
        ...s, spells: names(s.spells),
        spellCosts: (s.spellCosts || []).map((x) => ({ ...x, spell: names([x.spell])[0] })).filter((x) => x.spell),
        choices: [...Object.keys(pick).map((k) => ({ group: own[k] || FEAT_PICKS[k], level: 1, count: pick[k] })), ...listChoices(b, s)],
        prerequisiteText: WASD.featPrerequisiteText(s),
        resources: (s.resources || []).map((r) => ({ ...r, id: `feat-${slug(s.name)}-${slug(r.name)}` })),
      };
    });
    WASD.CHOICE_GROUPS = { ...WASD.CHOICE_GROUPS, ...featGroups };
    WASD.CHOICE_ORDER = [...WASD.CHOICE_ORDER, ...Object.keys(featGroups)];
    // A background's skills to choose are a choice group of its own, before every other skill pick (so Expertise can use them).
    const backgroundGroups = {};
    WASD.backgrounds = merge(b, 'backgrounds', SRD_BACKGROUNDS, (s) => {
      const id = `background-${slug(s.name)}-skills`;
      const fixed = s.skills || [];
      if ((s.pick || {}).skills) backgroundGroups[id] = { name: `Skills (${s.name})`, type: 'skill', ofBackground: true, ...((s.skillsFrom || []).length ? { list: s.skillsFrom.filter((n) => !fixed.includes(n)) } : {}), summary: `Proficiency in skills of your choice, from ${s.name}.` };
      return { ...s, skills: fixed, equipment: s.equipment || [], choices: choicesOf(s, { ...BACKGROUND_PICKS, skills: id }) };
    });
    WASD.CHOICE_GROUPS = { ...WASD.CHOICE_GROUPS, ...backgroundGroups };
    WASD.CHOICE_ORDER = [...Object.keys(backgroundGroups), ...WASD.CHOICE_ORDER];
    b.items = Object.values(merge(b, 'items', {}, (s) => s)).sort((a, b) => a.name.localeCompare(b.name));
  }

  /** Races, and subraces of any race. */
  function useRaces(b) {
    const { on, names, clashes, orphans } = b;
    // Races, in the shape of js/data/classes.js. An SRD subrace's name can't be a race: old saves have "High Elf" as the race.
    const raceAt = new Map(Object.keys(SRD_RACES).flatMap((n) => [[slug(n), SRD], ...SRD_RACES[n].subraces.map((x) => [slug(x.name), SRD])]));
    const races = { ...SRD_RACES };
    // A race whose spellcasting ability the player chooses: a choice group of its own (js/core/rules.js reads it).
    const raceGroups = {};
    const abilityGroup = (s, key) => {
      if (!Array.isArray(s.spellAbility)) return [];
      const id = `raceAbility-${key}`;
      raceGroups[id] = { name: `Spellcasting ability (${s.name})`, type: 'option', summary: `The ability for the spells of ${s.name}.`, options: s.spellAbility.map((k) => ({ id: k, name: ABILITY_NAMES[k], summary: '' })) };
      return [{ group: id, level: 1, count: 1 }];
    };
    /** What a race and a subrace share, as the rules read it. `key`: the name its limited uses are kept under. */
    const partOf = (s, key, pack) => ({
      ...s, pack, bonuses: s.bonuses || {}, languages: s.languages || [], tools: s.tools || [], features: s.features || [],
      skills: Object.fromEntries((s.skills || []).map((n) => [n, 'proficient'])),
      choices: [...Object.keys(s.pick || {}).filter((k) => RACE_PICKS[k]).map((k) => ({ group: RACE_PICKS[k], level: 1, count: s.pick[k] })), ...listChoices(b, s), ...abilityGroup(s, key)],
      cantrips: names(s.cantrips), spellsAt: Object.fromEntries(Object.keys(s.spellsAt || {}).map((l) => [l, names(s.spellsAt[l])])), spellSource: s.name,
      resources: (s.resources || []).map((r) => ({ ...r, id: `race-${key}-${slug(r.name)}` })),
    });
    on.forEach((p) => p.races.forEach((s) => {
      if (raceAt.has(slug(s.name))) { clashes.set(s, raceAt.get(slug(s.name))); return; }
      raceAt.set(slug(s.name), `the pack ${p.name}`);
      races[s.name] = {
        ...partOf(s, slug(s.name), p.name), subraces: [], small: s.size === 'small', skillPicks: (s.pick || {}).skills || 0, ...((s.skillsFrom || []).length ? { skillsFrom: s.skillsFrom.slice() } : {}),
        abilityPicks: s.abilityPicks ? (s.abilityPicks.spread ? { spread: true, count: 3, value: 1, exclude: [] } : { count: s.abilityPicks.count, value: s.abilityPicks.by, exclude: s.abilityPicks.others ? Object.keys(s.bonuses || {}) : [] }) : null,
      };
    }));
    on.forEach((p) => p.subraces.forEach((s) => {
      const key = Object.keys(races).find((k) => same(k, s.race));
      if (!key) { orphans.set(s, s.race); return; }
      const other = races[key].subraces.find((x) => same(x.name, s.name));
      if (other) { clashes.set(s, other.pack ? `the pack ${other.pack}` : SRD); return; }
      if (races[key] === SRD_RACES[key]) races[key] = { ...SRD_RACES[key], subraces: SRD_RACES[key].subraces.slice() };
      races[key].subraces.push({ ...partOf({ ...s, race: key }, `${slug(key)}-${slug(s.name)}`, p.name), skillPicks: (s.pick || {}).skills || 0, ...((s.skillsFrom || []).length ? { skillsFrom: s.skillsFrom.slice() } : {}) });
    }));
    WASD.raceData = races;
    WASD.CHOICE_GROUPS = { ...WASD.CHOICE_GROUPS, ...raceGroups };
    WASD.CHOICE_ORDER = [...WASD.CHOICE_ORDER, ...Object.keys(raceGroups).filter((k) => !WASD.CHOICE_ORDER.includes(k))];
  }

  /** Subclasses, with a choice group for each thing they let the player pick. */
  function useSubclasses(b) {
    const { on, names, clashes, orphans, classes, subGroups } = b;
    // Spell names in a subclass or feat are matched to real spells. One that can't be found is left out (missingSpells).
    const inUse = b.subclasses;
    on.forEach((p) => p.subclasses.forEach((s) => {
      const cd = own(classes, s.class) ? classes[s.class] : null;
      if (!cd || !cd.subclass) { orphans.set(s, s.class); return; } // a pack class that isn't on (or has no subclasses)
      const srd = cd.subclass;
      const list = inUse[s.class] = inUse[s.class] || [];
      const other = list.find((x) => same(x.name, s.name));
      if ((!srd.none && same(srd.name, s.name)) || other) { clashes.set(s, other ? `the pack ${other.pack}` : SRD); return; }
      const always = {};
      Object.keys(s.alwaysPrepared || {}).forEach((l) => { always[l] = names(s.alwaysPrepared[l]); });
      const subTrack = Object.fromEntries((s.columns || []).map((c) => [c.label, tableOf(c.values)]));
      // Its picks of skills, languages, tools and cantrips: a choice group each, granted at the subclass's level.
      const key = subGroupKey(s.class, s.name);
      const pick = s.pick || {};
      const mine = {};
      const TOOL_WORDS = { artisan: 'Artisan’s tools', instruments: 'Musical instruments', gaming: 'Gaming sets', other: 'Tools', vehicles: 'Vehicles' };
      if (pick.skills) {
        mine.skills = {
          name: `Skills (${s.name})`, type: 'skill', ...(s.skillsFrom ? { list: s.skillsFrom.slice() } : {}), ...(s.skillExpertise ? { expertise: true } : {}),
          summary: `${s.skillExpertise ? 'Proficiency and expertise' : 'Proficiency'} in skills of your choice, from ${s.name}.`,
        };
      }
      if (pick.languages) mine.languages = { name: `Languages (${s.name})`, type: 'language', summary: `Languages of your choice, from ${s.name}.` };
      if (pick.skillOrLanguage) {
        mine.skillOrLanguage = { name: `Skill or language (${s.name})`, type: 'skillOrLanguage', ...(s.skillsFrom && !pick.skills ? { list: s.skillsFrom.slice() } : {}),
          summary: `A skill or a language of your choice, from ${s.name}.` };
      }
      if (pick.weapons) {
        mine.weapons = { name: `Weapons (${s.name})`, type: 'weapon', allowKnown: true, ...(s.weaponFilter ? { filter: s.weaponFilter } : {}),
          summary: `Weapons of your choice, from ${s.name}. You become proficient with them.` };
      }
      if (pick.tools) {
        const kind = s.toolKind && WASD.TOOLS[s.toolKind] ? s.toolKind : '';
        mine.tools = { name: `${kind ? TOOL_WORDS[kind] || 'Tools' : 'Tools'} (${s.name})`, type: 'tool', pool: () => (kind ? WASD.TOOLS[kind] : Object.values(WASD.TOOLS).flat()), summary: `Tools of your choice, from ${s.name}.` };
      }
      if (pick.cantrips) mine.cantrips = { name: `Cantrips (${s.name})`, type: 'spell', maxLevel: 0, source: s.name, ...(s.cantripsFrom ? { only: names(s.cantripsFrom) } : { className: s.cantripClass || s.class }), ...(s.cantripAbility ? { ability: s.cantripAbility } : {}) };
      // The saving throw to choose instead, only for a character that already has the subclass's (js/core/rules.js reads it).
      const saveInstead = s.save && (s.save.instead || []).length ? s.save : null;
      if (saveInstead) {
        mine.save = { name: `Saving throw (${s.name})`, type: 'option', whenProficient: saveInstead.ability, options: saveInstead.instead.map((k) => ({ id: k, name: ABILITY_NAMES[k], summary: '' })),
          summary: `You already have ${ABILITY_NAMES[saveInstead.ability]} saving throws, so ${s.name} gives you one of these instead.` };
      }
      // The kind to pick (js/core/rules.js reads it and adds that kind's features and spells).
      if (s.kinds) {
        mine.kind = { name: `${s.kinds.title} (${s.name})`, type: 'option', options: s.kinds.options.map((k) => ({ id: slug(k.name), name: k.name, summary: k.summary || '' })),
          summary: `Choose one. Its features and spells are added to ${s.name}.` };
      }
      // The companion to pick, when it has two or more (js/core/rules.js reads it).
      if ((s.companions || []).length > 1) mine.companion = companionGroup(s.name, s.companions);
      // A damage type to choose for extra damage (js/core/rules.js reads it), at that damage's level.
      const when = {};
      (s.extraDamage || []).filter((x) => x.types).forEach((x) => { mine[`type-${slug(x.name)}`] = typeGroup(x, s.name); when[`type-${slug(x.name)}`] = x.level; });
      Object.keys(mine).forEach((k) => { subGroups[`${key}-${k}`] = { ...mine[k], pack: p.name }; });
      list.push({
        ...s, level: srd.level, title: srd.title, pack: p.name,
        alwaysPrepared: always, spellList: names(s.spellList),
        choices: [...Object.keys(mine).map((k) => ({ group: `${key}-${k}`, level: when[k] ? when[k] : k === 'save' ? s.save.level || srd.level : k === 'kind' ? s.kinds.level || srd.level : k === 'companion' ? companionLevel(s.companions, srd.level) : srd.level, count: when[k] || ['save', 'kind', 'companion'].includes(k) ? 1 : pick[k] })),
          ...Object.keys(s.pickLater || {}).filter((k) => mine[k]).flatMap((k) => Object.keys(s.pickLater[k]).map((l) => ({ group: `${key}-${k}`, level: Number(l), count: s.pickLater[k][l] }))), ...listChoices(b, s)],
        // Its own spellcasting counts only for a class that doesn't cast (WASD.castingOf).
        casting: cd.casting ? null : castingData(b, s.casting),
        track: subTrack,
        resources: (s.resources || []).map((r) => resourceOf(r, subTrack, `pack-${slug(s.class)}-${slug(s.name)}-${slug(r.name)}`)),
      });
    }));
  }

  /** Optional class features. They join the choices of their class, so this comes after everything else. */
  function useClassOptions(b) {
    const { on, names, clashes, orphans, classes, subGroups } = b;
    // Optional class features: each class that has some gets a group to turn them on (optional-<class>), with one
    // more pick for each feature from its level, so Level Up offers a new one. Their picks get groups like a subclass's.
    const optionsInUse = b.classOptions;
    const optGroups = {};
    const optIn = {};
    on.forEach((p) => p.classOptions.forEach((s) => {
      const cd = own(classes, s.class) ? classes[s.class] : null;
      if (!cd) { orphans.set(s, s.class); return; }
      const list = optionsInUse[s.class] = optionsInUse[s.class] || [];
      const other = list.find((x) => same(x.name, s.name));
      if (other) { clashes.set(s, `the pack ${other.pack}`); return; }
      const key = optionGroupKey(s.class, s.name);
      const choices = [];
      Object.keys(s.pick || {}).forEach((k) => {
        const id = `${key}-${k}`;
        const words = { skills: 'Skills', expertise: 'Expertise', languages: 'Languages', tools: 'Tools' }[k];
        optGroups[id] = {
          name: `${words} (${s.name})`, type: OPTION_PICKS[k], pack: p.name,
          ...(k === 'skills' ? (s.classSkills ? { from: s.class } : s.skillsFrom ? { list: s.skillsFrom.slice() } : {}) : {}),
          ...(k === 'tools' ? { pool: () => Object.values(WASD.TOOLS).flat() } : {}),
          summary: `${k === 'expertise' ? 'Expertise in skills you are proficient in' : `${words} of your choice`}, from ${s.name}.`,
        };
        Object.keys(s.pick[k]).forEach((l) => choices.push({ group: id, level: Number(l), count: s.pick[k][l] }));
      });
      (s.extraDamage || []).filter((x) => x.types).forEach((x) => {
        optGroups[`${key}-type-${slug(x.name)}`] = { ...typeGroup(x, s.name), pack: p.name };
        choices.push({ group: `${key}-type-${slug(x.name)}`, level: x.level || s.level, count: 1 });
      });
      if ((s.companions || []).length > 1) {
        optGroups[`${key}-companion`] = { ...companionGroup(s.name, s.companions), pack: p.name };
        choices.push({ group: `${key}-companion`, level: companionLevel(s.companions, s.level), count: 1 });
      }
      const track = Object.fromEntries((s.columns || []).map((c) => [c.label, tableOf(c.values)]));
      list.push({
        ...s, pack: p.name, id: slug(s.name), replaces: s.replaces || [], features: s.features || {}, track,
        spellList: names(s.spellList), spellsAt: Object.fromEntries(Object.keys(s.spellsAt || {}).map((l) => [l, names(s.spellsAt[l])])),
        modifiers: s.modifiers || [], choices,
        resources: (s.resources || []).map((r) => resourceOf(r, track, `opt-${slug(s.class)}-${slug(s.name)}-${slug(r.name)}`)),
      });
      const g = `optional-${slug(s.class)}`;
      optIn[g] = optIn[g] || { name: `Optional class features (${s.class})`, type: 'option', optional: true, cls: s.class, options: [],
        summary: 'From your content packs. Turn on the ones your DM allows; you can turn them off again. One that replaces a feature hides it.' };
      optIn[g].options.push({ id: slug(s.name), name: s.name, summary: s.summary, ...(s.level > 1 ? { level: s.level } : {}), ...(s.subclass ? { subclass: s.subclass } : {}), pack: p.name });
    }));
    // Each class's own grants get one pick per feature, at its level (a copy: the SRD data never changes).
    Object.keys(optIn).forEach((g) => {
      const name = optIn[g].cls;
      classes[name] = { ...classes[name], choices: [...(classes[name].choices || []), ...optIn[g].options.map((o) => ({ group: g, level: o.level || 1, count: 1 }))] };
    });
    // Before Expertise, so a skill picked here can be chosen for it (and one with expertise already isn't offered twice).
    const subIds = [...Object.keys(subGroups), ...Object.keys(optGroups).filter((k) => !k.endsWith('-expertise'))];
    const afterIds = Object.keys(optGroups).filter((k) => k.endsWith('-expertise'));
    WASD.CHOICE_GROUPS = { ...WASD.CHOICE_GROUPS, ...subGroups, ...optGroups, ...optIn };
    if (subIds.length || afterIds.length) {
      const at = WASD.CHOICE_ORDER.indexOf('expertise') + 1;
      WASD.CHOICE_ORDER = [...WASD.CHOICE_ORDER.slice(0, at - 1), ...subIds, 'expertise', ...afterIds, ...WASD.CHOICE_ORDER.slice(at)];
    }
    // The groups to turn features on come first: what they turn on is read from the save (WASD.classOptionsOf).
    WASD.CHOICE_ORDER = [...Object.keys(optIn), ...WASD.CHOICE_ORDER];
  }

  /**
   * Work out what is in use from the packs that are on, and put it in WASD.classData, WASD.spells and the others.
   * Returns what WASD.packs answers from (the first seven fields).
   */
  function build(packs) {
    const b = {
      subclasses: {},      // class -> the pack subclasses in use
      classOptions: {},    // class -> the optional class features in use
      conditions: [],
      items: [],
      clashes: new Map(),  // entry -> where its name is already taken
      orphans: new Map(),  // subrace -> the name of its race, subclass -> its class, which isn't in use
      listGroups: {},      // slug of a list's name -> its choice group id, for the lists in use
      // What one step leaves for the next ones.
      on: packs.filter((p) => p.on),
      names: null,         // set by useSpells
      classes: null,       // set by useClasses
      groups: {},          // choice groups of lists and classes
      styles: [],          // fighting styles from lists
      subGroups: {},       // choice groups of subclasses
    };
    [useSpells, useLists, useClasses, useNamed, useRaces, useSubclasses, useClassOptions].forEach((step) => step(b));
    return b;
  }

  Object.assign(WASD.packParts, { build, optionGroupKey, subGroupKey });
})(window.WASD);
