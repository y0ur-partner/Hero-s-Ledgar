/*
 * form-parts.js: the pieces the long forms are made of (content packs, items, feats), for dialogs in js/wizard.js.
 * Every piece is a labelled field, and a field's id is also its name in state.fields.
 *   input, number, area, select, tick, group    one field, or a group with a legend
 *   rows(...)                                   groups that can be added and removed (features, bonuses)
 *   bonusRows / bonusesFrom / bonusError        bonuses: the modifiers of items and feats (STAT_LABELS in js/rules.js)
 *   USES, usesFrom, usesValue, usesError        limited uses: how many, and back after which rest
 *   againField / againValue / againFrom         limited uses: used again by spending a spell slot or another counter
 *   artificeFields / ...From / ...Error / ...Text   magic items: more attunement, saves per attuned item, an ability for magic weapons
 *   columnRows / columnsError / columnsFrom     a class's or subclass's table: columns of values by level
 *   columnUses / dieColumns                     limited uses counted from a column, and a die shown from one
 *   listRows, listPicksFrom, addListPicks       choices from an option list (js/lists.js): which list, how many, from which level
 */
(function (WASD) {
  'use strict';

  const { esc, slug } = WASD;
  const { MAX, BAD } = WASD.packs;
  const ABILITIES = WASD.rules.ABILITIES;

  const val = (f, id) => String(f[id] ?? '').trim();
  /** "Bless, Cure Wounds" -> ['Bless', 'Cure Wounds'] */
  const names = (s) => String(s || '').split(/[,;\n]/).map((x) => x.trim()).filter(Boolean);
  /** A whole number typed in a field, or null. */
  const whole = (f, id) => (/^[+-]?\d+$/.test(val(f, id)) ? Number(val(f, id)) : null);
  function input(f, id, label, { hint, max, narrow } = {}) {
    return `
      <div class="field${narrow ? ' field--narrow' : ''}">
        <label for="${id}">${esc(label)}</label>
        <input class="input" type="text" id="${id}" name="${id}" maxlength="${max || MAX.line}" autocomplete="off" value="${esc(f[id] ?? '')}"${hint ? ` aria-describedby="${id}-hint"` : ''}>
        ${hint ? `<p class="hint" id="${id}-hint">${esc(hint)}</p>` : ''}
      </div>`;
  }
  function area(f, id, label, { hint, rows, max } = {}) {
    return `
      <div class="field">
        <label for="${id}">${esc(label)}</label>
        <textarea class="input" id="${id}" name="${id}" rows="${rows || 3}" maxlength="${max || MAX.text}"${hint ? ` aria-describedby="${id}-hint"` : ''}>${esc(f[id] ?? '')}</textarea>
        ${hint ? `<p class="hint" id="${id}-hint">${esc(hint)}</p>` : ''}
      </div>`;
  }
  function number(f, id, label, { hint, min = 0, max = 999, step = 1 } = {}) {
    return `
      <div class="field field--narrow">
        <label for="${id}">${esc(label)}</label>
        <input class="input" type="number" inputmode="${step < 1 ? 'decimal' : min < 0 ? 'text' : 'numeric'}" min="${min}" max="${max}" step="${step}" id="${id}" name="${id}" value="${esc(f[id] ?? '')}"${hint ? ` aria-describedby="${id}-hint"` : ''}>
        ${hint ? `<p class="hint" id="${id}-hint">${esc(hint)}</p>` : ''}
      </div>`;
  }
  /** options: [[value, label]]. An imported pack can have a value the list doesn't offer (12 uses): it is added. */
  function select(f, id, label, list, { hint, narrow } = {}) {
    const now = String(f[id] ?? '');
    const options = !now || list.some(([v]) => String(v) === now) ? list : [...list, [now, now]];
    return `
      <div class="field${narrow ? ' field--narrow' : ''}">
        <label for="${id}">${esc(label)}</label>
        <select class="input" id="${id}" name="${id}"${hint ? ` aria-describedby="${id}-hint"` : ''}>${options
          .map(([v, text]) => `<option value="${esc(v)}"${now === String(v) ? ' selected' : ''}>${esc(text)}</option>`).join('')}</select>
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
    const id = ids.find((x) => BAD.test(f[x] || ''));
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

  const filled = (f, key, part) => rowIds(f, key).filter((n) => val(f, `${key}${n}-${part}`));

  // ---------- Bonuses ----------

  const STATS = [['ac', 'Armor Class'], ['save', 'All saving throws'], ['check', 'All ability checks and skills'], ['initiative', 'Initiative'], ['passive', 'Passive Perception'],
    ['speed', 'Speed, in feet'], ['hp', 'Hit point maximum'], ['hpPerLevel', 'Hit points for each level'], ['toHit', 'To hit with weapons'], ['damage', 'Damage with weapons'],
    ['spellAttack', 'Spell attack rolls'], ['spellDC', 'Spell save DC'], ...ABILITIES.map((a) => [a.key, `${a.name} score`])];
  const SETS = ABILITIES.map((a) => [`set-${a.key}`, `${a.name} score becomes`]); // items like a belt that gives Strength 19
  /** Fill the bonus groups from saved modifiers. */
  const addBonuses = (f, list) => (list || []).forEach((m) => addRow(f, 'bonus', { stat: m.set ? `set-${m.stat}` : m.stat, value: String(m.set || m.value) }));
  // scores: false leaves out the ability scores (a race has its own ability score increases).
  const bonusRows = (f, { sets, weapon, scores = true } = {}) => rows(f, 'bonus', 'Bonus', 'stat', { stat: 'ac', value: '1' }, (p) => select(f, `${p}stat`, 'What changes',
    [...STATS.filter(([v]) => scores || !ABILITIES.some((a) => a.key === v)).map(([v, label]) => [v, weapon ? label.replace('with weapons', 'with this weapon') : label]), ...(sets ? SETS : [])])
    + number(f, `${p}value`, /^set-/.test(f[`${p}stat`]) ? 'The new score' : 'By how much', { min: -200, max: 200, hint: /^set-/.test(f[`${p}stat`]) ? 'It does nothing if your score is already higher.' : 'For example 1, or -1 for a penalty.' }));
  const bonusesFrom = (f) => rowIds(f, 'bonus').map((n) => {
    const stat = f[`bonus${n}-stat`];
    const v = whole(f, `bonus${n}-value`);
    return /^set-/.test(stat) ? { stat: stat.slice(4), set: v } : { stat, value: v };
  });
  function bonusError(f) {
    for (const n of rowIds(f, 'bonus')) {
      const id = `bonus${n}-value`;
      const set = /^set-/.test(f[`bonus${n}-stat`]);
      const big = ['speed', 'hp'].includes(f[`bonus${n}-stat`]);
      const v = whole(f, id);
      if (set ? !(v >= 1 && v <= 30) : !v || Math.abs(v) > (big ? 200 : 20)) {
        return { message: set ? 'Enter the score, a whole number from 1 to 30.' : `Enter a whole number from ${big ? '-200 to 200' : '-20 to 20'}, not 0. Or remove this bonus.`, field: id };
      }
    }
    return null;
  }
  /** Modifiers in words: "+1 AC, Strength 19". */
  const bonusText = (list) => (list || []).map(WASD.rules.formatModifier);

  // ---------- Limited uses ----------

  const USES = [...Array.from({ length: 10 }, (_, i) => [String(i + 1), `${i + 1} ${i ? 'uses' : 'use'}`]),
    ...ABILITIES.map((a) => [a.key, `Your ${a.name} modifier (at least 1)`]), ...ABILITIES.map((a) => [`x2:${a.key}`, `Twice your ${a.name} modifier (at least 2)`]),
    ['prof', 'Your proficiency bonus'], ['prof2', 'Twice your proficiency bonus']];
  /** A saved limited use as the value of the "How many uses" list, and back. "column:Ki" counts from a table column. */
  const usesValue = (r) => (r.column ? `column:${r.column}` : r.prof ? (r.prof === 2 ? 'prof2' : 'prof') : r.ability ? `${r.times === 2 ? 'x2:' : ''}${r.ability}` : String(r.uses));
  const usesFrom = (v) => (/^column:/.test(v) ? { column: v.slice(7) } : v === 'prof' ? { prof: true } : v === 'prof2' ? { prof: 2 } : /^\d+$/.test(v) ? { uses: Number(v) }
    : /^x2:/.test(v) ? { ability: v.slice(3), times: 2 } : { ability: v });
  /**
   * "Use again by spending": once spent, the counter can be used again by spending a spell slot of a level or higher
   * ("slot:2"), or a use of another counter in the same form ("counter:Psionic Energy"). Kept in f[`${p}again`].
   */
  const againValue = (r) => (!r.again ? '' : r.again.counter ? `counter:${r.again.counter}` : `slot:${r.again.slot}`);
  const againFrom = (v) => (/^slot:[1-9]$/.test(v || '') ? { again: { slot: Number(v.slice(5)) } } : /^counter:./.test(v || '') ? { again: { counter: v.slice(8) } } : {});
  function againField(f, p) {
    const own = slug(val(f, `${p}name`));
    const others = rowIds(f, 'uses').map((n) => val(f, `uses${n}-name`)).filter((x) => x && slug(x) !== own);
    const now = f[`${p}again`] || '';
    const counters = [...new Set([...others, ...(/^counter:./.test(now) ? [now.slice(8)] : [])])];
    return select(f, `${p}again`, 'Once spent, use it again by spending', [['', 'Nothing (only a rest brings it back)'],
      ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => [`slot:${n}`, WASD.rules.againWords({ slot: n })]),
      ...counters.map((x) => [`counter:${x}`, WASD.rules.againWords({ counter: x })])],
    { hint: 'The Combat card gets a Use again button. To spend another counter, give that counter a name first.' });
  }
  /** A counter's again value that names a counter no longer in the form. */
  function againError(f) {
    const names = rowIds(f, 'uses').map((n) => slug(val(f, `uses${n}-name`)));
    for (const n of rowIds(f, 'uses')) {
      const v = f[`uses${n}-again`] || '';
      if (/^counter:./.test(v) && (!names.includes(slug(v.slice(8))) || slug(v.slice(8)) === slug(val(f, `uses${n}-name`)))) {
        return { message: 'Choose how it is used again: the counter it spends isn’t another limited use here.', field: `uses${n}-again` };
      }
    }
    return null;
  }
  function usesError(f) {
    const seen = [];
    for (const n of rowIds(f, 'uses')) {
      const id = `uses${n}-name`;
      if (!slug(val(f, id))) return { message: 'Enter a name, or remove this limited use.', field: id };
      if (seen.includes(slug(val(f, id)))) return { message: 'Two limited uses have the same name.', field: id };
      seen.push(slug(val(f, id)));
    }
    return againError(f) || badText(f, rowIds(f, 'uses').map((n) => `uses${n}-name`));
  }

  // ---------- Table columns ----------

  /** "1: d4, 5: d6" -> { values: { 1: 'd4', 5: 'd6' } }, or { error } in plain words. */
  function parseValues(s) {
    const out = {};
    const parts = String(s || '').split(/[,;\n]/).map((x) => x.trim()).filter(Boolean);
    if (!parts.length) return { error: 'Enter at least one level and its value, for example 1: d4.' };
    for (const part of parts) {
      const m = part.match(/^(?:level\s+)?(\d{1,2})\s*[:=]\s*(.+)$/i);
      if (!m) return { error: `“${part}” should look like 5: d6, the level, a colon, then the value.` };
      const l = Number(m[1]);
      const v = m[2].trim();
      if (l < 1 || l > 20) return { error: `${l} isn’t a level from 1 to 20.` };
      if (out[l] !== undefined) return { error: `Level ${l} is in the list twice.` };
      if (v.length > 12) return { error: `“${v}” is too long. A value can have 12 characters at most.` };
      out[l] = v;
    }
    return { values: out };
  }
  const valuesText = (values) => Object.keys(values).map(Number).sort((a, b) => a - b).map((l) => `${l}: ${values[l]}`).join(', ');
  /** The columns typed so far that parse, as { label, values }. */
  const columnsFrom = (f) => filled(f, 'col', 'label').map((n) => ({ label: val(f, `col${n}-label`), values: parseValues(f[`col${n}-values`]).values })).filter((c) => c.values);
  const numericColumn = (c) => Object.values(c.values).some((x) => /^\d+$/.test(x));
  /** The column groups. unit: 'class level' or 'Fighter level'. */
  const columnRows = (f, unit, example) => rows(f, 'col', 'Column', 'label', {}, (p) => input(f, `${p}label`, 'Column name', { max: MAX.name, hint: `For example: ${example}.` })
    + input(f, `${p}values`, `Values by ${unit}`, { max: 300, hint: 'The level, a colon and the value, with commas between, for example: 3: d8, 10: d10. Each value lasts until the next. For a number of uses with no limit from some level, write Unlimited.' }));
  function columnsError(f) {
    const seen = [];
    for (const n of rowIds(f, 'col')) {
      const p = `col${n}-`;
      if (!val(f, `${p}label`) && !val(f, `${p}values`)) continue;
      if (!slug(val(f, `${p}label`))) return { message: 'Give this column a name.', field: `${p}label` };
      if (seen.includes(slug(val(f, `${p}label`)))) return { message: 'Two columns have the same name.', field: `${p}label` };
      seen.push(slug(val(f, `${p}label`)));
      const bad = badText(f, [`${p}label`, `${p}values`]);
      if (bad) return bad;
      const r = parseValues(f[`${p}values`]);
      if (r.error) return { message: r.error, field: `${p}values` };
    }
    return null;
  }
  /** "How many uses" options from the columns with numbers, and "Show a die from" options from the others. */
  const columnUses = (f) => columnsFrom(f).filter(numericColumn).map((c) => [`column:${c.label}`, `The ${c.label} column`]);
  const dieColumns = (f) => columnsFrom(f).filter((c) => !numericColumn(c)).map((c) => [c.label, `The ${c.label} column`]);
  /** The die select of a limited use, when there is a column to show it from. */
  const dieField = (f, p) => (dieColumns(f).length ? select(f, `${p}die`, 'Show a die from (optional)', [['', 'No die'], ...dieColumns(f)], { hint: 'The counter shows the die at your level, like a die you roll when you spend a use.' }) : '');
  /** A limited use's count and die from the form. */
  const usesCountFrom = (f, p) => ({ ...usesFrom(f[`${p}count`]), ...(f[`${p}die`] && dieColumns(f).some(([l]) => l === f[`${p}die`]) ? { die: f[`${p}die`] } : {}) });

  // ---------- Magic items: attunement, saves per attuned item, an ability for magic weapons (ARTIFICE in js/packs.js) ----------

  const abilityName = (k) => (ABILITIES.find((a) => a.key === k) || { name: k }).name;
  /** A class's or subclass's magic item rules as form fields. */
  const artificeValues = (s) => ({
    attuneValues: s.attunement ? valuesText(s.attunement) : '', attunedSaves: s.attunedSaves ? String(s.attunedSaves) : '',
    magicAbility: s.magicWeapons ? s.magicWeapons.ability : '', magicLevel: s.magicWeapons ? String(s.magicWeapons.level) : '',
  });
  /** The fields. lo: the first level (the subclass's level); unit: 'class level' or 'Fighter level'. */
  const artificeFields = (f, lo, unit) => group('Magic items', `
      ${input(f, 'attuneValues', `More magic items to attune to, by ${unit} (optional)`, { max: 100, hint: 'The level, a colon and how many, with commas between, for example: 10: 4, 14: 5. Everyone else can attune to 3.' })}
      ${select(f, 'attunedSaves', '+1 to saving throws for each magic item attuned to', [['', 'No'], ...levelsFrom(lo).map(([l]) => [String(l), `From level ${l}`])], { narrow: true })}
      ${select(f, 'magicAbility', 'Attacks and damage with magic weapons can use', [['', 'The usual ability'], ...ABILITIES.map((a) => [a.key, `${a.name}, if it is higher`])], { hint: 'A weapon counts as magic when it has bonuses, extra damage, attunement, charges or a description.' })}
      ${f.magicAbility ? select(f, 'magicLevel', 'From level', levelsFrom(lo), { narrow: true }) : ''}`);
  function artificeError(f, lo) {
    if (!val(f, 'attuneValues')) return null;
    const p = parseValues(f.attuneValues);
    if (p.error) return { message: p.error, field: 'attuneValues' };
    const bad = Object.keys(p.values).find((l) => Number(l) < lo || !/^\d+$/.test(p.values[l]) || Number(p.values[l]) < 4 || Number(p.values[l]) > 10);
    return bad ? { message: Number(bad) < lo ? `Start at level ${lo} or later.` : 'Write how many magic items, from 4 to 10, for example 10: 4.', field: 'attuneValues' } : null;
  }
  const artificeFrom = (f, lo) => {
    const p = val(f, 'attuneValues') ? parseValues(f.attuneValues).values || {} : {};
    return {
      ...(Object.keys(p).length ? { attunement: Object.fromEntries(Object.keys(p).map((l) => [l, Number(p[l])])) } : {}),
      ...(f.attunedSaves ? { attunedSaves: Number(f.attunedSaves) } : {}),
      ...(f.magicAbility ? { magicWeapons: { ability: f.magicAbility, level: Math.max(lo, Number(f.magicLevel) || lo) } } : {}),
    };
  };
  const artificeText = (s) => [
    s.attunement ? `attunement to ${WASD.listNames(Object.keys(s.attunement).map((l) => `${s.attunement[l]} magic items from level ${l}`))}` : '',
    s.attunedSaves ? `+1 to saving throws for each attuned magic item from level ${s.attunedSaves}` : '',
    s.magicWeapons ? `${abilityName(s.magicWeapons.ability)} for attacks and damage with magic weapons from level ${s.magicWeapons.level}` : '',
  ].filter(Boolean);

  // ---------- Choices from an option list ----------

  const COUNT10 = Array.from({ length: 10 }, (_, i) => [String(i + 1), String(i + 1)]);
  /** Fill the groups from saved listPicks. */
  const addListPicks = (f, list) => (list || []).forEach((x) => addRow(f, 'lp', { list: x.list, count: String(x.count), ...(x.level ? { level: String(x.level) } : {}) }));
  /** The groups. from: the first level, with unit ('Cleric level', 'character level'); none for a feat. */
  const listRows = (f, { from, unit } = {}) => `
      <h3>Choices from a list</h3>
      <p class="hint">Options the player chooses, like Metamagic, a fighting style, or a list from an option list you added. They are chosen on the Features card or in Level Up.</p>
      ${rows(f, 'lp', 'Choice from a list', 'list', { list: WASD.packs.listNames()[0], count: '1', ...(from ? { level: String(from) } : {}) }, (p) => select(f, `${p}list`, 'List', WASD.packs.listNames().map((n) => [n, n]))
        + select(f, `${p}count`, 'How many to choose', COUNT10, { narrow: true }) + (from ? select(f, `${p}level`, `From ${unit}`, levelsFrom(from), { narrow: true }) : ''))}`;
  const listPicksFrom = (f, withLevel) => rowIds(f, 'lp').filter((n) => val(f, `lp${n}-list`))
    .map((n) => ({ list: f[`lp${n}-list`], count: Number(f[`lp${n}-count`]), ...(withLevel ? { level: Number(f[`lp${n}-level`]) } : {}) }));
  /** In words: "2 choices from Metamagic", "3 choices from Maneuvers from level 3". */
  const listPickText = (list, lo) => (list || []).map((x) => `${x.count} ${x.count === 1 ? 'choice' : 'choices'} from ${x.list}${x.level > (lo || 1) ? ` from level ${x.level}` : ''}`);

  WASD.formParts = { parseValues, valuesText, columnsFrom, numericColumn, columnRows, columnsError, columnUses, dieColumns, dieField, usesCountFrom, listRows, listPicksFrom, addListPicks, listPickText, val, names, whole, input, number, area, select, tick, group, toggle, onSelect, levelsFrom, badText, rowIds, addRow, rowActions, rows, filled, addBonuses, bonusRows, bonusesFrom, bonusError, bonusText, USES, usesValue, usesFrom, usesError, againValue, againFrom, againField, artificeValues, artificeFields, artificeError, artificeFrom, artificeText };
})(window.WASD);
