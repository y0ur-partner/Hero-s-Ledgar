// Races suite: races, subraces and option lists in content packs: the file checks, the forms, New character, what
// the sheet applies, renaming, and what happens without the pack. Everything here is made up for the tests (no rulebook text).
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
const mod = (n) => Math.floor(n / 2) - 5;
const fileOf = (more) => JSON.stringify({ format: 'heros-ledger-pack', version: 1, id: 'test-pack', name: 'Filed', ...more });
const err = (more) => K.check(fileOf(more)).error || '';
const race = (more) => err({ races: [{ name: 'Testfolk', speed: 30, ...more }] });
const sub = (more) => err({ subraces: [{ race: 'Elf', name: 'Test Elf', ...more }] });
const setPacks = (list) => K.change((p) => { p.length = 0; p.push(...list.map((x) => ({ on: true, ...J(x) }))); });
const radio = (name, value) => `#${$(`input[name=${name}][value="${value}"]`).id}`;

// A made-up race with a bit of everything, a subrace for it, and one for the SRD's Elf.
const MOSSLING = {
  name: 'Mossling', blurb: 'Small and green.', size: 'small', speed: 25, bonuses: { wis: 2 }, abilityPicks: { count: 1, by: 1, others: true },
  skills: ['Nature'], languages: ['Common', 'Mossish'], pick: { skills: 1, languages: 1, cantrips: 1 }, cantripClass: 'Druid',
  armorProf: ['light'], weaponProf: ['longbow'], unarmored: { base: 12, dex: true }, modifiers: [{ stat: 'initiative', value: 1 }, { stat: 'hpPerLevel', value: 1 }],
  features: [{ name: 'Leafy', summary: 'You blend in with leaves.' }],
  resources: [{ name: 'Spore Puff', uses: 1, recharge: 'short' }, { name: 'Bloom', from: 3, prof: true, recharge: 'long' }],
  cantrips: ['Druidcraft'], spellsAt: { 3: ['Entangle'] }, spellAbility: 'wis',
};
const DEEP = { race: 'Mossling', name: 'Deep Mossling', bonuses: { con: 1 }, speed: 30, tools: ['Herbalism kit'], heavyArmorNoSlow: true, features: [{ name: 'Deep Roots', summary: 'Hard to move.' }] };
const GLADE = { race: 'Elf', name: 'Glade Elf', blurb: 'Quiet walkers.', bonuses: { wis: 1 }, speed: 35, weaponProf: ['longsword'], features: [{ name: 'Glade Step', summary: 'You move quietly.' }] };
const PACK = { id: 'moss', name: 'Moss Pack', races: [MOSSLING, { name: 'High Elf', speed: 30 }], subraces: [DEEP, GLADE, { race: 'Nobody', name: 'Lost One' }, { race: 'Elf', name: 'high elf' }] };
/** The pack as the app keeps it, checked like an imported file. */
const CLEAN = () => K.check(JSON.stringify({ format: 'heros-ledger-pack', version: 1, ...PACK })).pack;
const raise = (raw, className, to) => { while (WASD.classesOf(raw).find((c) => c.name === className).level < to) WASD.gainLevel(raw, className); return raw; };
/** A level 1 character from New character's fields, with the class's suggested scores. */
function mk(className, raceName, more) {
  const f = { charName: 'Moss', className, race: raceName, ...more };
  Object.entries(WASD.classData[className].suggested).forEach(([k, v]) => { f['score-' + k] = String(v); });
  return WASD.newCharacter.build(f);
}

async function checkingFiles() {
  ok(!race({}) && !sub({}), 'the smallest race and subrace pass');
  ok(/speed/.test(race({ speed: undefined })) && /5 to 120/.test(race({ speed: 500 })) && /one of/.test(race({ size: 'huge' })) && /one of/.test(race({ bonuses: { luck: 1 } })) && /-4 to 4/.test(race({ bonuses: { str: 9 } })), 'speed, size and increases are checked');
  ok(/ability score increases, not in the bonuses/.test(race({ modifiers: [{ stat: 'str', value: 1 }] })) && /1 to 6/.test(race({ abilityPicks: { count: 7, by: 1 } })) && /aren’t 6 other/.test(race({ bonuses: { str: 1 }, abilityPicks: { count: 6, by: 1, others: true } })), 'bonuses and picks are checked');
  ok(/spellcasting ability/.test(race({ cantrips: ['Light'] })) && /spellcasting ability/.test(race({ spellsAt: { 3: ['Bless'] } })) && /level from 1 to 20/.test(race({ spellsAt: { 0: ['Bless'] }, spellAbility: 'wis' })) && /one of/.test(race({ pick: { cantrips: 1 }, cantripClass: 'Pirate', spellAbility: 'int' })), 'spells are checked');
  ok(/10 to 20/.test(race({ unarmored: { base: 30 } })) && /one of/.test(race({ weaponProf: ['laser'] })) && /text of/.test(race({ features: [{ name: 'A' }] })), 'natural armor, weapons and traits are checked');
  ok(/race is missing/.test(sub({ race: '' })) && !sub({ pick: { skills: 1 }, skillsFrom: ['Athletics', 'History'] }) && /skills to choose from/.test(sub({ pick: { skills: 1 }, skillsFrom: ['Juggling'] })), 'a subrace needs a race, and can pick skills from a list');
  const odd = K.check(fileOf({ races: [{ name: 'A', speed: 30, evil: 1, unarmored: { base: 12, evil: 1 } }], subraces: [{ race: 'A', name: 'B', evil: 1 }] })).pack;
  ok(!/evil/.test(JSON.stringify(odd)), 'only known fields are kept');
  ok(['constructor', '__proto__', 'toString'].every((n) => WASD.raceDef(n) === null && WASD.raceInfo(n) === null), 'names like “constructor” are no races');
  ok(/twice/.test(err({ subraces: [{ race: 'Elf', name: 'A' }, { race: 'elf', name: 'a' }] })) && !err({ subraces: [{ race: 'Elf', name: 'A' }, { race: 'Dwarf', name: 'A' }] }), 'a subrace name counts within its race');
}

