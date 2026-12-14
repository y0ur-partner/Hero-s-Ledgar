// Forms suite: forms a content pack's feat lets a character change into (js/play/transform.js, js/core/rules.js), on the Combat card,
// in the feat form, in print and in the Library. Everything here is made up for the tests (no rulebook text) except the SRD wolf.
// Expected numbers are worked out by hand from the SRD 5.1 (2014 rules).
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
const error = () => ($('#wizard-error').hidden ? '' : $('#wizard-error').textContent);
const next = () => click('#wizard-next');
const focusId = () => document.activeElement.id;
const J = (o) => JSON.parse(JSON.stringify(o));
const K = WASD.packs;
const ch = () => WASD.character;
const C = () => ch().combat;
const skill = (n) => ch().skills.find((s) => s.name === n);
const ability = (k) => ch().abilities.find((a) => a.key === k).score;
const attack = (id) => C().attacks.find((a) => a.id === id);
const card = async (id) => { location.hash = `#/card/${id}`; await tick(150); };
const damage = async (n) => { await put('#hp-amount', String(n)); await click('#hp-damage'); };
const box = () => flat($('[aria-labelledby="forms-title"]'));
const pressed = () => $$('.wild-form [aria-pressed="true"]').map((x) => x.textContent.trim()).join();

const MOTH = { name: 'Moth Form', text: 'You have dusty wings.', modifiers: [{ stat: 'str', set: 19 }, { stat: 'ac', value: 1 }], ac: 15, speeds: [{ kind: 'fly', feet: 30 }, { kind: 'climb', feet: 'walk' }],
  attacks: [{ name: 'Wing Edge', ability: ['str', 'dex'], dice: '1d6', type: 'slashing', range: '10 ft.', note: 'Dusty' }], noSpells: true, regain: 4, exhaustion: 1 };
const WOLF = { name: 'Wolf Form', beast: 'wolf', modifiers: [{ stat: 'dex', set: 19 }, { stat: 'speed', value: 10 }] };
const SHIFT = { name: 'Moon Shape', summary: 'You change shape.', forms: [MOTH, WOLF] };
const fileOf = (more) => JSON.stringify({ format: 'heros-ledger-pack', version: 1, id: 'moon', name: 'Moon pack', feats: [{ ...SHIFT, ...more }] });
const bad = (form) => K.check(fileOf({ forms: [form] })).error || '';
const setPacks = (...feats) => K.change((p) => { p.length = 0; if (feats.length) p.push({ ...K.check(fileOf()).pack, feats: feats.map((x) => J(K.check(fileOf(x)).pack.feats[0])), on: true }); });

function build(className, level) {
  const f = { charName: 'Moss', className, race: 'Human' };
  ['str', 'dex', 'con', 'int', 'wis', 'cha'].forEach((k, i) => { f['score-' + k] = String([15, 14, 13, 12, 10, 8][i]); }); // a Human: 16, 15, 14, 13, 11, 9
  const r = WASD.newCharacter.build(f);
  for (let i = 1; i < level; i++) WASD.gainLevel(r, className);
  r.combat.hp = { current: 30, max: 30, temp: 0 };
  WASD.addFeat(r, 'Moon Shape', 'Level 4');
  return r;
}
async function play(className, level) { WASD.addCharacter(build(className, level)); await tick(); await card('combat'); }

function checking() {
  const r = K.check(fileOf());
  ok(!r.error && r.pack.feats[0].forms[1].beast === 'Wolf' && r.pack.feats[0].forms.length === 2, 'a feat with two forms; the beast’s name as in the free rules ' + r.error);
  ok(/no beast called “Dragon”/.test(bad({ name: 'A', beast: 'Dragon' })) && /name/.test(bad({})) && /can’t be read/.test(bad('x')), 'an unknown beast, or a form without a name, is refused');
  ok(/choose the ability/.test(bad({ name: 'A', attacks: [{ name: 'B', dice: '1d6', type: 'fire' }] })) && /2d6/.test(bad({ name: 'A', attacks: [{ name: 'B', ability: 'str', dice: 'six', type: 'fire' }] })) && /one of/.test(bad({ name: 'A', attacks: [{ name: 'B', ability: 'str', dice: '1d6', type: 'cute' }] })), 'natural weapons need an ability, dice and a damage type');
  ok(/Armor Class/.test(bad({ name: 'A', ac: 40 })) && /exhaustion/.test(bad({ name: 'A', exhaustion: 9 })) && /gives back/.test(bad({ name: 'A', regain: -1 })), 'numbers are checked');
  ok(/two forms are called/.test(K.check(fileOf({ forms: [{ name: 'A' }, { name: 'a' }] })).error) && /same name/.test(bad({ name: 'A', attacks: [{ name: 'B', ability: 'str', dice: '1d6', type: 'fire' }, { name: 'b', ability: 'str', dice: '1d6', type: 'fire' }] })), 'no two forms or natural weapons with one name');
  const odd = K.check(fileOf({ forms: [{ ...MOTH, evil: 1 }] })).pack.feats[0].forms[0];
  ok(!('evil' in odd) && Object.keys(K.check(fileOf({ forms: [{ name: 'A' }] })).pack.feats[0].forms[0]).join() === 'name', 'only known fields are kept');
}

