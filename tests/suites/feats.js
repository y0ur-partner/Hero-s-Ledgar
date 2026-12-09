// Feats suite: feats, backgrounds and items in content packs: the forms, Level Up, Add a feat, what the app
// applies, and what happens without the pack. Everything here is made up for the tests (no rulebook text).
// Expected numbers are worked out by hand from the SRD 5.1 (2014 rules).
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
const C = () => WASD.character.combat;
const score = (k) => WASD.character.abilities.find((a) => a.key === k);
const skill = (n) => WASD.character.skills.find((s) => s.name === n);
const res = (n) => C().resources.find((x) => x.name === n);
const group = (id) => WASD.character.choices.find((g) => g.id === id);
function mk(className, level) {
  const f = { charName: 'Tess', className, race: 'Human' };
  Object.entries(WASD.classData[className].suggested).forEach(([k, v]) => { f['score-' + k] = String(v); });
  const raw = WASD.newCharacter.build(f);
  for (let l = 2; l <= level; l++) { WASD.gainLevel(raw, className); raw.features.push(...WASD.featuresAt(className, l, raw.identity.subclass)); }
  return raw;
}
const FEAT = { name: 'Tested', summary: 'You are tested.' };
const BG = { name: 'Tester', skills: ['Arcana'] };
const ITEM = { name: 'Test Rod', kind: 'accessory' };
const fileOf = (more) => JSON.stringify({ format: 'heros-ledger-pack', version: 1, id: 'test-pack', name: 'Filed', ...more });
const err = (more) => K.check(fileOf(more)).error || '';
const feat = (more) => err({ feats: [{ ...FEAT, ...more }] });
const bg = (more) => err({ backgrounds: [{ ...BG, ...more }] });
const it = (more) => err({ items: [{ ...ITEM, ...more }] });
const setPacks = (list) => K.change((p) => { p.length = 0; p.push(...list.map((x) => ({ on: true, ...J(x) }))); });

async function checkingFiles() {
  ok(!feat({}) && !bg({}) && !it({}), 'the smallest feat, background and item pass');
  ok(/text is missing/.test(feat({ summary: '' })) && /isn’t allowed/.test(feat({ summary: '<i>' })) && /one of/.test(feat({ skills: ['Juggling'] })) && /1 to 2/.test(feat({ raise: { from: ['str'], by: 3 } })) && /choose which/.test(feat({ raise: { from: [], by: 1 } })), 'feats are checked');
  ok(/one of/.test(feat({ modifiers: [{ stat: 'luck', value: 1 }] })) && /-20 to 20/.test(feat({ modifiers: [{ stat: 'ac', value: 99 }] })) && /more or less than 0/.test(feat({ modifiers: [{ stat: 'ac', value: 0 }] })) && /can’t be set/.test(feat({ modifiers: [{ stat: 'ac', set: 20 }] })), 'so are bonuses');
  ok(/spellcasting ability/.test(feat({ spells: ['Bless'] })) && /1 to 10/.test(feat({ pick: { skills: 99 } })) && /can’t be read/.test(feat({ pick: 'x' })), 'spells need an ability, and picks a number');
  ok(/one of/.test(bg({ skills: ['x'] })) && /text is missing/.test(bg({ feature: { name: 'A' } })) && /how many/.test(bg({ consumables: [{ name: 'A', qty: 0 }] })) && /gold/.test(bg({ gold: -5 })), 'backgrounds are checked');
  ok(/kind of item/.test(it({ kind: 'spaceship' })) && /based on/.test(it({ kind: 'weapon', base: 'laser' })) && /look like/.test(it({ kind: 'weapon', stats: { cat: 'simple', kind: 'melee', dice: '9', type: 'fire', props: [] } })) && /10 to 25/.test(it({ kind: 'armor', stats: { cat: 'light', base: 99 } })) && /1 to 99/.test(it({ charges: { max: 0, recharge: 'long' } })) && /weight/.test(it({ weight: 'x' })), 'items are checked');
  const odd = K.check(fileOf({ feats: [{ ...FEAT, evil: 1 }], backgrounds: [{ ...BG, evil: 1 }], items: [{ ...ITEM, evil: 1, modifiers: [{ stat: 'ac', value: 1, evil: 1 }] }] })).pack;
  ok(!/evil/.test(JSON.stringify(odd)), 'only known fields are kept');
  ok(['constructor', '__proto__', 'toString'].every((n) => WASD.featData(n) === null && WASD.backgroundData(n) === null), 'names like “constructor” are no feats');
}