async function inUse() {
  setPacks([CLEAN()]); await tick(100);
  const r = WASD.raceDef('Mossling');
  ok(r && r.pack === 'Moss Pack' && r.small && r.speed === 25 && r.subraces.map((s) => s.name).join() === 'Deep Mossling' && r.skillPicks === 1 && r.abilityPicks.exclude.join() === 'wis', 'the pack race is in use');
  ok(WASD.raceData.Elf.subraces.map((s) => s.name).join() === 'High Elf,Glade Elf', 'Glade Elf joins the SRD Elf');
  const p = K.list()[0];
  ok(/free rules/.test(K.clashOf(p.races[1])) && /free rules/.test(K.clashOf(p.subraces[3])) && K.raceMissing(p.subraces[2]) === 'Nobody', 'High Elf is taken as a race and as an Elf subrace; Lost One has no race');
  await go('#/content');
  ok(/Races/.test(page()) && /Subraces/.test(page()) && /Speed 25 ft · Small · \+2 Wisdom · \+1 to 1 ability score of your choice \(not those above\) · 1 trait/.test(page()) && /Mossling subrace · Speed 30 ft · \+1 Constitution · 1 trait/.test(page()), 'the page lists them: ' + (page().match(/Mossling Speed[^·]*·[^·]*/) || [''])[0]);
  ok(/there is no race called Nobody/.test(page()), 'the page says Lost One isn’t used');

  // A Wizard Mossling, Deep Mossling: Wisdom +2, Constitution +1, Dexterity +1 (picked), Arcana (picked).
  const sug = WASD.classData.Wizard.suggested;
  const raw = mk('Wizard', 'Mossling', { subrace: 'Deep Mossling', racePick1: 'dex', raceSkill1: 'Arcana', 'one-raceCantrips': 'Shillelagh', 'one-extraLanguage': 'Elvish' });
  ok(raw.abilityScores.wis === sug.wis + 2 && raw.abilityScores.con === sug.con + 1 && raw.abilityScores.dex === sug.dex + 1 && raw.abilityScores.str === sug.str, 'the increases and the pick are added: ' + JSON.stringify(raw.abilityScores));
  ok(raw.identity.race === 'Mossling' && raw.identity.subrace === 'Deep Mossling' && raw.identity.racePack && raw.identity.subracePack && raw.combat.speed === 30, 'race, subrace, the subrace’s speed');
  ok(raw.proficiencies.skills.Nature === 'proficient' && raw.proficiencies.skills.Arcana === 'proficient', 'race skills and the pick');
  ok(raw.features.some((x) => x.name === 'Leafy' && x.source === 'Mossling') && raw.features.some((x) => x.name === 'Deep Roots' && x.source === 'Deep Mossling'), 'traits are saved with the race’s name');
  WASD.addCharacter(raw); await tick(100);
  const ch = WASD.character;
  const dex = mod(sug.dex + 1);
  ok(ch.combat.armorClass === 12 + dex && ch.combat.initiative === dex + 1, `natural armor 12 + Dex, initiative +1: AC ${ch.combat.armorClass}, initiative ${ch.combat.initiative}`);
  ok(ch.combat.hp.max === raw.combat.hp.max + 1 && raw.combat.hp.max === 6 + mod(sug.con + 1), '1 more hit point for each level, read live: ' + ch.combat.hp.max);
  ok(ch.languages.includes('Mossish') && ch.languages.includes('Elvish') && ch.tools.includes('Herbalism kit') && ch.equipment.weaponProfs.includes('longbow') && ch.equipment.armorProfs.includes('light'), 'languages, tools, weapons and armor: ' + ch.languages.join());
  const spells = ch.spellcasting.spells;
  ok(spells.some((s) => s.name === 'Druidcraft' && s.source === 'Mossling' && s.abilityKey === 'wis') && spells.some((s) => s.name === 'Shillelagh' && s.source === 'Mossling' && s.abilityKey === 'wis'), 'the cantrip it gives and the one picked, with Wisdom: '
    + JSON.stringify(spells.filter((s) => s.level === 0).map((s) => [s.name, s.source, s.abilityKey])));
  const g = ch.choices.find((x) => x.id === 'raceCantrips');
  ok(g && g.name === 'Cantrips (Mossling)' && g.def.className === 'Druid' && g.picks.length === 1, 'the cantrip pick is from the druid list');
  const fire = J(WASD.raw); fire.choices.raceCantrips = ['Ray of Frost'];
  ok(WASD.rules.derive(fire).choices.find((x) => x.id === 'raceCantrips').picks.length === 0, 'a wizard cantrip doesn’t fit');
  ok(ch.combat.resources.some((x) => x.name === 'Spore Puff' && x.max === 1 && x.recharge === 'short') && !ch.combat.resources.some((x) => x.name === 'Bloom'), 'Spore Puff now, Bloom from level 3');
  ok(ch.features.find((x) => x.name === 'Leafy').pack === 'Moss Pack' && ch.identity.racePack === 'Moss Pack' && !ch.identity.raceMissing, 'traits are tagged with the pack');
  const three = J(WASD.raw); WASD.gainLevel(three, 'Wizard'); WASD.gainLevel(three, 'Wizard');
  const c3 = WASD.rules.derive(three);
  ok(c3.combat.resources.some((x) => x.name === 'Bloom' && x.max === 2) && c3.spellcasting.spells.some((s) => s.name === 'Entangle' && s.innate) && c3.combat.resources.some((x) => x.name === 'Entangle (Mossling)'), 'level 3: Bloom (proficiency bonus) and Entangle once per long rest');
  ok(c3.combat.hp.max === three.combat.hp.max + 3, 'and 3 more hit points');
  const heavy = J(WASD.raw); heavy.abilityScores.str = 8; heavy.equipment.items.push({ id: 'cm', name: 'Chain mail', srd: 'chain-mail', kind: 'armor', qty: 1, equipped: true, armor: { base: 16, maxDex: 0 } });
  ok(WASD.rules.derive(heavy).combat.armorNotes.some((n) => /doesn’t slow you/.test(n)), 'heavy armor doesn’t slow a Deep Mossling');
  await go('#/card/features');
  ok(/Leafy Mossling From your pack Moss Pack/.test(page()) && /Deep Roots Deep Mossling/.test(page()), 'the Features card shows the traits');

  // A Rogue Glade Elf: Dexterity +2, Wisdom +1, speed 35, no High Elf cantrip.
  const elf = WASD.rules.derive(mk('Rogue', 'Elf', { subrace: 'Glade Elf' }));
  ok(elf.identity.subrace === 'Glade Elf' && elf.combat.speed === 35 && elf.abilities.find((a) => a.key === 'wis').score === WASD.classData.Rogue.suggested.wis + 1 && elf.equipment.weaponProfs.includes('longsword'), 'Glade Elf: Wisdom +1, speed 35, longsword');
  ok(!elf.choices.some((x) => x.id === 'highElfCantrip') && elf.skills.find((s) => s.name === 'Perception').proficiency === 'proficient' && elf.features.some((x) => x.name === 'Trance') && elf.features.some((x) => x.name === 'Glade Step'), 'the Elf’s own traits stay, the High Elf’s don’t come');
}

async function packOff() {
  const before = WASD.character;
  K.change((p) => { p[0].on = false; }); await tick(100);
  const ch = WASD.character;
  ok(ch.identity.raceMissing === 'Mossling' && !ch.languages.includes('Mossish') && ch.combat.armorClass === before.combat.armorClass - 2 && ch.combat.initiative === before.combat.initiative - 1 && ch.combat.hp.max === before.combat.hp.max - 1, 'pack off: the live rules stop');
  ok(ch.combat.speed === 30 && ch.abilities.every((a) => a.score === before.abilities.find((b) => b.key === a.key).score) && ch.features.some((x) => x.name === 'Leafy' && !x.pack), 'what was saved stays');
  ok(!ch.spellcasting || !ch.spellcasting.spells.some((s) => s.name === 'Druidcraft'), 'racial cantrips stop');
  ok(WASD.raceData.Elf.subraces.length === 1 && !WASD.raceDef('Mossling'), 'the SRD Elf is unchanged');
  await go('#/card/features');
  ok(/Mossling isn’t in a content pack that is on/.test(page()), 'the Features card says so');
  ok(!WASD.checkImport(JSON.stringify({ app: "Hero's Ledger", format: 2, character: WASD.raw, history: [] })).error, 'the character still exports and imports');
  K.change((p) => { p[0].on = true; }); await tick(100);
  ok(WASD.character.combat.armorClass === before.combat.armorClass && !WASD.character.identity.raceMissing, 'pack on: back');
}

