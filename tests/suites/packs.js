// Content packs suite: the player's own subclasses and spells. Everything here is made up for the tests
// (no rulebook text). Expected numbers are worked out by hand from the SRD 5.1 tables.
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
const status = () => $('#status').textContent;
const heading = () => $('#wizard-heading').textContent;
const flat = (el) => el.innerText.replace(/\s+/g, ' ');
const body = () => flat($('#wizard-body'));
const page = () => flat($('main'));
const error = () => ($('#wizard-error').hidden ? '' : $('#wizard-error').textContent);
const next = () => click('#wizard-next');
const go = async (hash) => { location.hash = hash; await tick(150); };
const focusId = () => document.activeElement.id;
const J = (o) => JSON.parse(JSON.stringify(o));
const K = WASD.packs;
const forceSeq = async (seq, fn) => {
  const real = WASD.dice.roll; let i = 0;
  WASD.dice.roll = (count) => Array.from({ length: count }, () => seq[i++ % seq.length]);
  try { await fn(); } finally { WASD.dice.roll = real; }
};
/** A Human of this class and level, with the features it would have been given. */
function mk(className, level, subclass) {
  const f = { charName: 'Tess', className, race: 'Human', dragonAncestor: 'red' };
  Object.entries(WASD.classData[className].suggested).forEach(([k, v]) => { f['score-' + k] = String(v); });
  const raw = WASD.newCharacter.build(f);
  for (let l = 2; l <= level; l++) { WASD.gainLevel(raw, className, subclass); raw.features.push(...WASD.featuresAt(className, l, raw.identity.subclass)); }
  return raw;
}
const SUB = { class: 'Cleric', name: 'Domain of Tests', features: { 1: [{ name: 'Checked', summary: 'You are checked.' }], 2: [{ name: 'Twice Checked', summary: 'Again.' }] } };
const SPELL = { name: 'Test Bolt', level: 1, school: 'evocation', classes: ['Wizard'], castingTime: '1 action', range: '60 feet', components: 'V', duration: 'Instantaneous', text: ['Zap.'] };
const fileOf = (more) => JSON.stringify({ format: 'heros-ledger-pack', version: 1, id: 'test-pack', name: 'Filed', ...more });
const err = (more) => K.check(fileOf(more)).error || '';
const sub = (more) => err({ subclasses: [{ ...SUB, ...more }] });
const spell = (more) => err({ spells: [{ ...SPELL, ...more }] });
const setPacks = (list) => K.change((p) => { p.length = 0; p.push(...list.map((x) => ({ on: true, subclasses: [], spells: [], ...J(x) }))); });

async function checkingFiles() {
  ok(!K.list().length && WASD.spells.length === 319 && Object.keys(WASD.classData).every((c) => WASD.subclassesFor(c).length === 1), 'no packs: only the SRD');
  ok(!err({ subclasses: [SUB], spells: [SPELL] }), 'a sound pack passes');
  ok(/not valid JSON/.test(K.check('{').error) && ['[]', 'null', '{"a":1}'].every((x) => /not a content pack/.test(K.check(x).error)), 'other files are refused');
  ok(/different version/.test(K.check(JSON.stringify({ format: 'heros-ledger-pack', version: 2, name: 'x' })).error) && /empty/.test(err({})), 'a newer or empty pack is refused');
  ok(/character file/.test(K.check('{"character":{}}').error) && /content pack/.test(WASD.checkImport(fileOf({ subclasses: [SUB] })).error), 'the wrong page: each import says where the file belongs');
  ok(/the class is missing/.test(sub({ class: 3 })) && !sub({ class: 'Artificer' }), 'a subclass names its class; one the app doesn’t know can be a pack class (js/packs/forms/pack-classes.js)');
  ok(/isn’t allowed/.test(sub({ name: '<b>x' })) && /isn’t allowed/.test(sub({ features: { 1: [{ name: 'A', summary: '<img src=x>' }] } })) && /letter or number/.test(sub({ name: '!!!' })), 'no markup, and a name needs a letter or number');
  ok(/level from 1 to 20/.test(sub({ features: { 21: [] } })) && /level from 3 to 20/.test(sub({ class: 'Bard', features: { 1: [{ name: 'A', summary: 'B' }] } })) && /list/.test(sub({ features: { 1: 'x' } })), 'features need a level the subclass has');
  ok(/should look like/.test(spell({ roll: { damage: [{ dice: '2d7', type: 'fire' }] } })) && /one of/.test(spell({ school: 'magic' })) && /0 to 9/.test(spell({ level: 10 })) && /at least one class/.test(spell({ classes: [] })), 'spell values are checked');
  ok(/have to be d8s/.test(spell({ roll: { damage: [{ dice: '1d8', type: 'fire' }], upcast: '1d6' } })), 'extra dice have to match the spell’s dice');
  ok(/twice/.test(err({ subclasses: [SUB, { ...SUB, name: 'domain of tests' }] })) && /don’t cast/.test(sub({ class: 'Fighter', features: {}, spellList: ['Bless'] })), 'doubles, and spell lists for a class without spells');
  const odd = K.check(fileOf({ id: '../x', subclasses: [{ ...SUB, hpPerLevel: 99, evil: 1 }], more: 1 })).pack;
  ok(odd.id !== '../x' && !('evil' in odd.subclasses[0]) && !('hpPerLevel' in odd.subclasses[0]) && !('more' in odd), 'only known fields are kept');
}

async function subclassForm() {
  WASD.addCharacter(mk('Bard', 2)); await go('#/characters');
  ok($('#characters-content') && $('#characters-content').classList.contains('btn') && $('#characters-content').textContent === 'Content packs', 'the Characters page has a Content packs link that looks like a button');
  await go('#/help'); ok($('#help-content') && $('#help-content').getAttribute('href') === '#/content', 'so does Help');
  await go('#/characters'); $('#characters-content').click(); await tick(150);
  ok(location.hash === '#/content' && focusId() === 'page-view-title', 'it opens the page, with focus on its heading: ' + focusId());
  ok(/No packs yet/.test(page()) && document.title.startsWith('Content packs'), 'the page without packs');
  await click('#pack-new-subclass');
  ok(heading() === 'Step 1 of 6: Name and class' && $('#packName').value === 'My pack', 'the form: ' + heading());
  await next(); ok(/Choose a class/.test(error()) && focusId() === 'className', 'a class is needed');
  await put('#className', 'Bard');
  ok(heading() === 'Step 1 of 7: Name and class', 'Bards cast, so there is a Spells step');
  await next(); ok(/Enter a name/.test(error()) && focusId() === 'entryName', 'a name is needed');
  await put('#entryName', 'college of LORE'); await next(); ok(/already in the free rules/.test(error()), 'an SRD name is taken');
  await put('#entryName', 'College <x>'); await next(); ok(/leave out/.test(error()), 'no < or >');
  await put('#entryName', 'College of Tests'); await put('#blurb', 'Bards who check things.'); await next();

  ok(/Features/.test(heading()) && ['3', '6', '14'].every((l, i) => $(`#feature${i + 1}-level`).value === l) && !$('#feature4-level'), 'one group for each level a Bard College gives something: 3, 6 and 14');
  await next(); ok(/at least one feature/.test(error()) && focusId() === 'feature1-name', 'at least one feature');
  await put('#feature1-name', 'Loud Song'); await next(); ok(/Write what Loud Song does/.test(error()) && focusId() === 'feature1-text', 'a feature needs its text');
  await put('#feature1-text', 'You sing loudly.');
  await put('#feature2-name', 'Louder Song'); await put('#feature2-text', 'You sing louder.');
  await click('#feature-add'); ok(focusId() === 'feature4-level' && $('#feature1-name').value === 'Loud Song', 'another feature: focus moves to it, typed text stays');
  await click('#feature4-remove'); ok(!$('#feature4-level') && focusId() === 'feature-add', 'and it can be removed');
  await next();
  ok(/Subclass table \(optional\)/.test(heading()) && /Bard level/.test(body()), 'the subclass table step: ' + heading());
  await next();

  ok(/Rules the app applies/.test(heading()), heading());
  await click('#prof-armor-medium'); await click('#prof-weapon-martial');
  ok($('#prof-armor-medium').checked && focusId() === 'prof-weapon-martial', 'checkboxes keep their state and focus');
  await put('#crit', '19'); ok(!!$('#critFrom'), 'a critical range asks from which level');
  await click('#uses-add'); await next(); ok(/Enter a name, or remove/.test(error()), 'a limited use needs a name');
  await put('#uses1-name', 'Loud Song'); await put('#uses1-count', 'cha'); await put('#uses1-rest', 'short');
  await click('#uses-add'); await put('#uses2-name', 'Encore'); await put('#uses2-count', 'prof'); await put('#uses2-from', '6'); await next();
  ok(/Kinds to choose from \(optional\)/.test(heading()) && $('#kindTitle'), 'the kinds step: ' + heading());
  await put('#kindTitle', 'Song kind'); await click('#kind-add'); await put('#kind1-name', 'Low'); await next();
  ok(/at least two kinds/.test(error()), 'two kinds or none: ' + error());
  await click('#kind1-remove'); await put('#kindTitle', ''); await next();

  await click('#always-add'); await put('#always1-names', 'bless, Cure Woundz'); await next();
  ok(/“Cure Woundz” isn’t a spell/.test(error()) && focusId() === 'always1-names', 'a misspelled spell: ' + error());
  await put('#always1-names', 'bless, Shield of Faith'); await put('#spellList', 'fireball'); await next();
  ok(/Step 7 of 7: Review/.test(heading()) && /medium armor and martial weapons; critical hits on 19 to 20 from level 3/.test(body()) && /2 always prepared spells; 1 more spell/.test(body()), 'review: ' + body());
  await next();
  const made = K.list()[0];
  ok(status() === 'College of Tests saved in My pack.' && focusId() === 'pack-new-subclass', 'saved: ' + status());
  ok(made.subclasses[0].alwaysPrepared[3].join() === 'Bless,Shield of Faith' && made.subclasses[0].spellList.join() === 'Fireball' && Object.keys(made.subclasses[0].features).join() === '3,6', 'spell names become the real names, empty groups are skipped');
  ok(JSON.parse(localStorage.getItem('wasd.packs.v1')).packs[0].name === 'My pack' && /College of Tests Bard subclass · 2 features/.test(page()), 'it is saved and listed');
}

async function spellForm() {
  await click('#pack-new-spell');
  await put('#entryName', 'Fireball'); await next(); ok(/already in the free rules/.test(error()), 'an SRD spell name is taken');
  await put('#entryName', 'Test Bolt'); await next(); ok(/at least one class/.test(error()), 'a class is needed');
  await click('#for-bard'); await next(); await put('#range', '60 feet'); await put('#spellText', 'A bolt.\n\nIt tests things.'); await next();
  await put('#attack', 'ranged'); await put('#damageDice', '2d7'); await next(); ok(/dice like 2d6/.test(error()) && focusId() === 'damageDice', 'dice are checked');
  await put('#damageDice', '2d8'); await put('#upcast', '1d6'); await next(); ok(/have to be d8s/.test(error()) && focusId() === 'upcast', 'the extra dice too');
  await put('#upcast', '1d8'); await next(); ok(/ranged spell attack, 2d8 fire damage, \+1d8/.test(body()), 'review of the rolls'); await next();
  const bolt = WASD.rules.spellData('Test Bolt');
  ok(bolt && bolt.pack === 'My pack' && bolt.text.length === 2 && WASD.spells.length === 320 && K.list().length === 1, 'the spell is in the app and in the same pack');
}

async function levelUp() {
  await go('#/'); await click('#level-up-btn');
  ok(/^Step 1 of \d+(?: to \d+)?: Subclass/.test(heading()) && !!$('#other-class'), 'Bard 2 to 3 starts with the subclass, with a way to another class');
  await next(); ok(/Choose a subclass/.test(error()) && focusId() === 'subclassPick-college-of-lore', 'nothing is chosen for you');
  ok(/From the free rules/.test(body()) && /From your pack My pack. Bards who check things/.test(body()), 'each says where it comes from');
  await click('#other-class'); ok(/Step 1 of \d+(?: to \d+)?: Class/.test(heading()) && /Bard College \(your choice\)/.test(body()), 'Choose another class opens the Class step: ' + heading());
  await click('#level-class-bard'); await next();
  await click('#subclassPick-college-of-tests'); await next();
  ok(/Hit points/.test(heading()) && !$('#other-class'), heading());
  await click('#hp-method-average'); await next(); await next();
  ok(/Bard College: College of Tests, from your pack My pack/.test(body()) && /Loud Song/.test(body()) && !/Cutting Words/.test(body()), 'New features has the pack’s');
  for (let i = 0; i < 4 && !$('#pickSpells-test-bolt'); i++) {
    // Bards pick Expertise at 3rd level on the Class choices step.
    if (/Class choices/.test(heading())) { for (const x of [...document.querySelectorAll('#wizard-body input[type=checkbox]:not(:checked):not([disabled]):not([aria-disabled=true])')].slice(0, 2).map((e) => e.id)) await click('#' + x); }
    await next();
  }
  ok(/Spells/.test(heading()) && !!$('#pickSpells-test-bolt') && !$('#pickSpells-bless') && !$('#pickSpells-fireball'), 'the pack spell can be picked; always prepared ones and 3rd-level fireball are not listed: ' + heading() + error());
  const checked = $('[data-pick="pickSpells"]:checked'); if (checked) await click('#' + checked.id);
  await click('#pickSpells-test-bolt'); await next(); await next(); await tick(150);
  const ch = WASD.character;
  ok(WASD.raw.identity.subclass === 'College of Tests' && /Bard College: College of Tests/.test(status()), 'leveled up: ' + status());
  ok(ch.features.some((x) => x.name === 'Loud Song' && x.source === 'College of Tests 3' && x.pack === 'My pack') && !ch.features.some((x) => /Louder|Cutting/.test(x.name)), 'the level 3 feature, not the level 6 one');
  ok(ch.equipment.armorProfs.join() === 'light,medium' && ch.equipment.weaponProfs.includes('martial') && ch.combat.critOn === 19, 'proficiencies and critical range');
  const cha = ch.abilities.find((a) => a.key === 'cha').mod;
  const loud = ch.combat.resources.find((x) => x.name === 'Loud Song') || {};
  ok(loud.max === cha && loud.recharge === 'short' && !ch.combat.resources.some((x) => x.name === 'Encore'), `Loud Song: ${cha} uses (Charisma), Encore waits for level 6`);
  ok(['Bless', 'Shield of Faith'].every((n) => ch.spellcasting.spells.some((x) => x.name === n && x.always)) && ch.spellcasting.classes[0].extraSpells.join() === 'Fireball', 'always prepared spells');

  await go('#/card/features'); ok(/Loud Song College of Tests 3 From your pack My pack/.test(page()), 'the Features card names the pack');
  await go('#/card/identity'); ok(/Bard \(College of Tests, from your pack My pack\)/.test(page()), 'so does the Identity card');
  await go('#/card/spellcasting'); ok(/From your pack My pack/.test(page()), 'and the Spellcasting card');
  // A 10 on the d20, then a 2nd-level slot: 2d8 + 1d8.
  await forceSeq([10], async () => { WASD.spellCast.cast('test-bolt', 2); await tick(); });
  ok(/^3d8 fire: rolled \d, \d, \d = /.test(WASD.lastRoll.lines[1]) && WASD.lastRoll.lines[0].includes(`= ${10 + ch.spellcasting.attackBonus}`), 'Cast with a 2nd-level slot rolls 3d8: ' + WASD.lastRoll.lines.join(' | '));
  await go('#/card/combat'); ok(/Loud Song/.test(page()), 'the limited use has a counter on the Combat card');

  // Level 6: proficiency bonus +3, and spells up to 3rd level.
  const six = WASD.rules.derive(mk('Bard', 6, 'College of Tests'));
  ok((six.combat.resources.find((x) => x.name === 'Encore') || {}).max === 3 && six.features.some((x) => x.name === 'Louder Song'), 'Bard 6: Encore has 3 uses (proficiency bonus), and Louder Song');
  const names = (extra) => WASD.spellPicker.listFor('Bard', 1, 3, [], extra).map((s) => s.name);
  ok(names(six.spellcasting.classes[0].extraSpells).includes('Fireball') && !names().includes('Fireball'), 'fireball can be chosen at Bard 6, only with this subclass');
}

