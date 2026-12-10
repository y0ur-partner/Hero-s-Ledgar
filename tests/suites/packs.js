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
  ok(/the class is missing/.test(sub({ class: 3 })) && !sub({ class: 'Artificer' }), 'a subclass names its class; one the app doesn’t know can be a pack class (js/pack-classes.js)');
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
  ok(heading() === 'Step 1 of 5: Name and class' && $('#packName').value === 'My pack', 'the form: ' + heading());
  await next(); ok(/Choose a class/.test(error()) && focusId() === 'className', 'a class is needed');
  await put('#className', 'Bard');
  ok(heading() === 'Step 1 of 6: Name and class', 'Bards cast, so there is a Spells step');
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

  await click('#always-add'); await put('#always1-names', 'bless, Cure Woundz'); await next();
  ok(/“Cure Woundz” isn’t a spell/.test(error()) && focusId() === 'always1-names', 'a misspelled spell: ' + error());
  await put('#always1-names', 'bless, Shield of Faith'); await put('#spellList', 'fireball'); await next();
  ok(/Step 6 of 6: Review/.test(heading()) && /medium armor and martial weapons; critical hits on 19 to 20 from level 3/.test(body()) && /2 always prepared spells; 1 more spell/.test(body()), 'review: ' + body());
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
  ok(/^Step 1 of \d+: Subclass/.test(heading()) && !!$('#other-class'), 'Bard 2 to 3 starts with the subclass, with a way to another class');
  await next(); ok(/Choose a subclass/.test(error()) && focusId() === 'subclassPick-college-of-lore', 'nothing is chosen for you');
  ok(/From the free rules/.test(body()) && /From your pack My pack. Bards who check things/.test(body()), 'each says where it comes from');
  await click('#other-class'); ok(/Step 1 of \d+: Class/.test(heading()) && /Bard College \(your choice\)/.test(body()), 'Choose another class opens the Class step: ' + heading());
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
  for (let i = 0; i < 5; i++) await next();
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
async function subclassPicks() {
  ok(/only 2 skills to choose 3/.test(sub({ pick: { skills: 3 }, skillsFrom: ['Arcana', 'History'] })) && /kind of tools/.test(sub({ pick: { tools: 1 }, toolKind: 'hats' }))
    && /don’t cast spells, so leave out the cantrips/.test(err({ subclasses: [{ ...TINKER, pick: { cantrips: 1 } }] })) && /one of/.test(sub({ skills: ['Juggling'] })), 'subclass picks are checked');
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
    await next();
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
  await click('#sub-from-arcana'); await next(); await next();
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
    for (const part of [checkingFiles, subclassForm, spellForm, levelUp, editing, changeSubclass, newCharacters, namesAndFiles, fiend, subclassPicks, useAgain, savedPacks]) {
      try { await part(); } catch (e) { log('EXCEPTION', part.name, e.stack); if ($('#wizard-dialog').open) $('#wizard-cancel').click(); }
    }
    const pre = document.createElement('pre'); pre.id = 'test-out'; pre.textContent = out.join('\n'); document.body.appendChild(pre);
  })();
}
