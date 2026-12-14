/*
 * characters.js: the start screen (no character yet), the Characters page
 * (#/characters), and exporting / importing character files.
 * OWNER: Person C
 *
 * Characters are kept in this browser by js/core/character-store.js. Export
 * downloads a .json file; import reads a file the player picks (in the
 * browser, nothing is uploaded), checks it with WASD.checkImport and ADDS the
 * characters in it. A file can hold one character with its level history,
 * or a backup of every character ("Export all characters").
 */
(function (WASD) {
  'use strict';

  const { esc } = WASD;
  let importError = ''; // shown under whichever import field was used
  let importFieldId = '';

  // ---------- Export ----------

  const today = () => new Date().toISOString().slice(0, 10);
  /** "Kira" -> "Kira.json"; anything unusual becomes "-". */
  const fileName = (name) => `${(name || 'character').replace(/[^A-Za-z0-9 _-]+/g, '-').trim() || 'character'}.json`;

  function download(data, name) {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return a.download;
  }

  /**
   * Content packs in a character file: when the characters use pack content, ask whether to include the parts they
   * use (WASD.packs.packsFor), then save. done(packs): [] to leave them out. Cancel exports nothing.
   */
  function askPacks(who, used, opener, done) {
    if (!used.length) { done([]); return; }
    WASD.wizard.open({
      title: `Export ${who}`,
      finishLabel: 'Export',
      opener,
      initial: { packChoice: 'with' },
      steps: [{
        title: 'Content packs',
        render: ({ fields: f }) => `
          <p>${esc(who)} ${who === 'all characters' ? 'use' : 'uses'} content from your packs:</p>
          <ul class="plain-list">${WASD.packs.packsText(used).map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
          <fieldset class="choices"><legend>Put these in the file?</legend>
            <div class="choice"><input type="radio" name="packChoice" id="packChoice-with" value="with"${f.packChoice === 'with' ? ' checked' : ''}>
              <label for="packChoice-with">Include them, so the file works on another device or for another player</label></div>
            <div class="choice"><input type="radio" name="packChoice" id="packChoice-without" value="without"${f.packChoice === 'without' ? ' checked' : ''}>
              <label for="packChoice-without">Leave them out (the packs are needed where the file is opened)</label></div>
          </fieldset>
          <p class="hint">Only what ${who === 'all characters' ? 'they use' : 'this character uses'} goes in, not your whole packs. Text from a published book belongs to its publisher: share it only where you may.</p>`,
      }],
      onFinish: ({ fields: f }) => done(f.packChoice === 'without' ? [] : used),
      onCancel: () => WASD.announce('Nothing exported.'),
    });
  }
  const packWords = (packs) => (packs.length ? `, with the content pack parts it uses (${packs.map((p) => p.name).join(', ')})` : '');

  /** What is kept beside a character: its notes and picture, if it has them. */
  const beside = (d) => ({ ...(d.notes ? { notes: d.notes } : {}), ...(d.picture ? { picture: d.picture } : {}) });

  /** Export one character (the active one if no id) with its level history, and if the player wants, its pack parts. */
  function exportOne(id, opener) {
    const d = WASD.getCharacterData(id);
    if (!d) return;
    askPacks(d.raw.identity.name, WASD.packs.packsFor([d.raw]), opener, (packs) => {
      const name = download({ app: "Hero's Ledger", format: 2, exported: today(), character: d.raw, history: d.history, ...beside(d), ...(packs.length ? { packs } : {}) }, fileName(d.raw.identity.name));
      WASD.announce(`Exported ${d.raw.identity.name} as ${name}${d.history.length ? `, with ${d.history.length} saved earlier ${d.history.length === 1 ? 'level' : 'levels'}` : ''}${packWords(packs)}. Check your downloads.`);
    });
  }

  function exportAll(opener) {
    const list = WASD.listCharacters();
    if (!list.length) { WASD.announce('No characters to export.'); return; }
    const characters = list.map((c) => {
      const d = WASD.getCharacterData(c.id);
      return { character: d.raw, history: d.history, ...beside(d) };
    });
    askPacks('all characters', WASD.packs.packsFor(characters.map((c) => c.character)), opener, (packs) => {
      const name = download({ app: "Hero's Ledger", format: 2, exported: today(), characters, ...(packs.length ? { packs } : {}) }, `heroes-ledger-backup-${today()}.json`);
      WASD.announce(`Exported all ${list.length} ${list.length === 1 ? 'character' : 'characters'} as ${name}${packWords(packs)}. Check your downloads.`);
    });
  }

  WASD.actions['export-character'] = (el) => exportOne(undefined, el);
  WASD.actions['char-export'] = (el) => exportOne(el.dataset.id, el);
  WASD.actions['export-all'] = (el) => exportAll(el);

  // ---------- Import ----------

  function showImportError(fieldId, message) {
    importError = message;
    importFieldId = fieldId;
    WASD.refresh();
    const input = document.getElementById(fieldId);
    if (input) input.focus();
    WASD.announce(message);
  }

  WASD.inputs['import-characters'] = (el) => {
    const file = el.files && el.files[0];
    const fieldId = el.id;
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) { showImportError(fieldId, 'That file is too big to be a character file (over 20 MB).'); return; }
    const reader = new FileReader();
    reader.onerror = () => showImportError(fieldId, 'That file could not be read.');
    reader.onload = () => {
      const result = WASD.checkImport(String(reader.result));
      if (result.error) { showImportError(fieldId, result.error); return; }
      importError = '';
      // Content packs in the file first, so the characters are read with them.
      const merged = WASD.packs.mergeIn(result.packs || []);
      if (!merged) { showImportError(fieldId, 'The content packs in this file could not be saved in this browser (storage is full). Nothing was imported.'); return; }
      const names = WASD.importCharacters(result.entries);
      WASD.router.go('#/');
      const ch = WASD.character;
      const packNote = [merged.added.length ? `Content packs added: ${WASD.listNames(merged.added)}.` : '',
        ...merged.extended.map((x) => `${x.count} ${x.count === 1 ? 'entry' : 'entries'} added to your pack ${x.name}.`)].filter(Boolean).join(' ');
      WASD.announce(`${names.length === 1
        ? `Imported ${names[0]}, a level ${ch.identity.level} ${ch.identity.raceLabel} ${ch.identity.classLabel}. HP ${ch.combat.hp.current} of ${ch.combat.hp.max}.`
        : `Imported ${names.length} characters: ${names.join(', ')}. Now showing ${names[0]}.`}${packNote ? ` ${packNote}` : ''}`);
    };
    reader.readAsText(file);
  };

  /** A labelled file picker for importing, with its error message if it was the one used. */
  function importField(id, label) {
    const err = importError && importFieldId === id;
    return `
      <div class="field">
        <label for="${id}">${label}</label>
        <input type="file" class="input" id="${id}" data-input="import-characters" accept=".json,application/json"
               aria-describedby="${id}-hint${err ? ` ${id}-error` : ''}"${err ? ' aria-invalid="true"' : ''}>
        <p class="hint" id="${id}-hint">A file saved with Export: one character, or a backup of all of them. It is read in your browser; nothing is uploaded.</p>
      </div>
      ${err ? `<p class="field-error" id="${id}-error">${WASD.icon('warning')} ${esc(importError)}</p>` : ''}`;
  }

  // ---------- Start screen (no character yet) ----------

  WASD.actions['start-new'] = (el) => WASD.newCharacter.open(el);
  WASD.actions['start-tour'] = (el) => WASD.help.openTutorial(el);

  function startScreen() {
    return `
      <p class="start-screen__lead">Hero's Ledger is a character sheet for Dungeons &amp; Dragons 5th edition (2014 rules).
        It works with a mouse, a keyboard, a screen reader and zoom. Your characters are saved only in this browser.</p>
      <div class="button-row">
        <button type="button" class="btn btn--primary" id="start-new" data-action="start-new" aria-haspopup="dialog">Create a character</button>
        <button type="button" class="btn" id="start-tour" data-action="start-tour" aria-haspopup="dialog">Take the tutorial</button>
        <button type="button" class="btn" id="start-practice" data-action="practice-start">Practice with a sample hero</button>
      </div>
      ${importField('start-import', 'Or import a character file (.json)')}
      <p><a href="#/help">Help, keyboard keys and what's new</a></p>`;
  }

  // ---------- Characters page ----------

  WASD.actions['char-open'] = (el) => {
    WASD.switchCharacter(el.dataset.id);
    WASD.router.go('#/');
    const ch = WASD.character;
    WASD.announce(`Now showing ${ch.identity.name}, ${ch.identity.raceLabel} ${ch.identity.classLabel}, level ${ch.identity.level}.`);
  };

  WASD.actions['char-delete'] = async (el) => {
    const c = WASD.listCharacters().find((x) => x.id === el.dataset.id);
    if (!c) return;
    const ok = await WASD.confirm({
      opener: el,
      title: `Delete ${c.name}?`,
      message: `This removes ${c.name} (${c.label}), every saved earlier level and any notes from this browser. It can't be undone. Use Export first if you want to keep a copy.`,
      confirmLabel: 'Delete',
    });
    if (!ok) { WASD.announce(`${c.name} was not deleted.`); return; }
    WASD.deleteCharacter(c.id);
    const left = WASD.listCharacters().length;
    WASD.announce(`Deleted ${c.name}. ${left ? `${left} ${left === 1 ? 'character' : 'characters'} left.` : 'No characters left.'}`);
  };

  WASD.actions['characters-new'] = (el) => WASD.newCharacter.open(el);

  WASD.pages.characters = {
    title: 'Characters',
    render() {
      const list = WASD.listCharacters();
      const rows = list.map((c) => `
        <li class="character-row">
          ${c.picture ? `<img class="character-row__picture" src="${esc(c.picture)}" alt="">` : ''}
          <div class="character-row__info">
            <strong>${esc(c.name)}</strong>${c.active ? ' <span class="tag tag--on">Open now</span>' : ''}
            <span class="muted">${esc(c.label)}${c.historyCount ? ` · ${c.historyCount} saved earlier ${c.historyCount === 1 ? 'level' : 'levels'}` : ''}</span>
          </div>
          <div class="item-row__buttons">
            <button type="button" class="btn btn--small" id="char-open-${c.id}" data-action="char-open" data-id="${c.id}" aria-label="Open ${esc(c.name)}">Open</button>
            <button type="button" class="btn btn--small" id="char-export-${c.id}" data-action="char-export" data-id="${c.id}" aria-label="Export ${esc(c.name)}">Export</button>
            <button type="button" class="btn btn--small" id="char-delete-${c.id}" data-action="char-delete" data-id="${c.id}" aria-label="Delete ${esc(c.name)}">Delete</button>
          </div>
        </li>`).join('');
      return `
        <p class="hint">Your characters are saved in this browser only. Export them to keep a copy or to move them to another device.</p>
        <h2>Your characters</h2>
        ${list.length ? `<ul class="character-list">${rows}</ul>` : '<p>No characters yet.</p>'}
        <h2>Add a character</h2>
        <div class="button-row">
          <button type="button" class="btn btn--primary" id="characters-new" data-action="characters-new" aria-haspopup="dialog">New character</button>
        </div>
        ${importField('characters-import', 'Import a character file (.json)')}
        <h2>Your own content</h2>
        <p>Add subclasses, spells, feats, backgrounds and items from a book you own, or your homebrew. The Library shows them and the free rules, to look things up.</p>
        <div class="button-row">
          <a href="#/content" class="btn" id="characters-content">Content packs</a>
          <a href="#/library" class="btn" id="characters-library">Library</a>
        </div>
        <h2>Back up</h2>
        <p>Save every character, with their earlier levels, in one file. If they use content from your packs, you choose whether those parts go in too.</p>
        <div class="button-row">
          <button type="button" class="btn" id="export-all" data-action="export-all"${list.length ? '' : ' aria-disabled="true"'}>Export all characters</button>
        </div>`;
    },
  };

  // A different character (or none) means old import errors no longer apply.
  document.addEventListener('wasd:character-replaced', () => { importError = ''; });

  WASD.characters = { download, startScreen, exportOne, exportAll };
})(window.WASD);
