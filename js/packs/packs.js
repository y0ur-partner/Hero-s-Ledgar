/*
 * packs.js: content packs: the player's own classes, subclasses, optional class features, spells, feats, backgrounds,
 * items, races, subraces, option lists and conditions (from a book they own, or homebrew). The app itself only has SRD
 * content. A pack is typed in on the Content packs page (js/pages/pack-page.js, with the dialogs in js/packs/forms/) or
 * imported from a file, and is kept in this browser only. What a pack looks like: docs/content-pack-format.md.
 *
 * This file keeps the saved packs and is what the rest of the app uses. Checking is in check-*.js, and what the packs
 * change in the app is in build.js.
 *
 *   WASD.packs.list()                      [{ id, name, on, subclasses, spells, feats, backgrounds, items, races, subraces, lists }]
 *   WASD.packs.change((packs) => { ... })  change, save and redraw; false if the browser couldn't save
 *   WASD.packs.check(text)                 { pack } or { error: 'reason in plain words' }
 *   WASD.packs.subclassesFor(class)        the pack subclasses in use, in the shape of classData[x].subclass
 *   WASD.packs.classOptionsFor(class)      the optional class features in use; a character's are turned on in the choice
 *                                          group optional-<class> (one more pick for each, from its level), read in js/core/rules.js
 *   WASD.packs.items()                     the pack items in use. A character gets a copy (js/play/items.js)
 */