async function featForm() {
  await go('#/content');
  ok(['subclass', 'spell', 'feat', 'background', 'item'].every((k) => $(`#pack-new-${k}`)), 'the page has a button for each kind');
  await click('#pack-new-feat');
  ok(heading() === 'Step 1 of 5: Name and text', heading());
  await next(); ok(/Enter a name/.test(error()) && focusId() === 'entryName', 'a name is needed');
  await put('#entryName', 'grappler'); await next(); ok(/already in the free rules/.test(error()), 'Grappler is taken');
  await put('#entryName', 'Careful Tester'); await next(); ok(/Write what the feat does/.test(error()) && focusId() === 'featText', 'and its text');
  await put('#featText', 'You test with care.\nTwice.'); await put('#needsAbility', 'con'); await put('#needsScore', 'x'); await next(); ok(/1 to 30/.test(error()) && focusId() === 'needsScore', 'the score it needs is checked');
  await put('#needsScore', '13'); await put('#needsText', 'A steady hand'); await next();
  ok(/Scores and bonuses/.test(heading()), heading());
  await put('#raiseBy', '1'); await next(); ok(/Check which ability/.test(error()), 'a raised score needs at least one ability');
  await click('#raise-dex'); await click('#raise-con'); await click('#raiseSave');
  await click('#bonus-add'); await put('#bonus1-stat', 'initiative'); await put('#bonus1-value', '5'); await click('#bonus-add'); await put('#bonus2-stat', 'hpPerLevel'); await put('#bonus2-value', '2'); await next();
  ok(/Proficiencies/.test(heading()), heading());
  await click('#prof-skill-arcana'); await put('#toolNames', 'Test kit'); await put('#languageNames', 'Testish'); await put('#pick-skills', '1'); await next();
  ok(/Uses and spells/.test(heading()), heading());
  await click('#uses-add'); await put('#uses1-name', 'Retest'); await put('#uses1-count', '3');
  await put('#featSpells', 'misty step, Nowhere'); await next(); ok(/“Nowhere” isn’t a spell/.test(error()) && focusId() === 'featSpells', 'spells have to exist');
  await put('#featSpells', 'misty step'); await put('#pick-cantrips', '1'); await next(); ok(/Choose the ability/.test(error()) && focusId() === 'spellAbility', 'and need an ability');
  await put('#spellAbility', 'int'); await next();
  ok(/Step 5 of 5: Review/.test(heading()) && /Constitution 13; A steady hand/.test(body())
    && /\+1 Dexterity or Constitution \(to 20 at most\), and proficiency in that ability’s saving throws; \+5 initiative; \+2 hit points per level; proficiency in Arcana; proficiency with Test kit; the language Testish; 1 skill of your choice; 1 cantrip of your choice; Retest \(uses on the Combat card\); the spell Misty Step/.test(body()), 'review: ' + body());
  await next();
  ok(status() === 'Careful Tester saved in My pack.' && focusId() === 'pack-new-feat' && /1 feat/.test(page()) && /The app adds: \+1 Dexterity/.test(page()), 'saved: ' + status());
  ok(WASD.featData('Careful Tester').pack === 'My pack' && K.list()[0].feats[0].spells.join() === 'Misty Step', 'it is a feat in the app now');
}

