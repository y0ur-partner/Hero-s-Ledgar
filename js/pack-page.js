/*
 * pack-page.js: the Content packs page (#/content). Add, edit, turn on or off, export, import and delete the
 * player's own classes, subclasses, spells, feats, backgrounds, items, races, subraces and option lists. The data is
 * in js/packs.js, the dialogs in js/pack-forms.js, js/pack-classes.js, js/feats.js, js/items.js, js/races.js and js/lists.js.
 */
(function (WASD) {
  'use strict';

  const { esc, slug } = WASD;
  const K = WASD.packs;
  const F = WASD.packForms;
  let importError = '';

  const many = (n, one, more) => `${n} ${n === 1 ? one : more || `${one}s`}`;
  const countText = (p) => K.KIND_NAMES.filter((k) => p[k].length).map((k) => many(p[k].length, K.KINDS[k].one, K.KINDS[k].many)).join(', ') || 'Empty';
  const packOf = (el) => K.list().find((p) => p.id === el.dataset.pack);
  const keyOf = (kind, s) => (kind === 'subclasses' || kind === 'classOptions' ? `${slug(s.class)}-${slug(s.name)}` : kind === 'subraces' ? `${slug(s.race)}-${slug(s.name)}` : slug(s.name));
  const entryOf = (el) => { const p = packOf(el); return p && p[el.dataset.kind].find((s) => keyOf(el.dataset.kind, s) === el.dataset.entry); };
  /** Does a character use an entry? Items aren't here: a character has its own copy, which stays. */
  const USES = {
    classes: (ch, s) => ch.identity.classes.some((c) => c.name === s.name),
    subclasses: (ch, s) => ch.identity.classes.some((c) => c.name === s.class && c.subclass === s.name),
    classOptions: (ch, s) => ch.choices.some((g) => g.id === `optional-${slug(s.class)}` && g.picks.some((x) => x.id === slug(s.name))),
    spells: (ch, s) => ((ch.spellcasting || {}).spells || []).some((x) => x.name === s.name),
    feats: (ch, s) => ch.feats.some((x) => x.name === s.name),
    backgrounds: (ch, s) => ch.identity.background === s.name,
    races: (ch, s) => ch.identity.race === s.name,
    subraces: (ch, s) => K.same(ch.identity.race, s.race) && ch.identity.subrace === s.name,
    lists: (ch, s) => (s.addsTo
      ? ch.choices.some((g) => g.id === K.addsToGroup(s.addsTo) && g.picks.some((x) => s.options.some((o) => WASD.slug(o.name) === x.id)))
        // A fighting style can also be a class's own pick.
        || (s.addsTo === 'Fighting Style' && !!ch.fightingStyle && ch.fightingStyle.chosen.some((x) => s.options.some((o) => K.same(o.name, x.name))))
      : ch.choices.some((g) => g.id === K.listGroup(s.name) && g.picks.length)),
    conditions: (ch, s) => (ch.combat.customConditions || []).some((x) => K.same(x.name, s.name)),
  };
  const usersOf = (kind, s) => (K.clashOf(s) || !USES[kind] ? [] : WASD.charactersWith((ch) => USES[kind](ch, s)));
  const packUsers = (p) => [...new Set(K.KIND_NAMES.flatMap((k) => p[k].flatMap((s) => usersOf(k, s))))];
  const usedBy = (list) => (list.length ? `${WASD.listNames(list)} ${list.length === 1 ? 'uses' : 'use'} it.` : '');

  /** The dialog for a kind of entry: F.class, F.subclass, F.classOption, F.spell, F.feat, F.background, F.item, F.race, F.subrace or F.list. */
  const formOf = (kind) => (kind === 'lists' ? F.list : kind === 'classOptions' ? F.classOption : F[K.KINDS[kind].one]);
  const idOf = (kind) => K.KINDS[kind].one.replace(/ /g, '-'); // 'option list' -> 'option-list'
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  WASD.actions['pack-add'] = (el) => formOf(el.dataset.kind)({ opener: el });
  WASD.actions['pack-edit'] = (el) => {
    const entry = entryOf(el);
    if (entry) formOf(el.dataset.kind)({ opener: el, entry });
  };

  WASD.actions['pack-remove'] = async (el) => {
    const { kind } = el.dataset;
    const entry = entryOf(el);
    const p = packOf(el);
    if (!entry) return;
    const ok = await WASD.confirm({
      opener: el,
      title: `Delete ${entry.name}?`,
      message: `This removes it from ${p.name}. ${kind === 'items' ? 'Characters that have it keep their own copy.' : usedBy(usersOf(kind, entry))} It can’t be undone. Export the pack first if you want to keep a copy.`,
      confirmLabel: 'Delete',
    });
    if (!ok) { WASD.announce(`${entry.name} was not deleted.`); return; }
    const at = p[kind].indexOf(entry);
    const done = K.change((packs) => { packs.find((x) => x.id === p.id)[kind].splice(at, 1); });
    WASD.announce(done ? `Deleted ${entry.name} from ${p.name}.` : F.SAVE_FAILED);
  };

  WASD.actions['pack-toggle'] = (el) => {
    const p = packOf(el);
    if (!p) return;
    const users = p.on ? packUsers(p) : [];
    const done = K.change((packs) => { const x = packs.find((y) => y.id === p.id); x.on = !x.on; });
    WASD.announce(!done ? F.SAVE_FAILED : p.on ? `${p.name} is off. ${usedBy(users)}`.trim() : `${p.name} is on.`);
  };

  // An optional rule for every character while the pack is on (WASD.packs.PACK_RULES).
  WASD.actions['pack-rule'] = (el) => {
    const p = packOf(el);
    const rule = el.dataset.rule;
    if (!p || !(rule in K.PACK_RULES)) return;
    const on = !(p.rules && p.rules[rule]);
    const done = K.change((packs) => {
      const x = packs.find((y) => y.id === p.id);
      x.rules = { ...(x.rules || {}) };
      if (on) x.rules[rule] = true; else delete x.rules[rule];
      if (!Object.keys(x.rules).length) delete x.rules;
    });
    WASD.announce(!done ? F.SAVE_FAILED : `${K.PACK_RULES[rule].split(':')[0]}: ${on ? 'on' : 'off'} in ${p.name}.`);
  };

    WASD.actions['pack-rename'] = (el) => {
    const p = packOf(el);
    if (!p) return;
    WASD.wizard.open({
      title: `Rename ${p.name}`,
      finishLabel: 'Save name',
      opener: el,
      initial: { newPackName: p.name },
      steps: [{
        title: 'Pack name',
        render: ({ fields: f }) => `<div class="field"><label for="newPackName">Pack name</label>
          <input class="input" type="text" id="newPackName" name="newPackName" maxlength="${K.MAX.name}" autocomplete="off" value="${esc(f.newPackName)}"></div>`,
        validate({ fields: f }) {
          if (!slug(f.newPackName)) return { message: 'Enter a name for the pack.', field: 'newPackName' };
          if (K.BAD.test(f.newPackName)) return { message: 'Please leave out the characters < > and `.', field: 'newPackName' };
          return K.list().some((x) => x !== p && K.same(x.name, f.newPackName)) ? { message: 'You already have a pack with this name.', field: 'newPackName' } : null;
        },
      }],
      onFinish({ fields: f }) {
        const name = f.newPackName.trim().replace(/\s+/g, ' ');
        WASD.announce(K.change((packs) => { packs.find((x) => x.id === p.id).name = name; }) ? `Renamed to ${name}.` : F.SAVE_FAILED);
      },
      onCancel() { WASD.announce('Name not changed.'); },
    });
  };

  WASD.actions['pack-export'] = (el) => {
    const p = packOf(el);
    if (!p) return;
    const name = WASD.characters.download(K.fileOf(p), `${p.name.replace(/[^\p{L}\p{N} _-]+/gu, '-').trim() || 'pack'}-pack.json`);
    WASD.announce(`Exported ${p.name} as ${name}. Check your downloads.`);
  };

  WASD.actions['pack-delete'] = async (el) => {
    const p = packOf(el);
    if (!p) return;
    const ok = await WASD.confirm({
      opener: el,
      title: `Delete ${p.name}?`,
      message: `This removes the pack from this browser (${countText(p)}). ${usedBy(packUsers(p))} It can’t be undone. Export it first if you want to keep a copy.`,
      confirmLabel: 'Delete',
    });
    if (!ok) { WASD.announce(`${p.name} was not deleted.`); return; }
    WASD.announce(K.change((packs) => { packs.splice(packs.findIndex((x) => x.id === p.id), 1); }) ? `Deleted the pack ${p.name}.` : F.SAVE_FAILED);
  };

  // ---------- Import ----------

  function showError(message) {
    importError = message;
    WASD.refresh();
    const input = document.getElementById('pack-import');
    if (input) input.focus();
    WASD.announce(message);
  }
  /** Add a checked pack, or replace the one with the same id (after asking). */
  async function importPack(pack) {
    const old = K.list().find((p) => p.id === pack.id);
    if (!old && K.list().length >= K.MAX.packs) { showError(`You can have ${K.MAX.packs} packs. Delete one first.`); return; }
    if (old && !await WASD.confirm({
      opener: document.getElementById('pack-import'),
      title: `Replace ${old.name}?`,
      message: `You already have this pack (${countText(old)}). The file has ${countText(pack)}. Anything you changed in your copy is lost.`,
      confirmLabel: 'Replace',
    })) { importError = ''; WASD.refresh(); WASD.announce(`${old.name} was not replaced.`); return; }
    const done = K.change((packs) => {
      const at = packs.findIndex((p) => p.id === pack.id);
      if (at < 0) packs.push(pack); else packs[at] = { ...pack, on: packs[at].on };
    });
    if (!done) { showError(F.SAVE_FAILED); return; }
    importError = '';
    WASD.refresh();
    const p = K.list().find((x) => x.id === pack.id);
    const unused = K.entriesOf(p).filter((s) => K.clashOf(s)).length;
    WASD.announce(`Imported ${p.name}: ${countText(p)}.${unused ? ` ${many(unused, 'entry', 'entries')} not used, because you already have the same name.` : ''}`);
  }
  WASD.inputs['import-pack'] = (el) => {
    const file = el.files && el.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { showError('That file is too big to be a content pack (over 2 MB).'); return; }
    const reader = new FileReader();
    reader.onerror = () => showError('That file could not be read.');
    reader.onload = () => {
      const r = K.check(String(reader.result));
      if (r.error) showError(r.error); else importPack(r.pack);
    };
    reader.readAsText(file);
  };

  // ---------- The page ----------

  /** One line about an entry. */
  const ABOUT = {
    classes: (s) => WASD.classUI.describe(s),
    subclasses: (s) => `${s.class} subclass · ${many(Object.values(s.features).flat().length, 'feature')}`,
    classOptions: (s) => `${s.class} level ${s.level}${(s.replaces || []).length ? ` · replaces ${WASD.listNames(s.replaces)}` : ''}`,
    spells: (s) => WASD.spellPicker.facts(s),
    feats: (s) => { const what = WASD.featUI.applied(s); return what.length ? `The app adds: ${what.join('; ')}` : 'Text only'; },
    backgrounds: (s) => [(s.skills || []).length ? `Skills: ${WASD.listNames(s.skills)}` : '', s.feature ? `Feature: ${s.feature.name}` : ''].filter(Boolean).join(' · ') || 'Text only',
    items: (s) => WASD.items.describe(s),
    races: (s) => WASD.raceUI.describe(s),
    subraces: (s) => `${s.race} subrace · ${WASD.raceUI.describe(s)}`,
    // A long list: the first few names here, all of them behind Show all (optionsBox).
    conditions: (s) => WASD.conditionForm.describe(s),
    lists: (s) => `${s.addsTo ? `Adds ${many(s.options.length, 'option')} to ${s.addsTo}` : many(s.options.length, 'option')}: ${s.options.slice(0, SHORT).map((o) => o.name).join(', ')}${s.options.length > SHORT ? `, and ${s.options.length - SHORT} more` : ''}`,
  };
  const SHORT = 6;
  /** Every option of a long list, folded: a box that scrolls on its own (it can take focus, so the arrow keys scroll it). */
  const optionsBox = (s, id) => (s.options.length > SHORT ? `
          <details class="pack-options">
            <summary>Show all ${s.options.length} options<span class="visually-hidden"> of ${esc(s.name)}</span></summary>
            <ul class="pack-options__list" id="options-${id}" tabindex="0" aria-label="All ${s.options.length} options of ${esc(s.name)}">${s.options.map((o) => `<li>${esc(o.name)}${o.level > 1 ? ` <span class="muted">(level ${o.level})</span>` : ''}</li>`).join('')}</ul>
          </details>` : '');
  function entryRow(p, kind, s) {
    const key = keyOf(kind, s);
    const data = `data-pack="${esc(p.id)}" data-kind="${kind}" data-entry="${esc(key)}"`;
    const id = `${esc(p.id)}-${kind}-${esc(key)}`;
    const about = ABOUT[kind](s);
    const clash = p.on && K.clashOf(s);
    const noRace = p.on && kind === 'subraces' && K.raceMissing(s);
    const noClass = p.on && (kind === 'subclasses' || kind === 'classOptions') && K.classMissing(s);
    const lost = p.on && ['classes', 'subclasses', 'classOptions', 'feats', 'races', 'subraces'].includes(kind) ? K.missingSpells(s) : [];
    // A subclass's own spellcasting counts only when its class doesn't cast (a pack class can gain spellcasting later).
    const castsTwice = p.on && kind === 'subclasses' && s.casting && !noClass && !K.clashOf(s) && !!(WASD.classData[s.class] || {}).casting;
    // A feat's spells from a class list (or a subclass's whole class lists) that no class in use has.
    const noLists = p.on ? [...(kind === 'feats' && s.spellClass ? [s.spellClass] : []), ...(kind === 'subclasses' ? s.spellLists || [] : [])]
      .filter((n) => !Object.prototype.hasOwnProperty.call(WASD.classData, n)) : [];
    const noList = p.on && ['subclasses', 'feats', 'races', 'subraces'].includes(kind) ? K.missingLists(s) : p.on && kind === 'lists' ? [...(K.addsToMissing(s) ? [K.addsToMissing(s)] : []), ...K.missingLists(s)] : [];
    return `
      <li class="item-row pack-entry">
        <span><strong>${esc(s.name)}</strong><br><span class="muted">${esc(about)}</span>${kind === 'lists' ? optionsBox(s, id) : ''}
          ${clash ? `<br>${WASD.icon('warning')} Not used: this name is already in ${esc(clash)}.` : ''}
          ${noRace ? `<br>${WASD.icon('warning')} Not used: there is no race called ${esc(noRace)} in the free rules or a pack that is on.` : ''}
          ${noClass ? `<br>${WASD.icon('warning')} Not used: ${Object.prototype.hasOwnProperty.call(WASD.classData, noClass) ? `${esc(noClass)} has no subclasses. Edit the class and choose its subclass level.` : `there is no class called ${esc(noClass)} in the free rules or a pack that is on.`}` : ''}
          ${castsTwice ? `<br>${WASD.icon('warning')} Its spellcasting isn’t used: ${esc(s.class)} already casts spells. Its spell lists are.` : ''}
          ${lost.length ? `<br>${WASD.icon('warning')} ${lost.length === 1 ? 'Spell' : 'Spells'} not found: ${esc(lost.join(', '))}. Add ${lost.length === 1 ? 'it' : 'them'} to a pack.` : ''}
          ${noLists.length ? `<br>${WASD.icon('warning')} No spells from ${esc(WASD.listNames(noLists, 'or'))}: there is no class called that in the free rules or a pack that is on.` : ''}
          ${noList.length ? `<br>${WASD.icon('warning')} ${noList.length === 1 ? 'List' : 'Lists'} not found: ${esc(noList.join(', '))}. Add ${noList.length === 1 ? 'it' : 'them'} to a pack that is on.` : ''}</span>
        <span class="item-row__buttons">
          <button type="button" class="btn btn--small" id="edit-${id}" data-action="pack-edit" ${data} aria-label="Edit ${esc(s.name)}" aria-haspopup="dialog">Edit</button>
          <button type="button" class="btn btn--small" id="remove-${id}" data-action="pack-remove" ${data} aria-label="Delete ${esc(s.name)}" aria-haspopup="dialog">Delete</button>
        </span>
      </li>`;
  }
  // Which packs are open (shown in full). Not set yet: open when there is only one pack. Kept while the app is open.
  const shown = new Map();
  const isOpen = (p, count) => (shown.has(p.id) ? shown.get(p.id) : count < 2);
  // Show or hide a pack's contents in place, so focus stays on the button (it says whether it is open: aria-expanded).
  WASD.actions['pack-open'] = (el) => {
    const open = el.getAttribute('aria-expanded') !== 'true';
    shown.set(el.dataset.pack, open);
    el.setAttribute('aria-expanded', String(open));
    const body = document.getElementById(el.getAttribute('aria-controls'));
    if (body) body.hidden = !open;
  };
  WASD.actions['packs-all'] = (el) => {
    const open = el.dataset.open === 'true';
    K.list().forEach((p) => shown.set(p.id, open));
    document.querySelectorAll('[data-action="pack-open"]').forEach((b) => {
      b.setAttribute('aria-expanded', String(open));
      const body = document.getElementById(b.getAttribute('aria-controls'));
      if (body) body.hidden = !open;
    });
    WASD.announce(open ? 'All packs shown in full.' : 'All packs folded.');
  };

  function packSection(p, i, all) {
    const id = esc(p.id);
    const open = isOpen(p, all.length);
    const btn = (action, label, more) => `<button type="button" class="btn btn--small" id="${action}-${id}" data-action="${action}" data-pack="${id}" aria-label="${esc(`${label}: ${p.name}`)}"${more || ''}>${label}</button>`;
    const dialog = ' aria-haspopup="dialog"';
    const list = (kind) => (p[kind].length ? `<h4>${cap(K.KINDS[kind].many)}</h4><ul class="item-list">${p[kind].map((s) => entryRow(p, kind, s)).join('')}</ul>` : '');
    return `
      <section class="pack" aria-labelledby="pack-${id}">
        <h3 id="pack-${id}" class="pack__heading"><button type="button" class="pack__toggle" id="pack-open-${id}" data-action="pack-open" data-pack="${id}" aria-expanded="${open}" aria-controls="pack-body-${id}">
          <span>${esc(p.name)}</span></button></h3>
        <p><span class="tag${p.on ? ' tag--on' : ''}">${p.on ? 'On' : 'Off'}</span> <span class="muted">${esc(countText(p))}</span></p>
        <div class="pack__body" id="pack-body-${id}"${open ? '' : ' hidden'}>
        ${K.KIND_NAMES.map(list).join('')}
        <h4>Optional rules</h4>
        <ul class="plain-list">${Object.keys(K.PACK_RULES).map((r) => `<li><button type="button" class="btn btn--small btn--toggle" id="pack-rule-${r}-${id}" data-action="pack-rule" data-rule="${r}" data-pack="${id}"
          aria-pressed="${!!(p.rules && p.rules[r])}">${esc(K.PACK_RULES[r].split(':')[0])}</button> <span class="hint">${esc(K.PACK_RULES[r].split(': ').slice(1).join(': '))}${p.on ? '' : ' (when the pack is on)'}</span></li>`).join('')}</ul>
        </div>
        <div class="button-row">
          ${btn('pack-toggle', p.on ? 'Turn off' : 'Turn on')}
          ${btn('pack-rename', 'Rename', dialog)}
          ${btn('pack-export', 'Export')}
          ${btn('pack-delete', 'Delete pack', dialog)}
        </div>
      </section>`;
  }

  WASD.pages.content = {
    title: 'Content packs',
    render() {
      const packs = K.list();
      return `
        <p>Hero's Ledger comes with the free rules (SRD 5.1). Here you can add classes, subclasses, spells, feats, backgrounds, items, races, subraces and option lists from a book you own, or your own homebrew.
          They are saved in this browser only. Nothing is sent anywhere.</p>
        <div class="button-row">
          ${K.KIND_NAMES.map((k) => `<button type="button" class="btn" id="pack-new-${idOf(k)}" data-action="pack-add" data-kind="${k}" aria-haspopup="dialog">Add ${/^[aeiou]/.test(K.KINDS[k].one) ? 'an' : 'a'} ${K.KINDS[k].one}</button>`).join('')}
        </div>
        <h2>Import a pack</h2>
        <div class="field">
          <label for="pack-import">Content pack file (.json)</label>
          <input type="file" class="input" id="pack-import" data-input="import-pack" accept=".json,application/json"
                 aria-describedby="pack-import-hint${importError ? ' pack-import-error' : ''}"${importError ? ' aria-invalid="true"' : ''}>
          <p class="hint" id="pack-import-hint">A file saved with Export on this page. It is read in your browser; nothing is uploaded.</p>
        </div>
        ${importError ? `<p class="field-error" id="pack-import-error">${WASD.icon('warning')} ${esc(importError)}</p>` : ''}
        <h2>Your packs</h2>
        ${packs.length > 1 ? `<div class="button-row"><button type="button" class="btn btn--small" id="packs-open-all" data-action="packs-all" data-open="true">Show all in full</button>
          <button type="button" class="btn btn--small" id="packs-fold-all" data-action="packs-all" data-open="false">Fold all</button></div>` : ''}
        ${packs.length ? packs.map(packSection).join('') : '<p>No packs yet. The first thing you add makes one.</p>'}
        ${K.unreadableCount() ? `<p class="callout">${WASD.icon('warning')} ${many(K.unreadableCount(), 'saved pack')} can’t be opened by this version of the app. Nothing was deleted.</p>` : ''}
        <h2>Good to know</h2>
        <ul class="plain-list plain-list--spaced">
          <li>When you export a character that uses pack content, you can put the parts it uses in the file. Importing it adds those parts here: a pack you don’t have is added, and a pack you have only gets what it is missing. To move all your packs, export them here.</li>
          <li>The app adds the bonuses, proficiencies, uses and spells you fill in. Everything else stays as text for you to read at the table.</li>
          <li>Text from a published book belongs to its publisher. Keep it for yourself and share only what you may share.</li>
          <li>Classes and subclasses that cast spells (or give a Fighter or Rogue spells) can be added as text, but the app doesn’t track their spell slots yet.</li>
        </ul>
        <p><a href="#/characters">Go to Characters</a></p>`;
    },
  };
  window.addEventListener('hashchange', () => { importError = ''; });

  WASD.packPage = { importPack };
})(window.WASD);
