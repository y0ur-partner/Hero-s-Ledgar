// Library page (#/library) and importing several packs at once. The packs here are made up for the tests (no rulebook text).
const out = [];
const log = (...a) => out.push(a.join(' '));
const ok = (cond, msg) => log(cond ? 'PASS' : 'FAIL', msg);
window.addEventListener('error', (e) => log('JSERROR', e.message, e.filename + ':' + e.lineno));
window.addEventListener('unhandledrejection', (e) => log('JSERROR', e.reason && e.reason.stack));
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const tick = (ms) => new Promise((r) => setTimeout(r, ms || 80));
const click = async (sel) => { const el = $(sel); if (!el) { log('FAIL missing', sel); return; } el.click(); await tick(); };
const put = async (sel, v) => {
  const el = $(sel); if (!el) { log('FAIL missing', sel); return; }
  el.value = v;
  ['input', 'change'].forEach((t) => el.dispatchEvent(new Event(t, { bubbles: true })));
  await tick(30);
};
const status = () => $('#status').textContent;
const flat = (el) => (el ? el.innerText.replace(/\s+/g, ' ').trim() : '');
const go = async (hash) => { location.hash = hash; await tick(150); };
const focusId = () => document.activeElement.id;
const K = WASD.packs;
const rows = () => $$('.library-entry');
const names = () => $$('.library-entry summary strong').map((x) => x.textContent);
const count = () => flat($('#library-count'));
const open = async (id) => { const el = $(`#${id}`); if (!el) { log('FAIL missing', id); return; } if (!el.open) { $(`#${id}-name`).click(); await tick(); } };
const pack = (id, name, more) => ({ format: 'heros-ledger-pack', version: 1, id, name, ...more });

const ONE = pack('one', 'Tower Tales', {
  classes: [{ name: 'Lamplighter', blurb: 'Keeps the lamps.', hitDie: 8, saves: ['wis', 'cha'], primary: ['wis'], weaponProf: ['simple'], armorProf: [], skills: { count: 2, from: ['Insight', 'History'] }, start: { weapon: 'club' }, subclass: { level: 3, title: 'Lamp Order' },
    features: { 1: [{ name: 'First Flame', summary: 'You light a lamp.\nIt stays lit.' }], 2: [{ name: 'Wick Sense', summary: 'You feel wicks.' }] } }],
  subclasses: [{ class: 'Rogue', name: 'Chimney Ghost', features: { 3: [{ name: 'Soot Step', summary: 'You leave no prints.' }] } }, { class: 'Nobody', name: 'Lost Path', features: { 3: [{ name: 'X', summary: 'Y' }] } }],
  races: [{ name: 'Stairfolk', speed: 25, bonuses: { con: 2 }, features: [{ name: 'Sure Steps', summary: 'You do not slip.' }] }],
  subraces: [{ race: 'Elf', name: 'Attic Elf', bonuses: { wis: 1 }, features: [{ name: 'Dust Eyes', summary: 'You see in dust.' }] }],
  feats: [{ name: 'Bell Ringer', summary: 'You ring bells.', modifiers: [{ stat: 'initiative', value: 1 }] }, { name: 'Giant Grip', summary: 'You hold on.', prerequisite: { str: 20 } }],
  spells: [{ name: 'Lamp Bolt', level: 1, school: 'evocation', classes: ['Wizard'], castingTime: '1 action', range: '60 feet', components: 'V', duration: 'Instantaneous', text: ['A spell of light.'] }, { name: 'Bless', level: 1, school: 'evocation', classes: ['Wizard'], castingTime: '1 action', range: '60 feet', components: 'V', duration: 'Instantaneous', text: ['Taken name.'] }],
  items: [{ name: 'Lamp Hook', kind: 'weapon', base: 'club', modifiers: [{ stat: 'toHit', value: 1 }, { stat: 'damage', value: 1 }], text: 'It glows.' }],
  backgrounds: [{ name: 'Caretaker', skills: ['Insight'], feature: { name: 'Spare Keys', summary: 'Doors open for you.' } }],
  lists: [{ name: 'Lamp Tricks', options: [{ name: 'Dim', summary: 'Less light.' }, { name: 'Flare', summary: 'More light.' }] }],
  conditions: [{ name: 'Sooty', summary: 'You are covered in soot.', check: 'dis' }],
});
const TWO = pack('two', 'Quiet Pages', { spells: [{ name: 'Hush Now', level: 2, school: 'illusion', classes: ['Bard'], castingTime: '1 action', range: 'Touch', components: 'S', duration: '1 minute', text: ['Quiet.'] }] });

