// Features suite: SRD races and subraces, HP undo, death saves, rests, spell slots, conditions,
// export/import and the full-width card. Expected numbers are worked out by hand (2014 rules, SRD 5.1).
const out = [];
const log = (...a) => out.push(a.join(' '));
const ok = (cond, msg) => log(cond ? 'PASS' : 'FAIL', msg);
window.addEventListener('error', (e) => log('JSERROR', e.message, e.filename + ':' + e.lineno));
const $ = (s) => document.querySelector(s);
const tick = (ms) => new Promise((r) => setTimeout(r, ms || 80));
const click = async (sel) => { const el = $(sel); if (!el) { log('FAIL missing', sel); return; } el.click(); await tick(); };
const status = () => $('#status').textContent;
const setVal = (sel, v) => { $(sel).value = v; $(sel).dispatchEvent(new Event('input', { bubbles: true })); };
const hp = () => WASD.raw.combat.hp;
const ds = () => WASD.raw.combat.deathSaves;
const dis = (sel) => $(sel).getAttribute('aria-disabled') === 'true';
/** Make every d-roll from WASD.dice.roll come up as `n` while fn runs. */
const forceRoll = async (n, fn) => {
  const real = WASD.dice.roll;
  WASD.dice.roll = (count) => Array(count).fill(n);
  try { await fn(); } finally { WASD.dice.roll = real; }
};
/** Build a level 1 character with the class's suggested scores. */
const make = (className, race, extra) => {
  const f = { charName: 'Test', className, race, ...(extra || {}) };
  Object.entries(WASD.classData[className].suggested).forEach(([k, v]) => { f['score-' + k] = String(v); });
  return WASD.newCharacter.build(f);
};
const score = (ch, k) => ch.abilities.find((a) => a.key === k).score;
const skill = (ch, n) => ch.skills.find((s) => s.name === n).bonus;

