// Pack casting suite: spellcasting for content pack classes and for subclasses that bring it (a class that doesn't cast):
// the file checks, spell slots by kind of caster, multiclass slots, the spell lists, New character, Level Up, the
// Spellcasting card, the class and subclass forms, renaming, and a pack that is off.
// Everything here is made up for the tests (no rulebook text). Slot numbers come from the SRD tables in js/data/classes.js.
const out = [];
const log = (...a) => out.push(a.join(' '));
const ok = (cond, msg) => log(cond ? 'PASS' : 'FAIL', msg);
window.addEventListener('error', (e) => log('JSERROR', e.message, e.filename + ':' + e.lineno));
window.addEventListener('unhandledrejection', (e) => log('JSERROR', e.reason && e.reason.stack));
const $ = (s) => document.querySelector(s);
const tick = (ms) => new Promise((r) => setTimeout(r, ms || 80));
const click = async (sel) => { const el = $(sel); if (!el) { log('FAIL missing', sel); return; } el.click(); await tick(); };
const put = async (sel, v) => {
  const el = $(sel); if (!el) { log('FAIL missing', sel); return; }
  el.value = v;
  ['input', 'change'].forEach((t) => el.dispatchEvent(new Event(t, { bubbles: true })));
  await tick(30);
};
const flat = (el) => el.innerText.replace(/\s+/g, ' ');
const status = () => $('#status').textContent;
const heading = () => $('#wizard-heading').textContent;
const body = () => flat($('#wizard-body'));
const page = () => flat($('main'));
const error = () => ($('#wizard-error').hidden ? '' : $('#wizard-error').textContent);
const next = () => click('#wizard-next');
const go = async (hash) => { location.hash = hash; await tick(150); };
const focusId = () => document.activeElement.id;
const J = (o) => JSON.parse(JSON.stringify(o));
const K = WASD.packs;
const fileOf = (more) => JSON.stringify({ format: 'heros-ledger-pack', version: 1, id: 'cast-pack', name: 'Cogs', ...more });
const setPacks = (list) => K.change((p) => { p.length = 0; p.push(...list.map((x) => ({ on: true, ...J(x) }))); });
const radio = (name, value) => `#${$(`input[name=${name}][value="${value}"]`).id}`;

// Made-up content: a class that casts from level 1 (half caster, rounded up), a class that doesn't, a Fighter subclass
// that learns wizard spells (third caster), a pact subclass for the class that doesn't, and a cantrip made for the caster.
const BASE = { hitDie: 8, saves: ['con', 'int'], skills: { count: 2 }, start: { weapon: 'club' } };
const GEAR = {
  ...BASE, name: 'Gearwright', primary: ['int', 'con'], subclass: { level: 3, title: 'Guild' },
  features: { 1: [{ name: 'Tinkering', summary: 'You fiddle.' }] },
  casting: { ability: 'int', type: 'halfUp', from: 1, prepare: 'halfLevel', cantrips: { 1: 2, 10: 3 }, spells: ['Cure Wounds', 'Shield', 'Detect Magic'], ritual: true },
};
const ASH = { ...BASE, name: 'Ash Knight', primary: ['str', 'cha'], subclass: { level: 3, title: 'Order' }, features: { 1: [{ name: 'Ash', summary: 'Grey.' }] } };
const RUNE = {
  class: 'Fighter', name: 'Runeguard', features: { 3: [{ name: 'Rune Magic', summary: 'Made up.' }] },
  casting: { ability: 'int', type: 'third', from: 3, prepare: 'known', cantrips: { 3: 2, 10: 3 }, known: { 3: 3, 4: 4, 7: 5 }, lists: ['Wizard'] },
};
const EMBER = {
  class: 'Ash Knight', name: 'Order of Embers', features: { 3: [{ name: 'Ember Pact', summary: 'Made up.' }] },
  casting: { ability: 'cha', type: 'pact', from: 3, prepare: 'known', cantrips: { 3: 1 }, known: { 3: 2, 5: 3 }, pactSlots: { 3: 1, 7: 2 }, pactLevel: { 3: 1, 6: 2, 11: 3 }, lists: ['Warlock'] },
};
const SPARK = { name: 'Spark Jolt', level: 0, school: 'evocation', classes: ['Gearwright'], castingTime: '1 action', range: '30 feet', components: 'V, S', duration: 'Instantaneous', text: ['A small spark.'] };
const PACK = { id: 'cogs', name: 'Cogs', classes: [GEAR, ASH], subclasses: [RUNE, EMBER], spells: [SPARK] };
const CLEAN = () => K.check(fileOf(PACK)).pack;

