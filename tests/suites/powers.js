// Powers suite: class and race powers that are buttons (js/play/powers.js), extra critical dice (Brutal
// Critical, Savage Attacks) and Compact mode. Expected numbers are worked out by hand (2014 rules, SRD 5.1).
const out = [];
const log = (...a) => out.push(a.join(' '));
const ok = (cond, msg) => log(cond ? 'PASS' : 'FAIL', msg + (cond ? '' : ` [status: ${document.querySelector('#status').textContent}]`));
window.addEventListener('error', (e) => log('JSERROR', e.message, e.filename + ':' + e.lineno));
const $ = (s) => document.querySelector(s);
const tick = (ms) => new Promise((r) => setTimeout(r, ms || 80));
const click = async (sel) => { const el = $(sel); if (!el) { log('FAIL missing', sel); return; } el.focus(); el.click(); await tick(); };
const status = () => $('#status').textContent;
const page = () => $('#view-card').textContent.replace(/\s+/g, ' ');
const raw = () => WASD.raw;
const ch = () => WASD.character;
const off = (sel) => !!$(sel) && $(sel).getAttribute('aria-disabled') === 'true';
const res = (id) => ch().combat.resources.find((x) => x.id === id);
const attack = (id) => ch().combat.attacks.find((a) => a.id === id);
const ability = (k) => ch().abilities.find((a) => a.key === k);
const slot = (n) => ch().spellcasting.slots.find((s) => s.level === n);
/** Dice come from this list, over and over. */
const dice = async (seq, fn) => {
  const real = WASD.dice.roll; let i = 0;
  WASD.dice.roll = (count) => Array.from({ length: count }, () => seq[i++ % seq.length]);
  try { await fn(); } finally { WASD.dice.roll = real; }
};
const open = async (card) => { location.hash = `#/card/${card}`; await tick(150); };
/** A character of this class and level (suggested scores), with 100 max HP, on the Combat card. */
async function play(className, level, opts) {
  const o = opts || {};
  const f = { charName: 'Test', className, race: o.race || 'Human', ...(o.fields || {}) };
  Object.entries(WASD.classData[className].suggested).forEach(([k, v]) => { f['score-' + k] = String(v); });
  const r = WASD.newCharacter.build(f);
  r.identity.level = level;
  if (!o.noSub) r.identity.subclass = WASD.classData[className].subclass.name;
  r.combat.hp = { current: o.hp === undefined ? 100 : o.hp, max: 100, temp: 0 };
  if (o.choices) r.choices = o.choices;
  if (o.edit) o.edit(r);
  WASD.addCharacter(r); await tick();
  await open(o.card || 'combat');
}
const damage = async (n) => { const el = $('#hp-amount'); el.value = String(n); el.dispatchEvent(new Event('input', { bubbles: true })); await click('#hp-damage'); };
const longRest = async () => { await click('#long-rest'); await click('#confirm-yes'); await tick(150); };
const finish = async () => { await click('#wizard-next'); await tick(150); };
const setCrit = async (on) => { if (($('#crit-toggle').getAttribute('aria-pressed') === 'true') !== on) await click('#crit-toggle'); };