async function finding() {
  await go('#/');
  ok($('#library-link') && $('#library-link').getAttribute('href') === '#/library', 'a Library button on the hub');
  $('#library-link').click(); await tick(200);
  ok($('#page-view-title').textContent === 'Library' && document.activeElement === $('#page-view-title') && /^Library/.test(document.title), 'it opens the Library, focus on its heading');
  ok(rows().length === 30 && /found\. Showing the first 30\./.test(count()) && /Show 30 more/.test(flat($('#library-more'))), 'everything, 30 at a time: ' + count());
  ok(!$$('#library-kind option').some((o) => /Optional class/.test(o.textContent)) && $$('#library-source option').length === 2, 'without packs: only the free rules’ kinds and source');
  await click('#library-more');
  ok(rows().length === 60 && focusId() === `${rows()[30].id}-name`, 'Show more adds 30, focus on the first new one');
  await put('#library-find', 'fireball'); await tick(500);
  ok(names()[0] === 'Fireball' && /^\d found\.$/.test(count()) && $('#library-count').getAttribute('aria-live') === 'polite', 'finds a spell, says how many: ' + count());
  ok(/Spell · level 3 evocation · Free rules/.test(flat(rows()[0])), 'what it is and where from');
  const field = $('#library-find'); field.focus(); await put('#library-find', 'fire');
  ok($('#library-find') === field && focusId() === 'library-find', 'typing doesn’t redraw the field');
  ok(names()[0].startsWith('Fire') && names().indexOf('Fire Bolt') < names().indexOf('Wall of Fire'), 'names that start with it come first');
  await put('#library-find', 'evasion');
  ok(names().includes('Rogue') && names().includes('Monk') && /has Evasion/.test(flat(rows()[names().indexOf('Rogue')])), 'a feature finds its class: ' + names().join());
  await put('#library-find', 'hunters prey'); ok(names()[0] === 'Hunter’s Prey', 'apostrophes don’t matter');
  await put('#library-find', 'zzzz'); await tick(500);
  ok(/Nothing found for “zzzz”/.test(flat($('#library-results'))) && count() === '0 found.', 'nothing found says so');
  await put('#library-find', '<b>x'); ok(!$('#library-results b') && /<b>x/.test($('#library-results').textContent), 'what is typed is shown as text');
  await click('#library-clear'); ok(focusId() === 'library-find' && $('#library-find').value === '' && rows().length === 30, 'Clear filters, focus on the search field');
  const total = async (kind) => { await put('#library-kind', kind); await tick(450); return Number(count().split(' ')[0]); };
  ok(await total('classes') === 12 && await total('subclasses') === 12 && await total('races') === 9 && await total('subraces') === 4 && await total('spells') === 319, 'the SRD has 12 classes and subclasses, 9 races, 4 subraces, 319 spells');
  ok(await total('items') === WASD.WEAPONS.length + WASD.ARMOR.length && await total('conditions') === 15 && await total('feats') === 1 && await total('backgrounds') === 1, 'weapons and armor, 15 conditions, one feat, one background');
}

