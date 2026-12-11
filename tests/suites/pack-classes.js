// Pack classes suite: whole classes in content packs: the file checks, the form, New character, Level Up, the class
// table and limited uses, multiclassing, subclasses for a pack class, renaming, and what happens without the pack.
// Everything here is made up for the tests (no rulebook text). Expected numbers are worked out by hand (2014 rules).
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
const fileOf = (more) => JSON.stringify({ format: 'heros-ledger-pack', version: 1, id: 'test-pack', name: 'Filed', ...more });
const err = (more) => K.check(fileOf(more)).error || '';
const SMALL = { name: 'Testclass', hitDie: 8, saves: ['str'], skills: { count: 2 }, start: { weapon: 'club' } };
const cls = (more) => err({ classes: [{ ...SMALL, ...more }] });
const setPacks = (list) => K.change((p) => { p.length = 0; p.push(...list.map((x) => ({ on: true, ...J(x) }))); });
const radio = (name, value) => `#${$(`input[name=${name}][value="${value}"]`).id}`;

// A made-up class with a bit of everything, a subclass for it, and an option list it chooses from.
const LANTERN = {
  name: 'Lanternwarden', blurb: 'Keeps the light.', hitDie: 10, saves: ['wis', 'con'], primary: ['wis', 'dex'],
  armorProf: ['light', 'medium', 'shield'], weaponProf: ['simple', 'longsword'], tools: ['Tinker’s tools'],
  skills: { count: 2, from: ['Insight', 'Perception', 'Religion', 'Survival'] },
  start: { armor: 'scale-mail', weapon: 'longsword' },
  asi: [4, 8, 12, 16, 19], subclass: { level: 3, title: 'Lantern Oath' },
  fightingStyle: { from: 2, options: ['Defense', 'Dueling'] },
  features: { 1: [{ name: 'Glow', summary: 'You shed light.' }, { name: 'Flare', summary: 'A burst of light.' }], 2: [{ name: 'Lantern Style', summary: 'Pick a style.' }], 5: [{ name: 'Brighter', summary: 'More light.' }] },
  columns: [{ label: 'Lantern die', values: { 1: 'd4', 5: 'd6', 11: 'd8', 17: 'd10' } }, { label: 'Flares', values: { 1: 1, 6: 2, 13: 3 } }],
  resources: [{ name: 'Flare', column: 'Flares', recharge: 'short' }, { name: 'Beacon', from: 2, ability: 'wis', recharge: 'long' }],
  listPicks: [{ list: 'Wards', count: 1, level: 1 }, { list: 'Wards', count: 1, level: 6 }],
  multiclass: { needs: [['wis'], ['dex', 'str']], armorProf: ['light'], weaponProf: ['simple'], skills: 1 },
};
const EMBERS = { class: 'Lanternwarden', name: 'Oath of Embers', features: { 3: [{ name: 'Ember Strike', summary: 'Hot.' }], 7: [{ name: 'Ember Ward', summary: 'Warm.' }] }, resources: [{ name: 'Kindle', from: 3, uses: 2, recharge: 'long' }] };
const WARDS = { name: 'Wards', options: [{ name: 'Ward of Dawn', summary: 'Bright.' }, { name: 'Ward of Dusk' }, { name: 'Ward of Noon' }] };
const PACK = { id: 'lamp', name: 'Lamp Pack', classes: [LANTERN, { ...SMALL, name: 'fighter' }], subclasses: [EMBERS, { class: 'Nobody', name: 'Lost Oath' }], lists: [WARDS] };
/** The pack as the app keeps it, checked like an imported file. */
const CLEAN = () => K.check(JSON.stringify({ format: 'heros-ledger-pack', version: 1, ...PACK })).pack;
/** A level 1 character from New character's fields, with the class's suggested scores. */
function mk(className, raceName, more) {
  const f = { charName: 'Lamp', className, race: raceName || 'Human', ...more };
  Object.entries(WASD.classData[className].suggested).forEach(([k, v]) => { f['score-' + k] = String(v); });
  return WASD.newCharacter.build(f);
}
/** Raise a raw character to a level in one class (features come from the pack while it is on). */
const raise = (raw, className, to) => { while (WASD.classesOf(raw).find((c) => c.name === className).level < to) WASD.gainLevel(raw, className); return raw; };

async function checkingFiles() {
  ok(!cls({}), 'the smallest class passes');
  ok(/one of/.test(cls({ hitDie: 7 })) && /at least one saving throw/.test(cls({ saves: [] })) && /how many skills/.test(cls({ skills: undefined })) && /only 2 skills/.test(cls({ skills: { count: 3, from: ['Insight', 'Religion'] } })), 'hit die, saves and skills are checked');
  ok(/starting weapon/.test(cls({ start: undefined })) && /one of/.test(cls({ start: { weapon: 'laser' } })) && /one of/.test(cls({ start: { weapon: 'club', armor: 'shield' } })), 'starting gear is from the SRD tables');
  ok(/1 to 20/.test(cls({ subclass: { level: 0, title: 'Way' } })) && /subclasses are called/.test(cls({ subclass: { level: 3 } })) && /one of/.test(cls({ fightingStyle: { from: 2, options: ['Kung Fu'] } })), 'subclass level and fighting styles are checked');
  ok(/level from 1 to 20/.test(cls({ columns: [{ label: 'Die', values: { 0: 'd4' } }] })) && /commas/.test(cls({ columns: [{ label: 'Die', values: { 1: 'd4, d6' } }] })) && /two columns/.test(cls({ columns: [{ label: 'Die', values: { 1: 1 } }, { label: 'die', values: { 1: 2 } }] })), 'the class table is checked');
  ok(/no column called/.test(cls({ resources: [{ name: 'Zap', column: 'Zaps', recharge: 'long' }] })) && /no numbers/.test(cls({ columns: [{ label: 'Die', values: { 1: 'd4' } }], resources: [{ name: 'Zap', column: 'Die', recharge: 'long' }] })), 'uses from a column need that column, with numbers');
  ok(/one of/.test(cls({ multiclass: { needs: [['luck']] } })) && /1 to 20/.test(cls({ asi: [0] })), 'multiclassing and ASI levels are checked');
  const a = K.check(fileOf({ classes: [{ ...SMALL, asi: [] }, { ...SMALL, name: 'Other', evil: 1 }] })).pack;
  ok(a.classes[0].asi.length === 0 && K.check(JSON.stringify(K.fileOf(a))).pack.classes[0].asi.length === 0 && a.classes[1].asi.join() === '4,8,12,16,19', 'no ASIs stays none after export and import; left out, the usual levels');
  ok(!/evil/.test(JSON.stringify(a)), 'only known fields are kept');
  ok(!err({ subclasses: [{ class: 'Nobody', name: 'Lost' }] }) && !err({ subclasses: [{ class: 'Lanternwarden', name: 'X', spellList: ['Bless'] }] }), 'a subclass can name a pack class, and list spells for it (they count if the class casts: pack-casting suite)');
  ok(/one of/.test(err({ subclasses: [{ class: 'Fighter', name: 'X', critOn: { level: 1, roll: 19 } }] })) || /3 to 20/.test(err({ subclasses: [{ class: 'Fighter', name: 'X', critOn: { level: 1, roll: 19 } }] })), 'an SRD class’s subclass is still checked against its level');
}

