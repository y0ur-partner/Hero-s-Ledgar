/*
 * spell-picker.js: choosing spells, shared by New character, Level Up and
 * "Change spells" on the Spellcasting card. Runs inside the step-by-step dialog
 * (js/wizard.js), so each list is one step with a heading like "Step 5 of 7".
 *
 * How many spells a character picks depends on the class (2014 rules, SRD class tables):
 *   known      Bard, Ranger, Sorcerer, Warlock: a fixed number of spells known
 *   prepared   Cleric, Druid, Paladin: prepare spells from the whole class list
 *              (ability modifier + level, or + half level for Paladins)
 *   spellbook  Wizard: 6 spells in the spellbook at 1st level, 2 more each level,
 *              and prepare some of them (Intelligence modifier + level)
 * With several classes, each class picks its own spells, as if it were the only one (`cls` below).
 * A class from a content pack (or a subclass that brings spellcasting) is known or prepared like these, and can choose
 * from other classes' lists too (an Eldritch Knight-style Fighter choosing from the Wizard list).
 * Cantrips are picked separately. Domain and oath spells are always prepared and
 * never count. Spells come from js/data/spells.js (SRD text) and the player's content packs.
 *
 * Each spell is a real checkbox with a visible label; its full text is in an
 * "About ..." disclosure. "Find a spell" filters the list as you type.
 */
