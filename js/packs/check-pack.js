/*
 * check-pack.js: the kinds of entry a content pack has (KINDS), and checking a whole pack or an imported file.
 */
(function (WASD) {
  'use strict';

  const { FORMAT, VERSION, MAX, SRD_CLASSES, SRD_RACES, same, newId, Problem, fail, isObject, listOf, nameOf, known, namesOf, cleanSubclass,
    cleanClassOption, cleanClass, cleanSpell, cleanFeat, cleanBackground, cleanItem, cleanRace, cleanSubrace, cleanCondition, cleanList } = WASD.packParts;

  /** The lists in a pack: how an entry is checked and what it is called. A subclass name counts within its class, a subrace's within its race. */
  const KINDS = {
    classes: { one: 'class', many: 'classes', clean: cleanClass },
    subclasses: { one: 'subclass', many: 'subclasses', clean: cleanSubclass },
    classOptions: { one: 'optional class feature', many: 'optional class features', clean: cleanClassOption },
    spells: { one: 'spell', many: 'spells', clean: cleanSpell },
    feats: { one: 'feat', many: 'feats', clean: cleanFeat },
    backgrounds: { one: 'background', many: 'backgrounds', clean: cleanBackground },
    items: { one: 'item', many: 'items', clean: cleanItem },
    races: { one: 'race', many: 'races', clean: cleanRace },
    subraces: { one: 'subrace', many: 'subraces', clean: cleanSubrace },
    lists: { one: 'option list', many: 'option lists', clean: cleanList },
    conditions: { one: 'condition', many: 'conditions', clean: cleanCondition },
  };
  const KIND_NAMES = Object.keys(KINDS);
  const entriesOf = (p) => KIND_NAMES.flatMap((k) => p[k]);
  const sameEntry = (a, b) => same(a.name, b.name) && a.class === b.class && same(a.race || '', b.race || '');

  function cleanPack(p) {
    const name = nameOf(p.name, 'The pack’s name');
    const out = { id: typeof p.id === 'string' && /^[A-Za-z0-9_-]{1,60}$/.test(p.id) ? p.id : newId(), name, on: p.on !== false };
    KIND_NAMES.forEach((k) => {
      const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
      out[k] = listOf(p[k], cap(KINDS[k].many), MAX[k]).map((s, i) => KINDS[k].clean(s, `${cap(KINDS[k].one)} ${i + 1}`));
      const twice = out[k].find((s, i) => out[k].findIndex((x) => sameEntry(x, s)) !== i);
      if (twice) fail(`${twice.name} is in the pack twice.`);
    });
    // Optional rules the pack turns on for every character while it is on (PACK_RULES).
    if (p.rules !== undefined && p.rules !== null) {
      if (!isObject(p.rules)) fail('The pack’s rules can’t be read.');
      Object.keys(p.rules).forEach((k) => { if (!(k in PACK_RULES)) fail(`“${String(k).slice(0, 30)}” isn’t a rule the app knows.`); });
      const rules = Object.fromEntries(Object.keys(PACK_RULES).filter((k) => p.rules[k] === true).map((k) => [k, true]));
      if (Object.keys(rules).length) out.rules = rules;
    }
    if (p.setting !== undefined && p.setting !== null) {
      const setting = cleanSetting(p.setting);
      if (Object.keys(setting).length) out.setting = setting;
    }
    return out;
  }
  /**
   * A campaign setting (SETTING in docs/content-pack-format.md): which of the free rules' classes and races New character and
   * Level Up offer (a pack's own always), each class's own spell list, more weapon proficiencies by class (weapon names,
   * the free rules' or a pack item's) and the setting's words for spellcasting. Only one setting counts: the first pack
   * that is on with one.
   */
  function cleanSetting(v) {
    if (!isObject(v)) fail('The pack’s setting can’t be read.');
    const out = {};
    if (v.classes !== undefined) out.classes = known(v.classes, Object.keys(SRD_CLASSES), 'The setting: a class of the free rules');
    if (v.races !== undefined) out.races = known(v.races, Object.keys(SRD_RACES), 'The setting: a race of the free rules');
    const byClass = (x, what, most, each) => {
      if (x === undefined || x === null) return {};
      if (!isObject(x)) fail(`The setting: ${what} can’t be read.`);
      const r = {};
      Object.keys(x).slice(0, 60).forEach((c) => { const n = nameOf(c, `The setting: a class for ${what}`); const list = namesOf(x[c], `The setting: ${what} for ${n}`, most).map(each || ((y) => y)); if (list.length) r[n] = list; });
      return r;
    };
    const lists = byClass(v.spellLists, 'spell lists', 600);
    if (Object.keys(lists).length) out.spellLists = lists;
    const weapons = byClass(v.weaponProfs, 'weapon proficiencies', 30);
    if (Object.keys(weapons).length) out.weaponProfs = weapons;
    if (v.words) out.words = true;
    return out;
  }
  /** Optional rules a pack can turn on, with what they let a player do (shown on the Content packs page). */
  const PACK_RULES = {
    moveRaceIncreases: 'Move race ability score increases: in New character, each increase from the race or subrace can go to another ability score (two increases never to the same one).',
  };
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

  Object.assign(WASD.packParts, { KINDS, KIND_NAMES, entriesOf, sameEntry, cleanPack, cleanSetting, PACK_RULES, attempt, check });
})(window.WASD);
