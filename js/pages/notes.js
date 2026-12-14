/*
 * notes.js: the Notes page (#/notes): session notes, quests, people, places and anything else.
 *
 * The notes belong to the open character but are kept beside it (WASD.getNotes / updateNotes in js/core/character-store.js),
 * so Level Up makes no copies of them and going back a level keeps them. Export puts them in the character file.
 *   { id, kind: 'session' | 'quest' | 'person' | 'place' | 'other', title, date: '2026-12-12' or '', text, done (quests) }
 * A note that is being written and cancelled is kept until the app closes, so Escape never loses a page of text.
 */
(function (WASD) {
  'use strict';

  const { esc } = WASD;
  const KINDS = [
    { id: 'quest', one: 'Quest', many: 'Quests', title: 'Quest', hint: 'For example: Find the missing lamp' },
    { id: 'session', one: 'Session', many: 'Session notes', title: 'Title', hint: 'For example: Session 4, the old mill' },
    { id: 'person', one: 'Person', many: 'People', title: 'Name', hint: 'Who are they, and where did you meet?' },
    { id: 'place', one: 'Place', many: 'Places', title: 'Name', hint: '' },
    { id: 'other', one: 'Other note', many: 'Other notes', title: 'Title', hint: '' },
  ];
  const kindOf = (id) => KINDS.find((k) => k.id === id) || KINDS[KINDS.length - 1];
  const BAD = /[<>`]/;
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  /** "2026-12-12" -> "December 12, 2026" in the browser's language. */
  const dateText = (d) => (d ? new Date(`${d}T12:00:00`).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : '');

  const ui = { query: '', kind: '', open: new Set() };
  let drafts = {}; // what was typed and cancelled: { new: fields, <note id>: fields }
  document.addEventListener('wasd:character-replaced', () => { ui.query = ''; ui.kind = ''; ui.open.clear(); drafts = {}; });

  const plain = (x) => String(x).normalize('NFD').replace(/[̀-ͯ’']/g, '').toLowerCase();
  /** Open quests first, sessions newest first, the rest by name. */
  function sorted(kind, notes) {
    const list = notes.filter((n) => n.kind === kind);
    if (kind === 'quest') return [...list.filter((n) => !n.done), ...list.filter((n) => n.done)];
    if (kind === 'session') return list.map((n, i) => [n, i]).sort(([a, i], [b, j]) => b.date.localeCompare(a.date) || j - i).map(([n]) => n);
    return list.slice().sort((a, b) => a.title.localeCompare(b.title));
  }
  function found() {
    const q = plain(ui.query).trim();
    return WASD.getNotes().filter((n) => (!ui.kind || n.kind === ui.kind) && (!q || plain(n.title).includes(q) || plain(n.text).includes(q)));
  }

  // ---------- Writing ----------

  function openForm(el, note) {
    const key = note ? note.id : 'new';
    const before = note ? { kind: note.kind, title: note.title, date: note.date, text: note.text } : { kind: ui.kind || 'session', title: '', date: today(), text: '' };
    const draft = drafts[key];
    let typed = null;
    WASD.wizard.open({
      title: note ? `Edit: ${note.title}` : 'Add a note',
      finishLabel: 'Save note',
      opener: el,
      initial: draft || before,
      steps: [{
        title: note ? 'Change the note' : 'Write a note',
        rerenderOnChange: (field) => field.name === 'kind',
        render: ({ fields: f }) => {
          typed = f;
          const k = kindOf(f.kind);
          return `
            ${draft ? '<p class="callout">This is what you typed before and didn’t save.</p>' : ''}
            <div class="field field--narrow">
              <label for="note-kind">Kind of note</label>
              <select class="input" id="note-kind" name="kind">${KINDS.map((x) => `<option value="${x.id}"${x.id === k.id ? ' selected' : ''}>${x.one}</option>`).join('')}</select>
            </div>
            <div class="field">
              <label for="note-title">${k.title}</label>
              <input class="input" type="text" id="note-title" name="title" maxlength="${WASD.NOTE_LIMITS.title}" autocomplete="off" value="${esc(f.title || '')}"${k.hint ? ' aria-describedby="note-title-hint"' : ''}>
              ${k.hint ? `<p class="hint" id="note-title-hint">${k.hint}</p>` : ''}
            </div>
            ${k.id === 'session' ? `<div class="field field--narrow">
              <label for="note-date">Date (optional)</label>
              <input class="input" type="date" id="note-date" name="date" value="${esc(f.date || '')}">
            </div>` : ''}
            <div class="field">
              <label for="note-text">Text</label>
              <textarea class="input" id="note-text" name="text" rows="10" maxlength="${WASD.NOTE_LIMITS.text}">${esc(f.text || '')}</textarea>
            </div>`;
        },
        validate: ({ fields: f }) => {
          if (!String(f.title || '').trim()) return { message: `Enter a ${kindOf(f.kind).title.toLowerCase()}.`, field: 'note-title' };
          const bad = ['title', 'text'].find((x) => BAD.test(f[x] || ''));
          if (bad) return { message: 'Please leave out the characters < > and `.', field: `note-${bad}` };
          if (!note && WASD.getNotes().length >= WASD.NOTE_LIMITS.count) return { message: `A character can have ${WASD.NOTE_LIMITS.count} notes. Delete one first.`, field: 'note-title' };
          return null;
        },
      }],
      onFinish({ fields: f }) {
        const id = note ? note.id : `n${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
        const now = { id, kind: f.kind, title: String(f.title).trim(), text: String(f.text || '').trim(), date: f.kind === 'session' ? f.date || '' : '', ...(note && note.done && f.kind === 'quest' ? { done: true } : {}) };
        ui.open.add(`note-${id}`);
        if ((ui.kind && ui.kind !== now.kind) || !found().some((n) => n.id === id)) { ui.query = ''; ui.kind = ''; } // never hide what was just written
        const ok = WASD.updateNotes((list) => (note ? list.map((n) => (n.id === id ? now : n)) : [...list, now]));
        if (!ok) {
          drafts[key] = { ...f };
          WASD.announce('The note could not be saved: this browser’s storage is full. What you typed is kept until you close the app.');
          return;
        }
        delete drafts[key];
        const row = document.getElementById(`note-${id}-name`);
        if (row) row.focus();
        WASD.announce(`${kindOf(now.kind).one} saved: ${now.title}.`);
      },
      onCancel() {
        const changed = typed && ['title', 'text'].some((x) => String(typed[x] || '').trim() !== String(before[x] || '').trim());
        if (changed) drafts[key] = { ...typed }; else delete drafts[key];
        WASD.announce(changed ? `Not saved. What you typed is kept until you close the app: press ${note ? 'Edit' : 'Add a note'} to go on.` : 'Nothing changed.');
      },
    });
  }
  const noteOf = (el) => WASD.getNotes().find((n) => n.id === el.dataset.note);
  WASD.actions['note-new'] = (el) => openForm(el, null);
  WASD.actions['note-edit'] = (el) => { const n = noteOf(el); if (n) openForm(el, n); };
  WASD.actions['note-done'] = (el) => {
    const n = noteOf(el);
    if (!n) return;
    WASD.updateNotes((list) => list.map((x) => (x.id === n.id ? { ...x, done: !n.done } : x)));
    WASD.announce(n.done ? `${n.title} is open again.` : `${n.title} is done.`);
  };
  WASD.actions['note-delete'] = async (el) => {
    const n = noteOf(el);
    if (!n) return;
    const ok = await WASD.confirm({ opener: el, title: 'Delete this note?', message: `“${n.title}” is removed from this browser. It can’t be undone.`, confirmLabel: 'Delete note' });
    if (!ok) { WASD.announce('Note kept.'); return; }
    delete drafts[n.id];
    WASD.updateNotes((list) => list.filter((x) => x.id !== n.id));
    const next = document.getElementById('note-new');
    if (next) next.focus();
    WASD.announce(`Deleted ${n.title}.`);
  };

  // ---------- The page ----------

  function row(n) {
    const id = `note-${n.id}`;
    const about = [n.kind === 'quest' ? (n.done ? 'Done' : 'Open') : '', dateText(n.date)].filter(Boolean).join(' · ');
    const name = esc(n.title);
    return `<li><details class="library-entry note" id="${id}"${ui.open.has(id) ? ' open' : ''}>
      <summary id="${id}-name"><span><strong>${name}</strong>${about ? ` <span class="muted">${esc(about)}</span>` : ''}</span></summary>
      <div class="library-entry__body">
        ${n.text ? `<p class="pre-line">${esc(n.text)}</p>` : '<p class="muted">No text.</p>'}
        <div class="button-row">
          ${n.kind === 'quest' ? `<button type="button" class="btn btn--small" id="${id}-done" data-action="note-done" data-note="${n.id}">${n.done ? 'Open again' : 'Mark as done'}<span class="visually-hidden">: ${name}</span></button>` : ''}
          <button type="button" class="btn btn--small" id="${id}-edit" data-action="note-edit" data-note="${n.id}" aria-haspopup="dialog">Edit<span class="visually-hidden"> ${name}</span></button>
          <button type="button" class="btn btn--small" id="${id}-delete" data-action="note-delete" data-note="${n.id}" aria-haspopup="dialog">Delete<span class="visually-hidden"> ${name}</span></button>
        </div>
      </div>
    </details></li>`;
  }
  const countText = (n, all) => (n === all ? `${n} ${n === 1 ? 'note' : 'notes'}.` : `${n} of ${all} notes shown.`);
  function results(list) {
    if (!list.length) return '<p>No note matches. Change the search or show every kind.</p>';
    return KINDS.map((k) => [k, sorted(k.id, list)]).filter(([, l]) => l.length)
      .map(([k, l]) => `<h2>${k.many} (${l.length})</h2><ul class="library-list">${l.map(row).join('')}</ul>`).join('');
  }
  let timer;
  /** The notes again, in place, while the search field is being used. The count is read out once typing stops. */
  function update() {
    const box = document.getElementById('note-results');
    if (!box) return;
    const list = found();
    box.innerHTML = results(list);
    clearTimeout(timer);
    timer = setTimeout(() => { const el = document.getElementById('note-count'); if (el) el.textContent = countText(list.length, WASD.getNotes().length); }, 400);
  }
  WASD.inputs['note-find'] = (el) => { ui.query = el.value; update(); };
  WASD.inputs['note-show'] = (el) => { ui.kind = el.value; update(); };
  document.addEventListener('toggle', (event) => {
    const el = event.target;
    if (!el.classList || !el.classList.contains('note') || !el.isConnected) return;
    if (el.open) ui.open.add(el.id); else ui.open.delete(el.id);
  }, true);

  WASD.pages.notes = {
    title: 'Notes',
    render() {
      clearTimeout(timer);
      if (!WASD.hasCharacter()) return '<p>Notes belong to a character, and there is none yet.</p><p><a href="#/">Create or import a character first</a></p>';
      const notes = WASD.getNotes();
      const list = found();
      const name = esc(WASD.character.identity.name);
      return `
        <p>Notes for ${name}: what happened, quests, people and places. They are saved in this browser, and Export puts them in the character file.</p>
        ${WASD.inPractice() ? '<p class="callout">This is the practice character: its notes are gone when practice ends.</p>' : ''}
        <div class="button-row"><button type="button" class="btn btn--primary" id="note-new" data-action="note-new" aria-haspopup="dialog">Add a note</button></div>
        ${notes.length ? `
        <div class="spell-filters">
          <div class="field spell-filter"><label for="note-find">Find in your notes</label>
            <input class="input" type="search" id="note-find" data-input="note-find" autocomplete="off" maxlength="80" value="${esc(ui.query)}"></div>
          <div class="field spell-filter"><label for="note-show">Show</label>
            <select class="input" id="note-show" data-input="note-show"><option value="">Every kind</option>${KINDS.map((k) => `<option value="${k.id}"${ui.kind === k.id ? ' selected' : ''}>${k.many}</option>`).join('')}</select></div>
        </div>
        <p class="hint" id="note-count" aria-live="polite">${countText(list.length, notes.length)}</p>
        <div id="note-results">${results(list)}</div>` : '<p class="muted">No notes yet.</p>'}`;
    },
  };

  WASD.notes = { KINDS, sorted, dateText };
})(window.WASD);
