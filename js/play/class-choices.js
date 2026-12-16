/*
 * class-choices.js: the pickers for class, subclass and race choices (js/data/choices.js).
 * One set of pickers is used in three places:
 *   - Features card: each choice with what is picked, "2 of 2 chosen" or "1 left to choose", and a
 *     Choose button that opens a one-step dialog (WASD.wizard).
 *   - Level Up: a "Class choices" step when the new level adds picks (all of them must be chosen).
 *   - New character: level 1 choices (Ranger favored enemy and terrain, High Elf cantrip), optional.
 *
 * Picks live in the dialog's fields as `one-<group>` (a single radio choice) or `choice-<group>`
 * (a list), and are saved to raw.choices[group].
 */
(function (WASD) {
  'use strict';

  const { esc } = WASD;
  const { orList, ordinal } = WASD.words;
  const P = () => WASD.spellPicker;

  /** One pick (radios) for option and skill groups that allow exactly one; lists otherwise. */
  // An optional group (optional class features to turn on) is always a list: one can be turned off again.
  const single = (g) => g.allowed === 1 && g.type !== 'spell' && !g.optional;
  const keyOf = (g) => (single(g) ? `one-${g.id}` : `choice-${g.id}`);

  /** A group's picks in the fields as a list: the list field if there is one, else the single pick. */
  function listOf(fields, id) {
    if (Array.isArray(fields[`choice-${id}`])) return fields[`choice-${id}`];
    return fields[`one-${id}`] ? [fields[`one-${id}`]] : [];
  }
  /** The picks for group g in a dialog's fields (an array). A group can grow from one pick to
   *  several (Favored Enemy at Ranger 6), so each form falls back on the other. */
  function picksFrom(fields, g) {
    if (single(g)) {
      if (`one-${g.id}` in fields) return fields[`one-${g.id}`] ? [fields[`one-${g.id}`]] : [];
      return listOf(fields, g.id).slice(0, 1);
    }
    return listOf(fields, g.id);
  }
  /** Copy every pick in the fields (any `one-` or `choice-` field) into raw.choices. */
  function applyAll(raw, fields) {
    raw.choices = raw.choices || {};
    const ids = new Set(Object.keys(fields).filter((k) => /^(one|choice)-/.test(k)).map((k) => k.replace(/^(one|choice)-/, '')));
    ids.forEach((id) => {
      const g = WASD.CHOICE_GROUPS[id];
      if (!g) return;
      raw.choices[id] = listOf(fields, id).filter((v) => typeof v === 'string' && v).slice();
    });
  }
  /** Dialog fields that start from the saved picks of every group on a sheet. */
  function initialFields(ch) {
    const f = {};
    (ch.choices || []).forEach((g) => {
      const ids = g.picks.map((p) => p.id);
      if (single(g)) f[`one-${g.id}`] = ids[0] || '';
      else f[`choice-${g.id}`] = ids;
    });
    return f;
  }
  /** Copy the picks of these groups from the fields into raw.choices. */
  function applyFields(raw, fields, groups) {
    raw.choices = raw.choices || {};
    groups.forEach((g) => { raw.choices[g.id] = picksFrom(fields, g).slice(0, g.allowed); });
  }

  /** Spells that group g (on sheet ch) can pick: fits the group, not already known otherwise. */
  function spellList(ch, g) {
    const sc = ch.spellcasting;
    const own = g.picks.map((p) => p.id);
    // Another class's spells don't get in the way: each class knows its own.
    const ofClass = ((sc && sc.spells) || []).filter((s) => !g.cls || !s.cls || s.cls === g.cls);
    const known = ofClass.map((s) => s.name).filter((n) => !own.includes(n));
    const maxSlot = g.maxSpell || 0;
    if (g.def.fromKnown) { // Spell Mastery, Signature Spells: from your spellbook
      const mine = ofClass.map((s) => s.name);
      return WASD.spells.filter((s) => WASD.spellFitsChoice(g.def, s, maxSlot) && mine.includes(s.name));
    }
    return WASD.spells.filter((s) => WASD.spellFitsChoice(g.def, s, maxSlot) && !known.includes(s.name));
  }
  function ruleHint(g) {
    const d = g.def;
    if (d.replacement) return `${d.summary} ${g.type === 'skill' ? 'Any skill' : 'Any tool'} you aren’t already proficient in.`;
    if (g.type === 'skill' && d.expertise) return `${d.list ? `Choose from ${orList(d.list)}. ` : ''}You become proficient in them, and your proficiency bonus is doubled for them. Skills you already have expertise in can’t be chosen.`;
    if (g.type === 'skill' && d.list) return `Choose from ${orList(d.list)}. Skills you are already proficient in can’t be chosen.`;
    if (g.type === 'skill') return 'Skills you are already proficient in are left out.';
    if (g.type === 'weapon' && d.allowKnown) return `${d.filter && (d.filter.without || []).length ? `Weapons without the ${orList(d.filter.without)} ${d.filter.without.length > 1 ? 'properties' : 'property'}${(d.filter.also || []).length ? `, and ${orList(d.filter.also.map((x) => (WASD.WEAPONS.find((w) => w.id === x) || { name: x }).name.toLowerCase()))}` : ''}` : 'Simple and martial weapons'}. You become proficient with any you aren’t proficient with yet.`;
    if (g.type === 'weapon') return 'Simple and martial weapons. Those you are already proficient with can’t be chosen.';
    if (g.type === 'skillOrLanguage') return `A skill${d.list ? ` (${orList(d.list)})` : ''} or a language for each pick. Those you already have can’t be chosen.`;
    if (g.type === 'skillOrTool') return 'Any mix of skills and tools. Those you are already proficient in can’t be chosen.';
    if (g.type === 'expertise') return 'Your proficiency bonus is doubled for the skills you choose. Only skills you are proficient in can be chosen.';
    if (g.type === 'spell' && d.fromKnown) return `${['', '1st', '2nd', '3rd'][d.exactLevel]}-level wizard spells in your spellbook.`;
    if (g.type === 'spell' && d.feat) {
      const once = d.innate ? ` You can cast it once per long rest without a spell slot${d.withSlots ? ', and with your spell slots' : ''}.` : '';
      const attack = d.attackOnly ? ' that need an attack roll' : '';
      if (d.className) return `${d.innate ? '1st-level spells' : 'Cantrips'}${attack} from the ${d.className.toLowerCase()} list.${once}`;
      if (attack) return `Cantrips${attack}, from any class’s list.`;
      return `Your feat’s text says which ${d.innate ? 'spells' : 'cantrips'} you can take, for example only from one class’s list.${once}`;
    }
    if (g.type === 'spell' && d.exactLevel) return `${ordinal(d.exactLevel)}-level spells from the ${d.className.toLowerCase()} list.`;
    if (g.type === 'spell') {
      const from = d.anyClass ? 'any class’s list' : `the ${d.className.toLowerCase()} list`;
      const lvl = d.maxLevel === 0 ? 'cantrips' : `cantrips or spells up to ${ordinal(g.maxSpell || 1)} level`;
      return `${lvl[0].toUpperCase()}${lvl.slice(1)} from ${from}. ${d.counted ? 'They count against your spells known.' : 'They don’t count against your spells known.'}`;
    }
    return g.summary;
  }
  /** "Arcana, History or Nature" */

  /**
   * The picker for group g (from sheet ch) in a dialog. opts.compact: a dropdown instead of
   * radios for one pick (New character, where there is less room).
   */
  function picker(g, state, ch, opts) {
    const f = state.fields;
    const legend = g.optional ? `${g.name}: turn on any you use` : g.allowed > 1 ? `${g.name}: choose ${g.allowed}` : `${g.name}: choose 1`;
    if (g.type === 'spell' && g.allowed === 1 && opts && opts.compact) {
      const id = `one-${g.id}`;
      const cur = listOf(f, g.id)[0] || '';
      return `<div class="field">
        <label for="${id}">${esc(g.name)}</label>
        <select class="input" id="${id}" name="${id}" aria-describedby="${id}-hint"><option value="">Choose later</option>
          ${spellList(ch, g).map((s) => `<option value="${esc(s.name)}"${cur === s.name ? ' selected' : ''}>${esc(s.name)}</option>`).join('')}</select>
        <p class="hint" id="${id}-hint">${esc(ruleHint(g))} You can also choose it later on the Features card.</p></div>`;
    }
    if (g.type === 'spell') {
      return P().picker(state, { key: `choice-${g.id}`, legend, list: spellList(ch, g), max: g.allowed, hint: ruleHint(g) });
    }
    const hint = ruleHint(g);
    const opt = g.options;
    if (single(g) && opts && opts.compact) {
      const id = `one-${g.id}`;
      return `<div class="field">
        <label for="${id}">${esc(g.name)}</label>
        <select class="input" id="${id}" name="${id}" aria-describedby="${id}-hint"><option value="">Choose later</option>
          ${opt.map((o) => `<option value="${esc(o.id)}"${picksFrom(f, g)[0] === o.id ? ' selected' : ''}${o.why ? ' disabled' : ''}>${esc(o.name)}${o.why ? ` (${esc(o.why)})` : ''}</option>`).join('')}</select>
        <p class="hint" id="${id}-hint">${hint ? `${esc(hint)} ` : ''}You can also choose later on the Features card.</p></div>`;
    }
    const chosen = picksFrom(f, g);
    // An option that can't be chosen yet says why in words ("Locked: needs ..."), is dimmed and comes after the others,
    // under its own heading. One already chosen stays with the others, so it can be removed.
    const locked = (o) => !!o.why && !chosen.includes(o.id);
    const LONG_TEXT = 220;
    const row = (o) => {
      const id = `${keyOf(g)}-${o.id.replace(/[^A-Za-z0-9]+/g, '-')}`;
      const off = locked(o);
      const reason = o.why ? `${off ? 'Locked: ' : ''}${o.why.charAt(0).toLowerCase() === o.why.charAt(0) ? o.why : o.why.charAt(0).toLowerCase() + o.why.slice(1)}` : '';
      const desc = o.summary || '';
      const describedBy = [reason ? `${id}-why` : '', desc ? `${id}-desc` : ''].filter(Boolean).join(' ');
      const input = single(g)
        ? `<input type="radio" name="one-${g.id}" id="${id}" value="${esc(o.id)}"${chosen.includes(o.id) ? ' checked' : ''}${o.why ? ' disabled' : ''}${describedBy ? ` aria-describedby="${describedBy}"` : ''}>`
        : `<input type="checkbox" id="${id}" data-wiz-action="pickChoice" data-group="${g.id}" data-max="${g.allowed}"${g.optional ? ' data-optional="1"' : ''} data-value="${esc(o.id)}" data-name="${esc(o.name)}"${chosen.includes(o.id) ? ' checked' : ''}${o.why ? ' disabled' : ''}${describedBy ? ` aria-describedby="${describedBy}"` : ''}>`;
      // A long text: its start here, all of it behind Read all (outside the label, so opening it doesn't tick the box).
      const long = desc.length > LONG_TEXT;
      const short = long ? `${desc.slice(0, desc.lastIndexOf(' ', LONG_TEXT - 40) > 0 ? desc.lastIndexOf(' ', LONG_TEXT - 40) : LONG_TEXT - 40)}…` : desc;
      return `<div class="choice${desc || reason ? '' : ' choice--inline'}${off ? ' choice--locked' : ''}${long ? ' choice--long' : ''}">${input}<label for="${id}"><strong>${esc(o.name)}</strong>${reason ? `
        <span class="choice__why" id="${id}-why">${off ? WASD.icon('lock') : ''}${esc(reason.charAt(0).toUpperCase() + reason.slice(1))}</span>` : ''}${desc ? `
        <span class="choice__desc choice__short" id="${id}-desc">${esc(short)}</span>` : ''}</label>${long ? `
        <details class="choice__more"><summary>Read all<span class="visually-hidden"> of ${esc(o.name)}</span></summary><p class="choice__desc">${esc(desc)}</p></details>` : ''}</div>`;
    };
    const open = opt.filter((o) => !locked(o));
    const shut = opt.filter(locked);
    // The locked ones are folded away (opened by the player, and kept open while the dialog redraws: lockedOpen).
    const rows = open.map(row).join('') + (shut.length ? `
      <details class="choice-locked" data-locked-group="${esc(g.id)}"${lockedOpen.has(g.id) ? ' open' : ''}>
        <summary class="choice-locked-head">Not available yet (${shut.length})</summary>
        <p class="hint">These need something first, like a higher level. They can be chosen once they don’t.</p>
        <div class="choice-locked__list">${shut.map(row).join('')}</div>
      </details>` : '');
    const count = single(g) ? '' : `<p class="hint" id="${keyOf(g)}-count"><strong>${g.optional ? `${chosen.length} turned on` : `${chosen.length} of ${g.allowed} chosen`}</strong></p>`;
    return `<fieldset class="choices class-choice">
      <legend>${esc(legend)}</legend>
      ${hint ? `<p class="hint">${esc(hint)}</p>` : ''}${count}${rows}</fieldset>`;
  }

  // Which "Not available yet" sections the player opened (by group), so a redraw after a pick keeps them open.
  const lockedOpen = new Set();
  document.addEventListener('toggle', (event) => {
    const d = event.target;
    if (!(d instanceof HTMLElement) || !d.dataset || !d.dataset.lockedGroup) return;
    if (d.open) lockedOpen.add(d.dataset.lockedGroup); else lockedOpen.delete(d.dataset.lockedGroup);
  }, true);

  /** Check or uncheck one option of a list group; never more than the limit. */
  function toggleChoice(state, el) {
    const key = `choice-${el.dataset.group}`;
    const max = Number(el.dataset.max);
    const v = el.dataset.value;
    const list = listOf(state.fields, el.dataset.group).slice();
    const i = list.indexOf(v);
    const optional = !!el.dataset.optional;
    if (i >= 0) { list.splice(i, 1); state.fields[key] = list; return optional ? `${el.dataset.name} turned off.` : `${el.dataset.name} removed. ${list.length} of ${max} chosen.`; }
    if (list.length >= max) return `You can choose ${max}. Remove one first.`;
    list.push(v); state.fields[key] = list;
    return optional ? `${el.dataset.name} turned on.` : `${el.dataset.name} chosen. ${list.length} of ${max} chosen.`;
  }
  const actions = { pickChoice: toggleChoice, pickSpell: (st, el) => P().toggle(st, el) };

  /** null when every group has all its picks, else { message, field }. */
  function checkFull(groups, fields) {
    for (const g of groups) {
      if (g.optional) continue; // turning on optional class features is up to the player
      const n = picksFrom(fields, g).length;
      if (n < g.allowed) {
        const first = document.querySelector(`#wizard-body [name="one-${g.id}"]:not([disabled]), #wizard-body [data-group="${g.id}"]:not([disabled]):not(:checked), #wizard-body [data-pick="choice-${g.id}"]:not(:checked)`);
        // Nothing left that can be chosen (no spell fits, every option is taken): it can't be asked for.
        const body = document.getElementById('wizard-body');
        if (!first && body && body.textContent.includes(g.name)) continue;
        return { message: g.allowed === 1 ? `Choose your ${g.name}.` : `Choose ${g.allowed} for ${g.name} (${n} chosen).`, field: first ? first.id : null };
      }
    }
    return null;
  }

  // ---------- Features card ----------

  /** The "Choices" section of the Features card. */
  function section(ch, h) {
    const groups = ch.choices || [];
    if (!groups.length) return '';
    const items = groups.map((g) => {
      const status = g.optional ? `${g.picks.length} of ${g.allowed} turned on` : g.left ? `${g.left} left to choose` : `${g.picks.length} of ${g.allowed} chosen${g.skippable && g.picks.length < g.allowed ? ', optional' : ''}`;
      const picks = g.picks.length
        ? `<ul class="plain-list plain-list--spaced">${g.picks.map((p) => `<li><strong>${esc(p.name)}</strong>${p.summary ? `<br>${esc(p.summary)}` : ''}</li>`).join('')}</ul>`
        : '<p class="muted">None chosen yet.</p>';
      return `<li class="choice-group">
        <p class="choice-group__head"><strong>${esc(g.name)}</strong> <span class="tag${g.left ? '' : ' tag--on'}">${esc(status)}</span></p>
        ${g.summary ? `<p class="hint">${esc(g.summary)}</p>` : ''}
        ${picks}
        <button type="button" class="btn btn--small" id="choose-${g.id}" data-action="choice-open" data-group="${g.id}" aria-haspopup="dialog">Choose ${esc(g.name)}</button>
      </li>`;
    }).join('');
    const left = groups.reduce((n, g) => n + g.left, 0);
    return `<${h}>Choices</${h}>
      ${left ? `<p class="callout">${WASD.icon('warning')} ${left} ${left === 1 ? 'choice is' : 'choices are'} still open. Press Choose to pick.</p>` : ''}
      <ul class="plain-list choice-groups">${items}</ul>`;
  }

  WASD.actions['choice-open'] = (btn) => {
    const id = btn.dataset.group;
    const g0 = (WASD.character.choices || []).find((x) => x.id === id);
    if (!g0) return;
    /** The sheet with the picks in the dialog, so prerequisites (Pact Boon...) update while choosing. */
    const sheetFor = (fields) => {
      const r = JSON.parse(JSON.stringify(WASD.raw));
      applyFields(r, fields, [g0]);
      return WASD.rules.derive(r);
    };
    WASD.wizard.open({
      title: 'Choices',
      finishLabel: 'Save',
      opener: btn,
      initial: initialFields(WASD.character),
      steps: [{
        title: g0.name,
        render: (state) => {
          const ch = sheetFor(state.fields);
          const g = (ch.choices || []).find((x) => x.id === id) || g0;
          return picker({ ...g, picks: g0.picks }, state, WASD.character);
        },
        actions,
      }],
      onFinish({ fields }) {
        WASD.updateCharacter((raw) => applyFields(raw, fields, [g0]));
        const g = (WASD.character.choices || []).find((x) => x.id === id);
        const names = g ? g.picks.map((p) => p.name) : [];
        WASD.announce(g0.optional ? `${g0.name}: ${names.length ? `${names.join(', ')} turned on` : 'none turned on'}.`
          : `${g0.name}: ${names.length ? names.join(', ') : 'nothing chosen'}. ${g ? `${g.picks.length} of ${g.allowed} chosen.` : ''}`.trim());
      },
      onCancel() { WASD.announce(`${g0.name} not changed.`); },
    });
  };

  // ---------- Level Up ----------

  /**
   * A Level Up step for the groups that gain picks. before: the sheet now; afterFor(fields): the sheet
   * after leveling with these fields (it must apply the picks, see applyTo).
   */
  function levelUpStep(before, afterFor, { title = 'Class choices', intro = 'New choices at this level. Earlier picks are kept and checked.' } = {}) {
    const had = (id) => { const g = (before.choices || []).find((x) => x.id === id); return g ? g.allowed : 0; };
    const gained = (fields) => (afterFor(fields).choices || []).filter((g) => g.allowed > had(g.id));
    return {
      title,
      rerenderOnChange: true, // a Pact Boon unlocks more options
      when: (st) => gained(st.fields).length > 0,
      render(state) {
        const after = afterFor(state.fields);
        return `<p>${intro}</p>
          ${gained(state.fields).map((g) => picker(g, state, after)).join('')}`;
      },
      actions,
      validate: (state) => checkFull(gained(state.fields), state.fields),
      gained,
    };
  }

  WASD.choiceUI = { picker, picksFrom, initialFields, applyFields, applyAll, section, levelUpStep, actions, checkFull, single };
})(window.WASD);