function mk(className, more) {
  const f = { charName: 'Cog', className, race: 'Human', ...more };
  Object.entries(WASD.classData[className].suggested).forEach(([k, v]) => { f['score-' + k] = String(v); });
  return WASD.newCharacter.build(f);
}
const raise = (raw, className, to, sub) => { while (WASD.classesOf(raw).find((c) => c.name === className).level < to) WASD.gainLevel(raw, className, sub); return raw; };
const slots = (ch) => (ch.spellcasting ? ch.spellcasting.slots.map((s) => `${s.level}:${s.total}${s.key === 'pact' || s.pact ? 'p' : ''}`).join(',') : 'none');
const casterOf = (ch, name) => ch.spellcasting.classes.find((c) => c.name === name);
const slotsAt = (className, levels, sub) => Object.fromEntries(levels.map((l) => [l, (WASD.slotTotals(className, l, sub) || []).map((s) => s.total).join('/')]));

async function checkingFiles() {
  const err = (casting, more) => K.check(fileOf({ classes: [{ ...BASE, name: 'Testclass', casting, ...more }] })).error || '';
  ok(!err({ ability: 'wis', type: 'full', prepare: 'level' }), 'the smallest spellcasting passes');
  ok(/kind of spellcaster/.test(err({ ability: 'int', type: 'quarter', prepare: 'level' })) && /spellcasting ability/.test(err({ ability: 'luck', type: 'full', prepare: 'level' }))
    && /how it gets its spells/.test(err({ ability: 'int', type: 'full' })), 'kind, ability and how it gets spells are checked');
  ok(/number of spells known/.test(err({ ability: 'int', type: 'full', prepare: 'known' })) && /from 0 to 60/.test(err({ ability: 'int', type: 'full', prepare: 'known', known: { 1: 99 } }))
    && /isn’t a level/.test(err({ ability: 'int', type: 'full', prepare: 'level', cantrips: { 0: 2 } })), 'spells known and cantrips by level are checked');
  ok(/number of pact slots/.test(err({ ability: 'cha', type: 'pact', prepare: 'level' })) && /level of the pact slots/.test(err({ ability: 'cha', type: 'pact', prepare: 'level', pactSlots: { 1: 1 } }))
    && /from 1 to 9/.test(err({ ability: 'cha', type: 'pact', prepare: 'level', pactSlots: { 1: 1 }, pactLevel: { 1: 0 } })), 'pact slots need how many and their level');
  const PACT = { ability: 'cha', type: 'pact', prepare: 'level', pactSlots: { 1: 1 }, pactLevel: { 1: 1 } };
  const shared = (pactShare) => K.check(fileOf({ classes: [{ ...BASE, name: 'Testclass', casting: { ...PACT, pactShare } }] }));
  ok(shared('third').pack.classes[0].casting.pactShare === 'third' && !('pactShare' in shared(undefined).pack.classes[0].casting)
    && /join another Pact Magic class/.test(shared('quarter').error), 'joining another pact class: third, half or all, or left out');
  const sub = (more) => K.check(fileOf({ subclasses: [{ ...RUNE, ...more }] })).error || '';
  ok(!sub({}) && /already cast spells/.test(sub({ class: 'Wizard' })) && /from 3 to 20/.test(sub({ casting: { ...RUNE.casting, from: 2 } })), 'a subclass brings spellcasting only to a class that doesn’t cast, from its level');
  ok(/don’t cast spells/.test(sub({ casting: undefined, spellList: ['Shield'] })) && !sub({ spellList: ['Shield'], alwaysPrepared: { 3: ['Shield'] } }), 'a Fighter subclass can have spell lists only with spellcasting');
  ok(!K.check(fileOf({ subclasses: [{ class: 'Ash Knight', name: 'X', features: {}, spellList: ['Shield'] }] })).error, 'a pack class’s subclass can have spell lists (checked when packs are read)');
  const r = K.check(fileOf(PACK));
  ok(!r.error && r.pack.classes[0].casting.cantrips[10] === 3 && r.pack.subclasses[1].casting.pactLevel[11] === 3, 'the test pack passes: ' + (r.error || ''));
}