async function raceForm() {
  setPacks([]); await go('#/content');
  ok($('#pack-new-race') && $('#pack-new-subrace'), 'the page has Add a race and Add a subrace');
  await click('#pack-new-race');
  ok(heading() === 'Step 1 of 7: Name and speed', heading());
  await put('#entryName', 'elf'); await next(); ok(/already in the free rules/.test(error()), 'Elf is taken');
  await put('#entryName', 'High Elf'); await next(); ok(/already in the free rules/.test(error()), 'so is High Elf, an SRD subrace');
  await put('#entryName', 'Thornkin'); await put('#speed', ''); await next(); ok(/speed in feet/.test(error()) && focusId() === 'speed', 'a race needs a speed');
  await put('#speed', '30'); await put('#size', 'small'); await next();
  ok(/Ability scores/.test(heading()), heading());
  await put('#inc-str', '2'); await put('#pickAbilities', '6'); await click('#pickOthers'); await next();
  ok(/Only 5 ability scores have no increase/.test(error()) && focusId() === 'pickAbilities', 'there aren’t 6 other scores');
  await put('#pickAbilities', '1'); await next();
  ok(/Proficiencies and languages/.test(heading()) && $('#pick-skills'), heading());
  await click('#prof-skill-survival'); await put('#languageNames', 'Common, Thornish'); await click('#prof-armor-light'); await click('#heavyNoSlow'); await put('#pick-languages', '1');
  await put('#weaponNames', 'Laser sword'); await next(); ok(/“Laser sword” isn’t a weapon/.test(error()) && focusId() === 'weaponNames', 'weapons are from the SRD table');
  await put('#weaponNames', 'spear, Longbow'); await next();
  ok(/Traits/.test(heading()), heading());
  await click('#trait-add'); ok(focusId() === 'trait1-name', 'a new trait gets focus');
  await put('#trait1-name', 'Thorny Hide'); await next(); ok(/Write what Thorny Hide does/.test(error()), 'a trait needs its text');
  await put('#trait1-text', 'Grappling you hurts.'); await next();
  ok(/Rules the app applies/.test(heading()), heading());
  await put('#armorBase', '13'); await click('#armorDex'); await click('#bonus-add');
  ok(!$('#bonus1-stat option[value="str"]') && $('#bonus1-stat option[value="speed"]'), 'bonuses leave out the ability scores');
  await put('#bonus1-stat', 'speed'); await put('#bonus1-value', '5');
  await click('#uses-add'); await put('#uses1-name', 'Thorn Burst'); await put('#uses1-from', '3'); await put('#uses1-rest', 'short'); await next();
  ok(/Spells/.test(heading()), heading());
  await put('#cantripNames', 'Bless'); await next(); ok(/Bless isn’t a cantrip/.test(error()), 'a 1st-level spell isn’t a cantrip');
  await put('#cantripNames', 'guidance'); await click('#spellAt-add'); await put('#spellAt1-level', '3'); await put('#spellAt1-names', 'Entangle'); await next();
  ok(/Choose the ability/.test(error()) && focusId() === 'spellAbility', 'spells need an ability');
  await put('#spellAbility', 'wis'); await next();
  ok(/Thornkin/.test(body()) && /Speed 30 feet/.test(body()) && /Size Small/.test(body()) && /\+2 Strength, \+1 to 1 ability score of your choice \(not those above\)/.test(body())
    && /Proficiency with light armor, spear and longbow/.test(body()) && /Thorn Burst \(uses on the Combat card, from level 3\)/.test(body()) && /Entangle once per long rest from level 3/.test(body()), 'review: ' + body());
  await next();
  ok(/Thornkin saved in My pack/.test(status()), status());
  const t = K.list()[0].races[0];
  ok(t.size === 'small' && t.speed === 30 && t.bonuses.str === 2 && JSON.stringify(t.abilityPicks) === '{"count":1,"by":1,"others":true}' && t.skills.join() === 'Survival' && t.languages.join() === 'Common,Thornish'
    && t.armorProf.join() === 'light' && t.weaponProf.join() === 'spear,longbow' && t.pick.languages === 1 && t.heavyArmorNoSlow && t.unarmored.base === 13 && t.unarmored.dex
    && t.features[0].name === 'Thorny Hide' && t.modifiers[0].stat === 'speed' && t.resources[0].from === 3 && t.resources[0].recharge === 'short' && t.cantrips.join() === 'Guidance' && t.spellsAt[3].join() === 'Entangle' && t.spellAbility === 'wis', 'saved: ' + JSON.stringify(t));

  await click('#pack-new-subrace'); await next();
  ok(/Choose the race it belongs to/.test(error()) && focusId() === 'raceName', 'a subrace needs its race');
  ok([...$('#raceName').options].some((o) => o.value === 'Thornkin') && [...$('#raceName').options].some((o) => o.value === 'Elf'), 'SRD and pack races are offered');
  await put('#raceName', 'Elf'); await put('#entryName', 'high elf'); await next(); ok(/already in the free rules/.test(error()), 'High Elf is taken for the Elf');
  await put('#entryName', 'Thicket Elf'); await next();
  ok(!$('#pickAbilities') && /on top of the race’s/.test(body()), 'a subrace adds increases, and has no picks of its own');
  await put('#inc-wis', '1'); await next(); ok($('#pick-skills') && !$('#from-skill-athletics'), 'it can pick skills (from a list once a number is chosen)');
  await next(); await click('#trait-add'); await put('#trait1-name', 'Thicket Sense'); await put('#trait1-text', 'You hear twigs.'); await next(); await next(); await next();
  ok(/Thicket Elf, a subrace of Elf/.test(body()) && /Speed The race’s/.test(body()), 'review: ' + body());
  await next(); ok(/Thicket Elf saved/.test(status()) && WASD.raceData.Elf.subraces.map((s) => s.name).join() === 'High Elf,Thicket Elf', status());

  // New character: the race list and the Race step.
  await go('#/'); await click('#new-character'); await put('#char-name-input', 'Rook'); await next(); await click(radio('className', 'Wizard')); await next();
  ok(/Thornkin Speed 30 ft\. Small\. From your pack My pack/.test(body()), 'Thornkin is in the race list');
  await click(radio('race', 'Thornkin'));
  ok(/Thornkin has no subraces/.test(body()) && $('#racePick1') && ![...$('#racePick1').options].some((o) => o.value === 'str') && $('label[for=racePick1]').textContent === 'Ability +1', 'one ability to pick, not Strength');
  ok($('#one-extraLanguage'), 'and a language');
  await next(); ok(/Choose the ability to raise/.test(error()) && focusId() === 'racePick1', 'the pick is needed');
  await click(radio('race', 'Elf'));
  ok($('#subrace-High-Elf') && $('#subrace-Thicket-Elf') && /From your pack My pack/.test($('#subrace-Thicket-Elf-desc').textContent) && !/one subrace/.test(body()), 'Elf: two subraces to choose from');
  await click('#subrace-Thicket-Elf'); await next();
  ok(/Skills/.test(heading()), heading());
  await click('#wizard-cancel');
}

