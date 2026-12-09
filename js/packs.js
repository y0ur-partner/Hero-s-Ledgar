/*
 * packs.js: content packs, the player's own subclasses and spells (from a book they own, or homebrew).
 * The app itself only has SRD content. A pack is typed in on the Content packs page (js/pack-forms.js,
 * js/pack-page.js) or imported from a file, and is kept in this browser only.
 *
 * A pack file (JSON, data only, never code):
 *   { format: 'heros-ledger-pack', version: 1, id, name,
 *     subclasses: [{ class: 'Bard', name, blurb,
 *       features: { 3: [{ name, summary }] },                          by class level
 *       armorProf: ['medium'], weaponProf: ['martial'],
 *       critOn: { level: 3, roll: 19 },
 *       resources: [{ name, from: 3, uses: 2 | ability: 'cha' | prof: true, recharge: 'short' | 'long' }],
 *       alwaysPrepared: { 3: ['Bless'] },                              don't count against the limit
 *       spellList: ['Fireball'] }],                                    more spells to choose from
 *     spells: [{ name, level, school, classes, castingTime, range, components, duration, ritual,
 *       concentration, text: [paragraphs], higher, roll }] }           the shape of js/data/spells.js
 *
 * Everything read from a file or from storage goes through clean...(): it copies only the fields above
 * and refuses anything else that is wrong, so the rest of the app can trust it.
 *
 * Names: an SRD name always wins, then the first pack in the list that is on. An entry that loses is
 * kept but not used, and the page says so (clashOf).
 *
 *   WASD.packs.list()                      [{ id, name, on, subclasses, spells }]
 *   WASD.packs.change((packs) => { ... })  change, save and redraw; false if the browser couldn't save
 *   WASD.packs.check(text)                 { pack } or { error: 'reason in plain words' }
 *   WASD.packs.subclassesFor(class)        the pack subclasses in use, in the shape of classData[x].subclass
 * WASD.spells holds the SRD spells plus the pack spells in use (those have `pack`, the pack's name).
 */
