/*
 * character-store.js: the ONE place characters are loaded, changed and saved.
 *
 * The player can have several characters ("Characters" page). One is active:
 *   WASD.raw          the active character's raw inputs (what gets saved), or null
 *   WASD.character    the derived sheet the cards read (rebuilt on every change), or null
 *
 *   WASD.updateCharacter((raw) => { raw.combat.hp.current -= 5; });
 *     -> applies the change to the active character, saves, re-derives, redraws.
 *   WASD.addCharacter(raw, history)   add a character and make it active
 *   WASD.switchCharacter(id)          make another character active
 *   WASD.deleteCharacter(id)          remove a character and its level history
 *   WASD.listCharacters()             [{ id, name, label, level, active, historyCount }]
 *   WASD.saveSnapshot()               keep a copy of the active character at its level (Level Up calls this)
 *   WASD.getHistory()                 saved earlier levels of the active character, lowest first
 *   WASD.restoreLevel(level)          go back to a saved level; the current sheet is saved too
 *   WASD.rederive()                   work the sheet out again after the content packs change (js/packs/packs.js)
 *   WASD.charactersWith(test)         names of the saved characters whose sheet passes test(ch)
 *   WASD.renameContent(...)           something in a content pack got another name
 *   WASD.getNotes() / updateNotes(fn)      the active character's notes (js/pages/notes.js)
 *   WASD.getPicture() / setPicture(pic)    its picture: { data, alt } or null (js/play/picture.js)
 *                                     Both are kept beside the character, not in it: level history has no copies
 *                                     of them, and going back a level keeps them as they are. The last two return
 *                                     false when there was no room to save (nothing is changed then).
 *   WASD.startPractice(raw) / endPractice() / inPractice()
 *                                     guided practice: a character kept in memory only, never saved
 *
 * Everything is saved in this browser (localStorage). Nothing is sent anywhere.
 * Level history keeps ONE copy per level (the newest), so restoring level 4
 * and then restoring level 5 again works like undo and redo.
 */