async function reading() {
  // Every entry's text can be written, without gaps.
  await click('#library-clear'); let n = 0;
  while ($('#library-more') && n++ < 60) await click('#library-more');
  const text = $('#library-results').textContent;
  ok(rows().length > 400 && !/undefined|\[object|\bNaN\b|\bnull\b/.test(text), `every entry's text is complete (${rows().length}) ${(/.{40}(undefined|\[object|\bNaN\b|\bnull\b).{20}/.exec(text) || [''])[0]}`);
  const ids = $$('[id]').map((x) => x.id); ok(new Set(ids).size === ids.length, 'no id twice');
  await put('#library-kind', 'spells'); await put('#library-find', 'magic missile'); await open('lib-spells-magic-missile');
  const s = WASD.rules.spellData('Magic Missile'); const body = $('#lib-spells-magic-missile .library-entry__body');
  ok(s.text.every((p) => body.textContent.includes(p)) && /Components/.test(body.textContent), 'a spell has its whole text');
  await put('#library-kind', 'classes'); await put('#library-find', 'rogue'); await open('lib-classes-rogue');
  const r = flat($('#lib-classes-rogue'));
  ok(/Hit die d8/.test(r) && /Saving throws Dexterity, Intelligence/.test(r) && /Level 5 Uncanny Dodge\./.test(r) && /Thief \(Roguish Archetype, level 3\)/.test(r), 'a class: hit die, saves, features by level, its subclass');
  ok($$('#lib-classes-rogue h3').length > 5, 'the levels can be reached by heading');
  await put('#library-kind', 'races'); await put('#library-find', 'half-elf'); await open('lib-races-half-elf');
  ok(/\+2 Charisma · \+1 to 2 ability scores of your choice \(not those above\)/.test(flat($('#lib-races-half-elf'))), 'a race: its ability scores');
  await put('#library-kind', 'classes'); await put('#library-find', 'rogue');
  ok($$('#lib-classes-rogue h3').length === Object.keys(WASD.classData.Rogue.features).length, 'a heading for each level');
  await go('#/'); await go('#/library');
  ok($('#library-find').value === 'rogue' && $('#library-kind').value === 'classes' && $('#lib-classes-rogue').open, 'back on the page: the same search, still open');
  await click('#library-clear');
}

async function packsIn() {
  K.change((p) => { p.length = 0; p.push(K.check(JSON.stringify(ONE)).pack, { ...K.check(JSON.stringify(TWO)).pack, on: false }); }); await tick(150);
  ok($$('#library-source option').map((o) => o.textContent).join('|') === 'Everywhere|Free rules|Tower Tales', 'the packs that are on are in From');
  await put('#library-source', 'Tower Tales'); await tick(450);
  ok(names().join('|') === 'Attic Elf|Bell Ringer|Caretaker|Chimney Ghost|Giant Grip|Lamp Bolt|Lamp Hook|Lamp Tricks|Lamplighter|Sooty|Stairfolk', 'one pack’s entries, without those not used: ' + names().join('|'));
  ok(!/undefined|\[object|\bNaN\b|\bnull\b/.test($('#library-results').textContent), 'their text is complete');
  await open('lib-classes-lamplighter');
  ok(/Keeps the lamps\./.test(flat($('#lib-classes-lamplighter'))) && /Level 2 Wick Sense\. You feel wicks\./.test(flat($('#lib-classes-lamplighter'))) && /The app adds:/.test(flat($('#lib-classes-lamplighter'))), 'a pack class, with what the app adds');
  await put('#library-find', 'soot');
  ok(names().join() === 'Sooty,Chimney Ghost' && /has Soot Step/.test(flat(rows()[1])), 'the name first, then the one that has it inside');
  await put('#library-source', 'Free rules'); await put('#library-find', 'bless'); ok(names()[0] === 'Bless' && /Free rules/.test(flat(rows()[0])), 'a name both have is the free rules’');
  await click('#library-clear'); await put('#library-find', 'hush now');
  ok(/Packs that are off aren’t searched: Quiet Pages/.test(flat($('#library-results'))), 'a pack that is off is named when nothing is found');
  // A setting's words don't change the rules text.
  K.change((p) => { p[0].setting = { words: true }; }); await tick(150); await put('#library-find', 'lamp bolt'); await open('lib-spells-lamp-bolt');
  ok(/A spell of light\./.test($('#lib-spells-lamp-bolt').textContent) && /Creation · level 1/.test(flat($('#lib-spells-lamp-bolt summary'))), 'a setting’s words: not in the rules text');
  K.change((p) => { delete p[0].setting; }); await tick(150); await click('#library-clear');
  // The pack is turned off while it is chosen in From.
  await put('#library-source', 'Tower Tales'); K.change((p) => { p[0].on = false; }); await tick(150);
  ok($('#library-source').value === '' && rows().length === 30, 'a source that is gone is cleared'); K.change((p) => { p[0].on = true; }); await tick(150);
}

async function adding() {
  const has = (n) => WASD.character.equipment.items.filter((i) => i.name === n).length;
  await put('#library-find', 'trident'); await open('lib-items-trident');
  ok($('#lib-items-trident-add').textContent === 'Add to Kira: Trident' && $('#lib-items-trident-add').getAttribute('aria-haspopup') === 'dialog', 'a weapon has Add to Kira: ' + flat($('#lib-items-trident-add')));
  const before = has('Trident');
  $('#lib-items-trident-add').focus(); await click('#lib-items-trident-add');
  ok($('#wizard-dialog').open && $('#itemKind-weapon').checked && $('#weaponId').value === 'trident', 'the Add item dialog, with the trident chosen');
  await click('#wizard-cancel'); ok(has('Trident') === before && focusId() === 'lib-items-trident-add', 'Cancel adds nothing, focus back on the button');
  await click('#lib-items-trident-add'); await click('#wizard-next'); await tick(120);
  ok(has('Trident') === before + 1 && /Trident added to your items/.test(status()) && focusId() === 'lib-items-trident-add' && $('#lib-items-trident').open, 'added; the entry stays open, focus on the button');
  await put('#library-find', 'shield'); await put('#library-kind', 'items'); await open('lib-items-shield'); await click('#lib-items-shield-add');
  ok($('#itemKind-armor').checked && $('#armorId').value === 'shield', 'a shield too'); await click('#wizard-cancel');
  await put('#library-find', 'lamp hook'); await open('lib-items-lamp-hook'); ok(/Club\. 1d4 bludgeoning.*\+1.*It glows\./.test(flat($('#lib-items-lamp-hook'))), 'a pack item: what it is and its text'); await click('#lib-items-lamp-hook-add');
  ok($('#itemKind-pack').checked && $('#packItem').value === 'Lamp Hook', 'a pack item is chosen'); await click('#wizard-next'); await tick(120); ok(has('Lamp Hook') === 1, 'and added');
  // Feats: one it can take, one it can't, one it has.
  await put('#library-kind', 'feats'); await put('#library-find', 'bell'); await open('lib-feats-bell-ringer'); await click('#lib-feats-bell-ringer-add');
  ok($('#featName').value === 'Bell Ringer', 'Add a feat, with it chosen'); await click('#wizard-next'); for (let i = 0; i < 4 && $('#wizard-dialog').open; i++) await click('#wizard-next'); await tick(120);
  ok(WASD.character.feats.some((f) => f.name === 'Bell Ringer') && !$('#lib-feats-bell-ringer-add') && /Kira can’t take it now: already taken/.test(flat($('#lib-feats-bell-ringer'))), 'added; then it says it is taken');
  await put('#library-find', 'giant'); await open('lib-feats-giant-grip'); ok(!$('#lib-feats-giant-grip-add') && /Kira can’t take it now: needs Strength 20/.test(flat($('#lib-feats-giant-grip'))), 'a feat it can’t take says why');
  // Conditions: on and off.
  const on = () => [...(WASD.character.combat.conditions || []), ...(WASD.character.combat.customConditions || []).map((x) => x.name)];
  await put('#library-kind', 'conditions'); await put('#library-find', 'poisoned'); await open('lib-conditions-poisoned'); $('#lib-conditions-poisoned-add').focus(); await click('#lib-conditions-poisoned-add');
  ok(on().includes('poisoned') && /Poisoned on/.test(status()) && /Remove from Kira/.test(flat($('#lib-conditions-poisoned-add'))) && /Kira has it now/.test(flat($('#lib-conditions-poisoned'))) && focusId() === 'lib-conditions-poisoned-add', 'a condition is put on, the button now removes it');
  await click('#lib-conditions-poisoned-add'); ok(!on().includes('poisoned') && /Poisoned off/.test(status()) && /Add to Kira/.test(flat($('#lib-conditions-poisoned-add'))), 'and taken off');
  await put('#library-find', 'sooty'); await open('lib-conditions-sooty'); await click('#lib-conditions-sooty-add'); ok(on().includes('Sooty'), 'a pack condition too'); await click('#lib-conditions-sooty-add'); ok(!on().includes('Sooty'), 'on and off');
  await put('#library-find', 'exhaustion'); await open('lib-conditions-exhaustion'); ok(/Level 1\. Disadvantage on ability checks/.test(flat($('#lib-conditions-exhaustion'))) && !$('#lib-conditions-exhaustion-add'), 'exhaustion is for reading, its level is on the Combat card');
  await put('#library-kind', 'spells'); await put('#library-find', 'bless'); await open('lib-spells-bless'); ok(!$('#lib-spells-bless-add'), 'a spell is for reading');
  await click('#library-clear');
}

async function importing() {
  K.change((p) => { p.length = 0; }); await go('#/content');
  ok($('#pack-import').multiple && !$('#content-library'), 'the file field takes several files; no Library link without packs');
  const choose = async (list) => {
    const dt = new DataTransfer(); list.forEach(([name, v]) => dt.items.add(new File([typeof v === 'string' ? v : JSON.stringify(v)], name, { type: 'application/json' })));
    await tick(300); // a message still on its way from the step before would end the wait below too early
    $('#status').textContent = ''; const el = $('#pack-import'); el.focus(); el.files = dt.files; el.dispatchEvent(new Event('input', { bubbles: true }));
    for (let i = 0; i < 600 && !status() && !$('#confirm-dialog').open; i++) await tick(100);
  };
  const result = () => flat($('#pack-import-result'));
  const list = () => K.list().map((p) => p.name).join();
  let saves = 0; const real = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (/pack/i.test(k)) saves++; return real.call(this, k, v); };
  await choose([['tower.json', ONE], ['bad.json', '{"a":1}'], ['quiet.json', TWO], ['copy.json', { ...TWO, name: 'Copy' }]]);
  Storage.prototype.setItem = real;
  ok(list() === 'Tower Tales,Quiet Pages' && saves === 1, 'two packs from four files, saved once: ' + saves);
  ok(/Imported 2 of 4 files/.test(result()) && /tower\.json: Added Tower Tales: 1 class/.test(result()) && /bad\.json: Not imported\./.test(result()) && /copy\.json: Not imported\. It is the same pack as in quiet\.json/.test(result()), 'the page says what happened to each: ' + result());
  ok(/1 entry not used/.test(result()), 'and which entries aren’t used');
  ok(/Imported 2 of 4 files: Tower Tales and Quiet Pages\. Not imported: bad\.json and copy\.json/.test(status()) && focusId() === 'pack-import', 'it is announced, focus stays on the field: ' + status());
  ok($('#content-library'), 'a link to the Library');
  K.change((p) => { p[1].on = false; });
  const NEW = { ...TWO, name: 'Quieter Pages' }; const THREE = pack('three', 'Third', { spells: [{ ...TWO.spells[0], name: 'Third Word' }] });
  await choose([['a.json', { ...ONE, name: 'Taller Tales' }], ['b.json', NEW], ['c.json', THREE]]);
  ok($('#confirm-dialog').open && /Replace 2 packs\?/.test($('#confirm-title').textContent) && /You already have Tower Tales and Quiet Pages/.test(flat($('#confirm-dialog'))) && /imports only the new pack/.test(flat($('#confirm-dialog'))), 'one question for the packs that are here: ' + flat($('#confirm-dialog')));
  await click('#confirm-no'); await tick(150);
  ok(list() === 'Tower Tales,Quiet Pages,Third' && /a\.json: Not imported\. You kept your own Tower Tales/.test(result()) && /Imported 1 of 3/.test(result()), 'Cancel keeps yours and adds the new one');
  await choose([['a.json', { ...ONE, name: 'Taller Tales' }], ['b.json', NEW]]); ok(!/Cancel keeps/.test(flat($('#confirm-dialog'))), 'no word about new packs when there are none'); await click('#confirm-yes'); await tick(150);
  ok(list() === 'Taller Tales,Quieter Pages,Third' && !K.list()[1].on && /Replaced Quieter Pages: 1 spell\. It is off\./.test(result()), 'Replace swaps both, a pack that is off stays off');
  // Storage full: nothing changes.
  Storage.prototype.setItem = () => { throw new Error('full'); };
  try { await choose([['d.json', pack('four', 'Fourth', { spells: [{ ...TWO.spells[0], name: 'Fourth Word' }] })], ['e.json', pack('five', 'Fifth', { spells: [{ ...TWO.spells[0], name: 'Fifth Word' }] })]]); } finally { Storage.prototype.setItem = real; }
  ok(/could not be saved/.test(flat($('#pack-import-error'))) && list() === 'Taller Tales,Quieter Pages,Third' && !$('#pack-import-result'), `a full browser storage: nothing is imported, the page says so: ${flat($('#pack-import-error'))} | ${list()} | ${result()}`);
  // The most packs you can have.
  K.change((p) => { while (p.length < K.MAX.packs - 1) p.push({ id: `x${p.length}`, name: `X ${p.length}`, on: false }); });
  await choose([['d.json', pack('four', 'Fourth', { spells: [{ ...TWO.spells[0], name: 'Fourth Word' }] })], ['e.json', pack('five', 'Fifth', { spells: [{ ...TWO.spells[0], name: 'Fifth Word' }] })]]);
  ok(K.list().length === K.MAX.packs && /d\.json: Added Fourth/.test(result()) && new RegExp(`e\\.json: Not imported\\. You can have ${K.MAX.packs} packs`).test(result()), `only as many as fit: ${K.list().length} ${result()}`);
  await go('#/'); await go('#/content'); ok(!$('#pack-import-result'), 'the list is gone when you come back');
  K.change((p) => { p.length = 0; });
}

async function noCharacter() {
  WASD.listCharacters().forEach((c) => WASD.deleteCharacter(c.id)); await tick(150);
  await go('#/library'); await put('#library-find', 'trident'); await open('lib-items-trident');
  ok(!WASD.hasCharacter() && rows().length >= 1 && !$('#lib-items-trident-add') && /Once you have a character/.test(flat($('main'))), 'without a character: everything to read, no Add buttons');
  await go('#/help'); ok($('#help-library'), 'a link on the Help page'); await go('#/characters'); ok($('#characters-library'), 'and on the Characters page');
}

(async () => {
  WASD.resetCharacter(); WASD.hub.resetOrder(); localStorage.removeItem('wasd.packs.v1'); await tick(200);
  for (const part of [finding, reading, packsIn, adding, importing, noCharacter]) {
    try { await part(); } catch (e) { log('EXCEPTION', part.name, e.stack); if ($('#wizard-dialog').open) $('#wizard-cancel').click(); }
  }
  const pre = document.createElement('pre'); pre.id = 'test-out'; pre.textContent = out.join('\n'); document.body.appendChild(pre);
})();