async function levelUp() {
  // Human Fighter 3: Str 16, Dex 14, Con 15 (+2), Int 9 (−1). Level 4 is an Ability Score Improvement.
  WASD.addCharacter(mk('Fighter', 3)); await go('#/');
  const hp = C().hp.max; const initiative = C().initiative; const conSave = score('con').save;
  await click('#level-up-btn'); await click('#hp-method-average'); await next();
  for (let i = 0; i < 3 && !$('#asi-mode-feat') && !$('input[value=feat]'); i++) await next();
  await click('#' + $('input[value=feat]').id);
  ok([...$('#featName').options].map((o) => o.textContent.trim()).join('|') === 'Choose|Careful Tester|Grappler', 'the feat list has the SRD’s and the pack’s');
  await put('#featName', 'Careful Tester');
  ok(/prerequisite: Constitution 13 or higher; A steady hand/.test(body()) && /From your pack My pack/.test(body()) && !!$('#featAbility'), 'it says what the feat does, and asks which score');
  await next(); ok(/Choose the ability/.test(error()) && focusId() === 'featAbility', 'the score has to be chosen');
  await put('#featAbility', 'con');
  for (let i = 0; i < 5 && !/Class choices/.test(heading()); i++) await next();
  ok(/Class choices/.test(heading()) && !!$('[name="one-featSkills"]') && !!$('[data-pick="choice-featCantrips"]'), 'the feat’s picks: ' + heading());
  ok(!$('[name="one-featSkills"][value="Arcana"]:not([disabled])'), 'Arcana comes with the feat, so it can’t be picked again');
  await next(); ok(/Choose/.test(error()), 'the picks are needed');
  await click('#' + $('[name="one-featSkills"][value="Stealth"]').id); await click('#choice-featCantrips-fire-bolt');
  // d10 average 6 + Con 2 = 8; Con 16 gives 1 for each of 4 levels, the feat 2 for each: 8 + 4 + 8 = 20.
  for (let i = 0; i < 6 && !/Review|Confirm/.test(heading()); i++) await next();
  ok(new RegExp(`${hp} → ${hp + 20} `).test(body()) && /Feat: Careful Tester \(Constitution 15 → 16\)/.test(body()), 'review: ' + body().slice(0, 500));
  await next(); await tick(150);
  ok(WASD.character.identity.level === 4 && C().hp.max === hp + 20 && C().hp.current === hp + 20 && WASD.raw.combat.hp.max === hp + 8, `HP ${hp} to ${C().hp.max} (${WASD.raw.combat.hp.max} without the feat)`);
  ok(score('con').score === 16 && WASD.raw.abilityScores.con === 15 && C().initiative === initiative + 5 && score('con').save === conSave + 1, 'Con 16, initiative +5, Con save one higher (Fighters already have that proficiency)');
  // Proficiency +2; Int 9 is −1, Dex 14 is +2.
  ok(skill('Arcana').bonus === 1 && skill('Stealth').bonus === 4 && WASD.character.tools.includes('Test kit') && WASD.character.languages.includes('Testish') && res('Retest').max === 3, 'skills, tool, language and uses');
  const sc = WASD.character.spellcasting;
  ok(sc && !sc.classCasts && sc.spells.map((s) => s.name).sort().join() === 'Fire Bolt,Misty Step' && sc.spells.every((s) => s.saveDC === 9 && s.attackBonus === 1), 'a Fighter with two spells: DC 8 + 2 − 1 = 9');
}

async function featSpells() {
  await go('#/card/spellcasting');
  ok(/Misty Step/.test(page()) && /Once per long rest, no slot/.test(page()), 'the Spellcasting card lists them');
  await click('#cast-misty-step-feat');
  if ($('#wizard-dialog').open) await next();
  await tick(100);
  ok(/Misty Step/.test(status()) && WASD.character.spellcasting.spells.find((s) => s.name === 'Misty Step').limit.used, 'cast: ' + status());
  await go('#/card/combat'); await click('#long-rest'); if ($('#confirm-dialog').open) await click('#confirm-yes'); await tick(120);
  ok(!WASD.character.spellcasting.spells.find((s) => s.name === 'Misty Step').limit.used, 'back after a long rest');
  // A caster who also knows the spell keeps both: the class's own uses slots.
  const raw = mk('Wizard', 5); WASD.addFeat(raw, 'Careful Tester', 'Feat', 'dex');
  raw.spellcasting.spells.push({ name: 'Misty Step', level: 2, prepared: true });
  const d = WASD.rules.derive(raw);
  ok(d.spellcasting.spells.filter((s) => s.name === 'Misty Step').map((s) => s.key).sort().join() === 'misty-step,misty-step-feat', 'a Wizard who knows misty step has it twice');
}