(function (WASD) {
  'use strict';

  const ROSTER_KEY = 'wasd.roster.v1';
  const OLD_KEY = 'wasd.character.v2'; // one character, saved before the Characters list existed
  const SCHEMA = 2;                    // shape of a character; bump when it changes
  const MAX_HISTORY = 20;

  const clone = (obj) => JSON.parse(JSON.stringify(obj));
  const newId = () => `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

  /** True if this saved object can actually be turned into a sheet. */
  function usable(raw) {
    if (!raw || raw.schema !== SCHEMA) return false;
    try { WASD.rules.derive(raw); return true; } catch (e) { return false; }
  }

  // unreadable: saved characters this version can't open (damaged, or from a newer version). They aren't
  // listed, but they are saved again as they were, so opening the app never deletes one.
  let roster = { active: null, characters: [], unreadable: [] };
  // Guided practice: a character kept in memory only. While it is set, it is the active
  // character, and nothing about it is saved (the saved roster stays exactly as it was).
  let practice = null;
  const activeEntry = () => practice || roster.characters.find((c) => c.id === roster.active) || null;

  // ---------- Notes and the picture: checked when they are loaded or imported ----------

  const NOTE_KINDS = ['session', 'quest', 'person', 'place', 'other'];
  const NOTE_LIMITS = { title: 120, text: 10000, count: 1000 };
  const PICTURE = /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
  const PICTURE_MAX = 700000; // characters of text; js/play/picture.js makes them far smaller
  function cleanNotes(list) {
    const seen = new Set();
    return (Array.isArray(list) ? list : []).filter((n) => n && typeof n === 'object' && typeof n.title === 'string' && n.title.trim()).slice(0, NOTE_LIMITS.count).map((n) => {
      let id = typeof n.id === 'string' && /^[a-z0-9-]{1,40}$/.test(n.id) && !seen.has(n.id) ? n.id : newId();
      while (seen.has(id)) id = newId();
      seen.add(id);
      return { id, kind: NOTE_KINDS.includes(n.kind) ? n.kind : 'other', title: n.title.slice(0, NOTE_LIMITS.title), text: typeof n.text === 'string' ? n.text.slice(0, NOTE_LIMITS.text) : '',
        date: /^\d{4}-\d{2}-\d{2}$/.test(n.date) ? n.date : '', ...(n.done === true ? { done: true } : {}) };
    });
  }
  const cleanPicture = (p) => (p && typeof p.data === 'string' && p.data.length <= PICTURE_MAX && PICTURE.test(p.data)
    ? { data: p.data, alt: typeof p.alt === 'string' ? p.alt.slice(0, 300) : '' } : null);
  /** { notes, picture } of a saved or imported character, only with what it has. */
  function extrasOf(c) {
    const notes = cleanNotes(c && c.notes);
    const picture = cleanPicture(c && c.picture);
    return { ...(notes.length ? { notes } : {}), ...(picture ? { picture } : {}) };
  }

  /** Read the saved list. Anything that can't be used is skipped, never allowed to break the app. */
  function load() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(ROSTER_KEY)); } catch (e) { saved = null; }
    const out = { active: null, characters: [], unreadable: [] };
    if (saved && Array.isArray(saved.characters)) {
      saved.characters.concat(Array.isArray(saved.unreadable) ? saved.unreadable : []).forEach((c) => {
        if (!c || typeof c.id !== 'string' || !c.raw) return;
        if (!usable(c.raw)) { out.unreadable.push(c); return; }
        const history = (Array.isArray(c.history) ? c.history : []).filter((h) => h && usable(h.raw));
        out.characters.push({ id: c.id, raw: c.raw, history, ...extrasOf(c) });
      });
      out.active = out.characters.some((c) => c.id === saved.active) ? saved.active : null;
    }
    // A character saved by the older one-character version moves into the list once.
    try {
      const old = JSON.parse(localStorage.getItem(OLD_KEY));
      if (usable(old)) out.characters.push({ id: newId(), raw: old, history: [] });
      localStorage.removeItem(OLD_KEY);
    } catch (e) { /* bad JSON or storage blocked: ignore */ }
    if (!out.active && out.characters.length) out.active = out.characters[0].id;
    return out;
  }

  let toldFull = false;
  /** Save everything. False when the browser's storage is full or blocked: the player is told once. */
  function save() {
    try { localStorage.setItem(ROSTER_KEY, JSON.stringify(roster)); return true; } catch (e) {
      if (!toldFull && !practice) {
        toldFull = true;
        setTimeout(() => { if (WASD.announce) WASD.announce('This browser has no room left to save (or saving is blocked). New changes are lost when you close the page. Export your characters on the Characters page to keep them.'); }, 3000);
      }
      return false;
    }
  }

  function rebuild() {
    const entry = activeEntry();
    WASD.raw = entry ? entry.raw : null;
    WASD.character = entry ? WASD.rules.derive(entry.raw) : null;
    // The maximum can drop (an item taken off, a content pack turned off): current hit points go down with it.
    // In Wild Shape the sheet shows the beast's hit points; `own` is the character's.
    if (!entry) return;
    const { hp } = WASD.character.combat;
    const { max } = hp.own || hp;
    if (entry.raw.combat.hp.current > max) entry.raw.combat.hp.current = max;
  }

  /** Tell cards that a different character is showing, so they clear typed values, errors and undo. */
  function announceReplaced() {
    document.dispatchEvent(new Event('wasd:character-replaced'));
  }

  function changed(replaced) {
    rebuild();
    save();
    if (replaced) announceReplaced();
    if (WASD.refresh) WASD.refresh();
  }

  WASD.loadCharacter = function () {
    roster = load();
    save();
    rebuild();
  };

  WASD.hasCharacter = () => !!WASD.raw;

  /** Start guided practice with this character (never saved). */
  WASD.startPractice = function (raw) {
    practice = { id: 'practice', raw: clone(raw), history: [] };
    practice.raw.schema = SCHEMA;
    changed(true);
  };
  /** End practice: back to the player's own active character (or the start screen). */
  WASD.endPractice = function () {
    if (!practice) return;
    practice = null;
    changed(true);
  };
  WASD.inPractice = () => !!practice;

  WASD.rederive = function () {
    rebuild();
    if (WASD.refresh) WASD.refresh();
  };
  WASD.charactersWith = (test) => roster.characters.filter((c) => test(WASD.rules.derive(c.raw))).map((c) => c.raw.identity.name);

  /**
   * Follow a new name in every saved character and earlier level. kind: 'classes', 'subclasses' (of className), 'spells',
   * 'feats', 'backgrounds', 'races', 'subraces' (of the race in className), 'lists' or 'classOptions' (of className).
   */
  WASD.renameContent = function (kind, from, to, className) {
    roster.characters.flatMap((c) => [c.raw, ...c.history.map((h) => h.raw)]).forEach((raw) => {
      if (kind === 'classes') {
        const id = raw.identity;
        if (id.className !== from && !(id.classes || []).some((c) => c.name === from)) return;
        if (id.className === from) id.className = to;
        (id.classes || []).forEach((c) => { if (c.name === from) c.name = to; });
        raw.features.forEach((x) => { if (WASD.fromSubclass(x, from)) x.source = to + x.source.slice(from.length); });
        const ch = raw.choices || {};
        if (ch.fightingStylesOf && ch.fightingStylesOf[from]) { ch.fightingStylesOf[to] = ch.fightingStylesOf[from]; delete ch.fightingStylesOf[from]; }
        const [a, b] = [from, to].map((n) => `classSkill-${WASD.slug(n)}`);
        if (ch[a] && a !== b) { ch[b] = ch[a]; delete ch[a]; }
        // Its pack subclasses' picks are kept under the class's name too (js/packs/build.js subGroupKey).
        // So are its optional class features' (optional-<class>, opt-<class>--<feature>-<kind>).
        [['sub-', '--'], ['opt-', '--'], ['optional-', '']].forEach(([start, end]) => {
          const [pa, pb] = [from, to].map((n) => `${start}${WASD.slug(n)}${end}`);
          if (pa !== pb) Object.keys(ch).filter((k) => (end ? k.startsWith(pa) : k === pa)).forEach((k) => { ch[pb + k.slice(pa.length)] = ch[k]; delete ch[k]; });
        });
        ((raw.spellcasting || {}).spells || []).forEach((x) => { if (x.cls === from) x.cls = to; });
        return;
      }
      if (kind === 'subclasses') {
        const id = raw.identity;
        const mine = [...(id.classes || []).filter((c) => c.name === className), ...(id.className === className ? [id] : [])].filter((c) => c.subclass === from);
        if (!mine.length) return;
        mine.forEach((c) => { c.subclass = to; });
        raw.features.forEach((x) => { if (WASD.fromSubclass(x, from)) x.source = to + x.source.slice(from.length); });
        // Its picks of skills, languages, tools and cantrips are kept under its name (js/packs/packs.js).
        const ch = raw.choices || {};
        ['skills', 'languages', 'tools', 'cantrips'].forEach((k) => {
          const [a, b] = [from, to].map((n) => `${WASD.packs.subGroupKey(className, n)}-${k}`);
          if (ch[a] && a !== b) { ch[b] = ch[a]; delete ch[a]; }
        });
        return;
      }
      if (kind === 'classOptions') {
        // Turned on under its name, and its picks are kept under it (js/packs/build.js optionGroupKey).
        const ch = raw.choices || {};
        const on = ch[`optional-${WASD.slug(className)}`];
        if (Array.isArray(on)) ch[`optional-${WASD.slug(className)}`] = on.map((id) => (id === WASD.slug(from) ? WASD.slug(to) : id));
        ['skills', 'expertise', 'languages', 'tools'].forEach((k) => {
          const [a, b] = [from, to].map((n) => `${WASD.packs.optionGroupKey(className, n)}-${k}`);
          if (ch[a] && a !== b) { ch[b] = ch[a]; delete ch[a]; }
        });
        return;
      }
      if (kind === 'feats') {
        (raw.feats || []).forEach((x) => { if (x.name === from) x.name = to; });
        // Its cantrip and spell picks are kept under its name (js/packs/packs.js).
        const ch = raw.choices || {};
        ['cantrips', 'spells'].forEach((k) => {
          const [a, b] = [from, to].map((n) => `feat-${WASD.slug(n)}-${k}`);
          if (ch[a] && a !== b) { ch[b] = ch[a]; delete ch[a]; }
        });
        return;
      }
      if (kind === 'backgrounds') { if (raw.identity.background === from) raw.identity.background = to; return; }
      if (kind === 'conditions') { ((raw.combat || {}).customConditions || []).forEach((x) => { if (x.name === from) x.name = to; }); return; }
      // A race's traits are saved with its name as their source.
      const retrait = (was, now) => raw.features.forEach((x) => { if (x.source === was) x.source = now; });
      if (kind === 'lists') {
        const [a, b] = [from, to].map((n) => `list-${WASD.slug(n)}`);
        if (raw.choices && raw.choices[a] && a !== b) { raw.choices[b] = raw.choices[a]; delete raw.choices[a]; }
        return;
      }
      if (kind === 'races') { if (raw.identity.race === from) { raw.identity.race = to; retrait(from, to); } return; }
      if (kind === 'subraces') { if (WASD.packs.same(raw.identity.race, className) && raw.identity.subrace === from) { raw.identity.subrace = to; retrait(from, to); } return; }
      const sc = raw.spellcasting || {};
      const starred = (raw.favorites || {}).spells;
      if (kind === 'spells' && Array.isArray(starred)) raw.favorites.spells = starred.map((n) => (n === from ? to : n));
      (sc.spells || []).forEach((x) => { if (x.name === from) x.name = to; });
      if (sc.concentrating === from) sc.concentrating = to;
      Object.keys(raw.choices || {}).filter((g) => (WASD.CHOICE_GROUPS[g] || {}).type === 'spell' && Array.isArray(raw.choices[g]))
        .forEach((g) => { raw.choices[g] = raw.choices[g].map((n) => (n === from ? to : n)); });
    });
    save();
  };

  /** Change the active character. `change` receives the raw object and edits it in place. */
  WASD.updateCharacter = function (change) {
    if (!WASD.raw) return;
    change(WASD.raw);
    changed(false);
  };

  /** Change something kept beside the character. Put back, and false, when it can't be saved. */
  function changeBeside(key, value) {
    const entry = activeEntry();
    if (!entry) return false;
    const before = entry[key];
    const set = (v) => { if (v === undefined || v === null || (Array.isArray(v) && !v.length)) delete entry[key]; else entry[key] = v; };
    set(value);
    if (!practice && !save()) { set(before); save(); return false; }
    if (WASD.refresh) WASD.refresh();
    return true;
  }
  WASD.NOTE_LIMITS = NOTE_LIMITS;
  WASD.getNotes = () => clone((activeEntry() || {}).notes || []);
  WASD.updateNotes = (change) => { const list = WASD.getNotes(); return changeBeside('notes', cleanNotes(change(list) || list)); };
  WASD.getPicture = () => clone((activeEntry() || {}).picture || null);
  WASD.setPicture = function (picture) {
    const clean = cleanPicture(picture);
    return picture && !clean ? false : changeBeside('picture', clean);
  };

  /** Add a character (from the guided build or an import) and make it active. Returns its id. */
  WASD.addCharacter = function (raw, history) {
    practice = null; // a real character ends practice
    const entry = { id: newId(), raw: clone(raw), history: clone(history || []).slice(-MAX_HISTORY) };
    entry.raw.schema = SCHEMA;
    roster.characters.push(entry);
    roster.active = entry.id;
    changed(true);
    return entry.id;
  };
  WASD.setCharacter = WASD.addCharacter; // older name, kept for the tests

  WASD.switchCharacter = function (id) {
    if (!roster.characters.some((c) => c.id === id) || (roster.active === id && !practice)) return;
    practice = null;
    roster.active = id;
    changed(true);
  };

  WASD.deleteCharacter = function (id) {
    const i = roster.characters.findIndex((c) => c.id === id);
    if (i < 0) return;
    roster.characters.splice(i, 1);
    if (roster.active === id) roster.active = roster.characters.length ? roster.characters[0].id : null;
    changed(true);
  };

  WASD.listCharacters = function () {
    return roster.characters.map((c) => {
      const ch = WASD.rules.derive(c.raw);
      return {
        id: c.id,
        name: ch.identity.name,
        level: ch.identity.level,
        label: `${ch.identity.raceLabel} ${ch.identity.classLabel}, level ${ch.identity.level}`,
        active: c.id === roster.active,
        historyCount: c.history.length,
        picture: c.picture ? c.picture.data : '',
      };
    });
  };

  /** Full data of one character (for export): { raw, history, notes, picture } (the last two only if it has them). */
  WASD.getCharacterData = function (id) {
    const c = roster.characters.find((x) => x.id === (id || roster.active));
    return c ? { raw: clone(c.raw), history: clone(c.history), ...clone(extrasOf(c)) } : null;
  };

  // ---------- Level history ----------

  function keepSnapshot(entry, raw) {
    const level = raw.identity.level;
    entry.history = entry.history.filter((h) => h.level !== level);
    entry.history.push({ level, savedAt: new Date().toISOString().slice(0, 10), raw: clone(raw) });
    entry.history.sort((a, b) => a.level - b.level);
    if (entry.history.length > MAX_HISTORY) entry.history.splice(0, entry.history.length - MAX_HISTORY);
  }

  /** Save a copy of the active character at its current level (one per level, newest wins). */
  WASD.saveSnapshot = function () {
    const entry = activeEntry();
    if (!entry) return;
    keepSnapshot(entry, entry.raw);
    save();
  };

  WASD.getHistory = function () {
    const entry = activeEntry();
    return entry ? entry.history.map((h) => ({ level: h.level, savedAt: h.savedAt })) : [];
  };

  /** Go back (or forward) to a saved level. The sheet you leave is saved at its own level first. */
  WASD.restoreLevel = function (level) {
    const entry = activeEntry();
    const snap = entry && entry.history.find((h) => h.level === level);
    if (!snap) return false;
    keepSnapshot(entry, entry.raw);
    entry.history = entry.history.filter((h) => h.level !== level);
    entry.raw = clone(snap.raw);
    changed(true);
    return true;
  };

  // ---------- Import ----------

  /*
   * Checking a character file someone imports. The file is untrusted, so
   * before it is used:
   *   - no text anywhere may contain < > or ` (nothing in a character needs
   *     them; with every value escaped when drawn, that rules out HTML injection);
   *   - the key numbers must be sensible whole numbers;
   *   - it must be our saved shape (schema) and work with the rules engine.
   * Accepts one character ({ character, history }), a backup of several
   * ({ characters: [{ character, history }] }) or a bare character object. `notes` and `picture` can be beside `character`.
   * Returns { entries: [{ raw, history, notes, picture }] } or { error: 'reason in plain words' }.
   */
  const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
  function unsafeText(value) {
    if (typeof value === 'string') return /[<>`]/.test(value);
    if (Array.isArray(value)) return value.some(unsafeText);
    if (value && typeof value === 'object') return Object.keys(value).some((k) => unsafeText(k) || unsafeText(value[k]));
    return false;
  }
  /** Can something other than levels raise this character's hit points (a feat, an item)? */
  const listIn = (v) => (Array.isArray(v) ? v.filter(Boolean) : []);
  const hpFromMore = (raw) => !!listIn(raw.feats).length
    || listIn((raw.equipment || {}).items).some((i) => listIn(i.modifiers).some((m) => ['con', 'hp', 'hpPerLevel'].includes(m.stat)));
  function checkRaw(raw) {
    if (!raw || typeof raw !== 'object' || !raw.identity || !raw.combat || !raw.abilityScores) {
      return 'This file does not contain a character.';
    }
    if (raw.schema !== SCHEMA) return 'This character file is from a different version of the app.';
    const id = raw.identity;
    const hp = raw.combat.hp || {};
    const scoresOk = ['str', 'dex', 'con', 'int', 'wis', 'cha'].every((k) => int(raw.abilityScores[k], 1, 30));
    if (typeof id.name !== 'string' || !id.name.trim() || !int(id.level, 1, 20) || !scoresOk
      || !int(hp.max, 1, 9999) || !int(hp.current, 0, hpFromMore(raw) ? 9999 : hp.max) || !int(hp.temp, 0, 9999)) {
      return 'This character file has missing or impossible numbers (level, ability scores or hit points).';
    }
    if (WASD.checkClasses(id)) return `This character file has a class list that doesn’t work (${WASD.checkClasses(id)}).`;
    if (!usable(raw)) return 'This character file could not be read.';
    return '';
  }
  WASD.checkImport = function (text) {
    let data;
    try { data = JSON.parse(text); } catch (e) { return { error: 'This file is not a character file (it is not valid JSON).' }; }
    if (!data || typeof data !== 'object') return { error: 'This file does not contain a character.' };
    if (data.format === 'heros-ledger-pack') return { error: 'This is a content pack, not a character. Import it on the Content packs page.' };
    if (unsafeText(data)) return { error: 'This file contains characters that are not allowed (< > or `).' };
    let list;
    if (Array.isArray(data.characters)) list = data.characters;
    else if (data.character) list = [data];
    else list = [{ character: data }];
    if (!list.length) return { error: 'This backup file has no characters in it.' };
    if (list.length > 100) return { error: 'This backup has more than 100 characters.' };
    const entries = [];
    for (const item of list) {
      const raw = item && item.character;
      const problem = checkRaw(raw);
      if (problem) return { error: problem };
      const history = Array.isArray(item.history) ? item.history : [];
      for (const h of history) {
        if (!h || !int(h.level, 1, 20) || checkRaw(h.raw)) return { error: 'The level history in this file is damaged.' };
      }
      entries.push({ raw, history: history.map((h) => ({ level: h.level, savedAt: String(h.savedAt || ''), raw: h.raw })), ...extrasOf(item) });
    }
    // The content pack parts the characters use, if the file has them (checked like a pack file).
    const checked = WASD.packs ? WASD.packs.checkPacks(data.packs) : { packs: [] };
    if (checked.error) return { error: checked.error };
    return { entries, packs: checked.packs };
  };

  /** Add every checked entry from an import; the first one becomes active. Returns the names. */
  WASD.importCharacters = function (entries) {
    practice = null;
    const added = entries.map((e) => {
      const entry = { id: newId(), raw: clone(e.raw), history: clone(e.history).slice(-MAX_HISTORY), ...clone(extrasOf(e)) };
      roster.characters.push(entry);
      return entry;
    });
    if (added.length) roster.active = added[0].id;
    changed(true);
    return added.map((e) => e.raw.identity.name);
  };

  WASD.SCHEMA = SCHEMA;
})(window.WASD);
