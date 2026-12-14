/*
 * pack-casting.js: the spellcasting part of the content pack forms, for a class (js/packs/forms/pack-classes.js) and for a subclass
 * that brings spellcasting to a class that doesn't cast (js/packs/forms/pack-forms.js). The saved shape is CASTING in docs/content-pack-format.md.
 *   fields(casting)               a saved spellcasting as form fields
 *   render(f, { lo, unit, self, lists })   the fields: the kind of caster, ability, level, spells known or prepared, cantrips
 *   listPicker(f, self)           the class's own spell list: other classes' lists, and spells ticked one by one
 *   from(f, self)                 the form as a saved spellcasting, or null for none
 *   error(f)                      the first problem, as a wizard error
 *   words(casting)                in words, for the Review step and the Content packs page
 *   slotTable(casting, unit)      the spell slots it gives, by level, to check against the book
 * The app only offers kinds of caster it can work out; the numbers by level (cantrips, spells known, pact slots) are typed in.
 */
(function (WASD) {
  'use strict';

  const { esc, slug } = WASD;
  const { input, select, tick, group, levelsFrom } = WASD.formParts;
  const ABILITIES = WASD.rules.ABILITIES;
  const { abilityName } = WASD.rules;
  const ORD = ['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th'];

  const TYPES = [
    ['', 'Doesn’t cast spells'],
    ['full', 'Full caster, like a Wizard'],
    ['half', 'Half caster, like a Paladin'],
    ['halfUp', 'Half caster, rounded up'],
    ['third', 'Third caster'],
    ['pact', 'Pact Magic, like a Warlock'],
  ];
  /** What each kind means, under the list. Multiclassing: js/data/multiclass.js (WASD.CASTER_SHARE). */
  const TYPE_HINTS = {
    '': 'Choose a kind of caster to give spells.',
    full: 'Spell slots from the full casters’ table, up to 9th level. With other classes it counts all its levels.',
    half: 'Spell slots from the Paladin’s table, from 2nd level and up to 5th level. With other classes it counts half its levels, rounded down.',
    halfUp: 'Spell slots of a full caster of half its level, rounded up, so it has slots at 1st level, up to 5th level. With other classes it counts half its levels, rounded up.',
    third: 'Spell slots of a full caster of a third of its level, rounded up, up to 4th level. With other classes it counts a third of its levels, rounded down.',
    pact: 'Its own slots, all of one level, that come back on a short rest. You type how many and their level. They stay apart from other classes’ slots.',
  };
  const PREPARE = [['level', 'Prepares spells: ability modifier + its level'], ['halfLevel', 'Prepares spells: ability modifier + half its level, rounded down'], ['known', 'Knows a number of spells, by level']];
  const ABILITY_OPTIONS = [['', 'Choose'], ...ABILITIES.map((a) => [a.key, a.name])];
  // With another Pact Magic class (a Warlock): keep apart, or add a share of its levels to that class's (WASD.PACT_SHARE).
  const PACT_SHARES = [['', 'Keep its slots apart'], ['third', 'Add a third of its levels (rounded down)'], ['half', 'Add half its levels (rounded down)'], ['all', 'Add all its levels']];
  const SHARE_WORDS = { third: 'a third of its levels', half: 'half its levels', all: 'all its levels' };

  /** "1: 2, 10: 3" -> { values: { 1: 2, 10: 3 } }, or { error } in plain words. Empty text is no values. */
  function parseNumbers(s, lo, hi) {
    const out = {};
    const parts = String(s || '').split(/[,;\n]/).map((x) => x.trim()).filter(Boolean);
    for (const part of parts) {
      const m = part.match(/^(?:level\s+)?(\d{1,2})\s*[:=]\s*(\d{1,3})$/i);
      if (!m) return { error: `“${part}” should look like 5: 3, the level, a colon, then a whole number.` };
      const l = Number(m[1]);
      const n = Number(m[2]);
      if (l < 1 || l > 20) return { error: `${l} isn’t a level from 1 to 20.` };
      if (out[l] !== undefined) return { error: `Level ${l} is in the list twice.` };
      if (n < lo || n > hi) return { error: `${n} at level ${l} should be from ${lo} to ${hi}.` };
      out[l] = n;
    }
    return { values: out };
  }
  const numbersText = (values) => Object.keys(values || {}).map(Number).sort((a, b) => a - b).map((l) => `${l}: ${values[l]}`).join(', ');
  // The number fields: id, label, lowest and highest number, and an example.
  const NUMBERS = {
    castCantrips: ['Cantrips known by level (optional)', 0, 20, '1: 2, 10: 3'],
    castKnown: ['Spells known by level', 0, 60, '1: 2, 2: 3, 3: 4'],
    castPactSlots: ['Pact slots by level', 0, 9, '1: 1, 2: 2'],
    castPactLevel: ['Level of the pact slots, by level', 1, 9, '1: 1, 3: 2, 5: 3'],
  };
  const shown = (f) => ({ castCantrips: true, castKnown: f.castPrepare === 'known', castPactSlots: f.castType === 'pact', castPactLevel: f.castType === 'pact' });

  // ---------- Fields ----------

  function fields(c) {
    if (!c) return { castType: '', castAbility: '', castFrom: '', castPrepare: 'level', castSpells: [], castListsSaved: [] };
    const f = {
      castType: c.type, castAbility: c.ability, castFrom: String(c.from), castPrepare: c.prepare, castRitual: !!c.ritual,
      castCantrips: numbersText(c.cantrips), castKnown: numbersText(c.known), castPactSlots: numbersText(c.pactSlots), castPactLevel: numbersText(c.pactLevel), castPactShare: c.pactShare || '',
      castSpells: (c.spells || []).slice(), castListsSaved: (c.lists || []).slice(),
    };
    (c.lists || []).forEach((n) => { f[`castList-${slug(n)}`] = true; });
    return f;
  }
  /** The classes whose lists it can choose from: those that cast now, and any it already names (their pack may be off). */
  const listOptions = (f, self) => [...Object.keys(WASD.classData).filter((c) => WASD.classData[c].casting), ...(f.castListsSaved || [])]
    .filter((c, i, all) => all.findIndex((x) => slug(x) === slug(c)) === i && slug(c) !== slug(self || ''));

  /** The fields. lo: the first level it can start at; unit: 'class level' or 'Fighter level'. lists: show the class lists here too. */
  function render(f, { lo = 1, unit = 'class level', self = '', lists = false } = {}) {
    const on = !!f.castType;
    const numberField = (id) => {
      const [label, , , example] = NUMBERS[id];
      return input(f, id, label, { max: 300, hint: `The ${unit}, a colon and the number, with commas between, for example: ${example}. Each number lasts until the next.` });
    };
    return `
      ${select(f, 'castType', 'Spellcasting', TYPES, { hint: TYPE_HINTS[f.castType || ''] })}
      ${on ? `
        ${select(f, 'castAbility', 'Spellcasting ability', ABILITY_OPTIONS, { narrow: true })}
        ${select(f, 'castFrom', `Casts spells from ${unit}`, levelsFrom(lo), { narrow: true })}
        ${select(f, 'castPrepare', 'Spells', PREPARE)}
        ${Object.keys(NUMBERS).filter((id) => shown(f)[id]).map(numberField).join('')}
        ${f.castType === 'pact' ? select(f, 'castPactShare', 'With another Pact Magic class, like the Warlock', PACT_SHARES, { hint: 'If its book says to add its levels to the other class’s level and use that class’s table for pact slots and their level, choose how many. Otherwise its slots stay apart, and only the first class’s count.' }) : ''}
        ${group('Rituals', tick(f, 'castRitual', 'Can cast a ritual spell it knows or has prepared as a ritual'))}
        ${lists ? listBoxes(f, self) : ''}` : ''}`;
  }
  const listBoxes = (f, self) => {
    const options = listOptions(f, self);
    return options.length ? group('Spell lists it chooses from', `<p class="hint">Its spells come from the lists you check, and from spells in your packs made for it.</p>${options.map((c) => tick(f, `castList-${slug(c)}`, `${c} spells`)).join('')}`) : '';
  };

  /** The class's own list: other classes' lists, then single spells to tick. Uses the spell picker's filter and toggle (js/play/spell-picker.js). */
  function listPicker(f, self) {
    const lists = listOptions(f, self).filter((c) => f[`castList-${slug(c)}`]);
    const covered = (s) => s.classes.some((c) => lists.includes(c) || slug(c) === slug(self || ''));
    const chosen = f.castSpells || [];
    const spells = WASD.spells.filter((s) => !covered(s));
    const groups = {};
    spells.forEach((s) => { (groups[s.level] = groups[s.level] || []).push(s); });
    const filter = String(f.castSpellsFilter || '').trim().toLowerCase();
    const rows = Object.keys(groups).sort((a, b) => a - b).map((lvl) => `
      <h3 class="spell-group">${WASD.spellPicker.LEVEL_NAME[lvl]}</h3>
      <ul class="spell-list">${groups[lvl].map((s) => {
        const id = `castSpells-${slug(s.name)}`;
        return `
        <li class="spell-row" data-spell-row="castSpells" data-spell-name="${esc(s.name.toLowerCase())}"${filter && !s.name.toLowerCase().includes(filter) ? ' hidden' : ''}>
          <div class="choice choice--inline">
            <input type="checkbox" id="${id}" data-wiz-action="pickSpell" data-pick="castSpells" data-max="Infinity" data-spell="${esc(s.name)}"${chosen.includes(s.name) ? ' checked' : ''}>
            <label for="${id}"><strong>${esc(s.name)}</strong> <span class="muted">${esc(WASD.spellPicker.facts(s))}</span></label>
          </div>
        </li>`;
      }).join('')}</ul>`).join('');
    return `
      ${listBoxes(f, self)}
      <fieldset class="spell-picker">
        <legend>More spells on its list</legend>
        <p class="hint" id="castSpells-count"><strong>${chosen.length} chosen</strong>. ${lists.length ? `Spells on the ${esc(WASD.listNames(lists))} ${lists.length === 1 ? 'list' : 'lists'} aren’t shown: they are on its list already.` : 'Check the spells it can choose from.'}</p>
        <div class="field">
          <label for="castSpellsFilter">Find a spell by name</label>
          <input type="search" class="input" id="castSpellsFilter" name="castSpellsFilter" data-spell-filter="castSpells" autocomplete="off" value="${esc(f.castSpellsFilter || '')}">
        </div>
        ${rows || '<p>No other spells to choose from.</p>'}
      </fieldset>`;
  }

  // ---------- Reading the form ----------

  function from(f, self) {
    if (!f.castType) return null;
    const nums = (id) => (shown(f)[id] ? parseNumbers(f[id], NUMBERS[id][1], NUMBERS[id][2]).values || {} : {});
    const lists = listOptions(f, self).filter((c) => f[`castList-${slug(c)}`]);
    const out = { ability: f.castAbility, type: f.castType, from: Number(f.castFrom) || 1, prepare: f.castPrepare || 'level' };
    if (Object.keys(nums('castCantrips')).length) out.cantrips = nums('castCantrips');
    if (out.prepare === 'known') out.known = nums('castKnown');
    if (out.type === 'pact') { out.pactSlots = nums('castPactSlots'); out.pactLevel = nums('castPactLevel'); if (SHARE_WORDS[f.castPactShare]) out.pactShare = f.castPactShare; }
    if (lists.length) out.lists = lists;
    // Spells ticked here, plus any an imported class names that aren't in use now (their pack may be off).
    if ((f.castSpells || []).length) out.spells = f.castSpells.slice();
    if (f.castRitual) out.ritual = true;
    return out;
  }

  function error(f) {
    if (!f.castType) return null;
    if (!f.castAbility) return { message: 'Choose the spellcasting ability.', field: 'castAbility' };
    for (const id of Object.keys(NUMBERS).filter((x) => shown(f)[x])) {
      const r = parseNumbers(f[id], NUMBERS[id][1], NUMBERS[id][2]);
      if (r.error) return { message: r.error, field: id };
      const empty = !Object.keys(r.values).length;
      if (empty && id === 'castKnown') return { message: 'Enter how many spells it knows at each level where that changes, for example 1: 2, 2: 3.', field: id };
      if (empty && id === 'castPactSlots') return { message: 'Enter how many pact slots it has, for example 1: 1, 2: 2.', field: id };
      if (empty && id === 'castPactLevel') return { message: 'Enter the level of the pact slots, for example 1: 1, 3: 2.', field: id };
    }
    return null;
  }

  // ---------- In words ----------

  const TYPE_WORDS = { full: 'full caster', half: 'half caster', halfUp: 'half caster (rounded up)', third: 'third caster', pact: 'Pact Magic' };
  /** "Spellcasting: half caster (rounded up) with Intelligence from level 1, prepares Intelligence modifier + half its level, cantrips by level" */
  function words(c) {
    if (!c) return '';
    const how = c.prepare === 'known' ? 'spells known by level' : `prepares ${abilityName(c.ability)} modifier + ${c.prepare === 'halfLevel' ? 'half its level' : 'its level'}`;
    const list = [...(c.lists || []).map((n) => `${n} spells`), ...((c.spells || []).length ? [`${c.spells.length} more ${c.spells.length === 1 ? 'spell' : 'spells'}`] : [])];
    return `spellcasting: ${TYPE_WORDS[c.type]} with ${abilityName(c.ability)} from level ${c.from}, ${how}${c.cantrips ? ', cantrips by level' : ''}${c.ritual ? ', ritual casting' : ''}${c.pactShare ? `, adding ${SHARE_WORDS[c.pactShare]} to another Pact Magic class’s level` : ''}${list.length ? `, choosing from ${WASD.listNames(list)}` : ''}`;
  }

  /** A saved spellcasting in the shape js/data/classes.js reads (only what slots need). */
  const table = (values) => { const out = []; let now = null; for (let l = 1; l <= 20; l++) { if (values && values[l] !== undefined) now = values[l]; out.push(now); } return out; };
  const forSlots = (c) => ({ type: c.type, from: c.from, ...(c.type === 'pact' ? { pactCount: table(c.pactSlots), pactLevel: table(c.pactLevel) } : {}) });

  /** The spell slots by level, as a table with a row for each level where they change. */
  function slotTable(c, unit) {
    if (!c) return '';
    const t = forSlots(c);
    const rows = [];
    let last = '';
    for (let l = 1; l <= 20; l++) {
      const slots = (WASD.slotsAt(t, l) || []).filter((s) => s.total > 0);
      const text = slots.map((s) => `${s.total} × ${ORD[s.level]}`).join(', ');
      if (text !== last) rows.push([l, slots]);
      last = text;
    }
    const most = Math.max(0, ...rows.flatMap(([, s]) => s.map((x) => x.level)));
    if (!most) return '<p>It has no spell slots at any level yet.</p>';
    const cols = c.type === 'pact' ? ['Slots', 'Slot level'] : Array.from({ length: most }, (_, i) => `${ORD[i + 1]} level`);
    const cells = (slots) => (c.type === 'pact'
      ? [slots[0] ? slots[0].total : 0, slots[0] ? ORD[slots[0].level] : '–']
      : Array.from({ length: most }, (_, i) => (slots.find((s) => s.level === i + 1) || { total: '–' }).total));
    return `
      <div class="table-scroll" tabindex="0" role="region" aria-labelledby="cast-slots-caption">
        <table class="data-table">
          <caption id="cast-slots-caption">Spell slots by ${esc(unit)}, where they change. Check them against your book.</caption>
          <thead><tr><th scope="col">From ${esc(unit)}</th>${cols.map((x) => `<th scope="col">${esc(x)}</th>`).join('')}</tr></thead>
          <tbody>${rows.map(([l, slots]) => `<tr><th scope="row">${l}</th>${cells(slots).map((x) => `<td>${esc(String(x))}</td>`).join('')}</tr>`).join('')}</tbody>
        </table>
      </div>`;
  }

  WASD.castingForm = { fields, render, listPicker, from, error, words, slotTable, parseNumbers };
})(window.WASD);