async function editing() {
  await go('#/content');
  const editSub = '[data-action="pack-edit"][data-kind="subclasses"]';
  await click(editSub);
  ok(!$('#className') && $('#entryName').value === 'College of Tests', 'Edit: the class is fixed');
  await put('#entryName', 'College of Exams'); await next(); await put('#feature1-text', 'You sing very loudly.');
  for (let i = 0; i < 6; i++) await next();
  ok(WASD.raw.identity.subclass === 'College of Exams' && WASD.character.features.some((x) => x.summary === 'You sing very loudly.' && x.source === 'College of Exams 3')
    && WASD.raw.features.some((x) => x.source === 'College of Exams 3') && !WASD.character.identity.classes[0].missing, 'a new name and text reach the character');
  ok(WASD.character.combat.resources.some((x) => x.name === 'Loud Song') && WASD.character.combat.critOn === 19, 'everything else is kept by the form');
  await click('[data-action="pack-edit"][data-kind="spells"]'); await put('#entryName', 'Exam Bolt'); for (let i = 0; i < 4; i++) await next();
  const mine = WASD.raw.spellcasting.spells.map((x) => x.name);
  ok(mine.includes('Exam Bolt') && !mine.includes('Test Bolt') && !!WASD.character.spellcasting.spells.find((x) => x.name === 'Exam Bolt').data, 'a renamed spell follows too');
  await click(editSub); await click('#wizard-cancel'); ok(/not changed/.test(status()) && document.activeElement.dataset.action === 'pack-edit', 'Cancel changes nothing, focus back');

  // Off and on
  await click('[data-action="pack-toggle"]');
  ok(/My pack is off. Tess uses it/.test(status()) && document.activeElement.dataset.action === 'pack-toggle' && WASD.spells.length === 319, 'turned off: ' + status());
  const ch = WASD.character;
  ok(ch.identity.classes[0].missing && ch.combat.critOn === 20 && ch.features.some((x) => x.name === 'Loud Song') && !ch.combat.resources.some((x) => x.name === 'Loud Song'), 'without the pack: the saved features stay, the rules stop');
  await go('#/card/identity'); ok(/College of Exams isn’t in a content pack that is on/.test(page()) && !!$('#change-subclass-bard'), 'the Identity card says so');
  await go('#/card/spellcasting'); ok(/no details for this spell/.test(page()) && !$('#cast-exam-bolt'), 'a spell without its pack can’t be cast');
  WASD.updateCharacter((r) => { r.identity.level = 5; }); await go('#/'); await click('#level-up-btn'); await click('#hp-method-average'); await next(); await next();
  ok(/College of Exams isn’t in a content pack/.test(body()) && !/Louder/.test(body()), 'Level Up to 6 says what is missing'); await click('#wizard-cancel');
  WASD.updateCharacter((r) => { r.identity.level = 6; });
  await go('#/content'); await click('[data-action="pack-toggle"]');
  ok(/My pack is on/.test(status()) && WASD.character.features.some((x) => x.name === 'Louder Song') && WASD.character.combat.critOn === 19, 'back on: the level 6 feature is there too');

  // Delete and rename
  const remove = '[data-action="pack-remove"][data-kind="spells"]';
  await click(remove); ok(/Tess uses it/.test($('#confirm-message').textContent), 'Delete says who uses it'); await click('#confirm-no');
  ok(K.list()[0].spells.length === 1 && /was not deleted/.test(status()), 'Cancel keeps it');
  await click(remove); await click('#confirm-yes'); await tick(120);
  ok(!K.list()[0].spells.length && /Deleted Exam Bolt/.test(status()) && document.activeElement !== document.body, 'deleted, focus is not lost: ' + focusId());
  await click('[data-action="pack-rename"]'); await put('#newPackName', 'House rules'); await next();
  ok(K.list()[0].name === 'House rules' && WASD.character.identity.classes[0].pack === 'House rules', 'the pack can be renamed');
}

async function changeSubclass() {
  WASD.addCharacter(mk('Bard', 6)); await go('#/card/identity');
  ok(WASD.raw.identity.subclass === 'College of Lore', 'a Bard from before the pack has the SRD’s');
  await click('#change-subclass-bard'); ok($('#newSubclass-college-of-lore').checked, 'the dialog starts with it');
  await click('#newSubclass-college-of-exams'); await next();
  const ch = WASD.character;
  ok(/Tess is now College of Exams/.test(status()) && focusId() === 'change-subclass-bard', 'switched: ' + status());
  ok(['Loud Song', 'Louder Song'].every((n) => ch.features.filter((x) => x.name === n).length === 1) && !ch.features.some((x) => /Cutting Words|Additional Magical/.test(x.name)) && !ch.choices.some((g) => /lore/i.test(g.id)), 'features and choices follow');
  const bard = J(WASD.raw); WASD.changeSubclass(bard, 'Bard', 'College of Lore');
  ok(bard.features.filter((x) => WASD.fromSubclass(x, 'College of Lore')).length === 3 && !bard.features.some((x) => WASD.fromSubclass(x, 'College of Exams')), 'and back again');

  // Draconic Resilience: 1 hit point per Sorcerer level and AC 13 + Dex, gone with the subclass and back with it.
  setPacks([{ id: 'a', name: 'A', subclasses: [{ class: 'Sorcerer', name: 'Testborn', features: { 1: [{ name: 'Born', summary: 'Yes.' }] } }, SUB] }]);
  const sorc = mk('Sorcerer', 5); const max = sorc.combat.hp.max; const ac = WASD.rules.derive(sorc).combat.armorClass;
  WASD.changeSubclass(sorc, 'Sorcerer', 'Testborn');
  ok(sorc.combat.hp.max === max - 5 && WASD.rules.derive(sorc).combat.armorClass === ac - 3, `Sorcerer 5 leaving Draconic Bloodline: HP ${max} to ${sorc.combat.hp.max}, AC ${ac} to ${ac - 3}`);
  WASD.changeSubclass(sorc, 'Sorcerer', 'Draconic Bloodline', 'red');
  ok(sorc.combat.hp.max === max && WASD.rules.derive(sorc).combat.armorClass === ac && sorc.features.some((x) => /^Red dragon: fire/.test(x.summary)), 'and returning to it');
}

async function newCharacters() {
  await go('#/'); await click('#new-character'); await put('#char-name-input', 'Nia'); await next();
  const sorcerer = '#' + $('input[name=className][value=Sorcerer]').id;
  await click(sorcerer); ok(!!$('#subclassPick-testborn') && !$('#dragonAncestor'), 'a Sorcerer chooses an origin first');
  await next(); ok(/Choose a subclass/.test(error()), 'it has to be chosen');
  await click('#subclassPick-draconic-bloodline'); ok(!!$('#dragonAncestor'), 'Draconic Bloodline asks for the dragon');
  await click('#subclassPick-testborn'); ok(!$('#dragonAncestor'), 'another origin doesn’t');
  await next(); ok(/Race/.test(heading()), 'on to the race'); await click('#wizard-cancel');
  const f = { charName: 'Nia', className: 'Sorcerer', race: 'Human', subclassPick: 'Testborn' };
  Object.entries(WASD.classData.Sorcerer.suggested).forEach(([k, v]) => { f['score-' + k] = String(v); });
  const nia = WASD.newCharacter.build(f);
  ok(nia.identity.subclass === 'Testborn' && !nia.combat.unarmored && nia.combat.hp.max === mk('Sorcerer', 1).combat.hp.max - 1 && nia.features.some((x) => x.name === 'Born') && !nia.features.some((x) => /Dragon/.test(x.name)), 'a level 1 Testborn has no Draconic Resilience');

  // Multiclassing into a class that chooses at its 1st level.
  const fighter = mk('Fighter', 1); Object.keys(fighter.abilityScores).forEach((k) => { fighter.abilityScores[k] = 14; });
  WASD.addCharacter(fighter); await go('#/');
  await click('#level-up-btn'); await click('#other-class'); await click('#level-class-cleric'); await next();
  ok(/Subclass/.test(heading()) && !!$('#subclassPick-domain-of-tests'), 'a new Cleric chooses a domain'); await click('#subclassPick-domain-of-tests'); await next();
  await click('#hp-method-average'); for (let i = 0; i < 12 && $('#wizard-dialog').open; i++) await next();
  ok(WASD.raw.identity.classes && WASD.raw.identity.classes[1].subclass === 'Domain of Tests' && WASD.raw.identity.subclass === '', 'Fighter 1 / Cleric 1 with the pack’s domain');
}

async function namesAndFiles() {
  setPacks([
    { id: 'a', name: 'A', subclasses: [SUB], spells: [SPELL] },
    { id: 'b', name: 'B', subclasses: [SUB, { ...SUB, name: 'Life domain' }, { ...SUB, name: 'Domain of Gaps', alwaysPrepared: { 1: ['Nowhere Spell', 'Bless'] } }], spells: [{ ...SPELL, name: 'TEST bolt' }] },
  ]);
  await go('#/content');
  // Two packs: each starts folded (its name, On or Off and its buttons stay); the name button shows it in full.
  ok($('#pack-open-a').getAttribute('aria-expanded') === 'false' && $('#pack-body-a').hidden && !/Domain of Tests/.test(page()) && $('#pack-toggle-a') && $('#pack-import'), 'two packs start folded, with the import box on top');
  ok(document.querySelector('#pack-import').compareDocumentPosition($('#pack-open-a')) & Node.DOCUMENT_POSITION_FOLLOWING, 'the import box comes before the packs');
  $('#pack-open-a').focus(); await click('#pack-open-a');
  ok($('#pack-open-a').getAttribute('aria-expanded') === 'true' && !$('#pack-body-a').hidden && /Domain of Tests/.test(page()) && focusId() === 'pack-open-a', 'its name button shows it, focus stays');
  await go('#/'); await go('#/content');
  ok($('#pack-open-a').getAttribute('aria-expanded') === 'true' && $('#pack-body-b').hidden, 'remembered on the way back');
  await click('#packs-open-all');
  ok(!$('#pack-body-b').hidden && /All packs shown in full/.test(status()), 'Show all in full');
  ok(WASD.subclassesFor('Cleric').map((s) => s.name).join() === 'Life Domain,Domain of Tests,Domain of Gaps' && WASD.spells.length === 320, 'the SRD, then the first pack, wins a name');
  ok((page().match(/Not used: this name is already in the pack A/g) || []).length === 2 && /Not used: this name is already in the free rules/.test(page()) && /Spell not found: Nowhere Spell/.test(page()), 'the page says what isn’t used or found');
  ok(WASD.subclassOf('Cleric', 'Domain of Gaps').alwaysPrepared[1].join() === 'Bless', 'an unknown spell is left out of the rules');

  const file = JSON.stringify(K.fileOf(K.list()[0]));
  const once = K.check(file).pack;
  ok(once && once.name === 'A' && once.subclasses[0].name === SUB.name && JSON.stringify(K.check(JSON.stringify(K.fileOf(once))).pack) === JSON.stringify(once), 'an exported pack imports unchanged');
  const choose = async (text) => {
    const dt = new DataTransfer(); dt.items.add(new File([text], 'p.json', { type: 'application/json' }));
    $('#pack-import').files = dt.files; $('#pack-import').dispatchEvent(new Event('input', { bubbles: true }));
    // Reading a file is asynchronous: wait for the message or the question. The browser reads the
    // file in real time while the test's clock is virtual, so a busy machine needs many more ticks.
    $('#status').textContent = '';
    for (let i = 0; i < 600 && !status() && !$('#confirm-dialog').open; i++) await tick(100);
  };
  await choose('{"format":1}'); ok(/not a content pack/.test(flat($('#pack-import-error'))) && $('#pack-import').getAttribute('aria-invalid') === 'true' && focusId() === 'pack-import', 'a bad file: the error is at the field');
  await choose(fileOf({ subclasses: [{ ...SUB, name: 'Domain of Files' }] })); ok(K.list().length === 3 && /Imported Filed: 1 subclass/.test(status()) && !$('#pack-import-error'), 'imported: ' + status());
  const again = fileOf({ name: 'Filed again', spells: [{ ...SPELL, name: 'Filed Bolt' }] });
  await choose(again); ok(/Replace Filed\?/.test($('#confirm-title').textContent), 'the same pack again asks first');
  await click('#confirm-no'); ok(K.list().length === 3 && K.list()[2].name === 'Filed', 'Cancel keeps yours');
  await choose(again); await click('#confirm-yes'); await tick(150); ok(K.list().length === 3 && K.list()[2].name === 'Filed again' && !!WASD.rules.spellData('Filed Bolt'), 'Replace swaps it');
  await click('#pack-delete-test-pack'); await click('#confirm-yes'); await tick(120); ok(K.list().length === 2 && /Deleted the pack/.test(status()), 'a pack can be deleted');

  // Storage full: nothing changes and the player is told.
  const real = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new Error('full'); };
  try { await click('#pack-toggle-a'); } finally { Storage.prototype.setItem = real; }
  ok(/could not be saved/.test(status()) && K.list()[0].on, 'a full browser storage is reported, the pack stays as it was');

  // Any alphabet: names don't collapse into the same id.
  setPacks([{ id: 'u', name: 'Ü', spells: [{ ...SPELL, name: 'Огонь' }, { ...SPELL, name: 'Вода' }] }]);
  const wiz = mk('Wizard', 1); wiz.spellcasting.spells.push({ name: 'Огонь', level: 1, prepared: true }, { name: 'Вода', level: 1, prepared: true });
  const keys = WASD.rules.derive(wiz).spellcasting.spells.map((x) => x.key);
  ok(new Set(keys).size === keys.length && keys.includes('вода'), 'spells in another alphabet have their own ids');
}

async function fiend() {
  setPacks([]);
  const r = WASD.spellPicker.rulesFor(WASD.rules.derive(mk('Warlock', 5)), 'manage');
  const offered = WASD.spellPicker.listFor('Warlock', 1, r.maxSpellLevel, r.always, r.extra).map((s) => s.name);
  ok(['Burning Hands', 'Command', 'Blindness/Deafness', 'Scorching Ray', 'Fireball', 'Stinking Cloud'].every((n) => offered.includes(n)) && !offered.includes('Wall of Fire'), 'a Fiend Warlock 5 can learn the patron’s spells up to 3rd level (SRD)');
  ok(WASD.classData.Warlock.subclass.spellList.length === 10 && WASD.classData.Warlock.subclass.spellList.every((n) => WASD.spells.some((s) => s.name === n)), 'all ten are in the spell list');
}