async function featsTab() {
  await go('#/card/features');
  const tab = [...document.querySelectorAll('#view-card [role=tab]')].find((t) => /Feats/.test(t.textContent)); tab.click(); await tick();
  ok(/Careful Tester Feat \(level 4\) From your pack My pack You test with care\. Twice\. You raised Constitution\. Added for you: /.test(page()), 'the Feats tab: ' + (page().match(/Careful Tester.{0,200}/) || [''])[0]);
  await click('#feat-add'); ok([...$('#featName').options].find((o) => o.value === 'Careful Tester').disabled && /already taken/.test($('#featName').textContent), 'a feat can’t be taken twice');
  await next(); ok(/Choose a feat/.test(error()), 'one has to be chosen');
  await put('#featName', 'Grappler'); await next();
  ok(status() === 'Grappler added.' && WASD.character.feats.length === 2 && focusId() === 'feat-add', 'Add a feat: ' + status());
  const hp = C().hp.max;
  await click('#feat-remove-0'); ok(/loses this feat/.test($('#confirm-message').textContent), 'Remove asks first'); await click('#confirm-no'); ok(WASD.character.feats.length === 2 && /was not removed/.test(status()), 'Cancel keeps it');
  await click('#feat-remove-0'); await click('#confirm-yes'); await tick(120);
  ok(WASD.character.feats.length === 1 && C().hp.max === hp - 12 && C().hp.current <= C().hp.max && score('con').score === 15 && !res('Retest') && !WASD.character.spellcasting && skill('Stealth').proficiency === 'none' && new RegExp(`Max HP ${hp - 12}\\.`).test(status()), 'removed with everything it gave: ' + status());
  // Added again outside Level Up: it asks for its picks, and the hit points are back.
  await click('#feat-add'); await put('#featName', 'Careful Tester'); await put('#featAbility', 'con'); await next();
  ok(/Step 2 of 2: Choices/.test(heading()), heading());
  if (!$('[name="one-featSkills"]:checked')) await click('#' + $('[name="one-featSkills"][value="Stealth"]').id);
  if (!$('[data-pick="choice-featCantrips"]:checked')) await click('#choice-featCantrips-fire-bolt');
  await next(); ok(C().hp.max === hp && /Careful Tester added\. Max HP/.test(status()), 'added again: ' + status() + error());
  // 20 is the limit for a raised score.
  const raw = mk('Fighter', 1); raw.abilityScores.con = 20; WASD.addFeat(raw, 'Careful Tester', 'Feat', 'con');
  ok(WASD.rules.derive(raw).abilities.find((a) => a.key === 'con').score === 20, 'a score of 20 stays 20');
  raw.abilityScores.con = 10; ok(/needs Constitution 13/.test(WASD.whyNotFeat({ ...WASD.rules.derive(mk('Fighter', 1)), abilities: WASD.rules.derive(raw).abilities.map((a) => ({ ...a, score: a.key === 'con' ? 10 : a.score })), feats: [] }, 'Careful Tester')), 'a score that is too low says so');
}

async function packOffAndEdit() {
  const hp = C().hp.max;
  await go('#/content'); await click('[data-action="pack-toggle"]');
  ok(/My pack is off\. Tess uses it\./.test(status()) && C().hp.max === hp - 12 && WASD.character.feats.find((x) => x.name === 'Careful Tester').missing, 'pack off: ' + status());
  await go('#/card/features'); ok(/Careful Tester isn’t in a content pack that is on/.test(page()), 'the Features card says so');
  ok(!WASD.checkImport(JSON.stringify({ app: "Hero's Ledger", format: 2, character: WASD.raw, history: [] })).error, 'the character still exports and imports');
  await go('#/content'); await click('[data-action="pack-toggle"]'); ok(C().hp.max === hp, 'pack on: back to ' + hp);
  await click('[data-action="pack-edit"][data-kind="feats"]');
  ok($('#entryName').value === 'Careful Tester' && $('#needsScore').value === '13', 'Edit starts with what was saved');
  await put('#entryName', 'Very Careful Tester'); await next(); ok($('#raiseBy').value === '1' && $('#raise-con').checked && $('#raiseSave').checked && $('#bonus2-value').value === '2', 'bonuses too');
  await put('#bonus2-value', '1'); await next(); ok($('#prof-skill-arcana').checked && $('#pick-skills').value === '1', 'proficiencies too'); await next(); ok($('#uses1-count').value === '3' && $('#featSpells').value === 'Misty Step' && $('#pick-cantrips').value === '1', 'uses and spells too'); await next(); await next();
  ok(WASD.raw.feats.some((x) => x.name === 'Very Careful Tester') && C().hp.max === hp - 4 && !WASD.character.feats.some((x) => x.missing), 'the new name and bonus reach the character: ' + status());
}

