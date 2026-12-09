/*
 * packs.js: content packs, the player's own subclasses, spells, feats, backgrounds and items (from a book they
 * own, or homebrew). The app itself only has SRD content. A pack is typed in on the Content packs page
 * (js/pack-page.js, with the dialogs in js/pack-forms.js, js/feats.js and js/items.js) or imported from a file,
 * and is kept in this browser only.
 *
 * A pack file (JSON, data only, never code). Every list is optional:
 *   { format: 'heros-ledger-pack', version: 1, id, name,
 *     subclasses: [{ class: 'Bard', name, blurb,
 *       features: { 3: [{ name, summary }] },                          by class level
 *       armorProf: ['medium'], weaponProf: ['martial'],
 *       critOn: { level: 3, roll: 19 },
 *       resources: [{ name, from: 3, uses: 2 | ability: 'cha' | prof: true, recharge: 'short' | 'long' }],
 *       alwaysPrepared: { 3: ['Bless'] },                              don't count against the limit
 *       spellList: ['Fireball'] }],                                    more spells to choose from
 *     spells: [{ name, level, school, classes, castingTime, range, components, duration, ritual,
 *       concentration, text: [paragraphs], higher, roll }],            the shape of js/data/spells.js
 *     feats: [{ name, summary, prerequisite: { str: 13 }, prerequisiteText,
 *       raise: { from: ['str', 'dex'], by: 1, save: true },            one of these scores, to 20 at most
 *       modifiers: [{ stat: 'initiative', value: 5 }],
 *       armorProf, weaponProf, skills, saves, tools, languages,
 *       pick: { skills: 3, expertise: 1, tools: 1, languages: 1, cantrips: 2, spells: 1 },
 *       resources: [{ name, uses | ability | prof, recharge }],
 *       spells: ['Bless'], spellAbility: 'wis', spellSlots: true }],
 *     backgrounds: [{ name, blurb, skills, tools, languages, feature: { name, summary },
 *       pick: { languages: 2, artisan: 1, instruments: 1, gaming: 1 },
 *       equipment: ['Rope'], consumables: [{ name, qty }], gold: 10,
 *       characteristics: { personality: [], ideal: [], bond: [], flaw: [] } }],
 *     items: [{ name, kind: 'weapon' | 'armor' | 'shield' | 'accessory' | 'gear', text, weight,
 *       base: 'longsword' (an id in js/data/equipment.js), or stats: { ... } with its own numbers,
 *       modifiers: [{ stat: 'ac', value: 1 }, { stat: 'str', set: 19 }], extra: [{ dice: '2d6', type: 'fire' }],
 *       attunement: true, charges: { max: 7, recharge: 'long' | 'short' | 'none' }, consumable }] }
 * The stats in modifiers are STAT_LABELS in js/rules.js.
 *
 * Everything read from a file or from storage goes through clean...(): it copies only the fields above
 * and refuses anything else that is wrong, so the rest of the app can trust it.
 *
 * Names: an SRD name always wins, then the first pack in the list that is on. An entry that loses is
 * kept but not used, and the page says so (clashOf).
 *
 *   WASD.packs.list()                      [{ id, name, on, subclasses, spells, feats, backgrounds, items }]
 *   WASD.packs.change((packs) => { ... })  change, save and redraw; false if the browser couldn't save
 *   WASD.packs.check(text)                 { pack } or { error: 'reason in plain words' }
 *   WASD.packs.subclassesFor(class)        the pack subclasses in use, in the shape of classData[x].subclass
 *   WASD.packs.items()                     the pack items in use. A character gets a copy (js/items.js)
 * WASD.spells, WASD.FEATS and WASD.backgrounds hold the SRD's plus the packs' in use (those have `pack`, the pack's name).
 */
