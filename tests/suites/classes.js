// Classes suite: SRD classes to level 10 through the real Level Up dialog: features per level, the
// subclass taken at its level, Ability Score Improvements (and Constitution raising HP for every level),
// class table values, and the Champion's critical range. Expected numbers are worked out by hand (2014 rules).
const out = [];
const log = (...a) => out.push(a.join(' '));
const ok = (cond, msg) => log(cond ? 'PASS' : 'FAIL', msg);
window.addEventListener('error', (e) => log('JSERROR', e.message, e.filename + ':' + e.lineno));
const $ = (s) => document.querySelector(s);
const tick = (ms) => new Promise((r) => setTimeout(r, ms || 80));
const click = async (sel) => { const el = $(sel); if (!el) { log('FAIL missing', sel); return; } el.click(); await tick(); };
const body = () => $('#wizard-body').innerText.replace(/\s+/g, ' ');
const heading = () => $('#wizard-heading').textContent;
const status = () => $('#status').textContent;
const pick = async (sel, v) => { const el = $(sel); el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); await tick(); };
const raw = () => WASD.raw;
const ch = () => WASD.character;

/** A level 1 character with the class's suggested standard-array scores. */
function make(className, race) {
  const f = { charName: className + ' test', className, race: race || 'Human' };
  Object.entries(WASD.classData[className].suggested).forEach(([k, v]) => { f['score-' + k] = String(v); });
  WASD.addCharacter(WASD.newCharacter.build(f));
}

/**
 * Level up once through the dialog, taking the average HP. `asi` answers the Ability Score Improvement
 * step if there is one: { mode: 'plus2', a: 'str' } or { mode: 'split', a: 'str', b: 'con' }.
 * Returns the text of each step, keyed by its title.
 */
/** Class choices step in Level Up: take the first open options until every group is full. */
async function fillChoices() {
  for (let guard = 0; guard < 40; guard++) {
    const radios = [...document.querySelectorAll('#wizard-body input[type=radio][name^="one-"]')];
    const empty = [...new Set(radios.map((r) => r.name))].find((n) => !document.querySelector(`#wizard-body input[name="${n}"]:checked`));
    if (empty) { document.querySelector(`#wizard-body input[name="${empty}"]:not([disabled])`).click(); await tick(); continue; }
    const fs = [...document.querySelectorAll('#wizard-body fieldset')].find((x) => { const m = /(\d+) of (\d+) chosen/.exec(x.textContent); return m && +m[1] < +m[2]; });
    const box = fs && fs.querySelector('input[type=checkbox]:not(:checked):not([disabled])');
    if (!box) return;
    box.click(); await tick();
  }
}
async function levelUp(asi) {
  const seen = {};
  await click('#level-up-btn');
  await click('#hp-method-average');
  for (let guard = 0; guard < 8 && $('#wizard-dialog').open; guard++) {
    const title = heading().replace(/^Step \d+ of \d+: /, '');
    if (title === 'Ability Score Improvement' && asi) {
      await click(asi.mode === 'plus2' ? '#asi-plus2' : '#asi-split');
      await pick('#asiA', asi.a);
      if (asi.b) await pick('#asiB', asi.b);
    }
    if (title === 'Class choices') await fillChoices();
    seen[title] = body();
    await click('#wizard-next'); await tick(60);
  }
  return seen;
}

