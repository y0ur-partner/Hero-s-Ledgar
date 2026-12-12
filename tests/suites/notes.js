// Notes page (#/notes), the character's picture, favorites, and the Print page (#/print).
const out = [];
const log = (...a) => out.push(a.join(' '));
const ok = (cond, msg) => log(cond ? 'PASS' : 'FAIL', msg + (cond ? '' : ` [status: ${document.querySelector('#status').textContent}]`));
window.addEventListener('error', (e) => log('JSERROR', e.message, e.filename + ':' + e.lineno));
window.addEventListener('unhandledrejection', (e) => log('JSERROR', e.reason && e.reason.stack));
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const tick = (ms) => new Promise((r) => setTimeout(r, ms || 80));
const click = async (sel) => { const el = $(sel); if (!el) { log('FAIL missing', sel); return; } el.focus(); el.click(); await tick(); };
const put = async (sel, v) => { const el = $(sel); if (!el) { log('FAIL missing', sel); return; } el.focus(); el.value = v; ['input', 'change'].forEach((t) => el.dispatchEvent(new Event(t, { bubbles: true }))); await tick(); };
const status = () => $('#status').textContent;
const flat = (el) => (el ? el.innerText.replace(/\s+/g, ' ').trim() : '');
const focusId = () => document.activeElement.id;
const go = async (hash) => { location.hash = hash; await tick(150); };
const roster = () => JSON.parse(localStorage.getItem('wasd.roster.v1'));
const titles = () => $$('.note summary strong').map((x) => x.textContent);
const row = (title) => $$('.note').find((n) => n.querySelector('strong').textContent === title);
const openRow = async (title) => { const r = row(title); if (!r.open) { r.querySelector('summary').click(); await tick(); } return r; };

async function write(kind, title, text, date) {
  await click('#note-new'); await put('#note-kind', kind); await put('#note-title', title); if (date !== undefined) await put('#note-date', date); await put('#note-text', text); await click('#wizard-next');
}