async function renameAndEdit() {
  setPacks([CLEAN()]); await tick(100);
  WASD.addCharacter(mk('Fighter', 'Mossling', { subrace: 'Deep Mossling', racePick1: 'dex', raceSkill1: 'Stealth' })); await tick(100);
  await go('#/content');
  await click('[data-action="pack-edit"][data-kind="races"]');
  ok($('#entryName').value === 'Mossling' && $('#size').value === 'small' && /updated when you save/.test(body()), 'Edit starts with what was saved');
  await put('#entryName', 'Mossfolk');
  for (let i = 0; i < 8 && $('#wizard-dialog').open; i++) await next();
  const p = K.list()[0];
  ok(p.races[0].name === 'Mossfolk' && p.subraces.find((s) => s.name === 'Deep Mossling').race === 'Mossfolk', 'its subrace follows the new name');
  ok(WASD.raw.identity.race === 'Mossfolk' && WASD.raw.features.some((x) => x.name === 'Leafy' && x.source === 'Mossfolk') && !WASD.character.identity.raceMissing && WASD.character.combat.speed === 30, 'so does the character');
  await click('[data-action="pack-edit"][data-kind="subraces"]');
  await put('#entryName', 'Deeper Mossling');
  for (let i = 0; i < 8 && $('#wizard-dialog').open; i++) await next();
  ok(WASD.raw.identity.subrace === 'Deeper Mossling' && WASD.raw.features.some((x) => x.name === 'Deep Roots' && x.source === 'Deeper Mossling') && WASD.character.tools.includes('Herbalism kit'), 'a renamed subrace too');
  // A trait corrected in the pack shows up on the character.
  K.change((x) => { x[0].races[0].features[0].summary = 'You hide in leaves.'; }); await tick(100);
  ok(WASD.character.features.find((x) => x.name === 'Leafy').summary === 'You hide in leaves.', 'traits are read from the pack');

  // Editing without changing anything keeps every entry as it is.
  for (const kind of ['races', 'subraces']) {
    for (let n = 0; n < K.list()[0][kind].length; n++) {
      const before = JSON.stringify(K.list()[0][kind][n]);
      document.querySelectorAll(`[data-action="pack-edit"][data-kind="${kind}"]`)[n].click(); await tick();
      for (let i = 0; i < 8 && $('#wizard-dialog').open; i++) await next();
      ok(JSON.stringify(K.list()[0][kind][n]) === before, `editing ${K.list()[0][kind][n].name} (${kind}) and saving changes nothing${JSON.stringify(K.list()[0][kind][n]) === before ? '' : `: ${error()} ${before} / ${JSON.stringify(K.list()[0][kind][n])}`}`);
      if ($('#wizard-dialog').open) await click('#wizard-cancel');
    }
  }
  ok(K.check(JSON.stringify(K.fileOf(K.list()[0]))).pack.races.length === 2, 'the pack exports and imports');
  // Delete: the dialog names who uses it.
  await click('[data-action="pack-remove"][data-kind="races"]');
  ok(/Moss (and Moss )?uses? it/.test($('#confirm-message').textContent), 'deleting says who uses it: ' + $('#confirm-message').textContent);
  await click('#confirm-no');
  setPacks([]); await tick(100);
  ok(Object.keys(WASD.raceData).length === 9 && WASD.raceData.Elf.subraces.length === 1, 'no packs: the nine SRD races again');
}

// Option lists: a made-up list, and choices from it, from Metamagic and from Fighting Style.
const LISTPACK = {
  id: 'lp', name: 'List Pack',
  lists: [{ name: 'Maneuvers', blurb: 'Tricks in a fight.', options: [{ name: 'Feint', summary: 'Fake left.' }, { name: 'Trip', summary: 'Down they go.' }, { name: 'Shove Off' }, { name: 'Spin' }] }],
  feats: [{ name: 'Trick Learner', summary: 'You learn two tricks.', listPicks: [{ list: 'Maneuvers', count: 2 }], resources: [{ name: 'Trick die', uses: 1, recharge: 'short' }] },
    { name: 'Style Taker', summary: 'A style.', listPicks: [{ list: 'Fighting Style', count: 1 }] },
    { name: 'Magic Bender', summary: 'Two metamagic.', listPicks: [{ list: 'Metamagic', count: 2 }, { list: 'Nowhere', count: 1 }] }],
  subclasses: [{ class: 'Fighter', name: 'Trickster Knight', features: { 3: [{ name: 'Tricks', summary: 'x' }] }, listPicks: [{ list: 'Maneuvers', count: 1, level: 3 }, { list: 'Maneuvers', count: 1, level: 7 }] }],
  races: [{ name: 'Trickfolk', speed: 30, listPicks: [{ list: 'maneuvers', count: 1, level: 1 }] }],
};
const listPack = () => K.check(JSON.stringify({ format: 'heros-ledger-pack', version: 1, ...LISTPACK })).pack;

