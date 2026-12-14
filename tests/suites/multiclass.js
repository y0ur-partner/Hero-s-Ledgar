// Multiclass suite (2014 rules, SRD 5.1 "Multiclassing"): the rules with several classes, the saved format,
// the Level Up "Class" step, and the cards. Expected numbers are the SRD's own examples or worked out by hand.
const out = [];
const log = (...a) => out.push(a.join(' '));
const ok = (cond, msg) => log(cond ? 'PASS' : 'FAIL', msg);
window.addEventListener('error', (e) => log('JSERROR', e.message, e.filename + ':' + e.lineno));
const $ = (s) => document.querySelector(s);
const tick = (ms) => new Promise((r) => setTimeout(r, ms || 80));
const click = async (sel) => { const el = $(sel); if (!el) { log('FAIL missing', sel); return; } el.click(); await tick(); };
const status = () => $('#status').textContent;
const heading = () => $('#wizard-heading').textContent;
const flat = (el) => el.innerText.replace(/\s+/g, ' ');
const body = () => flat($('#wizard-body'));
const next = () => click('#wizard-next');
const pick = async (sel, v) => { const el = $(sel); if (!el) { log('FAIL missing', sel); return; } el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); await tick(); };
const forceSeq = async (seq, fn) => {
  const real = WASD.dice.roll; let i = 0;
  WASD.dice.roll = (count) => Array.from({ length: count }, () => seq[i++ % seq.length]);
  try { await fn(); } finally { WASD.dice.roll = real; }
};
const J = (o) => JSON.parse(JSON.stringify(o));

/** mk([['Ranger', 4], ['Wizard', 3]], { int: 16 }): a Human with these classes and exact scores (13 if not given). */
function mk(spec, scores) {
  const f = { charName: 'Mix', className: spec[0][0], race: 'Human' };
  Object.entries(WASD.classData[spec[0][0]].suggested).forEach(([k, v]) => { f['score-' + k] = String(v); });
  const raw = WASD.newCharacter.build(f);
  Object.keys(raw.abilityScores).forEach((k) => { raw.abilityScores[k] = (scores || {})[k] || 13; });
  if (raw.spellcasting) raw.spellcasting.spells = [];
  spec.forEach(([cls, n], i) => { for (let k = i ? 0 : 1; k < n; k++) WASD.gainLevel(raw, cls); });
  return raw;
}
const sheet = (...a) => WASD.rules.derive(mk(...a));
const slotText = (ch) => ch.spellcasting.slots.filter((s) => s.key !== 'pact').map((s) => s.total).join('/');
const slot = (ch, key) => ch.spellcasting.slots.find((s) => s.key === key);
const res = (ch, id) => ch.combat.resources.find((x) => x.id === id);
const cast = (ch, cls) => ch.spellcasting.classes.find((c) => c.name === cls);
const atk = (ch, id) => ch.combat.attacks.find((a) => a.id === id);
const unarmored = (raw) => { raw.equipment.items.forEach((i) => { i.equipped = false; }); return raw; };
const use = async (raw, card) => { WASD.addCharacter(raw); location.hash = card ? `#/card/${card}` : '#/'; await tick(150); };
const page = () => flat($('main'));
const classesNow = () => (WASD.raw.identity.classes || []).map((c) => `${c.name} ${c.level}`).join(', ');

