/*
 * class-options.js: optional class features in content packs (js/packs/packs.js, classOptions). One is a feature a class can
 * have on top of its own, which each player turns on (or not) for their character, with their DM. It can replace some of
 * the class's or subclass's features: those are hidden, with their picks (Favored Enemy's), counters and extra damage.
 *   WASD.packForms.classOption({ opener, entry })   add an optional class feature, or edit `entry`
 * The player turns them on in "Optional class features (<class>)" on the Features card, in New character or in Level Up
 * (js/play/class-choices.js). What the app applies: counters, bonuses by level, picks of skills, expertise, languages and
 * tools, more spells for the class's list, and spells it always knows (once per long rest without a slot).
 */
(function (WASD) {
  'use strict';

  const { esc, slug } = WASD;
  const K = WASD.packs;
  const F = WASD.packForms;
  const E = F.entry;
  const { open, pair } = F.entryForm;
  const { val, names, input, area, select, levelsFrom, badText, rowIds, addRow, rowActions, rows, filled, onSelect,
    USES, usesValue, usesError, againValue, againFrom, againField, addBonuses, bonusRows, bonusesFrom, bonusError, bonusText,
    parseValues, valuesText, columnRows, columnsError, columnUses, dieField, usesCountFrom, attackRows, addAttacks, attacksFrom, attackError, attackText, powerRows, addPowers, powersFrom, powerError, powerText, companionRows, addCompanions, companionsFrom, companionError, companionText, extraRows, addExtraDamage, extraDamageFrom, extraError, extraText, addSpeeds, speedFields, speedsFrom, speedError, speedText } = WASD.formParts;

  const PICKS = [['skills', 'Skills'], ['expertise', 'Expertise (double proficiency in a skill)'], ['languages', 'Languages'], ['tools', 'Tools']];
  const PICK_WORDS = { skills: ['skill', 'skills'], expertise: ['skill with expertise', 'skills with expertise'], languages: ['language', 'languages'], tools: ['tool', 'tools'] };
  const classInfo = (cls) => (Object.prototype.hasOwnProperty.call(WASD.classData, cls) ? WASD.classData[cls] : {});
  const casts = (f) => !!classInfo(f.className).casting || !classInfo(f.className).hitDie; // unknown (a pack that is off): let it be checked when on
  const lo = (f) => Number(f.optLevel) || 1;
  /** The class's subclasses (the free rules' and packs'), and the saved one even if its pack is off. */
  const subclassNames = (f) => [...new Set([...(WASD.subclassesFor ? WASD.subclassesFor(f.className) : []).map((x) => x.name), ...(f.forSubclass ? [f.forSubclass] : [])])].map((n) => [n, n]);

  function optionFields(s) {
    const f = { className: s.class, entryName: s.name, optLevel: String(s.level), optText: s.summary, replaces: (s.replaces || []).join(', '), forSubclass: s.subclass || '',
      spellList: (s.spellList || []).join(', '), skillsFrom: s.classSkills ? 'class' : (s.skillsFrom || []).length ? 'list' : '', keptSkills: (s.skillsFrom || []).slice(),
      bonusLevel: String(((s.modifiers || [])[0] || { level: s.level }).level) };
    Object.keys(s.features || {}).forEach((l) => s.features[l].forEach((x) => addRow(f, 'part', { level: l, name: x.name, text: x.summary })));
    (s.columns || []).forEach((c) => addRow(f, 'col', { label: c.label, values: valuesText(c.values) }));
    (s.resources || []).forEach((r) => addRow(f, 'uses', { name: r.name, from: String(r.from), count: usesValue(r), die: r.die || '', rest: r.recharge, again: againValue(r) }));
    addBonuses(f, s.modifiers);
    addAttacks(f, s.attacks);
    addPowers(f, s.powers);
    addCompanions(f, s.companions);
    addExtraDamage(f, s.extraDamage);
    addSpeeds(f, s.speeds);
    Object.keys(s.pick || {}).forEach((k) => Object.keys(s.pick[k]).forEach((l) => addRow(f, 'pick', { kind: k, count: String(s.pick[k][l]), level: l })));
    Object.keys(s.spellsAt || {}).forEach((l) => addRow(f, 'known', { level: l, names: s.spellsAt[l].join(', ') }));
    return f;
  }
  /** The form's answers as a pack entry (checked by K.checkEntry before it is saved). */
  function optionFrom(f) {
    const features = {};
    filled(f, 'part', 'name').forEach((n) => { const l = f[`part${n}-level`]; (features[l] = features[l] || []).push({ name: val(f, `part${n}-name`), summary: val(f, `part${n}-text`) }); });
    const pick = {};
    rowIds(f, 'pick').filter((n) => Number(f[`pick${n}-count`])).forEach((n) => {
      const k = f[`pick${n}-kind`];
      pick[k] = pick[k] || {};
      pick[k][f[`pick${n}-level`]] = (pick[k][f[`pick${n}-level`]] || 0) + Number(f[`pick${n}-count`]);
    });
    const spellsAt = {};
    if (casts(f)) filled(f, 'known', 'names').forEach((n) => { const l = f[`known${n}-level`]; spellsAt[l] = [...(spellsAt[l] || []), ...E.realNames(f[`known${n}-names`])]; });
    return {
      class: f.className, name: val(f, 'entryName'), level: lo(f), summary: val(f, 'optText'), replaces: names(f.replaces), features, ...(f.forSubclass ? { subclass: f.forSubclass } : {}),
      columns: filled(f, 'col', 'label').map((n) => ({ label: val(f, `col${n}-label`), values: parseValues(f[`col${n}-values`]).values || {} })),
      resources: filled(f, 'uses', 'name').map((n) => ({ name: val(f, `uses${n}-name`), from: Number(f[`uses${n}-from`]), ...usesCountFrom(f, `uses${n}-`), recharge: f[`uses${n}-rest`], ...againFrom(f[`uses${n}-again`]) })),
      modifiers: bonusesFrom(f).map((m) => ({ ...m, level: Math.max(lo(f), Number(f.bonusLevel) || lo(f)) })),
      attacks: attacksFrom(f),
      powers: powersFrom(f),
      companions: companionsFrom(f),
      extraDamage: extraDamageFrom(f),
      speeds: speedsFrom(f, { from: lo(f) }),
      pick, ...(pick.skills && f.skillsFrom === 'class' ? { classSkills: true } : {}), ...(pick.skills && f.skillsFrom === 'list' ? { skillsFrom: f.keptSkills || [] } : {}),
      spellList: casts(f) ? E.realNames(f.spellList) : [], spellsAt,
    };
  }
  /** Raise the levels in the later steps to the feature's level, when it changes. */
  function keepLevels(f) {
    const l = lo(f);
    [['part', 'level'], ['uses', 'from'], ['pick', 'level'], ['known', 'level'], ['atk', 'level'], ['pow', 'level'], ['cmp', 'level'], ['xd', 'level']].forEach(([key, part]) => rowIds(f, key).forEach((n) => {
      if (Number(f[`${key}${n}-${part}`]) < l) f[`${key}${n}-${part}`] = String(l);
    }));
    if (Number(f.bonusLevel) < l) f.bonusLevel = String(l);
  }
  const many = (n, [one, more]) => `${n} ${n === 1 ? one : more}`;
  /** What the app applies by itself, in words. */
  function appliedText(s) {
    const unit = `${s.class.toLowerCase()} level`;
    return [
      (s.columns || []).length ? `a table with ${WASD.listNames(s.columns.map((c) => c.label))} on the Features card` : '',
      ...(s.resources || []).map((r) => `${r.name} (uses on the Combat card${r.column ? `, counted from the ${r.column} column` : ''}${r.from > s.level ? `, from ${unit} ${r.from}` : ''}${r.again ? `, used again by spending ${WASD.rules.againWords(r.again)}` : ''})`),
      ...attackText(s.attacks, s.level),
      ...powerText(s.powers, s.level),
      ...companionText(s.companions, s.level),
      ...extraText(s.extraDamage, s.level),
      ...speedText(s.speeds, s.level),
      ...bonusText(s.modifiers).map((x) => `${x}${s.modifiers[0].level > s.level ? ` from ${unit} ${s.modifiers[0].level}` : ''}`),
      ...Object.keys(s.pick || {}).flatMap((k) => Object.keys(s.pick[k]).map((l) => `${many(s.pick[k][l], PICK_WORDS[k])} of the player’s choice${k === 'skills' && s.classSkills ? ` from the ${s.class.toLowerCase()} list` : ''} at ${unit} ${l}`)),
      (s.spellList || []).length ? `${s.spellList.length} more ${s.spellList.length === 1 ? 'spell' : 'spells'} on the ${s.class.toLowerCase()} list` : '',
      ...Object.keys(s.spellsAt || {}).map((l) => `${WASD.listNames(s.spellsAt[l])} at ${unit} ${l}, always known, once per long rest without a spell slot`),
    ].filter(Boolean);
  }

  F.classOption = ({ opener, entry }) => open({
    kind: 'classOptions', one: 'optional class feature', entry, opener,
    initial: entry ? optionFields(entry) : { ...E.firstPack(), className: '', entryName: '', optLevel: '1', optText: '', replaces: '', spellList: '', skillsFrom: '', bonusLevel: '1' },
    from: optionFrom,
    steps: [
      {
        title: 'Name and class',
        rerenderOnChange: onSelect,
        render: ({ fields: f }) => `
          ${entry ? `<p>A ${esc(f.className)} feature. Characters that turned it on are updated when you save.</p>` : E.packFields(f)
            + select(f, 'className', 'Class', [['', 'Choose'], ...Object.keys(WASD.classData).map((c) => [c, c])])}
          ${input(f, 'entryName', 'Feature name', { max: K.MAX.name })}
          ${select(f, 'optLevel', 'Class level it comes at', levelsFrom(1), { narrow: true })}
          ${area(f, 'optText', 'What it does')}
          ${input(f, 'replaces', 'Features it replaces (optional)', { max: 300, hint: 'Names with commas between them, as the Features card shows them, for example: Favored Enemy. A character who turns this on doesn’t get them, or their choices and counters.' })}
          ${f.className ? select(f, 'forSubclass', 'Only for the subclass (optional)', [['', 'Any subclass'], ...subclassNames(f)], { hint: 'For an option that changes a subclass’s feature: only characters with that subclass can turn it on.' }) : ''}`,
        validate({ fields: f }) {
          const e = (!entry && E.packError(f)) || (!f.className && { message: 'Choose a class.', field: 'className' }) || E.nameError(f, 'classOptions', f.className, entry);
          if (e) return e;
          if (!val(f, 'optText')) return { message: 'Write what it does.', field: 'optText' };
          if (names(f.replaces).length > 5) return { message: 'Up to 5 features it replaces.', field: 'replaces' };
          const bad = badText(f, ['optText', 'replaces']);
          if (bad) return bad;
          keepLevels(f);
          return null;
        },
      },
      {
        title: 'Later parts (optional)',
        actions: rowActions,
        render: ({ fields: f }) => `
          <p>Some features grow at higher levels, like a part that comes at ${esc(f.className)} level 6. Add each part here. Skip this if yours doesn’t.</p>
          ${rows(f, 'part', 'Part', 'level', { level: String(Math.min(20, lo(f) + 1)) }, (p) => select(f, `${p}level`, `${f.className} level`, levelsFrom(lo(f)), { narrow: true })
            + input(f, `${p}name`, 'Name', { max: K.MAX.name }) + area(f, `${p}text`, 'What it does'))}`,
        validate({ fields: f }) {
          for (const n of rowIds(f, 'part')) {
            const p = `part${n}-`;
            if (val(f, `${p}text`) && !slug(val(f, `${p}name`))) return { message: 'Give this part a name.', field: `${p}name` };
            if (val(f, `${p}name`) && !val(f, `${p}text`)) return { message: `Write what ${val(f, `${p}name`)} does.`, field: `${p}text` };
            const bad = badText(f, [`${p}name`, `${p}text`]);
            if (bad) return bad;
          }
          return null;
        },
      },
      {
        title: 'Rules the app applies (optional)',
        rerenderOnChange: onSelect,
        actions: rowActions,
        render: ({ fields: f }) => `
          <p>The app can do these for you. Skip what your feature doesn’t have. Everything else stays as text on the Features card.</p>
          <h3>Its table</h3>
          <p class="hint">Numbers that change with the ${esc(f.className)} level, like uses that go from one to two. Shown on the Features card; limited uses can count from a column.</p>
          ${columnRows(f, `${f.className} level`, 'Uses')}
          <h3>Limited uses</h3>
          <p class="hint">For a feature you can use a number of times before a rest. It gets a counter on the Combat card.</p>
          ${rows(f, 'uses', 'Limited use', 'name', { from: String(lo(f)), count: '1', rest: 'long' }, (p) => input(f, `${p}name`, 'Name', { max: K.MAX.name })
            + select(f, `${p}from`, 'From level', levelsFrom(lo(f)), { narrow: true }) + select(f, `${p}count`, 'How many uses', [...columnUses(f), ...USES]) + dieField(f, p)
            + select(f, `${p}rest`, 'Uses come back after', [['long', 'A long rest'], ['short', 'A short or long rest']]) + againField(f, p))}
          ${attackRows(f, { from: lo(f), unit: `${f.className} level` })}
          ${powerRows(f, { from: lo(f), unit: `${f.className} level` })}
          ${extraRows(f, { from: lo(f), unit: `${f.className} level` })}
          ${speedFields(f, { from: lo(f), unit: `${f.className} level` })}
          ${companionRows(f, { from: lo(f), unit: `${f.className} level` })}
          <h3>Bonuses</h3>
          ${bonusRows(f, { scores: false })}
          ${rowIds(f, 'bonus').length ? select(f, 'bonusLevel', 'The bonuses start at', levelsFrom(lo(f)), { narrow: true }) : ''}
          <h3>The player chooses</h3>
          <p class="hint">Skills, expertise, languages or tools the player picks, at a ${esc(f.className)} level. Add one for each level, like a skill at level 3 and another at level 10.</p>
          ${rows(f, 'pick', 'Pick', 'kind', { kind: 'skills', count: '1', level: String(lo(f)) }, (p) => select(f, `${p}kind`, 'What', PICKS)
            + select(f, `${p}count`, 'How many', [1, 2, 3, 4].map((x) => [String(x), String(x)]), { narrow: true }) + select(f, `${p}level`, `At ${f.className} level`, levelsFrom(lo(f)), { narrow: true }))}
          ${rowIds(f, 'pick').some((n) => f[`pick${n}-kind`] === 'skills') ? select(f, 'skillsFrom', 'Skills to choose from', [['', 'Any skill'], ['class', `The ${f.className} skill list`],
            ...((f.keptSkills || []).length ? [['list', `Only ${WASD.listNames(f.keptSkills, 'or')}`]] : [])]) : ''}`,
        validate: ({ fields: f }) => columnsError(f) || usesError(f) || attackError(f) || powerError(f) || extraError(f) || speedError(f) || companionError(f) || bonusError(f),
      },
      {
        title: 'Spells (optional)',
        when: ({ fields: f }) => casts(f),
        actions: rowActions,
        render: ({ fields: f }) => `
          <p>Skip this if your feature has no spells. Spells must be in the app already: the free rules’ spells, or ones in a pack that is on.</p>
          ${input(f, 'spellList', 'More spells for the class’s list (optional)', { max: 4000, hint: `Names with commas between them. A ${f.className} who turns this on can choose them like the others.` })}
          <h3>Spells it gives</h3>
          <p class="hint">Always known and not counted against the spells you know. Each can be cast once per long rest without a spell slot, and with your spell slots.</p>
          ${rows(f, 'known', 'Spells at a level', 'names', { level: String(lo(f)) }, (p) => select(f, `${p}level`, `${f.className} level`, levelsFrom(lo(f)), { narrow: true })
            + input(f, `${p}names`, 'Spells', { max: 400, hint: 'Names with commas between them.' }))}`,
        validate: ({ fields: f }) => [...rowIds(f, 'known').map((n) => `known${n}-names`), 'spellList'].reduce((x, id) => x || E.spellError(f, id), null),
      },
    ],
    review: (s) => {
      const parts = Object.keys(s.features || {}).flatMap((l) => s.features[l].map((x) => `${x.name} (level ${l})`));
      const applied = appliedText(s);
      return `
      <dl class="pair-list review-list">
        ${pair('Optional class feature', s.name)}
        ${pair('Class', `${s.class}, from level ${s.level}`)}
        ${pair('Replaces', WASD.listNames(s.replaces || []))}
        ${pair('Later parts', parts.join(', '))}
        ${pair('The app adds', applied.join('; '))}
      </dl>
      <p class="hint">A ${esc(s.class)} player turns it on under Optional class features (${esc(s.class)}) on the Features card, or in Level Up.</p>`;
    },
  });
  F.classOptionText = appliedText;
})(window.WASD);