async function changing() {
  setPacks(SHIFT);
  await play('Fighter', 5); // proficiency +3, chain mail: AC 16
  ok(/Form: normal/.test(box()) && pressed() === 'Normal form' && $('#form-take-0').textContent === 'Moth Form' && $('#form-take-1').textContent === 'Wolf Form', 'the Combat card has a button for each form: ' + box());
  ok(C().armorClass === 16 && ability('str') === 16 && !C().form, 'normal numbers before');
  await click('#form-take-0');
  ok(C().form.name === 'Moth Form' && focusId() === 'form-take-0' && pressed() === 'Moth Form', 'pressed, and the focus stays');
  ok(/Moss changes into Moth Form\. AC 17, HP 30 of 30, speed 30 feet\. No spells in this form\./.test(status()), 'said: ' + status());
  ok(ability('str') === 19 && C().armorClass === 17, 'Strength 19; chain mail 16 is more than the form’s 15, +1 counts');
  ok(C().otherSpeeds.map((x) => `${x.kind} ${x.feet} ${x.note}`).join() === 'climb 30 Moth Form,fly 30 Moth Form', 'climbing like walking, and flying: ' + C().otherSpeeds.map((x) => `${x.kind} ${x.feet} ${x.note}`).join());
  const a = attack('form-wing-edge');
  ok(a && C().attacks[0] === a && a.toHit === 7 && a.damage[0].dice === '1d6' && a.damage[0].bonus === 4 && a.damage[0].type === 'slashing' && a.range === '10 ft.' && /Dusty/.test(a.note), 'the natural weapon is first: 4 (Strength) + 3');
  ok(attack('longsword').toHit === 7 && /unless already higher|Strength 19/.test(box()) && /fly 30 ft/.test(box()), 'weapons use the new Strength; the box says what changed');
  await click('#form-take-0'); ok(/already in Moth Form/.test(status()), 'pressing it again changes nothing');

  // Hit points: the character's own, also at 0; regaining only at half or less.
  await click('#form-regain'); ok(C().hp.current === 30 && /Only at half the hit points or less: 15 of 30/.test(status()), status());
  await damage(16); await click('#form-regain'); ok(C().hp.current === 20 && /regains 6 hit points\. HP 20 of 30/.test(status()), '4 + 2 (Constitution): ' + status());
  await click('#hp-undo'); ok(C().hp.current === 14 && C().form.name === 'Moth Form', 'Undo takes the healing back, not the form');
  await damage(14); ok(C().hp.current === 0 && C().form, 'dropping to 0 doesn’t end the form'); await click('#form-regain'); ok(C().hp.current === 0 && /At 0 hit points/.test(status()), 'nothing at 0');
  await click('#hp-undo'); await click('#hp-undo');

  // Leaving it: a level of exhaustion, which Undo takes back with the change.
  await click('#form-take-1'); ok(C().form.name === 'Wolf Form' && C().exhaustion === 1 && /Leaving Moth Form gives 1 level of exhaustion: now 1/.test(status()), 'changing into another form ends it: ' + status());
  await click('#hp-undo'); ok(C().form.name === 'Moth Form' && C().exhaustion === 0, 'Undo');
  await click('#form-normal'); ok(!C().form && C().exhaustion === 1 && /back in normal form/.test(status()) && focusId() === 'form-normal' && C().armorClass === 16 && ability('str') === 16, 'and back to normal: ' + status());
  await click('#form-normal'); ok(/already in normal form/.test(status()), 'already normal');
  WASD.updateCharacter((r) => { r.combat.exhaustion = 6; r.combat.form = { feat: 'Moon Shape', name: 'Moth Form' }; }); await tick(); await click('#form-normal'); ok(C().exhaustion === 6, 'never more than 6 levels');
  WASD.updateCharacter((r) => { r.combat.exhaustion = 0; }); await tick();
}