async function slotRules() {
  const C = WASD.castingForm;
  const pf = { castType: 'pact', castAbility: 'int', castFrom: '3', castPrepare: 'level', castPactSlots: '3: 1', castPactLevel: '3: 1' };
  ok(C.from({ ...pf, castPactShare: 'third' }).pactShare === 'third' && !('pactShare' in C.from(pf)) && !('pactShare' in C.from({ ...pf, castType: 'full', castPactShare: 'third' }))
    && /adding a third of its levels to another Pact Magic class’s level/.test(C.words(C.from({ ...pf, castPactShare: 'third' }))) && C.fields({ ...C.from({ ...pf, castPactShare: 'half' }) }).castPactShare === 'half', 'the form reads, saves and words joining another pact class');
  setPacks([CLEAN()]); await tick(100);
  ok(WASD.castingOf('Gearwright').type === 'halfUp' && !WASD.castingOf('Fighter') && WASD.castingOf('Fighter', 'Runeguard').type === 'third' && WASD.castingOf('Fighter', 'Champion') === null, 'castingOf: the class’s, or its subclass’s');
  ok(WASD.castingOf('Wizard') === WASD.classData.Wizard.casting && WASD.castingOf('constructor') === null, 'SRD classes as before; an odd name is nothing');
  // Half caster, rounded up: the full casters' table at half the class level, rounded up.
  const g = slotsAt('Gearwright', [1, 2, 3, 5, 9, 17, 20]);
  ok(g[1] === '2' && g[2] === '2' && g[3] === '3' && g[5] === '4/2' && g[9] === '4/3/2' && g[17] === '4/3/3/3/1' && g[20] === '4/3/3/3/2', 'half caster, rounded up: ' + JSON.stringify(g));
  // Third caster: the full table at a third of the class level, rounded up, from its first level.
  const t = slotsAt('Fighter', [2, 3, 4, 7, 10, 13, 16, 19], 'Runeguard');
  ok(t[2] === '' && t[3] === '2' && t[4] === '3' && t[7] === '4/2' && t[10] === '4/3' && t[13] === '4/3/2' && t[16] === '4/3/3' && t[19] === '4/3/3/1', 'third caster: ' + JSON.stringify(t));
  const p = slotsAt('Ash Knight', [2, 3, 6, 7, 11], 'Order of Embers');
  ok(p[2] === '' && p[3] === '1' && p[7] === '2' && WASD.slotTotals('Ash Knight', 11, 'Order of Embers')[0].level === 3 && WASD.slotTotals('Ash Knight', 6, 'Order of Embers')[0].pact, 'pact slots from its own table: ' + JSON.stringify(p));
  ok(slotsAt('Paladin', [1, 2, 3, 5])[5] === '4/2' && slotsAt('Warlock', [11])[11] === '3', 'the SRD tables are unchanged');

  // Characters.
  let raw = mk('Gearwright');
  let ch = WASD.rules.derive(raw);
  const gw = casterOf(ch, 'Gearwright');
  ok(slots(ch) === '1:2' && gw.cantripsKnown === 2 && gw.kind === 'prepared' && gw.preparedMax === 3 && gw.abilityKey === 'int' && gw.ritual, 'Gearwright 1: 2 slots, 2 cantrips, prepares Int +3 + 0: ' + JSON.stringify([slots(ch), gw.preparedMax]));
  raise(raw, 'Gearwright', 10); ch = WASD.rules.derive(raw);
  ok(casterOf(ch, 'Gearwright').preparedMax === 8 && casterOf(ch, 'Gearwright').cantripsKnown === 3 && casterOf(ch, 'Gearwright').maxSpellLevel === 3, 'Gearwright 10: prepares 3 + 5, 3 cantrips, up to 3rd level');

  raw = mk('Fighter');
  raise(raw, 'Fighter', 2); ok(!WASD.rules.derive(raw).spellcasting, 'Fighter 2: no spellcasting yet');
  raise(raw, 'Fighter', 3, 'Runeguard'); ch = WASD.rules.derive(raw);
  const rg = casterOf(ch, 'Fighter');
  ok(raw.identity.subclass === 'Runeguard' && slots(ch) === '1:2' && rg.kind === 'known' && rg.spellsKnown === 3 && rg.cantripsKnown === 2 && ch.spellcasting.ability === 'Intelligence', 'Fighter 3, Runeguard: 2 slots, 3 spells known, 2 cantrips, Intelligence');
  ok(WASD.featuresAt('Fighter', 3, 'Runeguard').some((x) => x.name === 'Rune Magic'), 'and its features');

  // Multiclass: shared slots by caster level; pact slots apart.
  raw = raise(mk('Fighter'), 'Fighter', 3, 'Runeguard'); raw.abilityScores.int = 13;
  WASD.gainLevel(raw, 'Wizard'); WASD.gainLevel(raw, 'Wizard');
  ok(slots(WASD.rules.derive(raw)) === '1:4,2:2', 'Fighter 3 (a third: 1) / Wizard 2: a 3rd-level caster’s slots');
  raw = raise(mk('Gearwright'), 'Gearwright', 3); raw.abilityScores.cha = 13;
  WASD.gainLevel(raw, 'Paladin'); WASD.gainLevel(raw, 'Paladin');
  ok(slots(WASD.rules.derive(raw)) === '1:4,2:2', 'Gearwright 3 (half, rounded up: 2) / Paladin 2 (half: 1): a 3rd-level caster’s slots');
  raw = raise(mk('Ash Knight'), 'Ash Knight', 3, 'Order of Embers'); raw.abilityScores.int = 13;
  ok(slots(WASD.rules.derive(raw)) === '1:1p', 'Ash Knight 3, Order of Embers: one 1st-level pact slot');
  raw.spellcasting = { ability: 'cha', slots: [{ level: 1, total: 1, used: 1 }], spells: [] };
  WASD.gainLevel(raw, 'Gearwright'); ch = WASD.rules.derive(raw);
  ok(slots(ch) === '1:2,1:1p' && ch.spellcasting.classes.map((c) => c.name).join() === 'Ash Knight,Gearwright', 'with a level of Gearwright: its slots, and the pact slot apart: ' + slots(ch));
  ok(raw.spellcasting.pact.used === 1 && !raw.spellcasting.slots.length && ch.spellcasting.slots.find((s) => s.key === 'pact').used === 1, 'the used pact slot moved out of the shared list');

  // Pact Magic that joins another pact class (pactShare): a share of its levels is added to the Warlock's level.
  raw = raise(mk('Ash Knight'), 'Ash Knight', 3, 'Order of Embers'); raw.abilityScores.cha = 13;
  WASD.gainLevel(raw, 'Warlock'); WASD.gainLevel(raw, 'Warlock');
  ok(slots(WASD.rules.derive(raw)) === '1:1p', 'without it, Ash Knight 3 / Warlock 2: only the first pact class counts');
  setPacks([{ ...CLEAN(), subclasses: CLEAN().subclasses.map((x) => (x.name === 'Order of Embers' ? { ...x, casting: { ...x.casting, pactShare: 'third' } } : x)) }]); await tick(100);
  ok(WASD.castingOf('Ash Knight', 'Order of Embers').pactShare === 'third', 'castingOf has it');
  ok(slots(WASD.rules.derive(raw)) === '2:2p', 'Ash Knight 3 (a third: 1) / Warlock 2: a 3rd-level Warlock’s slots, two 2nd-level: ' + slots(WASD.rules.derive(raw)));
  let w = raise(mk('Warlock'), 'Warlock', 2); w.abilityScores.str = 13;
  WASD.gainLevel(w, 'Ash Knight'); raise(w, 'Ash Knight', 6, 'Order of Embers');
  ok(slots(WASD.rules.derive(w)) === '2:2p', 'Warlock first, Ash Knight 6 (a third: 2): a 4th-level Warlock’s slots: ' + slots(WASD.rules.derive(w)));
  w = raise(mk('Ash Knight'), 'Ash Knight', 3, 'Order of Embers');
  ok(slots(WASD.rules.derive(w)) === '1:1p', 'alone it uses its own table');
  w = raise(mk('Warlock'), 'Warlock', 19); WASD.gainLevel(w, 'Ash Knight'); raise(w, 'Ash Knight', 3, 'Order of Embers'); w.abilityScores.str = 13;
  ok(slots(WASD.rules.derive(w)) === '5:4p', 'Warlock 19 + 1: no higher than a 20th-level Warlock: ' + slots(WASD.rules.derive(w)));
  setPacks([CLEAN()]); await tick(100);

  // Spell lists.
  const P = WASD.spellPicker;
  ch = WASD.rules.derive(mk('Gearwright'));
  let r = P.rulesFor(ch, 'create');
  const cantrips = P.listFor(r.lists, 0, 0, [], r.extra).map((s) => s.name);
  const spells = P.listFor(r.lists, 1, r.maxSpellLevel, [], r.extra).map((s) => s.name);
  ok(cantrips.join() === 'Spark Jolt' && spells.join() === 'Cure Wounds,Detect Magic,Shield', 'Gearwright’s list: its own spells and the pack cantrip made for it: ' + [cantrips, spells].join(' | '));
  raw = raise(mk('Fighter'), 'Fighter', 3, 'Runeguard');
  r = P.rulesFor(WASD.rules.derive(raw), 'levelup', 0, 'Fighter');
  const wiz = P.listFor(r.lists, 1, r.maxSpellLevel, [], r.extra).map((s) => s.name);
  ok(r.kind === 'known' && r.spellMax === 3 && wiz.includes('Magic Missile') && !wiz.includes('Cure Wounds') && wiz.every((n) => WASD.rules.spellData(n).level === 1), 'Runeguard chooses 1st-level wizard spells');
}

