// Wild Shape suite: the SRD beasts (js/data/beasts.js) and what Wild Shape does (js/play/wild-shape.js, js/core/rules.js).
// Expected numbers are worked out by hand from the SRD 5.1 stat blocks and the 2014 rules.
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
const ch = () => WASD.character;
const C = () => ch().combat;
const raw = () => WASD.raw;
const skill = (n) => ch().skills.find((s) => s.name === n);
const ability = (k) => ch().abilities.find((a) => a.key === k);
const attack = (id) => C().attacks.find((a) => a.id === id);
const res = () => C().resources.find((x) => x.id === 'wildshape');
const open = async (card) => { location.hash = `#/card/${card}`; await tick(150); };
const damage = async (n) => { await put('#hp-amount', String(n)); await click('#hp-damage'); };
const heal = async (n) => { await put('#hp-amount', String(n)); await click('#hp-heal'); };
const beast = (n) => WASD.wildShape.beast(n);

function build(className, level, more) {
  const f = { charName: 'Moss', className, race: 'Human' };
  Object.entries(WASD.classData[className].suggested).forEach(([k, v]) => { f['score-' + k] = String(v); });
  const r = WASD.newCharacter.build(f);
  for (let i = 1; i < level; i++) WASD.gainLevel(r, className);
  r.combat.hp = { current: 30, max: 30, temp: 0 };
  if (more) more(r);
  return r;
}
async function play(className, level, more) { WASD.addCharacter(build(className, level, more)); await tick(); await open('combat'); }
async function shape(name, all) {
  await click('#res-use-wildshape');
  if (all) await put('#beast-pool', 'all');
  await put('#beast-name', name);
  await click('#wizard-next');
}