(function (WASD) {
  'use strict';

  const KEY = 'wasd.packs.v1';
  const FORMAT = 'heros-ledger-pack';
  const VERSION = 1;
  const MAX = { packs: 50, subclasses: 200, spells: 1000, name: 60, line: 200, text: 8000 };
  const SRD_SPELLS = WASD.spells;
  const SCHOOLS = ['abjuration', 'conjuration', 'divination', 'enchantment', 'evocation', 'illusion', 'necromancy', 'transmutation'];
  const DAMAGE = ['acid', 'bludgeoning', 'cold', 'fire', 'force', 'lightning', 'necrotic', 'piercing', 'poison', 'psychic', 'radiant', 'slashing', 'thunder'];
  const ARMOR = ['light', 'medium', 'heavy', 'shield'];
  const WEAPONS = ['simple', 'martial'];
  const ABILITIES = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
  const BAD = /[<>`]/; // the same rule as character import

  const clone = (o) => JSON.parse(JSON.stringify(o));
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  /** Two names are the same when their slugs are: "Dark One's" and "dark one’s". Any alphabet works. */
  const slug = WASD.slug;
  const same = (a, b) => slug(a) === slug(b);
  const newId = () => `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
  /** The class data, or null for a name the app doesn't know (or one like "constructor"). */
  const classOf = (name) => (typeof name === 'string' && own(WASD.classData, name) ? WASD.classData[name] : null);

  // ---------- Checking ----------

  class Problem extends Error {}
  const fail = (message) => { throw new Problem(message); };
  const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const listOf = (v, what, max) => {
    if (v === undefined || v === null) return [];
    if (!Array.isArray(v)) fail(`${what} should be a list.`);
    if (v.length > max) fail(`${what}: more than ${max} entries.`);
    return v;
  };
  function text(v, what, max, optional) {
    if (optional && (v === undefined || v === null || v === '')) return '';
    if (typeof v !== 'string' || !v.trim()) fail(`${what} is missing.`);
    if (BAD.test(v)) fail(`${what} has a character that isn’t allowed (< > or \`).`);
    if (v.trim().length > max) fail(`${what} is too long (over ${max} characters).`);
    return v.trim();
  }
  /** A name on one line, with at least one letter or number in it. */
  function nameOf(v, what) {
    const n = text(v, what, MAX.name).replace(/\s+/g, ' ');
    if (!slug(n)) fail(`${what} needs at least one letter or number.`);
    return n;
  }
  const int = (v, lo, hi, what) => { if (!Number.isInteger(v) || v < lo || v > hi) fail(`${what} should be a whole number from ${lo} to ${hi}.`); return v; };
  const oneOf = (v, options, what) => { if (!options.includes(v)) fail(`${what} should be one of: ${options.join(', ')}.`); return v; };
  const diceOf = (v, what) => {
    const d = typeof v === 'string' ? v.trim().toLowerCase() : '';
    if (!/^([1-9]\d?)d(4|6|8|10|12|20)$/.test(d)) fail(`${what} should look like 2d6.`);
    return d;
  };
  /** { 3: value } with class levels as keys. */
  function byLevel(v, lo, what, each) {
    const out = {};
    if (v === undefined || v === null) return out;
    if (!isObject(v)) fail(`${what} should be sorted by class level.`);
    Object.keys(v).forEach((k) => {
      if (!/^\d+$/.test(k) || Number(k) < lo || Number(k) > 20) fail(`${what}: “${k}” isn’t a level from ${lo} to 20.`);
      const list = listOf(v[k], `${what}, level ${k}`, 20).map((x) => each(x, `${what}, level ${k}`));
      if (list.length) out[Number(k)] = list;
    });
    return out;
  }

  function cleanSubclass(s, label) {
    if (!isObject(s)) fail(`${label || 'A subclass'} can’t be read.`);
    const name = nameOf(s.name, label ? `${label}: the name` : 'The name');
    const cls = classOf(s.class);
    if (!cls || !cls.subclass) fail(`${name}: the app has no class called “${String(s.class).slice(0, 40)}”.`);
    const from = cls.subclass.level;
    const out = {
      class: s.class, name,
      blurb: text(s.blurb, `${name}: the description`, 300, true),
      features: byLevel(s.features, from, `${name}: features`, (x, where) => {
        if (!isObject(x)) fail(`${where}: a feature can’t be read.`);
        const n = nameOf(x.name, `${where}: a feature name`);
        return { name: n, summary: text(x.summary, `${name}: the text of ${n}`, MAX.text) };
      }),
    };
    const armor = listOf(s.armorProf, `${name}: armor`, 4).map((x) => oneOf(x, ARMOR, `${name}: armor`));
    const weapons = listOf(s.weaponProf, `${name}: weapons`, 2).map((x) => oneOf(x, WEAPONS, `${name}: weapons`));
    if (armor.length) out.armorProf = armor;
    if (weapons.length) out.weaponProf = weapons;
    if (s.critOn) out.critOn = { level: int(s.critOn.level, from, 20, `${name}: the critical hit level`), roll: int(s.critOn.roll, 18, 19, `${name}: the critical hit roll`) };
    const resources = listOf(s.resources, `${name}: limited uses`, 20).map((r) => {
      if (!isObject(r)) fail(`${name}: a limited use can’t be read.`);
      const n = nameOf(r.name, `${name}: the name of a limited use`);
      const uses = r.prof ? { prof: true } : r.ability ? { ability: oneOf(r.ability, ABILITIES, `${n}: the ability`) } : { uses: int(r.uses, 1, 99, `${n}: the number of uses`) };
      return { name: n, from: int(r.from, from, 20, `${n}: the level`), ...uses, recharge: oneOf(r.recharge, ['short', 'long'], `${n}: the rest`) };
    });
    if (resources.some((r, i) => resources.findIndex((x) => same(x.name, r.name)) !== i)) fail(`${name}: two limited uses have the same name.`);
    if (resources.length) out.resources = resources;
    const always = byLevel(s.alwaysPrepared, from, `${name}: always prepared spells`, (x, where) => nameOf(x, `${where}: a spell name`));
    const extra = listOf(s.spellList, `${name}: extra spells`, 100).map((x) => nameOf(x, `${name}: a spell name`));
    if ((Object.keys(always).length || extra.length) && !cls.casting) fail(`${name}: ${s.class}s don’t cast spells in this app, so leave out the spell lists.`);
    if (Object.keys(always).length) out.alwaysPrepared = always;
    if (extra.length) out.spellList = extra;
    return out;
  }

  function cleanRoll(r, name) {
    if (r === undefined || r === null) return null;
    if (!isObject(r)) fail(`${name}: the rolls can’t be read.`);
    const out = {};
    const bonus = (x) => (x.bonus ? { bonus: int(x.bonus, 1, 200, `${name}: the bonus`) } : {});
    if (r.attack) out.attack = oneOf(r.attack, ['melee', 'ranged'], `${name}: the attack`);
    if (r.save) out.save = oneOf(r.save, ABILITIES, `${name}: the saving throw`);
    const damage = listOf(r.damage, `${name}: damage`, 5).map((p) => {
      if (!isObject(p)) fail(`${name}: the damage can’t be read.`);
      return { dice: diceOf(p.dice, `${name}: the damage dice`), type: oneOf(p.type, DAMAGE, `${name}: the damage type`), ...bonus(p), ...(p.addMod ? { addMod: true } : {}) };
    });
    if (damage.length) out.damage = damage;
    if (r.heal) out.heal = { dice: diceOf(r.heal.dice, `${name}: the healing dice`), ...bonus(r.heal), ...(r.heal.addMod ? { addMod: true } : {}) };
    if (r.upcast) {
      out.upcast = diceOf(r.upcast, `${name}: the extra dice for a higher slot`);
      const base = damage[0] || out.heal;
      if (!base) fail(`${name}: extra dice for a higher slot need damage or healing dice.`);
      // The cast code adds dice to the first roll, so they have to be the same size.
      [damage[0], out.heal].filter(Boolean).forEach((x) => { if (x.dice.split('d')[1] !== out.upcast.split('d')[1]) fail(`${name}: the extra dice for a higher slot have to be d${x.dice.split('d')[1]}s, like the spell’s own dice.`); });
      if (r.upcastEvery) out.upcastEvery = int(r.upcastEvery, 1, 4, `${name}: slot levels for each extra die`);
    }
    if (r.cantripScale) out.cantripScale = true;
    if (r.note) out.note = text(r.note, `${name}: the roll note`, 500);
    return Object.keys(out).length ? out : null;
  }

  function cleanSpell(s, label) {
    if (!isObject(s)) fail(`${label || 'A spell'} can’t be read.`);
    const name = nameOf(s.name, label ? `${label}: the name` : 'The name');
    // A class the app doesn't know is kept as text: nobody can pick the spell for it, and nothing breaks.
    const classes = listOf(s.classes, `${name}: classes`, 30).map((x) => nameOf(x, `${name}: a class name`));
    if (!classes.length) fail(`${name}: choose at least one class.`);
    const paragraphs = (typeof s.text === 'string' ? s.text.split(/\n\s*\n/) : listOf(s.text, `${name}: the text`, 60)).map((p) => text(p, `${name}: the text`, MAX.text));
    if (!paragraphs.length) fail(`${name}: the text is missing.`);
    const roll = cleanRoll(s.roll, name);
    const higher = text(s.higher, `${name}: At Higher Levels`, 2000, true);
    return {
      name, level: int(s.level, 0, 9, `${name}: the spell level`), school: oneOf(s.school, SCHOOLS, `${name}: the school`), ritual: !!s.ritual,
      castingTime: text(s.castingTime, `${name}: the casting time`, MAX.line), range: text(s.range, `${name}: the range`, MAX.line),
      components: text(s.components, `${name}: the components`, 400), duration: text(s.duration, `${name}: the duration`, MAX.line),
      concentration: !!s.concentration, classes, text: paragraphs, ...(higher ? { higher } : {}), ...(roll ? { roll } : {}),
    };
  }

  function cleanPack(p) {
    const name = nameOf(p.name, 'The pack’s name');
    const subclasses = listOf(p.subclasses, 'Subclasses', MAX.subclasses).map((s, i) => cleanSubclass(s, `Subclass ${i + 1}`));
    const spells = listOf(p.spells, 'Spells', MAX.spells).map((s, i) => cleanSpell(s, `Spell ${i + 1}`));
    const twice = subclasses.find((s, i) => subclasses.findIndex((x) => x.class === s.class && same(x.name, s.name)) !== i)
      || spells.find((s, i) => spells.findIndex((x) => same(x.name, s.name)) !== i);
    if (twice) fail(`${twice.name} is in the pack twice.`);
    return { id: typeof p.id === 'string' && /^[A-Za-z0-9_-]{1,60}$/.test(p.id) ? p.id : newId(), name, on: p.on !== false, subclasses, spells };
  }
  /** Run a check: { value } or { error }. Anything unexpected also counts as an error. */
  function attempt(fn) {
    try { return { value: fn() }; } catch (e) { return { error: e instanceof Problem ? e.message : 'This can’t be read.' }; }
  }

  /** Check a pack file someone imports. It is untrusted, like a character file. */
  function check(fileText) {
    let data;
    try { data = JSON.parse(fileText); } catch (e) { return { error: 'This file is not a content pack (it is not valid JSON).' }; }
    if (isObject(data) && (data.character || data.characters || data.identity)) return { error: 'This is a character file. Import it on the Characters page.' };
    if (!isObject(data) || data.format !== FORMAT) return { error: 'This file is not a content pack.' };
    if (data.version !== VERSION) return { error: 'This pack was made for a different version of the app.' };
    const r = attempt(() => cleanPack({ ...data, on: true }));
    if (r.error) return { error: r.error };
    if (!r.value.subclasses.length && !r.value.spells.length) return { error: 'This pack is empty: it has no subclasses or spells.' };
    return { pack: r.value };
  }

  // ---------- Saved packs ----------

  let packs = [];
  let unreadable = []; // saved packs this version can't open: kept as they are, never deleted
  let inUse = {};      // class -> the pack subclasses in use
  let clashes = new Map(); // entry -> where its name is already taken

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

  /** Work out what is in use, from the packs that are on. */
  function rebuild() {
    clashes = new Map();
    const spellAt = new Map(SRD_SPELLS.map((s) => [slug(s.name), { name: s.name, from: 'the free rules (SRD)' }]));
    const extra = [];
    const on = packs.filter((p) => p.on);
    on.forEach((p) => p.spells.forEach((s) => {
      const taken = spellAt.get(slug(s.name));
      if (taken) { clashes.set(s, taken.from); return; }
      spellAt.set(slug(s.name), { name: s.name, from: `the pack ${p.name}` });
      extra.push({ ...s, pack: p.name });
    }));
    WASD.spells = extra.length ? SRD_SPELLS.concat(extra).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name)) : SRD_SPELLS;
    WASD.rules.resetSpells();

    // Spell names in a subclass are matched to real spells. One that can't be found is left out (missingSpells).
    const known = (names) => (names || []).map((n) => (spellAt.get(slug(n)) || {}).name).filter(Boolean);
    inUse = {};
    on.forEach((p) => p.subclasses.forEach((s) => {
      const srd = WASD.classData[s.class].subclass;
      const list = inUse[s.class] = inUse[s.class] || [];
      const other = list.find((x) => same(x.name, s.name));
      if (same(srd.name, s.name) || other) { clashes.set(s, other ? `the pack ${other.pack}` : 'the free rules (SRD)'); return; }
      const always = {};
      Object.keys(s.alwaysPrepared || {}).forEach((l) => { always[l] = known(s.alwaysPrepared[l]); });
      list.push({
        ...s, level: srd.level, title: srd.title, pack: p.name,
        alwaysPrepared: always, spellList: known(s.spellList),
        resources: (s.resources || []).map((r) => ({ ...r, id: `pack-${slug(s.class)}-${slug(s.name)}-${slug(r.name)}` })),
      });
    }));
  }

  function change(fn) {
    const next = clone(packs);
    fn(next);
    if (!save(next)) return false;
    packs = next;
    rebuild();
    WASD.rederive();
    return true;
  }

  /** The spell names in a subclass that no spell in use has. */
  function missingSpells(s) {
    const have = new Set(WASD.spells.map((x) => slug(x.name)));
    return [...Object.values(s.alwaysPrepared || {}).flat(), ...(s.spellList || [])].filter((n) => !have.has(slug(n)));
  }

  /** Where a name is already used, for the forms ('' = free). Packs that are off count too. `except` is the entry being edited. */
  function takenBy(kind, name, className, except) {
    if (kind === 'spells' ? SRD_SPELLS.some((s) => same(s.name, name)) : same(WASD.classData[className].subclass.name, name)) return 'the free rules (SRD)';
    const p = packs.find((x) => x[kind].some((s) => s !== except && same(s.name, name) && (kind === 'spells' || s.class === className)));
    return p ? `the pack ${p.name}` : '';
  }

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
    clashOf: (entry) => clashes.get(entry) || '',
    subclassesFor: (className) => (own(inUse, className) ? inUse[className] : []),
    checkSubclass: (s) => attempt(() => cleanSubclass(s)),
    checkSpell: (s) => attempt(() => cleanSpell(s)),
    /** What Export writes to the file. */
    fileOf: (p) => ({ format: FORMAT, version: VERSION, id: p.id, name: p.name, subclasses: p.subclasses, spells: p.spells }),
    SCHOOLS, DAMAGE, MAX, BAD,
  };

  load();
  rebuild();
})(window.WASD);