(async () => {
  try {
    WASD.resetCharacter(); WASD.hub.resetOrder(); await tick();

    // ---------- How it is saved ----------
    let raw = mk([['Fighter', 3]]);
    ok(!('classes' in raw.identity) && raw.identity.level === 3 && raw.identity.subclass === 'Champion', 'one class: saved as before, without a class list');
    raw = mk([['Fighter', 3], ['Wizard', 2]]);
    ok(JSON.stringify(raw.identity.classes) === '[{"name":"Fighter","level":3,"subclass":"Champion"},{"name":"Wizard","level":2,"subclass":"School of Evocation"}]'
      && raw.identity.level === 5 && raw.identity.className === 'Fighter' && raw.identity.subclass === 'Champion', 'two classes: the list, the total level, and the first class');
    let ch = WASD.rules.derive(raw);
    ok(ch.identity.classLabel === 'Fighter 3 / Wizard 2' && ch.identity.level === 5, 'label: ' + ch.identity.classLabel);
    const bad = (change) => { const r = J(raw); change(r.identity); return WASD.checkClasses(r.identity); };
    ok(WASD.checkClasses(raw.identity) === '' && WASD.checkClasses(mk([['Bard', 2]]).identity) === '', 'sound class lists pass the import check');
    ok(bad((i) => { i.classes[1].name = ''; }) && bad((i) => { i.classes[1].name = 'constructor'; }) && bad((i) => { i.level = 4; }) && bad((i) => { i.classes[1].name = 'Fighter'; })
      && bad((i) => { i.classes.reverse(); }) && bad((i) => { i.classes = 'Wizard'; }) && bad((i) => { i.classes[0].level = 2.5; }) && bad((i) => { i.classes[1].hitDie = 7; }), 'nameless or repeated classes and wrong levels are refused');
    ok(!bad((i) => { i.classes[1].name = 'Artificer'; i.classes[1].hitDie = 8; }), 'a class the app doesn’t know is kept: it can be from a content pack that isn’t on this device');
    const older = J(raw); older.identity.level = 6;
    ok(WASD.rules.derive(older).identity.classLabel === 'Fighter 4 / Wizard 2' && WASD.checkClasses(older.identity) === '', 'leveled up in an older copy of the app: the level goes to the first class');
    const odd = J(raw); odd.combat.hitDiceUsed = 'x'; odd.combat.hitDiceOther = { 6: 'x' };
    ok(WASD.rules.derive(odd).combat.hitDiceLeft === 5, 'odd values in a hand-edited file count as 0');
    const filed = WASD.checkImport(JSON.stringify({ character: { ...J(raw), schema: WASD.SCHEMA } }));
    const refused = J(raw); refused.schema = WASD.SCHEMA; refused.identity.classes[1].name = 'constructor';
    ok(filed.entries && JSON.stringify(filed.entries[0].raw.identity) === JSON.stringify(raw.identity) && /class list/.test(WASD.checkImport(JSON.stringify({ character: refused })).error), 'a character file keeps the classes; a wrong class is refused with the reason');
    await use(raw);
    const row = WASD.listCharacters().find((c) => /Wizard/.test(c.label));
    ok(/Fighter 3 \/ Wizard 2, level 5/.test(row.label), 'Characters page: ' + row.label);

    // ---------- Prerequisites (SRD: a barbarian who multiclasses into druid needs Strength 13 and Wisdom 13) ----------
    const why = (cls, scores, to) => WASD.whyNotClass(sheet([[cls, 1]], scores), to);
    ok(why('Barbarian', { str: 13, wis: 13 }, 'Druid') === '', 'barbarian to druid with Str 13 and Wis 13');
    ok(why('Barbarian', { wis: 12 }, 'Druid') === 'Druid needs Wisdom 13.', 'Wis 12: ' + why('Barbarian', { wis: 12 }, 'Druid'));
    ok(why('Barbarian', { str: 12 }, 'Druid') === 'To take another class besides Barbarian, you need Strength 13.', 'Str 12: ' + why('Barbarian', { str: 12 }, 'Druid'));
    ok(why('Wizard', { str: 12 }, 'Fighter') === '' && why('Wizard', { str: 12, dex: 12 }, 'Fighter') === 'Fighter needs Strength 13 or Dexterity 13.', 'fighter: Strength or Dexterity');
    ok(why('Wizard', { dex: 12, wis: 12 }, 'Monk') === 'Monk needs Dexterity 13 and Wisdom 13.', 'monk: Dexterity and Wisdom');

    // ---------- Level, proficiency bonus, Hit Dice ----------
    ok(sheet([['Fighter', 3], ['Rogue', 2]]).proficiencyBonus === 3, 'fighter 3 / rogue 2: proficiency bonus of a 5th-level character (+3)');
    ok(sheet([['Paladin', 5], ['Fighter', 5]]).combat.hitDice === '10d10', 'paladin 5 / fighter 5: ten d10 Hit Dice');
    ok(sheet([['Paladin', 5], ['Cleric', 5]]).combat.hitDice === '5d10 + 5d8', 'paladin 5 / cleric 5: five d10 and five d8');

    // ---------- Proficiencies ----------
    ch = sheet([['Wizard', 1], ['Fighter', 1]]);
    ok(ch.equipment.armorProfs.join() === 'light,medium,shield' && ch.equipment.weaponProfs.includes('martial'), 'wizard then fighter: no heavy armor');
    ok(ch.abilities.filter((a) => a.saveProficient).map((a) => a.key).join() === 'int,wis', 'saving throws only from the first class');
    ok(sheet([['Fighter', 1], ['Wizard', 1]]).equipment.armorProfs.includes('heavy'), 'fighter first: heavy armor');
    ok(sheet([['Fighter', 1], ['Rogue', 1]]).tools.includes('Thieves’ tools') && !sheet([['Fighter', 1], ['Monk', 1]]).choices.some((g) => g.id === 'monkTool'), 'a later rogue gets thieves’ tools; a later monk picks no tool');
    const picks = (c) => c.choices.filter((g) => ['bardSkill', 'bardInstruments', 'rogueSkill', 'expertise', 'rangerSkill'].includes(g.id)).map((g) => `${g.id} ${g.allowed}`).sort().join(', ');
    ok(picks(sheet([['Fighter', 1], ['Bard', 1]])) === 'bardInstruments 1, bardSkill 1', 'later bard picks: ' + picks(sheet([['Fighter', 1], ['Bard', 1]])));
    ok(picks(sheet([['Fighter', 1], ['Rogue', 1]])) === 'expertise 2, rogueSkill 1', 'later rogue picks: ' + picks(sheet([['Fighter', 1], ['Rogue', 1]])));
    ok(WASD.multiclassGives('Rogue').join(', ') === 'light armor, one skill from the rogue list, thieves’ tools' && !WASD.multiclassGives('Wizard').length, 'in words: ' + WASD.multiclassGives('Rogue').join(', '));

    // ---------- Features that don't add up ----------
    ok(res(sheet([['Cleric', 6], ['Paladin', 4]]), 'channel').max === 2, 'cleric 6 / paladin 4: Channel Divinity twice');
    ch = sheet([['Cleric', 2], ['Paladin', 3]]);
    ok(ch.combat.resources.filter((x) => x.id === 'channel').length === 1 && res(ch, 'channel').max === 1, 'cleric 2 / paladin 3: once, not twice');
    const ac = (spec, scores) => WASD.rules.derive(unarmored(mk(spec, scores))).combat.armorClass;
    const tough = { dex: 14, con: 14, wis: 18 }; // +2, +2, +4
    ok(ac([['Barbarian', 1], ['Monk', 1]], tough) === 14, 'barbarian then monk: 10 + Dex + Con (14, not 16)');
    ok(ac([['Monk', 1], ['Barbarian', 1]], tough) === 16, 'monk then barbarian: 10 + Dex + Wis (16)');
    ok(ac([['Barbarian', 1], ['Sorcerer', 1]], { dex: 14, con: 12 }) === 15 && ac([['Barbarian', 1], ['Sorcerer', 1]], { dex: 14, con: 18 }) === 16
      && ac([['Sorcerer', 1], ['Barbarian', 1]], { dex: 14, con: 18 }) === 16, 'barbarian and draconic sorcerer: the better of the two');
    const over = (spec, cls, lv) => WASD.overlaps(sheet(spec), cls, WASD.featuresAt(cls, lv, ''));
    ok(!over([['Barbarian', 1]], 'Monk', 1).features.some((x) => x.name === 'Unarmored Defense') && /from Barbarian/.test(over([['Barbarian', 1]], 'Monk', 1).notes[0]), 'Unarmored Defense isn’t gained twice');
    ok(/still attack twice/.test(over([['Fighter', 5], ['Paladin', 4]], 'Paladin', 5).notes[0]) && !over([['Fighter', 4], ['Paladin', 4]], 'Paladin', 5).notes.length, 'Extra Attack from two classes: a note');

    // ---------- Each class's own level ----------
    ok(atk(sheet([['Fighter', 4], ['Rogue', 3]]), 'sneak').damage[0].dice === '2d6', 'fighter 4 / rogue 3: Sneak Attack 2d6');
    ok(atk(sheet([['Fighter', 6], ['Monk', 2]]), 'unarmed').damage[0].dice === '', 'fighter 6 / monk 2 in chain mail: no Martial Arts');
    ch = WASD.rules.derive(unarmored(mk([['Fighter', 6], ['Monk', 2]])));
    ok(atk(ch, 'unarmed').damage[0].dice === '1d4' && res(ch, 'ki').max === 2, 'fighter 6 / monk 2: Martial Arts d4, 2 ki points');

    // The Monk's unarmed strike gets every damage bonus a melee weapon attack gets.
    const fist = (spec, scores, change = () => {}) => {
      const r = mk(spec, scores); r.identity.race = 'Human'; change(r);
      const x = atk(WASD.rules.derive(r), 'unarmed'); return { ...x, text: `${x.toHit} ${WASD.rules.formatDamage(x.damage)}` };
    };
    const ring = (r) => r.equipment.items.push({ id: 'ring', name: 'Test ring', kind: 'accessory', qty: 1, equipped: true, modifiers: [{ stat: 'toHit', value: 1 }, { stat: 'damage', value: 2 }] });
    const rage = (r) => { r.combat.active = { rage: true }; };
    const agile = { str: 10, dex: 16 }; const strong = { str: 16, dex: 14 };
    ok(fist([['Monk', 2]], agile).text === '5 1d4+3 bludgeoning' && fist([['Monk', 2]], agile, ring).text === '6 1d4+5 bludgeoning', 'monk: an item’s +1 to hit and +2 damage count on the unarmed strike');
    let hit = fist([['Monk', 1], ['Barbarian', 1]], strong, rage);
    ok(hit.text === '5 1d4+5 bludgeoning' && hit.note === 'Martial Arts. Rage +2 damage', 'raging with Strength: +2 damage, and the note says why: ' + hit.text);
    hit = fist([['Monk', 1], ['Barbarian', 1]], agile, rage);
    ok(hit.text === '5 1d4+3 bludgeoning' && hit.note === 'Martial Arts', 'raging with Dexterity: no Rage damage');
    hit = fist([['Monk', 1], ['Barbarian', 9]], strong);
    ok(hit.damage[0].critExtra === 1 && hit.critFrom[0].name === 'Brutal Critical' && !fist([['Monk', 1], ['Barbarian', 8]], strong).damage[0].critExtra, 'Brutal Critical from barbarian 9: one extra Martial Arts die on a critical hit');
    ok(fist([['Monk', 1]], strong, (r) => { r.identity.race = 'Half-Orc'; }).damage[0].critExtra === 1, 'Savage Attacks: one extra die on a critical hit');
    // Martial Arts needs no armor and no shield: otherwise the unarmed strike everyone has.
    const wear = (kind) => (r) => r.equipment.items.push(kind === 'shield' ? { id: 'sh', name: 'Shield', kind, qty: 1, equipped: true, modifiers: [{ stat: 'ac', value: 2 }] }
      : { id: 'ar', name: 'Leather', kind: 'armor', qty: 1, equipped: true, armor: { base: 11, addDex: true }, modifiers: [] });
    hit = fist([['Monk', 5]], agile, wear('armor'));
    ok(hit.toHit === 3 && hit.damage[0].dice === '' && hit.damage[0].bonus === 1 && /^No Martial Arts in armor\. A punch/.test(hit.note), 'monk in armor: 1 + Strength, Strength to hit: ' + hit.text + ' / ' + hit.note);
    hit = fist([['Monk', 5]], agile, wear('shield'));
    ok(hit.toHit === 3 && hit.damage[0].bonus === 1 && /^No Martial Arts with a shield\. /.test(hit.note), 'monk with a shield: the same: ' + hit.note);
    ok(/^No Martial Arts in armor or with a shield\. /.test(fist([['Monk', 5]], agile, (r) => { wear('armor')(r); wear('shield')(r); }).note), 'both: the note names both');
    const off = (r) => { wear('armor')(r); r.equipment.items.find((i) => i.id === 'ar').equipped = false; };
    ok(fist([['Monk', 5]], agile, off).text === '6 1d6+3 bludgeoning', 'armor that is carried, not worn: Martial Arts works');
    hit = fist([['Monk', 1], ['Barbarian', 1]], strong, (r) => { wear('shield')(r); rage(r); ring(r); });
    ok(hit.text.startsWith('6 ') && hit.damage[0].bonus === 8 && /Rage \+2 damage/.test(hit.note), 'Rage and the item still count: 1 + 3 + 2 + 2 = ' + hit.damage[0].bonus);
    const rows = (raw1) => WASD.rules.derive(raw1).combat.attacks.map((x) => x.id).join();
    const order = mk([['Monk', 5]], agile); const bare = rows(order); wear('armor')(order);
    ok(rows(order) === bare && bare.split(',').filter((x) => x === 'unarmed').length === 1, 'one unarmed strike row, in the same place: ' + bare);
    // Monk weapons: Dexterity, and the Martial Arts die when it is higher than the weapon's.
    const armed = (id, spec, scores, change = () => {}) => {
      const r = unarmored(mk(spec, scores)); const w = WASD.weaponData(id); change(r);
      r.equipment.items.push({ id: 'w1', name: w.name, kind: 'weapon', srd: id, qty: 1, equipped: true, modifiers: [] });
      r.combat.attacks.push({ id: 'w1', itemId: 'w1', name: w.name, ability: 'str', damage: [{ dice: w.dice, type: w.type }] });
      return WASD.rules.derive(r).combat.attacks.filter((x) => x.id.startsWith('w1'));
    };
    const says = (list) => list.map((x) => `${x.toHit} ${WASD.rules.formatDamage(x.damage)}`).join(' | ');
    const nimble = { str: 10, dex: 18 };
    let rowsOf = armed('quarterstaff', [['Monk', 11]], nimble);
    ok(says(rowsOf) === '8 1d8+4 bludgeoning | 8 1d8+4 bludgeoning', 'monk 11, quarterstaff: Dexterity and 1d8: ' + says(rowsOf));
    ok(/^Martial Arts: Dexterity, 1d8 instead of 1d6\. /.test(rowsOf[0].note) && /^Martial Arts: Dexterity\. Versatile/.test(rowsOf[1].note), 'the notes say what it changes: ' + rowsOf.map((x) => x.note).join(' / '));
    ok(says(armed('quarterstaff', [['Monk', 1]], nimble)) === '6 1d6+4 bludgeoning | 6 1d8+4 bludgeoning', 'monk 1: the staff’s own dice are higher, so they stay');
    ok(says(armed('shortsword', [['Monk', 11]], nimble)) === '8 1d8+4 piercing' && says(armed('dagger', [['Monk', 17]], nimble)) === '10 1d10+4 piercing', 'shortsword d8 at 11, dagger d10 at 17');
    ok(says(armed('mace', [['Monk', 11]], { str: 18, dex: 10 })) === '8 1d8+4 bludgeoning', 'Strength when that is better');
    ok(says(armed('greatclub', [['Monk', 11]], nimble)) === '4 1d8 bludgeoning' && says(armed('rapier', [['Rogue', 1], ['Monk', 11]], nimble)) === '8 1d8+4 piercing'
      && says(armed('scimitar', [['Rogue', 1], ['Monk', 17]], nimble)).endsWith(' 1d6+4 slashing') && says(armed('dart', [['Monk', 11]], nimble)) === '8 1d4+4 piercing', 'not for two-handed, martial or ranged weapons');
    ok(says(armed('quarterstaff', [['Monk', 11]], nimble, wear('armor'))) === '4 1d6 bludgeoning | 4 1d8 bludgeoning' && says(armed('quarterstaff', [['Monk', 11]], nimble, wear('shield'))) === '4 1d6 bludgeoning', 'not in armor or with a shield');
    ok(says(armed('quarterstaff', [['Fighter', 11]], nimble)) === '4 1d6 bludgeoning | 4 1d8 bludgeoning', 'not for other classes');
    ok(says(armed('quarterstaff', [['Fighter', 9], ['Monk', 2]], nimble)) === '8 1d6+4 bludgeoning | 8 1d8+4 bludgeoning', 'fighter 9 / monk 2: the die goes by monk level');
    ok(/ 1d6\+5 /.test(says(armed('mace', [['Monk', 1], ['Barbarian', 1]], strong, rage))) && / 1d6\+3 /.test(says(armed('mace', [['Monk', 1], ['Barbarian', 1]], agile, rage))), 'Rage damage with Strength, not with Dexterity');
    ch = sheet([['Barbarian', 2], ['Paladin', 3]]);
    const lay = ch.combat.resources.find((x) => x.name === 'Lay on Hands');
    ok(res(ch, 'rage').max === 2 && lay.max === 15, 'barbarian 2 / paladin 3: 2 rages, Lay on Hands 15');

    // ---------- Spell slots and spells ----------
    ch = sheet([['Ranger', 4], ['Wizard', 3]], { int: 16, dex: 14, wis: 14 });
    ok(slotText(ch) === '4/3/2', 'SRD example, ranger 4 / wizard 3: slots ' + slotText(ch));
    const rr = WASD.spellPicker.rulesFor(ch, 'manage', 0, 'Ranger');
    const rw = WASD.spellPicker.rulesFor(ch, 'manage', 0, 'Wizard');
    ok(rr.spellMax === 3 && rr.maxSpellLevel === 1 && rr.cantripMax === 0, 'ranger: three 1st-level spells known');
    ok(rw.cantripMax === 3 && rw.preparedMax === 6 && rw.maxSpellLevel === 2, 'wizard: three cantrips, prepares six, up to 2nd level');
    ok(cast(ch, 'Wizard').saveDC === 14 && cast(ch, 'Ranger').saveDC === 13, 'wizard DC 14 (Int), ranger DC 13 (Wis)');
    ok(slotText(sheet([['Paladin', 5], ['Fighter', 5]])) === '4/2', 'one Spellcasting class keeps its own table (paladin 5: 4/2)');
    ok(slotText(sheet([['Paladin', 3], ['Cleric', 1]])) === '3', 'paladin 3 / cleric 1: caster level 1 + 1 = 2, three slots');
    ok(slotText(sheet([['Cleric', 10], ['Wizard', 10]])) === '4/3/3/3/3/2/2/1/1', 'cleric 10 / wizard 10: the 20th-level row');
    ok(!sheet([['Fighter', 2], ['Paladin', 1]]).spellcasting, 'a level 1 paladin doesn’t cast yet');
    ch = sheet([['Warlock', 3], ['Sorcerer', 3]]);
    ok(slotText(ch) === '4/2' && slot(ch, 'pact').level === 2 && slot(ch, 'pact').total === 2, 'warlock 3 / sorcerer 3: slots 4/2 and, apart, two 2nd-level pact slots');
    raw = mk([['Warlock', 3]]);
    raw.spellcasting = { ability: 'cha', slots: [{ level: 2, total: 2, used: 1 }], spells: [{ name: 'Eldritch Blast', level: 0 }] };
    WASD.gainLevel(raw, 'Bard');
    ch = WASD.rules.derive(raw);
    ok(slot(ch, 'pact').used === 1 && slot(ch, 1).used === 0 && ch.spellcasting.spells[0].cls === 'Warlock', 'a used pact slot stays used when a second class comes, and the old spells stay the first class’s');

    // ---------- Casting: the ability, DC and slots of each spell's own class ----------
    raw = mk([['Cleric', 1], ['Wizard', 4]], { wis: 16, int: 14 });
    raw.spellcasting = { ability: 'wis', slots: [], spells: [
      { name: 'Sacred Flame', level: 0, cls: 'Cleric' }, { name: 'Detect Magic', level: 1, cls: 'Cleric' },
      { name: 'Fire Bolt', level: 0, cls: 'Wizard' }, { name: 'Detect Magic', level: 1, prepared: false, cls: 'Wizard' }, { name: 'Burning Hands', level: 1, prepared: true, cls: 'Wizard' }] };
    await use(raw, 'spellcasting');
    ok(/Cleric spells Wisdom · Spell save DC 14 · Spell attack \+6/.test(page()) && /Wizard spells Intelligence · Spell save DC 13 · Spell attack \+5/.test(page()), 'Spellcasting card: a section per class with its own numbers');
    const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
    ok(!!$('#change-spells-cleric') && !!$('#change-spells-wizard') && !!$('#cast-detect-magic-cleric') && new Set(ids).size === ids.length, 'the same spell under two classes: no repeated ids');
    ok($('#cast-detect-magic-cleric').getAttribute('aria-label') === 'Cast Detect Magic (Cleric)', 'button names say the class');
    await forceSeq([10, 4, 5], () => click('#cast-fire-bolt-wizard'));
    ok(/rolled 10, \+5 = 15/.test(page()) && /2d10/.test(page()), 'fire bolt: +5 to hit (Int), 2d10 at character level 5');
    await forceSeq([4], () => click('#cast-sacred-flame-cleric'));
    ok(/Dexterity save.*DC 14|DC 14.*Dexterity/.test(status()), 'sacred flame against DC 14 (Wis): ' + status());
    await click('#change-spells-wizard');
    ok($('#wizard-kicker').textContent === 'Change wizard spells: Mix', 'dialog: ' + $('#wizard-kicker').textContent);
    await click('#pickCantrips-light'); await next(); await next(); await next();
    const ofClass = (c) => WASD.raw.spellcasting.spells.filter((s) => s.cls === c).map((s) => s.name).sort().join(', ');
    ok(ofClass('Wizard') === 'Burning Hands, Detect Magic, Fire Bolt, Light' && ofClass('Cleric') === 'Detect Magic, Sacred Flame', 'Change wizard spells leaves the cleric’s alone: ' + ofClass('Cleric'));
    ok(/^Wizard spells saved/.test(status()), 'announced: ' + status());

    // Pact slots beside shared slots.
    raw = mk([['Warlock', 2], ['Bard', 2]], { cha: 16 });
    raw.spellcasting = { ability: 'cha', slots: [], spells: [{ name: 'Charm Person', level: 1, cls: 'Warlock' }, { name: 'Healing Word', level: 1, cls: 'Bard' }] };
    await use(raw, 'spellcasting');
    ok(/Level 1: 3 of 3 slots left/.test(page()) && /Level 1 pact: 2 of 2 slots left/.test(page()), 'both kinds of slot are listed');
    await click('#cast-healing-word-bard');
    ok(/1st-level slot \(3 of 3 left\)/.test(body()) && /1st-level pact slot \(2 of 2 left\)/.test(body()), 'a bard spell can use either kind of slot');
    await click('#wizard-body input[value="pact"]');
    await forceSeq([3], next);
    ok(WASD.raw.spellcasting.pact.used === 1 && slot(WASD.character, 1).used === 0 && /pact slots left: 1/.test(status()), 'cast with a pact slot: ' + status());
    await click('#slot-use-1'); await click('#slot-use-pact');
    ok(WASD.raw.spellcasting.pact.used === 2 && /^Used a level 1 pact slot/.test(status()), 'Use a slot on the pact row: ' + status());
    location.hash = '#/card/combat'; await tick(150);
    await click('#short-rest');
    ok(WASD.raw.spellcasting.pact.used === 0 && slot(WASD.character, 1).used === 1, 'a short rest brings back only the pact slots');

    // ---------- Hit Dice by size ----------
    raw = mk([['Fighter', 2], ['Wizard', 2]], { con: 10 });
    raw.combat.hp = { max: 24, current: 2, temp: 0 };
    await use(raw, 'combat');
    ok(/Hit dice: 2 of 2 d10, 2 of 2 d6 left/.test(page()) && $('#spend-hit-die').textContent.trim() === 'Spend a d10 hit die' && $('#spend-hit-die-6').textContent.trim() === 'Spend a d6 hit die', 'a button per die size');
    await forceSeq([4], () => click('#spend-hit-die-6'));
    ok(WASD.raw.combat.hp.current === 6 && WASD.raw.combat.hitDiceOther[6] === 1 && !WASD.raw.combat.hitDiceUsed && /2 d10 and 1 d6 hit dice left/.test(status()), 'd6 spent: ' + status());
    await click('#hp-undo');
    ok(WASD.raw.combat.hp.current === 2 && WASD.character.combat.hitDiceLeft === 4, 'Undo gives the die back');
    await forceSeq([1], async () => { await click('#spend-hit-die-6'); await click('#spend-hit-die-6'); await click('#spend-hit-die'); });
    ok(WASD.character.combat.hitDiceLeft === 1 && $('#spend-hit-die-6').getAttribute('aria-disabled') === 'true', 'no d6 left: that button is unavailable');
    await forceSeq([1], () => click('#spend-hit-die'));
    const realConfirm = WASD.confirm; WASD.confirm = async () => true;
    await click('#long-rest'); await tick(); WASD.confirm = realConfirm;
    ok(WASD.character.combat.hitDicePools.map((p) => p.left).join() === '2,0', 'long rest: half of four dice come back, the largest first: ' + WASD.character.combat.hitDicePools.map((p) => `${p.left}d${p.die}`).join(' '));

    // ---------- Powers use their own class's level ----------
    raw = mk([['Fighter', 1], ['Barbarian', 4]], { con: 10 });
    raw.combat.hp = { max: 40, current: 5, temp: 0 };
    await use(raw, 'combat');
    const wind = WASD.character.combat.resources.find((x) => x.name === 'Second Wind');
    await forceSeq([6], () => click(`#res-use-${wind.id}`));
    ok(WASD.raw.combat.hp.current === 12, 'Second Wind: 6 + fighter level 1 = 7 (HP 5 to ' + WASD.raw.combat.hp.current + ')');

    // ---------- Fighting Styles from two classes ----------
    await use(mk([['Fighter', 1], ['Paladin', 2]]), 'features');
    ok($('label[for="fighting-style-0"]').textContent === 'Fighting Style (Fighter)' && $('label[for="fighting-style-1"]').textContent === 'Fighting Style (Paladin)', 'a Fighting Style picker per class');
    await pick('#fighting-style-0', 'Dueling'); await click('#fighting-style-set-0');
    await pick('#fighting-style-1', 'Dueling'); await click('#fighting-style-set-1');
    ok(/already have Dueling/.test(status()), 'the same style can’t be taken twice');
    await pick('#fighting-style-1', 'Defense'); await click('#fighting-style-set-1');
    ok(WASD.raw.choices.fightingStyles.join() === 'Dueling' && WASD.raw.choices.fightingStylesOf.Paladin.join() === 'Defense' && WASD.character.fightingStyle.chosen.length === 2, 'both saved, each with its class');
    await use(mk([['Barbarian', 3], ['Monk', 2]]), 'features');
    ok(/Barbarian table, level 3/.test(page()) && /Monk table, level 2/.test(page()), 'a class table per class, at its own level');
    const levelTile = () => $('#header-stats .header-stat dt');
    ok(levelTile().innerHTML.split('<br>').length === 2 && levelTile().textContent === 'Human Barbarian 3: Path of the Berserker; Monk 2' && /^Level 5$/.test($('#header-stats .header-stat dd').textContent),
      'the Level tile: a line per class, "Class level: subclass" (Monk 2 has none yet), then the total level: ' + levelTile().textContent);
    await use(mk([['Barbarian', 3], ['Monk', 3]]), 'features');
    ok(levelTile().textContent === 'Human Barbarian 3: Path of the Berserker; Monk 3: Way of the Open Hand' && levelTile().querySelector('.visually-hidden').textContent === '; ',
      'both subclasses, in class order, with a pause between the lines for screen readers: ' + levelTile().textContent);

    // ---------- Level Up: a second class ----------
    raw = mk([['Fighter', 1]], { str: 16, dex: 12, con: 14, int: 14, wis: 10, cha: 8 });
    raw.combat.hp = { max: 12, current: 12, temp: 0 };
    await use(raw);
    $('#level-up-btn').focus(); await click('#level-up-btn');
    ok(heading() === 'Step 1 of 4: Hit points' && /This level goes to Fighter/.test(body()) && $('#wizard-kicker').textContent === 'Level Up: Mix, Fighter 1 → 2', 'one class: Level Up starts as before');
    await click('#other-class');
    ok(heading() === 'Step 1 of 5: Class' && document.activeElement.id === 'wizard-heading', 'Choose another class adds the Class step and moves there: ' + heading());
    ok($('#level-class-fighter').checked && !!$('#level-class-wizard') && !$('#level-class-rogue') && !$('#level-class-cleric'), 'own class checked; only classes with the scores are offered');
    ok(/Rogue needs Dexterity 13\./.test(body()) && /Paladin needs Charisma 13\./.test(body()), 'the others say why not');
    await click('#level-class-wizard');
    ok(document.activeElement.id === 'level-class-wizard' || $('#level-class-wizard').checked, 'wizard chosen');
    ok($('#wizard-kicker').textContent === 'Level Up: Mix, level 1 → 2 (Wizard 1)', 'title follows: ' + $('#wizard-kicker').textContent);
    await next();
    ok(/Hit points$/.test(heading()) && /Wizards use a d6 hit die/.test(body()) && !$('#other-class'), 'the wizard’s d6');
    ok(/Take the average: 4 \(3\.5 rounded up\) \+2 Constitution = 6 HP/.test(body()), 'the average says how it is rounded');
    await click('#hp-method-average');
    ok(/Max HP 12 → 18/.test(body()), 'average 4 + Con 2 = 6, not a full die'); await next();
    ok(/Hit dice 1d10 1d10 \+ 1d6/.test(body()) && /1st-level spell slots — 2/.test(body()), 'the changes list Hit Dice and slots'); await next();
    ok(/At Wizard level 1, Mix gains: ?Spellcasting/.test(body()) && /Wizard gives no new proficiencies/.test(body()), 'new features for wizard level 1'); await next();
    ok(/Cantrips$/.test(heading()) && /Choose 3 cantrips/.test(body()), 'three cantrips');
    await click('#pickCantrips-fire-bolt'); await click('#pickCantrips-light'); await click('#pickCantrips-mage-hand'); await next();
    ok(/Choose 6 spells for your spellbook/.test(body()), 'six spells in the new spellbook');
    await click('#pickSpells-magic-missile'); await click('#pickSpells-shield'); await next();
    ok(/Prepare up to 3 spells/.test(body()), 'prepares Int 2 + wizard level 1 = 3');
    await click('#pickPrepared-shield'); await next();
    ok(/Review$/.test(heading()) && /You are now Fighter 1 \/ Wizard 1/.test(body()) && WASD.raw.identity.level === 1, 'review; nothing saved yet');
    await next(); await tick(150);
    ok(WASD.raw.identity.level === 2 && classesNow() === 'Fighter 1, Wizard 1' && WASD.raw.combat.hp.max === 18, `saved: ${classesNow()}, HP ${WASD.raw.combat.hp.max}`);
    ok(WASD.raw.spellcasting.spells.length === 5 && WASD.raw.spellcasting.spells.every((s) => s.cls === 'Wizard') && WASD.raw.features.some((x) => x.source === 'Wizard 1'), 'spells and features belong to the wizard');
    ok(/^Mix is now level 2: Fighter 1 \/ Wizard 1\./.test(status()) && document.activeElement.id === 'level-up-btn', 'announced: ' + status());
    ok(/Human Fighter 1 \/ Wizard 1 ·/.test(WASD.getCard('identity').summary(WASD.character)), 'Identity: ' + WASD.getCard('identity').summary(WASD.character));

    // The next level: the player says which class.
    await click('#level-up-btn');
    ok(/^Step 1 of \d+(?: to \d+)?: Class$/.test(heading()) && !$('#wizard-body input:checked'), 'several classes: the Class step comes first, nothing chosen for you');
    await next();
    ok(/Choose which class/.test($('#wizard-error').textContent) && document.activeElement.id === 'level-class-fighter', 'a class is needed');
    await click('#level-class-wizard'); await next(); await click('#hp-method-roll'); await forceSeq([5], () => click('#hp-roll'));
    await click('#wizard-back'); await click('#level-class-fighter'); await next();
    ok(/d10 hit die/.test(body()) && !$('#wizard-body input:checked') && !/You rolled/.test(body()), 'changing the class starts the hit point step again');
    await click('#hp-method-average'); await next(); await next(); await next(); await next(); await tick(150);
    ok(classesNow() === 'Fighter 2, Wizard 1' && WASD.raw.combat.hp.max === 26 && WASD.raw.spellcasting.spells.length === 5, `${classesNow()}, HP 18 + 6 + 2, spells kept`);
    ok(WASD.raw.features.some((x) => /^Action Surge/.test(x.name) && x.source === 'Fighter 2'), 'Action Surge at fighter level 2');
    WASD.restoreLevel(1); await tick();
    ok(WASD.raw.identity.level === 1 && !WASD.raw.identity.classes && WASD.character.identity.classLabel === 'Fighter', 'restoring level 1 makes it a single-class Fighter again');

    // A Sorcerer picks a dragon. Ability Score Improvements come at a class's own level.
    raw = mk([['Fighter', 3]], { str: 14, con: 14, cha: 14 });
    raw.combat.hp = { max: 28, current: 28, temp: 0 };
    await use(raw); await click('#level-up-btn'); await click('#other-class'); await click('#level-class-sorcerer'); await next();
    ok(/dragon ancestor/.test($('#wizard-error').textContent) && document.activeElement.id === 'dragonAncestor', 'a new sorcerer chooses a dragon ancestor');
    const dragon = WASD.raceData.Dragonborn.ancestry[0];
    await pick('#dragonAncestor', dragon.id); await next(); await click('#hp-method-average');
    ok(/Max HP 28 → 35/.test(body()), 'd6 average 4 + Con 2 + Draconic Resilience 1 = 7');
    await next();
    ok(/Proficiency and bonuses$/.test(heading()), 'character level 4 alone gives no Ability Score Improvement');
    for (let i = 0; i < 8 && $('#wizard-dialog').open; i++) await next();
    await tick(150);
    ok(WASD.raw.features.some((x) => x.name === 'Dragon Ancestor' && x.summary.startsWith(`${dragon.name} dragon`)) && WASD.raw.identity.classes[1].subclass === 'Draconic Bloodline', 'the dragon is saved in the feature');

    // Own scores too low for any other class.
    await use(mk([['Barbarian', 1]], { str: 12 })); await click('#level-up-btn'); await click('#other-class');
    ok(document.querySelectorAll('#wizard-body input[name="levelClass"]').length === 1 && /To take another class besides Barbarian, you need Strength 13/.test(body()), 'Strength 12 barbarian: one reason instead of eleven');
    await click('#wizard-cancel');

    // A dialog gives focus back even when the page was redrawn behind it (found by the random test).
    await use(mk([['Cleric', 1], ['Wizard', 1]]), 'spellcasting');
    $('#change-spells-wizard').focus(); await click('#change-spells-wizard');
    const opener = $('#change-spells-wizard'); WASD.refresh(); await tick();
    const replaced = $('#change-spells-wizard') !== opener;
    await click('#wizard-cancel');
    ok(replaced && document.activeElement.id === 'change-spells-wizard', 'focus returns to the redrawn button: ' + document.activeElement.id);

    // ---------- Every pair of classes can be worked out and drawn ----------
    const names = Object.keys(WASD.classData);
    const broken = [];
    let pairs = 0;
    names.forEach((a) => names.filter((b) => b !== a).forEach((b) => [[1, 1], [5, 3], [8, 12]].forEach(([x, y]) => {
      pairs += 1;
      try {
        WASD.startPractice(mk([[a, x], [b, y]], { str: 16, dex: 16, con: 14, int: 16, wis: 16, cha: 16 }));
        const c = WASD.character;
        ['combat', 'abilities', 'skills', 'spellcasting', 'equipment', 'features', 'identity'].forEach((id) => {
          const html = WASD.getCard(id).summary(c) + WASD.getCard(id).render(c, { view: 'hub', sub: 'h3' });
          const odd = html.match(/.{0,40}(undefined|NaN|\[object).{0,20}/);
          if (odd) throw new Error(`${id}: ${odd[0]}`);
        });
      } catch (e) { broken.push(`${a} ${x} / ${b} ${y}: ${e.message}`); }
    })));
    WASD.endPractice(); await tick();
    ok(!broken.length, `${pairs} class pairs draw every card${broken.length ? `, ${broken.length} broken: ${broken.slice(0, 4).join(' | ')}` : ''}`);
  } catch (e) { log('EXCEPTION', e.stack); }
  const pre = document.createElement('pre'); pre.id = 'test-out'; pre.textContent = out.join('\n'); document.body.appendChild(pre);
})();