async function inUse() {
  setPacks([CLEAN()]); await tick(100);
  const c = WASD.classData.Lanternwarden;
  ok(c && c.pack === 'Lamp Pack' && c.hitDie === 10 && c.saves.join() === 'wis,con' && c.skillChoice.count === 2 && c.skillChoice.from.length === 4, 'the pack class is in use');
  ok(c.track['Lantern die'][0] === 'd4' && c.track['Lantern die'][4] === 'd6' && c.track['Lantern die'][19] === 'd10' && c.track.Flares[5] === 2 && c.track.Flares[0] === 1, 'its class table runs from level 1 to 20');
  ok(c.resources[0].table.slice(0, 7).join() === '1,1,1,1,1,2,2' && c.resources[0].id === 'class-lanternwarden-flare' && c.start.weapon.ability === 'str' && c.start.armor.armor.maxDex === 2, 'uses from the column, and the starting gear');
  ok(c.suggested.wis === 15 && c.suggested.dex === 14 && c.suggested.con === 13 && c.suggested.cha === 8, 'suggested scores start from the best abilities');
  ok(WASD.subclassesFor('Lanternwarden').map((s) => s.name).join() === 'Oath of Embers' && WASD.subclassOf('Lanternwarden', 'Oath of Embers').level === 3 && WASD.subclassOf('Lanternwarden', 'Oath of Embers').title === 'Lantern Oath', 'its subclass from the pack, with the class’s level and title');
  ok(JSON.stringify(WASD.MULTICLASS.Lanternwarden.needs) === '[["wis"],["dex","str"]]' && WASD.CHOICE_GROUPS['classSkill-lanternwarden'].from === 'Lanternwarden', 'its multiclassing rules');
  const p = K.list()[0];
  ok(/free rules/.test(K.clashOf(p.classes[1])) && K.classMissing(p.subclasses[1]) === 'Nobody', 'Fighter is taken; Lost Oath has no class');
  await go('#/content');
  ok(/Classes/.test(page()) && /d10 hit die · Saves: Wisdom, Constitution · 4 features · Lantern Oath at level 3/.test(page()), 'the page lists it');
  ok(/there is no class called Nobody/.test(page()) && /Not used: this name is already in the free rules/.test(page()), 'and what isn’t used');
  ok(['constructor', 'toString'].every((n) => WASD.subclassesFor(n).length === 0), 'names like “constructor” have no subclasses');
}

async function newCharacter() {
  setPacks([CLEAN()]); await tick(100);
  const raw = mk('Lanternwarden');
  const ch = WASD.rules.derive(raw);
  // Human: +1 to every score. Wisdom 15+1, Dexterity 14+1, Constitution 13+1 (+2), so 10 + 2 = 12 hit points.
  ok(raw.combat.hitDie === 10 && raw.combat.hp.max === 12 && raw.proficiencies.saves.join() === 'wis,con', 'hit die, hit points and saves: ' + raw.combat.hp.max);
  ok(raw.equipment.items.some((i) => i.id === 'scale-mail' && i.equipped) && raw.combat.attacks[0].name === 'Longsword' && ch.combat.armorClass === 16, 'scale mail and a longsword: AC 14 + 2 = ' + ch.combat.armorClass);
  ok(ch.features.filter((x) => x.source === 'Lanternwarden 1').map((x) => x.name).join() === 'Glow,Flare' && ch.features.every((x) => x.source !== 'Lanternwarden 1' || x.pack === 'Lamp Pack'), 'level 1 features, from the pack');
  ok(ch.classTrack.map((t) => `${t.label} ${t.value}`).join() === 'Lantern die d4,Flares 1', 'the class table');
  const flare = ch.combat.resources.find((x) => x.name === 'Flare');
  ok(flare && flare.max === 1 && flare.recharge === 'short' && !ch.combat.resources.some((x) => x.name === 'Beacon'), 'Flare has 1 use; Beacon waits for level 2');
  ok((ch.choices.find((g) => g.id === 'list-wards') || {}).allowed === 1, 'one ward to choose');
  ok(ch.equipment.weaponProfs.includes('longsword') && ch.equipment.armorProfs.join() === 'light,medium,shield' && ch.combat.armorNotes.join() === 'Scale mail: disadvantage on Stealth checks.', 'proficiencies (no “not proficient” note): ' + JSON.stringify([ch.equipment.weaponProfs, ch.equipment.armorProfs, ch.combat.armorNotes]));

  // The dialog.
  await go('#/'); await click('#new-character'); await put('#char-name-input', 'Wick'); await next();
  ok(/Lanternwarden Keeps the light\. d10 hit die\. Saves: Wis, Con\. Lantern Oath at level 3: Oath of Embers\. From your pack Lamp Pack\./.test(body()), 'the class list: ' + (body().match(/Lanternwarden[^.]*\.[^.]*\.[^.]*\.[^.]*\.[^.]*\./) || [''])[0]);
  await click(radio('className', 'Lanternwarden')); await next();
  await click(radio('race', 'Human')); await next();
  ok(/Lanternwardens choose 2 skills from the list below\./.test(body()) && !/usual picks/.test(body()) && $('#classSkills-Insight') && !$('#classSkills-Athletics'), 'Skills: 2 from its list');
  await click('#classSkills-Insight'); await click('#classSkills-Survival');
  for (let i = 0; i < 8 && !/Review/.test(heading()); i++) {
    if ($('#suggest-scores')) await click('#suggest-scores');
    await next();
  }
  ok(/Review/.test(heading()), heading() + ' ' + error());
  await next(); await tick(150);
  ok(WASD.raw.identity.className === 'Lanternwarden' && WASD.raw.combat.hitDie === 10 && WASD.raw.proficiencies.skills.Insight === 'proficient', 'Wick is a Lanternwarden: ' + status());
}

async function levelUp() {
  setPacks([CLEAN()]); await tick(100);
  WASD.addCharacter(mk('Lanternwarden')); await go('#/');
  await click('#level-up-btn');
  ok(/Hit points/.test(heading()) && /d10/.test(body()), heading());
  await click('#hp-method-average'); await next();
  for (let i = 0; i < 6 && !/Review/.test(heading()); i++) await next();
  ok(/Review/.test(heading()) && /Lantern Style/.test(body()), 'level 2 brings Lantern Style: ' + heading());
  await next(); await tick(150);
  let ch = WASD.character;
  // Level 2: 6 (average of a d10) + 2 Constitution.
  ok(ch.combat.hp.max === 20 && ch.identity.level === 2, 'hit points 12 + 8 = ' + ch.combat.hp.max);
  const beacon = ch.combat.resources.find((x) => x.name === 'Beacon');
  ok(beacon && beacon.max === 3 && beacon.recharge === 'long', 'Beacon: 3 uses (Wisdom 16)');
  const fs = (ch.fightingStyle || { slots: [] }).slots;
  ok(fs.length === 1 && fs[0].options.join() === 'Defense,Dueling', 'a fighting style slot with its two options');

  // Level 3: the only subclass is taken; level 6: Flares 2 and a second ward.
  const raw = raise(J(WASD.raw), 'Lanternwarden', 6);
  ch = WASD.rules.derive(raw);
  ok(raw.identity.subclass === 'Oath of Embers' && ch.features.some((x) => x.name === 'Ember Strike' && x.source === 'Oath of Embers 3') && ch.features.some((x) => x.name === 'Brighter' && x.source === 'Lanternwarden 5'), 'Oath of Embers at 3, Brighter at 5');
  ok(ch.classTrack.map((t) => `${t.label} ${t.value}`).join() === 'Lantern die d6,Flares 2' && ch.combat.resources.find((x) => x.name === 'Flare').max === 2 && ch.combat.resources.find((x) => x.name === 'Kindle').max === 2, 'Lantern die d6, 2 Flares, Kindle');
  ok((ch.choices.find((g) => g.id === 'list-wards') || {}).allowed === 2, 'two wards at level 6');
  ok(WASD.featuresAt('Lanternwarden', 4, '').length === 0 && WASD.classData.Lanternwarden.asi.includes(4), 'level 4: an Ability Score Improvement');

  // Another class: a Fighter 1 can take Lanternwarden with Wisdom 13 and Strength 13.
  const f = WASD.rules.derive(mk('Fighter', 'Elf')); // Wisdom 12
  ok(/Lanternwarden needs Wisdom 13/.test(WASD.whyNotClass(f, 'Lanternwarden')), 'the Fighter needs Wisdom 13: ' + WASD.whyNotClass(f, 'Lanternwarden'));
  const fr = mk('Fighter', 'Elf'); fr.abilityScores.wis = 13;
  WASD.gainLevel(fr, 'Lanternwarden');
  const two = WASD.rules.derive(fr);
  ok(fr.identity.classes[1].hitDie === 10 && two.combat.hitDice === '1d10 + 1d10' || two.combat.hitDice === '2d10', 'its hit die is saved with it: ' + two.combat.hitDice);
  ok(WASD.multiclassGives('Lanternwarden').join() === 'light armor,simple weapons,one skill from the Lanternwarden list' && two.choices.some((g) => g.id === 'classSkill-lanternwarden' && g.allowed === 1), 'it gives light armor, simple weapons and a skill');
}

