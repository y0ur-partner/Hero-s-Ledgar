/*
 * form-parts.js: the pieces the long forms are made of (content packs, items, feats), for dialogs in js/core/wizard.js.
 * Every piece is a labelled field, and a field's id is also its name in state.fields.
 *   input, number, area, select, tick, group    one field, or a group with a legend
 *   rows(...)                                   groups that can be added and removed (features, bonuses)
 *   bonusRows / bonusesFrom / bonusError        bonuses: the modifiers of items and feats (STAT_LABELS in js/core/rules.js)
 *   USES, usesFrom, usesValue, usesError        limited uses: how many, and back after which rest
 *   againField / againValue / againFrom         limited uses: used again by spending a spell slot or another counter
 *   artificeFields / ...From / ...Error / ...Text   magic items: more attunement, saves per attuned item, an ability for magic weapons
 *   columnRows / columnsError / columnsFrom     a class's or subclass's table: columns of values by level
 *   columnUses / dieColumns                     limited uses counted from a column, and a die shown from one
 *   listRows, listPicksFrom, addListPicks       choices from an option list (js/packs/forms/lists.js): which list, how many, from which level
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

  // ---------- Magic items: attunement, saves per attuned item, an ability for magic weapons (ARTIFICE in docs/content-pack-format.md) ----------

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

  // ---------- Attack rows a subclass or optional class feature adds (ATTACK in docs/content-pack-format.md) ----------

  const DAMAGE_TYPES = ['acid', 'bludgeoning', 'cold', 'fire', 'force', 'lightning', 'necrotic', 'piercing', 'poison', 'psychic', 'radiant', 'slashing', 'thunder'];
  const DICE = /^([1-9]\d?)d(4|6|8|10|12|20)$/;
  const addAttacks = (f, list) => (list || []).forEach((a) => addRow(f, 'atk', {
    name: a.name, level: String(a.level), ability: a.ability[0], ability2: a.ability[1] || '', hit: a.spell ? 'spell' : 'weapon',
    dice: a.dice || '', die: a.die || '', count: String(a.count || 1), type: a.type, range: a.range || '', noMod: !!a.noMod,
    extraDice: a.extra ? a.extra.dice : '', extraType: a.extra ? a.extra.type : 'force', power: a.power || '', note: a.note || '',
  }));
  /** The attack groups. from: the first class level, with unit ('Monk level'). */
  const onlyWith = (f, p) => input(f, `${p}power`, 'Only while this power is on (optional)', { max: 60, hint: 'The name of a power below. Empty: always shown.' });
  const attackRows = (f, { from, unit }) => `
      <h3>Attacks</h3>
      <p class="hint">An attack it gives, shown on the Combat card with its attack bonus and damage worked out (proficient, with the ability you choose).</p>
      ${rows(f, 'atk', 'Attack', 'name', { level: String(from), ability: 'str', hit: 'weapon', count: '1', type: 'force', extraType: 'force' }, (p) => input(f, `${p}name`, 'Name', { max: 60 })
        + select(f, `${p}level`, `From ${unit}`, levelsFrom(from), { narrow: true })
        + select(f, `${p}ability`, 'Ability', ABILITIES.map((a) => [a.key, a.name]), { narrow: true })
        + select(f, `${p}ability2`, 'Or the better of it and', [['', 'None'], ...ABILITIES.filter((a) => a.key !== f[`${p}ability`]).map((a) => [a.key, a.name])], { narrow: true })
        + select(f, `${p}hit`, 'Attack bonus', [['weapon', 'Like a weapon'], ['spell', 'Like a spell attack']], { narrow: true })
        + select(f, `${p}die`, 'Damage die', [['', 'Dice I type'], ...dieColumns(f), ['Martial Arts', 'The Monk’s Martial Arts die']])
        + (f[`${p}die`] ? select(f, `${p}count`, 'How many of that die', COUNT10, { narrow: true }) : input(f, `${p}dice`, 'Damage dice', { max: 6, hint: 'For example: 1d6.' }))
        + select(f, `${p}type`, 'Damage type', DAMAGE_TYPES.map((t) => [t, t]), { narrow: true })
        + tick(f, `${p}noMod`, 'No ability modifier on the damage')
        + input(f, `${p}range`, 'Range (optional)', { max: 40, hint: 'For example: 30/120 feet. Leave empty for a melee attack.' })
        + input(f, `${p}extraDice`, 'Extra damage dice (optional)', { max: 6, hint: 'Rolled with it, for example: 1d4.' })
        + (val(f, `${p}extraDice`) ? select(f, `${p}extraType`, 'Extra damage type', DAMAGE_TYPES.map((t) => [t, t]), { narrow: true }) : '')
        + input(f, `${p}note`, 'Note (optional)', { max: 200, hint: 'For example: bonus action, once per turn.' })
        + onlyWith(f, p))}`;
  const attacksFrom = (f) => filled(f, 'atk', 'name').map((n) => {
    const p = `atk${n}-`;
    return {
      name: val(f, `${p}name`), level: Number(f[`${p}level`]), ability: [f[`${p}ability`], ...(f[`${p}ability2`] && f[`${p}ability2`] !== f[`${p}ability`] ? [f[`${p}ability2`]] : [])],
      ...(f[`${p}hit`] === 'spell' ? { spell: true } : {}),
      ...(f[`${p}die`] ? { die: f[`${p}die`], count: Number(f[`${p}count`]) || 1 } : { dice: val(f, `${p}dice`).toLowerCase() }),
      type: f[`${p}type`], ...(val(f, `${p}range`) ? { range: val(f, `${p}range`) } : {}), ...(f[`${p}noMod`] ? { noMod: true } : {}),
      ...(val(f, `${p}extraDice`) ? { extra: { dice: val(f, `${p}extraDice`).toLowerCase(), type: f[`${p}extraType`] || 'force' } } : {}), ...(val(f, `${p}power`) ? { power: val(f, `${p}power`) } : {}),
      ...(val(f, `${p}note`) ? { note: val(f, `${p}note`) } : {}),
    };
  });
  function attackError(f) {
    for (const n of rowIds(f, 'atk')) {
      const p = `atk${n}-`;
      if (!val(f, `${p}name`)) { if (val(f, `${p}dice`) || val(f, `${p}note`)) return { message: 'Give this attack a name.', field: `${p}name` }; continue; }
      if (!f[`${p}die`] && !DICE.test(val(f, `${p}dice`).toLowerCase())) return { message: `Enter the damage dice of ${val(f, `${p}name`)}, like 1d6.`, field: `${p}dice` };
      if (val(f, `${p}extraDice`) && !DICE.test(val(f, `${p}extraDice`).toLowerCase())) return { message: 'Enter the extra damage dice like 1d4, or leave them empty.', field: `${p}extraDice` };
      const bad = badText(f, [`${p}name`, `${p}range`, `${p}note`, `${p}power`]);
      if (bad) return bad;
    }
    return null;
  }
  /** In words: "Spark Bolt (an attack on the Combat card from level 3)". */
  const attackText = (list, lo) => (list || []).map((a) => `${a.name} (an attack on the Combat card${a.level > (lo || 1) ? ` from level ${a.level}` : ''})`);

  // ---------- Powers switched on and off (POWER in docs/content-pack-format.md) ----------

  const POWER_STATS = () => Object.keys(WASD.rules.STAT_LABELS).filter((k) => !ABILITIES.some((a) => a.key === k)).map((k) => [k, WASD.rules.STAT_LABELS[k]]);
  const POWER_BONUS = [1, 2];
  const addPowers = (f, list) => (list || []).forEach((q) => addRow(f, 'pow', {
    name: q.name, level: String(q.level || 1), text: q.text, spends: q.spends || '', armor: q.armor || '', noShield: !!q.noShield,
    temp: q.tempPerLevel ? String(q.tempPerLevel) : '', group: q.group || '', free: q.freeSwitch ? String(q.freeSwitch) : '',
    advAttack: (q.advantage || []).includes('attack'), advCheck: (q.advantage || []).includes('check'), advSave: (q.advantage || []).includes('save'), weapon: q.weapon ? String(q.weapon) : '', stays: !!q.stays,
    ...Object.fromEntries((q.modifiers || []).slice(0, 2).flatMap((m, i) => [[`b${i + 1}stat`, m.stat], [`b${i + 1}by`, m.ability || String(m.value)]])),
  }));
  /** The amount of a power's bonus: a number, or an ability modifier. */
  const BONUS_BY = [...ABILITIES.map((a) => [a.key, `Your ${a.name} modifier (at least 1)`]), ...[1, 2, 3, 4, 5, 10, 15].map((n) => [String(n), `+${n}`])];
  /** feat: a feat's powers, which have no level. */
  const powerRows = (f, { from, unit, feat }) => `
      <h3>Powers switched on</h3>
      <p class="hint">A power the player starts and ends, like a rage. While it is on, its bonuses are added for you. It can spend a use of one of the limited uses above.</p>
      ${rows(f, 'pow', 'Power', 'name', { level: String(from), armor: '', b1stat: '', b2stat: '' }, (p) => input(f, `${p}name`, 'Name', { max: 60 })
        + (feat ? '' : select(f, `${p}level`, `From ${unit}`, levelsFrom(from), { narrow: true }))
        + input(f, `${p}text`, 'What it does', { max: 200, hint: 'Shown while it is on. For example: bonus action, lasts 1 minute.' })
        + input(f, `${p}spends`, 'Spends a use of (optional)', { max: 60, hint: 'The name of a limited use, for example the power’s own uses.' })
        + select(f, `${p}armor`, 'Works only', [['', 'In any armor'], ['light', 'In light armor or none'], ['none', 'Without armor']], { narrow: true })
        + tick(f, `${p}noShield`, 'Not with a shield')
        + select(f, `${p}temp`, 'Temporary hit points when it starts', [['', 'None'], ...COUNT10.map(([n]) => [n, `${n} for each ${feat ? 'level' : 'class level'}`])], { narrow: true })
        + input(f, `${p}group`, 'One of a group (optional)', { max: 60, hint: 'Powers with the same group name: only one is on at a time.' })
        + (val(f, `${p}group`) ? select(f, `${p}free`, 'Changing to another of the group is free', [['', 'Never'], ...levelsFrom(from).map(([n, t]) => [n, `From ${t.toLowerCase()}`])], { narrow: true }) : '')
        + POWER_BONUS.map((i) => select(f, `${p}b${i}stat`, `Bonus ${i} (optional)`, [['', 'None'], ...POWER_STATS()], { narrow: true })
          + (f[`${p}b${i}stat`] ? select(f, `${p}b${i}by`, `Bonus ${i} amount`, BONUS_BY, { narrow: true }) : '')).join('')
        + tick(f, `${p}advAttack`, 'Advantage on attack rolls') + tick(f, `${p}advCheck`, 'Advantage on ability checks') + tick(f, `${p}advSave`, 'Advantage on saving throws')
        + select(f, `${p}weapon`, 'Weapons, natural weapons and unarmed strikes: to hit and damage', [['', 'No bonus'], ['halfProf', '+ half the proficiency bonus'], ...[1, 2, 3, 4, 5].map((n) => [String(n), `+${n}`])], { narrow: true, hint: 'Not added to a magic weapon’s own bonus: the higher one counts.' })
        + tick(f, `${p}stays`, 'Stays on through rests'))}`;
  const powersFrom = (f) => filled(f, 'pow', 'name').map((n) => {
    const p = `pow${n}-`;
    const by = (i) => f[`${p}b${i}by`] || 'int';
    return {
      name: val(f, `${p}name`), level: Number(f[`${p}level`]), text: val(f, `${p}text`), ...(val(f, `${p}spends`) ? { spends: val(f, `${p}spends`) } : {}),
      ...(f[`${p}armor`] ? { armor: f[`${p}armor`] } : {}), ...(f[`${p}noShield`] ? { noShield: true } : {}),
      advantage: [['advAttack', 'attack'], ['advCheck', 'check'], ['advSave', 'save']].filter(([k]) => f[p + k]).map(([, v]) => v),
      ...(f[`${p}weapon`] ? { weapon: f[`${p}weapon`] === 'halfProf' ? 'halfProf' : Number(f[`${p}weapon`]) } : {}), ...(f[`${p}stays`] ? { stays: true } : {}),
      ...(f[`${p}temp`] ? { tempPerLevel: Number(f[`${p}temp`]) } : {}), ...(val(f, `${p}group`) ? { group: val(f, `${p}group`), ...(f[`${p}free`] ? { freeSwitch: Number(f[`${p}free`]) } : {}) } : {}),
      modifiers: POWER_BONUS.filter((i) => f[`${p}b${i}stat`]).map((i) => ({ stat: f[`${p}b${i}stat`], ...(/^\d+$/.test(by(i)) ? { value: Number(by(i)) } : { ability: by(i) }) })),
    };
  });
  function powerError(f) {
    for (const n of rowIds(f, 'pow')) {
      const p = `pow${n}-`;
      if (!val(f, `${p}name`)) { if (val(f, `${p}text`)) return { message: 'Give this power a name.', field: `${p}name` }; continue; }
      if (!val(f, `${p}text`)) return { message: `Write what ${val(f, `${p}name`)} does.`, field: `${p}text` };
      const bad = badText(f, [`${p}name`, `${p}text`, `${p}spends`, `${p}group`]);
      if (bad) return bad;
    }
    return null;
  }
  const powerGives = (q) => [WASD.rules.advantageWords(q.advantage || []), q.weapon ? `+${q.weapon === 'halfProf' ? ' half your proficiency bonus' : q.weapon} to hit and damage with weapons, natural weapons and unarmed strikes` : ''].filter(Boolean).join('; ');
  const powerText = (list, lo) => (list || []).map((q) => `${q.name} (a power to switch on, on the Combat card${q.level > (lo || 1) ? ` from level ${q.level}` : ''}${powerGives(q) ? `: ${powerGives(q)}` : ''})`);

  // ---------- Other speeds: climb, swim, fly (SPEEDS in docs/content-pack-format.md) ----------

  const SPEED_KINDS = ['climb', 'swim', 'fly'];
  const SPEED_FEET = [['', 'None'], ['walk', 'Equal to the walking speed'], ...[5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 60, 80, 90, 120].map((n) => [String(n), `${n} feet`])];
  const cap = (k) => k[0].toUpperCase() + k.slice(1);
  const SPEED_WORD = { climb: 'climbing', swim: 'swimming', fly: 'flying' };
  /** Fill the fields from saved speeds (one of each kind; p: a row's prefix, for a kind). */
  const addSpeeds = (f, list, p = '') => (list || []).forEach((x) => {
    if (f[`${p}spd-${x.kind}`]) return;
    f[`${p}spd-${x.kind}`] = String(x.feet); f[`${p}spd-${x.kind}-level`] = x.level ? String(x.level) : ''; f[`${p}spd-${x.kind}-note`] = x.note || '';
  });
  /** from: the first level (with unit), or null for a feat. */
  const speedFields = (f, { from, unit, p = '' } = {}) => group('Other speeds (optional)', `<p class="hint">Shown under Speed on the Combat card. Say when it works in the note, for example: while your wings are out.</p>${SPEED_KINDS.map((k) => select(f, `${p}spd-${k}`, `${cap(SPEED_WORD[k])} speed`, SPEED_FEET, { narrow: true })
    + (f[`${p}spd-${k}`] ? (from ? select(f, `${p}spd-${k}-level`, `From ${unit}`, levelsFrom(from), { narrow: true }) : '') + input(f, `${p}spd-${k}-note`, `${cap(SPEED_WORD[k])} speed: when (optional)`, { max: 100 }) : '')).join('')}`);
  const speedsFrom = (f, { from, p = '' } = {}) => SPEED_KINDS.filter((k) => f[`${p}spd-${k}`]).map((k) => ({
    kind: k, feet: f[`${p}spd-${k}`] === 'walk' ? 'walk' : Number(f[`${p}spd-${k}`]),
    ...(from ? { level: Math.max(from, Number(f[`${p}spd-${k}-level`]) || from) } : {}), ...(val(f, `${p}spd-${k}-note`) ? { note: val(f, `${p}spd-${k}-note`) } : {}),
  }));
  const speedError = (f, p = '') => badText(f, SPEED_KINDS.map((k) => `${p}spd-${k}-note`));
  const speedText = (list, lo) => (list || []).map((x) => `a ${SPEED_WORD[x.kind]} speed ${x.feet === 'walk' ? 'equal to the walking speed' : `of ${x.feet} feet`}${x.level > (lo || 1) ? ` from level ${x.level}` : ''}`);

  // ---------- A subclass's bonuses (BONUS in docs/content-pack-format.md): a number or an ability modifier, from a level, in some armor ----------

  const SUB_BY = [...ABILITIES.map((a) => [a.key, `Your ${a.name} modifier`]), ...[1, 2, 3, 4, 5, 10, 15, 20, -1, -2].map((n) => [String(n), WASD.signed(n)])];
  const SUB_ARMOR = [['', 'In any armor'], ['heavy', 'Only in heavy armor'], ['light', 'In light armor or none'], ['none', 'Without armor']];
  const addSubBonuses = (f, list) => (list || []).forEach((m) => addRow(f, 'sb', { stat: m.stat, by: m.ability || String(m.value), level: String(m.level), armor: m.armor || '' }));
  const subBonusRows = (f, { from, unit }) => `
      <h3>Bonuses</h3>
      <p class="hint">Added for you from a level, like +10 speed or your Charisma modifier to initiative. One can count only in some armor.</p>
      ${rows(f, 'sb', 'Bonus', 'stat', { stat: 'initiative', by: '1', level: String(from), armor: '' }, (p) => select(f, `${p}stat`, 'What changes', POWER_STATS())
        + select(f, `${p}by`, 'By how much', SUB_BY, { narrow: true }) + select(f, `${p}level`, `From ${unit}`, levelsFrom(from), { narrow: true })
        + select(f, `${p}armor`, 'When', SUB_ARMOR, { narrow: true }))}`;
  const subBonusesFrom = (f) => rowIds(f, 'sb').filter((n) => f[`sb${n}-stat`]).map((n) => {
    const p = `sb${n}-`;
    const by = f[`${p}by`] || '1';
    return { stat: f[`${p}stat`], ...(/^-?\d+$/.test(by) ? { value: Number(by) } : { ability: by }), level: Number(f[`${p}level`]), ...(f[`${p}armor`] ? { armor: f[`${p}armor`] } : {}) };
  });
  const subBonusText = (list, lo) => (list || []).map((m) => `${m.ability ? `+ your ${WASD.rules.abilityName(m.ability)} modifier` : WASD.signed(m.value)} ${WASD.rules.STAT_LABELS[m.stat]}${m.level > (lo || 1) ? ` from level ${m.level}` : ''}${m.armor ? ` (${SUB_ARMOR.find(([k]) => k === m.armor)[1].toLowerCase()})` : ''}`);

  // ---------- Extra damage added to a hit (EXTRA in docs/content-pack-format.md) ----------

  const EXTRA_BY = [['', 'No bonus'], ['prof', 'Your proficiency bonus'], ['level', 'Your class level'], ['halfLevel', 'Half your class level'],
    ...ABILITIES.map((a) => [a.key, `Your ${a.name} modifier`]), ...[1, 2, 3, 4, 5].map((n) => [String(n), `+${n}`])];
  const addExtraDamage = (f, list) => (list || []).forEach((x) => addRow(f, 'xd', {
    name: x.name, level: String(x.level), dice: x.dice || '', die: x.die || '', count: String(x.count || 1), by: x.bonus === undefined ? '' : String(x.bonus),
    type: x.types ? x.types[0] : x.type, type2: x.types ? x.types[1] : '', power: x.power || '', note: x.note || '' }));
  const extraRows = (f, { from, unit }) => `
      <h3>Extra damage</h3>
      <p class="hint">Damage added to a hit, like a smite or a curse: a row on the Combat card with its own Roll damage button. Say when it applies in the note.</p>
      ${rows(f, 'xd', 'Extra damage', 'name', { level: String(from), count: '1', by: '', type: 'weapon' }, (p) => input(f, `${p}name`, 'Name', { max: 60 })
        + select(f, `${p}level`, `From ${unit}`, levelsFrom(from), { narrow: true })
        + (dieColumns(f).length ? select(f, `${p}die`, 'Die', [['', 'Dice I type'], ...dieColumns(f)]) : '')
        + (f[`${p}die`] ? select(f, `${p}count`, 'How many of that die', COUNT10, { narrow: true }) : input(f, `${p}dice`, 'Dice (optional)', { max: 6, hint: 'For example: 1d6. Leave empty for a bonus only.' }))
        + select(f, `${p}by`, 'Plus', EXTRA_BY, { narrow: true })
        + select(f, `${p}type`, 'Damage type', [['weapon', 'The weapon’s type'], ...DAMAGE_TYPES.map((t) => [t, t])], { narrow: true })
        + (f[`${p}type`] && f[`${p}type`] !== 'weapon' ? select(f, `${p}type2`, 'Or the player chooses between it and', [['', 'No other type'], ...DAMAGE_TYPES.filter((t) => t !== f[`${p}type`]).map((t) => [t, t])], { narrow: true }) : '')
        + input(f, `${p}note`, 'When (optional)', { max: 200, hint: 'For example: once on each of your turns, when a weapon attack hits.' })
        + onlyWith(f, p))}`;
  const extraDamageFrom = (f) => filled(f, 'xd', 'name').map((n) => {
    const p = `xd${n}-`;
    const by = f[`${p}by`] || '';
    return {
      name: val(f, `${p}name`), level: Number(f[`${p}level`]),
      ...(f[`${p}die`] && dieColumns(f).some(([l]) => l === f[`${p}die`]) ? { die: f[`${p}die`], count: Number(f[`${p}count`]) || 1 } : val(f, `${p}dice`) ? { dice: val(f, `${p}dice`).toLowerCase() } : {}),
      ...(by ? { bonus: /^\d+$/.test(by) ? Number(by) : by } : {}),
      ...(f[`${p}type2`] && f[`${p}type`] !== 'weapon' && f[`${p}type2`] !== f[`${p}type`] ? { types: [f[`${p}type`], f[`${p}type2`]] } : { type: f[`${p}type`] || 'weapon' }), ...(val(f, `${p}power`) ? { power: val(f, `${p}power`) } : {}), ...(val(f, `${p}note`) ? { note: val(f, `${p}note`) } : {}),
    };
  });
  function extraError(f) {
    for (const n of rowIds(f, 'xd')) {
      const p = `xd${n}-`;
      if (!val(f, `${p}name`)) { if (val(f, `${p}dice`) || val(f, `${p}note`)) return { message: 'Give this extra damage a name.', field: `${p}name` }; continue; }
      if (val(f, `${p}dice`) && !f[`${p}die`] && !DICE.test(val(f, `${p}dice`).toLowerCase())) return { message: `Enter the dice of ${val(f, `${p}name`)} like 1d6, or leave them empty.`, field: `${p}dice` };
      if (!f[`${p}die`] && !val(f, `${p}dice`) && !f[`${p}by`]) return { message: `Give ${val(f, `${p}name`)} dice, a bonus or both.`, field: `${p}dice` };
      const bad = badText(f, [`${p}name`, `${p}note`]);
      if (bad) return bad;
    }
    return null;
  }
  const extraText = (list, lo) => (list || []).map((x) => `${x.name} (extra damage on the Combat card${x.level > (lo || 1) ? ` from level ${x.level}` : ''})`);

  // ---------- Companions: a creature that fights beside you (COMPANION in docs/content-pack-format.md) ----------

  const COMP_TRAITS = 4;
  const COMP_ATTACKS = 2;
  const SKILL_NAMES = () => WASD.rules.SKILLS.map((x) => x.name);
  const addCompanions = (f, list) => (list || []).forEach((c) => {
    const hp = c.hp || {};
    addRow(f, 'cmp', {
      name: c.name, level: String(c.level), kind: c.kind || '', feature: c.feature || '', ac: String(c.ac), acProf: !!c.acProf,
      acLevel: Object.keys(c.acAt || {})[0] || '', acMore: String(Object.values(c.acAt || {})[0] || ''), expert: (c.expertSkills || []).join(', '),
      hpBase: String(hp.base || 0), hpPer: String(hp.perLevel || 0), hpAbility: hp.ability || '', hpHigher: !!hp.higher, speed: c.speed || '',
      ...Object.fromEntries(ABILITIES.map((a) => [`score-${a.key}`, c.scores && c.scores[a.key] !== undefined ? String(c.scores[a.key]) : ''])),
      ...Object.fromEntries((c.saves || []).map((k) => [`save-${k}`, true])), skills: (c.skills || []).join(', '),
      ...Object.fromEntries((c.traits || []).slice(0, COMP_TRAITS).flatMap((t, i) => [[`t${i + 1}name`, t.name], [`t${i + 1}text`, t.text]])),
      ...Object.fromEntries((c.attacks || []).slice(0, COMP_ATTACKS).flatMap((a, i) => {
        const q = `a${i + 1}`;
        return [[`${q}name`, a.name], [`${q}hit`, typeof a.hit === 'number' ? 'number' : a.hit], [`${q}hitNum`, typeof a.hit === 'number' ? String(a.hit) : ''], [`${q}hitProf`, !!a.hitProf],
          [`${q}dice`, a.dice], [`${q}bonus`, String(a.bonus || 0)], [`${q}damageProf`, !!a.damageProf], [`${q}type`, a.type], [`${q}range`, a.range || ''], [`${q}note`, a.note || '']];
      })),
    });
  });
  const HIT_FROM = [['spell', 'Your spell attack'], ...ABILITIES.map((a) => [a.key, `Its ${a.name} modifier + your proficiency bonus`]), ['number', 'A number']];
  /** The companion groups. from: the first class level, with unit ('Ranger level'). */
  const companionRows = (f, { from, unit }) => `
      <h3>Companions</h3>
      <p class="hint">A creature that fights beside the character, shown on the Combat card with its own hit points. Its numbers can grow with the character. With two or more, the player chooses one.</p>
      ${rows(f, 'cmp', 'Companion', 'name', { level: String(from), ac: '10', hpBase: '0', hpPer: '0', a1hit: 'spell', a2hit: 'spell', a1type: 'piercing', a2type: 'piercing', a1bonus: '0', a2bonus: '0' }, (p) => input(f, `${p}name`, 'Name', { max: 60 })
        + select(f, `${p}level`, `From ${unit}`, levelsFrom(from), { narrow: true })
        + input(f, `${p}kind`, 'Size and type (optional)', { max: 60, hint: 'For example: Medium beast.' })
        + input(f, `${p}feature`, 'Feature that gives it (optional)', { max: 60, hint: 'An optional class feature that replaces this feature takes the companion away too.' })
        + number(f, `${p}ac`, 'Armor Class', { min: 1, max: 30 }) + tick(f, `${p}acProf`, 'Add your proficiency bonus to its Armor Class')
        + select(f, `${p}acLevel`, 'More Armor Class from (optional)', [['', 'No'], ...levelsFrom(from)], { narrow: true })
        + (f[`${p}acLevel`] ? select(f, `${p}acMore`, 'How much more', [1, 2, 3, 4, 5].map((n) => [String(n), `+${n}`]), { narrow: true }) : '')
        + number(f, `${p}hpBase`, 'Hit points', { min: 0, max: 999 })
        + number(f, `${p}hpPer`, `Hit points for each ${unit.toLowerCase()}`, { min: 0, max: 20 })
        + select(f, `${p}hpAbility`, 'Plus your ability modifier', [['', 'None'], ...ABILITIES.map((a) => [a.key, a.name])], { narrow: true })
        + tick(f, `${p}hpHigher`, 'Use the higher of the hit points and the hit points for each level, instead of adding them')
        + input(f, `${p}speed`, 'Speed', { max: 80, hint: 'For example: 40 ft., climb 40 ft.' })
        + group('Ability scores (optional)', ABILITIES.map((a) => number(f, `${p}score-${a.key}`, a.name, { min: 1, max: 30 })).join(''))
        + group('Saving throws it adds your proficiency bonus to', ABILITIES.map((a) => tick(f, `${p}save-${a.key}`, a.name)).join(''))
        + input(f, `${p}skills`, 'Skills it adds your proficiency bonus to (optional)', { max: 200, hint: 'Separate with commas, for example: Perception, Stealth.' })
        + input(f, `${p}expert`, 'Skills it adds twice your proficiency bonus to (optional)', { max: 200 })
        + group('Traits (optional)', Array.from({ length: COMP_TRAITS }, (_, i) => input(f, `${p}t${i + 1}name`, `Trait ${i + 1} name`, { max: 60 })
          + area(f, `${p}t${i + 1}text`, `Trait ${i + 1}: what it does`, { rows: 2, max: 800 })).join(''))
        + Array.from({ length: COMP_ATTACKS }, (_, i) => {
          const q = `${p}a${i + 1}`;
          return group(`Attack ${i + 1} (optional)`, input(f, `${q}name`, 'Name', { max: 60 })
            + select(f, `${q}hit`, 'To hit', HIT_FROM)
            + (f[`${q}hit`] === 'number' ? number(f, `${q}hitNum`, 'To hit bonus', { min: -5, max: 20 }) + tick(f, `${q}hitProf`, 'Add your proficiency bonus to hit') : '')
            + input(f, `${q}dice`, 'Damage dice', { max: 6, hint: 'For example: 1d8.' })
            + number(f, `${q}bonus`, 'Damage bonus', { min: -5, max: 20 }) + tick(f, `${q}damageProf`, 'Add your proficiency bonus to the damage')
            + select(f, `${q}type`, 'Damage type', DAMAGE_TYPES.map((t) => [t, t]), { narrow: true })
            + input(f, `${q}range`, 'Range (optional)', { max: 40, hint: 'For example: 5 ft.' })
            + input(f, `${q}note`, 'Note (optional)', { max: 200 }));
        }).join(''))}`;
  const companionsFrom = (f) => filled(f, 'cmp', 'name').map((n) => {
    const p = `cmp${n}-`;
    const scores = Object.fromEntries(ABILITIES.filter((a) => whole(f, `${p}score-${a.key}`) !== null).map((a) => [a.key, whole(f, `${p}score-${a.key}`)]));
    return {
      name: val(f, `${p}name`), level: Number(f[`${p}level`]), ...(val(f, `${p}kind`) ? { kind: val(f, `${p}kind`) } : {}), ...(val(f, `${p}feature`) ? { feature: val(f, `${p}feature`) } : {}),
      ac: whole(f, `${p}ac`), ...(f[`${p}acProf`] ? { acProf: true } : {}), ...(f[`${p}acLevel`] ? { acAt: { [f[`${p}acLevel`]]: Number(f[`${p}acMore`]) || 1 } } : {}),
      hp: { base: whole(f, `${p}hpBase`) || 0, perLevel: whole(f, `${p}hpPer`) || 0, ...(f[`${p}hpAbility`] ? { ability: f[`${p}hpAbility`] } : {}), ...(f[`${p}hpHigher`] ? { higher: true } : {}) },
      speed: val(f, `${p}speed`), ...(Object.keys(scores).length ? { scores } : {}),
      saves: ABILITIES.filter((a) => f[`${p}save-${a.key}`]).map((a) => a.key), skills: names(f[`${p}skills`]).map((x) => SKILL_NAMES().find((k) => k.toLowerCase() === x.toLowerCase()) || x),
      expertSkills: names(f[`${p}expert`]).map((x) => SKILL_NAMES().find((k) => k.toLowerCase() === x.toLowerCase()) || x),
      traits: Array.from({ length: COMP_TRAITS }, (_, i) => i + 1).filter((i) => val(f, `${p}t${i}name`)).map((i) => ({ name: val(f, `${p}t${i}name`), text: val(f, `${p}t${i}text`) })),
      attacks: Array.from({ length: COMP_ATTACKS }, (_, i) => `${p}a${i + 1}`).filter((q) => val(f, `${q}name`)).map((q) => ({
        name: val(f, `${q}name`), hit: f[`${q}hit`] === 'number' ? whole(f, `${q}hitNum`) || 0 : f[`${q}hit`] || 'spell', ...(f[`${q}hit`] === 'number' && f[`${q}hitProf`] ? { hitProf: true } : {}),
        dice: val(f, `${q}dice`).toLowerCase(), bonus: whole(f, `${q}bonus`) || 0, ...(f[`${q}damageProf`] ? { damageProf: true } : {}), type: f[`${q}type`] || 'piercing',
        ...(val(f, `${q}range`) ? { range: val(f, `${q}range`) } : {}), ...(val(f, `${q}note`) ? { note: val(f, `${q}note`) } : {}),
      })),
    };
  });
  function companionError(f) {
    const seen = [];
    for (const n of rowIds(f, 'cmp')) {
      const p = `cmp${n}-`;
      const name = val(f, `${p}name`);
      if (!name) { if (val(f, `${p}speed`) || val(f, `${p}kind`)) return { message: 'Give this companion a name.', field: `${p}name` }; continue; }
      if (seen.includes(name.toLowerCase())) return { message: `Two companions are called ${name}.`, field: `${p}name` };
      seen.push(name.toLowerCase());
      const ac = whole(f, `${p}ac`);
      if (ac === null || ac < 1 || ac > 30) return { message: `Enter the Armor Class of ${name}, from 1 to 30.`, field: `${p}ac` };
      const base = whole(f, `${p}hpBase`);
      const per = whole(f, `${p}hpPer`);
      if (base === null || base < 0 || base > 999) return { message: `Enter the hit points of ${name}, from 0 to 999.`, field: `${p}hpBase` };
      if (per === null || per < 0 || per > 20) return { message: `Enter the hit points for each level, from 0 to 20.`, field: `${p}hpPer` };
      if (!base && !per) return { message: `Give ${name} hit points.`, field: `${p}hpBase` };
      if (!val(f, `${p}speed`)) return { message: `Enter the speed of ${name}.`, field: `${p}speed` };
      for (const a of ABILITIES) {
        const v = whole(f, `${p}score-${a.key}`);
        if (val(f, `${p}score-${a.key}`) && (v === null || v < 1 || v > 30)) return { message: `${name}: a score is a whole number from 1 to 30.`, field: `${p}score-${a.key}` };
      }
      for (const id of [`${p}skills`, `${p}expert`]) {
        const unknown = names(f[id]).find((x) => !SKILL_NAMES().some((k) => k.toLowerCase() === x.toLowerCase()));
        if (unknown) return { message: `${unknown} isn’t a skill. Check the spelling.`, field: id };
      }
      const twice = names(f[`${p}expert`]).find((x) => names(f[`${p}skills`]).some((y) => y.toLowerCase() === x.toLowerCase()));
      if (twice) return { message: `${twice} is in both skill lists. Keep it in one.`, field: `${p}expert` };
      for (let i = 1; i <= COMP_TRAITS; i++) if (val(f, `${p}t${i}name`) && !val(f, `${p}t${i}text`)) return { message: `Write what ${val(f, `${p}t${i}name`)} does.`, field: `${p}t${i}text` };
      for (let i = 1; i <= COMP_ATTACKS; i++) {
        const q = `${p}a${i}`;
        if (!val(f, `${q}name`)) continue;
        const hit = f[`${q}hit`] || 'spell';
        if (ABILITIES.some((a) => a.key === hit) && whole(f, `${p}score-${hit}`) === null) return { message: `${val(f, `${q}name`)} uses its ${ABILITIES.find((a) => a.key === hit).name}: enter that score above.`, field: `${p}score-${hit}` };
        if (!DICE.test(val(f, `${q}dice`).toLowerCase())) return { message: `Enter the damage dice of ${val(f, `${q}name`)}, like 1d6.`, field: `${q}dice` };
      }
      const bad = badText(f, [`${p}name`, `${p}kind`, `${p}feature`, `${p}speed`, `${p}skills`, `${p}expert`, ...Array.from({ length: COMP_TRAITS }, (_, i) => [`${p}t${i + 1}name`, `${p}t${i + 1}text`]).flat(),
        ...Array.from({ length: COMP_ATTACKS }, (_, i) => [`${p}a${i + 1}name`, `${p}a${i + 1}range`, `${p}a${i + 1}note`]).flat()]);
      if (bad) return bad;
    }
    return null;
  }
  /** In words: "Test Hound (a companion on the Combat card from level 3)". */
  const companionText = (list, lo) => (list || []).map((c) => `${c.name} (a companion on the Combat card${c.level > (lo || 1) ? ` from level ${c.level}` : ''}${(list || []).length > 1 ? '; the player chooses one' : ''})`);

  WASD.formParts = { addSpeeds, speedFields, speedsFrom, speedError, speedText, subBonusRows, addSubBonuses, subBonusesFrom, subBonusText, extraRows, addExtraDamage, extraDamageFrom, extraError, extraText, companionRows, addCompanions, companionsFrom, companionError, companionText, powerRows, addPowers, powersFrom, powerError, powerText, attackRows, addAttacks, attacksFrom, attackError, attackText, parseValues, valuesText, columnsFrom, numericColumn, columnRows, columnsError, columnUses, dieColumns, dieField, usesCountFrom, listRows, listPicksFrom, addListPicks, listPickText, val, names, whole, input, number, area, select, tick, group, toggle, onSelect, levelsFrom, badText, rowIds, addRow, rowActions, rows, filled, addBonuses, bonusRows, bonusesFrom, bonusError, bonusText, USES, usesValue, usesFrom, usesError, againValue, againFrom, againField, artificeValues, artificeFields, artificeError, artificeFrom, artificeText };
})(window.WASD);