async function optionLists() {
  const list = (more) => err({ lists: [{ name: 'L', options: [{ name: 'A' }], ...more }] });
  ok(!list({}) && /at least one option/.test(list({ options: [] })) && /twice/.test(list({ options: [{ name: 'A' }, { name: 'a' }] })) && /already have this list/.test(list({ name: 'metamagic' })), 'option lists are checked');
  ok(/1 to 10/.test(err({ feats: [{ name: 'F', summary: 'x', listPicks: [{ list: 'M', count: 11 }] }] })) && /level for M/.test(err({ subclasses: [{ class: 'Fighter', name: 'S', features: {}, listPicks: [{ list: 'M', count: 1, level: 2 }] }] })), 'choices from a list are checked');
  setPacks([listPack()]); await tick(100);
  ok(WASD.CHOICE_GROUPS['list-maneuvers'] && WASD.CHOICE_ORDER.includes('list-maneuvers') && K.listGroup('maneuvers') === 'list-maneuvers' && K.listGroup('Metamagic') === 'metamagic', 'the list is a choice group');

  // A Fighter 3 (Trickster Knight) with Trick Learner: 1 + 2 maneuvers; at 7 one more.
  const raw = mk('Fighter', 'Human'); WASD.gainLevel(raw, 'Fighter'); WASD.gainLevel(raw, 'Fighter', 'Trickster Knight'); WASD.addFeat(raw, 'Trick Learner', 'Feat');
  raw.choices = { ...(raw.choices || {}), 'list-maneuvers': ['feint', 'trip', 'shove-off', 'nope'], fightingStyles: ['Defense'] };
  let ch = WASD.rules.derive(raw);
  const g = ch.choices.find((x) => x.id === 'list-maneuvers');
  ok(g && g.allowed === 3 && g.picks.map((p) => p.name).join() === 'Feint,Trip,Shove Off' && g.summary === 'Tricks in a fight.' && g.cls === 'Fighter', 'the subclass and the feat add up to 3: ' + (g && `${g.allowed} ${g.picks.map((p) => p.name)}`));
  const seven = J(raw); for (let l = 4; l <= 7; l++) WASD.gainLevel(seven, 'Fighter');
  ok(WASD.rules.derive(seven).choices.find((x) => x.id === 'list-maneuvers').allowed === 4, 'and 4 at level 7');
  // Fighting Style from a feat: Defense is taken by the class, Archery counts like a class's.
  WASD.addFeat(raw, 'Style Taker', 'Feat'); raw.choices.extraFightingStyle = ['defense'];
  ch = WASD.rules.derive(raw);
  const fs = ch.choices.find((x) => x.id === 'extraFightingStyle');
  ok(fs && fs.options.find((o) => o.id === 'defense').why === 'Already known' && !fs.picks.length, 'a style the class has can’t be picked again');
  raw.choices.extraFightingStyle = ['archery'];
  ch = WASD.rules.derive(raw);
  ok(ch.fightingStyle.chosen.map((x) => x.name).join() === 'Defense,Archery', 'Archery from the feat counts: ' + ch.fightingStyle.chosen.map((x) => x.name));
  // Metamagic for a non-sorcerer.
  WASD.addFeat(raw, 'Magic Bender', 'Feat'); raw.choices.metamagic = ['careful', 'distant', 'heightened'];
  ch = WASD.rules.derive(raw);
  ok(ch.choices.find((x) => x.id === 'metamagic').picks.map((p) => p.name).join() === 'Careful Spell,Distant Spell', 'two Metamagic options from a feat');
  WASD.addCharacter(raw); await tick(100);
  await go('#/card/features');
  ok(/Maneuvers 3 of 3 chosen/.test(page()) && /Feint Fake left\./.test(page()) && $('#choose-list-maneuvers'), 'the Features card lists the picks');
  await click('#choose-list-maneuvers');
  ok($('#choice-list-maneuvers-spin') && /Tricks in a fight/.test(body()), 'Choose opens the list');
  await click('#choice-list-maneuvers-feint'); await click('#choice-list-maneuvers-spin'); await next();
  ok(WASD.raw.choices['list-maneuvers'].join() === 'trip,shove-off,spin', 'a pick changed: ' + WASD.raw.choices['list-maneuvers']);

  // The page, and the forms.
  await go('#/content');
  ok(/Option lists/.test(page()) && /4 options: Feint, Trip, Shove Off, Spin/.test(page()) && /List not found: Nowhere/.test(page()), 'the page lists it and the missing one');
  await click('#pack-new-option-list');
  ok(heading() === 'Step 1 of 3: Name', heading());
  await put('#entryName', 'metamagic'); await next(); ok(/already in the free rules/.test(error()), 'Metamagic is the SRD’s');
  await put('#entryName', 'maneuvers'); await next(); ok(/already in the pack List Pack/.test(error()), 'Maneuvers is taken');
  await put('#entryName', 'Ploys'); await next();
  await next(); ok(/Add at least one option/.test(error()) && focusId() === 'opt1-name', 'a list needs an option');
  await put('#opt1-name', 'Bluff'); await click('#opt-add'); await put('#opt2-name', 'bluff'); await next(); ok(/in the list twice/.test(error()), 'no option twice');
  await put('#opt2-name', 'Dodge'); await put('#opt2-text', 'Step aside.'); await next();
  ok(/Ploys/.test(body()) && /Bluff, Dodge/.test(body()), 'review: ' + body()); await next();
  ok(/Ploys saved in List Pack/.test(status()) && WASD.CHOICE_GROUPS['list-ploys'], status());
  await click('#pack-new-feat'); await put('#entryName', 'Ploy Learner'); await put('#featText', 'Ploys.'); await next(); await next();
  await click('#lp-add');
  ok([...$('#lp1-list').options].map((o) => o.value).join() === 'Metamagic,Fighting Style,Maneuvers,Ploys', 'the lists to choose from: ' + [...$('#lp1-list').options].map((o) => o.value));
  await put('#lp1-list', 'Ploys'); await put('#lp1-count', '2'); await next(); await next(); await next();
  ok(/2 choices from Ploys/.test(body()), 'review: ' + body()); await next();
  ok(JSON.stringify(K.list()[0].feats.find((x) => x.name === 'Ploy Learner').listPicks) === '[{"list":"Ploys","count":2}]', 'saved with the feat');
  // The subclass form has the rows from its own level.
  await click('[data-action="pack-edit"][data-kind="subclasses"]'); await next(); await next(); await next();
  ok($('#lp1-list').value === 'Maneuvers' && $('#lp1-level').value === '3' && $('#lp2-level').value === '7' && $('#lp1-level').options[0].value === '3', 'the subclass form shows its choices by Fighter level');
  await click('#wizard-cancel');

  // New character: a race's choice from a list is on the Race step.
  await go('#/'); await click('#new-character'); await put('#char-name-input', 'Trix'); await next(); await click(radio('className', 'Rogue')); await next();
  await click(radio('race', 'Trickfolk'));
  ok($('#one-list-maneuvers') && /Maneuvers/.test($('label[for=one-list-maneuvers]').textContent), 'the Race step asks for a maneuver');
  await click('#wizard-cancel');

  // Renaming the list follows everywhere; off keeps the picks.
  await go('#/content');
  document.querySelectorAll('[data-action="pack-edit"][data-kind="lists"]')[0].click(); await tick();
  await put('#entryName', 'Tricks'); for (let i = 0; i < 4 && $('#wizard-dialog').open; i++) await next();
  const p = K.list()[0];
  ok(p.feats[0].listPicks[0].list === 'Tricks' && p.subclasses[0].listPicks.every((x) => x.list === 'Tricks') && p.races[0].listPicks[0].list === 'Tricks', 'what chooses from it follows the new name');
  ok(WASD.raw.choices['list-tricks'].join() === 'trip,shove-off,spin' && !WASD.raw.choices['list-maneuvers'] && WASD.character.choices.find((x) => x.id === 'list-tricks').picks.length === 3, 'so do the picks');
  K.change((x) => { x[0].on = false; }); await tick(100);
  ok(!WASD.character.choices.some((x) => x.id === 'list-tricks') && WASD.raw.choices['list-tricks'].length === 3 && !WASD.CHOICE_GROUPS['list-tricks'], 'pack off: the choice is gone, the picks are kept');
  K.change((x) => { x[0].on = true; }); await tick(100);
  ok(WASD.character.choices.find((x) => x.id === 'list-tricks').picks.length === 3, 'pack on: back');
  setPacks([]); await tick(100);
  ok(!Object.keys(WASD.CHOICE_GROUPS).some((k) => /^list-/.test(k)), 'no packs: no lists');
}

