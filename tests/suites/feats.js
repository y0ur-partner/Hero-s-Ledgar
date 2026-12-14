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
  ok(heading() === 'Step 1 of 6: Name and text', heading());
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
  ok(/Uses, powers and spells/.test(heading()), heading());
  await click('#uses-add'); await put('#uses1-name', 'Retest'); await put('#uses1-count', '3');
  await put('#featSpells', 'misty step, Nowhere'); await next(); ok(/“Nowhere” isn’t a spell/.test(error()) && focusId() === 'featSpells', 'spells have to exist');
  await put('#featSpells', 'misty step'); await put('#pick-cantrips', '1'); await next(); ok(/Choose the ability/.test(error()) && focusId() === 'spellAbility', 'and need an ability');
  await put('#spellAbility', 'int'); await next();
  ok(heading() === 'Step 5 of 6: Forms (optional)' && !$('#form1-name'), heading()); await next();
  ok(/Step 6 of 6: Review/.test(heading()) && /Constitution 13 or higher; A steady hand/.test(body())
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
  ok(/Class choices/.test(heading()) && !!$('[name="one-featSkills"]') && !!$('[data-pick="choice-feat-careful-tester-cantrips"]'), 'the feat’s picks: ' + heading());
  ok(!$('[name="one-featSkills"][value="Arcana"]:not([disabled])'), 'Arcana comes with the feat, so it can’t be picked again');
  await next(); ok(/Choose/.test(error()), 'the picks are needed');
  await click('#' + $('[name="one-featSkills"][value="Stealth"]').id); await click('#choice-feat-careful-tester-cantrips-fire-bolt');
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
  if (!$('[data-pick="choice-feat-careful-tester-cantrips"]:checked')) await click('#choice-feat-careful-tester-cantrips-fire-bolt');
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
  await put('#bonus2-value', '1'); await next(); ok($('#prof-skill-arcana').checked && $('#pick-skills').value === '1', 'proficiencies too'); await next(); ok($('#uses1-count').value === '3' && $('#featSpells').value === 'Misty Step' && $('#pick-cantrips').value === '1', 'uses and spells too'); await next(); await next(); await next();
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

// A background that lets the player choose its skills, from a list or from any.
async function backgroundSkills() {
  const PICKER = { name: 'Picker', skills: ['History'], pick: { skills: 2 }, skillsFrom: ['Athletics', 'History', 'Arcana', 'Stealth'] };
  ok(/one of/.test(bg({ pick: { skills: 1 }, skillsFrom: ['Cooking'] })) && /at least 2 skills/.test(bg({ skills: ['History'], pick: { skills: 2 }, skillsFrom: ['Athletics', 'History'] })) && !bg({ pick: { skills: 3 } }), 'the skills to choose from are checked');
  ok(!('skillsFrom' in K.check(fileOf({ backgrounds: [{ ...BG, skillsFrom: ['Stealth'] }] })).pack.backgrounds[0]), 'without picks the list is dropped');
  setPacks([{ id: 'a', name: 'A', backgrounds: [PICKER] }]);
  const id = 'background-picker-skills';
  ok(WASD.CHOICE_GROUPS[id].list.join() === 'Athletics,Arcana,Stealth' && WASD.CHOICE_ORDER.indexOf(id) < WASD.CHOICE_ORDER.indexOf('expertise'), 'a choice of its own, without the skill it already gives');

  // New character, a Rogue: the background's picks and the class's keep out of each other's way, and Expertise can use both.
  await go('#/'); await click('#new-character'); await put('#char-name-input', 'Pia'); await next(); await click('#' + $('input[name=className][value=Rogue]').id); await next();
  await click('#' + $('input[name=race][value=Human]').id); await next();
  for (let i = 0; i < 2 && !$('#background'); i++) await next();
  await put('#background', 'Picker');
  ok(/Skills \(Picker\): choose 2/.test(body()), 'the Skills step asks for them: ' + body().slice(0, 400));
  const box = (n) => $(`#choice-${id}-${n}`);
  const mine = () => [...document.querySelectorAll('input[id^="classSkills-"]:checked')].map((x) => x.dataset.skill).sort().join();
  const before = mine();
  ok(box('Arcana') && !box('History') && before.includes('Stealth') && box('Stealth').disabled && !box('Arcana').disabled, 'Stealth is a class pick already: ' + before);
  await click(`#choice-${id}-Athletics`);
  ok(!/Athletics/.test([...document.querySelectorAll('input[id^="classSkills-"]')].map((x) => x.dataset.skill).join()) && mine() === before, 'a pick leaves the class list, and the class picks stay: ' + mine());
  await click(`#choice-${id}-Arcana`);
  const ex = [...document.querySelectorAll('input[id^="expertise-"]')];
  ok(ex.some((x) => x.dataset.skill === 'Arcana') && ex.some((x) => x.dataset.skill === 'History'), 'Expertise offers them');
  for (const x of ex.filter((y) => y.checked)) await click('#' + x.id);
  await click('#' + ex.find((x) => x.dataset.skill === 'Arcana').id); await click('#' + ex.find((x) => x.dataset.skill === 'Stealth').id); await next();
  if (!/Ability scores/.test(heading())) log('FAIL not at the scores: ' + heading() + ' ' + error());
  await click('#suggest-scores'); for (let i = 0; i < 6 && $('#wizard-dialog').open; i++) await next();
  await tick(150);
  ok(WASD.raw.identity.name === 'Pia' && skill('Athletics').proficiency === 'proficient' && skill('Arcana').proficiency === 'expertise' && skill('History').proficiency === 'proficient' && group(id).picks.length === 2, 'made with Athletics, Arcana (expertise) and History: ' + error());

  // Expertise in a background's own skill is kept (Acolyte: Insight).
  const f = { charName: 'Ada', className: 'Rogue', race: 'Human', background: 'Acolyte', classSkills: ['Stealth', 'Acrobatics', 'Perception', 'Deception'], expertise: ['Insight', 'Stealth'] };
  Object.entries(WASD.classData.Rogue.suggested).forEach(([k, v]) => { f['score-' + k] = String(v); });
  ok(WASD.rules.derive(WASD.newCharacter.build(f)).skills.find((x) => x.name === 'Insight').proficiency === 'expertise', 'Expertise in a background’s own skill is kept');

  // Not chosen yet: it waits on the Features card.
  WASD.addCharacter(WASD.newCharacter.build({ ...f, background: 'Picker', expertise: [] })); await tick(100);
  ok(group(id).allowed === 2 && !group(id).picks.length && group(id).options.find((o) => o.id === 'Stealth').why === 'Already proficient', 'open choices wait on the Features card');

  // The form.
  await go('#/content'); await click('[data-action="pack-edit"][data-kind="backgrounds"]');
  ok($('#pick-skills').value === '2' && $('#from-skill-stealth').checked && !$('#from-skill-nature').checked, 'Edit shows the list');
  await click('#from-skill-nature'); await put('#pick-skills', '1'); ok($('#from-skill-nature').checked, 'a new number keeps the list');
  await next(); await next(); await next(); ok(/1 more skill|1 skill/.test(body()), 'review: ' + body()); await next();
  const saved = K.list()[0].backgrounds[0];
  ok(saved.pick.skills === 1 && saved.skillsFrom.includes('Nature') && saved.skillsFrom.includes('Stealth'), 'saved: ' + JSON.stringify(saved));
}

// Feats that need a character level or another feat, and feats taken two for one (made up).
async function pairs() {
  const M = (name, more) => ({ name, summary: 'x', pair: 'Moon', prerequisiteLevel: 4, ...more });
  const PACK = { id: 'moon', name: 'Moons', feats: [M('Moon Sense'), M('Moon Skin', { prerequisiteFeats: ['Moon Sense'], raise: { from: ['str', 'con'], by: 1 }, modifiers: [{ stat: 'hpPerLevel', value: 1 }] }), M('Moon Fire', { prerequisiteLevel: 12, prerequisiteFeats: ['Moon Skin'] }), { name: 'Plain One', summary: 'x' }] };
  ok(/1 to 20/.test(feat({ prerequisiteLevel: 30 })) && /feat it needs/.test(feat({ prerequisiteFeats: [5] })) && !feat({ prerequisiteLevel: 8, prerequisiteFeats: ['Not here yet'], pair: 'Moon' }), 'the new prerequisites are checked');
  setPacks([PACK]); await tick(100);
  const why = (level, name, has = []) => { const r = mk('Fighter', level); has.forEach((n) => WASD.addFeat(r, n, 'x')); return WASD.whyNotFeat(WASD.rules.derive(r), name); };
  ok(why(3, 'Moon Sense') === 'needs character level 4' && why(4, 'Moon Sense') === '' && why(4, 'Moon Skin') === 'needs Moon Sense' && why(4, 'Moon Skin', ['Moon Sense']) === '' && why(4, 'Moon Fire', ['Moon Sense', 'Moon Skin']) === 'needs character level 12', 'level and feats are checked');
  ok(WASD.featData('Moon Skin').prerequisiteText === '4th level; Moon Sense' && WASD.featData('Moon Fire').prerequisiteText === '12th level; Moon Skin', 'in words');
  const toAsi = async () => { WASD.addCharacter(mk('Fighter', 3)); await go('#/'); await click('#level-up-btn'); await click('#hp-method-average'); await next(); for (let i = 0; i < 3 && !$('#asi-feat'); i++) await next(); await click('#asi-feat'); };
  const opt = (id, n) => [...$(id).options].find((o) => o.value === n);
  // Level 3 to 4: the new level counts. The first feat makes you eligible for the second.
  await toAsi(); const hp = C().hp.max;
  ok(!opt('#featName', 'Moon Sense').disabled && /needs Moon Sense/.test(opt('#featName', 'Moon Skin').textContent), 'the level being gained counts');
  await put('#featName', 'Plain One'); ok(!$('#pair-feat'), 'an ordinary feat stands alone');
  await put('#featName', 'Moon Sense'); ok(/And with this Moon feat/.test(body()) && /you take two Moon feats, or one and \+1/.test(body()), 'a Moon feat asks for the other half');
  await next(); ok(/Choose a second Moon feat, or \+1/.test(error()) && focusId() === 'pair-feat', error());
  await click('#pair-feat'); ok([...$('#featName2').options].map((o) => o.value).join() === ',Moon Fire,Moon Sense,Moon Skin' && opt('#featName2', 'Moon Sense').disabled && !opt('#featName2', 'Moon Skin').disabled && opt('#featName2', 'Moon Fire').disabled, 'only Moon feats; the second can need the first');
  await next(); ok(/Choose the second feat/.test(error()) && focusId() === 'featName2', error());
  await put('#featName2', 'Moon Skin'); await next(); ok(/ability to raise/.test(error()) && focusId() === 'featAbility2', error());
  await put('#featAbility2', 'con'); for (let i = 0; i < 6 && !/Review/.test(heading()); i++) await next();
  // d10 average 6 + Con 2 = 8; Con 15 to 16 gives 4, Moon Skin 4.
  ok(/Feats: Moon Sense, Moon Skin \(Constitution 15 → 16\)/.test(body()) && new RegExp(`${hp} → ${hp + 16} `).test(body()), 'review: ' + body().slice(0, 400));
  await next(); await tick(150);
  ok(WASD.raw.feats.map((x) => x.name).join() === 'Moon Sense,Moon Skin' && C().hp.max === hp + 16 && C().hp.current === hp + 16 && score('con').score === 16 && /New feats: Moon Sense and Moon Skin\./.test(status()), status());
  // One feat and +1.
  await toAsi(); await put('#featName', 'Moon Sense'); await click('#pair-score'); await next(); ok(/raise by 1/.test(error()) && focusId() === 'asiA', error());
  const str = score('str').score; await put('#asiA', 'str'); for (let i = 0; i < 6 && !/Review/.test(heading()); i++) await next();
  ok(/Feat: Moon Sense; Strength \+1/.test(body()), 'review: ' + body().slice(0, 400)); await next(); await tick(150);
  ok(WASD.raw.feats.length === 1 && score('str').score === str + 1 && /New feat: Moon Sense\. Strength \+1\./.test(status()), status());
  // Changing your mind leaves nothing behind.
  await toAsi(); await put('#featName', 'Moon Sense'); await click('#pair-feat'); await put('#featName2', 'Moon Skin'); await put('#featAbility2', 'con'); await put('#featName', 'Plain One'); for (let i = 0; i < 6 && !/Review/.test(heading()); i++) await next();
  ok(/Feat: Plain One/.test(body()) && !/Moon/.test(body()), 'an ordinary feat after all'); await click('#wizard-cancel');
  // The form, and a new name that the other feats follow.
  await go('#/content'); const edit = (i) => document.querySelectorAll('[data-action="pack-edit"][data-kind="feats"]')[i].click();
  edit(1); await tick(); ok($('#needsLevel').value === '4' && $('#needsFeats').value === 'Moon Sense' && $('#pairGroup').value === 'Moon', 'the form shows them'); await click('#wizard-cancel');
  edit(0); await tick(); await put('#entryName', 'Moon Sight'); for (let i = 0; i < 8 && $('#wizard-dialog').open; i++) await next();
  ok(K.list()[0].feats[1].prerequisiteFeats.join() === 'Moon Sight' && K.list()[0].feats[0].pair === 'Moon' && K.list()[0].feats[0].prerequisiteLevel === 4, 'a new name is followed, and the rest is kept');
}

// Made-up feats for the rules a pack feat can have: its own spell list, more prerequisites, taken more than once.
const RULES_PACK = {
  id: 'rules', name: 'Rules pack',
  lists: [{ name: 'Test Elements', options: [{ name: 'Ember' }, { name: 'Frost' }] }],
  feats: [
    { name: 'Hedge Study', summary: 'Wizard tricks.', pick: { cantrips: 2, spells: 1 }, spellClass: 'Wizard', spellAbility: 'int' },
    { name: 'Hymn Study', summary: 'Cleric tricks.', pick: { cantrips: 1 }, spellClass: 'Cleric', spellAbility: 'wis' },
    { name: 'Caster Test', summary: 'For casters.', prerequisiteCasts: true },
    { name: 'Armored Test', summary: 'For the armored.', prerequisiteArmor: 'heavy' },
    { name: 'Either Test', summary: 'Smart or wise.', prerequisite: { int: 13, wis: 13 }, prerequisiteAny: true, prerequisiteCasts: true, prerequisiteArmor: 'light', prerequisiteText: 'A test badge' },
    { name: 'Element Test', summary: 'Pick an element each time.', repeatable: true, listPicks: [{ list: 'Test Elements', count: 1 }], modifiers: [{ stat: 'initiative', value: 1 }], resources: [{ name: 'Spark', uses: 1, recharge: 'long' }], spells: ['Light'], spellAbility: 'int' },
  ],
};
async function featRules() {
  // Checking files.
  ok(!feat({ pick: { cantrips: 1 }, spellAbility: 'int', spellClass: 'Juggler' }) && !K.check(fileOf({ feats: [{ ...FEAT, spellClass: 'Wizard' }] })).pack.feats[0].spellClass, 'a spell list can name a pack class (the Content page warns if none is on), and is only kept with picks');
  ok(/armor it needs/.test(feat({ prerequisiteArmor: 'shield' })) && !K.check(fileOf({ feats: [{ ...FEAT, prerequisite: { str: 13 }, prerequisiteAny: true }] })).pack.feats[0].prerequisiteAny, 'armor is light, medium or heavy, and “one of” needs two scores');
  setPacks([RULES_PACK]); await tick(100);
  ok(WASD.featData('Either Test').prerequisiteText === 'Intelligence or Wisdom 13 or higher; The ability to cast at least one spell; Proficiency with light armor; A test badge', 'the prerequisites in words: ' + WASD.featData('Either Test').prerequisiteText);

  // 1. Each feat's picks come from its own class list and use its own ability.
  const raw = mk('Fighter', 4); WASD.addFeat(raw, 'Hedge Study', 'Feat'); WASD.addFeat(raw, 'Hymn Study', 'Feat');
  raw.choices = { 'feat-hedge-study-cantrips': ['Fire Bolt', 'Sacred Flame'], 'feat-hedge-study-spells': ['Magic Missile'], 'feat-hymn-study-cantrips': ['Sacred Flame'] };
  let d = WASD.rules.derive(raw);
  const g = (id) => d.choices.find((x) => x.id === id) || {};
  const sp = (n) => d.spellcasting.spells.find((x) => x.name === n) || {};
  const mod = (k) => d.abilities.find((a) => a.key === k).mod;
  ok(g('feat-hedge-study-cantrips').allowed === 2 && g('feat-hedge-study-cantrips').picks.map((x) => x.name).join() === 'Fire Bolt' && g('feat-hymn-study-cantrips').picks.map((x) => x.name).join() === 'Sacred Flame', 'a cleric cantrip isn’t a wizard pick: ' + g('feat-hedge-study-cantrips').picks.map((x) => x.name).join());
  ok(sp('Fire Bolt').saveDC === 8 + 2 + mod('int') && sp('Magic Missile').saveDC === 8 + 2 + mod('int') && sp('Sacred Flame').saveDC === 8 + 2 + mod('wis') && mod('int') !== mod('wis'), `each feat its own ability: Fire Bolt DC ${sp('Fire Bolt').saveDC}, Sacred Flame DC ${sp('Sacred Flame').saveDC}`);
  ok(!sp('Magic Missile').withSlots, 'without spellSlots, no slots for the 1st-level spell');
  // Picks saved in the old shared group still count, if they fit.
  raw.choices = { featCantrips: ['Light', 'Guidance'] };
  d = WASD.rules.derive(raw);
  ok(g('feat-hedge-study-cantrips').picks.map((x) => x.name).join() === 'Light' && g('feat-hymn-study-cantrips').picks.map((x) => x.name).join() === 'Guidance', 'old picks are read from the shared group');
  // In a dialog: only wizard cantrips, and the hint says so.
  WASD.addCharacter(mk('Fighter', 4)); await go('#/card/features');
  await click('#feat-add');
  const option = (n) => [...$('#featName').options].find((o) => o.value === n);
  ok(option('Caster Test').disabled && /needs the ability to cast a spell/.test(option('Caster Test').textContent) && !option('Armored Test').disabled && option('Either Test').disabled, 'Fighter 4: ' + [...$('#featName').options].map((o) => o.textContent.trim()).join(' | '));
  await put('#featName', 'Hedge Study'); await next();
  ok(!!$('#choice-feat-hedge-study-cantrips-fire-bolt') && !$('#choice-feat-hedge-study-cantrips-sacred-flame') && /Cantrips from the wizard list\./.test(body()) && /1st-level spells from the wizard list\. You can cast it once per long rest without a spell slot\./.test(body()), 'the picks: ' + body().slice(0, 300));
  await click('#choice-feat-hedge-study-cantrips-fire-bolt'); await click('#choice-feat-hedge-study-cantrips-light'); await click('#choice-feat-hedge-study-spells-magic-missile'); await next();
  ok(/Hedge Study added/.test(status()) && WASD.raw.choices['feat-hedge-study-cantrips'].join() === 'Fire Bolt,Light', 'saved in its own group: ' + status() + error());
  // A new name for the feat keeps the picks.
  K.change((p) => { p[0].feats[0].name = 'Hedge Lore'; }); WASD.renameContent('feats', 'Hedge Study', 'Hedge Lore'); WASD.rederive(); await tick();
  ok(WASD.raw.choices['feat-hedge-lore-cantrips'].join() === 'Fire Bolt,Light' && !WASD.raw.choices['feat-hedge-study-cantrips'] && WASD.character.spellcasting.spells.some((x) => x.name === 'Magic Missile'), 'a renamed feat keeps its picks');

  // 2. Spellcasting, armor and “one of” scores.
  const why = (cls, level, name, change) => { const r = mk(cls, level); if (change) change(r); return WASD.whyNotFeat(WASD.rules.derive(r), name); };
  ok(why('Fighter', 4, 'Caster Test') === 'needs the ability to cast a spell' && why('Wizard', 1, 'Caster Test') === '' && why('Paladin', 1, 'Caster Test') !== '' && why('Paladin', 2, 'Caster Test') === '', 'casting: Fighter no, Wizard 1 yes, Paladin from level 2');
  ok(why('Fighter', 4, 'Caster Test', (r) => { WASD.addFeat(r, 'Hedge Lore', 'Feat'); r.choices = { 'feat-hedge-lore-cantrips': ['Light'] }; }) === '', 'a cantrip from a feat counts as casting');
  ok(why('Wizard', 4, 'Armored Test') === 'needs heavy armor proficiency' && why('Fighter', 4, 'Armored Test') === '', 'heavy armor: Wizard no, Fighter yes');
  ok(why('Wizard', 4, 'Either Test', (r) => { r.abilityScores.int = 8; r.abilityScores.wis = 12; }) === 'needs Intelligence 13 or Wisdom 13'
    && why('Wizard', 4, 'Either Test', (r) => { r.abilityScores.int = 8; r.abilityScores.wis = 13; }) === 'needs light armor proficiency'
    && why('Cleric', 4, 'Either Test', (r) => { r.abilityScores.int = 8; r.abilityScores.wis = 13; }) === '', 'one of two scores is enough; then the armor is checked');

  // 3. A feat taken twice.
  const r2 = mk('Wizard', 8); WASD.addFeat(r2, 'Element Test', 'Feat (level 4)');
  ok(WASD.whyNotFeat(WASD.rules.derive(r2), 'Element Test') === '' && WASD.whyNotFeat(WASD.rules.derive(mk('Fighter', 4)), 'Grappler') === '', 'a repeatable feat can be taken again');
  const once = WASD.rules.derive(r2);
  WASD.addFeat(r2, 'Element Test', 'Feat (level 8)'); r2.choices = { 'list-test-elements': ['ember', 'frost'] };
  d = WASD.rules.derive(r2);
  ok(g('list-test-elements').allowed === 2 && g('list-test-elements').picks.map((x) => x.name).join() === 'Ember,Frost', 'an element for each: ' + JSON.stringify(g('list-test-elements').picks));
  ok(d.combat.initiative === once.combat.initiative + 1 && d.combat.resources.filter((x) => x.name === 'Spark').length === 1 && d.spellcasting.spells.filter((x) => x.name === 'Light' && x.source === 'Element Test').length === 1, 'bonuses add up; one Spark counter and one Light');
  WASD.addCharacter(r2); await go('#/card/features');
  [...document.querySelectorAll('#view-card [role=tab]')].find((t) => /Feats/.test(t.textContent)).click(); await tick();
  ok((page().match(/Element Test Feat \(level/g) || []).length === 2, 'the Feats tab lists both');
  await click('#feat-add'); ok(!option('Element Test').disabled && !/already taken/.test(option('Element Test').textContent), 'and it can be added a third time'); await put('#featName', 'Element Test');
  ok(/You can take it more than once\./.test(body()), 'the hint says so'); await click('#wizard-cancel');
  await click('#feat-remove-1'); await click('#confirm-yes'); await tick(120);
  ok(WASD.character.feats.length === 1 && group('list-test-elements').allowed === 1 && group('list-test-elements').picks.map((x) => x.name).join() === 'Ember', 'removing one leaves one element');

  // The form: every new field, saved and shown.
  await go('#/content'); await click('#pack-new-feat');
  await put('#entryName', 'Form Test'); await put('#featText', 'Made in the form.'); await put('#needsAbility', 'int');
  ok(!!$('#needsOr') && ![...$('#needsOr').options].some((o) => o.value === 'int'), 'the “or” list leaves out the first score');
  await put('#needsOr', 'wis'); await put('#needsScore', '13'); await click('#needsCasts'); await put('#needsArmor', 'medium'); await click('#repeatable'); await next(); await next(); await next();
  ok(!$('#spellClass'), 'no spell list without picks'); await put('#pick-cantrips', '1');
  ok(!!$('#spellClass') && $('#spellClass').labels[0].textContent.trim() === 'They choose from the spell list of', 'a spell list with picks');
  await put('#spellClass', 'Druid'); await put('#spellAbility', 'wis'); await next(); await next();
  ok(/Intelligence or Wisdom 13 or higher; The ability to cast at least one spell; Proficiency with medium armor/.test(body()) && /Taken More than once/.test(body()) && /1 cantrip of your choice from the druid list/.test(body()), 'review: ' + body());
  await next();
  const saved = K.list()[0].feats.find((x) => x.name === 'Form Test');
  ok(saved && JSON.stringify(saved.prerequisite) === '{"int":13,"wis":13}' && saved.prerequisiteAny && saved.prerequisiteCasts && saved.prerequisiteArmor === 'medium' && saved.repeatable && saved.spellClass === 'Druid', 'saved: ' + JSON.stringify(saved));
  // Editing without changes keeps it; turning the “or” off keeps one score.
  const n = K.list()[0].feats.indexOf(saved);
  document.querySelectorAll('[data-action="pack-edit"][data-kind="feats"]')[n].click(); await tick();
  ok($('#needsOr').value === 'wis' && $('#needsCasts').checked && $('#needsArmor').value === 'medium' && $('#repeatable').checked, 'Edit starts with what was saved');
  await put('#needsOr', ''); for (let i = 0; i < 8 && $('#wizard-dialog').open; i++) await next();
  const edited = K.list()[0].feats.find((x) => x.name === 'Form Test');
  ok(JSON.stringify(edited.prerequisite) === '{"int":13}' && !edited.prerequisiteAny && edited.spellClass === 'Druid', 'without the “or”: ' + JSON.stringify(edited.prerequisite));
}

// Made-up content for a race's feat, skills-or-tools picks, vehicles, and uses that join another counter.
const MORE_PACK = {
  id: 'more', name: 'More pack',
  races: [{ name: 'Featfolk', speed: 30, feat: true, resources: [{ name: 'Test Dice', uses: 2, recharge: 'short' }] }],
  subraces: [{ race: 'Elf', name: 'Gifted Elf', feat: true }],
  feats: [
    { name: 'Handy', summary: 'Skills or tools.', pick: { skillsOrTools: 3 } },
    { name: 'Dice Adept', summary: 'One more die.', resources: [{ name: 'Test Die (Dice Adept)', uses: 1, recharge: 'short', addsTo: 'Test Dice' }] },
    { name: 'Picky', summary: 'Very strong only.', prerequisite: { str: 18 } },
  ],
};
async function raceFeatAndMore() {
  ok(/counter it adds to/.test(feat({ resources: [{ name: 'U', uses: 1, recharge: 'long', addsTo: 5 }] })) && K.check(fileOf({ races: [{ name: 'Giftling', speed: 30, feat: 'yes' }] })).pack.races[0].feat === true
    && /number of skillsOrTools/.test(feat({ pick: { skillsOrTools: 99 } })), 'addsTo is a name, feat is kept, skillsOrTools is a number');
  setPacks([MORE_PACK]); await tick(100);
  const build = (race, more) => { const f = { charName: 'Gil', className: 'Fighter', race, ...more }; Object.entries(WASD.classData.Fighter.suggested).forEach(([k, v]) => { f['score-' + k] = String(v); }); return WASD.newCharacter.build(f); };

  // 5. Skills or tools, in any mix; vehicles are tools.
  let raw = build('Human'); WASD.addFeat(raw, 'Handy', 'Feat');
  raw.choices = { featSkillsOrTools: ['Arcana', 'Vehicles (water)', 'Thieves’ tools'] };
  let d = WASD.rules.derive(raw);
  const g = d.choices.find((x) => x.id === 'featSkillsOrTools');
  const taken = d.skills.find((x) => x.proficiency !== 'none' && x.name !== 'Arcana');
  ok(g && g.allowed === 3 && g.options.some((o) => o.id === 'Vehicles (land)' && o.summary === 'Tool') && g.options.find((o) => o.id === taken.name).why === 'Already proficient', 'one list of skills and tools; a skill you have is left out');
  ok(d.skills.find((x) => x.name === 'Arcana').proficiency === 'proficient' && d.tools.includes('Vehicles (water)') && d.tools.includes('Thieves’ tools'), 'a skill and two tools: ' + d.tools.join(', '));
  ok(WASD.CHOICE_GROUPS.featTools.pool().includes('Vehicles (land)') && WASD.CHOICE_GROUPS.raceTools.pool().includes('Vehicles (water)') && !WASD.CHOICE_GROUPS.backgroundGaming.pool().includes('Vehicles (land)'), 'vehicles are in the “any tool” lists');

  // 5. A feat's uses join a counter of that name, or stand alone.
  raw = build('Featfolk'); WASD.addFeat(raw, 'Dice Adept', 'Feat');
  d = WASD.rules.derive(raw);
  let dice = d.combat.resources.find((x) => x.name === 'Test Dice');
  ok(dice && dice.max === 3 && /Includes 1 from Test Die \(Dice Adept\)\./.test(dice.note) && !d.combat.resources.some((x) => x.name === 'Test Die (Dice Adept)'), 'Featfolk: one counter of 3: ' + JSON.stringify(dice));
  raw.combat.resourcesUsed = { [dice.id]: 3 };
  dice = WASD.rules.derive(raw).combat.resources.find((x) => x.name === 'Test Dice');
  ok(dice.used === 3 && dice.left === 0, 'all 3 can be spent');
  raw = build('Human'); WASD.addFeat(raw, 'Dice Adept', 'Feat');
  d = WASD.rules.derive(raw);
  ok(d.combat.resources.find((x) => x.name === 'Test Die (Dice Adept)').max === 1 && !d.combat.resources.some((x) => x.name === 'Test Dice'), 'without that counter it is one of its own');

  // 4. A race's feat at 1st level.
  ok(!build('Human', { featName: 'Handy' }).feats.length && build('Elf', { subrace: 'Gifted Elf', featName: 'Handy' }).feats.map((x) => x.source).join() === 'Feat (Gifted Elf)', 'only a race or subrace that gives one: the Gifted Elf');
  await go('#/'); await click('#new-character'); await put('#char-name-input', 'Gil'); await next(); await click('#className-Fighter'); await next();
  await click(`#${$('input[name=race][value="Featfolk"]').id}`); await next();
  for (let i = 0; i < 3 && !/Ability scores/.test(heading()); i++) await next();
  await click('#suggest-scores'); await next();
  ok(/Feat$/.test(heading()) && /As a Featfolk, you gain one feat of your choice/.test(body()), heading() + ': ' + body().slice(0, 120));
  const opt = (n) => [...$('#featName').options].find((o) => o.value === n);
  ok(opt('Picky').disabled && /needs Strength 18/.test(opt('Picky').textContent) && !opt('Handy').disabled, 'the feat list checks the scores');
  await next(); ok(/Review/.test(heading()), 'no feat is fine for now: ' + heading());
  await click('#wizard-back'); await put('#featName', 'Handy'); await next();
  ok(/Feat choices/.test(heading()) && /Skills or tools \(feat\): choose 3/.test(body()) && /Any mix of skills and tools/.test(body()), heading() + ': ' + body().slice(0, 160));
  await next(); ok(/Choose 3/.test(error()), 'the picks are needed');
  await click('#choice-featSkillsOrTools-Arcana'); await click('#choice-featSkillsOrTools-Vehicles-land-'); await click('#choice-featSkillsOrTools-Dice-set'); await next();
  ok(/Review/.test(heading()) && /Feat Handy/.test(body()), 'review: ' + body().slice(-300));
  await next(); await tick(150);
  ok(WASD.character.identity.name === 'Gil' && WASD.raw.feats.map((x) => `${x.name} ${x.source}`).join() === 'Handy Feat (Featfolk)' && WASD.character.tools.includes('Vehicles (land)') && WASD.character.tools.includes('Dice set')
    && WASD.character.skills.find((x) => x.name === 'Arcana').proficiency === 'proficient', 'Gil has the feat and its picks: ' + WASD.character.tools.join(', '));

  // The forms: the race's checkbox, and the feat's new pick and “adds to”.
  await go('#/content');
  document.querySelectorAll('[data-action="pack-edit"][data-kind="races"]')[0].click(); await tick(); await next(); await next();
  ok($('#raceFeat') && $('#raceFeat').checked && /One feat, chosen when the character is made/.test(body()), 'the race form has the feat checkbox');
  await click('#wizard-cancel');
  document.querySelectorAll('[data-action="pack-edit"][data-kind="feats"]')[1].click(); await tick(); await next(); await next(); await next();
  ok($('#uses1-addsTo').value === 'Test Dice', 'the feat form shows “adds to”');
  await click('#wizard-cancel');
  document.querySelectorAll('[data-action="pack-edit"][data-kind="feats"]')[0].click(); await tick(); await next(); await next();
  ok($('#pick-skillsOrTools').value === '3', 'and skills or tools');
  await click('#wizard-cancel');
}

// Cantrips that need an attack roll, and a medium armor rule (made up).
const AIM_PACK = {
  id: 'aim', name: 'Aim pack',
  feats: [
    { name: 'Sharp Eye', summary: 'You aim spells well.', pick: { cantrips: 1 }, spellClass: 'Wizard', spellAbility: 'int', cantripsAttack: true },
    { name: 'Plated', summary: 'You move well in medium armor.', mediumArmor: { maxDex: 3, stealth: true } },
    { name: 'Blunt Eye', summary: 'No cleric cantrip in the free rules needs an attack roll.', pick: { cantrips: 1 }, spellClass: 'Cleric', spellAbility: 'wis', cantripsAttack: true },
  ],
  races: [{ name: 'Aimfolk', speed: 30, feat: true }],
};
async function aimAndArmor() {
  ok(/Dexterity added to AC in medium armor/.test(feat({ mediumArmor: { maxDex: 6 } })) && /medium armor rule can’t be read/.test(feat({ mediumArmor: 'yes' }))
    && !('cantripsAttack' in K.check(fileOf({ feats: [{ ...FEAT, cantripsAttack: true }] })).pack.feats[0]) && !('mediumArmor' in K.check(fileOf({ feats: [{ ...FEAT, mediumArmor: {} }] })).pack.feats[0]),
    'the medium armor rule is checked; an attack-only flag without cantrips, or an empty rule, is dropped');
  setPacks([AIM_PACK]); await tick(100);
  const build = () => { const f = { charName: 'Ava', className: 'Fighter', race: 'Human' }; Object.entries(WASD.classData.Fighter.suggested).forEach(([k, v]) => { f['score-' + k] = String(v); }); return WASD.newCharacter.build(f); };

  // Only cantrips that need an attack roll.
  let raw = build(); WASD.addFeat(raw, 'Sharp Eye', 'Feat');
  const def = WASD.CHOICE_GROUPS['feat-sharp-eye-cantrips'];
  const fits = WASD.spells.filter((x) => WASD.spellFitsChoice(def, x, 0)).map((x) => x.name);
  ok(def.attackOnly && fits.join() === 'Chill Touch,Fire Bolt,Ray of Frost,Shocking Grasp', 'wizard cantrips with an attack roll: ' + fits.join(', '));
  raw.choices = { 'feat-sharp-eye-cantrips': ['Light'] };
  ok(!WASD.rules.derive(raw).spellcasting, 'Light isn’t one, so it doesn’t count');
  raw.choices = { 'feat-sharp-eye-cantrips': ['Fire Bolt'] };
  const fb = (WASD.rules.derive(raw).spellcasting || { spells: [] }).spells.find((x) => x.name === 'Fire Bolt');
  ok(!!fb, 'Fire Bolt does');
  WASD.addCharacter(raw); await go('#/card/features');
  ok(/1 cantrip that needs an attack roll of your choice from the wizard list/.test(page()), 'the Feats tab says so: ' + (page().match(/Added for you[^.]*\./) || [''])[0]);

  // Medium armor: Dexterity up to +3, no Stealth disadvantage.
  const wear = (r, id, dex) => {
    const a = WASD.armorData(id);
    r.equipment.items.forEach((i) => { if (i.armor) i.equipped = false; });
    r.equipment.items.push({ id, srd: id, name: a.name, kind: 'armor', qty: 1, equipped: true, armor: a.cat === 'heavy' ? { base: a.base, addDex: false } : { base: a.base, maxDex: a.maxDex }, modifiers: [] });
    r.abilityScores.dex = dex;
    return r;
  };
  const stealth = (ch) => ch.skills.find((x) => x.name === 'Stealth').disadvantage;
  let plain = WASD.rules.derive(wear(build(), 'scale-mail', 18));
  raw = wear(build(), 'scale-mail', 18); WASD.addFeat(raw, 'Plated', 'Feat');
  let d = WASD.rules.derive(raw);
  ok(plain.combat.armorClass === 16 && d.combat.armorClass === 17 && stealth(plain) === 'Scale mail' && !stealth(d), `scale mail, Dex 18: AC ${plain.combat.armorClass} -> ${d.combat.armorClass}, Stealth disadvantage gone`);
  ok(d.combat.armorNotes.includes('Scale mail: no disadvantage on Stealth checks (Plated).'), d.combat.armorNotes.join(' | '));
  d = WASD.rules.derive(wear(raw, 'scale-mail', 14));
  ok(d.combat.armorClass === 16, 'Dex 14 (+2): 16 either way');
  d = WASD.rules.derive(wear(raw, 'chain-mail', 18));
  ok(d.combat.armorClass === 16 && stealth(d) === 'Chain mail', 'heavy armor: no change');
  d = WASD.rules.derive(wear(raw, 'studded-leather', 18));
  ok(d.combat.armorClass === 16, 'light armor: no change (12 + 4)');

  // The form.
  await go('#/content');
  document.querySelectorAll('[data-action="pack-edit"][data-kind="feats"]')[1].click(); await tick(); await next(); await next();
  ok($('#mediumDex').value === '3' && $('#mediumStealth').checked, 'the feat form shows the medium armor rule');
  await click('#wizard-cancel');
  document.querySelectorAll('[data-action="pack-edit"][data-kind="feats"]')[0].click(); await tick(); await next(); await next(); await next();
  ok($('#cantripsAttack') && $('#cantripsAttack').checked, 'and attack-only cantrips');
  await next(); await next();
  ok(/Review/.test(heading()) && /1 cantrip that needs an attack roll of your choice from the wizard list/.test(body()), body().slice(-250));
  await click('#wizard-cancel');

  // A pick with nothing to choose from doesn't hold up New character.
  await go('#/'); await click('#new-character'); await put('#char-name-input', 'Ava'); await next(); await click('#className-Fighter'); await next();
  await click(`#${$('input[name=race][value="Aimfolk"]').id}`); await next();
  for (let i = 0; i < 3 && !/Ability scores/.test(heading()); i++) await next();
  await click('#suggest-scores'); await next(); await put('#featName', 'Blunt Eye'); await next();
  ok(/Feat choices/.test(heading()) && /No spells to choose from yet/.test(body()), heading() + ': ' + body().slice(0, 200));
  await next();
  ok(/Review/.test(heading()) && !error(), 'it can be left: ' + heading() + ' ' + error());
  await click('#wizard-cancel');
}

// Weapons picked for a feat, and a feat's unarmed strike die (made up).
const FIST_PACK = {
  id: 'fist', name: 'Fist pack',
  feats: [
    { name: 'Arms Collector', summary: 'You learn some weapons.', pick: { weapons: 2 } },
    { name: 'Brawly', summary: 'Your fists hurt.', unarmedDie: 'd4' },
  ],
};
async function weaponsAndFists() {
  ok(/unarmed strike die/.test(feat({ unarmedDie: 'd5' })) && /number of weapons/.test(feat({ pick: { weapons: 11 } })), 'the die and the count are checked');
  setPacks([FIST_PACK]); await tick(100);
  const build = (className) => { const f = { charName: 'Bo', className, race: 'Human' }; Object.entries(WASD.classData[className].suggested).forEach(([k, v]) => { f['score-' + k] = String(v); }); return WASD.newCharacter.build(f); };

  // Weapon proficiencies of your choice.
  let raw = build('Wizard'); WASD.addFeat(raw, 'Arms Collector', 'Feat');
  raw.choices = { featWeapons: ['dagger', 'longsword', 'greataxe', 'whip'] };
  let d = WASD.rules.derive(raw);
  const g = d.choices.find((x) => x.id === 'featWeapons');
  ok(g && g.allowed === 2 && g.options.find((o) => o.id === 'dagger').why === 'Already proficient' && !g.options.find((o) => o.id === 'longsword').why && g.options.length === WASD.WEAPONS.length,
    'every SRD weapon; a Wizard’s dagger is already known');
  ok(d.equipment.weaponProfs.includes('longsword') && d.equipment.weaponProfs.includes('greataxe') && !d.equipment.weaponProfs.includes('whip'), 'the dagger is skipped, two count: ' + d.equipment.weaponProfs.join(', '));
  ok(WASD.rules.derive(build('Fighter')).equipment.weaponProfs.includes('martial') && (() => { const r = build('Fighter'); WASD.addFeat(r, 'Arms Collector', 'Feat'); return WASD.rules.derive(r).choices.find((x) => x.id === 'featWeapons').options.every((o) => o.why); })(), 'a Fighter knows them all already');
  const html = WASD.choiceUI.picker(g, { fields: {} }, d);
  ok(/Longsword/.test(html) && /Simple and martial weapons\. Those you are already proficient with can’t be chosen\./.test(html), 'the picker lists them with a hint');

  // Unarmed strikes with a die.
  raw = build('Fighter'); WASD.addFeat(raw, 'Brawly', 'Feat');
  d = WASD.rules.derive(raw);
  const str = d.abilities.find((a) => a.key === 'str').mod;
  const fist = d.combat.attacks.find((a) => a.id === 'unarmed');
  ok(fist && fist.name === 'Unarmed strike' && fist.toHit === str + d.proficiencyBonus && fist.damage[0].dice === '1d4' && fist.damage[0].bonus === str && fist.damage[0].type === 'bludgeoning' && /Brawly: 1d4 instead of 1/.test(fist.note),
    'Fighter: unarmed strike ' + JSON.stringify(fist));
  const plain = WASD.rules.derive(build('Fighter')).combat.attacks.find((a) => a.id === 'unarmed');
  ok(plain && plain.damage[0].dice === '' && plain.damage[0].bonus === 1 + str && plain.toHit === fist.toHit && WASD.rules.formatDamage(plain.damage) === `${1 + str} bludgeoning` && /1 \+ Strength, no dice/.test(plain.note),
    'without the feat: 1 + Strength, no dice: ' + JSON.stringify(plain));
  const flat = WASD.dice.rollParts(plain.damage, { crit: true })[0];
  ok(flat.total === 1 + str && !flat.rolls.length && flat.dice === '', 'a flat part rolls as its number, even on a critical hit');
  raw = build('Monk'); WASD.addFeat(raw, 'Brawly', 'Feat');
  d = WASD.rules.derive(raw);
  ok(d.combat.attacks.filter((a) => /Unarmed/.test(a.name)).length === 1 && d.combat.attacks.find((a) => a.id === 'unarmed').note === 'Martial Arts', 'a Monk keeps Martial Arts');
  raw = build('Fighter'); WASD.addFeat(raw, 'Brawly', 'Feat'); raw.identity.name = 'Bo';
  WASD.addCharacter(raw); await go('#/card/combat');
  ok(/Unarmed strike/.test(page()) && /1d4/.test(page()), 'the Combat card has the row');
  raw = build('Fighter'); raw.identity.name = 'Plain'; WASD.addCharacter(raw); await go('#/card/combat');
  const btn = $('[data-action="roll-damage"][data-attack="unarmed"]');
  if (btn) { btn.click(); await tick(); }
  ok(btn && new RegExp(`Unarmed strike damage: no dice, ${1 + str} bludgeoning`).test(status()), 'rolling it says so: ' + status());

  // The form.
  await go('#/content');
  document.querySelectorAll('[data-action="pack-edit"][data-kind="feats"]')[1].click(); await tick(); await next(); await next();
  ok($('#unarmedDie').value === 'd4', 'the feat form shows the die');
  await next(); await next(); await next();
  ok(/Review/.test(heading()) && /unarmed strikes deal 1d4 \+ Strength/i.test(body()), body().slice(-200));
  await click('#wizard-cancel');
  document.querySelectorAll('[data-action="pack-edit"][data-kind="feats"]')[0].click(); await tick(); await next(); await next();
  ok($('#pick-weapons').value === '2', 'and the weapons to pick');
  await click('#wizard-cancel');
}

// Less to hit for more damage: a second row for heavy melee or ranged weapons (made up).
const POWER_PACK = {
  id: 'power', name: 'Power pack',
  feats: [
    { name: 'Heavy Hitter', summary: 'Swing hard.', powerAttack: { weapons: 'heavy', hit: -5, damage: 10 } },
    { name: 'Far Shot', summary: 'Shoot hard.', powerAttack: { weapons: 'ranged', hit: -3, damage: 6 } },
  ],
};
async function powerRows() {
  ok(/one of/.test(feat({ powerAttack: { weapons: 'thrown', hit: -5, damage: 10 } })) && /from -10 to -1/.test(feat({ powerAttack: { weapons: 'heavy', hit: 5, damage: 10 } })) && /can’t be read/.test(feat({ powerAttack: 'yes' })), 'the trade is checked');
  setPacks([POWER_PACK]); await tick(100);
  const build = (className) => { const f = { charName: 'Hal', className, race: 'Human' }; Object.entries(WASD.classData[className].suggested).forEach(([k, v]) => { f['score-' + k] = String(v); }); return WASD.newCharacter.build(f); };
  const arm = (raw, id) => {
    const w = WASD.weaponData(id);
    raw.equipment.items.push({ id, srd: id, name: w.name, kind: 'weapon', qty: 1, equipped: true, modifiers: [] });
    raw.combat.attacks.push({ id, itemId: id, srd: id, name: w.name, ability: w.kind === 'ranged' ? 'dex' : 'str', damage: [{ dice: w.dice, type: w.type }] });
    return raw;
  };
  let raw = ['greataxe', 'handaxe', 'longbow'].reduce(arm, build('Fighter'));
  WASD.addFeat(raw, 'Heavy Hitter', 'Feat'); WASD.addFeat(raw, 'Far Shot', 'Feat');
  let d = WASD.rules.derive(raw);
  const row = (id) => d.combat.attacks.find((a) => a.id === id);
  const axe = row('greataxe'); const hard = row('greataxe-power');
  ok(hard && hard.name === 'Greataxe (−5/+10)' && hard.toHit === axe.toHit - 5 && hard.damage[0].bonus === axe.damage[0].bonus + 10 && hard.damage[0].dice === '1d12' && /^Heavy Hitter: −5 to hit, \+10 damage/.test(hard.note),
    'greataxe: ' + JSON.stringify(hard));
  ok(!row('handaxe-power') && !row('handaxe-off-power'), 'a handaxe isn’t heavy');
  const bow = row('longbow'); const far = row('longbow-power');
  ok(far && far.toHit === bow.toHit - 3 && far.damage[0].bonus === bow.damage[0].bonus + 6 && far.ranged && far.range === bow.range && JSON.stringify(far.ammo) === JSON.stringify(bow.ammo), 'longbow: −3/+6, same range and ammunition');
  // Only weapons you are proficient with.
  raw = arm(build('Wizard'), 'greataxe'); WASD.addFeat(raw, 'Heavy Hitter', 'Feat');
  d = WASD.rules.derive(raw);
  ok(row('greataxe') && !row('greataxe-power'), 'a Wizard isn’t proficient with a greataxe: no second row');
  raw = arm(build('Fighter'), 'greataxe'); raw.identity.name = 'Hal'; WASD.addFeat(raw, 'Heavy Hitter', 'Feat');
  WASD.addCharacter(raw); await go('#/card/combat');
  ok(/Greataxe \(−5\/\+10\)/.test(page()), 'the Combat card shows the row');

  // The form.
  await go('#/content');
  document.querySelectorAll('[data-action="pack-edit"][data-kind="feats"]')[1].click(); await tick(); await next(); await next();
  ok($('#powerWeapons').value === 'ranged' && $('#powerHit').value === '-3' && $('#powerDamage').value === '6', 'the feat form shows the trade');
  await put('#powerHit', '4'); await next();
  ok(/from −10 to −1/.test(error()) && focusId() === 'powerHit', 'a wrong number is caught: ' + error());
  await put('#powerHit', '-3'); await next(); await next(); await next();
  ok(/Review/.test(heading()) && /a −3 to hit, \+6 damage row for ranged weapons/i.test(body()), body().slice(-250));
  await click('#wizard-cancel');
}

/** Spells that spend the feat's own counter (spellCosts): the checks, the numbers, casting, and editing. */
async function spellCosts() {
  const LAMP = { ...FEAT, name: 'Lamp Keeper', resources: [{ name: 'Oil', uses: 14, recharge: 'long' }], spells: ['Light', 'Cure Wounds', 'Bless', 'Shield', 'Magic Missile'], spellAbility: 'wis',
    spellCosts: [{ spell: 'Cure Wounds', counter: 'Oil', cost: 1, perLevel: 1, to: 3 }, { spell: 'Bless', counter: 'Oil', cost: 5 }, { spell: 'Shield', cost: 0 }] };
  const bad = (cost, more) => feat({ ...LAMP, spellCosts: [cost], ...more });
  ok(!feat(LAMP) && /doesn’t give that spell/.test(bad({ spell: 'Sleep', counter: 'Oil', cost: 1 })) && /limited use it spends/.test(bad({ spell: 'Bless', counter: 'Wax', cost: 1 })) && /limited use it spends/.test(bad({ spell: 'Bless', cost: 1 }))
    && /0 to 99/.test(bad({ spell: 'Bless', counter: 'Oil', cost: -1 })) && /highest level/.test(bad({ spell: 'Bless', counter: 'Oil', cost: 1, perLevel: 1 })) && /two costs/.test(feat({ ...LAMP, spellCosts: [LAMP.spellCosts[1], LAMP.spellCosts[1]] })), 'a cost names a spell and a counter of the feat');
  setPacks([{ id: 'lamp', name: 'Lamps', feats: [LAMP] }]); await tick(100);
  const raw = mk('Fighter', 4); WASD.addFeat(raw, 'Lamp Keeper', 'Feat'); WASD.addCharacter(raw); await go('#/card/spellcasting');
  const sp = (n, cls) => WASD.character.spellcasting.spells.find((x) => x.name === n && (cls === undefined || x.cls === cls));
  const row = (n) => flat(sp(n) && $(`#cast-${sp(n).key}`).closest('li')).slice(0, 160);
  ok(sp('Cure Wounds').charges.left === 14 && !sp('Cure Wounds').limit && /Costs 1 to 3 from Oil/.test(row('Cure Wounds')) && /Costs 5 from Oil/.test(row('Bless')) && !/once per long rest/i.test(row('Bless')), 'the spells say what they cost: ' + row('Cure Wounds'));
  ok(sp('Shield').atWill && /At will, no slot/.test(row('Shield')) && !/once per/i.test(row('Shield')) && /Once per long rest, no slot/.test(row('Magic Missile')), 'cost 0 is at will, and a spell without a cost keeps its one cast per rest');
  ok(C().resources.filter((r) => r.spell).map((r) => r.name).join() === 'Magic Missile (Lamp Keeper)', 'only that one has a counter of its own');
  await click(`#cast-${sp('Shield').key}`); ok(/Cast Shield at will/.test(status()) && res('Oil').left === 14, 'at will spends nothing: ' + status());
  await click(`#cast-${sp('Bless').key}`); ok(res('Oil').left === 9 && /Oil: 5 spent, 9 left/.test(status()) && /Concentrating on Bless/.test(status()) && focusId() !== '', 'one way to cast: at once: ' + status());
  await click(`#cast-${sp('Cure Wounds').key}`);
  ok($('#wizard-dialog').open && document.querySelectorAll('[name="castHow"]').length === 3 && /At 1st level: 1 from Oil \(9 left\)/.test(body()) && /At 3rd level: 3 from Oil/.test(body()), 'several levels: the dialog asks: ' + body().slice(-140));
  await click('#cast-how-c3'); await click('#wizard-next');
  ok(res('Oil').left === 6 && /^Cast Cure Wounds at 3rd level/.test(status()) && /Healing 3d8/.test(WASD.lastRoll.lines.join()), 'at 3rd level it costs 3 and heals 3d8: ' + status());
  WASD.updateCharacter((r) => { r.combat.resourcesUsed = { [res('Oil').id]: 12 }; }); await tick();
  ok(/2 left/.test((await click(`#cast-${sp('Cure Wounds').key}`), body())) && document.querySelectorAll('[name="castHow"]').length === 2, 'only the levels it can pay for'); await click('#wizard-cancel');
  const btn = $(`#cast-${sp('Bless').key}`);
  ok(btn.getAttribute('aria-disabled') === 'true' && btn.title === 'Bless costs 5 from Oil, and 2 are left.', 'too little left: ' + btn.title);
  await click(`#cast-${sp('Bless').key}`); ok(res('Oil').left === 2 && !/^Cast Bless/.test(status()), 'and it can’t be cast');
  WASD.updateCharacter((r) => { r.combat.resourcesUsed = {}; });
  // A cleric's own Cure Wounds stays apart, with slots.
  const cleric = mk('Cleric', 3); cleric.spellcasting.spells = [{ name: 'Cure Wounds', prepared: true, cls: 'Cleric' }, { name: 'Shield', cls: 'Cleric' }]; WASD.addFeat(cleric, 'Lamp Keeper', 'Feat');
  const list = WASD.rules.derive(cleric).spellcasting.spells.filter((x) => x.name === 'Cure Wounds' || x.name === 'Shield');
  ok(list.length === 4 && new Set(list.map((x) => x.key)).size === 4 && list.filter((x) => x.charges).length === 1, 'the class’s own copies stay apart: ' + list.map((x) => x.key).join());
  // With spell slots too: both ways are offered.
  setPacks([{ id: 'lamp', name: 'Lamps', feats: [{ ...LAMP, spellSlots: true }] }]); await tick(100); WASD.addCharacter(cleric); await go('#/card/spellcasting');
  const own = WASD.character.spellcasting.spells.find((x) => x.name === 'Bless' && x.charges);
  ok(WASD.spellCast.castOptions(own).map((o) => o.value).join() === 'c1,1,2', 'a counter or a slot: ' + WASD.spellCast.castOptions(own).map((o) => o.label).join(' / '));
  // Counters that join another one: the joined counter pays.
  setPacks([{ id: 'lamp', name: 'Lamps', feats: [{ ...LAMP, resources: [{ name: 'Oil', uses: 3, recharge: 'long', addsTo: 'Second Wind' }] }] }]); await tick(100);
  const joined = mk('Fighter', 4); WASD.addFeat(joined, 'Lamp Keeper', 'Feat'); const j = WASD.rules.derive(joined).spellcasting.spells.find((x) => x.name === 'Cure Wounds');
  ok(j.charges.name === 'Second Wind' && j.charges.left === 4, `a counter that joined another: ${j.charges.name}, ${j.charges.left} left`);
  // The form has no fields for costs, but says them and keeps them.
  setPacks([{ id: 'lamp', name: 'Lamps', feats: [LAMP] }]); await go('#/content');
  const edit = async (change) => { $('[data-action="pack-edit"][data-kind="feats"]').click(); await tick(); for (let i = 0; i < 8 && $('#wizard-dialog').open; i++) { if ($('#featSpells')) await change(); await next(); } return K.list()[0].feats[0]; };
  const before = JSON.stringify(K.list()[0].feats[0]);
  ok(JSON.stringify(await edit(async () => ok(/kept when you save: Cure Wounds costs 1 from Oil, 1 more for each higher level up to 3rd; Bless costs 5 from Oil; Shield at will\./.test(body()), 'the form says the costs: ' + (/From the pack.{0,260}/.exec(body()) || [''])[0]))) === before, 'saving without a change keeps them, and 14 uses');
  const after = await edit(async () => { await put('#uses1-name', 'Lamp oil'); await put('#featSpells', 'Light, Cure Wounds, Shield'); });
  ok(after.resources[0].name === 'Lamp oil' && after.spellCosts.map((x) => `${x.spell} ${x.counter || ''}`).join() === 'Cure Wounds Lamp oil,Shield ', 'a renamed counter and a removed spell: ' + JSON.stringify(after.spellCosts));
  ok(/Cure Wounds costs 1 from Lamp oil/.test(WASD.featUI.applied(WASD.featData('Lamp Keeper')).join('; ')), 'the Feats tab says them too');
}

async function featPowers() {
  // Two made-up feats: a counter that gives advantage on everything, and a switch that makes weapons better.
  const SEE = { name: 'Long Look', summary: 'You look ahead.', resources: [{ name: 'Look', prof: 1, recharge: 'short' }], powers: [{ name: 'Look Ahead', text: 'Bonus action, until your next turn.', spends: 'Look', advantage: ['attack', 'check', 'save'] }] };
  const EDGE = { name: 'Keen Grip', summary: 'A better grip.', powers: [{ name: 'Grip', text: 'Objects take a critical hit.', weapon: 'halfProf', stays: true }] };
  setPacks([{ ...K.check(fileOf({ feats: [SEE, EDGE] })).pack, id: 'fp' }]); await tick(100);
  ok(K.list()[0].feats[0].powers[0].level === undefined && /Grip \(a power to switch on, on the Combat card: \+ half your proficiency bonus to hit and damage/.test(WASD.featUI.applied(WASD.featData('Keen Grip')).join()) && /advantage on attack rolls, ability checks and saving throws/.test(WASD.featUI.applied(WASD.featData('Long Look')).join()), 'the Feats tab says what the powers do: ' + WASD.featUI.applied(WASD.featData('Long Look')).join('; '));
  ok(/should be one of/.test(K.check(fileOf({ feats: [{ ...SEE, powers: [{ name: 'X', text: 'x', advantage: ['luck'] }] }] })).error || 'kept') || !JSON.stringify(K.check(fileOf({ feats: [{ ...SEE, powers: [{ name: 'X', text: 'x', advantage: ['luck'] }] }] }))).includes('"luck"'), 'an unknown kind of roll isn’t taken');
  // Fighter 9: proficiency +4, so +2. A plain longsword, a +1 longsword and a +3 one.
  const raw = mk('Fighter', 9); WASD.addFeat(raw, 'Long Look', 'Feat'); WASD.addFeat(raw, 'Keen Grip', 'Feat');
  [['plain', 0], ['one', 1], ['three', 3]].forEach(([id, n]) => {
    raw.equipment.items.push({ id, name: `Sword ${id}`, kind: 'weapon', equipped: true, srd: 'longsword', modifiers: n ? [{ stat: 'toHit', value: n }, { stat: 'damage', value: n }] : [] });
    raw.combat.attacks.push({ id: `at-${id}`, itemId: id, name: `Sword ${id}`, srd: 'longsword', ability: 'str', damage: [{ dice: '1d8', type: 'slashing' }] });
  });
  WASD.addCharacter(raw); await go('#/card/combat');
  const at = (id) => { const a = C().attacks.find((x) => x.id === id); return [a.toHit, a.damage[0].bonus]; };
  const ids = ['at-plain', 'at-one', 'at-three', 'unarmed']; const before = ids.map(at);
  const gained = () => ids.map((id, i) => at(id).map((v, k) => v - before[i][k]).join('/')).join(' ');
  ok(/Class and feat powers/.test(page()) && $('#power-pack-feat-keen-grip-grip').getAttribute('aria-pressed') === 'false', 'a feat’s power is a button on the Combat card');
  await click('#power-pack-feat-keen-grip-grip');
  ok(gained() === '2/2 1/1 0/0 2/2' && /^Grip on: \+2 to hit and damage with weapons, natural weapons and unarmed strikes \(added for you\)/.test(status()) && focusId() === 'power-pack-feat-keen-grip-grip', `the higher of the two bonuses counts: ${gained()} | ${status()}`);
  ok(/Grip \+2 to hit and damage/.test(C().attacks.find((x) => x.id === 'at-plain').note) && !/Grip/.test(C().attacks.find((x) => x.id === 'at-three').note), 'the attack says where it comes from');
  const use = document.querySelector('[data-action="res-use"][data-res]') && [...document.querySelectorAll('[data-action="res-use"]')].find((x) => /Look Ahead/.test(x.textContent + x.getAttribute('aria-label')));
  use.click(); await tick(120);
  const fx = () => [C().attacks.find((x) => x.id === 'at-plain').effects.adv, score('wis').checkEffects.adv, score('dex').saveEffects.adv].map((x) => x.join()).join('|');
  ok(fx() === 'Look Ahead|Look Ahead|Look Ahead' && res('Look').left === 3, `advantage on all d20 rolls, one use spent: ${fx()} | ${status()}`);
  await click('#roll-hit-at-plain'); ok(/advantage: \d+ and \d+\).*from Look Ahead/.test(WASD.lastRoll.lines[0]), 'the roll uses it: ' + WASD.lastRoll.lines[0]);
  [...document.querySelectorAll('[data-action="res-use"]')].find((x) => /Look Ahead/.test(x.textContent + x.getAttribute('aria-label'))).click(); await tick(120);
  ok(fx() === '||' && res('Look').left === 3 && /Look Ahead ended/.test(status()), 'ending it is free');
  await click('#short-rest'); if ($('#confirm-dialog').open) await click('#confirm-yes'); for (let i = 0; i < 4 && $('#wizard-dialog').open; i++) await next(); await tick(120);
  ok(res('Look').left === 4 && gained() === '2/2 1/1 0/0 2/2', 'a short rest gives the uses back, and the grip stays on');
  // Natural weapons too: a form's claws, and a beast's bite in Wild Shape. Proficiency +4 gives +2.
  const row = (r, id) => { const a = WASD.rules.derive(r).combat.attacks.find((x) => x.id === id); return a && [a.toHit, a.damage[0].bonus]; };
  const diff = (r, id) => { const on = row(r, id); r.combat.active = {}; const off = row(r, id); return on && off ? on.map((v, i) => v - off[i]).join('/') : `no ${id}`; };
  K.change((p) => { p[0].feats.push(K.check(fileOf({ feats: [{ name: 'Clawed', summary: 'Claws.', forms: [{ name: 'Half Beast', attacks: [{ name: 'Claws', ability: ['str', 'dex'], dice: '1d8', type: 'slashing' }] }, { name: 'Whole Beast', beast: 'Tiger' }] }] })).pack.feats[0]); }); await tick(100);
  const shaped = (name) => { const r = JSON.parse(JSON.stringify(WASD.raw)); WASD.addFeat(r, 'Clawed', 'Feat'); r.combat.form = { feat: 'Clawed', name }; return r; };
  const tiger = shaped('Whole Beast'); const bite = (WASD.rules.derive(tiger).combat.attacks.find((x) => /Bite/.test(x.name)) || {}).id;
  ok(diff(shaped('Half Beast'), 'form-claws') === '2/2' && diff(tiger, bite) === '2/2', `claws and a beast’s bite get it too: ${diff(shaped('Half Beast'), 'form-claws')}, ${bite}`);
  K.change((p) => { p[0].feats.pop(); }); await tick(100);
  await click('#power-pack-feat-keen-grip-grip'); ok(gained() === '0/0 0/0 0/0 0/0', 'switched off: the usual numbers');
  K.change((p) => { p[0].on = false; }); await tick(100); ok(!(WASD.character.packPowers || []).length, 'a pack that is off: no powers');
  // Made and edited in the form.
  K.change((p) => { p[0].on = true; }); await go('#/content');
  const was = JSON.stringify(K.list()[0].feats);
  for (const n of [0, 1]) { document.querySelectorAll('[data-action="pack-edit"][data-kind="feats"]')[n].click(); await tick(); for (let i = 0; i < 8 && $('#wizard-dialog').open; i++) await next(); }
  ok(JSON.stringify(K.list()[0].feats) === was, 'editing without changes keeps them: ' + JSON.stringify(K.list()[0].feats).slice(0, 600));
}

async function namesAndFiles() {
  setPacks([{ id: 'a', name: 'A', feats: [FEAT, { ...FEAT, name: 'Lost', spells: ['Nowhere Spell'], spellAbility: 'wis' }], backgrounds: [BG], items: [ITEM] }, { id: 'b', name: 'B', feats: [{ ...FEAT, name: 'TESTED' }, { ...FEAT, name: 'grappler' }], backgrounds: [BG], items: [ITEM] }]);
  await go('#/content'); await click('#packs-open-all');
  ok((page().match(/Not used: this name is already in the pack A/g) || []).length === 3 && (page().match(/Not used: this name is already in the free rules/g) || []).length === 1 && /Spell not found: Nowhere Spell/.test(page()), 'the first pack wins a name, and a missing spell is named');
  ok(Object.keys(WASD.FEATS).sort().join() === 'Grappler,Lost,Tested' && !WASD.FEATS.Grappler.pack && K.items().length === 1, 'what is in use');
  const everything = K.check(fileOf({
    feats: [{ ...FEAT, name: 'Either', prerequisite: { int: 13, wis: 15 }, prerequisiteAny: true, prerequisiteCasts: true, prerequisiteArmor: 'heavy', repeatable: true, pick: { cantrips: 2, skillsOrTools: 2 }, spellClass: 'Bard', cantripsAttack: true, mediumArmor: { maxDex: 3, stealth: true }, unarmedDie: 'd6', powerAttack: { weapons: 'heavy', hit: -5, damage: 10 }, spellAbility: 'cha', resources: [{ name: 'Die', uses: 1, recharge: 'short', addsTo: 'Dice' }] }, { ...FEAT, prerequisite: { str: 13, dex: 13 }, raise: { from: ['str'], by: 2, save: true }, modifiers: [{ stat: 'str', set: 19 }, { stat: 'speed', value: 10 }], armorProf: ['heavy'], weaponProf: ['martial'], skills: ['Arcana'], saves: ['wis'], tools: ['A'], languages: ['B'], pick: { skills: 1, expertise: 1, tools: 1, languages: 1, weapons: 2, cantrips: 1, spells: 1 }, resources: [{ name: 'U', uses: 12, recharge: 'long' }], spells: ['Bless'], spellAbility: 'wis', spellSlots: true }],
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
  ok(d.abilities[0].score === 19 && d.abilities[0].base === 18 && d.combat.speed === 40 && d.combat.resources.find((x) => x.name === 'U').max === 12 && d.choices.filter((g) => /^feat/.test(g.id)).length === 7 && d.abilities.find((a) => a.key === 'wis').saveProficient !== false, 'all of it is applied');
  K.change((p) => { p.length = 0; }); await go('#/content'); ok(/No packs yet/.test(page()) && Object.keys(WASD.FEATS).join() === 'Grappler' && Object.keys(WASD.backgrounds).join() === 'Acolyte', 'no packs: only the SRD again');
}

(async () => {
  try {
    WASD.resetCharacter(); WASD.hub.resetOrder(); await tick();
    for (const part of [checkingFiles, featForm, levelUp, featSpells, featsTab, packOffAndEdit, backgrounds, packItems, backgroundSkills, pairs, featRules, raceFeatAndMore, aimAndArmor, weaponsAndFists, powerRows, featPowers, spellCosts, namesAndFiles]) {
      try { await part(); } catch (e) { log('EXCEPTION', part.name, e && e.stack); if ($('#wizard-dialog').open) await click('#wizard-cancel'); }
    }
  } catch (e) { log('EXCEPTION', e && e.stack); }
  const pre = document.createElement('pre'); pre.id = 'test-out'; pre.textContent = out.join('\n'); document.body.appendChild(pre);
})();