async function notes() {
  await go('#/');
  $('#notes-link').click(); await tick(200);
  ok($('#page-view-title').textContent === 'Notes' && document.activeElement === $('#page-view-title') && /No notes yet/.test(flat($('#page-view-body'))), 'a Notes button on the hub opens the empty Notes page');
  await click('#note-new');
  ok($('#note-kind').value === 'session' && /^\d{4}-\d{2}-\d{2}$/.test($('#note-date').value), 'a new note starts as today’s session');
  await click('#wizard-next'); ok($('#wizard-error').textContent === 'Enter a title.' && focusId() === 'note-title', 'a note needs a title');
  await put('#note-title', 'Session 1'); await put('#note-text', 'We met <Orla>'); await click('#wizard-next');
  ok(/leave out the characters/.test($('#wizard-error').textContent) && focusId() === 'note-text', 'the same characters are refused as everywhere');
  await put('#note-text', 'We met Orla.\nShe sells lamps.'); await put('#note-date', '2026-03-01'); await click('#wizard-next');
  ok(titles().join() === 'Session 1' && /Session saved: Session 1\./.test(status()) && /^note-.*-name$/.test(focusId()), 'saved, announced, focus on the new note');
  ok(row('Session 1').open && row('Session 1').querySelector('.pre-line').innerText.includes('\n') && /2026/.test(flat(row('Session 1'))), 'it is open, with its date and line breaks');
  await write('session', 'Session 2', 'The old mill.', '2026-03-08');
  await write('quest', 'Find the lamp', 'Orla asked us.');
  await write('quest', 'Pay the toll', '');
  await write('person', 'Orla', 'Lamp seller in the market.');
  await write('place', 'Old mill', 'Empty at night.');
  ok($$('#note-results h2').map(flat).join() === 'Quests (2),Session notes (2),People (1),Places (1)', 'grouped by kind: ' + $$('#note-results h2').map(flat).join());
  ok(titles().join() === 'Find the lamp,Pay the toll,Session 2,Session 1,Orla,Old mill', 'the newest session first');
  await openRow('Find the lamp'); await click(`#${row('Find the lamp').id}-done`);
  ok(titles().slice(0, 2).join() === 'Pay the toll,Find the lamp' && /Done/.test(flat(row('Find the lamp').querySelector('summary'))) && /Find the lamp is done/.test(status()), 'a done quest goes after the open ones');
  ok(focusId() === `${row('Find the lamp').id}-done` && /Open again/.test(flat(document.activeElement)), 'focus stays on its button');
  await put('#note-find', 'lamp'); await tick(500);
  ok(titles().join() === 'Find the lamp,Session 1,Orla' && $('#note-count').textContent === '3 of 6 notes shown.', 'search looks in the title and the text');
  await put('#note-show', 'person'); ok(titles().join() === 'Orla', 'one kind only');
  await put('#note-find', 'zzz'); ok(/No note matches/.test(flat($('#note-results'))), 'nothing found says so');
  await put('#note-find', ''); await put('#note-show', '');
  // Edit; a cancelled text comes back
  await openRow('Orla'); const id = row('Orla').id;
  await click(`#${id}-edit`); ok($('#note-kind').value === 'person' && $('label[for="note-title"]').textContent === 'Name' && !$('#note-date'), 'Edit has the note in it; a person has a name and no date');
  await put('#note-text', 'She knows more than she says.'); await click('#wizard-cancel');
  ok(/Not saved\. What you typed is kept/.test(status()) && focusId() === `${id}-edit`, 'Cancel says the text is kept');
  await click(`#${id}-edit`); ok($('#note-text').value === 'She knows more than she says.' && /didn’t save/.test(flat($('#wizard-body'))), 'and it is back');
  await click('#wizard-next'); ok(WASD.getNotes().find((n) => n.title === 'Orla').text === 'She knows more than she says.' && WASD.getNotes().length === 6, 'saved in the same note');
  await click(`#${id}-edit`); await click('#wizard-cancel'); ok(/Nothing changed/.test(status()), 'no change, no draft');
  await click(`#${row('Old mill').id}-name`); await click(`#${row('Old mill').id}-delete`); await click('#confirm-no'); ok(titles().includes('Old mill'), 'Delete asks first');
  await click(`#${row('Old mill').id}-delete`); await click('#confirm-yes'); ok(!titles().includes('Old mill') && focusId() === 'note-new' && /Deleted Old mill/.test(status()), 'deleted, focus on Add a note');
  // Where they are kept
  ok(roster().characters[0].notes.length === 5 && !WASD.raw.notes, 'saved beside the character');
  WASD.saveSnapshot(); ok(!JSON.stringify(roster().characters[0].history).includes('Orla'), 'the level history has no copies');
  WASD.updateCharacter((r) => { r.identity.level = 5; }); WASD.restoreLevel(4); await tick();
  ok(WASD.getNotes().length === 5, 'going back a level keeps the notes');
  WASD.loadCharacter(); ok(WASD.getNotes().length === 5, 'they are there after a reload');
  $('#open-quick-page').click(); await tick();
  ok($$('#quick-page-list a').length === 8 && flat($$('#quick-page-list a')[7]) === 'Notes', 'Quick Page has Notes as number 8');
  document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: '8', bubbles: true })); await tick(150); ok(location.hash === '#/notes' && !$('#quick-page').open, 'and the 8 key opens it');
}