(async () => {
  try {
    await tick(300);

    // ---------- Brutal Critical and Savage Attacks ----------
    const axe = () => ch().combat.attacks.find((a) => a.name === 'Greataxe');
    await play('Barbarian', 9);
    await setCrit(true);
    // Str 16 (+3). Greataxe 1d12: a critical hit is 2d12, +1 die at 9 = 3d12. All 5s: 15 + 3 = 18.
    await dice([5], () => click(`#roll-dmg-${axe().id}`));
    ok(/3d12 slashing: rolled 5, 5, 5, \+3 = 18/.test(page()) && /Brutal Critical: 1 extra weapon die/.test(status()), 'Barbarian 9 critical hit: 3d12 + 3 = 18, and it says why');
    await setCrit(false);
    await dice([5], () => click(`#roll-dmg-${axe().id}`));
    ok(/1d12 slashing: rolled 5, \+3 = 8/.test(page()) && !/Brutal Critical/.test(status()), 'a normal hit is still 1d12 + 3');
    const critDice = async (level, race) => { await play('Barbarian', level, { race }); await setCrit(true); await dice([1], () => click(`#roll-dmg-${axe().id}`)); await setCrit(false); return (/(\d+d12) slashing/.exec(page()) || [])[1]; };
    ok(await critDice(8) === '2d12', 'level 8: 2d12, no extra die yet');
    ok(await critDice(13) === '4d12', 'level 13: 4d12 (2 extra dice)');
    ok(await critDice(17) === '5d12', 'level 17: 5d12 (3 extra dice)');
    ok(await critDice(1, 'Half-Orc') === '3d12', 'Half-Orc, level 1: 3d12 (Savage Attacks)');
    ok(await critDice(9, 'Half-Orc') === '4d12', 'Half-Orc Barbarian 9: both, 4d12');
    ok(ch().combat.attacks.filter((a) => a.ranged).every((a) => !a.damage[0].critExtra), 'no extra dice on ranged weapons');
    // A greatsword rolls 2d6: critical 4d6, one extra weapon die = 5d6.
    const p = WASD.dice.rollParts([{ dice: '2d6', bonus: 0, type: 'slashing', critExtra: 1 }], { crit: true })[0];
    ok(p.dice === '5d6' && p.rolls.length === 5, 'greatsword: one extra d6, 5d6');

    // ---------- Rage ----------
    await play('Barbarian', 9);
    ok($('#res-use-rage').textContent === 'Start rage' && axe().damage[0].bonus === 3 && ability('str').checkEffects.adv.length === 0, 'before the rage: +3 damage, no advantage');
    await click('#res-use-rage');
    // Level 9: rage damage +3, 4 rages.
    ok(axe().damage[0].bonus === 6 && res('rage').left === 3 && /^Raging: \+3 damage/.test(status()) && /Rage: 3 of 4 left/.test(status()), 'rage: greataxe +6 damage, 3 of 4 rages left');
    ok(ability('str').checkEffects.adv.join() === 'Rage' && ability('str').saveEffects.adv.join() === 'Rage' && ability('dex').checkEffects.adv.length === 0 && axe().effects.adv.length === 0, 'advantage on Strength checks and saves only, not on attacks');
    ok($('#res-use-rage').textContent === 'End rage' && document.activeElement.id === 'res-use-rage' && /Raging:/.test($('.active-powers').textContent), 'button becomes End rage, keeps focus, and the card says you are raging');
    await click('#res-use-rage');
    ok(!ch().combat.raging && axe().damage[0].bonus === 3 && res('rage').left === 3 && status() === 'Rage ended.' && raw().combat.exhaustion !== 1, 'End rage: no second use spent');
    ok(ch().combat.initiativeEffects.adv.join() === 'Feral Instinct', 'level 9: advantage on initiative (Feral Instinct)');

    // Frenzy: one level of exhaustion when it ends.
    await click('#power-frenzy');
    ok(/Raging \(frenzy\)/.test($('.active-powers').textContent) && res('rage').left === 2 && off('#power-frenzy'), 'frenzied rage uses a rage; can’t start another');
    await click('#short-rest');
    ok(ch().combat.exhaustion === 1 && !ch().combat.raging && res('rage').left === 2 && /Rage ended\. The frenzy leaves you with exhaustion level 1/.test(status()), 'a rest ends it: exhaustion 1');

    // Heavy armor: no benefits.
    await play('Barbarian', 1, { noSub: true, edit: (r) => { r.equipment.items.push({ id: 'plate', srd: 'plate', name: 'Plate', qty: 1, kind: 'armor', equipped: true, modifiers: [], armor: { base: 18, addDex: false } }); } });
    await click('#res-use-rage');
    ok(ch().combat.raging && axe().damage[0].bonus === 3 && /no benefits while you wear heavy armor/.test(status()), 'raging in heavy armor: no benefits, and it says so');
    ok(!$('#power-reckless') && !$('#power-frenzy'), 'level 1: no Reckless Attack or Frenzy');

    // Dropping to 0 ends the rage; Undo brings both back.
    await play('Barbarian', 5, { hp: 10 });
    await click('#power-frenzy'); await damage(10);
    ok(ch().combat.hp.current === 0 && !ch().combat.raging && ch().combat.exhaustion === 1 && /Rage ended/.test(status()), '0 HP ends the rage');
    await click('#hp-undo');
    ok(ch().combat.hp.current === 10 && ch().combat.raging && ch().combat.exhaustion === 0, 'Undo: 10 HP, raging again, exhaustion gone');

    // Reckless Attack: advantage on Strength melee attacks.
    await click('#power-reckless');
    ok($('#power-reckless').getAttribute('aria-pressed') === 'true' && axe().effects.adv.join() === 'Reckless Attack', 'Reckless Attack on: advantage with the greataxe');
    await dice([4, 15], () => click(`#roll-hit-${axe().id}`));
    // +3 Str +3 proficiency = 6; 15 + 6 = 21.
    ok(/rolled 15 \(advantage: 4 and 15\), from Reckless Attack, \+6, total 21/.test(status()), 'the roll says why it has advantage');
    await click('#power-reckless');
    ok($('#power-reckless').getAttribute('aria-pressed') === 'false' && axe().effects.adv.length === 0, 'and off again');

    // Mindless Rage (Berserker 6): frightened doesn't count while raging.
    await play('Barbarian', 6, { edit: (r) => { r.combat.conditions = ['frightened']; } });
    ok(axe().effects.dis.join() === 'Frightened', 'frightened: disadvantage');
    await click('#res-use-rage');
    ok(axe().effects.dis.length === 0, 'Mindless Rage: no disadvantage from frightened while raging');

    // Relentless Rage (11): Con +2 +4 = +6 against DC 10, then 15, then 10 after a rest.
    await play('Barbarian', 11, { hp: 5 });
    ok(off('#power-relentlessrage'), 'Relentless Rage: only at 0 HP');
    await click('#res-use-rage'); await damage(5);
    ok(ch().combat.raging && /You can use Relentless Rage now/.test(status()), 'at 0 HP the rage waits for Relentless Rage');
    await dice([4], () => click('#power-relentlessrage'));
    ok(ch().combat.hp.current === 1 && ch().combat.raging && /total 10 against DC 10\. Success/.test(status()), 'roll 4 + 6 = 10: 1 HP, still raging');
    await damage(1);
    await dice([8], () => click('#power-relentlessrage'));
    ok(ch().combat.hp.current === 0 && !ch().combat.raging && /total 14 against DC 15\. Failure/.test(status()), 'second time DC 15: 14 fails, rage over');
    await click('#hp-plus'); await longRest();
    ok(/Constitution save, DC 10/.test(page()), 'after a rest the DC is 10 again');

    // No spells or concentration while raging (a Tiefling's Thaumaturgy).
    await play('Barbarian', 5, { race: 'Tiefling', edit: (r) => { r.spellcasting = { ...(r.spellcasting || {}), concentrating: 'Darkness' }; } });
    await click('#res-use-rage');
    ok(!raw().spellcasting.concentrating && /Concentration on Darkness ends/.test(status()), 'starting a rage ends concentration');
    await open('spellcasting');
    ok(off('#cast-thaumaturgy'), 'no casting while raging');

    // Indomitable Might (18): Strength check totals are at least the Strength score (16).
    await play('Barbarian', 18, { card: 'abilities' });
    await dice([2], () => click('#check-str'));
    ok(/total 16/.test(status()) && /Indomitable Might/.test(status()), 'Strength check 2 + 3 counts as 16');
    await dice([2], () => click('#save-str'));
    ok(!/Indomitable/.test(status()), 'not on saves');

    // Unlimited rages at 20 still start and end.
    await play('Barbarian', 20);
    await click('#res-use-rage');
    ok(ch().combat.raging && /Rage\s*Unlimited/.test(page()) && !raw().combat.resourcesUsed?.rage, 'Barbarian 20: start a rage, nothing is counted');

    // ---------- Healing powers ----------
    await play('Fighter', 5);
    ok(off('#res-use-secondwind') && /You are at full hit points/.test(page()), 'Second Wind at full HP: not wasted, says why');
    await damage(20);
    await dice([7], () => click('#res-use-secondwind'));
    ok(ch().combat.hp.current === 92 && res('secondwind').left === 0 && /rolled 7, \+5, regained 12 HP\. HP 92 of 100/.test(status()), 'Second Wind: 7 + 5 = 12 HP back');
    ok(off('#res-use-secondwind') && document.activeElement.id === 'res-use-secondwind', 'used: button off, focus stays');
    await click('#hp-undo');
    ok(ch().combat.hp.current === 80, 'Undo takes the healing back');
    // Champion 18, Survivor: 5 + Con 2 = 7, only at half HP or less.
    await play('Fighter', 18, { hp: 51 });
    ok(off('#power-survivor'), 'Survivor: not above half');
    await damage(1); await click('#power-survivor');
    ok(ch().combat.hp.current === 57, 'Survivor: 50 + 7 = 57');
    // Open Hand 6, Wholeness of Body: 3 x 6 = 18.
    await play('Monk', 6, { hp: 50 });
    await click('#res-use-wholeness');
    ok(ch().combat.hp.current === 68 && res('wholeness').left === 0, 'Wholeness of Body: +18 HP');
    // Paladin 5: pool 25.
    await play('Paladin', 5, { hp: 90 });
    await click('#power-layself');
    ok($('#layAmount').value === '10' && $('label[for="layAmount"]'), 'Lay on Hands offers the 10 HP you are missing');
    $('#layAmount').value = '11'; $('#layAmount').dispatchEvent(new Event('input', { bubbles: true })); await click('#wizard-next');
    ok(/from 1 to 10/.test($('#wizard-error').textContent), 'no more than that');
    $('#layAmount').value = '4'; $('#layAmount').dispatchEvent(new Event('input', { bubbles: true })); await finish();
    ok(ch().combat.hp.current === 94 && res('layonhands').left === 21 && document.activeElement.id === 'power-layself', 'heal 4: HP 94, pool 21, focus back on the button');

    // ---------- Paladin: Divine Smite and Sacred Weapon ----------
    await play('Paladin', 5); // slots 4, 2
    await setCrit(false); await click('#power-divinesmite');
    await click('#smiteSlot-2'); await click('#smiteFoe-yes');
    await dice([6], finish);
    // 2nd-level slot 3d8, +1d8 fiend = 4d8, all 6s = 24.
    ok(/4d8, total 24 radiant/.test(status()) && slot(2).used === 1, 'smite with a 2nd-level slot on a fiend: 4d8');
    await setCrit(true); await click('#power-divinesmite');
    ok(/doubled/.test($('#wizard-body').textContent), 'critical hit: the dialog says the dice double');
    await dice([1], finish);
    ok(/1st-level slot: 4d8, total 4/.test(status()) && slot(1).used === 1, 'critical smite with a 1st-level slot: 2d8 x 2 = 4d8');
    await setCrit(false);
    // Cha 14 + 1 = 15 (+2): Sacred Weapon +2. Longsword Str 16 (+3), proficiency 3 = +6, then +8.
    const before = attack('longsword').toHit;
    await click('#power-sacredweapon');
    if ($('#wizard-dialog').open) { await click('#sacredId-longsword'); await finish(); }
    ok(before === 6 && attack('longsword').toHit === 8 && res('channel').left === 0 && /Longsword has \+2 to hit/.test(status()), 'Sacred Weapon: longsword +6 becomes +8, Channel Divinity spent');
    ok(ch().combat.attacks.filter((a) => a.toHit !== null && !a.id.startsWith('longsword')).every((a) => !/Sacred/.test(a.note || '')), 'only the chosen weapon');
    ok($('#power-sacredweapon').textContent === 'End' && off('#power-turnunholy'), 'can be ended; Turn the Unholy has nothing left to spend');
    await click('#power-sacredweapon');
    ok(attack('longsword').toHit === 6, 'ended: +6 again');

    // ---------- Spell slots back ----------
    const spend = (map) => (r) => { r.spellcasting.slots = Object.entries(map).map(([level, used]) => ({ level: Number(level), total: 9, used })); };
    await play('Wizard', 5, { edit: spend({ 1: 3, 2: 2, 3: 1 }) }); // half of 5 rounded up = 3
    await click('#res-use-arcanerecovery');
    ok(/up to 3/.test($('#wizard-body').textContent) && $('#slot3').options.length === 2, 'Arcane Recovery, Wizard 5: up to 3 slot levels');
    await click('#wizard-next');
    ok(/Choose at least one slot/.test($('#wizard-error').textContent), 'must choose something');
    $('#slot1').value = '2'; $('#slot1').dispatchEvent(new Event('change', { bubbles: true })); $('#slot2').value = '1'; $('#slot2').dispatchEvent(new Event('change', { bubbles: true }));
    await click('#wizard-next');
    ok(/That is 4 levels of slots\. The most you can get back is 3/.test($('#wizard-error').textContent), '2 x 1st + 2nd = 4: too many');
    $('#slot1').value = '1'; $('#slot1').dispatchEvent(new Event('change', { bubbles: true })); await finish();
    ok(slot(1).used === 2 && slot(2).used === 1 && slot(3).used === 1 && res('arcanerecovery').left === 0, '1st + 2nd = 3: both back, used until a long rest');
    await play('Druid', 4, { edit: spend({ 1: 1 }) });
    ok($('#res-use-naturalrecovery') && !off('#res-use-naturalrecovery'), 'Circle of the Land: Natural Recovery has the same button');

    // ---------- Sorcerer ----------
    await play('Sorcerer', 5, { choices: { metamagic: ['quickened', 'subtle'] } }); // 5 points, slots 4, 3, 2
    ok($('#power-meta-quickened') && $('#power-meta-subtle') && !$('#power-meta-careful'), 'only the Metamagic you chose');
    ok(off('#power-sellslot'), 'points full: can’t turn a slot into points');
    await click('#power-meta-quickened');
    ok(res('sorcery').left === 3 && /Quickened Spell/.test(status()), 'Quickened Spell: 2 points');
    await click('#power-makeslot');
    ok($('#makeLevel-2') && !$('#makeLevel-3'), '3 points: up to a 2nd-level slot');
    await click('#makeLevel-2'); await finish();
    ok(res('sorcery').left === 0 && slot(2).total === 4 && off('#power-makeslot') && ch().spellcasting.maxSpellLevel === 3, 'a 2nd-level slot for 3 points: 4 slots, 0 points');
    await click('#power-sellslot'); await click('#sellLevel-3'); await finish();
    ok(res('sorcery').left === 3 && slot(3).used === 1, 'a 3rd-level slot gives 3 points');
    await longRest();
    ok(slot(2).total === 3 && slot(3).used === 0 && res('sorcery').left === 5, 'long rest: the made slot is gone, everything else back');
    // Sorcerous Restoration (20): a short rest gives 4 points.
    await play('Sorcerer', 20, { edit: (r) => { r.combat.resourcesUsed = { sorcery: 10 }; } });
    await click('#short-rest');
    ok(res('sorcery').left === 14, 'Sorcerer 20: short rest, 10 + 4 = 14 points');

    // ---------- Monk, Bard, Cleric, Warlock ----------
    // Monk 5: Wis 15 (+2), proficiency 3: DC 13.
    await play('Monk', 5);
    await click('#power-stunning');
    ok(res('ki').left === 4 && /Constitution save, DC 13/.test(status()) && /Ki points: 4 of 5 left/.test(status()), 'Stunning Strike: 1 ki, DC 13');
    // Deflect Missiles: 1d10 + Dex 3 + level 5.
    await dice([2], () => click('#power-deflect'));
    ok(/total 10 less damage/.test(status()) && res('ki').left === 4, 'Deflect Missiles: 2 + 8 = 10, free');
    await play('Monk', 18, { edit: (r) => { r.combat.resourcesUsed = { ki: 15 }; } });
    ok(off('#power-emptybody') && !off('#power-quivering'), '3 ki left: Quivering Palm (3) yes, Empty Body (4) no');
    await play('Monk', 18); await click('#power-emptybody');
    ok(ch().combat.conditions.includes('invisible') && res('ki').left === 14 && attack('unarmed').effects.adv.join() === 'Invisible', 'Empty Body: invisible, 4 ki');
    await play('Bard', 5);
    await dice([6], () => click('#power-cuttingwords'));
    ok(res('inspiration').left === 2 && /1d8 rolled 6, total 6 to subtract/.test(status()), 'Cutting Words at 5: a d8, one Bardic Inspiration');
    // Cleric 5: Wis 16 (+3), proficiency 3: DC 14. Preserve Life 25.
    await play('Cleric', 5);
    await click('#power-turnundead');
    ok(res('channel').left === 0 && /DC 14/.test(status()) && /share 25 hit points/.test(page()), 'Turn Undead: DC 14; Preserve Life: 25 HP');
    await play('Cleric', 10);
    await dice([10], () => click('#res-use-intervention'));
    ok(/Your deity answers/.test(status()), 'Divine Intervention at 10: 10 is enough');
    await play('Cleric', 10);
    await dice([11], () => click('#res-use-intervention'));
    ok(/No answer/.test(status()) && res('intervention').left === 0, '11 is not');
    const strike = (l) => { const r = JSON.parse(JSON.stringify(raw())); r.identity.level = l; const a = WASD.rules.derive(r).combat.attacks.find((y) => y.id === 'divine-strike'); return a && a.damage[0].dice; };
    ok(!strike(7) && strike(8) === '1d8' && strike(14) === '2d8', 'Divine Strike: 1d8 at 8, 2d8 at 14');
    // Warlock 5: Cha 16 (+3) + 5 = 8 temporary HP, not added to what is there.
    await play('Warlock', 5);
    await click('#power-blessing'); await click('#power-blessing');
    ok(ch().combat.hp.temp === 8, 'Dark One’s Blessing: 8 temporary HP, they don’t add up');
    await play('Warlock', 20, { edit: (r) => { r.spellcasting.slots = [{ level: 5, total: 4, used: 3 }]; } });
    await click('#res-use-eldritchmaster');
    ok(slot(5).used === 0 && res('eldritchmaster').left === 0, 'Eldritch Master: pact slots back');

    // ---------- Races ----------
    await play('Fighter', 1, { race: 'Half-Orc', hp: 3, noSub: true });
    ok(off('#res-use-relentless'), 'Relentless Endurance: only at 0 HP');
    await damage(3);
    ok(/You can use Relentless Endurance now/.test(status()), 'told about it at 0 HP');
    await click('#res-use-relentless');
    ok(ch().combat.hp.current === 1 && res('relentless').left === 0, '1 HP');
    await play('Fighter', 1, { race: 'Dragonborn', noSub: true, fields: { ancestry: 'red' } });
    await click('#res-use-breath');
    ok(res('breath').left === 0 && /Breath Weapon: \d+ fire damage/.test(status()), 'Breath Weapon rolls its fire damage');

    // ---------- After the roll ----------
    await play('Fighter', 9, { card: 'abilities' });
    await dice([3], () => click('#check-str'));
    ok(!$('#after-indomitable-abilities'), 'Indomitable: not on checks');
    // Wisdom 13 (+1), not proficient.
    await dice([3], () => click('#save-wis'));
    ok($('#after-indomitable-abilities'), 'offered after a save');
    await dice([15], () => click('#after-indomitable-abilities'));
    ok(/Indomitable, use the new roll\. Wisdom saving throw: rolled 15, \+1, total 16/.test(status()) && res('indomitable').left === 0, 'reroll: 16');
    ok(!$('#after-indomitable-abilities') && document.activeElement.id === 'last-check-abilities', 'none left: the button goes, focus moves to the result');
    await play('Warlock', 6, { card: 'abilities' });
    await dice([10], () => click('#save-con')); // Con 15 (+2): 12
    await dice([7], () => click('#after-darkluck-abilities'));
    ok(WASD.lastCheck.total === 19 && res('darkluck').left === 0 && /total 19/.test(status()), 'Dark One’s Own Luck: 12 + 7 = 19');
    await play('Bard', 15, { card: 'skills' });
    await dice([10], () => click('#skill-arcana'));
    const t0 = WASD.lastCheck.total;
    await dice([9], () => click('#after-peerless-skills'));
    ok(WASD.lastCheck.total === t0 + 9 && /d12 rolled 9/.test(status()) && !$('#after-peerless-skills'), 'Peerless Skill: + d12, once per check');
    await play('Rogue', 20, { card: 'skills' });
    await dice([3], () => click('#skill-arcana')); // Int 13 (+1), not proficient
    await click('#after-strokeofluck-skills');
    ok(WASD.lastCheck.total === 20 + ch().skills.find((s) => s.name === 'Arcana').bonus && res('strokeofluck').left === 0, 'Stroke of Luck: the d20 counts as 20');
    await play('Monk', 20, { edit: (r) => { r.combat.resourcesUsed = { ki: 20 }; } });
    WASD.rollCheck('Initiative', 3, {}); await tick();
    ok(ch().combat.initiativeRoll.total === WASD.lastCheck.total, 'initiative kept when the roll also gives ki back');
    ok(res('ki').left === 4 && /Perfect Self/.test(status()), 'Monk 20 rolling initiative with no ki: 4 back');

    // ---------- Compact mode ----------
    location.hash = '#/'; await tick(150);
    const root = document.documentElement;
    for (const t of document.querySelectorAll('.card__toggle[aria-expanded=false]')) t.click();
    await tick(); const h1 = document.body.scrollHeight;
    await click('#settings-btn');
    ok($('#compact-mode') && !$('#compact-mode').checked && $('label[for="compact-mode"]'), 'Settings has Compact mode, off at first');
    await click('#compact-mode');
    ok(root.getAttribute('data-density') === 'compact' && $('#settings-live').textContent === 'Compact mode on.', 'on: applied and announced');
    ok(Object.keys(localStorage).some((k) => { try { return JSON.parse(localStorage[k]).compact === true; } catch (e) { return false; } }), 'saved');
    await click('#close-settings');
    ok(document.body.scrollHeight < h1, `the page is shorter: ${document.body.scrollHeight} px, was ${h1}`);
    ok(getComputedStyle(document.body).fontSize === '16px', 'text keeps its size');
    const at = (sel) => $(sel).getBoundingClientRect();
    ok(at('#char-name').right <= at('#header-stats').left && at('#header-stats').right <= at('#help-link').left && at('#help-link').right <= at('#settings-btn').left && at('#settings-btn').top < at('#header-stats').bottom, 'header on one line: name, stats, Help, Settings');
    ok(document.querySelectorAll('.card__open > a').length > 3 && [...document.querySelectorAll('button, .card__open > a')].filter((b) => b.offsetParent).every((b) => b.getBoundingClientRect().height >= 24), 'every button and card link is at least 24 px tall');
    // Every card puts its lists side by side when it is wide, in the same order, and in one column when narrow.
    const columns = (sel) => { const li = [...$(sel).children]; return li.filter((x) => Math.abs(x.getBoundingClientRect().top - li[0].getBoundingClientRect().top) < 2).length; };
    const body = $('#card-view-body');
    await play('Wizard', 5, { card: 'spellcasting' });
    ok(columns('#card-view-body .spell-list') >= 3 && columns('#card-view-body .item-list') >= 2, `Spellcasting: ${columns('#card-view-body .spell-list')} spells and ${columns('#card-view-body .item-list')} slot levels in a row`);
    const spots = [...document.querySelectorAll('#card-view-body .spell-list')].flatMap((l) => [...l.children]).map((x) => x.getBoundingClientRect());
    ok(spots.every((r, i) => !i || r.top > spots[i - 1].top || (Math.abs(r.top - spots[i - 1].top) < 2 && r.left > spots[i - 1].left)), 'the order on screen is the reading and Tab order');
    for (const id of ['spellcasting', 'equipment', 'features', 'identity', 'combat', 'skills']) {
      await open(id); body.style.width = '288px'; await tick();
      ok(body.scrollWidth <= body.clientWidth, `${id}: fits a 320 px phone`);
      body.style.width = '';
    }
    await open('equipment'); ok(columns('.item-groups') >= 3, 'Equipment: armor, weapons and gear side by side');
    await open('identity'); ok(columns('#card-view-body .pair-list') >= 3, 'Identity: details in columns');
    await open('features'); ok(columns('#card-view-body .tabpanel > .plain-list--spaced') >= 2, 'Features: side by side');
    // Combat: three columns in a wide card, two on a laptop, one when narrow. Same order every time.
    const box = (sel) => $(`#card-view-body ${sel}`).getBoundingClientRect();
    const blocks = ['.combat-health', '.combat-turn', '.combat-conditions', '.combat-rest'];
    const size = async (px) => { body.style.width = px ? `${px}px` : ''; await tick(); };
    await play('Barbarian', 5); await size(1700);
    let [health, turn, conds, rest] = blocks.map(box);
    ok(health.right < turn.left && turn.right < conds.left && Math.abs(conds.left - rest.left) < 2 && rest.top >= conds.bottom && health.top === turn.top, 'wide Combat card: health, then attacks, then conditions with resources and rests below');
    await size(1200);
    [health, turn, conds, rest] = blocks.map(box);
    ok(health.right < turn.left && conds.left === turn.left && conds.top >= turn.bottom && rest.left === health.left && rest.top >= health.bottom && rest.top - health.bottom < 20, 'laptop: two columns, no gap above the resources');
    await size(400);
    ok(blocks.map(box).every((r, i, all) => !i || r.top >= all[i - 1].bottom), 'narrow: one column, attacks before resources and rests');
    root.removeAttribute('data-density'); await size(1700);
    ok(box('.combat-conditions').left === box('.combat-turn').left, 'three columns only in Compact mode');
    root.setAttribute('data-density', 'compact');
    // Spellcasting: numbers, slots and the last roll beside the spells, and still there after scrolling.
    await play('Wizard', 17, { card: 'spellcasting' }); await size(1700);
    await dice([20], () => click('#cast-fire-bolt')); // a critical hit: the longest result
    ok(box('.spell-side').right < box('.spell-main').left && /Fire Bolt/.test($('.spell-side .roll-result').textContent) && document.querySelectorAll('.spell-side .item-row').length === 9, 'wide Spellcasting card: nine slot levels and the last roll beside the spells');
    ok(box('.spell-side').height <= 700, `they fit an 800 px window with the bottom bar: ${Math.round(box('.spell-side').height)} px`);
    ok([...document.querySelectorAll('.spell-side .item-row')].every((r) => r.querySelector('span').getBoundingClientRect().top < r.querySelector('button').getBoundingClientRect().bottom && r.offsetHeight < 50), 'each slot level on one line');
    $('.spell-main').style.minHeight = '3000px'; window.scrollTo(0, 1000); await tick();
    ok(window.scrollY > 900 && (window.innerHeight < 800 || (box('.spell-side').top >= 0 && box('.spell-side').top < 20)), `scrolled ${Math.round(window.scrollY)} px in a ${window.innerHeight} px window: slots and last roll still in view (top ${Math.round(box('.spell-side').top)} px)`);
    $('.spell-main').style.minHeight = ''; window.scrollTo(0, 0);
    await size(1380);
    ok(box('.spell-side').right < box('.spell-main').left && columns('#card-view-body .spell-list') >= 3, 'side by side only when three spells still fit in a row');
    await size(1200);
    ok(box('.spell-main').top >= box('.spell-side').bottom, 'laptop: spells below, as before');
    await size(0);
    // The same on the hub with a full-width card.
    location.hash = '#/'; await tick(150);
    const wide = $('.card[data-card-id="spellcasting"]');
    wide.classList.add('card--wide');
    if (wide.querySelector('.card__toggle').getAttribute('aria-expanded') === 'false') { wide.querySelector('.card__toggle').click(); await tick(); $('.card[data-card-id="spellcasting"]').classList.add('card--wide'); }
    const first = [...$('.card[data-card-id="spellcasting"] .spell-list').children].map((x) => x.getBoundingClientRect().top);
    ok(first.filter((t) => Math.abs(t - first[0]) < 2).length >= 3, 'hub, full-width Spellcasting card: 3 or more in a row');
    await click('#settings-btn'); await click('#compact-mode');
    ok(!root.hasAttribute('data-density') && $('#settings-live').textContent === 'Compact mode off.', 'and off again');
    await click('#close-settings');
    // A power that changes an initiative roll changes the kept total too (Dark One's Own Luck, Warlock 6).
    await play('Warlock', 6, { card: 'abilities' });
    WASD.rollCheck('Initiative', 2, {}); await tick();
    const unaided = ch().combat.initiativeRoll.total;
    await click('#after-darkluck-abilities');
    ok(ch().combat.initiativeRoll.total > unaided && ch().combat.initiativeRoll.total === WASD.lastCheck.total, 'Dark One’s Own Luck raises the kept initiative');
  } catch (e) { log('EXCEPTION', e.stack); }
  const pre = document.createElement('pre'); pre.id = 'test-out'; pre.textContent = out.join('\n'); document.body.appendChild(pre);
})();