// A list that adds made-up options to the Warlock's own Eldritch Invocations, with what they need and give.
const INVPACK = {
  id: 'ip', name: 'Invocation Pack',
  lists: [{ name: 'More Invocations', addsTo: 'Eldritch Invocations', options: [
    { name: 'Glimmer Veil', summary: 'Fade from sight.', level: 5, spell: 'Invisibility', cast: 'atWill' },
    { name: 'Moth Cloak', summary: 'Moths swirl.', uses: 1, recharge: 'short' },
    { name: 'Blade Hum', summary: 'Your blade hums.', pact: 'blade' },
    { name: 'Blast Echo', summary: 'The blast echoes.', needsSpell: 'Eldritch Blast' },
    { name: 'Curse Echo', summary: 'Curses echo.', needsAny: ['Sign of Ill Omen', 'Nowhere Feature'] },
    { name: 'Fiend Echo', summary: 'Fiendish echo.', needsAny: ['Sign of Ill Omen', 'Dark One’s Blessing'] },
    { name: 'Deep Lungs', summary: 'Breathe water.', spell: 'Water Breathing', cast: 'free' },
    { name: 'Eldritch Sight', summary: 'A copy of an SRD name: skipped.' },
  ] }],
};
async function addingLists() {
  const adds = (more, opt) => err({ lists: [{ name: 'L', addsTo: 'Eldritch Invocations', options: [{ name: 'A', ...opt }], ...more }] });
  ok(!adds({}) && !adds({ addsTo: 'Maneuvers' }) && /add to itself/.test(adds({ addsTo: 'l' })) && /already have this list/.test(adds({ name: 'eldritch invocations' })) && K.check(fileOf({ lists: [{ name: 'L', addsTo: 'metamagic', options: [{ name: 'A' }] }] })).pack.lists[0].addsTo === 'Metamagic',
    'the list it adds to is checked (a pack list by its name; the free rules’ spelled their way)');
  ok(/Pact Boon it needs/.test(adds({}, { pact: 5 })) && adds({}, { pact: 'Pact of the Kite' }) === '' && /how the spell is cast/.test(adds({}, { spell: 'Light' })) && /when the uses come back/.test(adds({}, { uses: 1 })) && !adds({}, { needsAny: ['X', 'Y'] }),
    'what an option needs and gives is checked');
  const kept = K.check(fileOf({ lists: [{ name: 'L', options: [{ name: 'A', pact: 'blade', uses: 2, recharge: 'long' }] }] })).pack.lists[0].options[0];
  ok(!kept.pact && kept.uses === 2, 'a list of its own keeps uses but not a Pact Boon');
  setPacks([K.check(JSON.stringify({ format: 'heros-ledger-pack', version: 1, ...INVPACK })).pack]); await tick(100);
  const inv = WASD.CHOICE_GROUPS.invocations.options;
  ok(inv.length === 32 + 7 && inv.filter((o) => o.name === 'Eldritch Sight').length === 1 && !WASD.CHOICE_GROUPS['list-more-invocations'] && WASD.CHOICE_ORDER.filter((x) => x === 'invocations').length === 1,
    'the options join the invocations (a name already there is skipped): ' + inv.length);
  ok(!K.listNames().includes('More Invocations') && /Adds 8 options to Eldritch Invocations/.test((await go('#/content'), page())), 'the page says where they go; other forms don’t offer it');

  // A Fiend warlock 4 with Pact of the Tome, then 5.
  const raw = mk('Warlock', 'Human', { subclassPick: 'The Fiend' }); for (let l = 2; l <= 4; l++) WASD.gainLevel(raw, 'Warlock');
  raw.choices = { ...(raw.choices || {}), pactBoon: ['tome'] };
  const why = (r, id) => WASD.rules.derive(r).choices.find((g) => g.id === 'invocations').options.find((o) => o.id === id).why;
  const noBlast = J(raw); noBlast.spellcasting.spells = noBlast.spellcasting.spells.filter((x) => x.name !== 'Eldritch Blast');
  ok(/level 5/.test(why(raw, 'glimmer-veil')) && /Pact of the Blade/.test(why(raw, 'blade-hum')) && /eldritch blast cantrip/.test(why(noBlast, 'blast-echo'))
    && /Needs Sign of Ill Omen or Nowhere Feature/.test(why(raw, 'curse-echo')) && !why(raw, 'fiend-echo') && !why(raw, 'moth-cloak'),
    'their prerequisites: ' + ['glimmer-veil', 'blade-hum', 'curse-echo', 'fiend-echo'].map((x) => why(raw, x)).join(' | ') + ' | ' + why(noBlast, 'blast-echo'));
  WASD.gainLevel(raw, 'Warlock');
  raw.choices.invocations = ['sign-of-ill-omen', 'curse-echo', 'glimmer-veil', 'moth-cloak', 'deep-lungs'];
  ok(!why(raw, 'curse-echo'), 'an invocation chosen at the same time counts');
  raw.choices.invocations = ['curse-echo', 'glimmer-veil', 'moth-cloak'];
  let ch = WASD.rules.derive(raw);
  const g = ch.choices.find((x) => x.id === 'invocations');
  ok(g.picks.map((x) => x.name).join() === 'Glimmer Veil,Moth Cloak', 'without Sign of Ill Omen, Curse Echo isn’t kept: ' + g.picks.map((x) => x.name));
  const veil = ch.spellcasting.spells.find((x) => x.name === 'Invisibility');
  const moth = ch.combat.resources.find((x) => x.name === 'Moth Cloak');
  ok(veil && veil.atWill && veil.source === 'Glimmer Veil' && moth && moth.max === 1 && moth.recharge === 'short', 'Glimmer Veil: invisibility at will; Moth Cloak: once per short rest');
  raw.choices.invocations = ['glimmer-veil', 'deep-lungs'];
  ch = WASD.rules.derive(raw);
  const deep = ch.combat.resources.find((x) => /Water Breathing/.test(x.name));
  ok(deep && deep.max === 1 && deep.recharge === 'long' && /no spell slot/.test(deep.note), 'Deep Lungs: water breathing once per long rest without a slot');
  // The form: a new list added to the invocations, with what its option needs and gives.
  await go('#/content'); await click('#pack-new-option-list');
  ok(!$('#opt1-pact'), 'no invocation fields yet');
  await put('#entryName', 'Hexes'); await put('#addsTo', 'Eldritch Invocations'); await next();
  ok($('#opt1-pact') && $('label[for=opt1-needsAny]') && $('label[for=opt1-cast]') && $('#opt1-uses'), 'Options step: Pact Boon, needs one of, the spell and how, uses');
  await put('#opt1-name', 'Gloom'); await put('#opt1-pact', 'chain'); await put('#opt1-needsAny', 'A, B, C, D, E, F'); await next();
  ok(/Up to 5/.test(error()) && focusId() === 'opt1-needsAny', 'up to 5 things: ' + error());
  await put('#opt1-needsAny', 'Moth Cloak'); await put('#opt1-spell', 'Darkness'); await put('#opt1-cast', 'once'); await put('#opt1-uses', '2'); await put('#opt1-recharge', 'long'); await next();
  ok(/Added to Eldritch Invocations/.test(body()) && /Gloom \(needs Pact of the Chain, one of Moth Cloak\)/.test(body()), 'review: ' + body()); await next();
  const gloom = WASD.CHOICE_GROUPS.invocations.options.find((o) => o.id === 'gloom');
  ok(gloom && gloom.pact === 'chain' && gloom.spell === 'Darkness' && gloom.once && gloom.uses === 2 && gloom.recharge === 'long' && gloom.needsAny.join() === 'Moth Cloak', 'saved and in use: ' + JSON.stringify(gloom));
  const hexes = () => document.querySelectorAll('[data-action="pack-edit"][data-kind="lists"]');
  hexes()[hexes().length - 1].click(); await tick(); await next();
  ok($('#opt1-pact').value === 'chain' && $('#opt1-needsAny').value === 'Moth Cloak' && $('#opt1-cast').value === 'once' && $('#opt1-uses').value === '2', 'editing shows what was saved');
  await click('#wizard-cancel');
  setPacks([]); await tick(100);
  ok(WASD.CHOICE_GROUPS.invocations.options.length === 32 && WASD.rules.derive(raw).choices.find((x) => x.id === 'invocations').picks.map((x) => x.name).join() === '' && raw.choices.invocations.length === 2,
    'pack off: back to the SRD 32, the picks are kept');
}