async function newCharacter() {
  setPacks([CLEAN()]); await tick(100);
  await go('#/'); await click('#new-character'); await put('#char-name-input', 'Sprocket'); await next();
  await click(radio('className', 'Gearwright')); await next();
  await click(radio('race', 'Human')); await next();
  for (let i = 0; i < 10 && !/Cantrips/.test(heading()); i++) {
    if ($('#suggest-scores')) await click('#suggest-scores');
    if (/Skills/.test(heading()) && !$('#wizard-body input:checked')) { const boxes = [...document.querySelectorAll('#wizard-body input[type=checkbox]')]; for (const b of boxes.slice(0, 2)) await click(`#${b.id}`); }
    await next();
  }
  ok(/Cantrips/.test(heading()) && /Choose 2 cantrips/.test(body()) && $('#pickCantrips-spark-jolt') && !$('#pickCantrips-fire-bolt'), 'Cantrips: from its list (the pack cantrip made for it): ' + heading());
  await click('#pickCantrips-spark-jolt'); await next();
  ok(/Spells/.test(heading()) && /Prepare up to 3 spells/.test(body()) && $('#pickSpells-cure-wounds') && $('#pickSpells-detect-magic') && !$('#pickSpells-magic-missile'), 'Spells: prepare 3 from its list: ' + body().slice(0, 120));
  await click('#pickSpells-cure-wounds'); await click('#pickSpells-detect-magic');
  for (let i = 0; i < 6 && !/Review/.test(heading()); i++) await next();
  await next(); await tick(150);
  const ch = WASD.character;
  ok(ch.identity.className === 'Gearwright' && ch.spellcasting.spells.map((s) => s.name).join() === 'Spark Jolt,Cure Wounds,Detect Magic' && slots(ch) === '1:2', 'Sprocket casts: ' + JSON.stringify(ch.spellcasting.spells.map((s) => s.name)));

  // The Spellcasting card.
  await go('#/card/spellcasting');
  ok(/Spell save DC 13/.test(page()) && /Prepared 2 of 3/.test(page()) && $('#change-spells') && $('#cast-detect-magic'), 'the card: DC 8 + 2 + 3, 2 of 3 prepared: ' + page().slice(0, 200));
  const dm = ch.spellcasting.spells.find((s) => s.name === 'Detect Magic');
  ok(WASD.spellCast.castOptions(dm).some((o) => o.value === 'ritual'), 'a ritual spell can be cast as a ritual (ritual casting)');
  await click('#change-spells'); ok(/Cantrips/.test(heading()) && $('#pickCantrips-spark-jolt').checked, 'Change spells opens with the picks');
  await $('#wizard-cancel').click(); await tick();
}