/** A PNG file made here, as if the player had picked it. */
const pngFile = (w, h, type) => new Promise((done) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#336699'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.fillRect(w / 4, h / 4, w / 2, h / 2);
  c.toBlob((b) => done(new File([b], 'kira.png', { type: type || 'image/png' })), 'image/png');
});
async function pick(file) {
  const el = $('#picture-file'); const list = new DataTransfer(); list.items.add(file); el.files = list.files;
  el.dispatchEvent(new Event('input', { bubbles: true }));
  for (let i = 0; i < 400 && !$('#picture-preview img') && !$('#picture-preview .field-error'); i++) await tick(50);
  await tick();
}
async function picture() {
  await go('#/card/identity');
  ok(flat($('#picture-edit')) === 'Add a picture' && !$('.portrait') && !$('#picture-remove'), 'the Identity card has Add a picture');
  await click('#picture-edit'); await click('#wizard-next'); ok(/Choose a picture file first/.test($('#wizard-error').textContent) && focusId() === 'picture-file', 'it needs a file');
  await pick(new File(['hello'], 'x.txt', { type: 'text/plain' })); ok(/Choose a picture file: JPG/.test(flat($('#picture-preview'))), 'another kind of file is refused');
  await click('#wizard-cancel'); await click('#picture-edit');
  await pick(new File(['not a png'], 'x.png', { type: 'image/png' })); ok(/can’t open that picture/.test(flat($('#picture-preview'))), 'a broken picture is refused');
  await click('#wizard-cancel'); await click('#picture-edit');
  await pick(await pngFile(1600, 800));
  ok($('#picture-preview img') && /Picture ready/.test($('#wizard-live').textContent), 'a picture shows in the dialog and is announced');
  await put('#picture-alt', 'a rogue in a <hood>'); await click('#wizard-next'); ok(focusId() === 'picture-alt', 'the description follows the same rule');
  await put('#picture-alt', 'a rogue in a green hood'); await click('#wizard-next'); await tick(150);
  const img = $('.portrait');
  ok(img && img.alt === 'Picture of Kira: a rogue in a green hood' && img.naturalWidth === 480 && img.naturalHeight === 240, 'on the card, made smaller (480 × 240), with the description as its text');
  ok(WASD.getPicture().data.length < 200000 && /^data:image\/(webp|jpeg);base64,/.test(WASD.getPicture().data) && focusId() === 'picture-edit', 'small enough to save; focus on its button');
  await go('#/characters'); ok($('.character-row__picture') && $('.character-row__picture').alt === '', 'small in the Characters list (the name is next to it)');
  // Export and import
  const d = WASD.getCharacterData(); const file = JSON.stringify({ app: 'x', format: 2, character: d.raw, history: d.history, notes: d.notes, picture: d.picture });
  const got = WASD.checkImport(file); ok(!got.error && got.entries[0].notes.length === 5 && got.entries[0].picture.alt === 'a rogue in a green hood', 'notes and picture go in the character file');
  WASD.importCharacters(got.entries); await tick(); ok(WASD.getNotes().length === 5 && !!WASD.getPicture() && WASD.listCharacters().length === 2, 'and come back out of it');
  WASD.deleteCharacter(roster().active); await tick();
  const bad = (more) => WASD.checkImport(JSON.stringify({ character: d.raw, ...more }));
  ok(!bad({ picture: { data: 'https://example.com/x.png', alt: '' } }).entries[0].picture && !bad({ picture: { data: 'data:image/svg+xml;base64,AAAA' } }).entries[0].picture && !bad({ picture: 'x' }).entries[0].picture, 'a picture from the web or another type is dropped');
  ok(!!bad({ notes: [{ title: 'a<b' }] }).error, 'unsafe text in a note is refused');
  const odd = bad({ notes: [null, 5, { title: '' }, { title: 'Ok', kind: 'spaceship', id: '"><x', date: 'soon', text: 7 }].slice(0, 3).concat({ title: 'Ok', kind: 'spaceship', id: 'A b', date: 'soon', text: 7 }) }).entries[0].notes;
  ok(odd.length === 1 && odd[0].kind === 'other' && /^[a-z0-9-]+$/.test(odd[0].id) && odd[0].date === '' && odd[0].text === '', 'a damaged note is repaired');
  // No room left
  const real = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new Error('full'); };
  ok(WASD.updateNotes((l) => [...l, { title: 'Too much', kind: 'other' }]) === false && WASD.getNotes().length === 5, 'no room: the note isn’t added, and it says so'); Storage.prototype.setItem = real;
  await tick(3200); ok(/no room left to save/.test(status()), 'the player is told once that saving doesn’t work');
  await go('#/card/identity'); await click('#picture-remove'); await click('#confirm-no'); ok(!!WASD.getPicture(), 'Remove asks first');
  await click('#picture-remove'); await click('#confirm-yes'); ok(!WASD.getPicture() && !$('#card-view-body .portrait') && focusId() === 'picture-edit' && !roster().characters[0].picture, 'removed');
  // Practice: nothing of it is saved
  WASD.startPractice(WASD.sampleCharacter); await tick(); ok(WASD.getNotes().length === 0, 'the practice character starts without notes');
  WASD.updateNotes((l) => [...l, { title: 'Practice note', kind: 'other' }]); ok(WASD.getNotes().length === 1 && !localStorage.getItem('wasd.roster.v1').includes('Practice note'), 'its notes aren’t saved');
  WASD.endPractice(); await tick(); ok(WASD.getNotes().length === 5, 'your own are back afterwards');
}