/** Open the app again in a frame with these saved packs. */
// A subclass's own skills, tools and languages, and the player's picks of them (made up).
const LORE = { class: 'Cleric', name: 'Domain of Lore Tests', features: { 1: [{ name: 'Lore Check', summary: 'You know things.' }] }, pick: { skills: 2, languages: 1 }, skillsFrom: ['Arcana', 'History', 'Nature'], skillExpertise: true };
const GREEN = { class: 'Cleric', name: 'Domain of Green Tests', features: { 1: [{ name: 'Leafy', summary: 'Leaves.' }] }, pick: { skills: 1, cantrips: 1 }, skillsFrom: ['Animal Handling', 'Nature', 'Survival'], cantripClass: 'Druid' };
const TINKER = { class: 'Fighter', name: 'Test Tinker', features: { 3: [{ name: 'Tinkering', summary: 'Gears.' }] }, skills: ['Insight'], tools: ['Disguise kit'], languages: ['Sylvan'], pick: { tools: 1 }, toolKind: 'artisan' };
// A subclass's saving throw (or one instead), weapons by name, whole class lists, cantrips from a short list, uses back on
// a short rest; a feat that needs a race, and one whose spells come from a class that isn't there (all made up).
const MORE = {
  id: 'more', name: 'More Rules',
  subclasses: [
    { class: 'Cleric', name: 'Domain of Iron', features: { 1: [{ name: 'Iron Will', summary: 'Iron.' }] }, save: { ability: 'wis', instead: ['int', 'cha'] }, weaponProf: ['scimitar'] },
    { class: 'Fighter', name: 'Night Tester', features: { 3: [{ name: 'Night Will', summary: 'Night.' }] }, save: { ability: 'wis', level: 3, instead: ['int', 'cha'] } },
    { class: 'Sorcerer', name: 'Holy Tester', features: { 1: [{ name: 'Holy Spark', summary: 'Holy.' }] }, spellLists: ['Cleric'] },
    { class: 'Warlock', name: 'The Test Spirit', features: { 1: [{ name: 'Spirit Bond', summary: 'A spirit.' }] }, kinds: { title: 'Spirit kind', options: [
      { name: 'Ember', summary: 'Fire.', features: { 1: [{ name: 'Ember Touch', summary: 'Warm.' }], 6: [{ name: 'Ember Ward', summary: 'Ward.' }] }, alwaysPrepared: { 1: ['Burning Hands'] } },
      { name: 'Frost', features: { 1: [{ name: 'Frost Touch', summary: 'Cold.' }] }, spellList: ['Cone of Cold'] }] } },
    { class: 'Monk', name: 'Way of Sparks', features: { 3: [{ name: 'Spark Bolt', summary: 'Sparks.' }] }, attacks: [{ name: 'Spark Bolt', ability: 'dex', die: 'Martial Arts', type: 'radiant', range: '30 feet', note: 'Bonus action' }] },
    { class: 'Rogue', name: 'Mind Knife', features: { 3: [{ name: 'Mind Knives', summary: 'Knives.' }] }, columns: [{ label: 'Knife die', values: { 3: 'd6', 11: 'd8' } }],
      attacks: [{ name: 'Mind Knife', ability: ['str', 'dex'], die: 'Knife die', type: 'psychic', range: '60 feet', extra: { dice: '1d4', type: 'fire' } }, { name: 'Mind Spark', ability: 'int', spell: true, dice: '2d4', type: 'force', noMod: true, level: 9 }] },
    { class: 'Wizard', name: 'School of Tricks', features: { 2: [{ name: 'Trick Shot', summary: 'Tricks.' }] }, pick: { cantrips: 1 }, cantripsFrom: ['Druidcraft', 'Light'],
      resources: [{ name: 'Surge', from: 2, ability: 'int', recharge: 'long', shortRegain: 1 }, { name: 'Steel Dance', from: 2, uses: 2, recharge: 'short' }],
      powers: [{ name: 'Steel Dance', text: 'Bonus action, 1 minute.', spends: 'Steel Dance', armor: 'light', noShield: true, modifiers: [{ stat: 'ac', ability: 'int' }, { stat: 'speed', value: 10 }] },
        { name: 'Quiet Mind', level: 6, text: 'Stay calm.', modifiers: [{ stat: 'save', value: 1 }] }] },
  ],
  feats: [
    { name: 'Elf Tester', summary: 'Elvish.', prerequisiteRace: ['Elf', 'Half-Elf'] },
    { name: 'Odd Caster', summary: 'Odd.', pick: { cantrips: 1 }, spellAbility: 'int', spellClass: 'Nobody Class' },
  ],
};
async function moreRules() {
  ok(/saving throw/.test(sub({ save: { ability: 'luck' } })) && /level for the saving throw/.test(sub({ save: { ability: 'wis', level: 0 } })) && !sub({ weaponProf: ['scimitar'] })
    && /only 1 cantrips to choose 2/.test(sub({ pick: { cantrips: 2 }, cantripsFrom: ['Light'] })) && /don’t cast spells/.test(err({ subclasses: [{ ...TINKER, spellLists: ['Wizard'] }] }))
    && /uses a short rest gives back/.test(sub({ resources: [{ name: 'X', from: 1, uses: 2, recharge: 'long', shortRegain: 0.5 }] })),
  'the new subclass fields are checked');
  const atk = (a) => sub({ attacks: [{ name: 'Zap', ability: 'int', dice: '1d6', type: 'fire', ...a }] });
  ok(!atk({}) && /ability it uses/.test(atk({ ability: [] })) && /look like 2d6/.test(atk({ dice: '1d7' })) && /no column called “Zap die”/.test(atk({ dice: undefined, die: 'Zap die' })) && /damage type/.test(atk({ type: 'cheese' })) && !atk({ dice: undefined, die: 'martial arts' }),
    'attacks are checked');
  ok(!err({ feats: [{ name: 'F', summary: 'F.', pick: { cantrips: 1 }, spellAbility: 'int', spellClass: 'Any Class Name' }] }), 'a feat’s spell list can name any class');
  setPacks([MORE]); await tick(100);
  // A character of a class whose subclass comes at level 1 (Cleric, Sorcerer) takes it when made.
  const mkAt = (cls, level, subclass) => {
    const f = { charName: 'Tess', className: cls, race: 'Human', subclassPick: subclass };
    Object.entries(WASD.classData[cls].suggested).forEach(([k, v]) => { f['score-' + k] = String(v); });
    const r = WASD.newCharacter.build(f);
    for (let l = 2; l <= level; l++) WASD.gainLevel(r, cls, subclass);
    return r;
  };
  // The saving throw: Wisdom for a Fighter; a Cleric already has it, so chooses Intelligence or Charisma instead.
  let d = WASD.rules.derive(mk('Fighter', 3, 'Night Tester'));
  const save = (ch, k) => ch.abilities.find((a) => a.key === k).saveProficient;
  ok(save(d, 'wis') && !d.choices.some((g) => /night-tester-save/.test(g.id)), 'Fighter 3: Wisdom saves, nothing to choose');
  ok(!save(WASD.rules.derive(mk('Fighter', 2, 'Night Tester')), 'wis'), 'not before level 3');
  const raw = mkAt('Cleric', 1, 'Domain of Iron');
  const gid = `${K.subGroupKey('Cleric', 'Domain of Iron')}-save`;
  let g = WASD.rules.derive(raw).choices.find((x) => x.id === gid);
  ok(g && g.left === 1 && g.options.map((o) => o.name).join() === 'Intelligence,Charisma', 'Cleric: already has Wisdom, chooses Intelligence or Charisma: ' + JSON.stringify(g && g.options));
  raw.choices = { ...(raw.choices || {}), [gid]: ['int'] };
  d = WASD.rules.derive(raw);
  ok(save(d, 'int') && d.choices.find((x) => x.id === gid).left === 0, 'Intelligence saves once chosen');
  ok(d.equipment.weaponProfs.includes('scimitar'), 'a weapon by name: the scimitar');
  // Whole class lists, cantrips from a short list, uses back on a short rest.
  d = WASD.rules.derive(mkAt('Sorcerer', 1, 'Holy Tester'));
  ok(d.spellcasting.classes[0].lists.join() === 'Sorcerer,Cleric', 'the Cleric list joins the Sorcerer’s: ' + d.spellcasting.classes[0].lists);
  const wiz = mk('Wizard', 2, 'School of Tricks');
  const cg = `${K.subGroupKey('Wizard', 'School of Tricks')}-cantrips`;
  wiz.choices = { ...(wiz.choices || {}), [cg]: ['Fire Bolt'] };
  ok(WASD.rules.derive(wiz).choices.find((x) => x.id === cg).left === 1, 'Fire Bolt isn’t on the short list');
  wiz.choices[cg] = ['Druidcraft'];
  d = WASD.rules.derive(wiz);
  const surge = d.combat.resources.find((x) => x.name === 'Surge');
  ok(d.choices.find((x) => x.id === cg).left === 0 && d.spellcasting.spells.some((x) => x.name === 'Druidcraft') && surge && surge.shortRegain === 1, 'Druidcraft (a druid cantrip) is; Surge gives 1 back on a short rest');
  // Attacks: the Martial Arts die, a column of its own, the better of two abilities, a spell attack, extra dice, a later level.
  const row = (ch, id) => ch.combat.attacks.find((a) => a.id === id);
  const monk = (lv) => WASD.rules.derive(mk('Monk', lv, 'Way of Sparks'));
  let ch = monk(3);
  const dex = ch.abilities.find((a) => a.key === 'dex').mod;
  let bolt = row(ch, 'pack-monk-spark-bolt');
  ok(bolt && bolt.toHit === 2 + dex && bolt.damage[0].dice === '1d4' && bolt.damage[0].bonus === dex && bolt.damage[0].type === 'radiant' && bolt.range === '30 feet' && /Bonus action/.test(bolt.note), 'Spark Bolt at Monk 3: ' + JSON.stringify(bolt));
  ok(row(monk(5), 'pack-monk-spark-bolt').damage[0].dice === '1d6' && !row(monk(2), 'pack-monk-spark-bolt'), 'the Martial Arts die grows (1d6 at 5); none before level 3');
  const rogue = (lv) => WASD.rules.derive(mk('Rogue', lv, 'Mind Knife'));
  ch = rogue(3);
  const best = Math.max(ch.abilities.find((a) => a.key === 'str').mod, ch.abilities.find((a) => a.key === 'dex').mod);
  const knife = row(ch, 'pack-rogue-mind-knife');
  ok(knife && knife.toHit === 2 + best && knife.damage[0].dice === '1d6' && knife.damage[1].dice === '1d4' && knife.damage[1].type === 'fire' && !row(ch, 'pack-rogue-mind-spark'), 'Mind Knife: the better of Str and Dex, a d6 from its column, extra 1d4 fire');
  ch = rogue(11);
  const spark = row(ch, 'pack-rogue-mind-spark');
  const int = ch.abilities.find((a) => a.key === 'int').mod;
  ok(row(ch, 'pack-rogue-mind-knife').damage[0].dice === '1d8' && spark && spark.toHit === 4 + int && spark.damage[0].bonus === 0 && /spell attack/.test(spark.note), 'level 11: a d8; Mind Spark (from 9): a spell attack, no modifier: ' + JSON.stringify(spark));
  // Kinds: one to choose, with its features and spells.
  ok(/at least two kinds/.test(sub({ kinds: { title: 'Kind', options: [{ name: 'A' }] } })) && /same name/.test(sub({ kinds: { title: 'Kind', options: [{ name: 'A' }, { name: 'a' }] } }))
    && /don’t cast spells, so leave out the kinds’ spells/.test(err({ subclasses: [{ ...TINKER, kinds: { title: 'K', options: [{ name: 'A', spellList: ['Light'] }, { name: 'B' }] } }] })), 'kinds are checked');
  const spirit = mkAt('Warlock', 1, 'The Test Spirit');
  const kid = `${K.subGroupKey('Warlock', 'The Test Spirit')}-kind`;
  let kg = WASD.rules.derive(spirit).choices.find((x) => x.id === kid);
  ok(kg && kg.left === 1 && kg.name === 'Spirit kind (The Test Spirit)' && kg.options.map((o) => o.name).join() === 'Ember,Frost', 'a kind to choose: ' + JSON.stringify(kg && kg.options));
  spirit.choices = { ...(spirit.choices || {}), [kid]: ['ember'] };
  ch = WASD.rules.derive(spirit);
  ok(ch.features.some((x) => x.name === 'Ember Touch') && !ch.features.some((x) => x.name === 'Ember Ward' || x.name === 'Frost Touch') && ch.spellcasting.spells.some((x) => x.name === 'Burning Hands' && x.always),
    'Ember: its level 1 feature and Burning Hands always prepared, not its level 6 one');
  spirit.choices[kid] = ['frost'];
  ch = WASD.rules.derive(spirit);
  ok(ch.features.some((x) => x.name === 'Frost Touch') && !ch.spellcasting.spells.some((x) => x.name === 'Burning Hands') && ch.spellcasting.classes[0].extraSpells.includes('Cone of Cold'), 'Frost: its feature, and Cone of Cold on the list');
  // Powers switched on: Steel Dance spends its counter, adds Intelligence to AC and 10 to speed, not in medium armor.
  const dancer = mk('Wizard', 2, 'School of Tricks');
  const ac0 = WASD.rules.derive(dancer).combat.armorClass;
  const sp0 = WASD.rules.derive(dancer).combat.speed;
  WASD.addCharacter(dancer); await tick(100);
  const resId = 'pack-wizard-school-of-tricks-steel-dance';
  const btn = WASD.powers.forResource(resId);
  ok(btn && btn.label === 'Start Steel Dance' && WASD.character.packPowers.length === 1, 'its counter’s button starts it; Quiet Mind waits for level 6: ' + JSON.stringify(btn));
  WASD.powers.runFor(resId); await tick();
  let on = WASD.character;
  const intMod = Math.max(1, on.abilities.find((a) => a.key === 'int').mod);
  ok(WASD.raw.combat.active['pack-wizard-steel-dance'] && on.combat.armorClass === ac0 + intMod && on.combat.speed === sp0 + 10 && on.combat.resources.find((x) => x.id === resId).left === 1
    && /\+\d+ AC, \+10 Speed \(added for you\)/.test(on.combat.active.find((a) => a.id === 'pack-wizard-steel-dance').text), 'on: AC +Int, speed +10, one use spent: ' + JSON.stringify([ac0, on.combat.armorClass, sp0, on.combat.speed, intMod, on.combat.resources.find((x) => x.id === resId)]));
  ok(WASD.powers.forResource(resId).label === 'End Steel Dance', 'the button ends it');
  WASD.updateCharacter((r) => { r.equipment.items.push({ id: 'test-half-plate', name: 'Half plate', kind: 'armor', equipped: true, armor: { base: 15, maxDex: 2 } }); });
  on = WASD.character;
  ok(/no benefits while you have medium armor/.test(on.combat.active.find((a) => a.id === 'pack-wizard-steel-dance').text) && on.combat.speed === sp0, 'in medium armor: no benefits');
  WASD.powers.runFor(resId); await tick();
  ok(!WASD.raw.combat.active['pack-wizard-steel-dance'] && WASD.character.combat.resources.find((x) => x.id === resId).left === 1, 'ended, nothing spent');
  // The feats.
  const elf = mk('Fighter', 1); elf.identity.race = 'Elf'; elf.identity.subrace = 'High Elf';
  ok(/needs Elf or Half-Elf/.test(WASD.whyNotFeat(WASD.rules.derive(mk('Fighter', 1)), 'Elf Tester')) && WASD.whyNotFeat(WASD.rules.derive(elf), 'Elf Tester') === '' && WASD.featData('Elf Tester').prerequisiteText === 'Elf or Half-Elf',
    'a feat that needs a race: ' + WASD.featData('Elf Tester').prerequisiteText);
  ok(/No spells from Nobody Class/.test((await go('#/content'), page())), 'the page says when a feat’s class list isn’t there');
  // The subclass form: the saving throw and weapons by name.
  await click('#pack-new-subclass');
  await put('#className', 'Fighter'); await put('#entryName', 'Form Tester'); await next();
  await put('#feature1-name', 'Test'); await put('#feature1-text', 'Text.'); await next(); await next();
  await put('#weaponNames', 'Scimitar, Laser'); await put('#saveAbility', 'wis'); await tick();
  ok($('#saveLevel') && $('#save-instead-int'), 'a saving throw, its level and the ones instead');
  await next();
  ok(/Laser/.test(error()) && focusId() === 'weaponNames', 'an unknown weapon: ' + error());
  await put('#weaponNames', 'Scimitar'); await click('#save-instead-cha');
  await click('#atk-add'); await put('#atk1-name', 'Zap'); await put('#atk1-dice', '1d7'); await next();
  ok(/damage dice of Zap/.test(error()) && focusId() === 'atk1-dice', 'an attack needs its dice: ' + error());
  await put('#atk1-dice', '1d6'); await put('#atk1-type', 'lightning'); await put('#atk1-ability2', 'str'); await next();
  while (!/Review/.test(heading())) await next();
  ok(/Proficiency with scimitar/.test(body()) && /Wisdom saving throws from level 3 \(or, if they already have them, Charisma\)/.test(body()) && /Zap \(an attack on the Combat card\)/.test(body()), 'review: ' + body());
  await click('#wizard-cancel');
  setPacks([]); await tick(100);
}