async function packOff() {
  setPacks([CLEAN()]); await tick(100);
  const solo = raise(mk('Lanternwarden'), 'Lanternwarden', 3);
  const multi = mk('Fighter'); multi.abilityScores.wis = 13; WASD.gainLevel(multi, 'Lanternwarden');
  WASD.addCharacter(multi);
  WASD.addCharacter(solo); await tick(100);
  K.change((x) => { x[0].on = false; }); await tick(100);
  ok(!WASD.classData.Lanternwarden && !WASD.MULTICLASS.Lanternwarden && !WASD.CHOICE_GROUPS['classSkill-lanternwarden'], 'pack off: the class is gone');
  const ch = WASD.character;
  ok(ch.identity.classes[0].classMissing && ch.combat.hitDie === 10 && ch.features.some((x) => x.name === 'Glow') && !ch.combat.resources.some((x) => x.name === 'Flare'), 'a Lanternwarden keeps its saved features; its uses wait for the pack');
  await go('#/card/identity'); ok(/Lanternwarden isn’t in a content pack that is on/.test(page()), 'the Identity card says so');
  await go('#/'); await click('#level-up-btn'); ok(/can’t level up in it/.test(status()) && !$('#wizard-dialog').open, 'Level Up says why it can’t: ' + status());
  const m = WASD.rules.derive(multi);
  ok(m.combat.hitDice === '1d10 + 1d10' || m.combat.hitDice === '2d10', 'the second class keeps its hit die: ' + m.combat.hitDice);
  ok(!WASD.checkClasses(multi.identity), 'and its class list still imports');
  K.change((x) => { x[0].on = true; }); await tick(100);
  ok(WASD.character.combat.resources.some((x) => x.name === 'Flare') && !WASD.character.identity.classes[0].classMissing, 'pack on: back');
}

async function classForm() {
  setPacks([CLEAN()]); await go('#/content'); // the Wards list is there to choose from
  ok($('#pack-new-class'), 'the page has Add a class');
  await click('#pack-new-class');
  ok(heading() === 'Step 1 of 9: Name and basics', heading());
  await put('#entryName', 'wizard'); await next(); ok(/already in the free rules/.test(error()), 'Wizard is taken');
  await put('#entryName', 'Lanternwarden'); await next(); ok(/already in the pack Lamp Pack/.test(error()), 'so is Lanternwarden');
  await put('#entryName', 'Ash/Smoke'); await next(); ok(/slash/.test(error()), 'no slash in the name');
  await put('#entryName', 'Ashcaller'); await next(); ok(/at least one saving throw/.test(error()) && focusId() === 'csave-str', 'saves are needed');
  await click('#csave-con'); await click('#csave-cha'); await put('#hitDie', '12'); await put('#primary1', 'cha'); await put('#primary2', 'con'); await next();
  ok(/Proficiencies and skills/.test(heading()), heading());
  await click('#prof-armor-light'); await click('#prof-weapon-simple'); await put('#weaponNames', 'Laser'); await next(); ok(/“Laser” isn’t a weapon/.test(error()), 'weapons are from the SRD table');
  await put('#weaponNames', 'scimitar'); await put('#skillCount', '3'); await click('#cskill-arcana'); await click('#cskill-history'); await next();
  ok(/Check at least 3 skills/.test(error()) && focusId() === 'skillCount', 'more skills than checked');
  await click('#cskill-insight'); await next();
  ok(/Starting gear/.test(heading()), heading());
  await put('#startWeapon', 'scimitar'); await put('#startArmor', 'leather'); await next();
  ok(/Features/.test(heading()) && $('#asi-4').checked && $('#asi-19').checked && !$('#asi-6').checked, 'Features, with the usual ASI levels checked');
  await next(); ok(/Add at least one feature/.test(error()), 'a class needs a feature');
  await click('#feature-add'); ok(focusId() === 'feature1-level', 'a new feature group gets focus');
  await put('#feature1-name', 'Ash Cloud'); await next(); ok(/Write what Ash Cloud does/.test(error()), 'a feature needs its text');
  await put('#feature1-text', 'You make smoke.'); await click('#asi-6'); await put('#subLevel', '2'); await next();
  ok(/Enter what the subclasses are called/.test(error()) && focusId() === 'subTitle', 'subclasses need a title');
  await put('#subTitle', 'Ash Circle'); await next();
  ok(/Class table/.test(heading()), heading());
  await click('#col-add'); await put('#col1-label', 'Embers'); await put('#col1-values', '1: 2, 5 3'); await next();
  ok(/“5 3” should look like 5: d6/.test(error()) && focusId() === 'col1-values', 'values are checked: ' + error());
  await put('#col1-values', '1: 2, 5: 3, 11: 4'); await click('#col-add'); await put('#col2-label', 'Ash die'); await put('#col2-values', '1: d6, 9: d8'); await next();
  ok(/Rules the app applies/.test(heading()), heading());
  await put('#fsFrom', '1'); await next(); ok(/Check the fighting styles/.test(error()), 'a fighting style needs its options');
  await click('#fs-archery');
  await click('#uses-add'); ok($('#uses1-count option[value="column:Embers"]') && !$('#uses1-count option[value="column:Ash die"]'), 'a column with numbers can count uses');
  await put('#uses1-name', 'Smolder'); await put('#uses1-count', 'column:Embers'); await put('#uses1-rest', 'short');
  await click('#lp-add'); await put('#lp1-list', 'Wards'); await put('#lp1-count', '2'); await next();
  ok(/Spellcasting \(optional\)/.test(heading()) && $('#castType').value === '', 'then Spellcasting, none by default: ' + heading());
  await next();
  ok(/Multiclassing/.test(heading()) && !$('#mcNeed2'), heading());
  await put('#mcNeed1', 'cha'); await put('#mcNeed2', 'con'); await put('#mcJoin', 'and'); await click('#mc-armor-light'); await put('#mcSkills', '1'); await next();
  ok(/Review/.test(heading()) && /Hit die d12/.test(body()) && /Saving throws Constitution, Charisma/.test(body()) && /Starting gear Scimitar, Leather armor/.test(body()) && /Level 1 Ash Cloud/.test(body())
    && /Ability Score Improvements at levels 4, 6, 8, 12, 16 and 19/.test(body()) && /Ash Circle at level 2/.test(body()) && /Smolder \(the Embers column, on the Combat card\)/.test(body())
    && /multiclassing needs Charisma 13 and Constitution 13/.test(body()), 'review: ' + body());
  await next();
  ok(/Ashcaller saved in Lamp Pack/.test(status()), status());
  const a = K.list()[0].classes.find((x) => x.name === 'Ashcaller');
  ok(a && a.hitDie === 12 && a.saves.join() === 'con,cha' && a.primary.join() === 'cha,con' && a.weaponProf.join() === 'simple,scimitar' && a.skills.count === 3 && a.skills.from.join() === 'Arcana,History,Insight'
    && a.start.weapon === 'scimitar' && a.start.armor === 'leather' && a.asi.join() === '4,6,8,12,16,19' && a.subclass.level === 2 && a.fightingStyle.options.join() === 'Archery'
    && a.columns[0].values[5] === '3' && a.resources[0].column === 'Embers' && a.listPicks[0].count === 2 && JSON.stringify(a.multiclass.needs) === '[["cha"],["con"]]', 'saved: ' + JSON.stringify(a));
  ok(WASD.classData.Ashcaller && WASD.classData.Ashcaller.resources[0].table[4] === 3, 'in use right away');

  // A subclass for it.
  await click('#pack-new-subclass');
  ok([...$('#className').options].some((o) => o.value === 'Ashcaller' && /Ash Circle, level 2/.test(o.textContent)), 'Add a subclass offers the pack class');
  await put('#className', 'Ashcaller'); await put('#entryName', 'Circle of Soot'); await next();
  ok(/Add a feature for each Ashcaller level/.test(body()) && $('#feature1-level').value === '2', 'one feature group, at level 2: ' + body());
  await put('#feature1-name', 'Soot'); await put('#feature1-text', 'Dark.'); await next(); await next(); await next(); await next();
  ok(/Spellcasting \(optional\)/.test(heading()) && /Ashcallers don’t cast spells/.test(body()), 'Ashcallers don’t cast, so the subclass can bring spellcasting: ' + heading());
  await next();
  ok(/Review/.test(heading()) && /Circle of Soot \(Ashcaller\)/.test(body()), heading());
  await next(); ok(/Circle of Soot saved/.test(status()) && WASD.subclassesFor('Ashcaller').map((s) => s.name).join() === 'Circle of Soot', 'it is the class’s subclass: ' + status());
}