async function levelUp() {
  setPacks([CLEAN()]); await tick(100);
  WASD.addCharacter(raise(mk('Fighter'), 'Fighter', 2)); await go('#/');
  await click('#level-up-btn');
  ok(/Step 1 of 5: Subclass/.test(heading()) && $('#subclassPick-runeguard'), 'Fighter 3: choose a Martial Archetype first: ' + heading());
  await click('#subclassPick-runeguard'); await next();
  ok(/Step 2 of 7: Hit points/.test(heading()), 'choosing Runeguard adds the Cantrips and Spells steps: ' + heading());
  await click('#hp-method-average'); await next();
  for (let i = 0; i < 4 && !/Cantrips/.test(heading()); i++) await next();
  ok(/Cantrips/.test(heading()) && /Choose 2 cantrips/.test(body()) && $('#pickCantrips-fire-bolt'), 'Runeguard brings spellcasting at once: wizard cantrips: ' + heading());
  await click('#pickCantrips-fire-bolt'); await click('#pickCantrips-light'); await next();
  ok(/Spells/.test(heading()) && /Choose 3 spells you know/.test(body()) && $('#pickSpells-shield'), 'and 3 spells known: ' + heading());
  await click('#pickSpells-shield'); await click('#pickSpells-magic-missile'); await click('#pickSpells-sleep');
  for (let i = 0; i < 6 && !/Review/.test(heading()); i++) await next();
  await next(); await tick(150);
  const ch = WASD.character;
  ok(ch.identity.subclass === 'Runeguard' && ch.spellcasting.spells.map((s) => s.name).sort().join() === 'Fire Bolt,Light,Magic Missile,Shield,Sleep' && slots(ch) === '1:2', 'saved: ' + status());
  await go('#/card/spellcasting');
  ok(/Spells known 3 of 3/.test(page()) && /Cantrips 2 of 2/.test(page()) && /Intelligence/.test(page()), 'the Spellcasting card: ' + page().slice(0, 200));
}