// Companions: made-up creatures with made-up numbers.
const HOUND = { name: 'Test Hound', kind: 'Medium beast', feature: 'Hound Bond', ac: 12, acProf: true, hp: { base: 4, perLevel: 3 }, speed: '35 ft.',
  scores: { str: 12, dex: 16, con: 12, int: 4, wis: 12, cha: 6 }, saves: ['dex'], skills: ['Perception'], traits: [{ name: 'Keen Nose', text: 'Smells tests.' }],
  attacks: [{ name: 'Nip', hit: 'dex', dice: '1d6', bonus: 1, damageProf: true, type: 'piercing', range: '5 ft.' }] };
const COMP = {
  id: 'comp', name: 'Companion Tests',
  subclasses: [{ class: 'Ranger', name: 'Keeper of Tests', features: { 3: [{ name: 'Hound Bond', summary: 'A friend.' }] }, companions: [HOUND,
    { name: 'Test Hawk', feature: 'Hound Bond', ac: 13, hp: { base: 20, perLevel: 4, higher: true }, speed: '10 ft., fly 60 ft.', attacks: [{ name: 'Talon', hit: 'spell', dice: '1d4', type: 'slashing' }] }] }],
  classOptions: [{ class: 'Ranger', name: 'Spirit Bond', level: 3, subclass: 'Keeper of Tests', summary: 'A spirit instead.', replaces: ['Hound Bond'],
    companions: [{ name: 'Test Spirit', ac: 13, hp: { base: 2, perLevel: 5, ability: 'wis' }, speed: '30 ft.', attacks: [{ name: 'Glow', hit: 'spell', dice: '1d8', damageProf: true, type: 'radiant' }] }] }],
};
async function companions() {
  const comp = (c) => sub({ companions: [{ name: 'Pal', ac: 12, hp: 5, speed: '30 ft.', ...c }] });
  ok(!comp({}) && /give it hit points/.test(comp({ hp: 0 })) && /to hit is 'spell'/.test(comp({ attacks: [{ name: 'Bite', hit: 'luck', dice: '1d4', type: 'piercing' }] }))
    && /give it that score/.test(comp({ attacks: [{ name: 'Bite', hit: 'str', dice: '1d4', type: 'piercing' }] })) && /two companions are called pal/i.test(sub({ companions: [{ name: 'Pal', ac: 1, hp: 1, speed: '5 ft.' }, { name: 'pal', ac: 1, hp: 1, speed: '5 ft.' }] }))
    && /isn’t an ability/.test(comp({ scores: { luck: 10 } })) && /Armor Class/.test(comp({ ac: undefined })), 'companions are checked');
  setPacks([COMP]); await tick(100);
  const gid = `${K.subGroupKey('Ranger', 'Keeper of Tests')}-companion`;
  const raw = mk('Ranger', 3, 'Keeper of Tests');
  let d = WASD.rules.derive(raw);
  const g = d.choices.find((x) => x.id === gid);
  ok(g && g.left === 1 && g.options.map((o) => o.name).join() === 'Test Hound,Test Hawk' && !d.companions.length, 'Ranger 3: choose one of two companions; none until then: ' + JSON.stringify(g && g.options));
  raw.choices = { ...(raw.choices || {}), [gid]: ['test-hound'] };
  d = WASD.rules.derive(raw);
  const m = d.companions[0];
  const at = m && m.attacks[0];
  // AC 12 + 2; HP 4 + 3 x 3; Nip: Dex +3 and +2 to hit, 1 + 2 damage; Dex save +3 +2; Perception: Wis +1 +2.
  ok(d.companions.length === 1 && m.ac === 14 && m.hp.max === 13 && m.hp.current === 13 && at.toHit === 5 && at.damage[0].bonus === 3 && at.damage[0].dice === '1d6'
    && m.saves[0].mod === 5 && m.skills[0].mod === 3 && m.scores.length === 6 && m.traits[0].name === 'Keen Nose', 'the hound’s numbers grow with you: ' + JSON.stringify(m));
  raw.choices[gid] = ['test-hawk'];
  d = WASD.rules.derive(raw);
  const wis = d.abilities.find((a) => a.key === 'wis').mod;
  ok(d.companions[0].hp.max === 20 && d.companions[0].attacks[0].toHit === 2 + wis && /spell attack/.test(d.companions[0].attacks[0].note), 'the hawk: the higher of 20 and 12 HP; your spell attack: ' + JSON.stringify(d.companions[0]));
  const raw6 = mk('Ranger', 6, 'Keeper of Tests'); raw6.choices = { ...(raw6.choices || {}), [gid]: ['test-hawk'] };
  ok(WASD.rules.derive(raw6).companions[0].hp.max === 24, 'at Ranger 6, 4 x 6 = 24 is higher');
  // The optional feature: only for a Keeper of Tests; it replaces Hound Bond, so the spirit comes instead.
  raw.choices['optional-ranger'] = ['spirit-bond'];
  d = WASD.rules.derive(raw);
  ok(d.companions.length === 1 && d.companions[0].name === 'Test Spirit' && d.companions[0].hp.max === 2 + 15 + wis && d.companions[0].attacks[0].damage[0].bonus === 2
    && !d.features.some((x) => x.name === 'Hound Bond'), 'Spirit Bond replaces Hound Bond and its companions: ' + JSON.stringify(d.companions));
  const hunter = mk('Ranger', 3, 'Hunter'); hunter.choices = { ...(hunter.choices || {}), 'optional-ranger': ['spirit-bond'] };
  d = WASD.rules.derive(hunter);
  const og = d.choices.find((x) => x.id === 'optional-ranger');
  ok(!d.companions.length && og && /Needs Keeper of Tests/.test(og.options.find((o) => o.id === 'spirit-bond').why), 'not for a Hunter: ' + JSON.stringify(og && og.options));
  // On the Combat card: damage, heal, a roll to hit, back to full after a long rest.
  raw.choices['optional-ranger'] = [];
  raw.choices[gid] = ['test-hound'];
  WASD.addCharacter(raw); await go('#/card/combat');
  const id = 'comp-ranger-test-hound';
  ok(/Companion/.test(page()) && /Test Hound/.test(page()) && $(`#comp-amount-${id}`) && $(`label[for="comp-amount-${id}"]`) && $(`#comp-damage-${id}`).getAttribute('aria-label') === 'Damage Test Hound', 'a stat block with its own HP form');
  await put(`#comp-amount-${id}`, '5'); await click(`#comp-damage-${id}`);
  ok(WASD.character.companions[0].hp.current === 8 && /Test Hound takes 5 damage: 8 of 13 HP/.test(status()) && WASD.raw.combat.companions[id].lost === 5, 'damage is saved and announced: ' + status());
  await put(`#comp-amount-${id}`, '20'); await click(`#comp-damage-${id}`);
  ok(WASD.character.companions[0].hp.current === 0 && /drops to 0 hit points/.test(status()) && /is down/.test(page()), 'at 0: said in words');
  await put(`#comp-amount-${id}`, 'x'); await click(`#comp-heal-${id}`);
  ok(/whole number/.test(status()) && $(`#comp-amount-${id}`).getAttribute('aria-invalid') === 'true' && focusId() === `comp-amount-${id}`, 'a bad amount: error, focus back on the field');
  await put(`#comp-amount-${id}`, '4'); await click(`#comp-heal-${id}`);
  ok(WASD.character.companions[0].hp.current === 4 && /Test Hound heals 4: 4 of 13 HP/.test(status()), 'heal: ' + status());
  await forceSeq([1], async () => { await click(`#roll-hit-${id}-nip`); });
  ok(/Nip \(Test Hound\) to hit: rolled 1/.test(status()), 'its attack rolls like yours (no Halfling luck): ' + status());
  WASD.updateCharacter((r) => { r.combat.hp.current = r.combat.hp.max; });
  const real = WASD.confirm; WASD.confirm = async () => true;
  try { await click('#long-rest'); } finally { WASD.confirm = real; }
  ok(WASD.character.companions[0].hp.current === 13 && !WASD.raw.combat.companions, 'a long rest brings it back to full');
  // The subclass form: a companion on the Rules step, checked, in the review, saved; editing keeps it.
  setPacks([{ id: 'p1', name: 'Form Pack', subclasses: [], spells: [] }]); await go('#/content');
  await click('#pack-new-subclass');
  await put('#className', 'Ranger'); await put('#entryName', 'Owl Friends'); await next();
  await put('#feature1-name', 'Owl Bond'); await put('#feature1-text', 'An owl.'); await next(); await next();
  await click('#cmp-add');
  ok($('#cmp1-name') && $('label[for="cmp1-ac"]') && $('#cmp1-a1hit') && $('#cmp1-score-dex'), 'the companion fields have labels');
  await put('#cmp1-name', 'Test Owl'); await put('#cmp1-ac', '11'); await put('#cmp1-hpPer', '2'); await next();
  ok(/speed of Test Owl/.test(error()) && focusId() === 'cmp1-speed', 'it needs a speed: ' + error());
  await put('#cmp1-speed', '5 ft., fly 60 ft.'); await click('#cmp1-acProf'); await put('#cmp1-skills', 'perception, Hooting'); await next();
  ok(/Hooting isn’t a skill/.test(error()), 'skills are checked: ' + error());
  await put('#cmp1-skills', 'perception'); await put('#cmp1-a1name', 'Peck'); await put('#cmp1-a1hit', 'dex'); await tick(); await put('#cmp1-a1dice', '1d4'); await next();
  ok(/Peck uses its Dexterity/.test(error()) && focusId() === 'cmp1-score-dex', 'its ability score is needed for to hit: ' + error());
  await put('#cmp1-score-dex', '14'); await put('#cmp1-t1name', 'Flyby'); await next();
  ok(/Write what Flyby does/.test(error()), 'a trait needs its text');
  await put('#cmp1-t1text', 'It flies by.'); await next();
  while (!/Review/.test(heading())) await next();
  ok(/Test Owl \(a companion on the Combat card\)/.test(body()), 'review: ' + body());
  await next();
  const saved = K.list()[0].subclasses[0];
  const owl = saved && saved.companions && saved.companions[0];
  ok(owl && owl.ac === 11 && owl.acProf && owl.hp.perLevel === 2 && owl.skills.join() === 'Perception' && owl.scores.dex === 14 && owl.attacks[0].hit === 'dex' && owl.traits[0].text === 'It flies by.',
    'saved: ' + JSON.stringify(owl));
  const before = JSON.stringify(owl);
  await click('[data-action="pack-edit"]');
  while (!/Review/.test(heading())) await next();
  await next();
  ok(JSON.stringify(K.list()[0].subclasses[0].companions[0]) === before, 'editing keeps it as it was: ' + JSON.stringify(K.list()[0].subclasses[0].companions));
  setPacks([]); await tick(100);
}

// Subclass bonuses, extra damage and two companion fields: made-up content.
const BONUS = {
  id: 'bonus', name: 'Bonus Tests',
  subclasses: [{ class: 'Fighter', name: 'Test Duelist', features: { 3: [{ name: 'Duel', summary: 'Made up.' }] },
    modifiers: [{ stat: 'initiative', ability: 'cha' }, { stat: 'speed', value: 10, level: 9 }, { stat: 'ac', value: 1, armor: 'heavy' }],
    extraDamage: [{ name: 'Test Fury', dice: '1d6', bonus: 'halfLevel', type: 'radiant', note: 'the first hit on each of your turns' }, { name: 'Test Curse', bonus: 'prof', type: 'weapon' }],
    companions: [{ name: 'Test Golem', ac: 12, acAt: { 5: 2 }, hp: 10, speed: '30 ft.', scores: { str: 14, wis: 10 }, skills: ['Athletics'], expertSkills: ['Perception'] }] }],
};
async function bonusesAndExtras() {
  ok(/a bonus/.test(sub({ modifiers: [{ stat: 'str', value: 1 }] })) && /not both/.test(sub({ modifiers: [{ stat: 'ac', value: 1, ability: 'int' }] })) && /armor it needs/.test(sub({ modifiers: [{ stat: 'ac', value: 1, armor: 'medium' }] }))
    && /dice, a bonus or both/.test(sub({ extraDamage: [{ name: 'X', type: 'fire' }] })) && /no column/.test(sub({ extraDamage: [{ name: 'X', die: 'Nope', type: 'fire' }] }))
    && /both skill lists/.test(sub({ companions: [{ name: 'Pal', ac: 1, hp: 1, speed: '5 ft.', skills: ['Stealth'], expertSkills: ['Stealth'] }] })) && !err({ ...BONUS }), 'bonuses, extra damage and companion skills are checked');
  setPacks([BONUS]); await tick(100);
  // Charisma 14 (+2); a new Fighter wears chain mail (heavy armor).
  const at = (lv, sub, armor = true) => { const r = mk('Fighter', lv, sub); r.abilityScores.cha = 14; if (!armor) r.equipment.items.forEach((x) => { if (x.armor) x.equipped = false; }); return WASD.rules.derive(r); };
  const champ = at(3, 'Champion');
  let d = at(3, 'Test Duelist');
  ok(d.combat.initiative === champ.combat.initiative + 2 && d.combat.speed === champ.combat.speed && d.combat.armorClass === champ.combat.armorClass + 1,
    'Fighter 3: initiative + Charisma, +1 AC in chain mail, speed waits for 9: ' + JSON.stringify([champ.combat.initiative, d.combat.initiative, champ.combat.armorClass, d.combat.armorClass]));
  ok(at(3, 'Test Duelist', false).combat.armorClass === at(3, 'Champion', false).combat.armorClass, 'without heavy armor: no AC bonus');
  const fury = d.combat.attacks.find((a) => a.name === 'Test Fury');
  const curse = d.combat.attacks.find((a) => a.name === 'Test Curse');
  ok(fury && fury.toHit === null && fury.damage[0].dice === '1d6' && fury.damage[0].bonus === 1 && /first hit/.test(fury.note) && curse && curse.damage[0].dice === '' && curse.damage[0].bonus === 2 && curse.damage[0].type === 'same type as the weapon',
    'extra damage rows: 1d6 + half the level, and the proficiency bonus: ' + JSON.stringify([fury, curse]));
  const g3 = d.companions[0];
  ok(g3.ac === 12 && g3.skills.map((x) => `${x.name} ${x.mod}`).join() === 'Athletics 4,Perception 4', 'companion skills: Athletics +2 +2, Perception twice the bonus: ' + JSON.stringify(g3.skills));
  d = at(9, 'Test Duelist');
  ok(d.combat.speed === at(9, 'Champion').combat.speed + 10 && d.companions[0].ac === 14 && d.combat.attacks.find((a) => a.name === 'Test Fury').damage[0].bonus === 4, 'Fighter 9: +10 speed, the golem has +2 AC from 5, Fury +4');
  // The Combat card: Roll damage on a bonus-only row.
  WASD.addCharacter(mk('Fighter', 3, 'Test Duelist')); await go('#/card/combat');
  await click('#roll-dmg-extra-fighter-test-curse');
  ok(/Test Curse damage: no dice, 2 same type as the weapon/.test(status()), 'a bonus-only row rolls: ' + status());
  // The subclass form: the new rows, checked, in the review and saved.
  setPacks([{ id: 'p1', name: 'Form Pack', subclasses: [], spells: [] }]); await go('#/content');
  await click('#pack-new-subclass');
  await put('#className', 'Fighter'); await put('#entryName', 'Form Duelist'); await next();
  await put('#feature1-name', 'Duel'); await put('#feature1-text', 'Made up.'); await next(); await next();
  await click('#sb-add'); await put('#sb1-stat', 'initiative'); await put('#sb1-by', 'cha');
  await click('#sb-add'); await put('#sb2-stat', 'ac'); await put('#sb2-by', '1'); await put('#sb2-armor', 'heavy');
  ok($('label[for="sb1-by"]') && $('label[for="sb2-armor"]'), 'bonus fields have labels');
  await click('#xd-add'); await put('#xd1-name', 'Form Fury'); await put('#xd1-dice', '1d7'); await next();
  ok(/dice of Form Fury/.test(error()) && focusId() === 'xd1-dice', 'extra damage dice are checked: ' + error());
  await put('#xd1-dice', ''); await next();
  ok(/dice, a bonus or both/.test(error()), 'it needs dice or a bonus: ' + error());
  await put('#xd1-by', 'halfLevel'); await put('#xd1-dice', '1d6'); await put('#xd1-type', 'radiant');
  await click('#cmp-add'); await put('#cmp1-name', 'Form Golem'); await put('#cmp1-ac', '12'); await put('#cmp1-hpBase', '10'); await put('#cmp1-speed', '30 ft.');
  await put('#cmp1-acLevel', '15'); await tick(); await put('#cmp1-acMore', '2'); await put('#cmp1-expert', 'perception'); await next();
  while (!/Review/.test(heading())) await next();
  ok(/your Charisma modifier Initiative/i.test(body()) && /only in heavy armor/.test(body()) && /Form Fury \(extra damage on the Combat card\)/.test(body()), 'review: ' + body());
  await next();
  const saved = K.list()[0].subclasses[0];
  ok(saved.modifiers.length === 2 && saved.modifiers[0].ability === 'cha' && saved.modifiers[1].armor === 'heavy' && saved.extraDamage[0].bonus === 'halfLevel' && saved.extraDamage[0].dice === '1d6'
    && saved.companions[0].acAt[15] === 2 && saved.companions[0].expertSkills[0] === 'Perception', 'saved: ' + JSON.stringify(saved));
  const before = JSON.stringify(saved);
  await click('[data-action="pack-edit"]'); while (!/Review/.test(heading())) await next(); await next();
  ok(JSON.stringify(K.list()[0].subclasses[0]) === before, 'editing keeps them: ' + JSON.stringify(K.list()[0].subclasses[0]));
  setPacks([]); await tick(100);
}

