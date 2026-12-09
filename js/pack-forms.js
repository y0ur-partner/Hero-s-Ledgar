/*
 * pack-forms.js: the dialogs for content packs (js/packs.js), in the step-by-step wizard (js/wizard.js).
 *   WASD.packForms.subclass({ opener, packId, entry })   add a subclass, or edit `entry`
 *   WASD.packForms.spell({ opener, packId, entry })      add a spell, or edit `entry`
 *   WASD.packForms.subclassChoices(class, current, name) radios to choose a subclass, used by New character,
 *                                                        Level Up and Change subclass (Identity card)
 * A subclass is mostly text: features by level. On top of that the player can fill in what the app already
 * knows how to apply (proficiencies, critical range, limited uses, spell lists). Anything else stays text.
 */
(function (WASD) {
  'use strict';

  const { esc } = WASD;
  const { slug } = WASD;
  const K = WASD.packs;
  const ABILITIES = WASD.rules.ABILITIES;
  const ORD = ['Cantrip', '1st level', '2nd level', '3rd level', '4th level', '5th level', '6th level', '7th level', '8th level', '9th level'];
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const PROFS = [['armor', 'light', 'Light armor'], ['armor', 'medium', 'Medium armor'], ['armor', 'heavy', 'Heavy armor'], ['armor', 'shield', 'Shields'],
    ['weapon', 'simple', 'Simple weapons'], ['weapon', 'martial', 'Martial weapons']];

  // ---------- Form parts. A field's id is also its name in state.fields. ----------

  const val = (f, id) => String(f[id] ?? '').trim();
  function input(f, id, label, { hint, max, narrow } = {}) {
    return `
      <div class="field${narrow ? ' field--narrow' : ''}">
        <label for="${id}">${esc(label)}</label>
        <input class="input" type="text" id="${id}" name="${id}" maxlength="${max || K.MAX.line}" autocomplete="off" value="${esc(f[id] ?? '')}"${hint ? ` aria-describedby="${id}-hint"` : ''}>
        ${hint ? `<p class="hint" id="${id}-hint">${esc(hint)}</p>` : ''}
      </div>`;
  }
  function area(f, id, label, { hint, rows, max } = {}) {
    return `
      <div class="field">
        <label for="${id}">${esc(label)}</label>
        <textarea class="input" id="${id}" name="${id}" rows="${rows || 3}" maxlength="${max || K.MAX.text}"${hint ? ` aria-describedby="${id}-hint"` : ''}>${esc(f[id] ?? '')}</textarea>
        ${hint ? `<p class="hint" id="${id}-hint">${esc(hint)}</p>` : ''}
      </div>`;
  }
  /** options: [[value, label]] */
  function select(f, id, label, options, { hint, narrow } = {}) {
    return `
      <div class="field${narrow ? ' field--narrow' : ''}">
        <label for="${id}">${esc(label)}</label>
        <select class="input" id="${id}" name="${id}"${hint ? ` aria-describedby="${id}-hint"` : ''}>${options
          .map(([v, text]) => `<option value="${esc(v)}"${String(f[id] ?? '') === String(v) ? ' selected' : ''}>${esc(text)}</option>`).join('')}</select>
        ${hint ? `<p class="hint" id="${id}-hint">${esc(hint)}</p>` : ''}
      </div>`;
  }
  const tick = (f, id, label) => `
      <div class="choice choice--inline">
        <input type="checkbox" id="${id}" data-wiz-action="toggle"${f[id] ? ' checked' : ''}>
        <label for="${id}">${esc(label)}</label>
      </div>`;
  const group = (legend, html) => `<fieldset class="choices form-group"><legend>${esc(legend)}</legend>${html}</fieldset>`;
  const toggle = (state, el) => { state.fields[el.id] = !state.fields[el.id]; };
  const onSelect = (el) => el.tagName === 'SELECT' || el.type === 'radio'; // redraw for these, not while leaving a text field
  const levelsFrom = (lo) => Array.from({ length: 21 - lo }, (_, i) => [lo + i, `Level ${lo + i}`]);

  /** The first of these fields with a character that can't be used, as a wizard error. */
  const badText = (f, ids) => {
    const id = ids.find((x) => K.BAD.test(f[x] || ''));
    return id ? { message: 'Please leave out the characters < > and `.', field: id } : null;
  };

  /*
   * Groups of fields that can be added and removed (features, limited uses, spell rows).
   * f[key] lists the numbers of the groups shown; a field in group 3 is called `${key}3-name`.
   */
  const rowIds = (f, key) => f[key] || [];
  function addRow(f, key, values) {
    f[`${key}Next`] = (f[`${key}Next`] || 0) + 1;
    const n = f[`${key}Next`];
    f[key] = [...rowIds(f, key), n];
    Object.keys(values || {}).forEach((k) => { f[`${key}${n}-${k}`] = values[k]; });
    return n;
  }
  const rowActions = {
    toggle,
    addRow(state, el) {
      const { key, first, what } = el.dataset;
      const n = addRow(state.fields, key, JSON.parse(el.dataset.values || '{}'));
      state.focus = `${key}${n}-${first}`;
      return `${what} ${rowIds(state.fields, key).length} added.`;
    },
    removeRow(state, el) {
      const { key, what } = el.dataset;
      state.fields[key] = rowIds(state.fields, key).filter((n) => n !== Number(el.dataset.row));
      state.focus = `${key}-add`;
      return `${what} removed.`;
    },
  };
  /** what: "Feature"; draw(prefix): the fields of one group; first: the field that gets focus in a new one. */
  function rows(f, key, what, first, values, draw) {
    const list = rowIds(f, key);
    return `${list.map((n, i) => group(`${what} ${i + 1}`, `${draw(`${key}${n}-`)}
        <button type="button" class="btn btn--small" id="${key}${n}-remove" data-wiz-action="removeRow" data-key="${key}" data-row="${n}" data-what="${esc(`${what} ${i + 1}`)}">Remove ${esc(what.toLowerCase())} ${i + 1}</button>`)).join('')}
      <div class="button-row"><button type="button" class="btn" id="${key}-add" data-wiz-action="addRow" data-key="${key}" data-first="${first}" data-what="${esc(what)}" data-values="${esc(JSON.stringify(values))}">Add ${list.length ? 'another' : 'a'} ${esc(what.toLowerCase())}</button></div>`;
  }

  // ---------- Which pack it goes in ----------

  const packFields = (f) => (K.list().length
    ? select(f, 'packId', 'Pack', [...K.list().map((p) => [p.id, p.name + (p.on ? '' : ' (off)')]), ['new', 'A new pack']])
    : '') + (f.packId === 'new' ? input(f, 'packName', K.list().length ? 'Name of the new pack' : 'Pack name', { max: K.MAX.name, hint: 'A pack holds subclasses and spells, so you can turn them on and off or share them together.' }) : '');
  const firstPack = (packId) => ({ packId: packId || (K.list()[0] || { id: 'new' }).id, packName: K.list().length ? '' : 'My pack' });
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
        if (!p) { p = { id: K.newId(), name: val(f, 'packName').replace(/\s+/g, ' '), on: true, subclasses: [], spells: [] }; packs.push(p); }
        p[kind].push(value);
      }
      packName = p.name;
      // A spell's new name is followed in the subclasses that list it.
      if (kind === 'spells' && was && was.name !== value.name) {
        const swap = (n) => (K.same(n, was.name) ? value.name : n);
        packs.flatMap((x) => x.subclasses).forEach((s) => {
          if (s.spellList) s.spellList = s.spellList.map(swap);
          Object.keys(s.alwaysPrepared || {}).forEach((l) => { s.alwaysPrepared[l] = s.alwaysPrepared[l].map(swap); });
        });
      }
    });
    if (!done) return '';
    if (was && was.used && was.name !== value.name) {
      WASD.renameContent(kind, was.name, value.name, value.class);
      WASD.rederive();
    }
    return packName;
  }

  // ---------- Subclass ----------

  const CLASSES = () => Object.keys(WASD.classData).filter((c) => WASD.classData[c].subclass);
  const USES = [...Array.from({ length: 10 }, (_, i) => [String(i + 1), `${i + 1} ${i ? 'uses' : 'use'}`]),
    ...ABILITIES.map((a) => [a.key, `Your ${a.name} modifier (at least 1)`]), ['prof', 'Your proficiency bonus']];
  const names = (s) => String(s || '').split(/[,;\n]/).map((x) => x.trim()).filter(Boolean);
  const spellNamed = (n) => WASD.spells.find((s) => K.same(s.name, n));

  /** The levels at which the class's SRD subclass gives features: where any subclass of that class does. */
  const usualLevels = (cls) => Object.keys(WASD.classData[cls].subclass.features).map(Number);

  function subclassFields(s) {
    const f = { className: s.class, entryName: s.name, blurb: s.blurb || '', startedFor: s.class, crit: s.critOn ? String(s.critOn.roll) : '20', critFrom: String((s.critOn || { level: WASD.classData[s.class].subclass.level }).level) };
    Object.keys(s.features).forEach((l) => s.features[l].forEach((x) => addRow(f, 'feature', { level: l, name: x.name, text: x.summary })));
    (s.armorProf || []).forEach((x) => { f[`prof-armor-${x}`] = true; });
    (s.weaponProf || []).forEach((x) => { f[`prof-weapon-${x}`] = true; });
    (s.resources || []).forEach((r) => addRow(f, 'uses', { name: r.name, from: String(r.from), count: r.prof ? 'prof' : r.ability || String(r.uses), rest: r.recharge }));
    Object.keys(s.alwaysPrepared || {}).forEach((l) => addRow(f, 'always', { level: l, names: s.alwaysPrepared[l].join(', ') }));
    f.spellList = (s.spellList || []).join(', ');
    return f;
  }
  /** Start the Features and Spells steps for a class: one empty group per level its subclasses usually get something. */
  function startFor(f) {
    if (f.startedFor === f.className) return;
    const lo = WASD.classData[f.className].subclass.level;
    const typed = rowIds(f, 'feature').some((n) => val(f, `feature${n}-name`) || val(f, `feature${n}-text`));
    if (!typed) { f.feature = []; usualLevels(f.className).forEach((l) => addRow(f, 'feature', { level: String(l) })); }
    ['feature', 'always'].forEach((key) => rowIds(f, key).forEach((n) => { if (Number(f[`${key}${n}-level`]) < lo) f[`${key}${n}-level`] = String(lo); }));
    rowIds(f, 'uses').forEach((n) => { if (Number(f[`uses${n}-from`]) < lo) f[`uses${n}-from`] = String(lo); });
    if (!rowIds(f, 'always').some((n) => val(f, `always${n}-names`))) {
      f.always = [];
      Object.keys(WASD.classData[f.className].subclass.alwaysPrepared || {}).forEach((l) => addRow(f, 'always', { level: l }));
    }
    f.critFrom = String(lo);
    f.startedFor = f.className;
  }
  const filled = (f, key, part) => rowIds(f, key).filter((n) => val(f, `${key}${n}-${part}`));
  /** The form's answers as a pack entry (checked by K.checkSubclass before it is saved). */
  function subclassFrom(f) {
    const casts = !!WASD.classData[f.className].casting;
    const features = {};
    filled(f, 'feature', 'name').forEach((n) => { const l = f[`feature${n}-level`]; (features[l] = features[l] || []).push({ name: val(f, `feature${n}-name`), summary: val(f, `feature${n}-text`) }); });
    const always = {};
    if (casts) filled(f, 'always', 'names').forEach((n) => { const l = f[`always${n}-level`]; always[l] = [...(always[l] || []), ...names(f[`always${n}-names`]).map((x) => (spellNamed(x) || { name: x }).name)]; });
    return {
      class: f.className, name: val(f, 'entryName'), blurb: val(f, 'blurb'), features,
      armorProf: PROFS.filter(([k, v]) => k === 'armor' && f[`prof-armor-${v}`]).map(([, v]) => v),
      weaponProf: PROFS.filter(([k, v]) => k === 'weapon' && f[`prof-weapon-${v}`]).map(([, v]) => v),
      ...(f.crit !== '20' ? { critOn: { level: Number(f.critFrom), roll: Number(f.crit) } } : {}),
      resources: filled(f, 'uses', 'name').map((n) => {
        const c = f[`uses${n}-count`];
        return { name: val(f, `uses${n}-name`), from: Number(f[`uses${n}-from`]), ...(c === 'prof' ? { prof: true } : /^\d+$/.test(c) ? { uses: Number(c) } : { ability: c }), recharge: f[`uses${n}-rest`] };
      }),
      alwaysPrepared: always,
      spellList: casts ? names(f.spellList).map((x) => (spellNamed(x) || { name: x }).name) : [],
    };
  }
  /** What the app applies by itself for a subclass, in words. */
  function appliedText(s) {
    const n = Object.values(s.alwaysPrepared || {}).flat().length;
    const prof = PROFS.filter(([k, v]) => ((k === 'armor' ? s.armorProf : s.weaponProf) || []).includes(v)).map(([, , label]) => label.toLowerCase());
    return [
      prof.length ? `proficiency with ${WASD.listNames(prof)}` : '',
      s.critOn ? `critical hits on ${s.critOn.roll} to 20 from level ${s.critOn.level}` : '',
      ...(s.resources || []).map((r) => `${r.name} (uses on the Combat card)`),
      n ? `${n} always prepared ${n === 1 ? 'spell' : 'spells'}` : '',
      (s.spellList || []).length ? `${s.spellList.length} more ${s.spellList.length === 1 ? 'spell' : 'spells'} to choose from` : '',
    ].filter(Boolean);
  }

  function subclassForm({ opener, packId, entry }) {
    const lo = (f) => WASD.classData[f.className].subclass.level;
    const spellError = (f, id) => {
      const wrong = names(f[id]).find((n) => !spellNamed(n));
      return wrong ? { message: `“${wrong}” isn’t a spell the app knows. Check the spelling, or add the spell to a pack that is on first.`, field: id } : null;
    };
    WASD.wizard.open({
      title: entry ? `Edit ${entry.name}` : 'Add a subclass',
      finishLabel: 'Save subclass',
      opener,
      initial: entry ? subclassFields(entry) : { ...firstPack(packId), className: '', entryName: '', blurb: '', crit: '20', critFrom: '1', spellList: '' },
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
            <p>${esc(f.className)} subclasses usually give something at levels ${esc(WASD.listNames(usualLevels(f.className).map(String)))}. Groups you leave empty are skipped.</p>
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
          title: 'Rules the app applies (optional)',
          rerenderOnChange: onSelect,
          actions: rowActions,
          render: ({ fields: f }) => `
            <p>The app can do these for you. Skip what your subclass doesn’t have. Everything else stays as text on the Features card.</p>
            ${group('Proficiencies it gives', PROFS.map(([k, v, label]) => tick(f, `prof-${k}-${v}`, label)).join('') + '<p class="hint">For skills, use Change skills on the Skills card.</p>')}
            ${select(f, 'crit', 'Weapon attacks are critical hits on', [['20', '20 (normal)'], ['19', '19 or 20'], ['18', '18 to 20']])}
            ${f.crit !== '20' ? select(f, 'critFrom', 'From level', levelsFrom(lo(f)), { narrow: true }) : ''}
            <h3>Limited uses</h3>
            <p class="hint">For features you can use a number of times before a rest. They get a counter on the Combat card.</p>
            ${rows(f, 'uses', 'Limited use', 'name', { from: String(lo(f)), count: '1', rest: 'long' }, (p) => input(f, `${p}name`, 'Name', { max: K.MAX.name })
              + select(f, `${p}from`, 'From level', levelsFrom(lo(f)), { narrow: true }) + select(f, `${p}count`, 'How many uses', USES)
              + select(f, `${p}rest`, 'Uses come back after', [['long', 'A long rest'], ['short', 'A short or long rest']]))}`,
          validate({ fields: f }) {
            const seen = [];
            for (const n of rowIds(f, 'uses')) {
              const id = `uses${n}-name`;
              if (!slug(val(f, id))) return { message: 'Enter a name, or remove this limited use.', field: id };
              if (seen.includes(slug(val(f, id)))) return { message: 'Two limited uses have the same name.', field: id };
              seen.push(slug(val(f, id)));
            }
            return badText(f, rowIds(f, 'uses').map((n) => `uses${n}-name`));
          },
        },
        {
          title: 'Spells (optional)',
          when: ({ fields: f }) => !!f.className && !!WASD.classData[f.className].casting,
          actions: rowActions,
          render: ({ fields: f }) => `
            <p>Type spell names with commas between them, for example: Bless, Cure Wounds.</p>
            <h3>Always prepared or known</h3>
            <p class="hint">These come by themselves at a class level and don’t count against the limit, like a Cleric’s domain spells.</p>
            ${rows(f, 'always', 'Spell group', 'level', { level: String(lo(f)) }, (p) => select(f, `${p}level`, `From ${f.className} level`, levelsFrom(lo(f)), { narrow: true }) + input(f, `${p}names`, 'Spells', { max: 400 }))}
            <h3>More spells to choose from</h3>
            ${area(f, 'spellList', `Spells added to the ${f.className} list`, { rows: 2, max: 3000, hint: 'These can be chosen like the class’s own spells, like a Warlock patron’s expanded list.' })}`,
          validate({ fields: f }) {
            return [...rowIds(f, 'always').map((n) => `always${n}-names`), 'spellList'].reduce((e, id) => e || spellError(f, id), null);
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

  function spellForm({ opener, packId, entry }) {
    const DICE = /^([1-9]\d?)d(4|6|8|10|12|20)$/i;
    WASD.wizard.open({
      title: entry ? `Edit ${entry.name}` : 'Add a spell',
      finishLabel: 'Save spell',
      opener,
      initial: entry ? spellFields(entry) : {
        ...firstPack(packId), entryName: '', spellLevel: '1', school: 'evocation', castingTime: '1 action', range: '', components: 'V, S', duration: 'Instantaneous',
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

  /** A note for characters whose subclass isn't in the app or a pack that is on ('' when there is nothing to say). */
  const missingNote = (ch) => ch.identity.classes.filter((c) => c.missing).map((c) => `
      <p class="callout">${WASD.icon('warning')} <strong>${esc(c.subclass)}</strong> isn’t in a content pack that is on, so the app can’t apply it. The features you already had are still listed.
        Turn the pack on or import it on the <a href="#/content">Content packs page</a>.</p>`).join('');

  WASD.packForms = { subclass: subclassForm, spell: spellForm, subclassChoices, firstChoice, wantsDragon, dragonField, missingNote, appliedText, SAVE_FAILED };
})(window.WASD);