async function favorites() {
  await go('#/card/combat');
  const list = () => $$('.attack-list .attack__info > strong').map((x) => x.textContent);
  const before = list(); const last = WASD.character.combat.attacks[WASD.character.combat.attacks.length - 1];
  ok($$('.btn--star').length === before.length && $$('.btn--star').every((b) => b.getAttribute('aria-pressed') === 'false' && /^Favorite: /.test(b.getAttribute('aria-label'))), 'every attack has a star');
  await click(`#fav-attack-${last.id}`);
  ok(list()[0] === last.name && list().length === before.length && $(`#fav-attack-${last.id}`).getAttribute('aria-pressed') === 'true', 'a starred attack comes first');
  ok(focusId() === `fav-attack-${last.id}` && /is a favorite now: it comes first in the list of attacks/.test(status()), 'announced, focus stays on the star');
  ok(WASD.character.combat.attacks[0].name === before[0], 'only the list on the card changes');
  await click(`#fav-attack-${last.id}`); ok(list().join() === before.join() && /no longer a favorite/.test(status()), 'and back');
  await click(`#fav-attack-${last.id}`);
  // Spells
  const f = { charName: 'Wren', className: 'Wizard', race: 'Human' }; Object.entries(WASD.classData.Wizard.suggested).forEach(([k, v]) => { f['score-' + k] = String(v); });
  const r = WASD.newCharacter.build(f);
  r.spellcasting = { ability: 'int', slots: [], spells: [{ name: 'Light', level: 0, cls: 'Wizard' }, { name: 'Magic Missile', level: 1, prepared: true, cls: 'Wizard' }, { name: 'Shield', level: 1, prepared: true, cls: 'Wizard' }, { name: 'Sleep', level: 1, prepared: false, cls: 'Wizard' }] };
  WASD.addCharacter(r); await go('#/card/spellcasting');
  const names = () => $$('.spell-row__name strong').map((x) => x.textContent);
  ok(!$$('#card-view-body h3').some((x) => flat(x) === 'Favorites'), 'no Favorites heading without one');
  const star = $$('.btn--star').find((b) => b.dataset.name === 'Shield'); await click(`#${star.id}`);
  ok(names()[0] === 'Shield' && names().filter((n) => n === 'Shield').length === 1 && names().length === 4 && flat($('#card-view-body .spell-group')) === 'Favorites', 'a starred spell moves to Favorites, at the top');
  ok(focusId() === star.id && !!$('#card-view-body .spell-list [data-action="cast-spell"]'), 'it can be cast from there');
  WASD.renameContent('spells', 'Shield', 'Shield Two'); ok(WASD.raw.favorites.spells.join() === 'Shield Two', 'a renamed pack spell stays a favorite'); WASD.renameContent('spells', 'Shield Two', 'Shield');
  const odd = JSON.parse(JSON.stringify(WASD.raw)); odd.favorites = { attacks: 'x', spells: [7, null, 'Sleep'] }; WASD.addCharacter(odd); await go('#/card/combat'); await go('#/card/spellcasting'); ok(names()[0] === 'Sleep', 'damaged favorites don’t break the cards');
}