// Weapon and skill-or-language picks, later picks, a chosen damage type, other speeds, any-base items, moving race increases.
const SMALL = {
  id: 'small', name: 'Small Gaps',
  subclasses: [{ class: 'Monk', name: 'Way of Tests', features: { 3: [{ name: 'Test Weapons', summary: 'Made up.' }] },
    pick: { weapons: 2, skillOrLanguage: 1 }, pickLater: { weapons: { 6: 1 } }, weaponFilter: { without: ['heavy', 'special'], also: ['longbow'] }, skillsFrom: ['History', 'Insight'],
    extraDamage: [{ name: 'Test Wrath', dice: '1d6', types: ['necrotic', 'radiant'] }], speeds: [{ kind: 'swim', feet: 'walk', level: 6, note: 'in calm water' }] }],
  items: [{ name: 'Test Blade', kind: 'weapon', bases: ['longsword', 'scimitar'], modifiers: [{ stat: 'toHit', value: 1 }] }, { name: 'Test Mail', kind: 'armor', bases: 'any' }],
  rules: { moveRaceIncreases: true },
};
async function smallGaps() {
  ok(/later picks of weapons need a first pick/.test(sub({ pickLater: { weapons: { 3: 1 } } })) && /come after level 1/.test(sub({ pick: { weapons: 1 }, pickLater: { weapons: { 1: 1 } } }))
    && /weapon property/.test(sub({ pick: { weapons: 1 }, weaponFilter: { without: ['sharp'] } })) && /at least two damage types/.test(sub({ extraDamage: [{ name: 'X', dice: '1d4', types: ['fire'] }] }))
    && /kind of speed/.test(sub({ speeds: [{ kind: 'dig', feet: 10 }] })) && /two or more/.test(err({ items: [{ name: 'X', kind: 'weapon', bases: ['longsword'] }] }))
    && /isn’t a rule the app knows/.test(err({ rules: { flanking: true } })) && !err({ ...SMALL }), 'the new fields are checked');
  setPacks([SMALL]); await tick(100);
  const key = K.subGroupKey('Monk', 'Way of Tests');
  const raw = mk('Monk', 3, 'Way of Tests');
  let d = WASD.rules.derive(raw);
  const wg = d.choices.find((g) => g.id === `${key}-weapons`);
  const ids = wg ? wg.options.map((o) => o.id) : [];
  ok(wg && wg.allowed === 2 && ids.includes('longbow') && !ids.includes('greatsword') && !ids.includes('lance') && ids.includes('quarterstaff') && !wg.options.find((o) => o.id === 'quarterstaff').why,
    'weapons: two, without heavy or special weapons but the longbow, and a monk weapon can be chosen: ' + ids.join());
  ok(WASD.rules.derive(mk('Monk', 6, 'Way of Tests')).choices.find((g) => g.id === `${key}-weapons`).allowed === 3, 'one more at Monk 6');
  const sl = d.choices.find((g) => g.id === `${key}-skillOrLanguage`);
  ok(sl && sl.options.some((o) => o.id === 'History') && !sl.options.some((o) => o.id === 'Arcana') && sl.options.some((o) => o.id === 'Elvish'), 'a skill (History or Insight) or a language');
  raw.choices = { ...(raw.choices || {}), [`${key}-weapons`]: ['longbow', 'quarterstaff'], [`${key}-skillOrLanguage`]: ['Elvish'] };
  d = WASD.rules.derive(raw);
  ok(d.equipment.weaponProfs.includes('longbow') && d.languages.includes('Elvish'), 'picked: the longbow, and Elvish');
  let wrath = d.combat.attacks.find((a) => a.name === 'Test Wrath');
  ok(wrath && wrath.damage[0].type === 'necrotic or radiant' && /Choose its damage type/.test(wrath.note), 'the damage type is asked for: ' + JSON.stringify(wrath));
  raw.choices[`${key}-type-test-wrath`] = ['radiant'];
  wrath = WASD.rules.derive(raw).combat.attacks.find((a) => a.name === 'Test Wrath');
  ok(wrath.damage[0].type === 'radiant' && !/Choose/.test(wrath.note), 'radiant once chosen');
  ok(!d.combat.otherSpeeds.length, 'no swimming speed before 6');
  const d6 = WASD.rules.derive(mk('Monk', 6, 'Way of Tests'));
  const swim = d6.combat.otherSpeeds[0];
  ok(swim && swim.kind === 'swim' && swim.feet === d6.combat.speed && /in calm water/.test(swim.note), 'Monk 6: swim equal to walking: ' + JSON.stringify(swim));
  WASD.addCharacter(mk('Monk', 6, 'Way of Tests')); await go('#/card/combat');
  ok(new RegExp(`Swim ${d6.combat.speed} ft \\(in calm water`).test(page()), 'shown under Speed');
  // An item that can be any of several weapons: the player picks one when adding it.
  await go('#/card/equipment'); await click('#item-new'); await click('#itemKind-pack'); await put('#packItem', 'Test Blade');
  ok($('#packBase') && [...$('#packBase').options].map((o) => o.value).join() === ',longsword,scimitar' && /Weapon: Longsword or Scimitar, chosen when you add it/.test(body()), 'which weapon is it: ' + body());
  await next();
  ok(/Choose which weapon it is/.test(error()) && focusId() === 'packBase', 'it has to be chosen');
  await put('#packBase', 'scimitar'); await next();
  const blade = WASD.raw.equipment.items.find((i) => i.name === 'Test Blade');
  ok(blade && blade.srd === 'scimitar' && WASD.raw.combat.attacks.find((a) => a.itemId === blade.id).damage[0].dice === '1d6', 'a scimitar: ' + JSON.stringify(blade));
  // Moving race increases: an optional rule from a pack.
  ok(K.ruleFrom('moveRaceIncreases').join() === 'Small Gaps', 'the rule is on with the pack');
  const moved = WASD.raceInfo('Dwarf', { subrace: 'Hill Dwarf', moves: ['int', 'cha'] }).bonuses;
  ok(moved.int === 2 && moved.cha === 1 && !moved.con && !moved.wis, 'Hill Dwarf: +2 and +1 moved to Intelligence and Charisma: ' + JSON.stringify(moved));
  const f = { charName: 'Tess', className: 'Wizard', race: 'Dwarf', subrace: 'Hill Dwarf', raceMoveOn: 'move', raceMove1: 'int', raceMove2: 'cha' };
  Object.entries(WASD.classData.Wizard.suggested).forEach(([k, v]) => { f['score-' + k] = String(v); });
  const plain = WASD.newCharacter.build({ ...f, raceMoveOn: '' }).abilityScores;
  const built = WASD.newCharacter.build(f).abilityScores;
  ok(built.int === plain.int + 2 && built.con === plain.con - 2 && built.cha === plain.cha + 1 && built.wis === plain.wis - 1, 'New character uses them: ' + JSON.stringify([plain, built]));
  await go('#/content');
  const btnId = '#pack-rule-moveRaceIncreases-small';
  ok($(btnId) && $(btnId).getAttribute('aria-pressed') === 'true', 'the Content page shows the rule, on');
  await click(btnId);
  ok(!K.list()[0].rules && !K.ruleFrom('moveRaceIncreases').length && WASD.newCharacter.build(f).abilityScores.int === plain.int && /off in Small Gaps/.test(status()), 'turned off: ' + status());
  // The subclass form: weapon picks with a filter and a later pick, skill or language, a chosen damage type, a speed. Editing keeps them.
  setPacks([{ id: 'p1', name: 'Form Pack', subclasses: [SMALL.subclasses[0]], spells: [] }]); await go('#/content');
  const before = JSON.stringify(K.list()[0].subclasses[0]);
  await click('[data-action="pack-edit"]');
  while (!/Rules the app applies/.test(heading())) await next();
  ok($('#pick-weapons').value === '2' && $('#wf-without-heavy').checked && /Longbow/.test($('#wfAlso').value) && $('#later-weapons').value === '6: 1' && $('#pick-skillOrLanguage').value === '1'
    && $('#xd1-type2').value === 'radiant' && $('#spd-swim').value === 'walk' && $('#spd-swim-level').value === '6', 'the form shows them');
  await put('#later-weapons', '2: 1'); await next();
  ok(/levels after 3/.test(error()) && focusId() === 'later-weapons', 'later picks come after the subclass level: ' + error());
  await put('#later-weapons', '6: 1'); await put('#wfAlso', 'Longbow, Laser'); await next();
  ok(/Laser/.test(error()), 'allowed weapons are checked: ' + error());
  await put('#wfAlso', 'Longbow');
  while (!/Review/.test(heading())) await next();
  ok(/2 weapons of the player’s choice, without the heavy or special property \(and longbow\)/.test(body()) && /a swimming speed equal to the walking speed from level 6/.test(body()) && /skill or language/.test(body()), 'review: ' + body());
  await next();
  ok(JSON.stringify(K.list()[0].subclasses[0]) === before, 'editing keeps them: ' + JSON.stringify(K.list()[0].subclasses[0]));
  setPacks([]); await tick(100);
}

// Rulings: a counter a long rest sets to one; a cantrip for a class that doesn't cast; invocations from a feat; a Small race.
const RULINGS = {
  id: 'rulings', name: 'Rulings',
  subclasses: [
    { class: 'Wizard', name: 'School of Surges', features: { 2: [{ name: 'Test Surge', summary: 'Made up.' }] },
      resources: [{ name: 'Test Surge', from: 2, ability: 'int', recharge: 'long', longRestTo: 1, shortRegain: 1, shortIfEmpty: true }] },
    { class: 'Fighter', name: 'Test Archer', features: { 3: [{ name: 'Test Lore', summary: 'Made up.' }] }, pick: { cantrips: 1 }, cantripsFrom: ['Druidcraft', 'Prestidigitation'], cantripAbility: 'int' }],
  feats: [{ name: 'Test Adept', summary: 'Made up.', prerequisiteClassCasting: true, pick: { invocations: 1 } },
    { name: 'Test Squat', summary: 'Made up.', prerequisiteRace: ['Dwarf'], prerequisiteSize: 'small' }],
};
async function rulings() {
  ok(/a count after a long rest needs uses that come back after a long rest/.test(sub({ resources: [{ name: 'X', from: 1, uses: 2, recharge: 'short', longRestTo: 1 }] }))
    && /when none are left/.test(sub({ resources: [{ name: 'X', from: 1, uses: 2, recharge: 'long', shortIfEmpty: true }] }))
    && /name the cantrips to choose from/.test(err({ subclasses: [{ class: 'Fighter', name: 'X', features: { 3: [{ name: 'Y', summary: 'Y.' }] }, pick: { cantrips: 1 }, cantripAbility: 'int' }] }))
    && /give the cantrips a spellcasting ability/.test(err({ subclasses: [{ class: 'Fighter', name: 'X', features: { 3: [{ name: 'Y', summary: 'Y.' }] }, pick: { cantrips: 1 }, cantripsFrom: ['Light'] }] }))
    && /the size it needs/.test(err({ feats: [{ name: 'X', summary: 'X.', prerequisiteSize: 'huge' }] })) && !err({ ...RULINGS }), 'the new fields are checked');
  setPacks([RULINGS]); await tick(100);
  // The counter: Intelligence 16 gives 3; a long rest sets it to 1; Regain adds one; a short rest gives one only when none are left.
  const wiz = mk('Wizard', 2, 'School of Surges'); wiz.abilityScores.int = 16;
  WASD.addCharacter(wiz); await go('#/card/combat');
  const id = 'pack-wizard-school-of-surges-test-surge';
  const res = () => WASD.character.combat.resources.find((x) => x.id === id);
  ok(res() && res().max === 3 && /A long rest sets it to 1; a short rest with none left gives 1/.test(res().note), 'max 3, said in words: ' + JSON.stringify(res()));
  const real = WASD.confirm; WASD.confirm = async () => true;
  try { await click('#long-rest'); } finally { WASD.confirm = real; }
  ok(res().left === 1, 'a long rest: 1 left, not 3: ' + res().left);
  await click(`#res-regain-${id}`); ok(res().left === 2, 'Regain: one more (a surge gained in play)');
  await click('#short-rest'); ok(res().left === 2, 'a short rest with some left: nothing back');
  await click(`#res-use-${id}`); await click(`#res-use-${id}`); await click('#short-rest');
  ok(res().left === 1 && /1 test surge/.test(status()), 'a short rest with none left: one back: ' + status());
  // A cantrip for a Fighter subclass, with Intelligence.
  const fr = mk('Fighter', 3, 'Test Archer');
  const gid = `${K.subGroupKey('Fighter', 'Test Archer')}-cantrips`;
  fr.choices = { ...(fr.choices || {}), [gid]: ['Druidcraft'] };
  const fd = WASD.rules.derive(fr);
  const cantrip = fd.spellcasting && fd.spellcasting.spells.find((x) => x.name === 'Druidcraft');
  ok(cantrip && cantrip.abilityKey === 'int', 'the Fighter has Druidcraft, with Intelligence: ' + JSON.stringify(cantrip));
  // Invocations from a feat: a wizard gets those without a prerequisite only.
  const add = (r, feat) => { WASD.addFeat(r, feat, 'Feat'); return WASD.rules.derive(r); };
  const fighter = WASD.rules.derive(mk('Fighter', 4, 'Champion'));
  ok(/Spellcasting or Pact Magic/.test(WASD.whyNotFeat(fighter, 'Test Adept')) && WASD.whyNotFeat(WASD.rules.derive(mk('Wizard', 4)), 'Test Adept') === '', 'Test Adept needs the Spellcasting or Pact Magic feature');
  const w4 = mk('Wizard', 4);
  let g = add(w4, 'Test Adept').choices.find((x) => x.id === 'feat-test-adept-invocations');
  const why = (n) => (g.options.find((o) => o.name === n) || {}).why;
  ok(g && g.allowed === 1 && why('Armor of Shadows') === '' && /only a warlock/.test(why('Agonizing Blast')) && /only a warlock/.test(why('Thirsting Blade')), 'a wizard: Armor of Shadows yes, Agonizing Blast and Thirsting Blade no');
  w4.choices = { ...(w4.choices || {}), 'feat-test-adept-invocations': ['armor-of-shadows'] };
  ok(WASD.rules.derive(w4).spellcasting.spells.some((x) => x.name === 'Mage Armor'), 'Armor of Shadows gives Mage Armor at will');
  const lock = mk('Warlock', 4);
  g = add(lock, 'Test Adept').choices.find((x) => x.id === 'feat-test-adept-invocations');
  ok(g && !/only a warlock/.test(why('Agonizing Blast') || '') && /Needs/.test(why('Thirsting Blade')), 'a warlock: prerequisites are checked as usual: ' + why('Thirsting Blade'));
  // Dwarf or a Small race.
  const asRace = (race, subrace) => { const r = mk('Fighter', 4, 'Champion'); r.identity.race = race; r.identity.subrace = subrace; return WASD.rules.derive(r); };
  ok(WASD.whyNotFeat(asRace('Dwarf', 'Hill Dwarf'), 'Test Squat') === '' && WASD.whyNotFeat(asRace('Halfling', 'Lightfoot Halfling'), 'Test Squat') === '' && WASD.whyNotFeat(asRace('Gnome', 'Rock Gnome'), 'Test Squat') === ''
    && /needs Dwarf or a Small race/.test(WASD.whyNotFeat(asRace('Elf', 'High Elf'), 'Test Squat')) && WASD.featData('Test Squat').prerequisiteText === 'Dwarf or a Small race', 'Dwarf or a Small race: ' + WASD.featData('Test Squat').prerequisiteText);
  setPacks([]); await tick(100);
}