async function beast() {
  // The wolf: AC 13, Strength 12, Dexterity 15, Constitution 12, speed 40, bite +4 and 2d4 + 2, Perception +3, Stealth +4.
  await click('#form-take-1');
  ok(['str', 'dex', 'con', 'int', 'wis', 'cha'].map(ability).join() === '12,19,12,13,11,9', 'the wolf’s body with Dexterity 19, your own mind');
  ok(C().armorClass === 14 && C().armorName === 'Wolf, natural armor' && C().speed === 50, '10 + 4 is more than the wolf’s 13; speed 40 + 10: ' + C().armorClass + ' ' + C().armorName + ' ' + C().speed);
  ok(C().hp.current === 30 && C().hp.max === 30 && !C().hp.own, 'the hit points stay your own');
  ok(C().attacks.map((a) => a.id).join() === 'beast-bite' && attack('beast-bite').toHit === 6 && attack('beast-bite').damage[0].bonus === 4, 'the bite, 2 better for the higher Dexterity: ' + C().attacks.map((a) => a.id + a.toHit).join());
  ok(skill('Stealth').bonus === 7 && skill('Stealth').proficiency === 'proficient' && skill('Perception').bonus === 3, 'proficient in the wolf’s skills: Stealth 4 + 3');
  ok(/Pack Tactics/.test(box()) && /Keen Hearing and Smell/.test(box()) && /Senses: passive Perception 13/.test(box()), 'the wolf’s traits are shown');
  ok(!$('#form-gear').checked, 'equipment merges into the form'); await click('#form-gear');
  ok(C().form.gear && C().armorClass === 16 && attack('longsword') && attack('beast-bite') && /Equipment is worn and works\. AC 16/.test(status()) && focusId() === 'form-gear', 'worn: the chain mail and the longsword work: ' + status());
  await click('#form-gear'); ok(!C().form.gear && !attack('longsword'), 'and not again');
  await damage(30); ok(C().hp.current === 0 && C().form, 'at 0 you are still a wolf'); await click('#hp-undo');
  WASD.updateCharacter((r) => { delete r.combat.form; }); await tick();
  ok(ability('str') === 16, 'your own numbers are back');
}

async function blocked() {
  await play('Wizard', 5); // 15 Dexterity: AC 12
  await click('#form-take-0'); ok(C().armorClass === 16 && C().armorName === 'Moth Form', 'without armor the form’s 15, and 1: ' + C().armorClass + ' ' + C().armorName);
  await card('spellcasting'); ok(/You can’t cast spells in Moth Form/.test(flat($('main'))), 'the Spellcasting card says why not');
  ok($$('[data-action="cast-spell"]').length > 3 && $$('[data-action="cast-spell"]').every((b) => b.getAttribute('aria-disabled') === 'true'), 'no casting in a form without spells');
  await click('#level-up-btn'); ok(/Moth Form.*Press Normal form on the Combat card first/.test(status()), 'Level Up waits: ' + status());
  // Print leaves the form out, and lists the forms.
  location.hash = '#/print'; await tick(200); const sheet = flat($('#sheet'));
  ok(/Armor Class 12/i.test(sheet) && /Moth Form Moon Shape Strength 19 \(unless already higher\); \+1 AC; Armor Class at least 15/.test(sheet) && /Wolf Form Moon Shape the statistics of a wolf/.test(sheet), 'the printed sheet: ' + (sheet.match(/Forms.{0,200}/i) || [''])[0]);
  // A druid: Wild Shape ends the form, and the form's buttons wait while in Wild Shape.
  await play('Druid', 4); await click('#form-take-0'); await click('#res-use-wildshape'); await put('#beast-name', 'Wolf'); await next();
  ok(C().wildshape && !C().form && !WASD.raw.combat.form && !$('#forms-title'), 'Wild Shape takes its place');
  await click('#wild-back'); ok(/Form: normal/.test(box()), 'and the buttons are back');
}

async function without() {
  await play('Fighter', 5); await click('#form-take-0');
  const { raw } = WASD.getCharacterData(); const d = (f) => { const x = J(raw); x.combat.form = f; return WASD.rules.derive(x).combat; };
  ok(!d('x').form && !d({ feat: 'constructor', name: 'a' }).form && !d({ feat: 'Moon Shape', name: 'Nope' }).form && d({ feat: 'Moon Shape', name: 'Moth Form' }).form, 'an unknown form does nothing');
  ok(!WASD.checkImport(JSON.stringify({ character: raw, history: [] })).error, 'a character in a form can be exported and imported');
  setPacks(); await tick(); ok(!C().form && C().armorClass === 16 && !$('.wild-form'), 'without the pack: normal numbers and no buttons');
  setPacks(SHIFT); await tick(); ok(C().form && C().armorClass === 17, 'and the form is back with it');
  // Two feats with a form of the same name: the buttons say which feat.
  setPacks(SHIFT, { ...SHIFT, name: 'Sun Shape' }); WASD.updateCharacter((r) => WASD.addFeat(r, 'Sun Shape', 'x')); await tick();
  ok($('#form-take-0').textContent === 'Moth Form (Moon Shape)' && $('#form-take-2').textContent === 'Moth Form (Sun Shape)' && pressed() === 'Moth Form (Moon Shape)', 'same names are told apart');
  // Unarmed strikes with Dexterity.
  setPacks({ name: 'Moon Shape', summary: 'x', unarmedDie: 'd4', unarmedDex: true }); const r = build('Wizard', 1); r.abilityScores.str = 8; WASD.addCharacter(r); await tick();
  ok(attack('unarmed').toHit === 4 && attack('unarmed').damage[0].bonus === 2, 'an unarmed strike with Dexterity: ' + attack('unarmed').toHit);
  r.equipment.items.push({ id: 'cm', name: 'Chain mail', kind: 'armor', qty: 1, equipped: true, armor: { base: 16, addDex: false }, modifiers: [] }); ok(WASD.rules.derive(r).combat.attacks.find((a) => a.id === 'unarmed').toHit === 1, 'not in heavy armor');
}