(async () => {
  try {
    // ---------- Data shape ----------
    const A = ['Fighter', 'Rogue', 'Wizard', 'Cleric'];
    ok(A.every((c) => WASD.classData[c].subclass && WASD.classData[c].subclass.name), 'every class has its SRD subclass');
    ok(WASD.classData.Fighter.asi.join() === '4,6,8' && WASD.classData.Rogue.asi.join() === '4,8,10' && WASD.classData.Wizard.asi.join() === '4,8' && WASD.classData.Cleric.asi.join() === '4,8',
      'ASI levels (to 10): Fighter 4/6/8, Rogue 4/8/10, Wizard and Cleric 4/8');
    ok(WASD.featuresAt('Fighter', 11, '') === null && Array.isArray(WASD.featuresAt('Fighter', 10, 'Champion')), 'data stops at level 10, never invented above');

    // ---------- Fighter (Human): Str 16, Dex 14, Con 15 (+2). HP 10+2 = 12. ----------
    make('Fighter'); await tick();
    ok(ch().combat.hp.max === 12 && raw().identity.subclass === '', 'Fighter 1: HP 12, no archetype yet');
    let s = await levelUp();
    // d10 average 6 + Con 2 = 8 -> 20
    ok(raw().identity.level === 2 && ch().combat.hp.max === 20 && /Action Surge/.test(s['New features']), 'Fighter 2: HP 20, Action Surge');
    s = await levelUp();
    ok(/Martial Archetype: Champion/.test(s['New features']) && /chosen for you/.test(s['New features']), 'Fighter 3: the Champion archetype is announced as the SRD\'s only one');
    ok(raw().identity.subclass === 'Champion' && raw().features.some((x) => x.name === 'Improved Critical' && x.source === 'Champion 3') && ch().combat.hp.max === 28,
      'Fighter 3: subclass Champion, Improved Critical (Champion 3), HP 28');
    ok(/Martial Archetype: Champion/.test(status()), 'announced: ' + status());
    // Improved Critical: a natural 19 is a critical hit.
    location.hash = '#/card/combat'; await tick(150);
    const real = WASD.dice.roll; WASD.dice.roll = (n) => Array(n).fill(19);
    try { await click('#roll-hit-longsword'); } finally { WASD.dice.roll = real; }
    ok($('#crit-toggle').getAttribute('aria-pressed') === 'true' && /Natural 19: critical hit/.test(WASD.lastRoll.note), 'Champion: a natural 19 turns Critical hit on');
    location.hash = '#/'; await tick(150);

    // Fighter 4: Ability Score Improvement. A score that would pass 20 isn't offered for +2.
    WASD.updateCharacter((r) => { r.abilityScores.cha = 19; }); await tick();
    await click('#level-up-btn'); await click('#hp-method-average'); await click('#wizard-next');
    ok(heading() === 'Step 2 of 5: Ability Score Improvement', 'Fighter 4 has an Ability Score Improvement step: ' + heading());
    await click('#wizard-next');
    ok(/Choose \+2 to one ability or \+1 to two/.test($('#wizard-error').textContent), 'a choice is required');
    await click('#asi-plus2');
    ok(![...$('#asiA').options].some((o) => o.value === 'cha') && [...$('#asiA').options].some((o) => o.value === 'str'), '+2 not offered for Charisma 19');
    await click('#asi-split');
    ok([...$('#asiA').options].some((o) => o.value === 'cha'), '+1 is offered for Charisma 19');
    await pick('#asiA', 'str'); await pick('#asiB', 'str'); await click('#wizard-next');
    ok(/two different abilities/.test($('#wizard-error').textContent), 'same ability twice rejected');
    await click('#wizard-cancel');
    WASD.updateCharacter((r) => { r.abilityScores.cha = 11; }); await tick();
    // +1 Str (16 -> 17), +1 Con (15 -> 16, modifier +2 -> +3).
    // HP: average 6 + old Con 2 = 8, plus 1 per level for the higher Con modifier (4 levels) = 12 -> 28 + 12 = 40.
    s = await levelUp({ mode: 'split', a: 'str', b: 'con' });
    ok(/Constitution score 15 \(\+2\) 16 \(\+3\)/.test(s['Proficiency and bonuses']) && /Constitution save \+4 \+5/.test(s['Proficiency and bonuses']),
      'changes table shows the new Constitution score and save');
    ok(/Max HP 28 → 40 \(gain 12, average, \+4 from higher Constitution/.test(s.Review), 'review: ' + (s.Review.match(/Max HP.*?\)/) || [''])[0]);
    ok(raw().abilityScores.str === 17 && raw().abilityScores.con === 16 && ch().combat.hp.max === 40, 'Fighter 4: Str 17, Con 16, HP 40');
    ok(/Strength \+1, Constitution \+1/.test(status()), 'ASI announced: ' + status());
    s = await levelUp();
    ok(/Extra Attack/.test(s['New features']) && /Proficiency bonus \+2 → \+3/.test(s['Proficiency and bonuses']), 'Fighter 5: Extra Attack, proficiency +3');

    // ---------- Cleric (Human): class table values ----------
    make('Cleric'); await tick();
    ok(raw().identity.subclass === 'Life Domain' && ch().classTrack.find((t) => t.label === 'Channel Divinity uses per rest').value === null, 'Cleric 1: Life Domain, no Channel Divinity yet');
    s = await levelUp();
    ok(/Channel Divinity uses per rest — 1/.test(s['Proficiency and bonuses']), 'Cleric 2: class table row Channel Divinity — → 1');
    ok(/Channel Divinity: Preserve Life \(Life Domain 2\)/.test(s['New features']) && /Turn Undead/.test(s['New features']), 'Cleric 2: Turn Undead and Preserve Life');

    // ---------- Wizard (Human): Arcane Tradition at 2 ----------
    make('Wizard'); await tick();
    s = await levelUp();
    ok(raw().identity.subclass === 'School of Evocation' && /Arcane Tradition: School of Evocation/.test(s['New features']) && /Sculpt Spells/.test(s['New features']), 'Wizard 2: School of Evocation, Sculpt Spells');

    // ---------- Rogue (Human): Cunning Action at 2, Thief at 3 ----------
    make('Rogue'); await tick();
    s = await levelUp();
    ok(/Cunning Action/.test(s['New features']), 'Rogue 2: Cunning Action');
    s = await levelUp();
    ok(raw().identity.subclass === 'Thief' && /Fast Hands/.test(s['New features']) && /Second-Story Work/.test(s['New features']), 'Rogue 3: Thief, Fast Hands, Second-Story Work');
    // Rogue 3 -> 4 has an ASI; 4 -> 5 doesn't.
    s = await levelUp({ mode: 'plus2', a: 'dex' });
    ok('Ability Score Improvement' in s && raw().abilityScores.dex === 18, 'Rogue 4: ASI, Dex 16 -> 18');
    s = await levelUp();
    ok(!('Ability Score Improvement' in s) && /Uncanny Dodge/.test(s['New features']), 'Rogue 5: no ASI step, Uncanny Dodge');

    // ---------- Batch B ----------
    // Barbarian (Human): Str 16 (+3), Dex 14 (+2), Con 15 (+2). HP 12+2 = 14. Unarmored Defense 10+2+2 = 14.
    make('Barbarian'); await tick();
    ok(ch().combat.hp.max === 14 && ch().combat.armorClass === 14 && WASD.rules.formatDamage(ch().combat.attacks[0].damage) === '1d12+3 slashing', 'Barbarian 1: HP 14, AC 14 (Unarmored Defense), greataxe 1d12+3');
    ok(ch().classTrack.map((t) => `${t.label} ${t.value}`).join() === 'Rages 2,Rage damage +2', 'Barbarian 1 class table: Rages 2, Rage damage +2');
    s = await levelUp(); // 2: Reckless Attack, Danger Sense
    s = await levelUp(); // 3: Rages 2 -> 3, Path of the Berserker
    ok(/Rages 2 3/.test(s['Proficiency and bonuses']) && raw().identity.subclass === 'Path of the Berserker' && /Frenzy/.test(s['New features']), 'Barbarian 3: Rages 2 -> 3, Berserker, Frenzy');
    s = await levelUp({ mode: 'plus2', a: 'str' }); // 4: Str 16 -> 18
    s = await levelUp(); // 5: Fast Movement
    ok(/Speed 30 ft 40 ft/.test(s['Proficiency and bonuses']) && ch().combat.speed === 40 && /Extra Attack/.test(s['New features']), 'Barbarian 5: Fast Movement, speed 30 -> 40');
    WASD.updateCharacter((r) => { r.equipment.items.push({ id: 'plate', name: 'Plate armor', kind: 'armor', qty: 1, equipped: true, armor: { base: 18, addDex: false }, modifiers: [] }); }); await tick();
    ok(ch().combat.speed === 30 && ch().combat.armorClass === 18, 'heavy armor: no Fast Movement, armor AC instead of Unarmored Defense');

    // Monk (Human): Dex 16 (+3), Wis 15 (+2), Con 14 (+2). HP 8+2 = 10. AC 10+3+2 = 15. Unarmed: +3+2 = +5, 1d4+3.
    make('Monk'); await tick();
    const unarmed = () => ch().combat.attacks.find((a) => a.id === 'unarmed');
    ok(ch().combat.hp.max === 10 && ch().combat.armorClass === 15 && unarmed().toHit === 5 && WASD.rules.formatDamage(unarmed().damage) === '1d4+3 bludgeoning', 'Monk 1: HP 10, AC 15, unarmed strike +5, 1d4+3');
    s = await levelUp(); // 2: Ki 2, Unarmored Movement +10
    ok(/Ki points — 2/.test(s['Proficiency and bonuses']) && /Speed 30 ft 40 ft/.test(s['Proficiency and bonuses']) && ch().combat.speed === 40, 'Monk 2: Ki 2, speed 40');
    s = await levelUp(); // 3: Way of the Open Hand
    ok(raw().identity.subclass === 'Way of the Open Hand' && /Open Hand Technique/.test(s['New features']) && /Deflect Missiles/.test(s['New features']), 'Monk 3: Open Hand, Deflect Missiles');
    s = await levelUp({ mode: 'plus2', a: 'dex' }); // 4: Dex 16 -> 18 (+4): AC 16
    ok(ch().combat.armorClass === 16 && /Armor Class 15 16/.test(s['Proficiency and bonuses']), 'Monk 4: Dex 18 raises Unarmored Defense AC to 16');
    s = await levelUp(); // 5: Martial Arts d6, Stunning Strike
    ok(/Unarmed strike damage 1d4\+4 bludgeoning 1d6\+4 bludgeoning/.test(s['Proficiency and bonuses']) && /Stunning Strike/.test(s['New features']), 'Monk 5: Martial Arts die d4 -> d6, Stunning Strike');

    // Bard (Human): Cha 16, Dex 15 (+2), Con 14 (+2), Wis 13 (+1), Str 9 (-1). HP 8+2 = 10. Leather 11+2 = 13.
    make('Bard'); await tick();
    ok(ch().combat.hp.max === 10 && ch().combat.armorClass === 13 && ch().spellcasting && ch().spellcasting.ability === 'Charisma', 'Bard 1: HP 10, AC 13, Charisma caster');
    s = await levelUp(); // 2: Jack of All Trades = half of PB 2 = +1 on checks without proficiency
    const b2 = s['Proficiency and bonuses'];
    ok(/Athletics -1 \+0/.test(b2) && /Perception \+1 \+2/.test(b2) && /Initiative \+2 \+3/.test(b2), 'Bard 2: Jack of All Trades adds +1 to untrained skills and initiative');
    ok(!/Persuasion/.test(b2) && /Song of Rest die — d6/.test(b2), 'proficient skills unchanged; Song of Rest die — -> d6');
    ok(ch().abilities.find((a) => a.key === 'str').check === 0, 'Strength check -1 + 1 = +0');
    s = await levelUp(); // 3: College of Lore
    ok(raw().identity.subclass === 'College of Lore' && /Cutting Words/.test(s['New features']), 'Bard 3: College of Lore, Cutting Words');

    // Druid (Human): Wis 16, Con 15 (+2), Dex 14 (+2). HP 8+2 = 10. Leather 11+2 = 13.
    make('Druid'); await tick();
    ok(ch().combat.hp.max === 10 && ch().combat.armorClass === 13, 'Druid 1: HP 10, AC 13');
    s = await levelUp(); // 2: Wild Shape, Circle of the Land
    ok(raw().identity.subclass === 'Circle of the Land' && /Natural Recovery/.test(s['New features']) && /Wild Shape: highest beast CR — 1\/4, no flying or swimming/.test(s['Proficiency and bonuses']),
      'Druid 2: Circle of the Land, Wild Shape up to CR 1/4');

    // Champion 7: Remarkable Athlete, half proficiency (rounded up) on untrained Str/Dex/Con checks.
    make('Fighter'); await tick();
    WASD.updateCharacter((r) => { r.identity.level = 6; r.identity.subclass = 'Champion'; }); await tick();
    s = await levelUp();
    // PB +3 -> half rounded up = +2. Acrobatics (Dex 14, +2) untrained: +2 -> +4. Insight (Wis) unaffected.
    ok(/Acrobatics \+2 \+4/.test(s['Proficiency and bonuses']) && !/Insight/.test(s['Proficiency and bonuses']) && /Remarkable Athlete/.test(s['New features']), 'Champion 7: Remarkable Athlete on Dex skills, not Wis');

    // ---------- Batch C ----------
    ok(Object.keys(WASD.classData).join() === 'Barbarian,Bard,Cleric,Druid,Fighter,Monk,Paladin,Ranger,Rogue,Sorcerer,Warlock,Wizard', 'all 12 SRD classes, alphabetical');
    ok(Object.keys(WASD.classData).every((c) => { const d = WASD.classData[c]; return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].every((l) => Array.isArray(WASD.featuresAt(c, l, d.subclass.name))); }), 'every class has data for levels 1 to 10');

    // Paladin (Human): Str 16, Cha 15 (+2), Con 14 (+2), Wis 13 (+1). HP 10+2 = 12. Chain mail 16. Lay on Hands pool 5.
    make('Paladin'); await tick();
    ok(ch().combat.hp.max === 12 && ch().combat.armorClass === 16 && ch().classTrack[0].value === 5 && !ch().spellcasting, 'Paladin 1: HP 12, AC 16, Lay on Hands 5, no spells at 1st level');
    WASD.updateCharacter((r) => { r.identity.level = 5; }); await tick();
    s = await levelUp(); // 6: Aura of Protection adds Cha +2 to every save
    // Level 6, PB +3. Wisdom save: +1 + 3 (proficient) + 2 (aura) = +6; Strength save: +3 + 2 = +5.
    ok(/Wisdom save \+4 \+6/.test(s['Proficiency and bonuses']) && /Strength save \+3 \+5/.test(s['Proficiency and bonuses']) && /Aura of Protection/.test(s['New features']), 'Paladin 6: Aura of Protection adds +2 to saves');

    // Ranger (Human): Dex 16 (+3), Wis 15, Con 14 (+2). HP 10+2 = 12. Leather 11+3 = 14. Longbow +5, 1d8+3.
    make('Ranger'); await tick();
    const bow = ch().combat.attacks[0];
    ok(ch().combat.hp.max === 12 && ch().combat.armorClass === 14 && bow.toHit === 5 && bow.range === '150/600 ft' && WASD.rules.formatDamage(bow.damage) === '1d8+3 piercing', 'Ranger 1: HP 12, AC 14, longbow +5 1d8+3, 150/600 ft');
    await levelUp(); s = await levelUp();
    ok(raw().identity.subclass === 'Hunter' && /Hunter’s Prey/.test(s['New features']) && /Primeval Awareness/.test(s['New features']), 'Ranger 3: Hunter, Hunter’s Prey, Primeval Awareness');

    // Sorcerer through the wizard: the Draconic Bloodline needs a dragon.
    await click('#new-character');
    const nm = $('#char-name-input'); nm.value = 'Ash'; nm.dispatchEvent(new Event('input', { bubbles: true }));
    await click('#wizard-next'); await click('#className-Sorcerer'); await click('#wizard-next');
    ok(/Choose your dragon ancestor/.test($('#wizard-error').textContent) && document.activeElement.id === 'dragonAncestor', 'Sorcerer: dragon ancestor required');
    await pick('#dragonAncestor', 'red'); await click('#wizard-next');
    await click('#race-Human'); await click('#wizard-next'); await click('#wizard-next'); await click('#suggest-scores'); await click('#wizard-next');
    for (let i = 0; i < 4 && !/Review/.test(heading()); i++) await click('#wizard-next');
    await click('#wizard-next'); await tick(150);
    // Human Sorcerer: Cha 16, Con 15 (+2), Dex 14 (+2). HP 6+2+1 (Draconic Resilience) = 9. AC 13+2 = 15.
    ok(raw().identity.name === 'Ash' && raw().identity.subclass === 'Draconic Bloodline' && ch().combat.hp.max === 9 && ch().combat.armorClass === 15, 'Sorcerer 1: Draconic Bloodline, HP 9, AC 15 (Draconic Resilience)');
    ok(raw().features.some((x) => x.name === 'Dragon Ancestor' && /^Red dragon: fire damage/.test(x.summary)), 'Dragon Ancestor names the red dragon (fire)');
    s = await levelUp();
    // d6 average 4 + Con 2 + 1 Draconic Resilience = 7 -> 16.
    ok(ch().combat.hp.max === 16 && /Draconic Resilience/.test(s['Hit points']) && /Sorcery points — 2/.test(s['Proficiency and bonuses']), 'Sorcerer 2: +7 HP with Draconic Resilience, 2 sorcery points');

    // Warlock (Human): Cha 16, Con 15 (+2), Dex 14 (+2). HP 8+2 = 10. Leather 11+2 = 13. The Fiend; one pact slot.
    make('Warlock'); await tick();
    ok(ch().combat.hp.max === 10 && ch().combat.armorClass === 13 && raw().identity.subclass === 'The Fiend' && ch().spellcasting.slots[0].total === 1 && raw().features.some((x) => x.name === 'Dark One’s Blessing'), 'Warlock 1: HP 10, AC 13, The Fiend, 1 pact slot');
    s = await levelUp();
    ok(/Pact Magic slots 1 2/.test(s['Proficiency and bonuses']) && /Eldritch invocations known — 2/.test(s['Proficiency and bonuses']), 'Warlock 2: 2 pact slots, 2 invocations');
    location.hash = '#/card/features'; await tick(150);
    ok(/Warlock table, level 2/.test($('#card-view-body').textContent) && /Pact slot level\s*1st/.test($('#card-view-body').textContent), 'Features card shows the class table values');
    location.hash = '#/card/spellcasting'; await tick(150);
    make('Bard'); await tick();
    ok(ch().spellcasting.cantripsChosen === 2 && ch().spellcasting.spellsChosen === 4 && /Vicious Mockery/.test($('#card-view-body').textContent), 'a new Bard starts with suggested spells (2 cantrips, 4 spells)');
    location.hash = '#/'; await tick(150);

    // ---------- Resources (limited uses), worked out by hand ----------
    const res = (id) => ch().combat.resources.find((x) => x.id === id);
    const setLevel = async (n) => { WASD.updateCharacter((r) => { r.identity.level = n; }); await tick(); };
    location.hash = '#/card/combat'; await tick(150);
    make('Fighter'); await tick();
    ok(ch().combat.resources.map((x) => `${x.name} ${x.left}/${x.max} ${x.recharge}`).join() === 'Second Wind 1/1 short', 'Fighter 1: Second Wind 1 of 1, short rest');
    await click('#res-use-secondwind');
    ok(res('secondwind').left === 0 && /Used Second Wind\. 0 of 1 left/.test(status()) && $('#res-use-secondwind').getAttribute('aria-disabled') === 'true', 'Use: 0 left, Use disabled');
    await click('#short-rest');
    ok(res('secondwind').left === 1 && /Back: Second Wind/.test(status()), 'Short rest brings it back: ' + status());
    await setLevel(9);
    ok(['secondwind', 'actionsurge', 'indomitable'].every((id) => res(id)) && res('indomitable').recharge === 'long', 'Fighter 9: Second Wind, Action Surge, Indomitable (long rest)');

    // Barbarian 3: Rage 3 per long rest; a short rest doesn't bring it back.
    make('Barbarian'); await tick(); await setLevel(3);
    await click('#res-use-rage'); await click('#res-use-rage');
    ok(res('rage').left === 1 && /1 of 3/.test($('#res-use-rage').closest('li').textContent), 'Rage: 1 of 3 left, shown in words');
    await click('#short-rest');
    ok(res('rage').left === 1, 'short rest: Rage stays at 1');
    await click('#long-rest'); await click('#confirm-yes'); await tick(150);
    ok(res('rage').left === 3, 'long rest: Rage back to 3');

    // Monk 5: Ki pool of 5 (= level), short rest.
    make('Monk'); await tick(); await setLevel(5);
    const kiAmt = $('#res-amount-ki'); kiAmt.value = '3'; kiAmt.dispatchEvent(new Event('input', { bubbles: true }));
    await click('#res-spend-ki');
    ok(res('ki').left === 2 && /Spent 3 Ki points\. 2 of 5 left/.test(status()), 'spend 3 ki: ' + status());
    await click('#res-spend-ki');
    ok(res('ki').left === 2 && /Only 2 left for Ki points/.test(status()), 'can\'t spend more than is left');
    const kiAmt2 = $('#res-amount-ki'); kiAmt2.value = '1'; kiAmt2.dispatchEvent(new Event('input', { bubbles: true }));
    await click('#res-restore-ki');
    ok(res('ki').left === 3, 'regain 1 ki');
    await click('#short-rest');
    ok(res('ki').left === 5 && /Back: Ki points/.test(status()), 'short rest: all ki back');

    // Paladin 2: Lay on Hands 5 x 2 = 10 hit points; Divine Sense 1 + Cha 2 = 3.
    make('Paladin'); await tick(); await setLevel(2);
    ok(res('layonhands').max === 10 && res('layonhands').unit === 'hit points' && res('divinesense').max === 3 && !res('channel'), 'Paladin 2: Lay on Hands 10, Divine Sense 3, no Channel Divinity until 3');
    // Bard: Bardic Inspiration = Cha 3 (Human Cha 16); long rest until 5th level, then short.
    make('Bard'); await tick(); await setLevel(4);
    ok(res('inspiration').max === 3 && res('inspiration').recharge === 'long', 'Bard 4: Bardic Inspiration 3, long rest');
    await setLevel(5);
    ok(res('inspiration').recharge === 'short', 'Bard 5: Font of Inspiration, short rest');
    // Race resources.
    WASD.addCharacter(WASD.newCharacter.build({ charName: 'Drake', className: 'Fighter', race: 'Dragonborn', ancestry: 'red', ...Object.fromEntries(Object.entries(WASD.classData.Fighter.suggested).map(([k, v]) => ['score-' + k, String(v)])) })); await tick();
    ok(res('breath') && res('breath').recharge === 'short' && res('secondwind'), 'Dragonborn: Breath Weapon (short rest) next to Second Wind');
    location.hash = '#/'; await tick(150);
  } catch (e) { log('EXCEPTION', e.stack); }
  const pre = document.createElement('pre'); pre.id = 'test-out'; pre.textContent = out.join('\n'); document.body.appendChild(pre);
})();
