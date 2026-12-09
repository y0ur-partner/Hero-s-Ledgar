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
  await put('#feature1-name', 'Soot'); await put('#feature1-text', 'Dark.'); await next(); await next();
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

(async () => {
  try {
    WASD.resetCharacter(); WASD.hub.resetOrder(); await tick();
    for (const part of [checkingFiles, inUse, newCharacter, levelUp, packOff, classForm, renameAndEdit, lateSubclass]) {
      try { await part(); } catch (e) { log('EXCEPTION', part.name, e && e.stack); if ($('#wizard-dialog').open) await click('#wizard-cancel'); }
    }
  } catch (e) { log('EXCEPTION', e && e.stack); }
  const pre = document.createElement('pre'); pre.id = 'test-out'; pre.textContent = out.join('\n'); document.body.appendChild(pre);
})();