// Packs inside character files: only what the character uses goes in; import adds what is missing.
const FILEPACK = {
  id: 'filepack', name: 'File Pack',
  subclasses: [{ ...SUB, alwaysPrepared: { 1: ['Test Bolt'] } }, { ...SUB, name: 'Domain of Unused' }],
  spells: [SPELL, { ...SPELL, name: 'Unused Bolt' }],
  feats: [{ name: 'File Feat', summary: 'Made up.', listPicks: [{ list: 'File Picks', count: 1 }] }, { name: 'Unused Feat', summary: 'Made up.' }],
  lists: [{ name: 'File Picks', options: [{ name: 'Pick One' }, { name: 'Pick Two' }] }, { name: 'Unused Picks', options: [{ name: 'Nope' }] }],
};
async function packsInFiles() {
  const said = []; const realAnnounce = WASD.announce; WASD.announce = (m) => { said.push(m); realAnnounce(m); };
  const last = () => said[said.length - 1] || '';
  try {
  setPacks([FILEPACK, { id: 'other', name: 'Other', spells: [{ ...SPELL, name: 'Other Bolt' }] }]); await tick(100);
  const f = { charName: 'Fia', className: 'Cleric', race: 'Human', subclassPick: 'Domain of Tests' };
  Object.entries(WASD.classData.Cleric.suggested).forEach(([k, v]) => { f['score-' + k] = String(v); });
  const raw = WASD.newCharacter.build(f);
  WASD.addFeat(raw, 'File Feat', 'Feat');
  const used = K.packsFor([raw]);
  const u = used[0] || {};
  ok(used.length === 1 && u.id === 'filepack' && (u.subclasses || []).map((x) => x.name).join() === 'Domain of Tests' && (u.feats || []).map((x) => x.name).join() === 'File Feat'
    && (u.lists || []).map((x) => x.name).join() === 'File Picks' && (u.spells || []).map((x) => x.name).join() === 'Test Bolt', 'only what Fia uses, and what that needs: ' + JSON.stringify(used.map((p) => Object.keys(p))));
  ok(/File Pack: a subclass, a spell, a feat and an option list/.test(K.packsText(used)[0]), 'in words: ' + K.packsText(used)[0]);
  ok(!K.packsFor([mk('Fighter', 1)]).length, 'a character without pack content: nothing');
  // Export: the dialog asks; Include puts them in the file, Cancel exports nothing.
  const id = WASD.addCharacter(raw); await go('#/characters');
  let blob = null;
  const realCreate = URL.createObjectURL; const realClick = HTMLAnchorElement.prototype.click;
  URL.createObjectURL = (b) => { blob = b; return 'blob:test'; }; HTMLAnchorElement.prototype.click = () => {};
  try {
    await click(`#char-export-${id}`);
    ok($('#wizard-dialog').open && /File Pack: a subclass/.test(body()) && $('#packChoice-with').checked && /book belongs to its publisher/.test(body()), 'Export asks, Include is checked: ' + body());
    await click('#wizard-cancel');
    ok(!blob && /Nothing exported/.test(last()), 'Cancel: nothing exported');
    await click(`#char-export-${id}`); await next(); await tick(100);
  } finally { URL.createObjectURL = realCreate; HTMLAnchorElement.prototype.click = realClick; }
  const text = blob ? await blob.text() : '{}';
  const file = JSON.parse(text);
  ok(file.packs && file.packs.length === 1 && file.packs[0].subclasses.length === 1 && /with the content pack parts it uses \(File Pack\)/.test(said.join('|')), 'the file has the parts it uses: ' + said.join('|'));
  // Import where the pack isn't: it is added, turned on, with those entries only.
  setPacks([]); await tick(100);
  let r = WASD.checkImport(text);
  let m = K.mergeIn(r.packs);
  const got = K.list().find((p) => p.id === 'filepack');
  ok(!r.error && m.added.join() === 'File Pack' && got && got.on && got.subclasses.length === 1 && got.spells.length === 1, 'a pack it doesn’t have is added: ' + JSON.stringify(m));
  // Where the pack is but lacks the feat: only the feat is added, the rest stays.
  setPacks([{ ...FILEPACK, feats: [FILEPACK.feats[1]] }]); await tick(100);
  m = K.mergeIn(WASD.checkImport(text).packs);
  const mine = K.list()[0];
  ok(m.extended.length === 1 && m.extended[0].count === 1 && mine.feats.map((x) => x.name).sort().join() === 'File Feat,Unused Feat' && mine.subclasses.length === 2 && !m.added.length, 'a pack it has gets only what is missing: ' + JSON.stringify(m));
  ok(!K.mergeIn(WASD.checkImport(text).packs).extended.length, 'importing again adds nothing');
  ok(/A content pack in this file/.test(WASD.checkImport(JSON.stringify({ ...file, packs: [{ id: 'x', name: 'Bad', subclasses: [{ name: 'No class' }] }] })).error || ''), 'a damaged pack in the file is refused');
  // The whole import through the file field.
  setPacks([]); await tick(100); await go('#/characters');
  const input = $('#characters-import');
  const dt = new DataTransfer(); dt.items.add(new File([text], 'fia.json', { type: 'application/json' }));
  input.files = dt.files;
  // What choosing a file in the field runs, with a file reader that answers at once (the real one can be slow here).
  const RealReader = window.FileReader;
  window.FileReader = function () { this.readAsText = () => { this.result = text; this.onload(); }; };
  try { WASD.inputs['import-characters'](input); } finally { window.FileReader = RealReader; }
  for (let i = 0; i < 30 && !said.some((x) => /Imported|file/.test(x) && !/Exported/.test(x)); i++) await tick(100);
  const msg = said.find((x) => /Imported Fia/.test(x)) || '';
  ok(/Content packs added: File Pack/.test(msg) && WASD.character.features.some((x) => x.name === 'Checked'), 'importing the file adds the pack, and Fia has her subclass: ' + said.join('|'));
  } finally { WASD.announce = realAnnounce; }
  setPacks([]); await tick(100);
}

// A long option list: the first names, and every one behind Show all.
async function longLists() {
  const options = Array.from({ length: 10 }, (_, i) => ({ name: `Test Option ${i + 1}` }));
  setPacks([{ id: 'long', name: 'Long', lists: [{ name: 'Long List', options }, { name: 'Short List', options: options.slice(0, 2) }] }]); await go('#/content');
  const box = document.querySelector('.pack-options');
  ok(/10 options: Test Option 1, .*Test Option 6, and 4 more/.test(page()) && !/Test Option 7/.test(page()) && box && !box.open && /Show all 10 options/.test(box.querySelector('summary').textContent)
    && document.querySelectorAll('.pack-options').length === 1, 'a long list shows 6 names and Show all; a short one doesn’t');
  box.querySelector('summary').click(); await tick();
  const list = box.querySelector('.pack-options__list');
  ok(box.open && /Test Option 10/.test(page()) && list.tabIndex === 0 && /All 10 options of Long List/.test(list.getAttribute('aria-label')), 'Show all opens every name in a box that can take focus');
  // In the choice dialog: a long option text shows its start, and Read all shows all of it (opening it doesn't tick the box).
  const longText = `${'A made-up sentence that goes on. '.repeat(12)}The very end.`;
  setPacks([{ id: 'long', name: 'Long', lists: [{ name: 'Long Texts', options: [{ name: 'Wordy', summary: longText }, { name: 'Brief', summary: 'Short.' }] }],
    feats: [{ name: 'Long Feat', summary: 'Made up.', listPicks: [{ list: 'Long Texts', count: 1 }] }] }]); await tick(100);
  const r = mk('Fighter', 1); WASD.addFeat(r, 'Long Feat', 'Feat'); WASD.addCharacter(r);
  await go('#/card/features');
  const chooseBtn = [...document.querySelectorAll('[data-action="choice-open"]')].find((b) => /Long Texts/.test(b.textContent));
  if (!chooseBtn) log('INFO choose buttons:', [...document.querySelectorAll('[data-action="choice-open"]')].map((b) => b.id).join());
  if (chooseBtn) { chooseBtn.click(); await tick(); }
  const box2 = [...document.querySelectorAll('#wizard-body input')].find((x) => x.dataset.name === 'Wordy' || /wordy/i.test(x.id));
  const brief = [...document.querySelectorAll('#wizard-body input')].find((x) => x.dataset.name === 'Brief' || /brief/i.test(x.id));
  const card = box2 && box2.closest('.choice');
  const more = card && card.querySelector('.choice__more');
  ok(more && !more.open && !/The very end/.test(body()) && /…/.test(card.textContent) && brief && !brief.closest('.choice').querySelector('.choice__more')
    && /Read all of Wordy/.test(more.querySelector('summary').textContent), 'a long text is shortened, with Read all; a short one isn’t');
  more.querySelector('summary').click(); await tick();
  ok(more.open && /The very end/.test(body()) && !box2.checked, 'Read all shows the whole text and doesn’t tick the box');
  await click('#wizard-cancel');
  setPacks([]); await tick(100);
}

// The player's own conditions: made-up ones.
const BLEED = { name: 'Test Bleeding', summary: 'Made up: you bleed.', attack: 'dis', saveDis: ['con'], speed: 10, modifiers: [{ stat: 'ac', value: -1 }],
  levels: [{ summary: 'Worse.', check: 'dis', speed: 'half' }, { saveFail: ['dex'] }], duration: { amount: 3, unit: 'rounds' }, ends: 'short' };
async function customConditions() {
  const cond = (c) => err({ conditions: [{ name: 'X', summary: 'X.', ...c }] });
  ok(/free rules already have this condition/.test(err({ conditions: [{ name: 'poisoned', summary: 'X.' }] })) && /attack rolls \(adv or dis\)/.test(cond({ attack: 'up' }))
    && /feet less speed/.test(cond({ speed: 3 })) && /rounds, minutes or hours/.test(cond({ duration: { amount: 2, unit: 'days' } })) && /short or long/.test(cond({ ends: 'never' }))
    && !err({ conditions: [BLEED] }), 'conditions are checked');
  setPacks([{ id: 'cond', name: 'Cond Pack', conditions: [BLEED] }]); await tick(100);
  const raw = mk('Fighter', 1); raw.equipment.items.forEach((i) => { if (i.armor) i.equipped = false; });
  WASD.addCharacter(raw); await go('#/card/combat');
  const before = WASD.character.combat;
  ok([...$('#condition-pick').querySelectorAll('optgroup option')].some((o) => o.value === 'pack:Test Bleeding'), 'it is offered under From your packs');
  await put('#condition-pick', 'pack:Test Bleeding'); await click('#condition-add');
  let c = WASD.character.combat;
  const atk = c.attacks.find((a) => a.toHit !== null);
  ok(WASD.raw.combat.customConditions[0].left === 3 && c.armorClass === before.armorClass - 1 && c.speed === 20 && /Test Bleeding: 10 feet less/.test(c.speedNote)
    && atk.effects.dis.includes('Test Bleeding') && WASD.character.abilities.find((a) => a.key === 'con').saveEffects.dis.includes('Test Bleeding')
    && /Test Bleeding \(level 1 of 3\)/.test(page()) && /3 rounds left/.test(page()) && /Ends after a short or long rest/.test(page()), 'on: AC -1, 10 feet less, disadvantage on attacks and Con saves, shown with its level and time: ' + JSON.stringify([c.armorClass, before.armorClass, c.speed, c.speedNote]));
  await click('#ccond-test-bleeding-up');
  c = WASD.character.combat;
  ok(c.speed === 10 && WASD.character.abilities.find((a) => a.key === 'str').checkEffects.dis.includes('Test Bleeding 2') && /level 2 of 3/.test(status()), 'level 2: checks too, speed halved after the 10 less: ' + c.speed);
  await click('#ccond-test-bleeding-up');
  ok(WASD.character.abilities.find((a) => a.key === 'dex').saveEffects.fail.includes('Test Bleeding 3') && $('#ccond-test-bleeding-up').getAttribute('aria-disabled') === 'true', 'level 3: Dex saves fail; no higher');
  await click('#ccond-test-bleeding-tick'); await click('#ccond-test-bleeding-tick');
  ok(WASD.raw.combat.customConditions[0].left === 1 && /1 round left/.test(status()), 'the countdown: ' + status());
  await click('#ccond-test-bleeding-tick');
  ok(!(WASD.raw.combat.customConditions || []).length && /Test Bleeding has ended/.test(status()) && WASD.character.combat.speed === 30, 'at 0 it ends by itself');
  await put('#condition-pick', 'pack:Test Bleeding'); await click('#condition-add');
  ok(K.packsFor([WASD.raw])[0].conditions[0].name === 'Test Bleeding', 'a character file carries it');
  await click('#short-rest');
  ok(!(WASD.raw.combat.customConditions || []).length && /Ended: Test Bleeding/.test(status()), 'a short rest ends it: ' + status());
  await put('#condition-pick', 'pack:Test Bleeding'); await click('#condition-add');
  setPacks([]); await tick(100); await go('#/card/combat');
  ok(/Its pack is off or gone/.test(page()) && WASD.character.combat.speed === 30, 'its pack off: kept, does nothing');
  // The form on the Content packs page.
  setPacks([{ id: 'p1', name: 'Form Pack', conditions: [] }]); await go('#/content');
  await click('#pack-new-condition');
  await put('#entryName', 'Poisoned'); await put('#condText', 'X.'); await next();
  ok(/already|free rules/i.test(error()), 'a free-rules name is refused: ' + error());
  await put('#entryName', 'Test Frost'); await next();
  await put('#attack', 'dis'); await click('#saveFail-str'); await put('#speed', 'half'); await click('#bonus-add'); await put('#bonus1-stat', 'ac'); await put('#bonus1-value', '-2'); await next();
  await click('#lvl-add'); await put('#lvl1-text', 'Colder.'); await put('#lvl1-speed', 'zero'); await next();
  await put('#durAmount', '10'); await put('#durUnit', 'minutes'); await put('#ends', 'long'); await next();
  ok(/Disadvantage on attack rolls, Strength saves fail, speed halved/.test(body()) && /Level 2/.test(body()) && /10 minutes/.test(body()) && /After a long rest/.test(body()), 'review: ' + body());
  await next();
  const saved = K.list()[0].conditions[0];
  ok(saved && saved.attack === 'dis' && saved.saveFail[0] === 'str' && saved.speed === 'half' && saved.modifiers[0].value === -2 && saved.levels[0].speed === 'zero' && saved.duration.unit === 'minutes' && saved.ends === 'long', 'saved: ' + JSON.stringify(saved));
  const was = JSON.stringify(saved);
  await click('[data-action="pack-edit"][data-kind="conditions"]'); for (let i = 0; i < 6 && !/Review/.test(heading()); i++) await next();
  if (!/Review/.test(heading())) log('INFO edit stuck at', heading(), error());
  await next();
  ok(JSON.stringify(K.list()[0].conditions[0]) === was && /Disadvantage on attack rolls/.test(page()), 'editing keeps it; the page says what it does');
  setPacks([]); await tick(100);
}