(async () => {
  try {
    WASD.resetCharacter(); WASD.hub.resetOrder(); await tick(); await click('#card-combat-toggle');

    // ---------------- Races (SRD 5.1): race and subrace are separate ----------------
    ok(Object.keys(WASD.raceData).join() === 'Human,Elf,Dwarf,Halfling,Dragonborn,Gnome,Half-Elf,Half-Orc,Tiefling', 'all 9 SRD races: ' + Object.keys(WASD.raceData).join());
    const subs = Object.keys(WASD.raceData).filter((k) => WASD.raceData[k].subraces.length).map((k) => `${k}:${WASD.raceData[k].subraces[0].name}`);
    ok(subs.join() === 'Elf:High Elf,Dwarf:Hill Dwarf,Halfling:Lightfoot Halfling,Gnome:Rock Gnome', 'SRD subraces: ' + subs.join());
    // Old saves stored the subrace as the race.
    const old = JSON.parse(JSON.stringify(WASD.sampleCharacter)); old.identity.race = 'High Elf'; delete old.identity.subrace;
    const oldCh = WASD.rules.derive(old);
    ok(oldCh.identity.race === 'Elf' && oldCh.identity.subrace === 'High Elf' && oldCh.identity.raceLabel === 'High Elf', 'old "High Elf" save splits into race Elf + subrace High Elf');

    // Dragonborn Fighter, red: Str 15+2=17, Cha 10+1=11. Con 14 (+2): HP 10+2=12. Breath: 2d6 fire, 15 ft. cone, DC 8+2+2=12 Dex.
    let raw = make('Fighter', 'Dragonborn', { ancestry: 'red' });
    let ch = WASD.rules.derive(raw);
    const breath = ch.combat.attacks.find((a) => a.id === 'breath');
    ok(score(ch, 'str') === 17 && score(ch, 'cha') === 11 && ch.combat.hp.max === 12, `Dragonborn Fighter: Str 17, Cha 11, HP 12 (got ${score(ch, 'str')}, ${score(ch, 'cha')}, ${ch.combat.hp.max})`);
    ok(breath && WASD.rules.formatDamage(breath.damage) === '2d6 fire' && breath.range === '15 ft. cone' && /DC 12 Dexterity save/.test(breath.note), 'red breath weapon 2d6 fire, cone, DC 12 Dex: ' + (breath && breath.note));
    ok(['Draconic Ancestry', 'Breath Weapon', 'Damage Resistance'].every((n) => ch.features.some((x) => x.name === n))
      && /fire/.test(ch.features.find((x) => x.name === 'Damage Resistance').summary), 'ancestry features listed, fire resistance');
    raw.identity.level = 6; ch = WASD.rules.derive(raw);
    ok(ch.combat.attacks.find((a) => a.id === 'breath').damage[0].dice === '3d6', 'breath weapon 3d6 at level 6');
    raw.identity.level = 11; ok(WASD.rules.derive(raw).combat.attacks.find((a) => a.id === 'breath').damage[0].dice === '4d6', 'breath weapon 4d6 at level 11');
    // White dragon: Con save.
    ch = WASD.rules.derive(make('Fighter', 'Dragonborn', { ancestry: 'white' }));
    ok(/Constitution save/.test(ch.combat.attacks.find((a) => a.id === 'breath').note) && ch.combat.attacks.find((a) => a.id === 'breath').damage[0].type === 'cold', 'white dragon: cold, Con save');

    // Half-Elf Rogue, +1 Dex and Con, Insight and Persuasion: Dex 15+1=16, Con 14+1=15 (+2), Cha 10+2=12 (+1).
    // HP 8+2=10. Insight: Wis 13 (+1) + PB 2 = +3. Persuasion: Cha +1 + 2 = +3.
    ch = WASD.rules.derive(make('Rogue', 'Half-Elf', { racePick1: 'dex', racePick2: 'con', raceSkill1: 'Insight', raceSkill2: 'Persuasion' }));
    ok(score(ch, 'dex') === 16 && score(ch, 'con') === 15 && score(ch, 'cha') === 12 && ch.combat.hp.max === 10, `Half-Elf picks applied: Dex 16, Con 15, Cha 12, HP 10 (got ${score(ch, 'dex')}, ${score(ch, 'con')}, ${score(ch, 'cha')}, ${ch.combat.hp.max})`);
    ok(skill(ch, 'Insight') === 3 && skill(ch, 'Persuasion') === 3, 'Skill Versatility: Insight +3, Persuasion +3');
    // Half-Orc Fighter: Str 15+2=17, Con 14+1=15. Intimidation: Cha 10 (+0) + 2 = +2.
    ch = WASD.rules.derive(make('Fighter', 'Half-Orc'));
    ok(score(ch, 'str') === 17 && score(ch, 'con') === 15 && skill(ch, 'Intimidation') === 2 && ch.identity.subrace === '', 'Half-Orc: Str 17, Con 15, Intimidation +2, no subrace');
    // Tiefling Wizard: Int 15+1=16 (+3), Cha 10+2=12. DC 8+2+3=13.
    ch = WASD.rules.derive(make('Wizard', 'Tiefling'));
    ok(score(ch, 'int') === 16 && score(ch, 'cha') === 12 && ch.spellcasting.saveDC === 13 && ch.features.some((x) => x.name === 'Hellish Resistance'), 'Tiefling Wizard: Int 16, Cha 12, DC 13, Hellish Resistance');
    // Infernal Legacy: Thaumaturgy is always known and does not count against the Wizard's 3 cantrips.
    const thaum = ch.spellcasting.spells.find((x) => x.name === 'Thaumaturgy');
    ok(thaum && thaum.always && thaum.level === 0 && thaum.source === 'Infernal Legacy' && thaum.data && ch.spellcasting.cantripsChosen === ch.spellcasting.spells.filter((x) => x.level === 0 && !x.always).length,
      'Tiefling Wizard knows Thaumaturgy (Infernal Legacy), not counted as a chosen cantrip');
    // A Tiefling Fighter casts nothing from its class, but still knows Thaumaturgy with Charisma (Cha 10+2=12, +1): DC 8+2+1 = 11.
    ch = WASD.rules.derive(make('Fighter', 'Tiefling'));
    ok(ch.spellcasting && !ch.spellcasting.classCasts && ch.spellcasting.ability === 'Charisma' && ch.spellcasting.saveDC === 11
      && ch.spellcasting.spells.map((x) => x.name).join() === 'Thaumaturgy' && ch.spellcasting.slots.length === 0 && WASD.spellPicker.rulesFor(ch, 'manage') === null,
      'Tiefling Fighter: Thaumaturgy with Charisma (DC 11), no slots, nothing to choose');
    ok(WASD.rules.derive(make('Fighter', 'Human')).spellcasting === null, 'Human Fighter still has no spellcasting');
    // Rock Gnome Wizard: Int 15+2=17, Con 14+1=15. Speed 25.
    ch = WASD.rules.derive(make('Wizard', 'Gnome'));
    ok(ch.identity.race === 'Gnome' && ch.identity.subrace === 'Rock Gnome' && score(ch, 'int') === 17 && score(ch, 'con') === 15 && ch.combat.speed === 25, 'Rock Gnome: Int 17, Con 15, speed 25');

    // The build wizard: separate subrace choice, Dragonborn ancestry and Half-Elf picks are required.
    await click('#new-character');
    setVal('#char-name-input', 'Vex'); $('#char-name-input').dispatchEvent(new Event('change', { bubbles: true }));
    await click('#wizard-next'); await click('#className-Rogue'); await click('#wizard-next');
    await click('#race-Human');
    ok(/Human has no subraces/.test($('#wizard-body').textContent) && !$('#subrace-High-Elf'), 'Human: no subrace choice');
    await click('#race-Dragonborn'); await click('#wizard-next');
    ok(/Choose a draconic ancestry/.test($('#wizard-error').textContent) && document.activeElement.id === 'ancestry', 'Dragonborn needs an ancestry; focus on it');
    await click('#race-Half-Elf'); await click('#wizard-next');
    ok(/first ability/.test($('#wizard-error').textContent), 'Half-Elf needs ability picks');
    const pickSel = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event('change', { bubbles: true })); };
    pickSel('#racePick1', 'dex'); await tick(); pickSel('#racePick2', 'dex'); await tick(); await click('#wizard-next');
    ok(/two different abilities/.test($('#wizard-error').textContent), 'same ability twice rejected');
    pickSel('#racePick2', 'wis'); await tick(); pickSel('#raceSkill1', 'Insight'); await tick(); pickSel('#raceSkill2', 'Stealth'); await tick();
    await click('#wizard-next');
    ok(/Step 4 of 6: Skills/.test($('#wizard-heading').textContent), 'Half-Elf choices accepted');
    // Rogue: 4 from the SRD list; the Half-Elf's Insight and Stealth are left out, so only 3 usual picks remain.
    ok(!$('#classSkills-Insight') && !$('#classSkills-Stealth') && document.querySelectorAll('input[data-pick="classSkills"]').length === 9 && /race already gives Insight and Stealth/.test($('#wizard-body').textContent)
      && /3 of 4 chosen/.test($('#wizard-body').textContent), 'race skills left out of the Rogue list');
    await click('#wizard-next');
    ok(/Choose 4 skills \(3 chosen\)/.test($('#wizard-error').textContent), 'must choose 4');
    await click('#classSkills-Deception');
    ok($('#expertise-Stealth') && $('#expertise-Insight') && $('#expertise-Sleight-of-Hand').checked && !$('#expertise-Stealth').checked && /1 of 2 chosen/.test($('#wizard-body').textContent), 'Expertise from all proficient skills, race ones too');
    await click('#wizard-next');
    ok(/Choose 2 skills for Expertise \(1 chosen\)/.test($('#wizard-error').textContent) && document.activeElement.dataset.pick === 'expertise', 'Expertise needs 2');
    await click('#expertise-Stealth'); await click('#wizard-next');
    ok(/Step 5 of 6/.test($('#wizard-heading').textContent), 'skills accepted');
    const vexFields = { charName: 'Vex', className: 'Rogue', race: 'Half-Elf', racePick1: 'dex', racePick2: 'wis', raceSkill1: 'Insight', raceSkill2: 'Stealth',
      classSkills: ['Sleight of Hand', 'Acrobatics', 'Perception', 'Deception'], expertise: ['Sleight of Hand', 'Stealth'] };
    Object.entries(WASD.classData.Rogue.suggested).forEach(([k, v]) => { vexFields['score-' + k] = String(v); });
    const vs = WASD.newCharacter.build(vexFields).proficiencies.skills;
    ok(vs.Stealth === 'expertise' && vs['Sleight of Hand'] === 'expertise' && vs.Insight === 'proficient' && vs.Deception === 'proficient' && Object.keys(vs).length === 6, 'built skills: 2 race + 4 class, Expertise on Stealth and Sleight of Hand');
    ok(/15 \+1 Half-Elf = 16/.test($('#score-dex-result').textContent) || /\+1 Half-Elf/.test($('#score-dex-result').textContent), 'ability step shows the Half-Elf +1: ' + $('#score-dex-result').textContent);
    await click('#wizard-cancel');

    // ---------------- HP undo ----------------
    WASD.resetCharacter(); await tick();
    ok(dis('#hp-undo') && /No HP changes/.test($('#hp-undo-hint').textContent), 'Undo is disabled until something changes');
    setVal('#hp-amount', '5'); await click('#hp-damage');
    ok(hp().current === 22 && /Last HP change: 5 damage/.test($('#hp-undo-hint').textContent), 'after 5 damage: 22, undo says what it will undo');
    $('#hp-undo').focus(); await click('#hp-undo');
    ok(hp().current === 27 && /^Undid 5 damage\. HP 27 of 31\.$/.test(status()), 'undo -> 27, announced: ' + status());
    ok(document.activeElement.id === 'hp-undo', 'focus stays on Undo');
    setVal('#temp-hp', '4'); await click('#temp-set'); await click('#hp-undo');
    ok(hp().temp === 0, 'undo temporary HP');

    // ---------------- Death saves ----------------
    setVal('#hp-amount', '30'); await click('#hp-damage');
    // 27 HP, 30 damage: 3 left over after 0, less than the 31 maximum, so not instant death.
    ok(hp().current === 0 && $('#death-saves-title') && ds().failures === 0, '0 HP: death saves appear, no failures yet');
    await click('#death-failure');
    ok(ds().failures === 1 && /0 successes, 1 failure/.test(status()), 'mark failure: ' + status());
    setVal('#hp-amount', '1'); await click('#hp-damage');
    ok(ds().failures === 2 && /failed death save \(2 of 3\)/.test(status()), 'damage at 0 HP adds a failure: ' + status());
    await click('#hp-plus');
    ok(hp().current === 1 && ds().failures === 0 && ds().successes === 0 && !$('#death-saves-title'), 'healing resets death saves');
    await click('#hp-minus');
    await forceRoll(20, () => click('#death-roll'));
    ok(hp().current === 1 && /rolled 20\. Kira regains 1 hit point/.test(status()), 'natural 20: back up with 1 HP: ' + status());
    await click('#hp-minus');
    await forceRoll(1, () => click('#death-roll'));
    ok(ds().failures === 2 && /natural 1 counts as two failures/.test(status()), 'natural 1 = two failures');
    await forceRoll(5, () => click('#death-roll'));
    ok(ds().failures === 3 && /Third failure: Kira dies/.test(status()) && /Dead\./.test($('.hp-state--down').textContent), 'third failure: dead');
    ok(dis('#death-roll') && dis('#death-success') && dis('#death-failure'), 'death save buttons disabled once dead');
    await click('#hp-undo');
    ok(ds().failures === 2 && !dis('#death-roll'), 'undo the last death save');
    await click('#hp-plus'); // back to 1 HP, saves reset
    await click('#hp-minus');
    for (let i = 0; i < 3; i++) await forceRoll(12, () => click('#death-roll'));
    ok(ds().successes === 3 && /stable/.test(status()), 'three successes: stable');
    // Instant death: from full HP, 31 + 31 damage leaves 31 after 0, equal to the maximum.
    WASD.resetCharacter(); await tick();
    setVal('#hp-amount', '58'); await click('#hp-damage');
    ok(ds().failures === 3 && /instant death/.test(status()), '58 damage at 27/31: 31 left over = instant death');
    setVal('#hp-amount', '1');

    // ---------------- Rests ----------------
    WASD.resetCharacter(); await tick();
    setVal('#hp-amount', '10'); await click('#hp-damage'); // 17 of 31
    // Kira: d8, Con 14 (+2). Roll 5 -> 7 HP.
    await forceRoll(5, () => click('#spend-hit-die'));
    ok(hp().current === 24 && WASD.character.combat.hitDiceLeft === 3 && /rolled 5, \+2 Constitution, regain 7 HP\. HP 24 of 31\. 3 hit dice left/.test(status()), 'spend a hit die: ' + status());
    ok(/3 of 4/.test($('#spend-hit-die').closest('.combat-col').textContent), 'hit dice left shown in words');
    await click('#long-rest'); await click('#confirm-yes'); await tick(120);
    // Level 4: a long rest gives back up to 2 spent hit dice (1 was spent).
    ok(hp().current === 31 && WASD.character.combat.hitDiceLeft === 4 && /Long rest finished\. HP 31 of 31\. 4 of 4 hit dice left/.test(status()), 'long rest: ' + status());
    ok(dis('#hp-undo'), 'long rest clears the undo history');
    setVal('#hp-amount', '40'); await click('#hp-damage');
    await click('#long-rest');
    ok(!$('#confirm-dialog').open && /needs at least 1 hit point/.test(status()), 'no long rest at 0 HP');
    setVal('#hp-amount', '1');

    // ---------------- Spell slots (a level 1 Wizard has 2) ----------------
    WASD.setCharacter(make('Wizard', 'Human')); await tick();
    location.hash = '#/card/spellcasting'; await tick(150);
    await click('#slot-use-1');
    ok(WASD.raw.spellcasting.slots[0].used === 1 && /Used a level 1 spell slot\. 1 of 2 left/.test(status()), 'use a slot: ' + status());
    await click('#slot-use-1');
    ok(dis('#slot-use-1') && /0 of 2/.test($('#card-view-body').textContent), 'no slots left: Use disabled');
    await click('#slot-regain-1');
    ok(WASD.raw.spellcasting.slots[0].used === 1, 'regain a slot');
    location.hash = '#/card/combat'; await tick(150);
    await click('#long-rest'); await click('#confirm-yes'); await tick(120);
    ok(WASD.raw.spellcasting.slots[0].used === 0 && /Spell slots restored/.test(status()), 'long rest restores spell slots');

    // ---------------- Conditions and exhaustion ----------------
    WASD.resetCharacter(); await tick();
    location.hash = '#/card/combat'; await tick(150);
    // Condensed: nothing active = one line of controls; the full grid is behind "Show all conditions".
    ok(!$('#conditions-all').open && /No conditions/.test($('#card-view-body').textContent), 'conditions start condensed');
    const pickEl = $('#condition-pick'); pickEl.value = 'prone'; pickEl.dispatchEvent(new Event('input', { bubbles: true }));
    await click('#condition-add');
    ok(WASD.raw.combat.conditions.join() === 'prone' && $('#cond-remove-prone') && ![...$('#condition-pick').options].some((o) => o.value === 'prone'), 'Add a condition: Prone listed with Remove, gone from the dropdown');
    await click('#cond-remove-prone');
    ok(!WASD.raw.combat.conditions.length && /Prone off/.test(status()) && document.activeElement.id === 'condition-pick', 'Remove: focus moves to Add a condition');
    $('#conditions-all').open = true; await tick();
    await click('#cond-poisoned');
    ok($('#conditions-all').open, 'Show all conditions stays open after a change');
    ok(WASD.raw.combat.conditions.join() === 'poisoned' && /Poisoned on\. Disadvantage on attack rolls and ability checks/.test(status()), 'poisoned on: ' + status());
    ok($('#cond-poisoned').checked && /Poisoned:/.test($('.condition-active').textContent), 'listed as active with its reminder');
    ok(document.activeElement.id === 'cond-poisoned', 'focus stays on the checkbox');
    await click('#cond-grappled');
    ok(WASD.character.combat.speed === 0 && /Grappled: speed 0/.test(WASD.character.combat.speedNote), 'grappled: speed 0');
    setVal('#exhaustion', '2'); await tick();
    ok(WASD.raw.combat.exhaustion === 2 && /Exhaustion level 2: Disadvantage on ability checks; Speed halved/.test(status()), 'exhaustion 2 announced: ' + status());
    await click('#cond-grappled');
    ok(WASD.character.combat.speed === 15, 'exhaustion 2: speed 30 halved to 15');
    location.hash = '#/'; await tick(150);
    ok(/Poisoned, Exhaustion 2/.test($('#card-combat-toggle .card__summary').textContent), 'hub summary lists conditions');
    await click('#long-rest'); await click('#confirm-yes'); await tick(120);
    ok(WASD.raw.combat.exhaustion === 1 && WASD.character.combat.speed === 30, 'long rest lowers exhaustion by 1 (speed back to 30)');
    // On the hub too (the monkey found focus lost here): focus + click a box inside the open disclosure.
    location.hash = '#/'; await tick(150);
    $('#conditions-all').open = true; await tick();
    $('#cond-stunned').focus(); $('#cond-stunned').click(); await tick(120);
    ok(document.activeElement && document.activeElement.id === 'cond-stunned', 'hub: focus stays on the checkbox (' + (document.activeElement && (document.activeElement.id || document.activeElement.tagName)) + ', open=' + $('#conditions-all').open + ')');
    $('#cond-stunned').click(); await tick(120);
    $('#conditions-all').open = false; await tick();


    // ---------------- Full width card ----------------
    WASD.resetCharacter(); WASD.hub.resetOrder(); await tick(); await click('#card-combat-toggle');
    const cols = () => getComputedStyle($('#card-combat-body .combat-cols')).gridTemplateColumns.split(' ').length;
    ok(cols() === 1, 'normal hub card: one column (' + cols() + ')');
    await click('#wide-combat');
    ok($('[data-card-id="combat"]').classList.contains('card--wide') && $('#wide-combat').getAttribute('aria-pressed') === 'true' && document.activeElement.id === 'wide-combat', 'Full width on, focus kept');
    ok(cols() === 2, 'full-width Combat card: two columns (' + cols() + ')');
    ok(/Combat card is now full width/.test(status()), 'announced: ' + status());
    ok(JSON.parse(localStorage.getItem('wasd.cardWide.v1')).join() === 'combat', 'saved');
    WASD.hub.resetOrder(); await tick();
    ok(!$('[data-card-id="combat"]').classList.contains('card--wide'), 'Reset layout clears full width');

    // ---------------- All cards full width (Edit layout) ----------------
    const wideCount = () => document.querySelectorAll('.card--wide').length;
    const allPressed = () => $('#wide-all').getAttribute('aria-pressed');
    ok($('#wide-all').hidden && $('#reset-layout').hidden, 'All cards full width: hidden until Edit layout is on');
    await click('#edit-layout');
    ok(!$('#wide-all').hidden && allPressed() === 'false' && /All cards full width and Reset order/.test(status()), 'Edit layout shows it and says so: ' + status());
    $('#wide-all').focus(); await click('#wide-all');
    ok(wideCount() === 7 && allPressed() === 'true' && document.activeElement.id === 'wide-all', 'all 7 cards full width, pressed, focus kept');
    ok(status() === 'All cards are now full width.' && JSON.parse(localStorage.getItem('wasd.cardWide.v1')).length === 7, 'announced and saved: ' + status());
    ok(new Set([...document.querySelectorAll('.card')].map((c) => Math.round(c.getBoundingClientRect().left))).size === 1, 'cards are in one column');
    await click('#card-combat-toggle'); await click('#wide-combat');
    ok(wideCount() === 6 && allPressed() === 'false', 'one card back to normal: the button is no longer pressed');
    await click('#wide-all');
    ok(wideCount() === 7 && allPressed() === 'true' && $('#wide-combat').getAttribute('aria-pressed') === 'true', 'pressed with some cards wide: all of them are');
    await click('#wide-all');
    ok(wideCount() === 0 && allPressed() === 'false' && status() === 'All cards are back to normal width.', 'pressed again: all back to normal: ' + status());
    await click('#wide-all'); await click('#reset-layout');
    ok(wideCount() === 0 && allPressed() === 'false' && $('#card-combat-body').hidden && /all closed, normal width/.test(status()), 'Reset order: normal width, Combat closed: ' + status());
    await click('#edit-layout');
    ok($('#wide-all').hidden, 'hidden again when Edit layout is off');

    // ---------------- Export and import ----------------
    WASD.resetCharacter(); await tick();
    location.hash = '#/card/identity'; await tick(150);
    ok(/Race\s*Human/.test($('#card-view-body').textContent) && /Subrace\s*None/.test($('#card-view-body').textContent), 'Identity shows race and subrace separately');
    let blob = null; let fileName = '';
    const realCreate = URL.createObjectURL; const realClick = HTMLAnchorElement.prototype.click;
    URL.createObjectURL = (b) => { blob = b; return 'blob:test'; };
    HTMLAnchorElement.prototype.click = function () { fileName = this.download; };
    try { await click('#export-character'); } finally { URL.createObjectURL = realCreate; HTMLAnchorElement.prototype.click = realClick; }
    const saidExport = status(); // read before the file: reading it can be slow here, and the status line clears after 6 seconds
    const exported = JSON.parse(await blob.text());
    ok(fileName === 'Kira.json' && exported.character.identity.name === 'Kira' && /Exported Kira as Kira\.json/.test(saidExport), 'export: ' + fileName + ': ' + saidExport);
    ok(Array.isArray(exported.history) && exported.format === 2, 'export includes the level history');
    // Imports happen on the Characters page and ADD characters (nothing is replaced).
    location.hash = '#/characters'; await tick(150);
    const count = () => WASD.listCharacters().length;
    const importText = async (text) => {
      const before = count();
      const dt = new DataTransfer(); dt.items.add(new File([text], 'x.json', { type: 'application/json' }));
      const input = $('#characters-import'); input.files = dt.files;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      // Reading a file is asynchronous: wait for an error or a new character (up to 3 s).
      for (let i = 0; i < 30 && !$('#characters-import-error') && count() === before; i++) await tick(100);
      await tick(120); // the status line is announced after a short delay
    };
    const clearErr = () => { const e = $('#characters-import-error'); if (e) e.remove(); };
    await importText('not json');
    ok(/not valid JSON/.test($('#characters-import-error').textContent) && document.activeElement.id === 'characters-import', 'bad file: error shown, focus on the file field');
    const evil = JSON.parse(JSON.stringify(exported)); evil.character.identity.name = '<img src=x onerror=alert(1)>';
    clearErr(); await importText(JSON.stringify(evil));
    ok(/not allowed/.test($('#characters-import-error').textContent) && count() === 1, 'HTML in a file is rejected');
    const wrong = JSON.parse(JSON.stringify(exported)); wrong.character.combat.hp.current = 99;
    clearErr(); await importText(JSON.stringify(wrong));
    ok(/impossible numbers/.test($('#characters-import-error').textContent), 'impossible HP rejected');
    // A good file with a saved level 3 in its history.
    const good = JSON.parse(JSON.stringify(exported)); good.character.identity.name = 'Kiri'; good.character.combat.hp.current = 20;
    const lvl3 = JSON.parse(JSON.stringify(exported.character)); lvl3.identity.level = 3; lvl3.identity.name = 'Kiri';
    good.history = [{ level: 3, savedAt: '2026-11-01', raw: lvl3 }];
    clearErr(); await importText(JSON.stringify(good));
    ok(count() === 2 && WASD.raw.identity.name === 'Kiri' && hp().current === 20 && /Imported Kiri, a level 4 Human Rogue\. HP 20 of 31/.test(status()), 'imported and opened, Kira kept: ' + status());
    ok(WASD.getHistory().map((h) => h.level).join() === '3' && location.hash === '#/', 'level history came with it; back on the hub');
    // Export all characters as one backup, then import the backup: both come back, as new entries.
    location.hash = '#/characters'; await tick(150);
    URL.createObjectURL = (b) => { blob = b; return 'blob:test'; };
    HTMLAnchorElement.prototype.click = function () { fileName = this.download; };
    try { await click('#export-all'); } finally { URL.createObjectURL = realCreate; HTMLAnchorElement.prototype.click = realClick; }
    const backup = JSON.parse(await blob.text());
    ok(/^heroes-ledger-backup-\d{4}-\d\d-\d\d\.json$/.test(fileName) && backup.characters.length === 2 && backup.characters[1].history.length === 1, 'backup of 2 characters with history: ' + fileName);
    await importText(JSON.stringify(backup));
    ok(count() === 4 && /Imported 2 characters: Kira, Kiri\. Now showing Kira/.test(status()), 'backup import adds both: ' + status());
    // Delete from the Characters page
    location.hash = '#/characters'; await tick(150);
    const first = WASD.listCharacters()[0];
    await click('#char-delete-' + first.id); await click('#confirm-yes'); await tick(150);
    ok(count() === 3 && /Deleted Kira\. 3 characters left/.test(status()), 'delete: ' + status());

    // ---------- Edit details ----------
    WASD.resetCharacter(); await tick();
    location.hash = '#/card/identity'; await tick(150);
    await click('#edit-details');
    ok($('#wizard-dialog').open && $('#detail-name').value === 'Kira' && $('label[for="detail-backstory"]'), 'Edit details opens with the current values, every field labelled');
    const setField = (id, v) => { const el = $(id); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); };
    setField('#detail-name', 'Kira Swift'); setField('#detail-experience', 'lots');
    await click('#wizard-next');
    ok(/whole number from 0 to 355,000/.test($('#wizard-error').textContent) && document.activeElement.id === 'detail-experience', 'experience must be a number');
    setField('#detail-experience', '3000'); setField('#detail-backstory', 'Ran from <the guild>.');
    await click('#wizard-next');
    ok(/leave out the characters/.test($('#wizard-error').textContent) && document.activeElement.id === 'detail-backstory', '< > are refused');
    setField('#detail-backstory', 'She said "never again" and left the guild.'); setField('#detail-flaw', 'Trusts no one.');
    await click('#wizard-next'); await tick(150);
    ok(WASD.raw.identity.name === 'Kira Swift' && WASD.raw.identity.experience === 3000 && WASD.raw.traits.flaw === 'Trusts no one.' && /"never again"/.test(WASD.raw.backstory), 'details saved');
    ok($('#char-name').textContent === 'Kira Swift' && /Details saved for Kira Swift/.test(status()) && document.activeElement.id === 'edit-details', 'header updated, announced, focus back');
    // A backstory with quotation marks still exports and imports.
    const quoted = { app: "Hero's Ledger", format: 2, character: JSON.parse(JSON.stringify(WASD.raw)), history: [] };
    ok(!WASD.checkImport(JSON.stringify(quoted)).error, 'quotation marks are allowed in an imported file');

    // ---------- Fighting Style (2014: Fighter 1, Paladin 2, Ranger 2, Champion 10 a second one) ----------
    // Ranger 2 (Human): Dex 15+1 = 16 (+3), proficiency +2: longbow +5 to hit, +7 with Archery.
    const ranger = make('Ranger', 'Human'); ranger.identity.level = 2;
    const bow = (r) => WASD.rules.derive(r).combat.attacks.find((a) => a.range).toHit;
    ok(bow(ranger) === 5, 'Ranger 2 longbow +5 without a style: ' + bow(ranger));
    ranger.choices = { fightingStyles: ['Archery'] };
    ok(bow(ranger) === 7, 'Archery: longbow +7');
    ranger.identity.level = 1;
    ok(WASD.rules.derive(ranger).fightingStyle === null && bow(ranger) === 5, 'Ranger 1 has no Fighting Style yet, so Archery is not counted');
    const paladin = make('Paladin', 'Human'); paladin.identity.level = 2; paladin.choices = { fightingStyles: ['Archery', 'Made up'] };
    ok(WASD.rules.derive(paladin).fightingStyle.chosen.length === 0, 'a Paladin cannot take Archery, and unknown names are ignored');
    const champ = make('Fighter', 'Human'); champ.identity.level = 10; champ.identity.subclass = 'Champion'; champ.choices = { fightingStyles: ['Defense', 'Defense', 'Protection'] };
    let fsx = WASD.rules.derive(champ).fightingStyle;
    ok(fsx.allowed === 2 && fsx.chosen.map((x) => x.name).join() === 'Defense,Protection', 'Champion 10: two styles, no duplicates');
    champ.identity.level = 9;
    ok(WASD.rules.derive(champ).fightingStyle.allowed === 1 && WASD.rules.derive(champ).fightingStyle.chosen.length === 1, 'Champion 9: one style');

    // The picker. Human Fighter in chain mail: AC 16, 17 with Defense.
    WASD.addCharacter(make('Fighter', 'Human')); await tick();
    location.hash = '#/card/features'; await tick(150);
    ok($('#fighting-style-0') && $('label[for="fighting-style-0"]').textContent === 'Fighting Style' && !$('#fighting-style-1') && /No Fighting Style chosen yet/.test($('#view-card').textContent), 'one labelled Fighting Style picker, none chosen');
    $('#fighting-style-set-0').focus(); await click('#fighting-style-set-0');
    ok(/Choose a Fighting Style first/.test(status()) && document.activeElement.id === 'fighting-style-0', 'Set with nothing chosen: told, focus on the list');
    const choose = (v) => { const el = $('#fighting-style-0'); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); };
    choose('Defense'); $('#fighting-style-set-0').focus(); await click('#fighting-style-set-0');
    ok(WASD.character.combat.armorClass === 17 && WASD.raw.choices.fightingStyles.join() === 'Defense' && /^Fighting Style: Defense\. AC is now 17\.$/.test(status()), 'Defense: AC 17, announced: ' + status());
    ok(/Defense\s*Added to your numbers/.test($('#view-card').textContent) && $('#fighting-style-0').value === 'Defense' && document.activeElement.id === 'fighting-style-set-0', 'shown with a text tag, focus kept');
    choose('Protection'); await click('#fighting-style-set-0');
    ok(WASD.character.combat.armorClass === 16 && /Remember to use it/.test(status()) && /Reminder: apply it yourself/.test($('#view-card').textContent), 'Protection replaces Defense: AC 16, shown as a reminder');

    // ---------- Shield: +2 AC while wielded (2014). A Monk loses Unarmored Defense and Movement with one. ----------
    location.hash = '#/card/equipment'; await tick(150);
    ok(!!$('#shield-add') && /Add a shield \(\+2 AC\)/.test($('#shield-add').textContent), 'Add a shield button on the Items tab');
    $('#shield-add').focus(); await click('#shield-add');
    ok(!$('#shield-add') && $('#equip-shield') && $('#equip-shield').getAttribute('aria-pressed') === 'false' && document.activeElement.id === 'equip-shield' && /Shield added/.test(status()), 'shield added unequipped, focus on its Equip button');
    await click('#equip-shield');
    ok(WASD.character.combat.armorClass === 18 && WASD.character.combat.armorName === 'Chain mail and shield' && /Shield equipped\. Armor Class 18/.test(status()), 'chain mail 16 + shield 2 = AC 18: ' + status());
    // Monk 2 (Human): Dex 16 (+3), Wis 15 (+2). Unarmored Defense 15, speed 30 + 10 = 40.
    // With a shield: 10 + Dex 3 = 13, + shield 2 = 15, and speed back to 30.
    const monk = make('Monk', 'Human'); monk.identity.level = 2;
    let mc = WASD.rules.derive(monk).combat;
    ok(mc.armorClass === 15 && mc.speed === 40, `Monk 2: AC 15, speed 40 (got ${mc.armorClass}, ${mc.speed})`);
    monk.equipment.items.push({ id: 'shield', name: 'Shield', kind: 'shield', qty: 1, equipped: true, modifiers: [{ stat: 'ac', value: 2 }] });
    mc = WASD.rules.derive(monk).combat;
    ok(mc.armorClass === 15 && mc.speed === 30 && mc.armorName === 'Shield', `Monk with a shield: 13 + 2 = AC 15, speed 30 (got ${mc.armorClass}, ${mc.speed})`);
    // Barbarian (Human): Dex 14 (+2), Con 15 (+2): Unarmored Defense 14, still works with a shield: 16.
    const barb = make('Barbarian', 'Human');
    barb.equipment.items.push({ id: 'shield', name: 'Shield', kind: 'shield', qty: 1, equipped: true, modifiers: [{ stat: 'ac', value: 2 }] });
    ok(WASD.rules.derive(barb).combat.armorClass === 16, 'Barbarian keeps Unarmored Defense with a shield: AC 16');

    // Features open and close: the names show, the text opens; kept open across redraws; Show all and Hide all text.
    WASD.addCharacter(make('Fighter', 'Human')); await tick();
    location.hash = '#/card/features'; await tick(150);
    const feats = () => [...document.querySelectorAll('#view-card details.feature')];
    const shown = (d) => d.querySelector('.feature__text').checkVisibility();
    const n = WASD.character.features.length;
    ok(n > 1 && feats().length === n && feats().every((d) => !d.open && !shown(d)), `${n} features, all closed: their text isn’t shown: ` + JSON.stringify(feats().map((d) => [d.open, shown(d)])));
    ok(feats().every((d) => d.querySelector('summary').id) && new Set(feats().map((d) => d.querySelector('summary').id)).size === n
      && feats()[0].querySelector('summary').textContent.includes(WASD.character.features[0].name), 'each name is a summary with its own id (so focus comes back to it after a redraw)');
    const sid = feats()[0].querySelector('summary').id;
    $('#' + sid).focus(); $('#' + sid).click(); await tick(120);
    ok($('#' + sid).parentElement.open && shown($('#' + sid).parentElement), 'pressing a name opens its text');
    WASD.refresh(); await tick(120);
    ok($('#' + sid).parentElement.open && feats().filter((d) => d.open).length === 1 && document.activeElement.id === sid, 'still open after a redraw, the others closed, focus on it');
    $('#features-open-all').focus(); await click('#features-open-all');
    ok(feats().every((d) => d.open && shown(d)) && new RegExp(`^All ${n} features open`).test(status()), 'Show all text opens every one: ' + status());
    WASD.refresh(); await tick(120);
    ok(feats().every((d) => d.open) && document.activeElement.id === 'features-open-all', 'and they stay open after a redraw');
    $('#features-close-all').focus(); await click('#features-close-all');
    ok(feats().every((d) => !d.open) && /^All features closed/.test(status()) && document.activeElement.id === 'features-close-all', 'Hide all text closes them, focus stays on the button: ' + status());
    $('#' + sid).click(); await tick(120);
    WASD.addCharacter(make('Fighter', 'Human')); await tick(150);
    ok(feats().length === n && feats().every((d) => !d.open), 'another character starts with every feature closed');
    WASD.resetCharacter(); WASD.hub.resetOrder(); location.hash = '#/'; await tick(150);
  } catch (e) { log('EXCEPTION', e.stack); }
  const pre = document.createElement('pre'); pre.id = 'test-out'; pre.textContent = out.join('\n'); document.body.appendChild(pre);
})();