async function printing() {
  const me = WASD.listCharacters()[0].id; WASD.switchCharacter(me); await go('#/');
  $('#print-link').click(); await tick(200);
  const sheet = () => flat($('#sheet'));
  ok($('#page-view-title').textContent === 'Print' && $('#sheet-name').textContent === 'Kira' && /Human Rogue 4 · Thief/.test(sheet()), 'the Print page shows the sheet');
  ok($$('#sheet h3').map(flat).join() === 'Abilities and saves,Skills,Attacks,Limited uses,Equipment,Proficiencies and languages,Features' || $$('#sheet h3').map(flat).join() === 'Abilities and saves,Skills,Attacks,Equipment,Proficiencies and languages,Features', 'its parts: ' + $$('#sheet h3').map(flat).join());
  ok(/Armor Class/i.test(sheet()) && sheet().includes(String(WASD.character.combat.armorClass)) && /Sneak Attack/.test(sheet()) && !/undefined|NaN|\[object/.test(sheet()), 'with her numbers');
  ok(flat($$('#sheet table')[1].rows[1]).startsWith(WASD.character.combat.attacks[WASD.character.combat.attacks.length - 1].name), 'the favorite attack is first');
  const short = sheet().length;
  await click('#print-text'); ok(sheet().length > short + 300 && focusId() === 'print-text' && /Feature text added to the sheet/.test(status()), 'feature text can go on it');
  await click('#print-story'); ok(/Backstory:/.test(sheet()), 'and the backstory');
  await click('#print-notes'); ok(/Pay the toll/.test(sheet()) && /She knows more/.test(sheet()), 'and the notes');
  await click('#print-large'); ok($('#sheet').classList.contains('sheet--large'), 'and large print'); await click('#print-large');
  // What is going on now isn't printed
  const prints = () => flat($$('#sheet .sheet__stats')[0]);
  const normal = prints(); WASD.combat.setCondition('restrained', true); WASD.updateCharacter((r) => { r.combat.exhaustion = 5; r.combat.hp.current = 1; }); await tick();
  ok(WASD.character.combat.speed === 0 && prints() === normal, 'conditions and exhaustion are left out'); WASD.combat.setCondition('restrained', false); WASD.updateCharacter((r) => { r.combat.exhaustion = 0; }); await tick();
  let printed = 0; const real = window.print; window.print = () => { printed++; }; await click('#print-now'); ok(printed === 1, 'the button opens the browser’s print window'); window.print = real;
  ok(getComputedStyle($('#sheet')).backgroundColor === 'rgb(255, 255, 255)' && getComputedStyle($('#sheet')).color === 'rgb(0, 0, 0)', 'black on white');
  document.documentElement.setAttribute('data-theme', 'dark'); await tick(); ok(getComputedStyle($('#sheet h3')).color === 'rgb(0, 0, 0)' && getComputedStyle($('#sheet')).backgroundColor === 'rgb(255, 255, 255)', 'also in the Dark theme'); document.documentElement.setAttribute('data-theme', 'contrast');
  // Casters of every class print without holes
  for (const cls of Object.keys(WASD.classData).filter((c) => !WASD.classData[c].pack)) {
    const f = { charName: cls, className: cls, race: 'Human' }; Object.entries(WASD.classData[cls].suggested).forEach(([k, v]) => { f['score-' + k] = String(v); });
    const r = WASD.newCharacter.build(f); for (let i = 1; i < 20; i++) WASD.gainLevel(r, cls);
    WASD.addCharacter(r); await go('#/'); await go('#/print');
    if (/undefined|NaN|\[object|null/.test(sheet()) || sheet().length < 600) ok(false, `${cls} 20 prints: ${(/.{20}(undefined|NaN|\[object|null).{20}/.exec(sheet()) || [''])[0]}`); else ok(true, `${cls} 20 prints`);
  }
  // Without a character
  WASD.listCharacters().forEach((c) => WASD.deleteCharacter(c.id)); await tick();
  await go('#/print'); ok(/no character to print/.test(flat($('#page-view-body'))), 'no character: Print says so');
  await go('#/notes'); ok(/there is none yet/.test(flat($('#page-view-body'))) && !$('#note-new'), 'and Notes too');
}

setTimeout(async () => {
  try { await notes(); await picture(); await favorites(); await printing(); } catch (e) { log('EXCEPTION', e.stack); }
  const pre = document.createElement('pre'); pre.id = 'test-out'; pre.textContent = out.join('\n'); document.body.appendChild(pre);
}, 300);