// A campaign setting: made-up content.
const SETTING_PACK = {
  id: 'world', name: 'Test World',
  races: [{ name: 'Seafolk', speed: 30, bonuses: { con: 2 }, abilityPicks: { spread: true }, blurb: 'Made up.' }],
  subraces: [{ race: 'Seafolk', name: 'Reef Seafolk', pick: { skills: 1 }, skillsFrom: ['Athletics', 'History'], cantrips: ['Light'], spellAbility: ['int', 'wis', 'cha'] }],
  items: [{ name: 'Test Pistol', kind: 'weapon', stats: { cat: 'martial', kind: 'ranged', dice: '1d6', type: 'piercing', props: ['ammunition'], range: '30/90' } }],
  setting: { classes: ['Bard', 'Fighter'], races: ['Human'], spellLists: { Bard: ['Vicious Mockery', 'Healing Word', 'Cure Wounds'] }, weaponProfs: { Bard: ['Test Pistol', 'Greatsword'] }, words: true },
};
async function campaignSetting() {
  ok(/a class of the free rules/.test(err({ setting: { classes: ['Space Wizard'] } })) && /a race of the free rules/.test(err({ setting: { races: ['Orcs'] } })) && !err({ ...SETTING_PACK }), 'the setting is checked');
  setPacks([SETTING_PACK]); await tick(100);
  // A race whose player picks +2 and +1, or +1 three times.
  const spread = WASD.raceInfo('Seafolk', { abilityPicks: ['str', 'dex'], spread: '21' }).bonuses;
  const three = WASD.raceInfo('Seafolk', { abilityPicks: ['str', 'dex', 'wis'], spread: '111' }).bonuses;
  ok(spread.str === 2 && spread.dex === 1 && spread.con === 2 && three.str === 1 && three.dex === 1 && three.wis === 1 && !three.cha, 'a spread race: +2 and +1, or +1 three times: ' + JSON.stringify([spread, three]));
  ok(K.setting().pack === 'Test World' && K.allowsClass('Bard') && !K.allowsClass('Wizard') && K.allowsRace('Seafolk') && !K.allowsRace('Elf'), 'only the ticked free-rules classes and races, and the pack’s own');
  // New character: the class and race lists.
  WASD.addCharacter(mk('Fighter', 1)); await go('#/');
  await click('#new-character'); await put('#char-name-input', 'Sia'); await next();
  const classes = [...document.querySelectorAll('input[name="className"]')].map((x) => x.value);
  ok(classes.join() === 'Bard,Fighter', 'New character offers Bard and Fighter only: ' + classes.join());
  await click('#className-Bard'); await next();
  const races = [...document.querySelectorAll('input[name="race"]')].map((x) => x.value);
  ok(races.join() === 'Human,Seafolk' && /setting in your pack Test World/.test(body()), 'and Human and the pack’s Seafolk: ' + races.join());
  await click('#race-Seafolk');
  ok($('#raceSpread') && $('#racePick1') && $('#racePick2') && !$('#racePick3') && /\+2/.test($('label[for="racePick1"]').textContent), 'Seafolk: +2 and +1 to choose');
  await put('#raceSpread', '111'); await tick(60);
  ok($('#racePick3') && /\+1/.test($('label[for="racePick1"]').textContent), 'or +1 three times');
  const reef = (() => { const f2 = { charName: 'Rea', className: 'Fighter', race: 'Seafolk', subrace: 'Reef Seafolk', raceSpread: '21', racePick1: 'str', racePick2: 'dex', raceSkill1: 'History' };
    Object.entries(WASD.classData.Fighter.suggested).forEach(([k, v]) => { f2['score-' + k] = String(v); }); return WASD.newCharacter.build(f2); })();
  const reefLight = () => WASD.rules.derive(reef).spellcasting.spells.find((x) => x.name === 'Light');
  ok(reefLight() && WASD.rules.derive(reef).choices.some((g) => g.id === 'raceAbility-seafolk-reef-seafolk' && g.left === 1), 'its spell ability is a choice: ' + JSON.stringify(WASD.rules.derive(reef).choices.map((g) => g.id)));
  reef.choices = { ...(reef.choices || {}), 'raceAbility-seafolk-reef-seafolk': ['wis'] };
  ok(reefLight().uses === 'wis' || reefLight().abilityKey === 'wis', 'chosen: Wisdom: ' + JSON.stringify(reefLight()));
  ok($('#raceSkill1') && [...$('#raceSkill1').options].map((o) => o.value).filter(Boolean).join() === 'Athletics,History', 'its subrace picks a skill from its list: ' + ($('#raceSkill1') && [...$('#raceSkill1').options].map((o) => o.value).join()));
  await click('#wizard-cancel');
  // A Bard: only the setting's spells; the setting's weapons.
  const bard = mk('Bard', 1); WASD.addCharacter(bard); await go('#/card/spellcasting');
  await click('#change-spells');
  for (let i = 0; i < 3 && !document.querySelector('[data-spell-row]'); i++) await next();
  const listed = [...document.querySelectorAll('[data-spell-row]')].map((li) => li.dataset.spellFull);
  ok(listed.length > 0 && listed.every((n) => ['Vicious Mockery', 'Healing Word', 'Cure Wounds'].includes(n)), 'the Bard chooses only from its setting list: ' + listed.join());
  ok(document.querySelector('.spell-details p') && /\bspell\b/i.test([...document.querySelectorAll('.spell-details p')].map((x) => x.textContent).join(' ')), 'the free rules’ spell text keeps its words');
  ok(/Creations|Tricks/.test(heading() + body()) && !/\bSpells\b/.test(heading()), 'the setting’s words in the dialog: ' + heading());
  await click('#wizard-cancel');
  const ch = WASD.character;
  ok(ch.equipment.weaponProfs.includes('greatsword') && ch.equipment.weaponProfs.includes('name:test-pistol'), 'the setting’s weapons: ' + ch.equipment.weaponProfs.join());
  await go('#/card/equipment'); await click('#item-new'); await click('#itemKind-pack'); await put('#packItem', 'Test Pistol'); await next();
  await click('[id^="equip-test-pistol"]'); await tick();
  const shot = WASD.character.combat.attacks.find((a) => a.name === 'Test Pistol');
  ok(shot && !/Not proficient/.test(shot.note || '') && shot.toHit === 2 + WASD.character.abilities.find((a) => a.key === 'dex').mod, 'proficient with the pack’s pistol: ' + JSON.stringify(shot && { toHit: shot.toHit, note: shot.note }));
  // The words: on the page, in names read aloud and in announcements.
  await go('#/card/spellcasting');
  const btn = $('#change-spells');
  ok(/Creativity/.test(page()) && btn && /creations/i.test(btn.textContent) && !/spells/i.test(btn.textContent + (btn.getAttribute('aria-label') || '')), 'the card and its button: ' + (btn && btn.textContent));
  WASD.announce('Spells and cantrips.'); await tick(100);
  ok(/Creations and tricks/.test(status()), 'announcements: ' + status());
  // The dialog on the Content packs page.
  await go('#/content');
  ok(/Classes: Bard and Fighter of the free rules/.test(page()) && /Words: Creations, Tricks, Creativity/.test(page()), 'the pack says what its setting does');
  await click('#pack-setting-world');
  ok($('#set-class-bard').checked && !$('#set-class-wizard').checked, 'the dialog shows the ticks');
  await click('#set-class-wizard'); await next();
  ok(/Vicious Mockery/.test($('#set-spells-bard').value), 'the Bard’s list in the dialog'); await next(); await next();
  await click('#setWords'); await next(); await next();
  ok(K.list()[0].setting.classes.includes('Wizard') && !K.list()[0].setting.words && K.allowsClass('Wizard'), 'saved: Wizard offered, no setting words: ' + JSON.stringify(K.list()[0].setting));
  ok(!/Creativity/.test(page()), 'the usual words again');
  setPacks([SETTING_PACK, { ...SETTING_PACK, id: 'world2', name: 'Other World', races: [], items: [] }]); await go('#/content'); await click('#packs-open-all');
  ok(/Not used: the setting of Test World counts \(only one does\)/.test(page()), 'two settings: the page says which counts');
  // A limited use with a fixed die in a subclass that has its own table (healing dice that are d6s).
  const DICE = { class: 'Cleric', name: 'Domain of Dice', features: { 1: [{ name: 'Mender', summary: 'Dice.' }] }, columns: [{ label: 'Mending dice', values: { 1: 1, 2: 2, 3: 3 } }],
    resources: [{ name: 'Mending dice', from: 1, column: 'Mending dice', die: 'd6', recharge: 'long' }] };
  ok(!err({ subclasses: [DICE] }), 'a fixed die beside a table: ' + err({ subclasses: [DICE] }));
  ok(/no column called “d7”/.test(err({ subclasses: [{ ...DICE, resources: [{ ...DICE.resources[0], die: 'd7' }] }] })), 'a die that is neither a column nor a die size is refused');
  setPacks([{ id: 'dice', name: 'Dice', subclasses: [DICE] }]);
  const menderRaw = mk('Cleric', 2, 'Domain of Dice'); menderRaw.identity.subclass = 'Domain of Dice';
  const mender = WASD.rules.derive(menderRaw).combat.resources.find((x) => x.name === 'Mending dice');
  ok(mender && mender.max === 2 && /d6/.test(mender.note), 'two mending dice, each a d6: ' + JSON.stringify(mender));
  setPacks([]); await tick(100);
}