async function classForm() {
  setPacks([CLEAN()]); await go('#/content');
  await click('#pack-new-class');
  await put('#entryName', 'Rune Smith'); await click('#csave-int'); await next();
  await next(); await next(); // proficiencies, starting gear
  await click('#feature-add'); await put('#feature1-name', 'Runes'); await put('#feature1-text', 'You carve runes.'); await put('#subLevel', ''); await next();
  await next(); await next(); // class table, rules
  ok(/Spellcasting \(optional\)/.test(heading()) && /Step 7 of 9/.test(heading()), 'the Spellcasting step: ' + heading());
  await put('#castType', 'halfUp');
  ok(/half its level, rounded up/.test(body()) && $('#cast-slots-caption') && /Spell slots by class level/.test($('#cast-slots-caption').textContent) && /Step 7 of 10/.test(heading()), 'the kind is explained, with its slots; a Spell list step appears: ' + heading());
  const first = [...document.querySelectorAll('#wizard-body tbody tr')][0];
  ok(first && flat(first) === '1 2 –' || (first && /^1 2/.test(flat(first))), 'level 1: two 1st-level slots: ' + (first && flat(first)));
  await next(); ok(/Choose the spellcasting ability/.test(error()) && focusId() === 'castAbility', 'the ability is needed');
  await put('#castAbility', 'int'); await put('#castPrepare', 'known'); await next();
  ok(/how many spells it knows/.test(error()) && focusId() === 'castKnown', 'known spells need numbers');
  await put('#castKnown', '1: 2, 3 4'); await next(); ok(/“3 4” should look like 5: 3/.test(error()), 'numbers are checked: ' + error());
  await put('#castKnown', '1: 2, 3: 4'); await put('#castCantrips', '1: 2'); await click('#castRitual'); await next();
  ok(/Spell list/.test(heading()) && $('#castList-wizard') && !$('#castList-rune-smith') && $('#castSpells-magic-missile'), 'the Spell list step: ' + heading());
  await click('#castList-wizard');
  ok(!$('#castSpells-magic-missile') && $('#castSpells-cure-wounds') && /Spells on the Wizard list aren’t shown/.test(body()), 'spells on a checked list are left out');
  await click('#castSpells-cure-wounds'); ok(/Cure Wounds chosen\. 1 chosen\./.test($('#wizard-live').textContent), 'ticking a spell is announced: ' + $('#wizard-live').textContent);
  await next(); ok(/Multiclassing/.test(heading()), heading());
  await next();
  ok(/Review/.test(heading()) && /spellcasting: half caster \(rounded up\) with Intelligence from level 1, spells known by level, cantrips by level, ritual casting, choosing from Wizard spells and 1 more spell/i.test(body()) && $('#cast-slots-caption'), 'review: ' + body());
  await next(); await tick(150);
  const c = K.list()[0].classes.find((x) => x.name === 'Rune Smith');
  ok(c && c.casting.type === 'halfUp' && c.casting.prepare === 'known' && c.casting.known[3] === 4 && c.casting.cantrips[1] === 2 && c.casting.lists.join() === 'Wizard' && c.casting.spells.join() === 'Cure Wounds' && c.casting.ritual, 'saved: ' + JSON.stringify(c && c.casting));
  ok(WASD.castingOf('Rune Smith').known.slice(0, 3).join() === '2,2,4' && WASD.slotTotals('Rune Smith', 1)[0].total === 2, 'in use right away: ' + WASD.castingOf('Rune Smith').known.slice(0, 3));

  // Edit: the form starts from what was saved.
  await click('#edit-cogs-classes-rune-smith');
  for (let i = 0; i < 8 && !/Spellcasting/.test(heading()); i++) await next();
  ok($('#castType').value === 'halfUp' && $('#castKnown').value === '1: 2, 3: 4' && $('#castRitual').checked, 'Edit fills the spellcasting');
  ok(!$('#castPactShare'), 'only Pact Magic asks about joining another pact class');
  await put('#castType', 'pact');
  ok($('#castPactShare') && $('#castPactShare').value === '' && /With another Pact Magic class, like the Warlock/.test(body()), 'Pact Magic asks about joining another pact class');
  await put('#castType', ''); ok(!$('#castAbility') && /Step 7 of 9/.test(heading()), 'Doesn’t cast spells hides the rest and the Spell list step');
  await $('#wizard-cancel').click(); await tick();
}