(function (WASD) {
  'use strict';

  const { KEY, FORMAT, VERSION, MAX, SRD_CLASSES, SRD_SPELLS, SRD_FEATS, SRD_BACKGROUNDS, SRD_RACES, SRD_LISTS, ADDABLE_LISTS, SCHOOLS, DAMAGE, BAD,
    clone, own, slug, same, newId, classOf, fail, isObject, cleanSubclass, cleanSpell, KINDS, KIND_NAMES, entriesOf, sameEntry, cleanPack,
    cleanSetting, PACK_RULES, attempt, check, build, optionGroupKey, subGroupKey } = WASD.packParts;

  // ---------- Saved packs ----------

  let packs = [];
  let unreadable = []; // saved packs this version can't open: kept as they are, never deleted
  let now = null;      // what is in use: build() in build.js says what is in it

  function load() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (e) { saved = null; }
    packs = [];
    unreadable = [];
    if (!saved) return;
    (Array.isArray(saved.packs) ? saved.packs : []).concat(Array.isArray(saved.unreadable) ? saved.unreadable : []).forEach((p) => {
      const r = saved.version === VERSION && isObject(p) ? attempt(() => cleanPack(p)) : { error: 'version' };
      if (r.value && !packs.some((x) => x.id === r.value.id)) packs.push(r.value); else unreadable.push(p);
    });
  }
  function save(next) {
    try {
      localStorage.setItem(KEY, JSON.stringify({ version: VERSION, packs: next, unreadable }));
      return true;
    } catch (e) { return false; } // storage full or blocked
  }
  function rebuild() { now = build(packs); }

  function change(fn) {
    const next = clone(packs);
    fn(next);
    next.forEach((p) => KIND_NAMES.forEach((k) => { p[k] = p[k] || []; }));
    if (!save(next)) return false;
    packs = next;
    rebuild();
    WASD.rederive();
    return true;
  }

  // ---------- Packs inside character files ----------

  /**
   * The pack entries some characters use, and what those need, as small packs: [{ id, name, classes, subclasses, ... }]
   * (the pack format, each with only those entries). Used: the class, subclass, optional class features turned on,
   * race, subrace, feats, background; then the option lists picked from or named, and the spells named or on a pack
   * class's list. An entry comes from the first pack that is on and has it, or else any pack. Items are copied to a
   * character already, so they are left out.
   */
  function packsFor(raws) {
    const picked = new Map(); // pack id -> { kind -> Set of entries }
    const pack = (p) => { if (!picked.has(p.id)) picked.set(p.id, { p, kinds: {} }); return picked.get(p.id); };
    const ordered = () => [...packs.filter((p) => p.on), ...packs.filter((p) => !p.on)];
    const take = (kind, test) => {
      const p = ordered().find((x) => (x[kind] || []).some(test));
      if (!p) return null;
      const s = p[kind].find(test);
      const k = pack(p).kinds;
      (k[kind] = k[kind] || new Set()).add(s);
      return s;
    };
    const has = (kind, s) => [...picked.values()].some((x) => x.kinds[kind] && x.kinds[kind].has(s));
    const chosen = new Set();
    raws.forEach((raw) => {
      const id = raw.identity || {};
      Object.values(raw.choices || {}).forEach((v) => [].concat(v).forEach((x) => { if (typeof x === 'string') chosen.add(x); }));
      (WASD.classesOf ? WASD.classesOf(raw) : []).forEach((c) => {
        take('classes', (x) => same(x.name, c.name));
        if (c.subclass) take('subclasses', (x) => same(x.class, c.name) && same(x.name, c.subclass));
        const on = (raw.choices || {})[`optional-${slug(c.name)}`];
        if (Array.isArray(on)) on.forEach((o) => take('classOptions', (x) => same(x.class, c.name) && slug(x.name) === o));
      });
      if (id.race) take('races', (x) => same(x.name, id.race));
      if (id.subrace) take('subraces', (x) => same(x.name, id.subrace) && (!id.race || same(x.race, id.race)));
      (raw.feats || []).forEach((f) => take('feats', (x) => same(x.name, f.name)));
      if (id.background) take('backgrounds', (x) => same(x.name, id.background));
      ((raw.combat || {}).customConditions || []).forEach((c) => take('conditions', (x) => same(x.name, c.name)));
      chosen.add(JSON.stringify(raw.spellcasting || {}));
    });
    // What they need: option lists (named in listPicks, added to, or picked from) and spells (named, or on a pack class's list).
    const classNames = [...picked.values()].flatMap((x) => [...(x.kinds.classes || [])].map((c) => c.name));
    for (let round = 0; round < 3; round++) {
      const text = [...picked.values()].map((x) => JSON.stringify(Object.values(x.kinds).map((set) => [...set]))).join('') + [...chosen].join('|');
      const quoted = (n) => text.includes(JSON.stringify(n));
      packs.forEach((p) => (p.lists || []).forEach((l) => {
        if (has('lists', l)) return;
        const byName = quoted(l.name) || (l.addsTo && [...picked.values()].some((x) => [...(x.kinds.lists || [])].some((y) => same(y.name, l.addsTo))));
        const byPick = (l.options || []).some((o) => chosen.has(slug(o.name)) || chosen.has(o.name));
        if (byName || byPick) take('lists', (x) => x === l);
      }));
      packs.forEach((p) => (p.spells || []).forEach((sp) => {
        if (has('spells', sp)) return;
        if (quoted(sp.name) || (sp.classes || []).some((c) => classNames.includes(c))) take('spells', (x) => x === sp);
      }));
    }
    return [...picked.values()].map(({ p, kinds }) => ({ id: p.id, name: p.name, ...Object.fromEntries(KIND_NAMES.map((k) => [k, [...(kinds[k] || [])].map((x) => clone(x))])) }))
      .map((x) => Object.fromEntries(Object.entries(x).filter(([, v]) => !Array.isArray(v) || v.length)));
  }
  /** What a list of small packs holds, in words: "Blood Hunter (2020): a class, a subclass and 2 option lists". */
  const packsText = (list) => list.map((p) => `${p.name}: ${WASD.listNames(KIND_NAMES.filter((k) => (p[k] || []).length).map((k) => (p[k].length === 1 ? `a${/^[aeiou]/.test(KINDS[k].one) ? 'n' : ''} ${KINDS[k].one}` : `${p[k].length} ${KINDS[k].many}`)))}`);
  /** Check the packs in a character file (untrusted): { packs } or { error }. */
  function checkPacks(list) {
    if (list === undefined || list === null) return { packs: [] };
    if (!Array.isArray(list) || list.length > MAX.packs) return { error: 'The content packs in this file can’t be read.' };
    const out = [];
    for (const p of list) {
      const r = attempt(() => (isObject(p) ? cleanPack(p) : fail('A content pack in this file can’t be read.')));
      if (r.error) return { error: `A content pack in this file: ${r.error}` };
      out.push(r.value);
    }
    return { packs: out };
  }
  /**
   * Add a character file's packs: a pack this browser has (the same id) keeps what it has and gets only the entries
   * it doesn't have; one it doesn't have is added, turned on. -> { added: [names], extended: [{ name, count }] } or null
   * if the browser couldn't save.
   */
  function mergeIn(list) {
    const added = [];
    const extended = [];
    if (!list.length) return { added, extended };
    const ok = change((all) => {
      list.forEach((q) => {
        const mine = all.find((x) => x.id === q.id);
        if (!mine) { all.push({ ...clone(q), on: true }); added.push(q.name); return; }
        let count = 0;
        KIND_NAMES.forEach((k) => (q[k] || []).forEach((s) => {
          if ((mine[k] || []).some((x) => sameEntry(x, s))) return;
          mine[k] = [...(mine[k] || []), clone(s)];
          count++;
        }));
        if (count) extended.push({ name: mine.name, count });
      });
    });
    return ok ? { added, extended } : null;
  }

  /** The spell names in a subclass, feat, race or subrace that no spell in use has. */
  function missingSpells(s) {
    const have = new Set(WASD.spells.map((x) => slug(x.name)));
    return [...Object.values(s.alwaysPrepared || {}).flat(), ...(s.spellList || []), ...(Array.isArray(s.spells) ? s.spells : []),
      ...(s.cantrips || []), ...Object.values(s.spellsAt || {}).flat(), ...((s.casting || {}).spells || [])].filter((n) => !have.has(slug(n)));
  }

  /** The list names in a subclass, feat, race or subrace (or a list's options) that no list in use has. */
  const missingLists = (s) => [...(s.listPicks || []), ...(s.options || []).flatMap((o) => o.listPicks || [])].map((x) => x.list).filter((n, i, all) => !now.listGroups[slug(n)] && all.indexOf(n) === i);

  /**
   * Where a name is already used, for the forms ('' = free). Packs that are off count too. `except` is the entry being edited.
   * `owner`: the class of a subclass, or the race of a subrace.
   */
  function takenBy(kind, name, owner, except) {
    const srdRace = Object.keys(SRD_RACES).find((k) => same(k, owner || ''));
    const srd = {
      classes: () => Object.keys(SRD_CLASSES),
      subclasses: () => (classOf(owner) ? [classOf(owner).subclass.name] : []), spells: () => SRD_SPELLS.map((s) => s.name), feats: () => Object.keys(SRD_FEATS),
      backgrounds: () => Object.keys(SRD_BACKGROUNDS), items: () => [...WASD.WEAPONS, ...WASD.ARMOR].map((x) => x.name),
      races: () => Object.keys(SRD_RACES).flatMap((k) => [k, ...SRD_RACES[k].subraces.map((x) => x.name)]),
      subraces: () => (srdRace ? SRD_RACES[srdRace].subraces.map((x) => x.name) : []),
      lists: () => Object.keys(SRD_LISTS),
      classOptions: () => [],
      conditions: () => [...(WASD.rules.CONDITIONS || []).map((c) => c.name), 'Exhaustion'],
    }[kind]();
    if (srd.some((n) => same(n, name))) return 'the free rules (SRD)';
    const mine = (s) => (kind === 'subclasses' || kind === 'classOptions' ? s.class === owner : kind === 'subraces' ? same(s.race, owner) : true);
    const p = packs.find((x) => x[kind].some((s) => s !== except && same(s.name, name) && mine(s)));
    return p ? `the pack ${p.name}` : '';
  }

  // ---------- For the rest of the app ----------

  /** The packs that are on with this rule: [pack names]. */
  const ruleFrom = (rule) => (packs || []).filter((p) => p.on && p.rules && p.rules[rule]).map((p) => p.name);

  WASD.packs = {
    list: () => packs,
    unreadableCount: () => unreadable.length,
    change,
    check,
    newId,
    slug,
    same,
    takenBy,
    missingSpells,
    missingLists,
    /** The choice group of an option list in use ('' when it isn't), and the lists a pick can name. */
    listGroup: (name) => now.listGroups[slug(name)] || '',
    /** The free rules' class picks a list can add options to, and the choice group of one. */
    addableLists: () => Object.keys(ADDABLE_LISTS),
    addsToGroup: (name) => ADDABLE_LISTS[name] || now.listGroups[slug(name)] || '',
    /** A list that adds to another pack's list that isn't in use: that list's name ('' when it is). */
    addsToMissing: (entry) => (entry.addsTo && !ADDABLE_LISTS[entry.addsTo] ? now.orphans.get(entry) || '' : ''),
    /** The start of the choice group ids of a pack subclass's picks: `${subGroupKey(class, name)}-skills`. */
    subGroupKey,
    listNames: () => [...Object.keys(SRD_LISTS), ...packs.flatMap((p) => p.lists.filter((l) => !l.addsTo).map((l) => l.name)).filter((n, i, all) => all.findIndex((x) => same(x, n)) === i)],
    clashOf: (entry) => now.clashes.get(entry) || '',
    /** A subrace whose race isn't in the app or a pack that is on: that race's name ('' when it is). */
    raceMissing: (entry) => now.orphans.get(entry) || '',
    /** The same for a subclass whose class isn't (or has no subclasses). */
    classMissing: (entry) => now.orphans.get(entry) || '',
    subclassesFor: (className) => (own(now.subclasses, className) ? now.subclasses[className] : []),
    packsFor, packsText, checkPacks, mergeIn, // packs inside character files (js/pages/characters.js, js/core/character-store.js)
    conditions: () => now.conditions, // the pack conditions in use: [{ name, summary, ...effects, levels, duration, ends, pack }]
    conditionData: (name) => now.conditions.find((c) => same(c.name, name)) || null,
    ruleFrom, // (rule) -> the names of the packs that are on with that optional rule
    setting: () => { const p = packs.find((x) => x.on && x.setting); return p ? { ...p.setting, pack: p.name } : null; }, // the campaign setting in use, or null
    settingPacks: () => packs.filter((x) => x.on && x.setting).map((x) => x.name),
    cleanSetting: (v) => attempt(() => cleanSetting(v)),
    /** Does the setting offer this class / race in New character and Level Up? A pack's own always; one in no setting too. */
    allowsClass: (name) => { const st = packs.find((x) => x.on && x.setting); return !st || !st.setting.classes || !own(SRD_CLASSES, name) || st.setting.classes.includes(name); },
    allowsRace: (name) => { const st = packs.find((x) => x.on && x.setting); return !st || !st.setting.races || !own(SRD_RACES, name) || st.setting.races.includes(name); },
    PACK_RULES,
    /** The optional class features in use for a class (each with id, the slug of its name), and their picks' group ids. */
    classOptionsFor: (className) => (own(now.classOptions, className) ? now.classOptions[className] : []),
    optionGroupKey,
    items: () => now.items,
    entriesOf,
    /** Check one entry: { value } or { error }. */
    checkEntry: (kind, s) => attempt(() => KINDS[kind].clean(s)),
    checkSubclass: (s) => attempt(() => cleanSubclass(s)),
    checkSpell: (s) => attempt(() => cleanSpell(s)),
    /** What Export writes to the file. */
    fileOf: (p) => ({ format: FORMAT, version: VERSION, id: p.id, name: p.name, ...Object.fromEntries(KIND_NAMES.filter((k) => p[k].length).map((k) => [k, p[k]])) }),
    KINDS, KIND_NAMES, SCHOOLS, DAMAGE, MAX, BAD,
  };

  load();
  rebuild();
})(window.WASD);