async function backgrounds() {
  await click('#pack-new-background'); ok(/Step 1 of 4: Name and proficiencies/.test(heading()) && $('#packId').value === K.list()[0].id, 'the same pack is suggested');
  await put('#entryName', 'Acolyte'); await next(); ok(/already in the free rules/.test(error()), 'Acolyte is taken');
  await put('#entryName', 'Examiner'); await put('#blurb', 'You gave exams.'); await click('#prof-skill-arcana'); await click('#prof-skill-insight'); await put('#toolNames', 'Test kit'); await put('#pick-languages', '1'); await put('#pick-artisan', '1'); await next();
  await put('#featureText', 'Pupils fear you.'); await next(); ok(/Give the feature a name/.test(error()), 'a feature needs a name'); await put('#featureName', 'Feared');
  await put('#gear', 'Ink x2, Red pen, Red pen'); await put('#gold', '7'); await next(); await put('#table-personality', 'I check everything.'); await next();
  ok(/Arcana and Insight/.test(body()) && /Ink ×2|Red pen, Red pen, Ink ×2, 7 gp/.test(body()), 'review: ' + body()); await next();
  ok(/Examiner saved in My pack/.test(status()) && /Skills: Arcana and Insight · Feature: Feared/.test(page()), status());

  // New character with it: 10 gp + 7.
  await go('#/'); await click('#new-character'); await put('#char-name-input', 'Exa'); await next(); await click('#' + $('input[name=className][value=Fighter]').id); await next();
  await click('#' + $('input[name=race][value=Human]').id); await next();
  for (let i = 0; i < 2 && !$('#background'); i++) await next();
  await put('#background', 'Examiner');
  ok(/You gave exams\. Skills: Arcana and Insight\. Tools: Test kit\. 1 language and 1 kind of artisan’s tools of your choice/.test(body()) && /From your pack My pack/.test(body()), 'the Skills step says what it gives: ' + (body().match(/Examiner:.{0,260}/) || [''])[0]);
  ok(!$('#classSkills-insight'), 'its skills are left out of the class list'); await click('#wizard-cancel');
  const f = { charName: 'Exa', className: 'Fighter', race: 'Human', background: 'Examiner' };
  Object.entries(WASD.classData.Fighter.suggested).forEach(([k, v]) => { f['score-' + k] = String(v); });
  WASD.addCharacter(WASD.newCharacter.build(f)); await tick(100);
  const items = WASD.raw.equipment.items.filter((i) => /^bg-/.test(i.id));
  ok(items.map((i) => `${i.name} ${i.qty}`).join() === 'Red pen 1,Red pen 1,Ink 2' && new Set(items.map((i) => i.id)).size === 3 && WASD.raw.equipment.coins.gp === 17, 'gear and 17 gp: ' + items.map((i) => i.id).join());
  ok(skill('Arcana').proficiency === 'proficient' && WASD.character.tools.includes('Test kit') && group('backgroundLanguages').allowed === 1 && group('backgroundArtisan').allowed === 1 && WASD.character.features.some((x) => x.name === 'Feared' && x.pack === 'My pack'), 'skills, tool, picks and feature');

  await go('#/card/identity'); await click('#edit-details'); await click('#roll-traits');
  ok($('#detail-personality').value === 'I check everything.' && !/undefined/.test($('#detail-ideal').value), 'Roll traits uses the one table it has');
  await put('#detail-background', 'ACOLYTE'); await next(); ok(WASD.raw.identity.background === 'Acolyte' && !WASD.raw.identity.backgroundPack && skill('Religion').proficiency === 'proficient', 'a typed name becomes the real one');
  await click('#edit-details'); await put('#detail-background', 'examiner'); await next(); ok(WASD.raw.identity.background === 'Examiner' && WASD.raw.identity.backgroundPack === true, 'and one from a pack');
  // Renamed in the pack, then the pack is off.
  await go('#/content'); await click('[data-action="pack-edit"][data-kind="backgrounds"]'); ok($('#prof-skill-insight').checked && $('#pick-artisan').value === '1', 'Edit starts with what was saved'); await put('#entryName', 'Head Examiner'); await next();
  ok($('#gear').value === 'Red pen, Red pen, Ink x2' && $('#gold').value === '7', 'gear too'); await next(); ok($('#table-personality').value === 'I check everything.', 'and the tables'); await next(); await next();
  ok(WASD.raw.identity.background === 'Head Examiner' && WASD.character.features.some((x) => x.name === 'Feared'), 'a new name follows to the character');
  await click('[data-action="pack-toggle"]'); await go('#/card/identity');
  ok(WASD.character.identity.backgroundMissing && skill('Arcana').proficiency === 'none' && /Head Examiner isn’t in a content pack that is on/.test(page()), 'without the pack it is only a name, and the Identity card says so');
  await click('#edit-details'); await next(); ok(WASD.raw.identity.backgroundPack === true, 'saving other details doesn’t forget that');
  await go('#/content'); await click('[data-action="pack-toggle"]'); ok(!WASD.character.identity.backgroundMissing, 'and back');
}