// Lists added to Metamagic, Pact Boon, Fighting Style and another pack's list (all made up).
const MOREPACK = {
  id: 'mp', name: 'More Pack',
  lists: [
    { name: 'Odd Spells', addsTo: 'Metamagic', options: [{ name: 'Wobbly Spell', summary: 'It wobbles.' }] },
    { name: 'Odd Pacts', addsTo: 'Pact Boon', options: [{ name: 'Pact of the Kite', summary: 'A kite.' }] },
    { name: 'Kite Invocations', addsTo: 'Eldritch Invocations', options: [{ name: 'Kite String', summary: 'A string.', pact: 'Pact of the Kite' }] },
    { name: 'Odd Styles', addsTo: 'Fighting Style', options: [{ name: 'Net Fighting', summary: 'Nets.', classes: ['Fighter'] }, { name: 'Wall Fighting', summary: 'Walls.' }] },
    { name: 'More Tricks', addsTo: 'Tricks', options: [{ name: 'Flip' }, { name: 'Spin' }] },
    { name: 'Lost Tricks', addsTo: 'Nowhere', options: [{ name: 'Gone' }] },
    { name: 'Tricks', options: [{ name: 'Spin' }, { name: 'Hop' }] },
  ],
};
async function addingMore() {
  setPacks([K.check(JSON.stringify({ format: 'heros-ledger-pack', version: 1, ...MOREPACK })).pack]); await tick(100);
  ok(WASD.CHOICE_GROUPS.metamagic.options.length === 9 && WASD.CHOICE_GROUPS.metamagic.options[8].name === 'Wobbly Spell', 'Metamagic gets Wobbly Spell');
  ok(WASD.CHOICE_GROUPS['list-tricks'].options.map((o) => o.name).join() === 'Spin,Hop,Flip', 'Tricks gets Flip (Spin was there), even from a list before it: ' + WASD.CHOICE_GROUPS['list-tricks'].options.map((o) => o.name));
  const lost = K.list()[0].lists.find((l) => l.name === 'Lost Tricks');
  ok(K.addsToMissing(lost) === 'Nowhere' && /List not found: Nowhere/.test((await go('#/content'), page())), 'a list it adds to that isn’t there: the page says so');
  // Pact of the Kite and an invocation that needs it.
  const raw = mk('Warlock', 'Human'); for (let l = 2; l <= 3; l++) WASD.gainLevel(raw, 'Warlock');
  raw.choices = { ...(raw.choices || {}), pactBoon: ['tome'] };
  const kite = () => WASD.rules.derive(raw).choices.find((g) => g.id === 'invocations').options.find((o) => o.id === 'kite-string');
  ok(kite().why === 'Needs Pact of the Kite' && WASD.CHOICE_GROUPS.invocations.options.find((o) => o.id === 'kite-string').pact === 'pact-of-the-kite', 'Kite String needs Pact of the Kite: ' + kite().why);
  raw.choices.pactBoon = ['pact-of-the-kite'];
  ok(!kite().why && WASD.rules.derive(raw).choices.find((g) => g.id === 'pactBoon').picks[0].name === 'Pact of the Kite', 'with it, Kite String is open');
  // Fighting styles: for the classes named, or every class with one.
  const f = WASD.rules.derive(mk('Fighter', 'Human'));
  const p = WASD.rules.derive(raise(mk('Paladin', 'Human'), 'Paladin', 2));
  ok(f.fightingStyle.slots[0].options.includes('Net Fighting') && f.fightingStyle.slots[0].options.includes('Wall Fighting') && !p.fightingStyle.slots[0].options.includes('Net Fighting') && p.fightingStyle.slots[0].options.includes('Wall Fighting'),
    'Net Fighting for Fighters, Wall Fighting for every class with a style');
  const fr = mk('Fighter', 'Human'); fr.choices = { ...(fr.choices || {}), fightingStyles: ['Net Fighting'] };
  const fc = WASD.rules.derive(fr);
  ok(fc.fightingStyle.chosen[0].name === 'Net Fighting' && fc.fightingStyle.chosen[0].summary === 'Nets.' && WASD.CHOICE_GROUPS.extraFightingStyle.options.some((o) => o.name === 'Wall Fighting'), 'chosen like the others, and in the extra Fighting Style list');
  // The form: a fighting style for one class.
  await go('#/content'); await click('#pack-new-option-list');
  await put('#entryName', 'Styles Two'); await put('#addsTo', 'Fighting Style'); await next();
  ok($('#opt1-cls-fighter') && !$('#opt1-pact'), 'Options step: which classes, no Pact Boon');
  await put('#opt1-name', 'Rope Fighting'); await click('#opt1-cls-ranger'); await next();
  ok(/Rope Fighting \(for Ranger\)/.test(body()), 'review: ' + body()); await next(); await tick(150);
  ok(WASD.rules.derive(raise(mk('Ranger', 'Human'), 'Ranger', 2)).fightingStyle.slots[0].options.includes('Rope Fighting') && !WASD.rules.derive(mk('Fighter', 'Human')).fightingStyle.slots[0].options.includes('Rope Fighting'), 'saved: Rangers can choose it, Fighters can’t');
  setPacks([]); await tick(100);
  ok(WASD.CHOICE_GROUPS.metamagic.options.length === 8 && !WASD.FIGHTING_STYLES['Net Fighting'] && WASD.classData.Fighter.fightingStyle.options.length === 6, 'pack off: all back to the free rules');
}

