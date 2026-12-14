/*
 * pack-forms.js: the dialogs for content packs (js/packs/packs.js), in the step-by-step wizard (js/core/wizard.js).
 *   WASD.packForms.subclass({ opener, entry })           add a subclass, or edit `entry` (of an SRD class or a pack class)
 *   WASD.packForms.spell({ opener, entry })              add a spell, or edit `entry`
 *   WASD.packForms.entry                                 what every form needs: the pack, the name, saving
 *   WASD.packForms.subclassChoices(class, current, name) radios to choose a subclass, used by New character,
 *                                                        Level Up and Change subclass (Identity card)
 * A subclass is mostly text: features by level. On top of that the player can fill in what the app already
 * knows how to apply (proficiencies, skills, tools and languages and picks of them, critical range, limited uses, spell
 * lists, and spellcasting for a class that doesn't cast: js/packs/forms/pack-casting.js). Anything else stays text.
 */
(function (WASD) {
  'use strict';

  const { esc } = WASD;
  const { slug } = WASD;
  const K = WASD.packs;
  const ABILITIES = WASD.rules.ABILITIES;
  const ORD = ['Cantrip', '1st level', '2nd level', '3rd level', '4th level', '5th level', '6th level', '7th level', '8th level', '9th level'];
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const SKILLS = WASD.rules.SKILLS.map((x) => x.name);
  const COUNTS = (max) => [['0', 'None'], ...Array.from({ length: max }, (_, i) => [String(i + 1), String(i + 1)])];
  // The kinds of tools a subclass can let the player choose from (WASD.TOOLS in js/data/backgrounds.js).
  const TOOL_KINDS = [['', 'Any tool'], ['artisan', 'Artisan’s tools'], ['instruments', 'Musical instruments'], ['gaming', 'Gaming sets'], ['vehicles', 'Vehicles']];
  const PROFS = [['armor', 'light', 'Light armor'], ['armor', 'medium', 'Medium armor'], ['armor', 'heavy', 'Heavy armor'], ['armor', 'shield', 'Shields'],
    ['weapon', 'simple', 'Simple weapons'], ['weapon', 'martial', 'Martial weapons']];

  const { val, names, input, number, area, select, tick, group, toggle, onSelect, levelsFrom, badText, rowIds, addRow, rowActions, rows, filled, USES, usesValue, usesError, againValue, againFrom, againField, artificeValues, artificeFields, artificeError, artificeFrom, artificeText, listRows, listPicksFrom, addListPicks, listPickText } = WASD.formParts;
  const { parseValues, valuesText, columnRows, columnsError, columnUses, dieField, usesCountFrom, attackRows, addAttacks, attacksFrom, attackError, attackText, powerRows, addPowers, powersFrom, powerError, powerText, companionRows, addCompanions, companionsFrom, companionError, companionText, subBonusRows, addSubBonuses, subBonusesFrom, subBonusText, extraRows, addExtraDamage, extraDamageFrom, extraError, extraText, addSpeeds, speedFields, speedsFrom, speedError, speedText } = WASD.formParts;

  // ---------- Which pack it goes in ----------

  const packFields = (f) => (K.list().length
    ? select(f, 'packId', 'Pack', [...K.list().map((p) => [p.id, p.name + (p.on ? '' : ' (off)')]), ['new', 'A new pack']])
    : '') + (f.packId === 'new' ? input(f, 'packName', K.list().length ? 'Name of the new pack' : 'Pack name', { max: K.MAX.name, hint: 'A pack holds what you add, so you can turn it on and off or share it together.' }) : '');
  let lastPack = ''; // the pack something was last added to is suggested again
  const firstPack = () => ({ packId: (K.list().find((p) => p.id === lastPack) || K.list()[0] || { id: 'new' }).id, packName: K.list().length ? '' : 'My pack' });
  function packError(f) {
    if (f.packId !== 'new') return null;
    if (!slug(val(f, 'packName'))) return { message: 'Enter a name for the pack.', field: 'packName' };
    if (K.list().some((p) => K.same(p.name, val(f, 'packName')))) return { message: 'You already have a pack with this name.', field: 'packName' };
    return badText(f, ['packName']);
  }
  function nameError(f, kind, className, entry) {
    if (!slug(val(f, 'entryName'))) return { message: 'Enter a name.', field: 'entryName' };
    const taken = K.takenBy(kind, val(f, 'entryName'), className, entry);
    return taken ? { message: `${val(f, 'entryName')} is already in ${taken}. Use another name.`, field: 'entryName' } : badText(f, ['entryName']);
  }
  const SAVE_FAILED = 'This could not be saved: the browser’s storage is full or blocked.';

  /** Save a checked entry: replace the one being edited, or add it to its pack. Returns the pack's name, or '' when saving failed. */
  function store(kind, f, value, entry) {
    const was = entry && { name: entry.name, used: !K.clashOf(entry) };
    const at = entry && K.list().map((p, i) => [i, p[kind].indexOf(entry)]).find(([, i]) => i >= 0);
    let packName = '';
    const done = K.change((packs) => {
      let p;
      if (at) { p = packs[at[0]]; p[kind][at[1]] = value; } else {
        p = packs.find((x) => x.id === f.packId);
        if (!p) { p = { id: K.newId(), name: val(f, 'packName').replace(/\s+/g, ' '), on: true }; packs.push(p); }
        p[kind] = (p[kind] || []).concat(value);
        lastPack = p.id;
      }
      packName = p.name;
      // A list's new name is followed by what lets you choose from it.
      if (kind === 'lists' && was && was.name !== value.name) {
        packs.flatMap((x) => [...(x.subclasses || []), ...(x.feats || []), ...(x.races || []), ...(x.subraces || [])])
          .forEach((s) => (s.listPicks || []).forEach((x) => { if (K.same(x.list, was.name)) x.list = value.name; }));
        packs.flatMap((x) => x.lists || []).forEach((s) => { if (s.addsTo && K.same(s.addsTo, was.name)) s.addsTo = value.name; }); // and the lists that add to it
        packs.flatMap((x) => (x.lists || []).flatMap((l) => l.options || [])).forEach((o) => (o.listPicks || []).forEach((x) => { if (K.same(x.list, was.name)) x.list = value.name; }));
      }
      // A class's new name is followed by its subclasses, the spells made for it and the classes that choose from its list.
      if (kind === 'classes' && was && was.name !== value.name) {
        const swap = (n) => (n === was.name ? value.name : n);
        packs.flatMap((x) => [...(x.subclasses || []), ...(x.classOptions || [])]).forEach((s) => { if (s.class === was.name) s.class = value.name; });
        packs.flatMap((x) => x.spells || []).forEach((s) => { if (Array.isArray(s.classes)) s.classes = s.classes.map(swap); });
        packs.flatMap((x) => [...(x.classes || []), ...(x.subclasses || [])]).forEach((s) => { if (s.casting && s.casting.lists) s.casting.lists = s.casting.lists.map(swap); });
        packs.flatMap((x) => (x.lists || []).flatMap((l) => l.options || [])).forEach((o) => { if (o.cantrips) o.cantrips.from = swap(o.cantrips.from); });
        packs.flatMap((x) => x.feats || []).forEach((s) => { if (s.spellClass) s.spellClass = swap(s.spellClass); });
        packs.flatMap((x) => x.subclasses || []).forEach((s) => { if (s.spellLists) s.spellLists = s.spellLists.map(swap); if (s.cantripClass) s.cantripClass = swap(s.cantripClass); });
      }
      // A subclass's new name is followed by the optional class features made only for it.
      if (kind === 'subclasses' && was && was.name !== value.name) {
        packs.flatMap((x) => x.classOptions || []).forEach((s) => { if (s.subclass && s.class === value.class && K.same(s.subclass, was.name)) s.subclass = value.name; });
      }
      // A race's new name is followed by the subraces that belong to it.
      if (kind === 'races' && was && was.name !== value.name) packs.flatMap((x) => x.subraces || []).forEach((s) => { if (K.same(s.race, was.name)) s.race = value.name; });
      // A race's or subrace's new name is followed by the feats that need it.
      if ((kind === 'races' || kind === 'subraces') && was && was.name !== value.name) {
        packs.flatMap((x) => x.feats || []).forEach((s) => { if (s.prerequisiteRace) s.prerequisiteRace = s.prerequisiteRace.map((n) => (K.same(n, was.name) ? value.name : n)); });
      }
      // A feat's new name is followed by the feats that need it.
      if (kind === 'feats' && was && was.name !== value.name) {
        packs.flatMap((x) => x.feats || []).forEach((s) => { if (s.prerequisiteFeats) s.prerequisiteFeats = s.prerequisiteFeats.map((n) => (K.same(n, was.name) ? value.name : n)); });
      }
      // A spell's new name is followed in the subclasses, feats and races that list it.
      if (kind === 'spells' && was && was.name !== value.name) {
        const swap = (n) => (K.same(n, was.name) ? value.name : n);
        packs.flatMap((x) => x.feats || []).forEach((s) => { if (s.spells) s.spells = s.spells.map(swap); });
        packs.flatMap((x) => x.classes || []).forEach((s) => { if (s.casting && s.casting.spells) s.casting.spells = s.casting.spells.map(swap); });
        packs.flatMap((x) => x.subclasses || []).forEach((s) => {
          if (s.spellList) s.spellList = s.spellList.map(swap);
          if (s.casting && s.casting.spells) s.casting.spells = s.casting.spells.map(swap);
          Object.keys(s.alwaysPrepared || {}).forEach((l) => { s.alwaysPrepared[l] = s.alwaysPrepared[l].map(swap); });
        });
        packs.flatMap((x) => x.classOptions || []).forEach((s) => { if (s.spellList) s.spellList = s.spellList.map(swap); });
        packs.flatMap((x) => [...(x.races || []), ...(x.subraces || []), ...(x.classOptions || [])]).forEach((s) => {
          if (s.cantrips) s.cantrips = s.cantrips.map(swap);
          Object.keys(s.spellsAt || {}).forEach((l) => { s.spellsAt[l] = s.spellsAt[l].map(swap); });
        });
      }
    });
    if (!done) return '';
    if (was && was.used && was.name !== value.name) {
      WASD.renameContent(kind, was.name, value.name, value.class || value.race);
      WASD.rederive();
    }
    return packName;
  }

  // ---------- Subclass ----------

  const CLASSES = () => Object.keys(WASD.classData).filter((c) => WASD.classData[c].subclass);
  const spellNamed = (n) => WASD.spells.find((s) => K.same(s.name, n));
  /** A class's data, or {} for a pack class whose pack is off (its subclasses can still be edited). */
  const classInfo = (cls) => (Object.prototype.hasOwnProperty.call(WASD.classData, cls) ? WASD.classData[cls] : {});
  /** The class level its subclass comes at (1 when the class isn't known). */
  const subLevel = (cls) => (classInfo(cls).subclass || { level: 1 }).level;

  /** The levels at which the class's SRD subclass gives features: where any subclass of that class does. None for a pack class. */
  const usualLevels = (cls) => Object.keys((classInfo(cls).subclass || {}).features || {}).map(Number);

  function subclassFields(s) {
    const f = { className: s.class, entryName: s.name, blurb: s.blurb || '', startedFor: s.class, crit: s.critOn ? String(s.critOn.roll) : '20', critFrom: String((s.critOn || { level: subLevel(s.class) }).level) };
    Object.keys(s.features).forEach((l) => s.features[l].forEach((x) => addRow(f, 'feature', { level: l, name: x.name, text: x.summary })));
    (s.armorProf || []).forEach((x) => { f[`prof-armor-${x}`] = true; });
    (s.weaponProf || []).forEach((x) => { f[`prof-weapon-${x}`] = true; });
    f.weaponNames = (s.weaponProf || []).map((id) => WASD.WEAPONS.find((w) => w.id === id)).filter(Boolean).map((w) => w.name).join(', ');
    f.saveAbility = s.save ? s.save.ability : '';
    f.saveLevel = s.save ? String(s.save.level) : String(subLevel(s.class));
    ((s.save && s.save.instead) || []).forEach((k) => { f[`save-instead-${k}`] = true; });
    (s.spellLists || []).forEach((c) => { f[`class-list-${slug(c)}`] = true; });
    f.savedLists = (s.spellLists || []).slice();
    f.cantripsFrom = (s.cantripsFrom || []).join(', ');
    (s.columns || []).forEach((c) => addRow(f, 'col', { label: c.label, values: valuesText(c.values) }));
    (s.resources || []).forEach((r) => addRow(f, 'uses', { name: r.name, from: String(r.from), count: usesValue(r), die: r.die || '', rest: r.recharge, again: againValue(r), shortRegain: r.shortRegain ? String(r.shortRegain) : '',
      shortIfEmpty: !!r.shortIfEmpty, longRestTo: typeof r.longRestTo === 'number' ? String(r.longRestTo) : '' }));
    Object.keys(s.alwaysPrepared || {}).forEach((l) => addRow(f, 'always', { level: l, names: s.alwaysPrepared[l].join(', ') }));
    f.spellList = (s.spellList || []).join(', ');
    addListPicks(f, s.listPicks);
    addAttacks(f, s.attacks);
    addPowers(f, s.powers);
    const w = s.wildShape || {};
    Object.assign(f, { wildCr: valuesText(w.cr || {}), wildBonus: !!w.bonusAction, wildHeal: w.heal || '', wildElementals: w.elementals ? String(w.elementals) : '' });
    addCompanions(f, s.companions);
    addSubBonuses(f, s.modifiers);
    addExtraDamage(f, s.extraDamage);
    addSpeeds(f, s.speeds);
    f.kindTitle = s.kinds ? s.kinds.title : '';
    f.kindLevel = String(s.kinds ? s.kinds.level : subLevel(s.class));
    ((s.kinds && s.kinds.options) || []).forEach((k) => {
      const parts = Object.keys(k.features || {}).flatMap((l) => k.features[l].map((x) => ({ level: l, ...x }))).slice(0, KIND_PARTS);
      const sp = {};
      addSpeeds(sp, k.speeds);
      addRow(f, 'kind', { ...sp, name: k.name, summary: k.summary || '', always: Object.values(k.alwaysPrepared || {}).flat().join(', '), extra: (k.spellList || []).join(', '),
        ...Object.fromEntries(parts.flatMap((x, i) => [[`p${i + 1}level`, String(x.level)], [`p${i + 1}name`, x.name], [`p${i + 1}text`, x.summary]])) });
    });
    (s.skills || []).forEach((x) => { f[`sub-skill-${slug(x)}`] = true; });
    (s.skillsFrom || []).forEach((x) => { f[`sub-from-${slug(x)}`] = true; });
    Object.assign(f, { toolNames: (s.tools || []).join(', '), languageNames: (s.languages || []).join(', '), skillExpertise: !!s.skillExpertise, toolKind: s.toolKind || '', cantripClass: s.cantripClass || '', cantripAbility: s.cantripAbility || '' });
    Object.keys(s.pick || {}).forEach((k) => { f[`pick-${k}`] = String(s.pick[k]); });
    Object.keys(s.pickLater || {}).forEach((k) => { f[`later-${k}`] = valuesText(s.pickLater[k]); });
    ((s.weaponFilter || {}).without || []).forEach((x) => { f[`wf-without-${x}`] = true; });
    f.wfAlso = ((s.weaponFilter || {}).also || []).map((x) => (WASD.WEAPONS.find((w) => w.id === x) || { name: x }).name).join(', ');
    return { ...f, ...artificeValues(s), ...WASD.castingForm.fields(s.casting) };
  }
  /** Start the Features and Spells steps for a class: one empty group per level its subclasses usually get something. */
  function startFor(f) {
    if (f.startedFor === f.className) return;
    const lo = subLevel(f.className);
    const typed = rowIds(f, 'feature').some((n) => val(f, `feature${n}-name`) || val(f, `feature${n}-text`));
    if (!typed) {
      f.feature = [];
      (usualLevels(f.className).length ? usualLevels(f.className) : [lo]).forEach((l) => addRow(f, 'feature', { level: String(l) }));
    }
    ['feature', 'always', 'lp'].forEach((key) => rowIds(f, key).forEach((n) => { if (Number(f[`${key}${n}-level`]) < lo) f[`${key}${n}-level`] = String(lo); }));
    rowIds(f, 'uses').forEach((n) => { if (Number(f[`uses${n}-from`]) < lo) f[`uses${n}-from`] = String(lo); });
    ['atk', 'pow', 'cmp', 'xd', 'sb'].forEach((key) => rowIds(f, key).forEach((n) => { if (Number(f[`${key}${n}-level`]) < lo) f[`${key}${n}-level`] = String(lo); }));
    ['attunedSaves', 'magicLevel'].forEach((k) => { if (f[k] && Number(f[k]) < lo) f[k] = String(lo); });
    if (!rowIds(f, 'always').some((n) => val(f, `always${n}-names`))) {
      f.always = [];
      Object.keys((classInfo(f.className).subclass || {}).alwaysPrepared || {}).forEach((l) => addRow(f, 'always', { level: l }));
    }
    f.critFrom = String(lo);
    if (!(Number(f.castFrom) >= lo)) f.castFrom = String(lo);
    if (!(Number(f.kindLevel) >= lo)) f.kindLevel = String(lo);
    f.startedFor = f.className;
  }
  const ABILITY_KEYS = WASD.rules.ABILITIES.map((a) => a.key);
  const abilityWord = (k) => WASD.rules.abilityName(k);
  /** Weapon ids: from names typed in the form, or (with list) the ids in a saved proficiency list. */
  const weaponIds = (typed, list) => (list ? list.filter((x) => WASD.WEAPONS.some((w) => w.id === x)) : names(typed).map((n) => (WASD.WEAPONS.find((w) => K.same(w.name, n)) || {}).id).filter(Boolean));
  /** The classes whose whole spell list a subclass can add (not its own; one saved is kept even if its pack is off). */
  const listClasses = (f) => [...new Set([...Object.keys(WASD.classData).filter((c) => WASD.classData[c].casting), ...(f.savedLists || [])])].filter((c) => c !== f.className);
  // ---------- Kinds: one the player picks, each with features and spells (a patron's element) ----------

  const KIND_PARTS = 3;
  /** The kinds from the form; spells only when the subclass can cast. Always prepared spells come at the kind's level. */
  function kindsFrom(f, casts) {
    const options = filled(f, 'kind', 'name').map((n) => {
      const p = `kind${n}-`;
      const features = {};
      for (let i = 1; i <= KIND_PARTS; i++) {
        if (!val(f, `${p}p${i}name`)) continue;
        const l = f[`${p}p${i}level`] || f.kindLevel;
        (features[l] = features[l] || []).push({ name: val(f, `${p}p${i}name`), summary: val(f, `${p}p${i}text`) });
      }
      return {
        name: val(f, `${p}name`), summary: val(f, `${p}summary`), features, speeds: speedsFrom(f, { from: Number(f.kindLevel) || subLevel(f.className), p }),
        ...(casts && names(f[`${p}always`]).length ? { alwaysPrepared: { [f.kindLevel]: realNames(f[`${p}always`]) } } : {}),
        ...(casts && names(f[`${p}extra`]).length ? { spellList: realNames(f[`${p}extra`]) } : {}),
      };
    });
    return options.length && val(f, 'kindTitle') ? { kinds: { title: val(f, 'kindTitle'), level: Number(f.kindLevel) || subLevel(f.className), options } } : {};
  }
  function kindsError(f) {
    const named = filled(f, 'kind', 'name');
    if (!named.length) return null;
    if (!val(f, 'kindTitle')) return { message: 'Say what the kinds are called, for example: Patron’s element.', field: 'kindTitle' };
    if (named.length < 2) return { message: 'Add at least two kinds to choose from.', field: 'kind-add' };
    for (const n of rowIds(f, 'kind')) {
      const p = `kind${n}-`;
      for (let i = 1; i <= KIND_PARTS; i++) if (val(f, `${p}p${i}name`) && !val(f, `${p}p${i}text`)) return { message: `Write what ${val(f, `${p}p${i}name`)} does.`, field: `${p}p${i}text` };
      const e = speedError(f, p) || spellError(f, `${p}always`) || spellError(f, `${p}extra`) || badText(f, [`${p}name`, `${p}summary`, ...[1, 2, 3].flatMap((i) => [`${p}p${i}name`, `${p}p${i}text`])]);
      if (e) return e;
    }
    return badText(f, ['kindTitle']);
  }
  /** Can the subclass have spell lists: its class casts, or it brings spellcasting. */
  const castsWith = (f) => !!classInfo(f.className).casting || !!f.castType;
  /** The form's answers as a pack entry (checked by K.checkSubclass before it is saved). */
  /** What a Druid subclass changes about Wild Shape (WILD SHAPE in docs/content-pack-format.md). */
  const isDruid = (f) => K.same(f.className || '', 'Druid');
  const wildFields = (f) => (!isDruid(f) ? '' : group('Wild Shape (optional)', input(f, 'wildCr', 'Highest challenge by druid level', { max: 100, hint: 'For example: 2: 1, 6: 2, 9: 3. Leave empty for the usual limits.' })
    + tick(f, 'wildBonus', 'Taking a form is a bonus action')
    + input(f, 'wildHeal', 'A spell slot heals the form by', { max: 6, hint: 'Dice for each level of the slot, for example: 1d8. Leave empty for none.' })
    + select(f, 'wildElementals', 'Elementals, for 2 uses', [['', 'No'], ...levelsFrom(subLevel('Druid')).map(([n, t]) => [n, `From ${t.toLowerCase()}`])], { narrow: true })));
  const wildCrOf = (f) => Object.fromEntries(Object.entries(parseValues(f.wildCr).values || {}).map(([l, v]) => [l, Number(v)]));
  function wildError(f) {
    if (!isDruid(f)) return null;
    const bad = (val(f, 'wildCr') && parseValues(f.wildCr).error) || Object.values(wildCrOf(f)).some((v) => !Number.isInteger(v) || v < 1 || v > 8);
    if (bad) return { message: 'Enter the highest challenge by druid level like 2: 1, 6: 2. The challenge is from 1 to 8.', field: 'wildCr' };
    if (val(f, 'wildHeal') && !/^[1-9]\d?d(4|6|8|10|12|20)$/i.test(val(f, 'wildHeal'))) return { message: 'Enter the dice a spell slot heals like 1d8, or leave it empty.', field: 'wildHeal' };
    return null;
  }
  const wildFrom = (f) => {
    const w = { ...(val(f, 'wildCr') ? { cr: wildCrOf(f) } : {}), ...(f.wildBonus ? { bonusAction: true } : {}), ...(val(f, 'wildHeal') ? { heal: val(f, 'wildHeal').toLowerCase() } : {}), ...(f.wildElementals ? { elementals: Number(f.wildElementals) } : {}) };
    return isDruid(f) && Object.keys(w).length ? { wildShape: w } : {};
  };
  const wildText = (w) => (!w ? [] : [
    w.cr ? `Wild Shape into beasts of a higher challenge (${Object.keys(w.cr).map((l) => `${w.cr[l]} from level ${l}`).join(', ')})` : '', w.bonusAction ? 'Wild Shape as a bonus action' : '',
    w.heal ? `a spell slot heals ${w.heal} for each of its levels in Wild Shape` : '', w.elementals ? `Wild Shape into an elemental from level ${w.elementals}, for 2 uses` : '',
  ]);
  function subclassFrom(f) {
    const casts = castsWith(f);
    const features = {};
    filled(f, 'feature', 'name').forEach((n) => { const l = f[`feature${n}-level`]; (features[l] = features[l] || []).push({ name: val(f, `feature${n}-name`), summary: val(f, `feature${n}-text`) }); });
    const always = {};
    if (casts) filled(f, 'always', 'names').forEach((n) => { const l = f[`always${n}-level`]; always[l] = [...(always[l] || []), ...realNames(f[`always${n}-names`])]; });
    return {
      class: f.className, name: val(f, 'entryName'), blurb: val(f, 'blurb'), features,
      armorProf: PROFS.filter(([k, v]) => k === 'armor' && f[`prof-armor-${v}`]).map(([, v]) => v),
      weaponProf: [...PROFS.filter(([k, v]) => k === 'weapon' && f[`prof-weapon-${v}`]).map(([, v]) => v), ...weaponIds(f.weaponNames)],
      ...(f.saveAbility ? { save: { ability: f.saveAbility, level: Number(f.saveLevel) || subLevel(f.className), instead: ABILITY_KEYS.filter((k) => k !== f.saveAbility && f[`save-instead-${k}`]) } } : {}),
      ...(f.crit !== '20' ? { critOn: { level: Number(f.critFrom), roll: Number(f.crit) } } : {}),
      columns: filled(f, 'col', 'label').map((n) => ({ label: val(f, `col${n}-label`), values: parseValues(f[`col${n}-values`]).values || {} })),
      resources: filled(f, 'uses', 'name').map((n) => ({ name: val(f, `uses${n}-name`), from: Number(f[`uses${n}-from`]), ...usesCountFrom(f, `uses${n}-`), recharge: f[`uses${n}-rest`], ...againFrom(f[`uses${n}-again`]),
        ...(f[`uses${n}-rest`] === 'long' && Number(f[`uses${n}-shortRegain`]) ? { shortRegain: Number(f[`uses${n}-shortRegain`]), ...(f[`uses${n}-shortIfEmpty`] ? { shortIfEmpty: true } : {}) } : {}),
        ...(f[`uses${n}-rest`] === 'long' && f[`uses${n}-longRestTo`] !== '' && f[`uses${n}-longRestTo`] !== undefined ? { longRestTo: Number(f[`uses${n}-longRestTo`]) } : {}) })),
      alwaysPrepared: always,
      spellList: casts ? realNames(f.spellList) : [],
      spellLists: casts ? listClasses(f).filter((c) => f[`class-list-${slug(c)}`]) : [],
      listPicks: listPicksFrom(f, true),
      attacks: attacksFrom(f),
      powers: powersFrom(f),
      ...wildFrom(f),
      companions: companionsFrom(f),
      modifiers: subBonusesFrom(f),
      extraDamage: extraDamageFrom(f),
      speeds: speedsFrom(f, { from: subLevel(f.className) }),
      ...kindsFrom(f, casts),
      casting: classInfo(f.className).casting ? null : WASD.castingForm.from(f),
      ...subPicksFrom(f, casts),
      ...artificeFrom(f, subLevel(f.className)),
    };
  }
  /** The skills, tools and languages step's answers. Cantrips only when the subclass can cast. */
  function subPicksFrom(f, casts) {
    const count = (k) => Number(f[`pick-${k}`]) || 0;
    // Cantrips: with the class's spellcasting, or (a class that doesn't cast) with an ability of their own.
    const ownAbility = !casts && f.cantripAbility;
    const pick = Object.fromEntries(PICK_KINDS.filter((k) => count(k) && (k !== 'cantrips' || casts || ownAbility)).map((k) => [k, count(k)]));
    const later = Object.fromEntries(Object.keys(pick).filter((k) => val(f, `later-${k}`)).map((k) => [k, Object.fromEntries(Object.entries(parseValues(f[`later-${k}`]).values || {}).map(([l, v]) => [l, Number(v)]))]));
    const without = WEAPON_PROPS.filter((x) => f[`wf-without-${x}`]);
    const also = weaponIds(f.wfAlso);
    return {
      ...(Object.keys(later).length ? { pickLater: later } : {}),
      ...(pick.weapons && (without.length || also.length) ? { weaponFilter: { ...(without.length ? { without } : {}), ...(also.length ? { also } : {}) } } : {}),
      skills: SKILLS.filter((n) => f[`sub-skill-${slug(n)}`]), tools: names(f.toolNames), languages: names(f.languageNames), pick,
      ...(pick.skills || pick.skillOrLanguage ? { skillsFrom: SKILLS.filter((n) => f[`sub-from-${slug(n)}`]) } : {}),
      ...(pick.skills && f.skillExpertise ? { skillExpertise: true } : {}),
      ...(pick.tools && f.toolKind ? { toolKind: f.toolKind } : {}),
      ...(pick.cantrips && f.cantripClass && !names(f.cantripsFrom).length ? { cantripClass: f.cantripClass } : {}),
      ...(pick.cantrips && names(f.cantripsFrom).length ? { cantripsFrom: realNames(f.cantripsFrom) } : {}),
      ...(pick.cantrips && ownAbility ? { cantripAbility: f.cantripAbility } : {}),
    };
  }
  const many = (n, one, more) => `${n} ${n === 1 ? one : more || `${one}s`}`;
  /** The subclass's skills, tools and languages, in words. */
  function subPickText(s) {
    const p = s.pick || {};
    const kind = (TOOL_KINDS.find(([k]) => k && k === s.toolKind) || [])[1];
    return [
      (s.skills || []).length ? `proficiency in ${WASD.listNames(s.skills)}` : '',
      (s.tools || []).length ? `proficiency with ${WASD.listNames(s.tools)}` : '',
      (s.languages || []).length ? `the ${s.languages.length === 1 ? 'language' : 'languages'} ${WASD.listNames(s.languages)}` : '',
      p.skills ? `${many(p.skills, 'skill')} of the player’s choice${(s.skillsFrom || []).length ? ` from ${WASD.listNames(s.skillsFrom)}` : ''}${s.skillExpertise ? ', with expertise' : ''}` : '',
      p.languages ? `${many(p.languages, 'language')} of the player’s choice` : '',
      p.tools ? `${many(p.tools, 'tool')} of the player’s choice${kind ? ` (${kind.toLowerCase()})` : ''}` : '',
      p.skillOrLanguage ? `${many(p.skillOrLanguage, 'skill or language', 'skills or languages')} of the player’s choice${!p.skills && (s.skillsFrom || []).length ? ` (skills from ${WASD.listNames(s.skillsFrom)})` : ''}` : '',
      p.weapons ? `${many(p.weapons, 'weapon')} of the player’s choice${s.weaponFilter && (s.weaponFilter.without || []).length ? `, without the ${WASD.listNames(s.weaponFilter.without, 'or')} property` : ''}${s.weaponFilter && (s.weaponFilter.also || []).length ? ` (and ${WASD.listNames(s.weaponFilter.also)})` : ''}` : '',
      ...Object.keys(s.pickLater || {}).map((k) => `more ${k === 'skillOrLanguage' ? 'skills or languages' : k} at level ${WASD.listNames(Object.keys(s.pickLater[k]).map((l) => `${l} (${s.pickLater[k][l]})`))}`),
      p.cantrips ? `${many(p.cantrips, 'cantrip')} of the player’s choice ${(s.cantripsFrom || []).length ? `from ${WASD.listNames(s.cantripsFrom, 'or')}` : `from the ${(s.cantripClass || s.class).toLowerCase()} list`}` : '',
    ].filter(Boolean);
  }
  /** What the app applies by itself for a subclass, in words. */
  function appliedText(s) {
    const n = Object.values(s.alwaysPrepared || {}).flat().length;
    const prof = PROFS.filter(([k, v]) => ((k === 'armor' ? s.armorProf : s.weaponProf) || []).includes(v)).map(([, , label]) => label.toLowerCase());
    return [
      prof.length ? `proficiency with ${WASD.listNames(prof)}` : '',
      weaponIds(null, s.weaponProf).length ? `proficiency with ${WASD.listNames(weaponIds(null, s.weaponProf).map((id) => WASD.WEAPONS.find((w) => w.id === id).name.toLowerCase()))}` : '',
      s.save ? `${abilityWord(s.save.ability)} saving throws from level ${s.save.level}${(s.save.instead || []).length ? ` (or, if they already have them, ${WASD.listNames(s.save.instead.map(abilityWord), 'or')})` : ''}` : '',
      (s.spellLists || []).length ? `the whole ${WASD.listNames(s.spellLists, 'and')} spell ${s.spellLists.length === 1 ? 'list' : 'lists'} to choose from` : '',
      (s.columns || []).length ? `a table with ${WASD.listNames(s.columns.map((c) => c.label))} on the Features card` : '',
      s.critOn ? `critical hits on ${s.critOn.roll} to 20 from level ${s.critOn.level}` : '',
      ...(s.resources || []).map((r) => `${r.name} (uses on the Combat card${typeof r.longRestTo === 'number' ? `, ${r.longRestTo} after a long rest` : ''}${r.shortRegain ? `, ${r.shortRegain} back after a short rest${r.shortIfEmpty ? ' with none left' : ''}` : ''}${r.again ? `, used again by spending ${WASD.rules.againWords(r.again)}` : ''})`),
      n ? `${n} always prepared ${n === 1 ? 'spell' : 'spells'}` : '',
      (s.spellList || []).length ? `${s.spellList.length} more ${s.spellList.length === 1 ? 'spell' : 'spells'} to choose from` : '',
      ...listPickText(s.listPicks, subLevel(s.class)),
      ...attackText(s.attacks, subLevel(s.class)),
      ...powerText(s.powers, subLevel(s.class)),
      ...wildText(s.wildShape),
      ...companionText(s.companions, subLevel(s.class)),
      ...subBonusText(s.modifiers, subLevel(s.class)),
      ...extraText(s.extraDamage, subLevel(s.class)),
      ...speedText(s.speeds, subLevel(s.class)),
      s.kinds ? `a choice of ${s.kinds.title.toLowerCase()} at level ${s.kinds.level}: ${WASD.listNames(s.kinds.options.map((k) => k.name), 'or')}, each with its own features${s.kinds.options.some((k) => k.alwaysPrepared || k.spellList) ? ' and spells' : ''}` : '',
      ...subPickText(s),
      ...artificeText(s),
      WASD.castingForm.words(s.casting),
    ].filter(Boolean);
  }

  /** The first spell name in a list field that isn't a spell, as a wizard error. */
  const spellError = (f, id) => {
    const wrong = names(f[id]).find((n) => !spellNamed(n));
    return wrong ? { message: `“${wrong}” isn’t a spell the app knows. Check the spelling, or add the spell to a pack that is on first.`, field: id } : null;
  };
  const realNames = (s) => names(s).map((x) => (spellNamed(x) || { name: x }).name);

  const PICK_KINDS = ['skills', 'skillOrLanguage', 'languages', 'tools', 'weapons', 'cantrips'];
  const PICK_WORDS = { skills: 'skills', skillOrLanguage: 'skills or languages', languages: 'languages', tools: 'tools', weapons: 'weapons', cantrips: 'cantrips' };
  const WEAPON_PROPS = ['ammunition', 'finesse', 'heavy', 'light', 'loading', 'reach', 'special', 'thrown', 'two-handed', 'versatile'];
  /** The subclass's skills, tools and languages, and the player's picks of them (on the Rules step). */
  function skillFields(f, lo) {
    const n = (k) => Number(f[`pick-${k}`]) || 0;
    const boxes = (prefix, legend, hint) => `<fieldset class="choices form-group skill-picks"><legend>${esc(legend)}</legend>${hint ? `<p class="hint">${esc(hint)}</p>` : ''}${SKILLS.map((x) => tick(f, `${prefix}-${slug(x)}`, x)).join('')}</fieldset>`;
    return `
      <h3>Skills, tools and languages</h3>
      <p class="hint">These come at ${esc(f.className)} level ${lo}, with the subclass. The player chooses in New character or Level Up, or later on the Features card.</p>
      ${boxes('sub-skill', 'Skills it gives')}
      ${input(f, 'toolNames', 'Tools it gives', { max: 400, hint: 'Names with commas between them, for example: Disguise kit, Poisoner’s kit.' })}
      ${input(f, 'languageNames', 'Languages it gives', { max: 400, hint: 'Names with commas between them.' })}
      ${group('The player chooses', select(f, 'pick-skills', 'Skills', COUNTS(4), { narrow: true })
        + select(f, 'pick-skillOrLanguage', 'A skill or a language', COUNTS(4), { narrow: true, hint: 'Each pick can be either, like “one skill, or one language”.' })
        + (n('skills') || n('skillOrLanguage') ? boxes('sub-from', 'Only from these skills', 'Tick none for any skill.') : '')
        + (n('skills') ? tick(f, 'skillExpertise', 'The chosen skills also get expertise (double proficiency bonus)') : '')
        + select(f, 'pick-languages', 'Languages', COUNTS(4), { narrow: true }) + select(f, 'pick-tools', 'Tools', COUNTS(4), { narrow: true })
        + (n('tools') ? select(f, 'toolKind', 'Tools to choose from', TOOL_KINDS, { narrow: true }) : '')
        + select(f, 'pick-weapons', 'Weapons', COUNTS(4), { narrow: true, hint: 'Proficiency with weapons of the player’s choice. One the class already knows can be chosen too.' })
        + (n('weapons') ? `<fieldset class="choices form-group"><legend>Leave out weapons that are (optional)</legend>${WEAPON_PROPS.map((x) => tick(f, `wf-without-${x}`, x)).join('')}</fieldset>`
          + input(f, 'wfAlso', 'But allow these weapons (optional)', { max: 300, hint: 'Weapon names with commas between them, for example: Longbow.' }) : '')
        + (castsWith(f) ? '' : select(f, 'pick-cantrips', 'Cantrips', COUNTS(4), { narrow: true, hint: `${f.className}s don’t cast spells, so the cantrips need a spellcasting ability of their own.` })
          + (n('cantrips') ? select(f, 'cantripAbility', 'Their spellcasting ability', [['', 'Choose'], ...ABILITY_KEYS.map((k) => [k, abilityWord(k)])], { narrow: true })
            + input(f, 'cantripsFrom', 'The cantrips to choose from', { max: 400, hint: 'Cantrip names with commas between them, for example: Druidcraft, Prestidigitation.' }) : ''))
        + PICK_KINDS.filter((k) => n(k) && k !== 'cantrips').map((k) => input(f, `later-${k}`, `More ${PICK_WORDS[k]} at later levels (optional)`, { max: 100, hint: `The ${f.className} level, a colon and how many more, for example: 6: 1, 11: 1.` })).join(''))}`;
  }
  function skillError(f, lo) {
    if (!castsWith(f) && Number(f['pick-cantrips'])) {
      if (!f.cantripAbility) return { message: 'Choose the cantrips’ spellcasting ability.', field: 'cantripAbility' };
      const notCantrip = names(f.cantripsFrom).find((x) => !spellNamed(x) || spellNamed(x).level > 0);
      if (notCantrip) return { message: `${notCantrip} isn’t a cantrip the app knows.`, field: 'cantripsFrom' };
      if (!names(f.cantripsFrom).length) return { message: 'Type the cantrips to choose from.', field: 'cantripsFrom' };
      if (names(f.cantripsFrom).length < Number(f['pick-cantrips'])) return { message: `Type at least ${f['pick-cantrips']} cantrips, or leave the list empty.`, field: 'cantripsFrom' };
    }
    const bad = badText(f, ['toolNames', 'languageNames', 'wfAlso']);
    if (bad) return bad;
    const wrong = names(f.wfAlso).find((x) => !WASD.WEAPONS.some((w) => K.same(w.name, x)));
    if (wrong) return { message: `“${wrong}” isn’t a weapon the app knows. Check the spelling.`, field: 'wfAlso' };
    for (const k of PICK_KINDS.filter((x) => Number(f[`pick-${x}`]) && val(f, `later-${x}`))) {
      const r = parseValues(f[`later-${k}`]);
      if (r.error) return { message: r.error.replace('1: d4', '6: 1'), field: `later-${k}` };
      const badL = Object.entries(r.values).find(([l, v]) => Number(l) <= lo || !/^\d+$/.test(v) || Number(v) < 1 || Number(v) > 10);
      if (badL) return { message: `More ${PICK_WORDS[k]}: use levels after ${lo}, each with a number from 1 to 10.`, field: `later-${k}` };
    }
    const want = Number(f['pick-skills']) || 0;
    const from = SKILLS.filter((x) => f[`sub-from-${slug(x)}`]);
    return want && from.length && from.length < want ? { message: `Tick at least ${want} skills to choose from, or none for any skill.`, field: `sub-from-${slug(SKILLS.find((x) => !from.includes(x)))}` } : null;
  }

  function subclassForm({ opener, entry }) {
    const lo = (f) => subLevel(f.className);
    WASD.wizard.open({
      title: entry ? `Edit ${entry.name}` : 'Add a subclass',
      finishLabel: 'Save subclass',
      opener,
      initial: entry ? subclassFields(entry) : { ...firstPack(), className: '', entryName: '', blurb: '', crit: '20', critFrom: '1', spellList: '', ...WASD.castingForm.fields(null) },
      steps: [
        {
          title: 'Name and class',
          rerenderOnChange: onSelect,
          render: ({ fields: f }) => `
            ${entry ? `<p>A ${esc(f.className)} subclass. Characters that have it are updated when you save.</p>` : packFields(f)
              + select(f, 'className', 'Class', [['', 'Choose'], ...CLASSES().map((c) => [c, `${c} (${WASD.classData[c].subclass.title}, level ${WASD.classData[c].subclass.level})`])])}
            ${input(f, 'entryName', 'Subclass name', { max: K.MAX.name })}
            ${input(f, 'blurb', 'Short description (optional)', { max: 300, hint: 'Shown when you choose a subclass.' })}`,
          validate({ fields: f }) {
            const e = (!entry && packError(f)) || (!f.className && { message: 'Choose a class.', field: 'className' }) || nameError(f, 'subclasses', f.className, entry) || badText(f, ['blurb']);
            if (e) return e;
            startFor(f);
            return null;
          },
        },
        {
          title: 'Features',
          actions: rowActions,
          render: ({ fields: f }) => `
            <p>${usualLevels(f.className).length ? `${esc(f.className)} subclasses usually give something at levels ${esc(WASD.listNames(usualLevels(f.className).map(String)))}. ` : `Add a feature for each ${esc(f.className)} level the subclass gives one. `}Groups you leave empty are skipped.</p>
            ${rows(f, 'feature', 'Feature', 'level', { level: String(lo(f)) }, (p) => select(f, `${p}level`, `${f.className} level`, levelsFrom(lo(f)), { narrow: true })
              + input(f, `${p}name`, 'Name', { max: K.MAX.name }) + area(f, `${p}text`, 'What it does'))}`,
          validate({ fields: f }) {
            for (const n of rowIds(f, 'feature')) {
              const p = `feature${n}-`;
              if (val(f, `${p}text`) && !slug(val(f, `${p}name`))) return { message: 'Give this feature a name.', field: `${p}name` };
              if (val(f, `${p}name`) && !val(f, `${p}text`)) return { message: `Write what ${val(f, `${p}name`)} does.`, field: `${p}text` };
              const bad = badText(f, [`${p}name`, `${p}text`]);
              if (bad) return bad;
            }
            return filled(f, 'feature', 'name').length ? null : { message: 'Add at least one feature.', field: rowIds(f, 'feature').length ? `feature${f.feature[0]}-name` : 'feature-add' };
          },
        },
        {
          title: 'Subclass table (optional)',
          actions: rowActions,
          render: ({ fields: f }) => `
            <p>Numbers that change with the ${esc(f.className)} level, like a die that grows or a number of uses, such as superiority dice. They are shown on the Features card and in Level Up, and limited uses can count from them.</p>
            ${columnRows(f, `${f.className} level`, 'Superiority dice')}`,
          validate: ({ fields: f }) => columnsError(f),
        },
        {
          title: 'Rules the app applies (optional)',
          rerenderOnChange: onSelect,
          actions: rowActions,
          render: ({ fields: f }) => `
            <p>The app can do these for you. Skip what your subclass doesn’t have. Everything else stays as text on the Features card.</p>
            ${group('Proficiencies it gives', PROFS.map(([k, v, label]) => tick(f, `prof-${k}-${v}`, label)).join('')
              + input(f, 'weaponNames', 'Specific weapons (optional)', { max: 400, hint: 'Weapon names with commas between them, for example: Scimitar.' }) + '<p class="hint">Skills, tools and languages are further down.</p>')}
            ${group('Saving throw (optional)', select(f, 'saveAbility', 'Proficiency in saving throws of', [['', 'None'], ...WASD.rules.ABILITIES.map((a) => [a.key, a.name])], { narrow: true })
              + (f.saveAbility ? select(f, 'saveLevel', 'From level', levelsFrom(lo(f)), { narrow: true })
                + `<fieldset class="choices form-group"><legend>If the character already has it, they choose one of these instead (optional)</legend>${WASD.rules.ABILITIES.filter((a) => a.key !== f.saveAbility).map((a) => tick(f, `save-instead-${a.key}`, a.name)).join('')}</fieldset>` : ''))}
            ${select(f, 'crit', 'Weapon attacks are critical hits on', [['20', '20 (normal)'], ['19', '19 or 20'], ['18', '18 to 20']])}
            ${f.crit !== '20' ? select(f, 'critFrom', 'From level', levelsFrom(lo(f)), { narrow: true }) : ''}
            <h3>Limited uses</h3>
            <p class="hint">For features you can use a number of times before a rest. They get a counter on the Combat card. A number of uses that grows can come from a column of the subclass table.</p>
            ${rows(f, 'uses', 'Limited use', 'name', { from: String(lo(f)), count: '1', rest: 'long' }, (p) => input(f, `${p}name`, 'Name', { max: K.MAX.name })
              + select(f, `${p}from`, 'From level', levelsFrom(lo(f)), { narrow: true }) + select(f, `${p}count`, 'How many uses', [...columnUses(f), ...USES]) + dieField(f, p)
              + select(f, `${p}rest`, 'Uses come back after', [['long', 'A long rest'], ['short', 'A short or long rest']])
              + (f[`${p}rest`] === 'long' ? select(f, `${p}shortRegain`, 'A short rest gives back', [['', 'Nothing'], ...[1, 2, 3, 4].map((x) => [String(x), `${x} ${x === 1 ? 'use' : 'uses'}`])], { narrow: true })
                + (Number(f[`${p}shortRegain`]) ? tick(f, `${p}shortIfEmpty`, 'Only when none are left') : '')
                + select(f, `${p}longRestTo`, 'After a long rest', [['', 'All the uses'], ...[0, 1, 2, 3].map((x) => [String(x), `${x} ${x === 1 ? 'use' : 'uses'}`])], { narrow: true, hint: 'For a counter that a long rest resets to a number, and that you gain more of in play (Regain on the Combat card).' }) : '') + againField(f, p))}
            ${listRows(f, { from: lo(f), unit: `${f.className} level` })}
            ${attackRows(f, { from: lo(f), unit: `${f.className} level` })}
            ${powerRows(f, { from: lo(f), unit: `${f.className} level` })}
            ${wildFields(f)}
            ${subBonusRows(f, { from: lo(f), unit: `${f.className} level` })}
            ${extraRows(f, { from: lo(f), unit: `${f.className} level` })}
            ${speedFields(f, { from: lo(f), unit: `${f.className} level` })}
            ${companionRows(f, { from: lo(f), unit: `${f.className} level` })}
            ${artificeFields(f, lo(f), `${f.className} level`)}
            ${skillFields(f, lo(f))}`,
          validate: ({ fields: f }) => {
            const wrong = names(f.weaponNames).find((n) => !WASD.WEAPONS.some((w) => K.same(w.name, n)));
            if (wrong) return { message: `“${wrong}” isn’t a weapon the app knows. Check the spelling (the weapon tables are on the Equipment card).`, field: 'weaponNames' };
            return badText(f, ['weaponNames']) || usesError(f) || attackError(f) || powerError(f) || wildError(f) || extraError(f) || speedError(f) || companionError(f) || artificeError(f, lo(f)) || skillError(f, lo(f));
          },
        },
        {
          title: 'Kinds to choose from (optional)',
          rerenderOnChange: onSelect,
          actions: rowActions,
          render: ({ fields: f }) => `
            <p>Some subclasses let the player choose a kind, like an element or a place, and each kind brings its own features and spells. Skip this if yours doesn’t.</p>
            ${input(f, 'kindTitle', 'What the kinds are called', { max: 60, hint: 'For example: Patron’s element.' })}
            ${select(f, 'kindLevel', 'Chosen at', levelsFrom(lo(f)), { narrow: true })}
            ${rows(f, 'kind', 'Kind', 'name', {}, (p) => input(f, `${p}name`, 'Name', { max: K.MAX.name }) + input(f, `${p}summary`, 'In short (optional)', { max: 200 })
              + [1, 2, 3].map((i) => select(f, `${p}p${i}level`, `Feature ${i}: ${f.className} level`, levelsFrom(Number(f.kindLevel) || lo(f)), { narrow: true })
                + input(f, `${p}p${i}name`, `Feature ${i}: name (optional)`, { max: K.MAX.name }) + area(f, `${p}p${i}text`, `Feature ${i}: what it does`, { rows: 2 })).join('')
              + (castsWith(f) ? input(f, `${p}always`, 'Spells always prepared (optional)', { max: 400, hint: `Names with commas between them, from ${f.className} level ${f.kindLevel || lo(f)}.` })
                + input(f, `${p}extra`, 'Spells added to the list (optional)', { max: 1000 }) : '')
              + speedFields(f, { from: Number(f.kindLevel) || lo(f), unit: `${f.className} level`, p }))}`,
          validate: ({ fields: f }) => kindsError(f),
        },
        {
          title: 'Spellcasting (optional)',
          when: ({ fields: f }) => !!f.className && !classInfo(f.className).casting,
          rerenderOnChange: onSelect,
          actions: rowActions,
          render: ({ fields: f }) => `
            <p>${esc(f.className)}s don’t cast spells. A subclass can bring spellcasting, like a fighter who learns spells. Skip this if yours doesn’t.</p>
            ${WASD.castingForm.render(f, { lo: lo(f), unit: `${f.className} level`, lists: true })}
            ${f.castType && f.castType !== 'pact' ? WASD.castingForm.slotTable(WASD.castingForm.from(f), `${f.className} level`) : ''}`,
          validate: ({ fields: f }) => WASD.castingForm.error(f),
        },
        {
          title: 'Spells (optional)',
          when: ({ fields: f }) => !!f.className && castsWith(f),
          rerenderOnChange: onSelect,
          actions: rowActions,
          render: ({ fields: f }) => `
            <p>Type spell names with commas between them, for example: Bless, Cure Wounds.</p>
            <h3>Always prepared or known</h3>
            <p class="hint">These come by themselves at a class level and don’t count against the limit, like a Cleric’s domain spells.</p>
            ${rows(f, 'always', 'Spell group', 'level', { level: String(lo(f)) }, (p) => select(f, `${p}level`, `From ${f.className} level`, levelsFrom(lo(f)), { narrow: true }) + input(f, `${p}names`, 'Spells', { max: 400 }))}
            <h3>More spells to choose from</h3>
            ${area(f, 'spellList', `Spells added to the ${f.className} list`, { rows: 2, max: 3000, hint: 'These can be chosen like the class’s own spells, like a Warlock patron’s expanded list.' })}
            ${listClasses(f).length ? `<fieldset class="choices form-group"><legend>Whole spell lists added (optional)</legend><p class="hint">Every spell on these classes’ lists can be chosen as a ${esc(f.className)} spell.</p>${listClasses(f).map((c) => tick(f, `class-list-${slug(c)}`, c)).join('')}</fieldset>` : ''}
            <h3>Cantrips the player chooses</h3>
            ${select(f, 'pick-cantrips', 'Cantrips', COUNTS(4), { narrow: true, hint: `Chosen at ${f.className} level ${lo(f)}. They use the class’s spellcasting ability and don’t count against its cantrips known.` })}
            ${Number(f['pick-cantrips']) ? select(f, 'cantripClass', 'From the spell list of', [['', `${f.className} (its own)`], ...Object.keys(WASD.classData).filter((c) => c !== f.className).map((c) => [c, c])], { narrow: true })
              + input(f, 'cantripsFrom', 'Or only these cantrips (optional)', { max: 400, hint: 'Cantrip names with commas between them, from any list. For example: Light, Message.' }) : ''}`,
          validate({ fields: f }) {
            const e = [...rowIds(f, 'always').map((n) => `always${n}-names`), 'spellList', ...(Number(f['pick-cantrips']) ? ['cantripsFrom'] : [])].reduce((x, id) => x || spellError(f, id), null);
            if (e) return e;
            const only = Number(f['pick-cantrips']) ? names(f.cantripsFrom) : [];
            if (only.length && only.length < Number(f['pick-cantrips'])) return { message: `Type at least ${f['pick-cantrips']} cantrips, or leave the list empty.`, field: 'cantripsFrom' };
            const notCantrip = only.find((n) => (spellNamed(n) || {}).level > 0);
            if (notCantrip) return { message: `${notCantrip} isn’t a cantrip.`, field: 'cantripsFrom' };
            // Spellcasting it brings needs spells to choose from: a class's list checked on the step before, or spells typed here.
            const c = !classInfo(f.className).casting && WASD.castingForm.from(f);
            const any = c && ((c.lists || []).length || (c.spells || []).length || names(f.spellList).length);
            return c && !any ? { message: `Its spellcasting has no spells to choose from. Type spells under More spells to choose from, or go back and check a spell list on the Spellcasting step.`, field: 'spellList' } : null;
          },
        },
        {
          title: 'Review',
          render({ fields: f }) {
            const s = subclassFrom(f);
            const applied = appliedText(s);
            return `
              <dl class="pair-list review-list">
                <div><dt>Subclass</dt><dd>${esc(s.name)} (${esc(s.class)})</dd></div>
                ${Object.keys(s.features).map((l) => `<div><dt>Level ${l}</dt><dd>${esc(s.features[l].map((x) => x.name).join(', '))}</dd></div>`).join('')}
                <div><dt>The app applies</dt><dd>${applied.length ? esc(cap(applied.join('; '))) : 'Nothing: the features are text'}</dd></div>
              </dl>
              ${WASD.castingForm.slotTable(s.casting, `${s.class} level`)}
              <p class="hint">To use it, pick it in Level Up at ${esc(s.class)} level ${lo(f)}${lo(f) === 1 ? ' or in New character' : ''}. A character that is already past that level can switch with Change subclass on the Identity card.</p>`;
          },
          validate({ fields: f }) { const r = K.checkSubclass(subclassFrom(f)); return r.error ? { message: r.error } : null; },
        },
      ],
      onFinish({ fields: f }) {
        const { value } = K.checkSubclass(subclassFrom(f));
        const pack = store('subclasses', f, value, entry);
        WASD.announce(pack ? `${value.name} saved in ${pack}.` : SAVE_FAILED);
      },
      onCancel() { WASD.announce(entry ? `${entry.name} not changed.` : 'No subclass added.'); },
    });
  }

  // ---------- Spell ----------

  function spellFields(s) {
    const r = s.roll || {};
    const d = (r.damage || [])[0] || {};
    const f = {
      entryName: s.name, spellLevel: String(s.level), school: s.school, ritual: s.ritual, concentration: s.concentration,
      castingTime: s.castingTime, range: s.range, components: s.components, duration: s.duration, spellText: s.text.join('\n\n'), higher: s.higher || '',
      attack: r.attack || '', save: r.save || '', damageDice: d.dice || '', damageType: d.type || 'fire', damageMod: !!d.addMod,
      healDice: (r.heal || {}).dice || '', healMod: !!(r.heal || {}).addMod, upcast: r.upcast || '', cantripScale: !!r.cantripScale,
    };
    s.classes.forEach((c) => { f[`for-${slug(c)}`] = true; });
    return f;
  }
  function spellFrom(f, entry) {
    const level = Number(f.spellLevel);
    const old = (entry && entry.roll) || {};
    // Parts of an imported spell the form doesn't show (a second damage type, a flat bonus) are kept.
    const damage = val(f, 'damageDice') ? [{ ...((old.damage || [])[0] || {}), dice: val(f, 'damageDice'), type: f.damageType, addMod: !!f.damageMod }, ...(old.damage || []).slice(1)] : [];
    const heal = val(f, 'healDice') ? { ...(old.heal || {}), dice: val(f, 'healDice'), addMod: !!f.healMod } : null;
    const duration = val(f, 'duration');
    const unknown = entry ? entry.classes.filter((c) => !WASD.classData[c]) : [];
    return {
      name: val(f, 'entryName'), level, school: f.school, ritual: !!f.ritual, concentration: !!f.concentration,
      castingTime: val(f, 'castingTime'), range: val(f, 'range'), components: val(f, 'components'),
      duration: f.concentration && !/^concentration/i.test(duration) ? `Concentration, ${duration.charAt(0).toLowerCase()}${duration.slice(1)}` : duration,
      classes: [...Object.keys(WASD.classData).filter((c) => f[`for-${slug(c)}`]), ...unknown],
      text: val(f, 'spellText').split(/\n\s*\n/), higher: level ? val(f, 'higher') : '',
      roll: { attack: f.attack, save: f.save, damage, heal, upcast: level ? val(f, 'upcast') : '', upcastEvery: level && val(f, 'upcast') ? old.upcastEvery : undefined, cantripScale: !level && !!f.cantripScale, note: old.note },
    };
  }

  function spellForm({ opener, entry }) {
    const DICE = /^([1-9]\d?)d(4|6|8|10|12|20)$/i;
    WASD.wizard.open({
      title: entry ? `Edit ${entry.name}` : 'Add a spell',
      finishLabel: 'Save spell',
      opener,
      initial: entry ? spellFields(entry) : {
        ...firstPack(), entryName: '', spellLevel: '1', school: 'evocation', castingTime: '1 action', range: '', components: 'V, S', duration: 'Instantaneous',
        spellText: '', higher: '', attack: '', save: '', damageDice: '', damageType: 'fire', healDice: '', upcast: '',
      },
      steps: [
        {
          title: 'Name and classes',
          rerenderOnChange: (el) => el.id === 'packId',
          actions: { toggle },
          render: ({ fields: f }) => `
            ${entry ? '' : packFields(f)}
            ${input(f, 'entryName', 'Spell name', { max: K.MAX.name })}
            ${select(f, 'spellLevel', 'Spell level', ORD.map((x, i) => [i, x]), { narrow: true })}
            ${select(f, 'school', 'School', K.SCHOOLS.map((x) => [x, cap(x)]), { narrow: true })}
            ${group('Classes that can choose it', Object.keys(WASD.classData).filter((c) => WASD.classData[c].casting).map((c) => tick(f, `for-${slug(c)}`, c)).join(''))}
            ${tick(f, 'concentration', 'Needs concentration')}
            ${tick(f, 'ritual', 'Can be cast as a ritual')}`,
          validate({ fields: f }) {
            const e = (!entry && packError(f)) || nameError(f, 'spells', '', entry);
            if (e) return e;
            if (/[,;]/.test(f.entryName)) return { message: 'Leave commas out of the name: they separate spells in a list.', field: 'entryName' };
            return spellFrom(f, entry).classes.length ? null : { message: 'Choose at least one class.', field: 'for-bard' };
          },
        },
        {
          title: 'Casting and text',
          render: ({ fields: f }) => `
            ${input(f, 'castingTime', 'Casting time')}
            ${input(f, 'range', 'Range', { hint: 'For example: 60 feet, Touch or Self.' })}
            ${input(f, 'components', 'Components', { max: 400 })}
            ${input(f, 'duration', 'Duration')}
            ${area(f, 'spellText', 'What the spell does', { rows: 6, hint: 'Leave an empty line between paragraphs.' })}
            ${Number(f.spellLevel) ? area(f, 'higher', 'At higher levels (optional)', { rows: 2, max: 2000 }) : ''}`,
          validate({ fields: f }) {
            const need = [['castingTime', 'the casting time'], ['range', 'the range'], ['components', 'the components'], ['duration', 'the duration'], ['spellText', 'what the spell does']].find(([id]) => !val(f, id));
            return need ? { message: `Enter ${need[1]}.`, field: need[0] } : badText(f, ['castingTime', 'range', 'components', 'duration', 'spellText', 'higher']);
          },
        },
        {
          title: 'Rolls (optional)',
          actions: { toggle },
          render: ({ fields: f }) => `
            <p>Fill these in and Cast rolls them for you. Leave them empty for a spell without rolls.</p>
            ${select(f, 'attack', 'Spell attack', [['', 'None'], ['melee', 'Melee spell attack'], ['ranged', 'Ranged spell attack']], { narrow: true })}
            ${select(f, 'save', 'Saving throw', [['', 'None'], ...ABILITIES.map((a) => [a.key, a.name])], { narrow: true })}
            ${input(f, 'damageDice', 'Damage dice', { max: 6, narrow: true, hint: 'For example 3d6.' })}
            ${select(f, 'damageType', 'Damage type', K.DAMAGE.map((x) => [x, cap(x)]), { narrow: true })}
            ${tick(f, 'damageMod', 'Add your spellcasting modifier to the damage')}
            ${input(f, 'healDice', 'Healing dice', { max: 6, narrow: true, hint: 'For example 1d8.' })}
            ${tick(f, 'healMod', 'Add your spellcasting modifier to the healing')}
            ${Number(f.spellLevel) ? input(f, 'upcast', 'Extra dice for each higher slot level', { max: 6, narrow: true, hint: 'For example 1d6. The same kind of die as above.' })
              : tick(f, 'cantripScale', 'More dice at character levels 5, 11 and 17')}`,
          validate({ fields: f }) {
            const ids = ['damageDice', 'healDice', ...(Number(f.spellLevel) ? ['upcast'] : [])];
            const wrong = ids.find((id) => val(f, id) && !DICE.test(val(f, id)));
            if (wrong) return { message: 'Write dice like 2d6 (d4, d6, d8, d10, d12 or d20).', field: wrong };
            const r = K.checkSpell(spellFrom(f, entry));
            return r.error ? { message: r.error, field: val(f, 'upcast') ? 'upcast' : 'attack' } : null;
          },
        },
        {
          title: 'Review',
          render({ fields: f }) {
            const { value: s } = K.checkSpell(spellFrom(f, entry));
            const r = s.roll || {};
            const rolls = [r.attack && `${r.attack} spell attack`, r.save && `${WASD.rules.abilityName(r.save)} save`,
              ...(r.damage || []).map((d) => `${d.dice} ${d.type} damage${d.addMod ? ' + your modifier' : ''}`), r.heal && `${r.heal.dice} healing${r.heal.addMod ? ' + your modifier' : ''}`,
              r.upcast && `+${r.upcast} for each higher slot level`, r.cantripScale && 'more dice at levels 5, 11 and 17'].filter(Boolean);
            return `<p><strong>${esc(s.name)}</strong><br>${esc(WASD.spellPicker.facts(s))}</p>${WASD.spellPicker.details(s)}
              <p>Cast rolls: ${esc(rolls.join(', ') || 'nothing')}.</p>
              <p class="hint">To use it, choose it in Level Up, New character or Change spells on the Spellcasting card.</p>`;
          },
        },
      ],
      onFinish({ fields: f }) {
        const { value } = K.checkSpell(spellFrom(f, entry));
        const pack = store('spells', f, value, entry);
        WASD.announce(pack ? `${value.name} saved in ${pack}.` : SAVE_FAILED);
      },
      onCancel() { WASD.announce(entry ? `${entry.name} not changed.` : 'No spell added.'); },
    });
  }

  // ---------- Choosing a subclass ----------

  function subclassChoices(className, current, name) {
    const list = WASD.subclassesFor(className);
    return `
      <fieldset class="choices">
        <legend>Choose your ${esc(list[0].title)}</legend>
        ${list.map((s) => {
          const id = `${name}-${slug(s.name)}`;
          const first = s.features[s.level] || Object.values(s.features)[0] || [];
          return `
        <div class="choice choice--card">
          <input type="radio" name="${name}" id="${id}" value="${esc(s.name)}"${current === s.name ? ' checked' : ''} aria-describedby="${id}-desc">
          <label for="${id}"><strong>${esc(s.name)}</strong>
            <span class="choice__desc" id="${id}-desc">${esc(`${s.pack ? `From your pack ${s.pack}.` : 'From the free rules (SRD).'} ${s.blurb || `Starts with: ${first.map((x) => x.name).join(', ')}.`}`)}</span></label>
        </div>`;
        }).join('')}
      </fieldset>`;
  }
  /** The id of the first radio, for an error message's focus. */
  const firstChoice = (className, name) => `${name}-${slug(WASD.subclassesFor(className)[0].name)}`;
  /** Does this pick need a dragon ancestor (a Sorcerer's Draconic Bloodline)? */
  const wantsDragon = (className, subclass) => !!((WASD.classData[className] || {}).start || {}).dragonAncestor && subclass === WASD.classData[className].subclass.name;
  const dragonField = (f) => `
      <div class="race-options"><div class="field">
        <label for="dragonAncestor">Dragon ancestor (Draconic Bloodline)</label>
        <select class="input" id="dragonAncestor" name="dragonAncestor"><option value="">Choose</option>${WASD.raceData.Dragonborn.ancestry
          .map((a) => `<option value="${a.id}"${f.dragonAncestor === a.id ? ' selected' : ''}>${esc(`${a.name}: ${a.type}`)}</option>`).join('')}</select>
      </div></div>`;

  // "Change subclass" on the Identity card, e.g. after adding a pack for a character that already has the SRD's.
  WASD.actions['change-subclass'] = (el) => {
    const { cls } = el.dataset;
    const ch = WASD.character;
    const mine = ch.identity.classes.find((c) => c.name === cls);
    const now = WASD.subclassOf(cls, mine.subclass);
    WASD.wizard.open({
      title: `Change subclass: ${ch.identity.name}, ${cls} ${mine.level}`,
      finishLabel: 'Save subclass',
      opener: el,
      initial: { newSubclass: now ? now.name : '' },
      steps: [{
        title: WASD.classData[cls].subclass.title,
        rerenderOnChange: true,
        render: ({ fields: f }) => `
          ${subclassChoices(cls, f.newSubclass, 'newSubclass')}
          ${wantsDragon(cls, f.newSubclass) && f.newSubclass !== mine.subclass ? dragonField(f) : ''}
          <p class="hint">The features of ${esc(mine.subclass || 'your old subclass')} are replaced by the new ones up to level ${mine.level}. Your spells, skills and gear stay as they are, so check them afterwards.</p>`,
        validate({ fields: f }) {
          if (!f.newSubclass) return { message: 'Choose a subclass.', field: firstChoice(cls, 'newSubclass') };
          return wantsDragon(cls, f.newSubclass) && f.newSubclass !== mine.subclass && !f.dragonAncestor ? { message: 'Choose your dragon ancestor.', field: 'dragonAncestor' } : null;
        },
      }],
      onFinish({ fields: f }) {
        if (f.newSubclass === mine.subclass) { WASD.announce('Subclass not changed.'); return; }
        WASD.updateCharacter((raw) => WASD.changeSubclass(raw, cls, f.newSubclass, f.dragonAncestor));
        const hp = WASD.character.combat.hp;
        WASD.announce(`${ch.identity.name} is now ${f.newSubclass}.${hp.max !== ch.combat.hp.max ? ` Max HP ${hp.max}.` : ''}`);
      },
      onCancel() { WASD.announce('Subclass not changed.'); },
    });
  };

  /** A note for characters whose subclass, feat or background isn't in the app or a pack that is on ('' when there is nothing to say). */
  const missingNote = (ch) => [
    ...ch.identity.classes.filter((c) => c.classMissing).map((c) => [c.name, 'The features you already had are still listed, but you can’t level up in it until then.']),
    ...ch.identity.classes.filter((c) => c.missing).map((c) => [c.subclass, 'The features you already had are still listed.']),
    ...ch.feats.filter((x) => x.missing).map((x) => [x.name, 'Its text is still listed on the Feats tab.']),
    ...(ch.identity.backgroundMissing ? [[ch.identity.background, 'Its skills and feature are missing until then.']] : []),
    ...(ch.identity.raceMissing ? [[ch.identity.raceMissing, 'Its ability scores, speed and traits stay as they were saved; its other rules are missing until then.']] : []),
  ].map(([name, rest]) => `
      <p class="callout">${WASD.icon('warning')} <strong>${esc(name)}</strong> isn’t in a content pack that is on, so the app can’t apply it. ${rest}
        Turn the pack on or import it on the <a href="#/content">Content packs page</a>.</p>`).join('');

  WASD.packForms = {
    subclass: subclassForm, spell: spellForm, subclassChoices, firstChoice, wantsDragon, dragonField, missingNote, appliedText, SAVE_FAILED, PROFS,
    entry: { packFields, firstPack, packError, nameError, store, spellError, realNames },
  };
})(window.WASD);