async function renameAndEdit() {
  setPacks([CLEAN()]); await tick(100);
  const raw = raise(mk('Lanternwarden'), 'Lanternwarden', 3);
  WASD.addCharacter(raw); await go('#/content');
  await click('#edit-lamp-classes-lanternwarden');
  ok(/Characters that have this class are updated/.test(body()) && $('#entryName').value === 'Lanternwarden' && $('#csave-wis').checked && $('#hitDie').value === '10', 'Edit fills the form');
  await put('#entryName', 'Lampwarden');
  for (let i = 0; i < 8 && !/Multiclassing/.test(heading()); i++) await next();
  ok(/This class needs Wisdom 13 and Dexterity 13 or Strength 13\. That stays/.test(body()), 'prerequisites the form can’t show are kept: ' + body());
  await next(); await next(); await tick(150);
  const r = WASD.raw;
  ok(r.identity.className === 'Lampwarden' && r.features.some((x) => x.source === 'Lampwarden 1') && !r.features.some((x) => /^Lanternwarden/.test(x.source)), 'the character follows the new name');
  const saved = K.list()[0].classes[0];
  ok(saved.name === 'Lampwarden' && JSON.stringify(saved.multiclass.needs) === '[["wis"],["dex","str"]]' && saved.columns[0].values[17] === 'd10' && saved.resources[0].column === 'Flares', 'the rest is unchanged: ' + JSON.stringify(saved.multiclass));
  ok(K.list()[0].subclasses[0].class === 'Lampwarden' && WASD.character.identity.subclass === 'Oath of Embers' && WASD.character.combat.resources.some((x) => x.name === 'Kindle'), 'and so does its subclass');
}

async function lateSubclass() {
  setPacks([{ ...CLEAN(), subclasses: [] }]); await tick(100);
  const raw = raise(mk('Lanternwarden'), 'Lanternwarden', 3);
  ok(raw.identity.subclass === '' && WASD.rules.derive(raw).identity.classes[0].missing === false, 'Lanternwarden 3 without a subclass in any pack: none, and nothing is missing');
  WASD.addCharacter(raw);
  setPacks([CLEAN()]); await tick(100);
  await go('#/card/identity');
  const b = $('#change-subclass-lanternwarden');
  ok(b && b.textContent.trim() === 'Choose subclass' && /Class Lanternwarden, from your pack Lamp Pack/.test(page()), 'when the pack gets one, Choose subclass appears');
  await click('#change-subclass-lanternwarden'); await click('#newSubclass-oath-of-embers'); await next(); await tick(150);
  ok(WASD.raw.identity.subclass === 'Oath of Embers' && WASD.character.features.some((x) => x.name === 'Ember Strike'), 'chosen: ' + status());
  await go('#/card/identity'); ok(/Class Lanternwarden \(Oath of Embers\), from your pack Lamp Pack/.test(page()), 'the Identity card says where it comes from');
  await go('#/card/features'); ok(/Lantern die d4/.test(page()) && /Glow Lanternwarden 1 From your pack Lamp Pack/.test(page()), 'the Features card shows the class table and the pack: ' + page().slice(0, 300));
}

// A subclass with its own table: uses counted from a column (with "Unlimited"), and a die shown from one.
const TRICKS = {
  class: 'Fighter', name: 'Test Masters', features: { 3: [{ name: 'Tricks', summary: 'Made up.' }] },
  columns: [{ label: 'Trick dice', values: { 3: 4, 7: 5, 15: 6 } }, { label: 'Trick die', values: { 3: 'd8', 10: 'd10', 18: 'd12' } }, { label: 'Shifts', values: { 3: 1, 11: 2, 18: 'Unlimited' } }],
  resources: [{ name: 'Trick Dice', from: 3, column: 'Trick dice', die: 'Trick die', recharge: 'short' }, { name: 'Shift', from: 3, column: 'Shifts', recharge: 'short' }],
};
async function subclassTables() {
  const sub = (more) => err({ subclasses: [{ ...TRICKS, ...more }] });
  ok(!sub({}), 'a subclass with a table passes');
  ok(/no column called “Tricks”/.test(sub({ resources: [{ name: 'X', from: 3, column: 'Tricks', recharge: 'long' }] }))
    && /no column called “Dice” to show the die from/.test(sub({ resources: [{ name: 'X', from: 3, uses: 1, die: 'Dice', recharge: 'long' }] })), 'a column to count from, or to show the die from, must be in its table');
  setPacks([{ ...CLEAN(), subclasses: [...CLEAN().subclasses, K.check(fileOf({ subclasses: [TRICKS] })).pack.subclasses[0]] }]); await tick(100);
  const raw = mk('Fighter');
  const at = {};
  for (let l = 2; l <= 20; l++) {
    WASD.gainLevel(raw, 'Fighter', l === 3 ? 'Test Masters' : undefined);
    const ch = WASD.rules.derive(raw);
    const r = (n) => ch.combat.resources.find((x) => x.name === n) || {};
    at[l] = { dice: r('Trick Dice').max, note: r('Trick Dice').note, shift: r('Shift').unlimited ? 'Unlimited' : r('Shift').max, track: (ch.classTrack.find((t) => t.label === 'Trick dice') || {}).value };
  }
  ok(at[3].dice === 4 && at[3].note === 'Your die: d8.' && at[3].shift === 1 && at[3].track === 4, 'Fighter 3: 4 trick dice (d8), 1 shift, and the table on the sheet: ' + JSON.stringify(at[3]));
  ok(at[7].dice === 5 && at[10].note === 'Your die: d10.' && at[11].shift === 2 && at[15].dice === 6, 'the counts and the die grow by level');
  ok(at[18].shift === 'Unlimited' && at[18].note === 'Your die: d12.' && at[20].shift === 'Unlimited', 'Unlimited from 18th level: ' + JSON.stringify(at[18]));
  WASD.addCharacter(raw); await go('#/card/features');
  ok(/Trick dice 6/.test(page()) && /Trick die d12/.test(page()) && /Shifts Unlimited/.test(page()), 'the Features card shows the subclass table');
  const head = [...document.querySelectorAll('#card-view-body h2')].find((x) => x.textContent === 'Test Masters table, Fighter level 20');
  ok(head && head.nextElementSibling.tagName === 'DL' && /Trick dice\s*6/.test(head.nextElementSibling.textContent), 'the subclass table has a heading of its own, with its numbers under it');
  ok(document.querySelector('#header-stats .header-stat dt').textContent === 'Human Fighter: Test Masters', 'the Level tile shows the class and its pack subclass: ' + document.querySelector('#header-stats .header-stat dt').textContent);
  // A class column can say Unlimited too.
  const flare = K.check(fileOf({ classes: [{ ...SMALL, name: 'Flarer', columns: [{ label: 'Flares', values: { 1: 2, 20: 'Unlimited' } }], resources: [{ name: 'Flare', column: 'Flares', recharge: 'long' }] }] })).pack;
  setPacks([flare]); await tick(100);
  const fr = mk('Flarer');
  ok((WASD.rules.derive(fr).combat.resources.find((x) => x.name === 'Flare') || {}).max === 2, 'a class counter from its column');
  while (WASD.classesOf(fr)[0].level < 20) WASD.gainLevel(fr, 'Flarer');
  ok((WASD.rules.derive(fr).combat.resources.find((x) => x.name === 'Flare') || {}).unlimited, 'and Unlimited at 20');

  // The form.
  setPacks([CLEAN()]); await tick(100); await go('#/content');
  await click('#pack-new-subclass'); await put('#className', 'Fighter'); await put('#entryName', 'Form Masters'); await next();
  await put('#feature1-name', 'Moves'); await put('#feature1-text', 'Made up.'); await next();
  ok(/Subclass table \(optional\)/.test(heading()) && /change with the Fighter level/.test(body()), 'the Subclass table step: ' + heading());
  await click('#col-add'); await put('#col1-label', 'Move dice'); await put('#col1-values', '3: 4, 7 5'); await next();
  ok(/“7 5” should look like 5: d6/.test(error()) && focusId() === 'col1-values', 'values are checked: ' + error());
  await put('#col1-values', '3: 4, 7: 5, 18: Unlimited'); await click('#col-add'); await put('#col2-label', 'Move die'); await put('#col2-values', '3: d8, 10: d10'); await next();
  ok(/Rules the app applies/.test(heading()), heading());
  await click('#uses-add'); await put('#uses1-name', 'Move Dice');
  ok([...$('#uses1-count').options].some((o) => o.value === 'column:Move dice') && ![...$('#uses1-count').options].some((o) => o.value === 'column:Move die')
    && $('#uses1-die') && [...$('#uses1-die').options].map((o) => o.value).join() === ',Move die', 'uses can count from a number column, and show the die from the other');
  await put('#uses1-count', 'column:Move dice'); await put('#uses1-die', 'Move die'); await put('#uses1-rest', 'short');
  for (let i = 0; i < 4 && !/Review/.test(heading()); i++) await next();
  ok(/Review/.test(heading()) && /a table with Move dice and Move die on the Features card/i.test(body()), 'review: ' + body());
  await next(); await tick(150);
  const saved = K.list()[0].subclasses.find((x) => x.name === 'Form Masters');
  ok(saved && saved.columns.length === 2 && saved.columns[0].values[18] === 'Unlimited' && JSON.stringify(saved.resources[0]) === JSON.stringify({ name: 'Move Dice', from: 3, column: 'Move dice', die: 'Move die', recharge: 'short' }), 'saved: ' + JSON.stringify(saved && saved.resources));
  await click('[aria-label="Edit Form Masters"]'); await next(); await next();
  ok($('#col1-values').value === '3: 4, 7: 5, 18: Unlimited' && $('#col2-label').value === 'Move die', 'Edit fills the table');
  await next(); ok($('#uses1-count').value === 'column:Move dice' && $('#uses1-die').value === 'Move die', 'and the counter');
  await click('#wizard-cancel');
}