(function (WASD) {
  'use strict';

  const { esc } = WASD;
  const LEVEL_NAME = ['Cantrips', '1st level', '2nd level', '3rd level', '4th level', '5th level', '6th level', '7th level', '8th level', '9th level'];
  const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);
  const { slug } = WASD;
  const levelOf = (name) => (WASD.rules.spellData(name) || { level: 0 }).level;

  /** "1st-level evocation · 1 action · 150 feet · Concentration · Ritual" */
  function facts(s) {
    return [
      s.level ? `${LEVEL_NAME[s.level].replace(' level', '')}-level ${s.school}` : `${cap(s.school)} cantrip`,
      s.castingTime, s.range,
      s.concentration ? 'Concentration' : '', s.ritual ? 'Ritual' : '', s.pack ? `From your pack ${s.pack}` : '',
    ].filter(Boolean).join(' · ');
  }

  /** The full SRD text in a native disclosure (works with the keyboard and screen readers). */
  function details(s) {
    return `
      <details class="spell-details">
        <summary>About ${esc(s.name)}</summary>
        <dl class="spell-facts">
          <div><dt>Casting time</dt><dd>${esc(s.castingTime)}</dd></div>
          <div><dt>Range</dt><dd>${esc(s.range)}</dd></div>
          <div><dt>Components</dt><dd>${esc(s.components)}</dd></div>
          <div><dt>Duration</dt><dd>${esc(s.duration)}</dd></div>
        </dl>
        ${s.text.map((p) => `<p>${esc(p)}</p>`).join('')}
        ${s.higher ? `<p><strong>At Higher Levels.</strong> ${esc(s.higher)}</p>` : ''}
        <p class="muted">Classes: ${esc(s.classes.join(', '))}</p>
      </details>`;
  }

  /**
   * A class's spells from minLevel to maxLevel, leaving out names in `except`. lists: the class's name, or the names of the
   * classes whose spells it chooses from. `extra`: more spells on its list (from its subclass or its content pack).
   */
  const listFor = (lists, minLevel, maxLevel, except, extra) => {
    const from = [].concat(lists);
    return WASD.spells.filter((s) => (s.classes.some((c) => from.includes(c)) || (extra || []).includes(s.name))
      && s.level >= minLevel && s.level <= maxLevel && !(except || []).includes(s.name));
  };

  /** One list of checkboxes, grouped by spell level. `key` is where the chosen names live in the dialog's state. */
  function picker(state, { key, legend, list, max, hint }) {
    const chosen = state.fields[key] || [];
    const filter = String(state.fields[`${key}Filter`] || '').trim().toLowerCase();
    const groups = {};
    list.forEach((s) => { (groups[s.level] = groups[s.level] || []).push(s); });
    const rows = Object.keys(groups).sort().map((lvl) => `
      <h3 class="spell-group">${LEVEL_NAME[lvl]}</h3>
      <ul class="spell-list">${groups[lvl].map((s) => {
        const id = `${key}-${slug(s.name)}`;
        const hidden = filter && !s.name.toLowerCase().includes(filter) ? ' hidden' : '';
        return `
        <li class="spell-row" data-spell-row="${key}" data-spell-name="${esc(s.name.toLowerCase())}"${hidden}>
          <div class="choice choice--inline">
            <input type="checkbox" id="${id}" data-wiz-action="pickSpell" data-pick="${key}" data-max="${max}" data-spell="${esc(s.name)}"${chosen.includes(s.name) ? ' checked' : ''}>
            <label for="${id}"><strong>${esc(s.name)}</strong> <span class="muted">${esc(facts(s))}</span></label>
          </div>
          ${details(s)}
        </li>`;
      }).join('')}</ul>`).join('');
    const count = max === Infinity ? `${chosen.length} chosen` : `${chosen.length} of ${max} chosen`;
    return `
      <fieldset class="spell-picker">
        <legend>${esc(legend)}</legend>
        <p class="hint" id="${key}-count"><strong>${count}</strong>${hint ? `. ${esc(hint)}` : ''}</p>
        <div class="field">
          <label for="${key}Filter">Find a spell by name</label>
          <input type="search" class="input" id="${key}Filter" name="${key}Filter" data-spell-filter="${key}" autocomplete="off" value="${esc(state.fields[`${key}Filter`] || '')}">
        </div>
        ${rows || '<p>No spells to choose from yet.</p>'}
      </fieldset>`;
  }

  // "Find a spell": hide rows that don't match while typing (no redraw, so focus stays in the box).
  document.addEventListener('input', (event) => {
    const box = event.target.closest('[data-spell-filter]');
    if (!box) return;
    const q = box.value.trim().toLowerCase();
    document.querySelectorAll(`[data-spell-row="${box.dataset.spellFilter}"]`).forEach((li) => { li.hidden = !!q && !li.dataset.spellName.includes(q); });
  });

  /** Check or uncheck a spell; never more than the limit. Returns what to announce. */
  function toggle(state, el) {
    const key = el.dataset.pick;
    const name = el.dataset.spell;
    const max = Number(el.dataset.max);
    const list = (state.fields[key] || []).slice();
    const i = list.indexOf(name);
    if (i >= 0) {
      list.splice(i, 1);
      state.fields[key] = list;
      if (key === 'pickSpells' && state.fields.pickPrepared) state.fields.pickPrepared = state.fields.pickPrepared.filter((n) => n !== name);
      return `${name} removed. ${list.length}${max === Infinity ? '' : ` of ${max}`} chosen.`;
    }
    if (list.length >= max) return `You can choose ${max}. Remove one first.`;
    list.push(name);
    state.fields[key] = list;
    return `${name} chosen. ${list.length}${max === Infinity ? '' : ` of ${max}`} chosen.`;
  }

  /**
   * What a character can pick, from a sheet (rules.derive) and the dialog's purpose:
   *   mode 'create' | 'levelup' | 'manage'; spellbookBefore = spells already in a Wizard's book;
   *   cls = the class to pick for (left out: the first class that casts).
   * -> { kind, abilityKey, cantripMax, spellMax, preparedMax, maxSpellLevel, lists, extra, always } or null for non-casters.
   */
  function rulesFor(ch, mode, spellbookBefore, cls) {
    const all = (ch && ch.spellcasting && ch.spellcasting.classes) || [];
    const sc = cls ? all.find((x) => x.name === cls) : all[0];
    if (!sc) return null;
    const { kind } = sc;
    let spellMax;
    if (kind === 'known') spellMax = sc.spellsKnown - (sc.countedGranted || 0); // Magical Secrets use some up
    else if (kind === 'prepared') spellMax = sc.preparedMax;
    else spellMax = mode === 'create' ? 6 : mode === 'levelup' ? (spellbookBefore || 0) + 2 : Infinity;
    return {
      kind,
      className: sc.name,
      abilityKey: sc.abilityKey,
      lists: sc.lists,
      cantripMax: sc.cantripsKnown || 0,
      spellMax,
      several: ch.identity.classes.length > 1,
      preparedMax: sc.preparedMax,
      maxSpellLevel: sc.maxSpellLevel,
      extra: sc.extraSpells,
      always: ch.spellcasting.spells.filter((x) => x.always && (!x.cls || x.cls === sc.name)).map((x) => x.name),
    };
  }

  /** The current picks of a sheet, as dialog fields: one class's (cls), or everything. */
  function currentPicks(ch, cls) {
    const own = ((ch.spellcasting || {}).spells || []).filter((x) => !x.always && (!cls || x.cls === cls));
    return {
      pickCantrips: own.filter((x) => x.level === 0).map((x) => x.name),
      pickSpells: own.filter((x) => x.level > 0).map((x) => x.name),
      pickPrepared: own.filter((x) => x.level > 0 && x.prepared).map((x) => x.name),
    };
  }

  /**
   * The dialog steps for picking spells. `getRules(state)` returns rulesFor(...) for the
   * character being built or changed (null = not a caster: the steps are hidden).
   * `only` limits which steps can show: e.g. ['cantrips', 'spells'] for Level Up.
   */
  function steps(getRules, only) {
    const can = (k) => !only || only.includes(k);
    const alwaysNote = (r) => (r.always.length ? `Always prepared, not counted: ${r.always.join(', ')}` : '');
    /** Too many picked (e.g. after going back and lowering an ability score)? */
    const tooMany = (st, key, max) => {
      const n = (st.fields[key] || []).length;
      return n > max ? { message: `That's ${n}, but you can choose ${max}. Remove ${n - max}.`, field: `${key}Filter` } : null;
    };
    return [
      {
        title: 'Cantrips',
        when: (st) => { const r = getRules(st); return can('cantrips') && !!r && r.cantripMax > 0; },
        render: (st) => {
          const r = getRules(st);
          return picker(st, { key: 'pickCantrips', legend: `Choose ${r.cantripMax} cantrips`, list: listFor(r.lists, 0, 0, r.always.filter((n) => !(st.fields.pickCantrips || []).includes(n)), r.extra), max: r.cantripMax, hint: 'Cantrips can be cast at will, without a spell slot' });
        },
        actions: { pickSpell: toggle },
        validate: (st) => tooMany(st, 'pickCantrips', getRules(st).cantripMax),
      },
      {
        title: 'Spells',
        when: (st) => { const r = getRules(st); return can('spells') && !!r && r.maxSpellLevel > 0 && r.spellMax > 0; },
        render: (st) => {
          const r = getRules(st);
          const label = { known: `Choose ${r.spellMax} spells you know`, prepared: `Prepare up to ${r.spellMax} spells`, spellbook: r.spellMax === Infinity ? 'Spells in your spellbook' : `Choose ${r.spellMax} spells for your spellbook` }[r.kind];
          const hint = {
            known: `Up to ${LEVEL_NAME[r.maxSpellLevel]}, the highest ${r.several ? `your ${r.className.toLowerCase()} level allows` : 'slot you have'}`,
            prepared: `${r.several ? `Up to ${LEVEL_NAME[r.maxSpellLevel]}, the highest your ${r.className.toLowerCase()} level allows. ` : ''}Change them after a long rest. ${alwaysNote(r)}`.trim(),
            spellbook: r.spellMax === Infinity ? 'Add spells you have copied into your book' : 'You prepare some of them on the next step',
          }[r.kind];
          return picker(st, { key: 'pickSpells', legend: label, list: listFor(r.lists, 1, r.maxSpellLevel, r.always, r.extra), max: r.spellMax, hint });
        },
        actions: { pickSpell: toggle },
        validate: (st) => tooMany(st, 'pickSpells', getRules(st).spellMax),
      },
      {
        title: 'Prepared spells',
        when: (st) => { const r = getRules(st); return can('prepared') && !!r && r.kind === 'spellbook' && r.maxSpellLevel > 0; },
        render: (st) => {
          const r = getRules(st);
          const book = (st.fields.pickSpells || []).map((n) => WASD.rules.spellData(n)).filter(Boolean);
          return picker(st, { key: 'pickPrepared', legend: `Prepare up to ${r.preparedMax} spells from your spellbook`, list: book, max: r.preparedMax, hint: 'Change them after a long rest' });
        },
        actions: { pickSpell: toggle },
        validate: (st) => tooMany(st, 'pickPrepared', getRules(st).preparedMax),
      },
    ];
  }

  /**
   * Save picks into a raw character: its spell list becomes the cantrips and spells picked.
   * Wizards also keep which spellbook spells are prepared. With several classes, pass the class:
   * only its spells are replaced, and the new ones are marked with it.
   */
  function apply(raw, fields, kind, abilityKey, cls) {
    const cantrips = (fields.pickCantrips || []).map((name) => ({ name, level: 0 }));
    const prepared = fields.pickPrepared || [];
    const spells = (fields.pickSpells || []).map((name) => ({
      name, level: levelOf(name), ...(kind === 'spellbook' ? { prepared: prepared.includes(name) } : {}),
    }));
    const { granted, ...had } = raw.spellcasting || {}; // granted: only a feat's or race's spells until now
    const sc = { ability: abilityKey, slots: [], ...had };
    const classes = WASD.classesOf(raw);
    const mine = cantrips.concat(spells);
    if (classes.length > 1) {
      const name = cls || classes[0].name;
      const others = (sc.spells || []).filter((x) => (x.cls || classes[0].name) !== name);
      sc.spells = others.concat(mine.map((x) => ({ ...x, cls: name })));
    } else sc.spells = mine;
    raw.spellcasting = sc;
  }

  /** Suggested level 1 picks for a class (js/data/classes.js), trimmed to what the rules allow. */
  function suggestedPicks(className, r) {
    const sug = (WASD.castingOf(className) || {}).suggested || {};
    const cantrips = (sug.cantrips || []).filter((n) => !(r && r.always.includes(n))).slice(0, r ? r.cantripMax : undefined);
    const spells = (sug.spells || []).filter((n) => !(r && r.always.includes(n))).slice(0, r && r.spellMax !== Infinity ? r.spellMax : undefined);
    const prepared = (sug.prepared || []).filter((n) => spells.includes(n)).slice(0, r ? r.preparedMax : undefined);
    return { pickCantrips: cantrips, pickSpells: spells, pickPrepared: prepared };
  }

  WASD.spellPicker = { steps, apply, rulesFor, currentPicks, suggestedPicks, details, facts, listFor, LEVEL_NAME, picker, toggle };
})(window.WASD);