// Options that teach more (cantrips, a pick from a list) and counters of the proficiency bonus or joining another (all made up).
const GRANTPACK = {
  id: 'gp', name: 'Grant Pack',
  races: [{ name: 'Juggler', speed: 30, resources: [{ name: 'Trick Dice', uses: 2, recharge: 'short', die: 'd8' }] }],
  lists: [
    { name: 'Tricks', options: [{ name: 'Spin' }, { name: 'Hop' }] },
    { name: 'Grant Styles', addsTo: 'Fighting Style', options: [
      { name: 'Chant Fighting', summary: 'Chants.', classes: ['Paladin'], cantrips: { count: 2, from: 'Wizard' } },
      { name: 'Trick Fighting', summary: 'Tricks.', classes: ['Fighter'], listPicks: [{ list: 'Tricks', count: 1 }], uses: 1, recharge: 'short', joins: 'Trick Dice', die: 'd6' },
      { name: 'Lost Fighting', summary: 'Lost.', classes: ['Fighter'], listPicks: [{ list: 'Nowhere Tricks', count: 1 }] },
    ] },
    { name: 'Owl Pacts', addsTo: 'Pact Boon', options: [{ name: 'Pact of the Owl', summary: 'An owl.', prof: true, recharge: 'long' }] },
  ],
};
async function optionGrants() {
  const opt = (o, addsTo = 'Fighting Style') => err({ lists: [{ name: 'L', addsTo, options: [{ name: 'A', ...o }] }] });
  const own = K.check(fileOf({ lists: [{ name: 'L', options: [{ name: 'A', cantrips: { count: 1, from: 'Wizard' }, listPicks: [{ list: 'X', count: 1 }], prof: 2, recharge: 'long' }] }] })).pack.lists[0].options[0];
  ok(!own.cantrips && !own.listPicks && own.prof === 2, 'a list of its own keeps a counter but teaches nothing');
  ok(/how many cantrips/.test(opt({ cantrips: { count: 9, from: 'Wizard' } })) && /class list the cantrips/.test(opt({ cantrips: { count: 1 } })) && /not both/.test(opt({ uses: 1, prof: true, recharge: 'long' }))
    && /needs uses/.test(opt({ joins: 'X' })) && /die needs uses/.test(opt({ die: 'd6' })) && /the die/.test(opt({ uses: 1, recharge: 'short', die: 'd7' })) && /proficiency bonus/.test(opt({ prof: 3, recharge: 'long' })) && !opt({ listPicks: [{ list: 'Tricks', count: 1 }] }, 'Metamagic'),
  'what an option teaches and its counter are checked');
  setPacks([K.check(JSON.stringify({ format: 'heros-ledger-pack', version: 1, ...GRANTPACK })).pack]); await tick(100);
  // Chant Fighting: two wizard cantrips for a Paladin, as Paladin spells.
  const pal = raise(mk('Paladin', 'Human'), 'Paladin', 2); pal.choices = { ...(pal.choices || {}), fightingStyles: ['Chant Fighting'] };
  let g = WASD.rules.derive(pal).choices.find((x) => x.id === 'extraFightingStyle--chant-fighting-cantrips');
  ok(g && g.allowed === 2 && g.left === 2 && g.cls === 'Paladin', 'Chant Fighting: 2 cantrips to pick: ' + JSON.stringify(g && [g.allowed, g.left, g.cls]));
  pal.choices['extraFightingStyle--chant-fighting-cantrips'] = ['Fire Bolt', 'Sacred Flame'];
  let ch = WASD.rules.derive(pal);
  ok(ch.spellcasting.spells.some((x) => x.name === 'Fire Bolt' && x.cls === 'Paladin') && !ch.spellcasting.spells.some((x) => x.name === 'Sacred Flame'), 'Fire Bolt is a Paladin cantrip; a cleric one isn’t taken');
  // Trick Fighting: a pick from Tricks, and a counter that joins the Juggler's Trick Dice.
  const fig = (race) => { const r = mk('Fighter', race); r.choices = { ...(r.choices || {}), fightingStyles: ['Trick Fighting'] }; return WASD.rules.derive(r); };
  ch = fig('Human');
  g = ch.choices.find((x) => x.id === 'list-tricks');
  const own1 = ch.combat.resources.find((x) => x.name === 'Trick Fighting');
  ok(g && g.allowed === 1 && g.cls === 'Fighter' && own1 && own1.max === 1 && own1.recharge === 'short' && own1.note === 'Your die: d6.', 'Trick Fighting: 1 trick, and a counter of its own (a d6): ' + JSON.stringify(own1));
  ch = fig('Juggler');
  const dice = ch.combat.resources.find((x) => x.name === 'Trick Dice');
  ok(dice && dice.max === 3 && dice.note === 'Your die: d8. Includes 1 from Trick Fighting (a d6).' && !ch.combat.resources.some((x) => x.name === 'Trick Fighting'), 'a Juggler: it joins Trick Dice: ' + JSON.stringify(dice));
  // Pact of the Owl: proficiency bonus uses.
  const wl = raise(mk('Warlock', 'Human'), 'Warlock', 5); wl.choices = { ...(wl.choices || {}), pactBoon: ['pact-of-the-owl'] };
  const owl = WASD.rules.derive(wl).combat.resources.find((x) => x.name === 'Pact of the Owl');
  ok(owl && owl.max === 3 && owl.recharge === 'long', 'Pact of the Owl: 3 uses at level 5');
  ok(/List not found: Nowhere Tricks/.test((await go('#/content'), page())), 'a list an option chooses from that isn’t there: the page says so');
  // The form.
  await click('#pack-new-option-list');
  await put('#entryName', 'Styles Three'); await put('#addsTo', 'Fighting Style'); await next();
  ok($('#opt1-cantrips') && $('#opt1-cantripClass') && $('#opt1-pickList') && $('#opt1-joins') && [...$('#opt1-uses').options].some((o) => o.value === 'pb'), 'Options step: cantrips, a list to choose from, proficiency bonus uses, a counter to join');
  await put('#opt1-name', 'Song Fighting'); await put('#opt1-cantrips', '1'); await next();
  ok(/class list/.test(error()) && focusId() === 'opt1-cantripClass', 'the class list is needed: ' + error());
  await put('#opt1-cantripClass', 'Wizard'); await put('#opt1-pickList', 'Tricks'); await put('#opt1-joins', 'Trick Dice'); await next();
  ok(/its uses/.test(error()) && focusId() === 'opt1-uses', 'a counter to join needs uses: ' + error());
  await put('#opt1-uses', 'pb'); await put('#opt1-recharge', 'long'); await next();
  ok(/Song Fighting \(gives 1 Wizard cantrip; 1 from Tricks; proficiency bonus uses, added to Trick Dice\)/.test(body()), 'review: ' + body()); await next(); await tick(150);
  const song = WASD.CHOICE_GROUPS.extraFightingStyle.options.find((o) => o.id === 'song-fighting');
  ok(song && song.prof === true && song.joins === 'Trick Dice' && song.grants.map((x) => `${x.group} ${x.count}`).join() === 'extraFightingStyle--song-fighting-cantrips 1,list-tricks 1', 'saved and in use: ' + JSON.stringify(song));
  const lists = () => document.querySelectorAll('[data-action="pack-edit"][data-kind="lists"]');
  lists()[lists().length - 1].click(); await tick(); await next();
  ok($('#opt1-cantrips').value === '1' && $('#opt1-cantripClass').value === 'Wizard' && $('#opt1-pickList').value === 'Tricks' && $('#opt1-uses').value === 'pb' && $('#opt1-joins').value === 'Trick Dice', 'editing shows what was saved');
  await click('#wizard-cancel');
  setPacks([]); await tick(100);
  ok(!WASD.CHOICE_GROUPS['extraFightingStyle--chant-fighting-cantrips'] && !WASD.rules.derive(pal).choices.some((x) => /chant/.test(x.id)), 'pack off: the pick is gone');
}

(async () => {
  try {
    WASD.resetCharacter(); WASD.hub.resetOrder(); await tick();
    for (const part of [checkingFiles, inUse, packOff, raceForm, renameAndEdit, optionLists, addingLists, addingMore, optionGrants]) {
      try { await part(); } catch (e) { log('EXCEPTION', part.name, e && e.stack); if ($('#wizard-dialog').open) await click('#wizard-cancel'); }
    }
  } catch (e) { log('EXCEPTION', e && e.stack); }
  const pre = document.createElement('pre'); pre.id = 'test-out'; pre.textContent = out.join('\n'); document.body.appendChild(pre);
})();