async function editing() {
  setPacks(SHIFT); location.hash = '#/content'; await tick(200);
  await click('[data-action="pack-edit"][data-kind="feats"]');
  for (let i = 0; i < 4; i++) await next();
  ok(/Forms \(optional\)/.test($('#wizard-heading').textContent) && $('#form1-name').value === 'Moth Form' && $('#form1-changes').value === 'Strength 19, +1 AC' && $('#form1-speeds').value === 'fly 30, climb walk' && $('#form1-weapons').value === 'Wing Edge, 1d6 slashing, Strength or Dexterity, 10 ft.' && $('#form1-noSpells').checked && $('#form2-beast').value === 'Wolf' && $('#form1-exhaustion').value === '1', 'Edit shows the forms: ' + $('#form1-changes').value + ' | ' + $('#form1-weapons').value);
  await next(); ok(/Moth Form \(a button on the Combat card\)/.test(flat($('#wizard-body'))), 'the review names them'); await next();
  ok(JSON.stringify(K.list()[0].feats[0].forms) === JSON.stringify(K.check(fileOf()).pack.feats[0].forms), 'saving without a change keeps everything, the note too ' + JSON.stringify(K.list()[0].feats[0].forms).slice(0, 300));
  await click('[data-action="pack-edit"][data-kind="feats"]'); for (let i = 0; i < 4; i++) await next();
  await put('#form1-changes', 'Strenght 19'); await next(); ok(/“Strenght 19” can’t be read/.test(error()) && focusId() === 'form1-changes', error());
  await put('#form1-changes', 'Dexterity +2, −1 AC, 10 Wisdom'); await next(); ok(/“10 Wisdom”/.test(error()), error());
  await put('#form1-changes', 'Dexterity +2, −1 AC, Wisdom 18'); await put('#form1-weapons', 'Sting, 1d4 cute, Strength'); await next(); ok(/Sting.*can’t be read/.test(error()), error());
  await put('#form1-weapons', 'Dust, 2d4 poison, Constitution, ranged, 30 ft.'); await put('#form1-speeds', 'hop 30'); await next(); ok(/“hop 30”/.test(error()), error());
  await put('#form1-speeds', 'swim 40'); await put('#form1-ac', '99'); await next(); ok(/from 1 to 30/.test(error()), error()); await put('#form1-ac', '');
  await click('#form2-remove'); await click('#form-add'); ok(focusId() === 'form3-name', 'a new form gets the focus'); await next(); ok(/Give the form a name/.test(error()), error()); await put('#form3-name', 'Bat Form'); await put('#form3-beast', 'Bat'); await next(); await next();
  const [a, b] = K.list()[0].feats[0].forms;
  ok(JSON.stringify(a.modifiers) === '[{"stat":"dex","value":2},{"stat":"ac","value":-1},{"stat":"wis","set":18}]' && a.attacks[0].ranged && a.attacks[0].ability[0] === 'con' && a.attacks[0].range === '30 ft.' && a.speeds[0].feet === 40 && !a.ac && b.name === 'Bat Form' && b.beast === 'Bat', 'saved: ' + JSON.stringify(a));
  location.hash = '#/library'; await tick(200); await put('#library-find', 'Moon Shape'); const e = $$('.library-entry').find((x) => /Moon Shape/.test(x.textContent)); e.open = true; await tick();
  ok(/Bat Form \(a button on the Combat card\): the statistics of a bat/.test(flat(e)), 'the Library says what the forms do');
}

setTimeout(async () => {
  try { checking(); await changing(); await beast(); await blocked(); await without(); await editing(); } catch (e) { log('EXCEPTION', e.stack); }
  const pre = document.createElement('pre'); pre.id = 'test-out'; pre.textContent = out.join('\n'); document.body.appendChild(pre);
}, 300);