async function packItems() {
  await click('#pack-new-item'); await next(); ok(/Enter a name/.test(error()), 'an item needs a name'); await put('#entryName', 'Longsword'); await next(); ok(/already in the free rules/.test(error()), 'not an SRD name');
  await put('#entryName', 'Exam Sword'); await next(); ok(/Choose a weapon/.test(error()), 'and a kind'); await put('#weaponId', 'longsword'); await next();
  ok(/Bonuses and magic/.test(heading()) && !$('#itemName'), heading()); await put('#plus', '2'); await click('#attunement'); await put('#itemText', 'It marks in red.'); await next();
  ok(/Longsword\. 1d8 slashing\. Martial melee weapon\. Versatile \(1d10\)\. \+2 to hit, \+2 damage, needs attunement\./.test(body()), 'review: ' + body()); await next();
  ok(/Exam Sword saved in My pack/.test(status()) && K.items().length === 1, status());
  await go('#/card/equipment'); await click('#item-new'); await click('#itemKind-pack'); await next(); ok(/Choose an item/.test(error()) && focusId() === 'packItem', 'From your content packs');
  await put('#packItem', 'Exam Sword'); ok(/It marks in red/.test(body()) && /From your pack My pack/.test(body()), 'it says what it is'); await next();
  await click('#equip-exam-sword'); await click('#attune-exam-sword');
  const a = C().attacks.find((x) => x.id === 'exam-sword');
  ok(a.toHit === 7 && a.damage[0].bonus === 5, 'Fighter 1: 3 + 2 + 2 = +7, 1d8+5');
  await go('#/content'); await click('[data-action="pack-remove"][data-kind="items"]'); ok(/keep their own copy/.test($('#confirm-message').textContent), 'Delete says characters keep theirs'); await click('#confirm-yes'); await tick(120);
  ok(C().attacks.find((x) => x.id === 'exam-sword').toHit === 7 && !K.items().length, 'and they do');
}