async function subclassForm() {
  setPacks([CLEAN()]); await go('#/content');
  await click('#pack-new-subclass');
  await put('#className', 'Wizard'); await put('#entryName', 'Test School'); await next();
  await put('#feature1-name', 'X'); await put('#feature1-text', 'Y.'); await next(); await next(); await next(); await next();
  ok(/Spells \(optional\)/.test(heading()), 'a Wizard subclass has no Spellcasting step: ' + heading());
  await $('#wizard-cancel').click(); await tick();

  await click('#pack-new-subclass');
  await put('#className', 'Rogue'); await put('#entryName', 'Shadow Scholar'); await next();
  await put('#feature1-name', 'Shadow Study'); await put('#feature1-text', 'Made up.'); await next(); await next(); await next(); await next();
  ok(/Spellcasting \(optional\)/.test(heading()) && /Rogues don’t cast spells/.test(body()), 'a Rogue subclass can bring spellcasting: ' + heading());
  await put('#castType', 'third');
  ok($('#castFrom').value === '3' && ![...$('#castFrom').options].some((o) => o.value === '2') && $('#castList-wizard') && /From Rogue level/.test(body()), 'from Rogue level 3 or later, with the class lists');
  await put('#castAbility', 'int'); await put('#castPrepare', 'known'); await put('#castKnown', '3: 3, 4: 4'); await next();
  ok(/Spells \(optional\)/.test(heading()), 'then its spell lists: ' + heading());
  await next();
  ok(/Spells \(optional\)/.test(heading()) && /no spells to choose from/.test(error()) && document.activeElement === $('#spellList'), 'spellcasting with no spells to choose from is stopped: ' + error());
  await click('#wizard-back');
  ok(/Spellcasting \(optional\)/.test(heading()) && $('#castKnown').value === '3: 3, 4: 4', 'back to Spellcasting, answers kept');
  await click('#castList-wizard'); await next(); await next();
  ok(/Review/.test(heading()) && /spellcasting: third caster with Intelligence from level 3, spells known by level, choosing from Wizard spells/i.test(body()) && /From Rogue level/.test(body()), 'review: ' + body());
  await next(); await tick(150);
  const s = K.list()[0].subclasses.find((x) => x.name === 'Shadow Scholar');
  ok(s && s.casting.type === 'third' && s.casting.from === 3 && s.casting.lists.join() === 'Wizard' && WASD.castingOf('Rogue', 'Shadow Scholar').known[3] === 4, 'saved and in use: ' + JSON.stringify(s && s.casting));
}