(function (WASD) {
  'use strict';

  const KEY = 'wasd.packs.v1';
  const FORMAT = 'heros-ledger-pack';
  const VERSION = 1;
  const MAX = { packs: 50, subclasses: 200, spells: 1000, feats: 300, backgrounds: 200, items: 1000, name: 60, line: 200, text: 8000 };
  const SRD_SPELLS = WASD.spells;
  const SRD_FEATS = WASD.FEATS;
  const SRD_BACKGROUNDS = WASD.backgrounds;
  const SCHOOLS = ['abjuration', 'conjuration', 'divination', 'enchantment', 'evocation', 'illusion', 'necromancy', 'transmutation'];
  const DAMAGE = ['acid', 'bludgeoning', 'cold', 'fire', 'force', 'lightning', 'necrotic', 'piercing', 'poison', 'psychic', 'radiant', 'slashing', 'thunder'];
  const ARMOR = ['light', 'medium', 'heavy', 'shield'];
  const WEAPONS = ['simple', 'martial'];
  const ABILITIES = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
  const SKILLS = WASD.rules.SKILLS.map((s) => s.name);
  const STATS = Object.keys(WASD.rules.STAT_LABELS);
  const ITEM_KINDS = ['weapon', 'armor', 'shield', 'accessory', 'gear'];
  // What a feat or background lets you pick, and the choice group (js/data/choices.js) that asks for it.
  const FEAT_PICKS = { skills: 'featSkills', expertise: 'featExpertise', tools: 'featTools', languages: 'featLanguages', cantrips: 'featCantrips', spells: 'featSpells' };
  const BACKGROUND_PICKS = { languages: 'backgroundLanguages', artisan: 'backgroundArtisan', instruments: 'backgroundInstruments', gaming: 'backgroundGaming' };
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

  // ---------- Parts that several kinds share ----------

  /** armorProf, skills, saves...: names from a fixed list, each once. */
  const known = (v, options, what) => listOf(v, what, options.length).map((x) => oneOf(x, options, what)).filter((x, i, all) => all.indexOf(x) === i);
  const namesOf = (v, what, max) => listOf(v, what, max || 20).map((x) => nameOf(x, what));
  /** How many uses a limited use has: { uses }, { ability } or { prof }. */
  const usesOf = (r, n) => (r.prof ? { prof: true } : r.ability ? { ability: oneOf(r.ability, ABILITIES, `${n}: the ability`) } : { uses: int(r.uses, 1, 99, `${n}: the number of uses`) });
  function usesList(v, name, each) {
    const list = listOf(v, `${name}: limited uses`, 20).map((r) => {
      if (!isObject(r)) fail(`${name}: a limited use can’t be read.`);
      const n = nameOf(r.name, `${name}: the name of a limited use`);
      return { name: n, ...each(r, n), ...usesOf(r, n), recharge: oneOf(r.recharge, ['short', 'long'], `${n}: the rest`) };
    });
    if (list.some((r, i) => list.findIndex((x) => same(x.name, r.name)) !== i)) fail(`${name}: two limited uses have the same name.`);
    return list;
  }
  function modifiersOf(v, name) {
    return listOf(v, `${name}: bonuses`, 20).map((m) => {
      if (!isObject(m)) fail(`${name}: a bonus can’t be read.`);
      const stat = oneOf(m.stat, STATS, `${name}: a bonus`);
      const label = `${name}: ${WASD.rules.STAT_LABELS[stat]}`;
      if (m.set) {
        if (!ABILITIES.includes(stat)) fail(`${label} can’t be set to a number. Add a bonus instead.`);
        return { stat, set: int(m.set, 1, 30, label) };
      }
      const most = stat === 'speed' || stat === 'hp' ? 200 : 20;
      if (int(m.value, -most, most, label) === 0) fail(`${label} should be more or less than 0.`);
      return { stat, value: m.value };
    });
  }
  function picksOf(v, options, name) {
    const out = {};
    if (v === undefined || v === null) return out;
    if (!isObject(v)) fail(`${name}: the picks can’t be read.`);
    Object.keys(options).filter((k) => v[k]).forEach((k) => { out[k] = int(v[k], 1, 10, `${name}: the number of ${k} to pick`); });
    return out;
  }
  /** Leave out what is empty, so a pack file stays short. */
  const filled = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v !== false && v !== undefined && v !== null && !(Array.isArray(v) && !v.length) && !(isObject(v) && !Object.keys(v).length)));

  // ---------- Each kind ----------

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
    const armor = known(s.armorProf, ARMOR, `${name}: armor`);
    const weapons = known(s.weaponProf, WEAPONS, `${name}: weapons`);
    if (armor.length) out.armorProf = armor;
    if (weapons.length) out.weaponProf = weapons;
    if (s.critOn) out.critOn = { level: int(s.critOn.level, from, 20, `${name}: the critical hit level`), roll: int(s.critOn.roll, 18, 19, `${name}: the critical hit roll`) };
    const resources = usesList(s.resources, name, (r, n) => ({ from: int(r.from, from, 20, `${n}: the level`) }));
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

  function cleanFeat(s, label) {
    if (!isObject(s)) fail(`${label || 'A feat'} can’t be read.`);
    const name = nameOf(s.name, label ? `${label}: the name` : 'The name');
    const needs = {};
    if (s.prerequisite !== undefined && !isObject(s.prerequisite)) fail(`${name}: the prerequisite can’t be read.`);
    Object.keys(s.prerequisite || {}).forEach((k) => { needs[oneOf(k, ABILITIES, `${name}: the prerequisite`)] = int(s.prerequisite[k], 1, 30, `${name}: the prerequisite`); });
    let raise = null;
    if (s.raise) {
      const from = known(s.raise.from, ABILITIES, `${name}: the ability score`);
      if (!from.length) fail(`${name}: choose which ability score goes up.`);
      raise = { from, by: int(s.raise.by, 1, 2, `${name}: the ability score increase`), ...(s.raise.save ? { save: true } : {}) };
    }
    const spells = namesOf(s.spells, `${name}: a spell name`);
    const pick = picksOf(s.pick, FEAT_PICKS, name);
    const casts = spells.length || pick.cantrips || pick.spells;
    return filled({
      name, summary: text(s.summary, `${name}: the text`, MAX.text), prerequisite: needs, prerequisiteText: text(s.prerequisiteText, `${name}: the prerequisite`, MAX.line, true),
      raise, modifiers: modifiersOf(s.modifiers, name), armorProf: known(s.armorProf, ARMOR, `${name}: armor`), weaponProf: known(s.weaponProf, WEAPONS, `${name}: weapons`),
      skills: known(s.skills, SKILLS, `${name}: skills`), saves: known(s.saves, ABILITIES, `${name}: saving throws`),
      tools: namesOf(s.tools, `${name}: a tool`), languages: namesOf(s.languages, `${name}: a language`), pick, resources: usesList(s.resources, name, () => ({})),
      spells, spellAbility: casts ? oneOf(s.spellAbility, ABILITIES, `${name}: the spellcasting ability`) : '', spellSlots: !!casts && !!s.spellSlots,
    });
  }

  function cleanBackground(s, label) {
    if (!isObject(s)) fail(`${label || 'A background'} can’t be read.`);
    const name = nameOf(s.name, label ? `${label}: the name` : 'The name');
    if (s.feature && !isObject(s.feature)) fail(`${name}: the feature can’t be read.`);
    const tables = {};
    ['personality', 'ideal', 'bond', 'flaw'].forEach((k) => {
      const list = listOf((isObject(s.characteristics) ? s.characteristics : {})[k], `${name}: the ${k} table`, 20).map((x) => text(x, `${name}: the ${k} table`, 500));
      if (list.length) tables[k] = list;
    });
    return filled({
      name, blurb: text(s.blurb, `${name}: the description`, 300, true), skills: known(s.skills, SKILLS, `${name}: skills`),
      tools: namesOf(s.tools, `${name}: a tool`), languages: namesOf(s.languages, `${name}: a language`), pick: picksOf(s.pick, BACKGROUND_PICKS, name),
      feature: s.feature ? { name: nameOf(s.feature.name, `${name}: the feature’s name`), summary: text(s.feature.summary, `${name}: the feature’s text`, MAX.text) } : null,
      equipment: namesOf(s.equipment, `${name}: an item`, 40),
      consumables: listOf(s.consumables, `${name}: items`, 40).map((x) => {
        if (!isObject(x)) fail(`${name}: an item can’t be read.`);
        return { name: nameOf(x.name, `${name}: an item`), qty: int(x.qty, 1, 999, `${name}: how many`) };
      }),
      gold: s.gold ? int(s.gold, 0, 10000, `${name}: the gold`) : 0, characteristics: tables,
    });
  }

  function cleanWeapon(w, name) {
    if (!isObject(w)) fail(`${name}: the weapon’s numbers can’t be read.`);
    const props = known(w.props, Object.keys(WASD.WEAPON_PROPS).filter((p) => p !== 'special'), `${name}: the properties`);
    const far = w.kind === 'ranged' || props.includes('thrown');
    if (far && !/^\d{1,4}(\/\d{1,4})?$/.test(w.range || '')) fail(`${name}: the range should look like 20/60.`);
    return {
      cat: oneOf(w.cat, WEAPONS, `${name}: the category`), kind: oneOf(w.kind, ['melee', 'ranged'], `${name}: melee or ranged`),
      dice: diceOf(w.dice, `${name}: the damage dice`), type: oneOf(w.type, DAMAGE, `${name}: the damage type`), props,
      ...(far ? { range: w.range } : {}), ...(props.includes('versatile') ? { versatile: diceOf(w.versatile, `${name}: the two-handed damage`) } : {}),
    };
  }
  function cleanArmor(a, name) {
    if (!isObject(a)) fail(`${name}: the armor’s numbers can’t be read.`);
    const cat = oneOf(a.cat, ['light', 'medium', 'heavy'], `${name}: the kind of armor`);
    return { cat, base: int(a.base, 10, 25, `${name}: the Armor Class`), maxDex: { light: null, medium: 2, heavy: 0 }[cat], ...(a.str ? { str: int(a.str, 1, 30, `${name}: the Strength needed`) } : {}), ...(a.stealth ? { stealth: true } : {}) };
  }
  function cleanItem(s, label) {
    if (!isObject(s)) fail(`${label || 'An item'} can’t be read.`);
    const name = nameOf(s.name, label ? `${label}: the name` : 'The name');
    const kind = oneOf(s.kind, ITEM_KINDS, `${name}: the kind of item`);
    const table = kind === 'weapon' ? WASD.WEAPONS : kind === 'armor' ? WASD.ARMOR.filter((a) => a.cat !== 'shield') : null;
    const out = { name, kind };
    if (table && s.stats) out.stats = (kind === 'weapon' ? cleanWeapon : cleanArmor)(s.stats, name);
    else if (table) out.base = oneOf(s.base, table.map((x) => x.id), `${name}: the ${kind} it is based on`);
    const { weight } = s;
    if (weight !== undefined && !(Number.isFinite(weight) && weight >= 0 && weight <= 9999)) fail(`${name}: the weight should be a number from 0 to 9999.`);
    if (s.charges && !isObject(s.charges)) fail(`${name}: the charges can’t be read.`);
    Object.assign(out, filled({
      text: text(s.text, `${name}: the description`, MAX.text, true),
      modifiers: kind === 'gear' ? [] : modifiersOf(s.modifiers, name), // only what you equip can change your numbers
      extra: kind === 'weapon' ? listOf(s.extra, `${name}: extra damage`, 3).map((d) => {
        if (!isObject(d)) fail(`${name}: the extra damage can’t be read.`);
        return { dice: diceOf(d.dice, `${name}: the extra damage`), type: oneOf(d.type, DAMAGE, `${name}: the extra damage type`) };
      }) : [],
      attunement: !!s.attunement, consumable: kind === 'gear' && !!s.consumable,
      charges: s.charges ? { max: int(s.charges.max, 1, 99, `${name}: the charges`), recharge: oneOf(s.charges.recharge, ['long', 'short', 'none'], `${name}: when charges come back`) } : null,
    }));
    if (weight !== undefined) out.weight = weight;
    return out;
  }

  /** The lists in a pack: how an entry is checked and what it is called. A subclass name counts within its class. */
  const KINDS = {
    subclasses: { one: 'subclass', many: 'subclasses', clean: cleanSubclass },
    spells: { one: 'spell', many: 'spells', clean: cleanSpell },
    feats: { one: 'feat', many: 'feats', clean: cleanFeat },
    backgrounds: { one: 'background', many: 'backgrounds', clean: cleanBackground },
    items: { one: 'item', many: 'items', clean: cleanItem },
  };
  const KIND_NAMES = Object.keys(KINDS);
  const entriesOf = (p) => KIND_NAMES.flatMap((k) => p[k]);
  const sameEntry = (a, b) => same(a.name, b.name) && a.class === b.class;

  function cleanPack(p) {
    const name = nameOf(p.name, 'The pack’s name');
    const out = { id: typeof p.id === 'string' && /^[A-Za-z0-9_-]{1,60}$/.test(p.id) ? p.id : newId(), name, on: p.on !== false };
    KIND_NAMES.forEach((k) => {
      const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
      out[k] = listOf(p[k], cap(KINDS[k].many), MAX[k]).map((s, i) => KINDS[k].clean(s, `${cap(KINDS[k].one)} ${i + 1}`));
      const twice = out[k].find((s, i) => out[k].findIndex((x) => sameEntry(x, s)) !== i);
      if (twice) fail(`${twice.name} is in the pack twice.`);
    });
    return out;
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
    if (!entriesOf(r.value).length) return { error: 'This pack is empty.' };
    return { pack: r.value };
  }

  // ---------- Saved packs ----------

  let packs = [];
  let unreadable = []; // saved packs this version can't open: kept as they are, never deleted
  let inUse = {};      // class -> the pack subclasses in use
  let itemsInUse = [];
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
    const names = (list) => (list || []).map((n) => (spellAt.get(slug(n)) || {}).name).filter(Boolean);

    /** Add the packs' entries of one kind to the SRD's, by name: { name: entry }. */
    const merge = (kind, srd, make) => {
      const out = { ...srd };
      const at = new Map(Object.keys(srd).map((n) => [slug(n), 'the free rules (SRD)']));
      on.forEach((p) => p[kind].forEach((s) => {
        if (at.has(slug(s.name))) { clashes.set(s, at.get(slug(s.name))); return; }
        at.set(slug(s.name), `the pack ${p.name}`);
        out[s.name] = { ...make(s), pack: p.name };
      }));
      return out;
    };
    const choicesOf = (s, groups) => Object.keys(s.pick || {}).map((k) => ({ group: groups[k], level: 1, count: s.pick[k] }));
    WASD.FEATS = merge('feats', SRD_FEATS, (s) => ({
      ...s, spells: names(s.spells), choices: choicesOf(s, FEAT_PICKS),
      prerequisiteText: [...Object.keys(s.prerequisite || {}).map((k) => `${WASD.rules.abilityName(k)} ${s.prerequisite[k]} or higher`), s.prerequisiteText].filter(Boolean).join('; '),
      resources: (s.resources || []).map((r) => ({ ...r, id: `feat-${slug(s.name)}-${slug(r.name)}` })),
    }));
    WASD.backgrounds = merge('backgrounds', SRD_BACKGROUNDS, (s) => ({ ...s, skills: s.skills || [], equipment: s.equipment || [], choices: choicesOf(s, BACKGROUND_PICKS) }));
    itemsInUse = Object.values(merge('items', {}, (s) => s)).sort((a, b) => a.name.localeCompare(b.name));

    // Spell names in a subclass or feat are matched to real spells. One that can't be found is left out (missingSpells).
    inUse = {};
    on.forEach((p) => p.subclasses.forEach((s) => {
      const srd = WASD.classData[s.class].subclass;
      const list = inUse[s.class] = inUse[s.class] || [];
      const other = list.find((x) => same(x.name, s.name));
      if (same(srd.name, s.name) || other) { clashes.set(s, other ? `the pack ${other.pack}` : 'the free rules (SRD)'); return; }
      const always = {};
      Object.keys(s.alwaysPrepared || {}).forEach((l) => { always[l] = names(s.alwaysPrepared[l]); });
      list.push({
        ...s, level: srd.level, title: srd.title, pack: p.name,
        alwaysPrepared: always, spellList: names(s.spellList),
        resources: (s.resources || []).map((r) => ({ ...r, id: `pack-${slug(s.class)}-${slug(s.name)}-${slug(r.name)}` })),
      });
    }));
  }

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

  /** The spell names in a subclass or feat that no spell in use has. */
  function missingSpells(s) {
    const have = new Set(WASD.spells.map((x) => slug(x.name)));
    return [...Object.values(s.alwaysPrepared || {}).flat(), ...(s.spellList || []), ...(s.spells || [])].filter((n) => !have.has(slug(n)));
  }

  /** Where a name is already used, for the forms ('' = free). Packs that are off count too. `except` is the entry being edited. */
  function takenBy(kind, name, className, except) {
    const srd = {
      subclasses: () => [WASD.classData[className].subclass.name], spells: () => SRD_SPELLS.map((s) => s.name), feats: () => Object.keys(SRD_FEATS),
      backgrounds: () => Object.keys(SRD_BACKGROUNDS), items: () => [...WASD.WEAPONS, ...WASD.ARMOR].map((x) => x.name),
    }[kind]();
    if (srd.some((n) => same(n, name))) return 'the free rules (SRD)';
    const p = packs.find((x) => x[kind].some((s) => s !== except && same(s.name, name) && (kind !== 'subclasses' || s.class === className)));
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
    items: () => itemsInUse,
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