function data() {
  const list = WASD.BEASTS;
  ok(list.length === 86 && new Set(list.map((b) => b.name)).size === 86, '86 beasts from the SRD, each once');
  const avg = (expr) => { const m = /^(\d+)d(\d+)(?: ([+−]) (\d+))?$/.exec(expr); return m ? Math.floor((Number(m[1]) * (Number(m[2]) + 1)) / 2) + (m[4] ? Number(m[4]) * (m[3] === '−' ? -1 : 1) : 0) : NaN; };
  const badHp = list.filter((b) => Math.max(1, avg(b.hitDice)) !== b.hp).map((b) => `${b.name} ${b.hp} ${b.hitDice}`);
  ok(!badHp.length, 'every beast’s hit points are the average of its hit dice ' + badHp.join('; '));
  // Every number in front of dice in the text is their average: a digit read wrongly from the PDF would show here.
  const badDice = list.flatMap((b) => [...b.traits, ...b.actions].flatMap((a) => [...a.text.matchAll(/(\d+) \((\d+d\d+(?: [+−] \d+)?)\)/g)].filter((m) => Math.max(1, avg(m[2])) !== Number(m[1])).map((m) => `${b.name} ${a.name}: ${m[0]}`)));
  log('INFO averages that differ in the SRD itself: ' + (badDice.join('; ') || 'none'));
  ok(badDice.length <= 3, 'the damage averages match their dice');
  const passive = list.filter((b) => { const p = Number(/passive Perception (\d+)/.exec(b.senses)[1]); const w = Math.floor((b.scores.wis - 10) / 2); return p !== 10 + (b.skills.Perception === undefined ? w : b.skills.Perception); }).map((b) => b.name);
  ok(passive.length <= 2, 'passive Perception matches Wisdom and the Perception skill ' + passive.join());
  ok(list.every((b) => ['name', 'size', 'cr', 'hitDice', 'speed', 'senses', 'languages'].every((k) => typeof b[k] === 'string' && b[k]) && Object.keys(b.scores).length === 6 && Object.values(b.scores).every((n) => n >= 1 && n <= 30)), 'every entry is complete');
  ok(!list.some((b) => /[<>`]|##|PAGE|Not for resale/.test(JSON.stringify(b))), 'no page marks or unsafe characters in the text');
  // Every weapon attack becomes a row that can be rolled.
  const missing = list.filter((b) => b.actions.filter((a) => /Weapon Attack:/.test(a.text)).length !== WASD.wildShape.attacksOf(b).filter((a) => a.toHit !== null).length).map((b) => b.name);
  ok(!missing.length, 'every weapon attack can be rolled ' + missing.join());
  ok(list.every((b) => { const ids = WASD.wildShape.attacksOf(b).map((a) => a.id); return new Set(ids).size === ids.length; }), 'the rows of one beast have different ids');
  const none = list.flatMap((b) => WASD.wildShape.attacksOf(b).filter((a) => !a.damage.length).map((a) => `${b.name} ${a.name}`));
  ok(none.join() === 'Giant Spider Web (Recharge 5–6)', 'only the giant spider’s web has no damage: ' + none.join());
  ok(list.every((b) => { const s = WASD.wildShape.speedsOf(b.speed); return (s.walk || /^0 ft/.test(b.speed)) && s.other.length === b.speed.split(', ').length - 1; }), 'every speed is read');
  // A few by hand.
  const spider = WASD.wildShape.attacksOf(beast('Giant Spider'));
  ok(spider[0].toHit === 5 && spider[0].damage[0].dice === '1d8' && spider[0].damage[0].bonus === 3 && spider[1].id === 'beast-bite-poison' && spider[1].toHit === null && spider[1].damage[0].dice === '2d8' && /DC 11 Constitution save, half damage/.test(spider[1].note), 'giant spider: bite 1d8+3, its poison 2d8 in a row of its own');
  const snake = WASD.wildShape.attacksOf(beast('Flying Snake'))[0];
  ok(snake.damage.length === 2 && snake.damage[0].dice === '' && snake.damage[0].bonus === 1 && snake.damage[1].dice === '3d4' && snake.damage[1].type === 'poison', 'flying snake: 1 piercing and 3d4 poison');
  const elk = WASD.wildShape.attacksOf(beast('Elk'));
  ok(elk.length === 3 && elk[2].id === 'beast-charge' && elk[2].damage[0].dice === '2d6', 'elk: the charge’s extra 2d6 is a row');
  const names = (lv) => list.filter((b) => WASD.wildShape.allowed(b, lv)).map((b) => b.name);
  ok(names(2).includes('Wolf') && names(2).includes('Panther') && !names(2).includes('Constrictor Snake') && !names(2).includes('Owl') && !names(2).includes('Black Bear'), 'level 2: challenge 1/4, no swimming or flying speed');
  ok(names(4).includes('Black Bear') && names(4).includes('Crocodile') && !names(4).includes('Giant Wasp') && !names(4).includes('Brown Bear'), 'level 4: challenge 1/2, swimming but no flying');
  ok(names(8).includes('Giant Eagle') && names(8).includes('Brown Bear') && !names(8).includes('Giant Boar'), 'level 8: challenge 1 and flying');
}

async function taking() {
  await play('Druid', 4);
  const wis = ability('wis').mod;
  const before = { ac: C().armorClass, con: ability('con').save, dc: ch().spellcasting.saveDC, attacks: C().attacks.map((a) => a.id).join() };
  ok(flat($('#res-use-wildshape')) === 'Choose a beast' && $('#res-use-wildshape').getAttribute('aria-label') === 'Choose a beast Wild Shape', 'the Wild Shape counter has a Choose a beast button');
  await click('#res-use-wildshape');
  ok($('#wizard-dialog').open && $$('#beast-name optgroup').map((g) => g.label).join() === 'Challenge 0,Challenge 1/8,Challenge 1/4,Challenge 1/2', 'a dialog with the beasts by challenge');
  ok(/no flying speed \(Druid 4\)/.test(flat($('#beast-name-hint'))) && !$$('#beast-name option').some((o) => o.value === 'Brown Bear'), 'only what level 4 allows');
  await click('#wizard-next');
  ok($('#wizard-error').textContent === 'Choose a beast.' && document.activeElement.id === 'beast-name', 'choosing nothing: an error, focus on the field');
  await put('#beast-name', 'Wolf');
  ok(/Pack Tactics/.test(flat($('#wizard-body'))) && document.activeElement.id === 'beast-name' && /^Wolf: AC 13, 11 hit points, speed 40 ft\. Bite \+4/.test($('#wizard-live').textContent), 'its stat block is shown and read out: ' + $('#wizard-live').textContent);
  await put('#beast-pool', 'all');
  ok($$('#beast-name option').length === 87 && $('#beast-name').value === 'Wolf', 'every beast, if the DM allows it');
  await put('#beast-pool', 'level');
  await click('#wizard-next');
  ok(C().wildshape && C().armorClass === 13 && C().hp.current === 11 && C().hp.max === 11 && C().speed === 40, 'a wolf: AC 13, 11 hit points, speed 40');
  ok(/Moss takes the form of a wolf\. AC 13, HP 11 of 11, speed 40 feet\..*Wild Shape: 1 of 2 left\./.test(status()), 'and it is announced: ' + status());
  ok(C().hp.own.current === 30 && raw().combat.hp.current === 30, 'the druid’s own hit points wait');
  ok(ability('str').score === 12 && ability('dex').score === 15 && ability('con').score === 12 && ability('wis').mod === wis, 'the wolf’s Strength, Dexterity and Constitution, your own Wisdom');
  ok(ability('con').save === 1 && ability('wis').save === wis + 2 && ability('int').saveProficient, 'saves: the wolf’s abilities, your proficiencies');
  ok(skill('Stealth').bonus === 4 && skill('Stealth').proficiency === 'proficient' && skill('Perception').bonus === wis + 2, 'you gain its skills, with your own Wisdom when that is better');
  ok(C().attacks.length === 1 && attack('beast-bite').toHit === 4 && WASD.rules.formatDamage(attack('beast-bite').damage) === '2d4+2 piercing' && /DC 11 Strength/.test(attack('beast-bite').note), 'its bite is the attack: +4, 2d4+2');
  ok(C().initiative === 2 && ch().equipment.items.some((i) => i.equipped), 'initiative with its Dexterity; the Equipment card still shows what you wear');
  ok(/Wild Shape: Wolf/.test(flat($('.wild-form'))) && /30 of 30/.test(flat($('.wild-form'))) && /Keen Hearing and Smell/.test(flat($('.wild-form'))) && /2 hours/.test(flat($('.wild-form'))), 'a box with its traits, the time and your own hit points');
  ok(/^Wild Shape: Wolf/.test(WASD.getCard('combat').summary(ch()).split(' · ').pop()) && flat($('#res-use-wildshape')) === 'Turn back', 'the summary says so; Use became Turn back');
  await click('#roll-hit-beast-bite'); ok(/Bite/.test(WASD.lastRoll.title) && /\+4/.test(WASD.lastRoll.lines.join()), 'roll to hit');
  await click('#roll-dmg-beast-bite'); ok(/piercing/.test(WASD.lastRoll.total), 'roll damage');
  await open('spellcasting');
  ok(/You can’t cast spells in Wild Shape/.test(flat($('#card-view-body'))) && $$('[data-action="cast-spell"]').every((b) => b.getAttribute('aria-disabled') === 'true'), 'no casting in Wild Shape');
  await click('#level-up-btn');
  ok(!$('#wizard-dialog').open && /Turn back/.test(status()), 'Level Up asks to turn back first');
  await open('combat');
  await click('#wild-back');
  ok(!C().wildshape && C().armorClass === before.ac && ability('con').save === before.con && ch().spellcasting.saveDC === before.dc && C().attacks.map((a) => a.id).join() === before.attacks, 'Turn back: everything as before');
  ok(/back in normal form\. HP 30 of 30/.test(status()) && document.activeElement.id === 'wild-choose', 'announced, focus on Choose a beast');
}

async function hitPoints() {
  await play('Druid', 4);
  await shape('Wolf');
  await damage(4); ok(C().hp.current === 7 && raw().combat.hp.current === 30 && /took 4 damage\. HP 7 of 11/.test(status()), 'damage goes to the beast');
  await heal(2); ok(C().hp.current === 9 && raw().combat.hp.current === 30, 'so does healing');
  await heal(50); ok(C().hp.current === 11, 'up to its maximum');
  await put('#temp-hp', '3'); await click('#temp-set');
  await damage(20);
  ok(!C().wildshape && C().hp.current === 24 && C().hp.temp === 0, '20 damage: 3 temporary, 11 the wolf’s, 6 carried over');
  ok(/3 absorbed by temporary HP\. The wolf form drops to 0 HP: Moss is back in normal form\. 6 damage carries over\. HP 24 of 30/.test(status()), status());
  await click('#hp-undo');
  ok(C().wildshape && C().hp.current === 11 && C().hp.temp === 3 && raw().combat.hp.current === 30, 'Undo brings the form back');
  await click('#hp-undo'); await click('#hp-undo'); await click('#hp-undo'); await click('#hp-undo');
  await click('#hp-undo');
  ok(!C().wildshape && res().left === 2, 'undoing the change of form gives the use back');
  await shape('Wolf');
  await damage(11); ok(!C().wildshape && C().hp.current === 30 && !/carries over/.test(status()), 'exactly 0: nothing carries over');
  await shape('Wolf'); ok(res().left === 0, 'two uses');
  await damage(41); ok(!C().wildshape && C().hp.current === 0 && /Moss is down at 0 HP/.test(status()) && !!$('#death-roll'), 'a big hit can take the druid to 0 too');
  await heal(30); await click('#short-rest'); ok(res().left === 2, 'a short rest brings the uses back');
  await shape('Wolf');
  await damage(71); ok(raw().combat.deathSaves.failures === 3, 'massive damage counts with your own maximum (71 − 11 − 30 = 30)');
  await click('#hp-undo');
  ok($('#spend-hit-die').getAttribute('aria-disabled') === 'true', 'your hit dice wait while you are in a form');
  // Concentration and falling unconscious
  await put('#condition-pick', 'unconscious'); await click('#condition-add');
  ok(!C().wildshape && /Unconscious: Wild Shape ends/.test(status()), 'falling unconscious ends it');
  await click('#cond-remove-unconscious');
  await heal(1); await damage(10);
  await shape('Wolf'); await damage(3);
  await click('#long-rest'); await click('#confirm-yes');
  ok(!C().wildshape && C().hp.current === 30 && res().left === 2, 'a long rest: normal form, all hit points');
}

async function more() {
  // Swimmers and flyers, speeds, AC with a class's Unarmored Defense, rage, and the capstones.
  await play('Druid', 8);
  await shape('Giant Eagle');
  ok(C().speed === 10 && C().otherSpeeds.length === 1 && C().otherSpeeds[0].kind === 'fly' && C().otherSpeeds[0].feet === 80 && /Fly 80 ft/.test(flat($('#card-view-body'))), 'a giant eagle: 10 ft, fly 80 ft');
  ok(C().attacks.map((a) => a.id).join() === 'beast-beak,beast-talons' && /Multiattack/.test(flat($('.wild-form'))), 'two attacks; Multiattack is in the box');
  await click('#wild-back');
  await shape('Giant Spider');
  ok($('#roll-hit-beast-web') && !$('#roll-dmg-beast-web') && attack('beast-bite-poison'), 'the web has a roll to hit and no damage; the bite’s poison has its own roll');
  WASD.combat.setCondition('poisoned', true); await tick();
  ok(attack('beast-bite').effects.dis.length === 1, 'conditions still count');
  WASD.combat.setCondition('poisoned', false); await tick();
  await click('#wild-back');
  await click('#short-rest');
  await shape('Frog'); ok(/This beast has no attacks/.test(flat($('#card-view-body'))), 'a frog has no attacks');
  await click('#wild-back');
  // Barbarian 1 / Druid 2: rage works in beast form (bonus damage, resistance), Unarmored Defense when it is better.
  WASD.addCharacter((() => { const r = build('Barbarian', 1, (x) => { x.equipment.items.forEach((i) => { i.equipped = false; }); }); WASD.gainLevel(r, 'Druid'); WASD.gainLevel(r, 'Druid'); return r; })()); await tick(); await open('combat');
  await shape('Wolf');
  ok(C().armorClass === 13, 'AC: the better of 13 and Unarmored Defense (10 + 2 + 1)');
  await click('#res-use-rage');
  const bite = attack('beast-bite');
  ok(C().raging && bite.damage[0].bonus === 2 && bite.toHit === 4, 'the wolf bites with Dexterity (+4): no rage damage');
  await click('#wild-back');
  await shape('Draft Horse');
  ok(C().raging && attack('beast-hooves').damage[0].bonus === 6, 'a draft horse kicks with Strength: 4 + 2 rage damage');
  await click('#wild-back');
  // Beast Spells (18) and Archdruid (20)
  await play('Druid', 18); await shape('Wolf');
  ok(C().wildshape.canCast && /Beast Spells/.test(flat($('.wild-form'))), 'Druid 18: Beast Spells, casting works');
  await play('Druid', 20); await shape('Wolf');
  ok(res().unlimited && !(raw().combat.resourcesUsed || {}).wildshape && /9|10 hours/.test(flat($('.wild-form'))) && flat($('#res-use-wildshape')) === 'Turn back', 'Druid 20: unlimited, up to 10 hours');
  // Items do nothing in the form, and their uses aren't lost.
  await play('Druid', 4, (r) => { r.equipment.items.push({ id: 'ring', name: 'Test ring', kind: 'accessory', qty: 1, equipped: true, modifiers: [{ stat: 'ac', value: 1 }, { stat: 'con', value: 2 }], charges: { max: 3, recharge: 'long' } }); });
  const own = C().hp.max;
  await shape('Wolf');
  ok(C().armorClass === 13 && C().hp.own.max === own && C().resources.some((x) => x.id === 'item-ring'), 'the equipment merges: no bonus, but your own maximum and its charges stay');
  await click('#wild-back'); ok(C().hp.max === own, 'and back');
}

async function saved() {
  await play('Druid', 4); await shape('Black Bear'); await damage(5);
  const { raw: r } = WASD.getCharacterData();
  const text = JSON.stringify({ character: r, history: [] });
  const again = WASD.checkImport(text);
  ok(!again.error && again.entries[0].raw.combat.wildshape.hp === 14, 'a character in Wild Shape can be exported and imported');
  const d = (w) => { const x = JSON.parse(text).character; x.combat.wildshape = w; return WASD.rules.derive(x).combat; };
  ok(!d({ beast: 'Dragon', hp: 5 }).wildshape && !d('Wolf').wildshape && !d({ beast: 'constructor' }).wildshape, 'an unknown form does nothing');
  ok(d({ beast: 'Wolf', hp: 999 }).hp.current === 11 && d({ beast: 'Wolf', hp: -4 }).hp.current === 11, 'impossible hit points: the beast’s own');
  const rogue = JSON.parse(JSON.stringify(window.KIRA)); rogue.combat.wildshape = { beast: 'Wolf', hp: 11 };
  ok(!WASD.rules.derive(rogue).combat.wildshape, 'a character who isn’t a druid has no form');
  // The Library lists them.
  location.hash = '#/library'; await tick(200);
  await put('#library-kind', 'beasts'); await put('#library-find', 'bear');
  ok($$('.library-entry summary strong').map((x) => x.textContent).join() === 'Black Bear,Brown Bear,Polar Bear', 'the Library has the beasts');
  $$('.library-entry')[1].open = true; await tick();
  ok(/Claws\. Melee Weapon Attack: \+5 to hit, reach 5 ft\., one target\. Hit: 11 \(2d6 \+ 4\) slashing damage\./.test(flat($$('.library-entry')[1])), 'with the whole stat block');
  await put('#library-find', 'pounce'); ok($$('.library-entry').length === 4, 'and finds them by a trait: ' + $$('.library-entry summary strong').map((x) => x.textContent).join());
  await click('#library-clear');
}

// The box on the Combat card, and what a druid subclass from a content pack can change. The circle is made up.
const K = WASD.packs;
const CIRCLE = { class: 'Druid', name: 'Circle of Tests', features: { 2: [{ name: 'Testing', summary: 'You test shapes.' }] }, columns: [{ label: 'Test die', values: { 2: '1d4', 6: '1d6' } }],
  wildShape: { cr: { 2: 1, 6: 2 }, bonusAction: true, heal: '1d8', elementals: 10 },
  powers: [{ name: 'Glow', level: 2, text: 'You glow.', spends: 'Wild Shape', group: 'Lights', freeSwitch: 10 }, { name: 'Shade', level: 2, text: 'You darken.', spends: 'Wild Shape', group: 'Lights', freeSwitch: 10, modifiers: [{ stat: 'ac', value: 1 }] },
    { name: 'Bark Skin Test', level: 2, text: 'Tough.', spends: 'Wild Shape', tempPerLevel: 4 }],
  attacks: [{ name: 'Glow Ray', level: 2, ability: 'wis', spell: true, die: 'Test die', type: 'radiant', range: '60 feet', power: 'Glow' }, { name: 'Plain Ray', level: 2, ability: 'wis', dice: '1d4', type: 'fire' }],
  extraDamage: [{ name: 'Thorns', level: 2, dice: '1d6', type: 'necrotic', power: 'Bark Skin Test' }] };
const fileOf = (more) => JSON.stringify({ format: 'heros-ledger-pack', version: 1, id: 'wild', name: 'Wild pack', subclasses: [{ ...CIRCLE, ...more }] });
const setPack = (more) => { const r = K.check(fileOf(more)); if (r.error) log('FAIL ' + r.error); K.change((p) => { p.length = 0; p.push({ ...r.pack, on: true }); }); };
const inCircle = (r) => { r.identity.subclass = 'Circle of Tests'; };
const slot = (l) => ch().spellcasting.slots.find((s) => s.level === l);

async function theBox() {
  await play('Druid', 1); ok(!$('.wild-form'), 'no box before level 2');
  await play('Fighter', 5); ok(!$('.wild-form'), 'nor for other classes');
  await play('Druid', 4);
  ok(/Wild Shape: normal form Choose a beast 2 of 2 uses left\. Action: a beast of challenge 1\/2 or lower, no flying speed, for up to 2 hours\./.test(flat($('.wild-form'))), 'the box: ' + flat($('.wild-form')));
  await click('#wild-choose'); await put('#beast-name', 'Wolf'); await click('#wizard-next');
  ok(C().wildshape && document.activeElement.id === 'wild-back', 'choosing from the box; the focus goes to Turn back');
  await click('#wild-back'); ok($('#wild-take-wolf') && res().left === 1, 'the wolf has a button now');
  await click('#wild-take-wolf'); ok(C().wildshape.name === 'Wolf' && res().left === 0 && document.activeElement.id === 'wild-back' && /takes the form of a wolf/.test(status()), 'one press, and it costs a use');
  await click('#wild-back'); ok($('#wild-take-wolf').getAttribute('aria-disabled') === 'true' && $('#wild-choose').getAttribute('aria-disabled') === 'true', 'none left: the buttons say so');
  await click('#wild-choose'); ok(!$('#wizard-dialog').open, 'and they do nothing');
  await click('#wild-take-wolf'); ok(!C().wildshape && res().left === 0, 'nor does the wolf’s');
  WASD.updateCharacter((r) => { r.combat.resourcesUsed = {}; r.combat.beasts = ['Dragon', 'Wolf', 'Wolf', 7, 'Cat', 'Rat', 'Bat', 'Owl']; }); await tick();
  ok($$('[data-action="wild-take"]').map((b) => b.dataset.beast).join() === 'Wolf,Cat,Rat,Bat', 'the last four, unknown names left out');
  await click('#wild-take-rat'); ok(raw().combat.beasts.join() === 'Rat,Wolf,Cat,Bat', 'the newest first');
  await click('#wild-back');
}

async function elementals() {
  const avg = (d, k, b) => Math.floor((d * (k + 1)) / 2) + b;
  ok(WASD.ELEMENTALS.map((b) => `${b.name} ${b.ac} ${b.hp}`).join() === 'Air Elemental 15 90,Earth Elemental 17 126,Fire Elemental 13 102,Water Elemental 14 114', 'the four elementals of the SRD');
  ok(WASD.ELEMENTALS.every((b) => { const m = /^(\d+)d(\d+) \+ (\d+)$/.exec(b.hitDice); return avg(Number(m[1]), Number(m[2]), Number(m[3])) === b.hp && WASD.wildShape.attacksOf(b).filter((a) => a.toHit !== null).length === 1; }), 'hit points match their dice, one attack each');
  ok(WASD.wildShape.speedsOf('0 ft., fly 90 ft. (hover)').other[0].feet === 90, 'a hovering speed is read');
}

async function circle() {
  const err = (more) => K.check(fileOf(more)).error || '';
  ok(/only a Druid/.test(err({ class: 'Monk', features: {} , columns: [], powers: [], attacks: [], extraDamage: [] })) && /1 to 8/.test(err({ wildShape: { cr: { 2: 40 } } })) && /2d6/.test(err({ wildShape: { heal: 'lots' } })) && /can’t be read/.test(err({ wildShape: 'x' })), 'Wild Shape rules are checked');
  ok(/temporary hit points/.test(err({ powers: [{ name: 'A', text: 'x', tempPerLevel: 99 }] })) && !K.check(fileOf({ powers: [{ name: 'A', text: 'x', freeSwitch: 5 }] })).pack.subclasses[0].powers[0].freeSwitch, 'and powers; a free change needs a group');
  setPack();
  // Level 2: challenge 1 now, but still no flying or swimming.
  await play('Druid', 2, inCircle);
  ok(/Bonus action: a beast of challenge 1 or lower, no flying or swimming speed, for up to 1 hour/.test(flat($('.wild-form'))), flat($('.wild-form')));
  await click('#wild-choose'); const names = $$('#beast-name option').map((o) => o.value);
  ok(names.includes('Brown Bear') && !names.includes('Giant Eagle') && !names.includes('Giant Toad') && !names.includes('Air Elemental') && /It is a bonus action/.test(flat($('#wizard-body'))), 'a brown bear, but no giant eagle');
  await put('#beast-name', 'Brown Bear'); await click('#wizard-next');
  // A brown bear has 34 hit points. A level 1 slot gives 1d8.
  await click('#wild-heal-1'); ok(/at full hit points: 34 of 34\. Nothing was spent/.test(status()) && slot(1).used === 0, status());
  await damage(20); const before = slot(1).used; await click('#wild-heal-1');
  ok(C().hp.current > 14 && C().hp.current <= 22 && slot(1).used === before + 1 && /Regained \d hit points\. HP \d+ of 34\. Level 1 slots: 2 of 3 left/.test(status()) && C().hp.own.current === 30, 'a slot heals the bear: ' + status());
  await click('#wild-heal-1'); await click('#wild-heal-1'); ok(/No spell slots left/.test(flat($('.wild-form'))) && !$('#wild-heal-1') && document.activeElement.id === 'wild-back', 'no slots left; the focus isn’t lost');
  await click('#wild-back');
  // Level 10: challenge 2 and the elementals, which take two uses.
  await play('Druid', 10, inCircle); await click('#wild-choose');
  ok($$('#beast-name optgroup').pop().label === 'Elementals (2 uses of Wild Shape)' && $$('#beast-name option').some((o) => o.value === 'Polar Bear'), 'elementals are in the list');
  await put('#beast-name', 'Fire Elemental'); ok(/Damage Immunities ?fire, poison/.test(flat($('#wizard-body'))) && /Large elemental, neutral/.test(flat($('#wizard-body'))), 'with the whole stat block'); await click('#wizard-next');
  ok(C().wildshape.name === 'Fire Elemental' && res().left === 0 && C().hp.max === 102 && C().armorClass === 13 && attack('beast-touch').toHit === 6 && /Damage Immunities: fire, poison/.test(flat($('.wild-form'))) && /takes the form of a fire elemental/.test(status()), 'a fire elemental for two uses');
  await click('#hp-undo'); ok(!C().wildshape && res().left === 2, 'Undo gives both back');
  WASD.updateCharacter((r) => { r.combat.resourcesUsed = { wildshape: 1 }; }); await tick(); await click('#wild-choose'); await put('#beast-name', 'Air Elemental'); await click('#wizard-next');
  ok(/Air Elemental takes 2 uses of Wild Shape: 1 of 2 left/.test($('#wizard-error').textContent), 'not with one use'); await click('#wizard-cancel');

  // Powers that spend Wild Shape are listed with their cost; of a group only one is on.
  await play('Druid', 6, inCircle); const id = (n) => `#power-pack-druid-${n}`;
  ok(flat($('#res-use-wildshape')) === 'Choose a beast' && $(id('glow')) && $(id('shade')) && /Glow 1 use of Wild Shape/.test(flat($(id('glow')).closest('li'))), 'the powers have their own buttons');
  const ac = C().armorClass; ok(!attack('pack-druid-glow-ray') && attack('pack-druid-plain-ray') && !C().attacks.some((a) => a.name === 'Thorns'), 'their attacks aren’t shown yet');
  await click(id('glow')); ok(res().left === 1 && attack('pack-druid-glow-ray').toHit === ch().spellcasting.attackBonus && attack('pack-druid-glow-ray').damage[0].dice === '1d6' && /Glow on/.test(status()), 'Glow: its ray, a spell attack for 1d6: ' + status());
  await click(id('shade')); ok(res().left === 0 && C().armorClass === ac + 1 && !attack('pack-druid-glow-ray') && C().active.map((a) => a.name).join() === 'Shade' && /Glow ended/.test(status()), 'Shade takes its place: ' + status());
  await click(id('shade')); ok(C().armorClass === ac && !C().active.length, 'and ends');
  await click(id('bark-skin-test')); ok(!C().hp.temp && /Not enough left/.test(flat($(id('bark-skin-test')).closest('li'))) && $(id('bark-skin-test')).getAttribute('aria-disabled') === 'true', 'none left, and it says so');
  WASD.updateCharacter((r) => { r.combat.resourcesUsed = {}; }); await tick(); await click(id('bark-skin-test'));
  ok(C().hp.temp === 24 && C().attacks.some((a) => a.name === 'Thorns') && /24 temporary hit points/.test(status()), '4 temporary hit points a level, and its extra damage: ' + status());
  await play('Druid', 10, inCircle); await click(id('glow')); ok(/No cost now/.test(flat($(id('shade')).closest('li'))), 'from level 10 changing is free'); await click(id('shade')); ok(res().left === 1 && C().active.map((a) => a.name).join() === 'Shade', 'and costs nothing');

  // The form shows every field and keeps it.
  location.hash = '#/content'; await tick(150);
  await click('[data-action="pack-edit"][data-kind="subclasses"]');
  for (let i = 0; i < 8 && !$('#wildCr'); i++) await click('#wizard-next');
  ok($('#wildCr').value === '2: 1, 6: 2' && $('#wildBonus').checked && $('#wildHeal').value === '1d8' && $('#wildElementals').value === '10' && $('#pow1-group').value === 'Lights' && $('#pow1-free').value === '10' && $('#pow3-temp').value === '4' && $('#atk1-power').value === 'Glow' && $('#xd1-power').value === 'Bark Skin Test', 'Edit shows the rules');
  await put('#wildCr', 'high'); await click('#wizard-next'); ok(/like 2: 1, 6: 2/.test($('#wizard-error').textContent) && document.activeElement.id === 'wildCr', 'a wrong list is caught'); await put('#wildCr', '2: 1, 6: 2');
  const was = JSON.stringify(K.list()[0].subclasses[0]);
  let said = ''; for (let i = 0; i < 8 && $('#wizard-dialog').open; i++) { said = flat($('#wizard-body')); await click('#wizard-next'); }
  const sorted = (o) => JSON.stringify(o, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v));
  ok(sorted(K.list()[0].subclasses[0]) === sorted(JSON.parse(was)), 'saving without a change keeps everything');
  ok(/Wild Shape into beasts of a higher challenge \(1 from level 2, 2 from level 6\)/.test(said) && /into an elemental from level 10/.test(said), 'and the review says what the app does');
  K.change((p) => { p.length = 0; }); await tick();
}

setTimeout(async () => {
  try { data(); await taking(); await hitPoints(); await more(); await saved(); await theBox(); await elementals(); await circle(); } catch (e) { log('EXCEPTION', e.stack); }
  const pre = document.createElement('pre'); pre.id = 'test-out'; pre.textContent = out.join('\n'); document.body.appendChild(pre);
}, 300);