async function pageNotes() {
  const castingAsh = { ...ASH, casting: { ability: 'wis', type: 'full', prepare: 'level' } };
  const lost = { ...GEAR, casting: { ...GEAR.casting, spells: ['Cure Wounds', 'Nope Spell'] } };
  setPacks([{ ...CLEAN(), classes: [lost, castingAsh] }]); await go('#/content');
  ok(/Its spellcasting isn’t used: Ash Knight already casts spells/.test(page()) && WASD.castingOf('Ash Knight', 'Order of Embers').type === 'full', 'a subclass’s spellcasting for a class that casts isn’t used, and the page says so');
  ok(/Spell not found: Nope Spell/.test(page()) && /Casts spells/.test(page()), 'a spell in a class’s list that isn’t there is shown: ' + page().slice(0, 300));
}

async function renameAndOff() {
  setPacks([CLEAN()]); await tick(100);
  const raw = raise(mk('Ash Knight'), 'Ash Knight', 3, 'Order of Embers'); raw.abilityScores.int = 13;
  WASD.gainLevel(raw, 'Gearwright');
  raw.spellcasting = { ability: 'cha', slots: [], spells: [{ name: 'Spark Jolt', level: 0, cls: 'Gearwright' }, { name: 'Eldritch Blast', level: 0, cls: 'Ash Knight' }] };
  WASD.addCharacter(raw); await go('#/card/spellcasting');
  const ids = [...document.querySelectorAll('main [id]')].map((e) => e.id);
  ok($('#change-spells-ash-knight') && $('#change-spells-gearwright') && $('#cast-spark-jolt-gearwright') && $('#cast-eldritch-blast-ash-knight') && ids.every((x) => !/\s/.test(x)) && new Set(ids).size === ids.length, 'two casting classes: ids without spaces, none twice');
  ok(/Ash Knight spells/.test(page()) && /Level 1 pact: 1 of 1/.test(page()), 'each class has its section, and the pact slot: ' + page().slice(0, 300));

  await go('#/content'); await click('#edit-cogs-classes-gearwright');
  await put('#entryName', 'Cogwright');
  for (let i = 0; i < 12 && !/Review/.test(heading()); i++) await next();
  await next(); await tick(150);
  ok(K.list()[0].spells[0].classes.join() === 'Cogwright' && WASD.raw.spellcasting.spells.some((s) => s.cls === 'Cogwright'), 'renamed: the pack spell and the character’s spells follow');

  K.change((x) => { x[0].on = false; }); await tick(100);
  let ch = WASD.character;
  ok(ch.spellcasting && ch.spellcasting.spells.length === 2 && !WASD.castingOf('Cogwright'), 'pack off: the character opens, its spells are kept');
  await go('#/card/spellcasting'); ok(/Spark Jolt/.test(page()), 'and listed');
  K.change((x) => { x[0].on = true; }); await tick(100);
  ch = WASD.character;
  ok(slots(ch) === '1:2,1:1p', 'pack on: slots back: ' + slots(ch));
}

(async () => {
  try {
    WASD.resetCharacter(); WASD.hub.resetOrder(); await tick();
    for (const part of [checkingFiles, slotRules, newCharacter, levelUp, classForm, subclassForm, pageNotes, renameAndOff]) {
      try { await part(); } catch (e) { log('EXCEPTION', part.name, e && e.stack); if ($('#wizard-dialog').open) await click('#wizard-cancel'); }
    }
  } catch (e) { log('EXCEPTION', e && e.stack); }
  const pre = document.createElement('pre'); pre.id = 'test-out'; pre.textContent = out.join('\n'); document.body.appendChild(pre);
})();