async function subclassPicks() {
  ok(/only 2 skills to choose 3/.test(sub({ pick: { skills: 3 }, skillsFrom: ['Arcana', 'History'] })) && /kind of tools/.test(sub({ pick: { tools: 1 }, toolKind: 'hats' }))
    && /don’t cast spells, so give the cantrips a spellcasting ability/.test(err({ subclasses: [{ ...TINKER, pick: { cantrips: 1 } }] })) && /one of/.test(sub({ skills: ['Juggling'] })), 'subclass picks are checked');
  const kept = K.check(fileOf({ subclasses: [LORE, GREEN, TINKER, { ...SUB, skillsFrom: ['Arcana'], toolKind: 'gaming', cantripClass: 'Druid' }] })).pack;
  const noBlurb = ({ blurb, ...x }) => x;
  ok(kept && JSON.stringify(kept.subclasses.slice(0, 3).map(noBlurb)) === JSON.stringify([LORE, GREEN, TINKER]) && !('skillsFrom' in kept.subclasses[3]) && !('toolKind' in kept.subclasses[3]) && !('cantripClass' in kept.subclasses[3]),
    'the fields are kept, and a list, kind or class without a pick is dropped');
  setPacks([{ id: 'picks', name: 'Picks', subclasses: kept.subclasses.slice(0, 3) }]); await tick(100);
  const key = (name) => K.subGroupKey(name === 'Test Tinker' ? 'Fighter' : 'Cleric', name);
  const lore = key('Domain of Lore Tests');
  ok(lore === 'sub-cleric--domain-of-lore-tests' && WASD.CHOICE_ORDER.indexOf(`${lore}-skills`) < WASD.CHOICE_ORDER.indexOf('expertise') && WASD.CHOICE_GROUPS[`${lore}-skills`].expertise, 'a group each, before Expertise');

  // Skills from a list, with expertise: one you already have can be chosen, and gets expertise.
  const cleric = (subclassPick, more) => { const f = { charName: 'Ola', className: 'Cleric', race: 'Human', subclassPick, ...more }; Object.entries(WASD.classData.Cleric.suggested).forEach(([k, v]) => { f['score-' + k] = String(v); }); return WASD.newCharacter.build(f); };
  let raw = cleric('Domain of Lore Tests', { [`choice-${lore}-skills`]: ['Religion', 'History', 'Arcana', 'Nature'], [`one-${lore}-languages`]: 'Elvish' });
  raw.proficiencies.skills.History = 'proficient';
  let d = WASD.rules.derive(raw);
  const g = d.choices.find((x) => x.id === `${lore}-skills`);
  const skill = (n) => d.skills.find((x) => x.name === n).proficiency;
  ok(g && g.allowed === 2 && g.options.map((o) => o.id).join() === 'Arcana,History,Nature' && !g.options.some((o) => o.why), 'Arcana, History or Nature; History is proficient but can be chosen: ' + JSON.stringify(g && g.options));
  ok(skill('History') === 'expertise' && skill('Arcana') === 'expertise' && skill('Nature') === 'none' && skill('Religion') === 'proficient', 'Religion isn’t on the list, two picks count, both get expertise');
  ok(d.languages.includes('Elvish') && d.choices.find((x) => x.id === `${lore}-languages`).left === 0, 'a language: ' + d.languages.join(', '));
  raw.choices.expertise = ['Arcana']; raw.identity.classes = null;
  ok(WASD.rules.derive(raw).skills.find((x) => x.name === 'Arcana').proficiency === 'expertise', 'expertise from elsewhere doesn’t drop the pick');

  // A cantrip from another class's list, cast with the class's ability.
  const green = key('Domain of Green Tests');
  raw = cleric('Domain of Green Tests', { [`one-${green}-skills`]: 'Survival', [`one-${green}-cantrips`]: 'Druidcraft' });
  d = WASD.rules.derive(raw);
  const dc = d.spellcasting.spells.find((x) => x.name === 'Druidcraft');
  ok(dc && d.skills.find((x) => x.name === 'Survival').proficiency === 'proficient', 'Druidcraft and Survival: ' + JSON.stringify(dc));
  raw.choices[`${green}-cantrips`] = ['Sacred Flame']; raw.choices[`${green}-skills`] = ['Arcana'];
  d = WASD.rules.derive(raw);
  ok(!d.spellcasting.spells.some((x) => x.name === 'Sacred Flame' && x.source === 'Domain of Green Tests') && d.skills.find((x) => x.name === 'Arcana').proficiency === 'none', 'a cleric cantrip and a skill off the list don’t count');

  // Given at the subclass's level: skills, tools, a language and a pick of artisan's tools.
  const tink = key('Test Tinker');
  raw = mk('Fighter', 2);
  ok(!WASD.rules.derive(raw).tools.includes('Disguise kit'), 'nothing before level 3');
  raw = mk('Fighter', 3, 'Test Tinker'); raw.choices = { [`${tink}-tools`]: ['Dice set', 'Smith’s tools'] };
  d = WASD.rules.derive(raw);
  const tg = d.choices.find((x) => x.id === `${tink}-tools`);
  ok(d.tools.includes('Disguise kit') && d.tools.includes('Smith’s tools') && !d.tools.includes('Dice set') && d.languages.includes('Sylvan') && d.skills.find((x) => x.name === 'Insight').proficiency === 'proficient', 'Fighter 3 Test Tinker: ' + d.tools.join(', '));
  ok(tg.name === 'Artisan’s tools (Test Tinker)' && tg.options.every((o) => WASD.TOOLS.artisan.includes(o.id)), 'artisan’s tools only');

  // Renaming the subclass or its class keeps the picks.
  raw = cleric('Domain of Lore Tests', { [`choice-${lore}-skills`]: ['Arcana', 'Nature'] }); raw.identity.name = 'Ola';
  WASD.addCharacter(raw);
  WASD.renameContent('subclasses', 'Domain of Lore Tests', 'Domain of Lore Checks', 'Cleric');
  ok(WASD.raw.identity.subclass === 'Domain of Lore Checks' && WASD.raw.choices['sub-cleric--domain-of-lore-checks-skills'].join() === 'Arcana,Nature' && !WASD.raw.choices[`${lore}-skills`], 'renaming the subclass moves its picks');
  WASD.raw.choices['sub-cleric--old-x-tools'] = ['Smith’s tools']; WASD.raw.choices['sub-clericx--y-tools'] = ['A'];
  WASD.renameContent('classes', 'Cleric', 'Priest');
  ok(WASD.raw.choices['sub-priest--domain-of-lore-checks-skills'] && WASD.raw.choices['sub-priest--old-x-tools'] && WASD.raw.choices['sub-clericx--y-tools'] && !WASD.raw.choices['sub-cleric--old-x-tools'], 'so does renaming the class, and only its own: ' + Object.keys(WASD.raw.choices).join());
  WASD.renameContent('classes', 'Priest', 'Cleric'); WASD.renameContent('subclasses', 'Domain of Lore Checks', 'Domain of Lore Tests', 'Cleric');

  // New character: the picks are on the Skills step, with what they allow.
  await go('#/'); await click('#new-character'); await put('#char-name-input', 'Ola'); await next();
  await click('#' + $('input[name=className][value=Cleric]').id); await click('#subclassPick-domain-of-lore-tests'); await next();
  await click('#' + $('input[name=race][value=Human]').id); await next();
  for (let i = 0; i < 3 && !/Skills/.test(heading()); i++) await next();
  ok(/Skills \(Domain of Lore Tests\)/.test(body()) && /Choose from Arcana, History or Nature\. You become proficient in them, and your proficiency bonus is doubled/.test(body()) && /Languages \(Domain of Lore Tests\)/.test(body()), heading() + ': ' + body().slice(-500));
  await click(`#choice-${lore}-skills-Arcana`); await click(`#choice-${lore}-skills-History`);
  ok($(`#choice-${lore}-skills-Nature`) && /2 of 2 chosen/.test(body()), 'two chosen');
  await click('#wizard-cancel');

  // Level Up to Fighter 3: the tool pick is on the Class choices step.
  WASD.addCharacter(mk('Fighter', 2)); await go('#/'); await click('#level-up-btn');
  await click('#subclassPick-test-tinker'); await next();
  for (let i = 0; i < 8 && !/Class choices/.test(heading()) && $('#wizard-dialog').open; i++) { if ($('#hp-method-average')) await click('#hp-method-average'); await next(); }
  ok(/Class choices/.test(heading()) && /Artisan’s tools \(Test Tinker\)/.test(body()), heading() + ': ' + body().slice(0, 300));
  await click('#wizard-cancel');

  // The form shows them, and saving without changes keeps the entry as it was.
  await go('#/content');
  for (let n = 0; n < 3; n++) {
    const before = JSON.stringify(K.list()[0].subclasses[n]);
    document.querySelectorAll('[data-action="pack-edit"][data-kind="subclasses"]')[n].click(); await tick();
    for (let i = 0; i < 10 && $('#wizard-dialog').open && !/Rules the app applies/.test(heading()); i++) await next();
    if (n === 0) ok($('#pick-skills').value === '2' && $('#sub-from-arcana').checked && !$('#sub-from-religion').checked && $('#skillExpertise').checked && $('#pick-languages').value === '1', 'the Rules step has them');
    if (n === 2) ok($('#sub-skill-insight').checked && $('#toolNames').value === 'Disguise kit' && $('#languageNames').value === 'Sylvan' && $('#toolKind').value === 'artisan', 'a Fighter’s');
    await next(); await next();
    if (n === 1) ok(/Spells/.test(heading()) && $('#pick-cantrips').value === '1' && $('#cantripClass').value === 'Druid', 'cantrips from the druid list, on the Spells step');
    if (n === 2) { ok(/Spellcasting/.test(heading()) && !$('#pick-cantrips'), heading()); await next(); ok(/Review/.test(heading()) && !$('#pick-cantrips'), 'a Fighter’s that doesn’t cast has no Spells step: ' + heading()); }
    for (let i = 0; i < 4 && $('#wizard-dialog').open; i++) await next();
    ok(JSON.stringify(K.list()[0].subclasses[n]) === before, `editing ${K.list()[0].subclasses[n].name} changes nothing${JSON.stringify(K.list()[0].subclasses[n]) === before ? '' : `: ${error()} ${before} / ${JSON.stringify(K.list()[0].subclasses[n])}`}`);
    if ($('#wizard-dialog').open) await click('#wizard-cancel');
  }
  document.querySelectorAll('[data-action="pack-edit"][data-kind="subclasses"]')[0].click(); await tick();
  for (let i = 0; i < 10 && !/Rules the app applies/.test(heading()); i++) await next();
  await click('#sub-from-arcana'); await click('#sub-from-history'); await next();
  ok(/Tick at least 2 skills/.test(error()) && focusId() === 'sub-from-acrobatics', 'one skill to choose 2 from: ' + error() + ' ' + focusId());
  await click('#sub-from-arcana'); await next(); await next(); await next();
  ok(/Review/.test(heading()) && /2 skills of the player’s choice from Nature and Arcana|2 skills of the player’s choice from Arcana and Nature/.test(body()) && /with expertise/.test(body()) && /1 language of the player’s choice/.test(body()), body().slice(-400));
  await click('#wizard-cancel');
  setPacks([]);
}

// Counters of twice the proficiency bonus, and counters used again by spending a spell slot or another counter (made up).
const AGAIN = { class: 'Cleric', name: 'Domain of Again Tests', features: { 1: [{ name: 'Spark Test', summary: 'Sparks.' }] }, resources: [
  { name: 'Test Sparks', from: 1, prof: 2, recharge: 'long' },
  { name: 'Test Flare', from: 1, uses: 1, recharge: 'long', again: { slot: 2 } },
  { name: 'Test Echo', from: 1, uses: 1, recharge: 'short', again: { counter: 'Test Sparks' } }] };
async function useAgain() {
  const uses = (more) => sub({ resources: [{ name: 'Zap', from: 1, uses: 1, recharge: 'long', ...more }] });
  ok(/spell slot level/.test(uses({ again: { slot: 0 } })) && /by spending itself/.test(uses({ again: { counter: 'zap' } })) && /can’t be read/.test(uses({ again: 2 })) && !uses({ prof: 2 }), 'how a counter is used again is checked');
  const kept = K.check(fileOf({ subclasses: [AGAIN] })).pack.subclasses[0].resources;
  ok(kept[0].prof === 2 && kept[1].again.slot === 2 && kept[2].again.counter === 'Test Sparks', 'twice the proficiency bonus and both kinds of again are kept: ' + JSON.stringify(kept));
  setPacks([{ id: 'again', name: 'Again pack', subclasses: [AGAIN] }]); await tick(100);
  const f = { charName: 'Uma', className: 'Cleric', race: 'Human', subclassPick: AGAIN.name };
  Object.entries(WASD.classData.Cleric.suggested).forEach(([k, v]) => { f['score-' + k] = String(v); });
  const raw = WASD.newCharacter.build(f);
  for (let l = 2; l <= 5; l++) WASD.gainLevel(raw, 'Cleric', AGAIN.name);
  ok(WASD.rules.derive(raw).combat.resources.find((x) => x.name === 'Test Sparks').max === 6, 'Cleric 5: proficiency bonus 3, so 6 sparks');
  WASD.addCharacter(raw); await go('#/card/combat');
  const res = (n) => WASD.character.combat.resources.find((x) => x.name === n);
  const flare = res('Test Flare'); const echo = res('Test Echo'); const sparks = res('Test Sparks');
  const again = (x) => $(`#res-again-${x.id}`);
  ok(again(flare) && again(flare).textContent === 'Use again' && again(flare).getAttribute('aria-label') === 'Use Test Flare again, spending a spell slot of level 2 or higher'
    && again(flare).getAttribute('aria-disabled') === 'true' && !$(`#res-again-${sparks.id}`), 'a Use again button, off while a use is left; none on a counter without it');
  ok(/Once spent, Use again spends a spell slot of level 2 or higher\./.test(again(flare).closest('li').textContent), 'the row says how in words');
  const before = status(); await click(`#res-again-${flare.id}`); ok(status() === before, 'off: the click does nothing');
  await click(`#res-use-${flare.id}`); ok(again(flare).getAttribute('aria-disabled') === null, 'spent: Use again is on');
  await click(`#res-again-${flare.id}`);
  const slot = (n) => WASD.character.spellcasting.slots.find((x) => x.level === n);
  ok(/^Used Test Flare again, spending a level 2 spell slot\. 2 of 3 level 2 spell slots left\.$/.test(status()) && slot(2).used === 1 && slot(1).used === 0 && res('Test Flare').left === 0, 'the lowest slot of level 2 or higher: ' + status());
  WASD.updateCharacter((r) => { [2, 3].forEach((n) => { WASD.spellSlots.rawSlot(r, n).used = slot(n).total; }); });
  await tick();
  ok(again(flare).getAttribute('aria-disabled') === 'true' && slot(1).used === 0, 'only 1st-level slots left: off');
  WASD.actions['res-again'](again(flare)); await tick(); ok(/^No spell slots of level 2 or higher left\./.test(status()) && slot(1).used === 0, 'a 1st-level slot isn’t enough: ' + status());
  await click(`#res-use-${echo.id}`); await click(`#res-again-${echo.id}`);
  ok(/^Used Test Echo again, spending a use of Test Sparks\. 5 of 6 Test Sparks left\.$/.test(status()) && res('Test Sparks').left === 5 && res('Test Echo').left === 0, `${status()} ${res('Test Sparks').left} ${res('Test Echo').left}`);
  WASD.updateCharacter((r) => { r.combat.resourcesUsed[sparks.id] = 6; }); await tick();
  ok(again(echo).getAttribute('aria-disabled') === 'true', 'no sparks left: off');
  WASD.actions['res-again'](again(echo)); await tick(); ok(/^No Test Sparks left to spend\.$/.test(status()), status());

  // The form: twice the proficiency bonus, and Once spent… with the slot levels and the other counters.
  await go('#/content');
  document.querySelector('[data-action="pack-edit"][data-kind="subclasses"]').click(); await tick();
  for (let i = 0; i < 5 && !/Rules the app applies/.test(heading()); i++) await next();
  ok($('#uses1-count').value === 'prof2' && $('#uses2-again').value === 'slot:2' && $('#uses3-again').value === 'counter:Test Sparks' && $('#uses1-again').value === ''
    && [...$('#uses1-again').options].map((o) => o.textContent).includes('a use of Test Echo') && [...$('#uses1-again').options].length === 12, 'the form shows the saved counters: ' + [...$('#uses1-again').options].map((o) => o.textContent).join(' | '));
  ok(/Twice your proficiency bonus/.test($('#uses1-count').selectedOptions[0].textContent) && $('label[for=uses2-again]').textContent === 'Once spent, use it again by spending', 'labelled fields');
  await put('#uses1-name', 'Test Embers'); await next();
  ok(/isn’t another limited use here/.test(error()) && focusId() === 'uses3-again', 'a renamed counter: ' + error());
  await put('#uses1-name', 'Test Sparks');
  for (let i = 0; i < 4 && !/Review/.test(heading()); i++) await next();
  ok(/Test Flare \(uses on the Combat card, used again by spending a spell slot of level 2 or higher\)/.test(body()) && /Test Echo \(uses on the Combat card, used again by spending a use of Test Sparks\)/.test(body()), 'review: ' + body().slice(-300));
  await next();
  ok(JSON.stringify(K.list()[0].subclasses[0].resources) === JSON.stringify(kept), 'saved again unchanged: ' + JSON.stringify(K.list()[0].subclasses[0].resources));
  setPacks([]);
}

async function reopened(value) {
  localStorage.setItem('wasd.packs.v1', value);
  const i = document.createElement('iframe'); i.src = location.href.split(/[?#]/)[0]; document.body.appendChild(i);
  for (let n = 0; n < 60 && !(i.contentWindow.WASD && i.contentWindow.WASD.renderHeader); n++) await tick(100);
  const W = i.contentWindow.WASD;
  const res = { n: W.packs.list().length, bad: W.packs.unreadableCount(), saves: W.packs.change(() => {}), kept: localStorage.getItem('wasd.packs.v1') };
  i.remove();
  return res;
}
async function savedPacks() {
  const a = await reopened(JSON.stringify({ version: 1, packs: [{ id: 'x', name: 'Good', subclasses: [SUB] }, { id: 'y', name: 'Bad', subclasses: [{ class: 'Cleric', name: 'Z', critOn: { level: 0, roll: 19 } }] }] }));
  ok(a.n === 1 && a.bad === 1 && a.saves && /"Bad"/.test(a.kept), 'a saved pack that can’t be read is kept as it was');
  const b = await reopened('{oops'); ok(b.n === 0 && b.saves, 'damaged storage doesn’t break the app');
  localStorage.removeItem('wasd.packs.v1');
}

if (window === window.top) {
  (async () => {
    WASD.resetCharacter(); WASD.hub.resetOrder(); await tick();
    for (const part of [checkingFiles, subclassForm, spellForm, levelUp, editing, changeSubclass, newCharacters, namesAndFiles, fiend, subclassPicks, useAgain, moreRules, companions, bonusesAndExtras, smallGaps, rulings, packsInFiles, longLists, customConditions, campaignSetting, savedPacks]) {
      try { await part(); } catch (e) { log('EXCEPTION', part.name, e.stack); if ($('#wizard-dialog').open) $('#wizard-cancel').click(); }
    }
    const pre = document.createElement('pre'); pre.id = 'test-out'; pre.textContent = out.join('\n'); document.body.appendChild(pre);
  })();
}