// Magic item rules (made up): more attunement by level, saves per attuned item, an ability for magic weapons,
// a counter of twice an ability modifier, and options in a list that need a level.
const TINKER = {
  ...SMALL, name: 'Tinkerer', saves: ['con', 'int'], primary: ['int', 'con'], weaponProf: ['simple', 'martial'], subclass: { level: 3, title: 'Specialty' },
  features: { 1: [{ name: 'Tinkering', summary: 'Small fixes.' }] }, attunement: { 10: 4, 14: 5, 18: 6 }, attunedSaves: 20, listPicks: [{ list: 'Gizmos', count: 2, level: 2 }],
  resources: [{ name: 'Spark Store', from: 11, ability: 'int', times: 2, recharge: 'long' }],
};
const SMITHY = { class: 'Tinkerer', name: 'Test Smithy', features: { 3: [{ name: 'Smithing', summary: 'Hammers.' }] }, magicWeapons: { ability: 'int', level: 3 } };
const GIZMOS = { name: 'Gizmos', options: [{ name: 'Cog' }, { name: 'Spring' }, { name: 'Big Cog', level: 6 }] };
async function magicItems() {
  ok(/from 4 to 10/.test(cls({ attunement: { 10: 3 } })) && /saving throws per attuned item/.test(cls({ attunedSaves: 0 })) && /ability for magic weapons/.test(cls({ magicWeapons: { ability: 'luck', level: 3 } }))
    && /level of the ability for magic weapons/.test(err({ subclasses: [{ class: 'Fighter', name: 'X', magicWeapons: { ability: 'int', level: 2 } }] }))
    && /attune to at level 2: the level is 3 or higher/.test(err({ subclasses: [{ class: 'Fighter', name: 'X', attunement: { 2: 4 } }] }))
    && /the level it needs/.test(err({ lists: [{ name: 'L', options: [{ name: 'A', level: 21 }] }] })), 'the new fields are checked');
  const pack = K.check(fileOf({ classes: [TINKER], subclasses: [SMITHY], lists: [GIZMOS] })).pack;
  ok(JSON.stringify(pack.classes[0].attunement) === '{"10":4,"14":5,"18":6}' && pack.classes[0].attunedSaves === 20 && pack.classes[0].resources[0].times === 2
    && pack.subclasses[0].magicWeapons.level === 3 && pack.lists[0].options[2].level === 6 && !('level' in pack.lists[0].options[0]), 'they are kept');
  setPacks([{ ...pack, id: 'tink', name: 'Tink Pack' }]); await tick(100);

  const raw = mk('Tinkerer');
  raw.abilityScores.int = 16; raw.abilityScores.str = 10;
  const at = (lv) => { while (WASD.classesOf(raw)[0].level < lv) WASD.gainLevel(raw, 'Tinkerer', WASD.classesOf(raw)[0].level === 2 ? 'Test Smithy' : undefined); return WASD.rules.derive(raw); };
  let d = at(2);
  const g = d.choices.find((x) => x.name === 'Gizmos');
  ok(d.equipment.maxAttuned === 3 && g && g.options.find((o) => o.name === 'Big Cog').why === 'Needs tinkerer level 6' && !g.options.find((o) => o.name === 'Cog').why, 'level 2: 3 items; Big Cog needs tinkerer level 6: ' + JSON.stringify(g && g.options));
  raw.choices = { 'list-gizmos': ['cog', 'spring'] };
  WASD.items.give(raw, { name: 'Plain Hammer', kind: 'weapon', base: 'warhammer' });
  WASD.items.give(raw, { name: 'Humming Hammer', kind: 'weapon', base: 'warhammer', modifiers: [{ stat: 'toHit', value: 1 }, { stat: 'damage', value: 1 }] });
  WASD.items.give(raw, { name: 'Quiet Ring', kind: 'accessory', attunement: true });
  WASD.items.give(raw, { name: 'Loud Ring', kind: 'accessory', attunement: true });
  raw.equipment.items.filter((i) => /Hammer|Ring/.test(i.name)).forEach((i) => { i.equipped = true; if (i.attunement) i.attuned = true; });
  d = at(3);
  const atk = (n) => d.combat.attacks.find((a) => a.name === n);
  ok(atk('Humming Hammer').toHit === 3 + 2 + 1 && atk('Humming Hammer').damage[0].bonus === 3 + 1 && /Magic weapon: Intelligence for attacks and damage/.test(atk('Humming Hammer').note), 'level 3: the magic hammer uses Intelligence (+3): ' + JSON.stringify(atk('Humming Hammer')));
  ok(atk('Plain Hammer').toHit === 0 + 2 && atk('Plain Hammer').damage[0].bonus === 0 && !/Magic weapon/.test(atk('Plain Hammer').note), 'the plain one uses Strength (+0)');
  raw.abilityScores.str = 18;
  ok(WASD.rules.derive(raw).combat.attacks.find((a) => a.name === 'Humming Hammer').toHit === 4 + 2 + 1, 'Strength +4 is better, so it is used');
  raw.abilityScores.str = 10;
  ok(at(9).equipment.maxAttuned === 3 && at(10).equipment.maxAttuned === 4 && at(14).equipment.maxAttuned === 5 && at(18).equipment.maxAttuned === 6, 'attunement: 3, then 4 at 10, 5 at 14, 6 at 18');
  d = at(11);
  ok(d.combat.resources.find((x) => x.name === 'Spark Store').max === 6, 'twice the Intelligence modifier: 6');
  raw.abilityScores.int = 8;
  ok(WASD.rules.derive(raw).combat.resources.find((x) => x.name === 'Spark Store').max === 2, 'at least 2 with Intelligence 8');
  raw.abilityScores.int = 16;
  const conSave = (x) => x.abilities.find((a) => a.key === 'con').save;
  const before = conSave(at(19));
  d = at(20);
  ok(conSave(d) === before + 2 && d.abilities.find((a) => a.key === 'str').save === 0 + 2, `level 20: +1 to every save for each of 2 attuned items (${before} -> ${conSave(d)})`);
  raw.equipment.items.find((i) => i.name === 'Loud Ring').attuned = false;
  ok(conSave(WASD.rules.derive(raw)) === before + 1, 'one less attuned item, one less');

  WASD.addCharacter(raw); await go('#/card/equipment');
  ok(/Attuned to 1 of 6 magic items/.test(page()), 'the Equipment card counts to 6');

  // The forms.
  await go('#/content');
  await click('#edit-tink-classes-tinkerer');
  for (let i = 0; i < 8 && !/Rules the app applies/.test(heading()); i++) await next();
  ok($('#attuneValues').value === '10: 4, 14: 5, 18: 6' && $('#attunedSaves').value === '20' && $('#magicAbility').value === '' && /Twice your Intelligence modifier/.test($('#uses1-count').selectedOptions[0].textContent)
    && $('label[for=attuneValues]').textContent.startsWith('More magic items to attune to') && $('#attuneValues').closest('fieldset').querySelector('legend').textContent === 'Magic items', 'the class form shows them, in a Magic items group');
  await put('#attuneValues', '10: 2'); await next(); ok(/from 4 to 10/.test(error()) && focusId() === 'attuneValues', error());
  await put('#attuneValues', '10: 4, 14: 5, 18: 6');
  for (let i = 0; i < 8 && !/Review/.test(heading()); i++) await next();
  ok(/attunement to 4 magic items from level 10, 5 magic items from level 14 and 6 magic items from level 18/.test(body()) && /\+1 to saving throws for each attuned magic item from level 20/.test(body())
    && /Spark Store \(twice your Intelligence modifier/.test(body()), 'review: ' + body().slice(0, 600));
  await click('#wizard-cancel');
  document.querySelector('[data-action="pack-edit"][data-kind="subclasses"]').click(); await tick();
  for (let i = 0; i < 6 && !/Rules the app applies/.test(heading()); i++) await next();
  ok($('#magicAbility').value === 'int' && $('#magicLevel').value === '3' && [...$('#magicLevel').options][0].value === '3', 'the subclass form: Intelligence from level 3, levels from 3');
  await click('#wizard-cancel');
  document.querySelector('[data-action="pack-edit"][data-kind="lists"]').click(); await tick(); await next();
  ok($('#opt3-level').value === '6' && $('#opt1-level').value === '' && $('label[for=opt3-level]').textContent === 'Needs level', 'the option list form has a level for each option');
  await put('#opt2-level', '10'); await next(); await tick();
  ok(/Spring \(needs level 10\)/.test(body()) && /Big Cog \(needs level 6\)/.test(body()), 'review: ' + body());
  await next(); await tick(150);
  ok(K.list()[0].lists[0].options[1].level === 10, 'saved');
  setPacks([]);
}

// Optional class features: made-up ones a player turns on, some replacing the class's own features.
const TRAIL = { class: 'Ranger', name: 'Trail Sense', level: 1, summary: 'Made up: you sense trails.', replaces: ['Favored Enemy'], resources: [{ name: 'Trail Sense', prof: true, recharge: 'long' }] };
const ROAMER = { class: 'Ranger', name: 'Wide Roamer', level: 1, summary: 'Made up: you roam.', replaces: ['Natural Explorer'],
  features: { 6: [{ name: 'Long Stride', summary: 'Made up: longer steps.' }] }, modifiers: [{ stat: 'speed', value: 5, level: 6 }], pick: { expertise: 1, languages: { 1: 2 } } };
const STARS = { class: 'Ranger', name: 'Star Reading', level: 3, summary: 'Made up: the stars help.', spellsAt: { 3: ['Mage Armor'] }, spellList: ['Shield'] };
const LORE = { class: 'Barbarian', name: 'Old Lore', level: 3, summary: 'Made up: you remember.', pick: { skills: { 3: 1, 10: 1 } }, classSkills: true };
const HANDS = { class: 'Cleric', name: 'Holy Hands', level: 8, summary: 'Made up: instead of Divine Strike.', replaces: ['Divine Strike'],
  columns: [{ label: 'Hand uses', values: { 8: 1, 14: 2 } }], resources: [{ name: 'Holy Touch', column: 'Hand uses', recharge: 'long' }] };
const OPTPACK = { id: 'opts', name: 'Options Pack', classOptions: [TRAIL, ROAMER, STARS, LORE, HANDS] };
const OPTCLEAN = () => K.check(JSON.stringify({ format: 'heros-ledger-pack', version: 1, ...OPTPACK })).pack;
/** raise, with the features Level Up would have saved. */
// The free rules' class rules on a made-up pack class: AC without armor, speed by level, a bonus to saves, an attack row.
const FISTER = {
  name: 'Fister', blurb: 'Made up.', hitDie: 8, saves: ['str', 'dex'], primary: ['dex', 'wis'], weaponProf: ['simple'],
  skills: { count: 2 }, start: { weapon: 'club' }, asi: [4, 8, 12, 16, 19], features: { 1: [{ name: 'Fists', summary: 'Made up.' }] },
  columns: [{ label: 'Fist die', values: { 1: 'd4', 5: 'd6' } }, { label: 'Fast Feet', values: { 1: '0', 2: '10', 6: '15' } }],
  unarmored: { base: 10, add: ['dex', 'wis'], noShield: true }, speedBonus: { column: 'Fast Feet', needs: 'noArmor', name: 'Fast Feet' },
  saveAura: { level: 6, ability: 'wis', min: 1 }, attacks: [{ name: 'Fist strike', level: 1, ability: ['str', 'dex'], die: 'Fist die', count: 1, type: 'bludgeoning' }],
};
async function classRules() {
  const cls = (more) => err({ classes: [{ ...FISTER, ...more }] });
  ok(/needs a column of the class table/.test(cls({ speedBonus: { column: 'Nope' } })) && /should be feet/.test(cls({ speedBonus: { column: 'Fist die' } })) && !cls({}), 'the class rules are checked: ' + cls({ speedBonus: { column: 'Fist die' } }));
  setPacks([{ id: 'fist', name: 'Fist Pack', classes: [FISTER] }]); await tick(100);
  const raw = mk('Fister'); raw.abilityScores.dex = 16; raw.abilityScores.wis = 14;
  raw.equipment.items.forEach((i) => { i.equipped = false; });
  let d = WASD.rules.derive(raw);
  const strike = d.combat.attacks.find((a) => a.name === 'Fist strike');
  ok(d.combat.armorClass === 10 + 3 + 2 && d.combat.speed === 30 && strike && strike.damage[0].dice === '1d4' && strike.toHit === 2 + 3, 'level 1: AC 10 + Dex + Wis, the attack row with a d4: ' + JSON.stringify([d.combat.armorClass, d.combat.speed, strike]));
  raise(raw, 'Fister', 6);
  d = WASD.rules.derive(raw);
  const wisSave = d.abilities.find((a) => a.key === 'str').save;
  ok(d.combat.speed === 45 && d.combat.attacks.find((a) => a.name === 'Fist strike').damage[0].dice === '1d6' && wisSave === d.abilities.find((a) => a.key === 'str').mod + 3 + 2, 'level 6: +15 speed, a d6, Wisdom on the saves: ' + JSON.stringify([d.combat.speed, wisSave]));
  raw.equipment.items.push({ id: 'test-shield', name: 'Shield', kind: 'shield', srd: 'shield', equipped: true, modifiers: [{ stat: 'ac', value: 2 }] });
  d = WASD.rules.derive(raw);
  ok(d.combat.speed === 30 && d.combat.armorClass === 10 + 3 + 2, 'with a shield: no speed bonus, and 10 + Dex, +2 for the shield (no Wisdom): ' + JSON.stringify([d.combat.speed, d.combat.armorClass]));
  // The class form keeps them.
  await go('#/content'); await click('[data-action="pack-edit"][data-kind="classes"]');
  for (let i = 0; i < 8 && !/Rules the app applies/.test(heading()); i++) await next();
  ok($('#unBase').value === '10' && $('#un-add-wis').checked && $('#unNoShield').checked && $('#sbColumn').value === 'column:Fast Feet' && $('#auraLevel').value === '6' && $('#atk1-name').value === 'Fist strike', 'the form shows them');
  for (let i = 0; i < 8 && !/Review/.test(heading()); i++) await next();
  ok(/Armor Class 10 \+ Dexterity modifier and Wisdom modifier without armor or a shield/.test(body()) && /Fast Feet from the Fast Feet column/.test(body()) && /Wisdom modifier \(at least \+1\) on your saving throws from level 6/.test(body()), 'review: ' + body());
  const rulesOf = (c) => JSON.stringify(['unarmored', 'speedBonus', 'saveAura', 'attacks'].map((k) => c[k]));
  const before = rulesOf(K.list()[0].classes[0]);
  await next(); await tick(150);
  ok(rulesOf(K.list()[0].classes[0]) === before, 'editing keeps them: ' + rulesOf(K.list()[0].classes[0]));
  setPacks([]); await tick(100);
}

const raiseAll = (raw, cls, to) => { const from = WASD.classesOf(raw).find((c) => c.name === cls).level; raise(raw, cls, to); for (let l = from + 1; l <= to; l++) raw.features.push(...WASD.featuresAt(cls, l, '')); return raw; };
const turnOn = (raw, cls, ...ids) => { raw.choices = raw.choices || {}; raw.choices[`optional-${WASD.slug(cls)}`] = ids; return raw; };

async function optionalFeatures() {
  // The file.
  const opt = (more) => err({ classOptions: [{ class: 'Ranger', name: 'X', summary: 'Y.', ...more }] });
  ok(!opt({}) && /what it does/.test(err({ classOptions: [{ class: 'Ranger', name: 'X' }] })) && /1 to 20/.test(opt({ level: 0 })), 'the smallest optional feature passes; text and level are checked');
  ok(/don’t cast spells/.test(err({ classOptions: [{ class: 'Fighter', name: 'X', summary: 'Y.', spellList: ['Shield'] }] })) && /level is 3 or higher/.test(opt({ level: 3, pick: { skills: { 2: 1 } } }))
    && /level from 3 to 20/.test(opt({ level: 3, features: { 1: [{ name: 'A', summary: 'B.' }] } })) && /6 to 20/.test(opt({ level: 6, modifiers: [{ stat: 'speed', value: 5, level: 2 }] })), 'spells, picks, parts and bonuses are checked against the class and level');
  ok(/in the pack twice/.test(err({ classOptions: [TRAIL, TRAIL] })) && !err({ classOptions: [TRAIL, { ...TRAIL, class: 'Druid' }] }), 'the same name twice in one class is refused; in another class it is fine');
  const c = OPTCLEAN();
  ok(c.classOptions[1].pick.expertise[1] === 1 && c.classOptions[1].pick.languages[1] === 2 && c.classOptions[1].modifiers[0].level === 6 && c.classOptions[3].classSkills === true, 'picks by level, bonuses with a level: ' + JSON.stringify(c.classOptions[1].pick));

  // In use: a group to turn them on, one pick for each from its level, never left open.
  setPacks([OPTCLEAN()]); await tick(100);
  let raw = mk('Ranger');
  let ch = WASD.rules.derive(raw);
  let g = ch.choices.find((x) => x.id === 'optional-ranger');
  ok(g && g.allowed === 2 && g.left === 0 && g.optional && g.name === 'Optional class features (Ranger)' && g.options.find((o) => o.id === 'star-reading').why === 'Needs ranger level 3', 'Ranger 1: 2 to turn on, none left open, Star Reading needs level 3');
  ok(ch.choices.some((x) => x.id === 'favoredEnemy') && ch.features.some((x) => x.name === 'Favored Enemy') && WASD.CHOICE_ORDER[0] === 'optional-ranger', 'off: Favored Enemy stays, and the group comes first');

  // Both on at Ranger 6.
  raw = turnOn(raiseAll(mk('Ranger'), 'Ranger', 6), 'Ranger', 'trail-sense', 'wide-roamer');
  ch = WASD.rules.derive(raw);
  const names = ch.features.map((x) => x.name);
  ok(!names.includes('Favored Enemy') && !names.includes('Natural Explorer') && !names.includes('Favored Enemy and Natural Explorer improvements') && names.includes('Primeval Awareness'), 'what they replace is hidden, the rest stays: ' + names.join('|'));
  ok(ch.features.some((x) => x.name === 'Trail Sense' && x.source === 'Ranger 1' && x.pack === 'Options Pack') && ch.features.some((x) => x.name === 'Long Stride' && x.source === 'Ranger 6'), 'their features, with their levels and pack');
  ok(!ch.choices.some((x) => x.id === 'favoredEnemy' || x.id === 'favoredTerrain'), 'Favored Enemy and favored terrain picks are gone');
  ok(ch.combat.resources.find((x) => x.name === 'Trail Sense').max === 3 && ch.combat.speed === 35, 'Trail Sense: proficiency bonus 3 uses; speed 30 + 5 at level 6: ' + ch.combat.speed);
  ok((ch.choices.find((x) => x.id === 'opt-ranger--wide-roamer-expertise') || {}).allowed === 1 && (ch.choices.find((x) => x.id === 'opt-ranger--wide-roamer-languages') || {}).allowed === 2, 'its expertise and language picks');
  raw.choices['opt-ranger--wide-roamer-expertise'] = ['Stealth'];
  raw.proficiencies.skills.Stealth = 'proficient';
  ok(WASD.rules.derive(raw).skills.find((s) => s.name === 'Stealth').proficiency === 'expertise', 'the expertise pick works: ' + JSON.stringify(WASD.rules.derive(raw).skills.find((s) => s.name === 'Stealth')));
  // One of them: the shared row stays.
  ch = WASD.rules.derive(turnOn(raiseAll(mk('Ranger'), 'Ranger', 6), 'Ranger', 'trail-sense'));
  ok(ch.features.some((x) => x.name === 'Favored Enemy and Natural Explorer improvements') && ch.choices.some((x) => x.id === 'favoredTerrain') && !ch.choices.some((x) => x.id === 'favoredEnemy') && ch.combat.speed === 30, 'only Trail Sense: the shared row and terrain stay: ' + ch.features.map((x) => x.name).join('|') + ch.choices.map((x) => x.id).join() + ch.combat.speed);

  // Spells.
  ch = WASD.rules.derive(turnOn(raise(mk('Ranger'), 'Ranger', 3), 'Ranger', 'star-reading'));
  const armor = ch.spellcasting.spells.find((x) => x.name === 'Mage Armor');
  ok(armor && armor.source === 'Star Reading' && ch.spellcasting.classes[0].extraSpells.includes('Shield'), 'Star Reading: Mage Armor given, Shield on the list: ' + JSON.stringify(armor && { s: armor.source, i: armor.innate }));
  ok(ch.combat.resources.some((x) => x.id === 'spell-mage-armor'), 'Mage Armor: once per long rest without a slot');
  // Picks at two levels, from the class's list.
  ch = WASD.rules.derive(turnOn(raise(mk('Barbarian'), 'Barbarian', 10), 'Barbarian', 'old-lore'));
  g = ch.choices.find((x) => x.id === 'opt-barbarian--old-lore-skills');
  ok(g && g.allowed === 2 && g.options.length === 6 && g.options.some((o) => o.name === 'Survival'), 'Old Lore at Barbarian 10: 2 skills from the barbarian list');
  // Extra damage that is replaced.
  const cleric = raise(mk('Cleric'), 'Cleric', 8);
  const before = WASD.rules.derive(cleric).combat.attacks.some((a) => a.id === 'divine-strike');
  ok(before && !WASD.rules.derive(turnOn(cleric, 'Cleric', 'holy-hands')).combat.attacks.some((a) => a.id === 'divine-strike'), 'Holy Hands replaces the Divine Strike row');
  const touch = (lv) => WASD.rules.derive(turnOn(raise(mk('Cleric'), 'Cleric', lv), 'Cleric', 'holy-hands'));
  ok(touch(8).combat.resources.find((x) => x.name === 'Holy Touch').max === 1 && touch(14).combat.resources.find((x) => x.name === 'Holy Touch').max === 2
    && touch(14).classTrack.some((x) => x.label === 'Hand uses' && x.value === 2 && x.sub === 'Holy Hands'), 'its table: Holy Touch once at 8th, twice at 14th, and the table row');

  // The Features card and Level Up.
  WASD.addCharacter(raiseAll(mk('Ranger', 'Halfling'), 'Ranger', 2)); await go('#/card/features');
  ok(/Optional class features \(Ranger\) 0 of 2 turned on/.test(page()) && /2 choices are still open/.test(page()), 'the Features card: 0 of 2 turned on, not counted as open (favored enemy and terrain are): ' + (page().match(/Choices.{0,400}/) || [''])[0]);
  await click('#choose-optional-ranger');
  ok(/turn on any you use/.test(body()) && $('#choice-optional-ranger-trail-sense').type === 'checkbox' && $('#choice-optional-ranger-star-reading').disabled, 'checkboxes; Star Reading isn’t open yet');
  await click('#choice-optional-ranger-trail-sense'); await tick(100); ok(/Trail Sense turned on/.test($('#wizard-live').textContent) && /1 turned on/.test(body()), $('#wizard-live').textContent);
  await next(); await tick(150);
  ok(/Trail Sense turned on/.test(status()) && !WASD.character.choices.some((x) => x.id === 'favoredEnemy') && WASD.character.combat.resources.some((x) => x.name === 'Trail Sense'), 'saved: ' + status());
  await go('#/'); await click('#level-up-btn'); await click('#hp-method-average'); await next();
  for (let i = 0; i < 6 && !/Class choices/.test(heading()) && !/Review/.test(heading()); i++) await next();
  ok(/Class choices/.test(heading()) && /Star Reading/.test(body()), 'Level Up to 3 offers Star Reading: ' + heading());
  await next(); ok(!/Optional/.test(error()), 'it can be left off: ' + error());
  await click('#wizard-cancel');

  // The form.
  setPacks([OPTCLEAN()]); await go('#/content');
  ok(/Optional class features/.test(page()) && /Ranger level 1 · replaces Favored Enemy/.test(page()), 'the page lists them');
  await click('#pack-new-optional-class-feature');
  ok(/Add an optional class feature/.test($('#wizard-kicker').textContent), 'the dialog opens');
  await put('#className', 'Ranger'); await put('#entryName', 'Quick Feet'); await put('#optLevel', '2'); await next();
  ok(/Write what it does/.test(error()) && focusId() === 'optText', error());
  await put('#optText', 'Made up: you are quick.'); await put('#replaces', 'Primeval Awareness');
  ok($('#forSubclass') && [...$('#forSubclass').options].some((o) => o.value === 'Hunter') && $('#forSubclass').value === '', 'it can be only for a subclass (Hunter offered; any by default)');
  await put('#forSubclass', 'Hunter'); await next();
  ok(/Later parts/.test(heading()), heading());
  await click('#part-add'); ok($('#part1-level').value === '3' && $('#part1-level').options[0].value === '2', 'parts start after its level');
  await put('#part1-level', '5'); await put('#part1-name', 'Quicker'); await put('#part1-text', 'Made up: even quicker.'); await next();
  await click('#bonus-add'); await put('#bonus1-stat', 'speed'); await put('#bonus1-value', '10'); await put('#bonusLevel', '5');
  await click('#pick-add'); await put('#pick1-kind', 'skills'); await tick(); await put('#skillsFrom', 'class');
  await click('#uses-add'); await put('#uses1-name', 'Dash Burst'); await put('#uses1-count', 'prof');
  await click('#cmp-add'); await put('#cmp1-name', 'Quick Fox'); await put('#cmp1-ac', '12'); await put('#cmp1-hpBase', '3'); await put('#cmp1-hpPer', '4'); await put('#cmp1-speed', '40 ft.');
  ok($('#cmp1-level').value === '2', 'a companion starts at the feature’s level');
  await next();
  for (let i = 0; i < 3 && !/Review/.test(heading()); i++) await next();
  ok(/Review/.test(heading()) && /Ranger, from level 2/.test(body()) && /Replaces Primeval Awareness/.test(body()) && /Quicker \(level 5\)/.test(body())
    && /Dash Burst/.test(body()) && /Quick Fox \(a companion on the Combat card\)/.test(body()) && /\+10 Speed/.test(body()) && /from ranger level 5/.test(body()) && /1 skill of the player’s choice from the ranger list at ranger level 2/.test(body()), 'review: ' + body());
  await next(); await tick(150);
  const saved = K.list()[0].classOptions.find((x) => x.name === 'Quick Feet');
  ok(saved && saved.level === 2 && saved.replaces[0] === 'Primeval Awareness' && saved.features[5][0].name === 'Quicker' && saved.modifiers[0].level === 5 && saved.classSkills && saved.resources[0].prof && saved.subclass === 'Hunter' && saved.companions[0].hp.perLevel === 4, 'saved: ' + JSON.stringify(saved));
  // Rename it: a character that turned it on keeps it.
  const r = turnOn(raiseAll(mk('Ranger'), 'Ranger', 3), 'Ranger', 'quick-feet');
  r.choices['opt-ranger--quick-feet-skills'] = ['Stealth'];
  WASD.addCharacter(r); await go('#/content');
  await click('#edit-opts-classOptions-ranger-quick-feet');
  ok($('#entryName').value === 'Quick Feet' && $('#optLevel').value === '2' && $('#replaces').value === 'Primeval Awareness', 'Edit fills the form');
  ok($('#forSubclass').value === 'Hunter', 'Edit keeps the subclass');
  await put('#entryName', 'Fast Feet'); await put('#forSubclass', ''); // for any subclass again (the test Ranger has none yet)
  for (let i = 0; i < 6 && !/Review/.test(heading()); i++) await next();
  await next(); await tick(150);
  ok(WASD.raw.choices['optional-ranger'].includes('fast-feet') && WASD.raw.choices['opt-ranger--fast-feet-skills'][0] === 'Stealth' && WASD.character.features.some((x) => x.name === 'Fast Feet'), 'the character keeps it on, and its pick: ' + JSON.stringify(WASD.raw.choices));
  // Pack off: everything comes back.
  K.change((x) => { x[0].on = false; }); await tick(100);
  ok(!WASD.CHOICE_GROUPS['optional-ranger'] && WASD.character.features.some((x) => x.name === 'Primeval Awareness') && !WASD.character.features.some((x) => x.name === 'Fast Feet'), 'pack off: the replaced feature is back: ' + WASD.character.features.map((x) => x.name).join('|'));
  setPacks([]);
}

(async () => {
  try {
    WASD.resetCharacter(); WASD.hub.resetOrder(); await tick();
    for (const part of [checkingFiles, inUse, newCharacter, levelUp, packOff, classForm, renameAndEdit, lateSubclass, subclassTables, magicItems, optionalFeatures, classRules]) {
      try { await part(); } catch (e) { log('EXCEPTION', part.name, e && e.stack); if ($('#wizard-dialog').open) await click('#wizard-cancel'); }
    }
  } catch (e) { log('EXCEPTION', e && e.stack); }
  const pre = document.createElement('pre'); pre.id = 'test-out'; pre.textContent = out.join('\n'); document.body.appendChild(pre);
})();