async function namesAndFiles() {
  setPacks([{ id: 'a', name: 'A', feats: [FEAT, { ...FEAT, name: 'Lost', spells: ['Nowhere Spell'], spellAbility: 'wis' }], backgrounds: [BG], items: [ITEM] }, { id: 'b', name: 'B', feats: [{ ...FEAT, name: 'TESTED' }, { ...FEAT, name: 'grappler' }], backgrounds: [BG], items: [ITEM] }]);
  await go('#/content');
  ok((page().match(/Not used: this name is already in the pack A/g) || []).length === 3 && (page().match(/Not used: this name is already in the free rules/g) || []).length === 1 && /Spell not found: Nowhere Spell/.test(page()), 'the first pack wins a name, and a missing spell is named');
  ok(Object.keys(WASD.FEATS).sort().join() === 'Grappler,Lost,Tested' && !WASD.FEATS.Grappler.pack && K.items().length === 1, 'what is in use');
  const everything = K.check(fileOf({
    feats: [{ ...FEAT, prerequisite: { str: 13, dex: 13 }, raise: { from: ['str'], by: 2, save: true }, modifiers: [{ stat: 'str', set: 19 }, { stat: 'speed', value: 10 }], armorProf: ['heavy'], weaponProf: ['martial'], skills: ['Arcana'], saves: ['wis'], tools: ['A'], languages: ['B'], pick: { skills: 1, expertise: 1, tools: 1, languages: 1, cantrips: 1, spells: 1 }, resources: [{ name: 'U', uses: 12, recharge: 'long' }], spells: ['Bless'], spellAbility: 'wis', spellSlots: true }],
    backgrounds: [{ ...BG, blurb: 'b', tools: ['A'], languages: ['B'], pick: { languages: 2, gaming: 1, instruments: 1 }, feature: { name: 'F', summary: 'f' }, equipment: ['E'], consumables: [{ name: 'C', qty: 3 }], gold: 5, characteristics: { ideal: ['i'] } }],
    items: [{ ...ITEM, text: 't', modifiers: [{ stat: 'ac', value: 1 }], attunement: true, charges: { max: 3, recharge: 'none' }, weight: 0.5 }, { name: 'W', kind: 'weapon', stats: { cat: 'simple', kind: 'ranged', dice: '1d6', type: 'fire', props: ['light'], range: '30/60' }, extra: [{ dice: '1d4', type: 'cold' }] }, { name: 'G', kind: 'gear', consumable: true }],
  })).pack;
  ok(everything && JSON.stringify(K.check(JSON.stringify(K.fileOf(everything))).pack) === JSON.stringify(everything), 'a pack with everything exports and imports unchanged');
  // Editing without changing anything keeps every entry as it is, also what the form doesn't show.
  setPacks([everything]); await tick(100);
  for (const kind of ['feats', 'backgrounds', 'items']) {
    for (let n = 0; n < K.list()[0][kind].length; n++) {
      const before = JSON.stringify(K.list()[0][kind][n]);
      document.querySelectorAll(`[data-action="pack-edit"][data-kind="${kind}"]`)[n].click(); await tick();
      for (let i = 0; i < 8 && $('#wizard-dialog').open; i++) await next();
      ok(JSON.stringify(K.list()[0][kind][n]) === before, `editing ${K.list()[0][kind][n].name} (${kind}) and saving changes nothing${JSON.stringify(K.list()[0][kind][n]) === before ? '' : `: ${error()} ${before} / ${JSON.stringify(K.list()[0][kind][n])}`}`);
      if ($('#wizard-dialog').open) await click('#wizard-cancel');
    }
  }
  // Every rule of that feat on a level 1 Fighter: Str 16 + 2 = 18, set to 19; speed 40.
  const raw = mk('Fighter', 1); WASD.addFeat(raw, 'Tested', 'Feat'); const d = WASD.rules.derive(raw);
  ok(d.abilities[0].score === 19 && d.abilities[0].base === 18 && d.combat.speed === 40 && d.combat.resources.find((x) => x.name === 'U').max === 12 && d.choices.filter((g) => /^feat/.test(g.id)).length === 6 && d.abilities.find((a) => a.key === 'wis').saveProficient !== false, 'all of it is applied');
  K.change((p) => { p.length = 0; }); await go('#/content'); ok(/No packs yet/.test(page()) && Object.keys(WASD.FEATS).join() === 'Grappler' && Object.keys(WASD.backgrounds).join() === 'Acolyte', 'no packs: only the SRD again');
}

(async () => {
  try {
    WASD.resetCharacter(); WASD.hub.resetOrder(); await tick();
    for (const part of [checkingFiles, featForm, levelUp, featSpells, featsTab, packOffAndEdit, backgrounds, packItems, namesAndFiles]) {
      try { await part(); } catch (e) { log('EXCEPTION', part.name, e && e.stack); if ($('#wizard-dialog').open) await click('#wizard-cancel'); }
    }
  } catch (e) { log('EXCEPTION', e && e.stack); }
  const pre = document.createElement('pre'); pre.id = 'test-out'; pre.textContent = out.join('\n'); document.body.appendChild(pre);
})();
