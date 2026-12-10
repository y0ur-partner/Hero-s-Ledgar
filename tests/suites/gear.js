// Gear suite: SRD weapons and armor (2014 rules). Add an item (weapon, armor, other), Remove, weapon
// properties (finesse, versatile, thrown, reach, heavy), weapon proficiency (class, race, subrace),
// Dueling, Great Weapon Fighting, two-weapon fighting, armor Strength, Stealth disadvantage and
// armor proficiency. Expected numbers are worked out by hand.
const out = [];
const log = (...a) => out.push(a.join(' '));
const ok = (cond, msg) => log(cond ? 'PASS' : 'FAIL', msg);
window.addEventListener('error', (e) => log('JSERROR', e.message, e.filename + ':' + e.lineno));
const $ = (s) => document.querySelector(s);
const tick = (ms) => new Promise((r) => setTimeout(r, ms || 80));
const click = async (sel) => { const el = $(sel); if (!el) { log('FAIL missing', sel); return; } el.click(); await tick(); };
const status = () => $('#status').textContent;
const body = () => $('#wizard-body').textContent.replace(/\s+/g, ' ');
const pick = async (sel, v) => { const el = $(sel); el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); await tick(); };
const typeIn = (sel, v) => { const el = $(sel); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); };
const forceSeq = async (seq, fn) => {
  const real = WASD.dice.roll; let i = 0;
  WASD.dice.roll = (count) => Array.from({ length: count }, () => seq[i++ % seq.length]);
  try { await fn(); } finally { WASD.dice.roll = real; }
};
/** A level 1 character with the class's suggested scores (not saved). */
const make = (className, race, extra) => {
  const f = { charName: 'Test', className, race, ...(extra || {}) };
  Object.entries(WASD.classData[className].suggested).forEach(([k, v]) => { f['score-' + k] = String(v); });
  return WASD.newCharacter.build(f);
};
const atk = (ch, id) => ch.combat.attacks.find((a) => a.id === id);
const withItem = (raw, item, attack) => { raw.equipment.items.push(item); if (attack) raw.combat.attacks.push(attack); return raw; };
const srdWeapon = (id, equipped) => {
  const w = WASD.weaponData(id);
  return [{ id, srd: id, name: w.name, kind: 'weapon', qty: 1, equipped: equipped !== false, modifiers: [] },
    { id, itemId: id, srd: id, name: w.name, ability: 'str', damage: [{ dice: w.dice, type: w.type }] }];
};
const srdArmor = (id) => {
  const a = WASD.armorData(id);
  return { id, srd: id, name: a.name, kind: 'armor', qty: 1, equipped: true, armor: a.cat === 'heavy' ? { base: a.base, addDex: false } : { base: a.base, maxDex: a.maxDex }, modifiers: [] };
};
const unequipArmor = (raw) => { raw.equipment.items.forEach((i) => { if (i.armor) i.equipped = false; }); return raw; };

(async () => {
  try {
    WASD.resetCharacter(); WASD.hub.resetOrder(); await tick();

    // ---------- Data ----------
    ok(WASD.WEAPONS.length === 35 && WASD.ARMOR.length === 13, `SRD tables: 35 weapons (no blowgun, net), 12 armors + shield (got ${WASD.WEAPONS.length}, ${WASD.ARMOR.length})`);
    ok(WASD.weaponPropsText(WASD.weaponData('dagger')) === 'Finesse, light, thrown (20/60 ft)' && WASD.weaponPropsText(WASD.weaponData('longsword')) === 'Versatile (1d10)', 'properties in words');
    ok(WASD.armorData('studded', 'Studded leather').id === 'studded-leather' && WASD.weaponData(null, 'light-crossbow').name === 'Light crossbow', 'old ids and names still match');
    // Every class's starting weapon and armor is one it is proficient with.
    const unprof = Object.keys(WASD.classData).filter((c) => {
      const ch = WASD.rules.derive(make(c, 'Human'));
      return ch.combat.attacks.some((a) => /Not proficient/.test(a.note || '')) || ch.combat.armorNotes.some((n) => /Not proficient/.test(n));
    });
    ok(unprof.length === 0, 'every class is proficient with its starting gear: ' + (unprof.join(', ') || 'all'));

    // ---------- Fighter (Human): Str 16 (+3), Dex 14 (+2), proficiency +2. Chain mail. ----------
    let raw = make('Fighter', 'Human');
    let ch = WASD.rules.derive(raw);
    ok(atk(ch, 'longsword').toHit === 5 && atk(ch, 'longsword').damage[0].dice === '1d8' && atk(ch, 'longsword').damage[0].bonus === 3
      && atk(ch, 'longsword-2h').damage[0].dice === '1d10' && atk(ch, 'longsword-2h').damage[0].bonus === 3, 'Longsword +5, 1d8+3, and two hands 1d10+3 (versatile)');
    ok(ch.combat.speed === 30 && ch.skills.find((s) => s.name === 'Stealth').disadvantage === 'Chain mail' && ch.combat.armorNotes.join() === 'Chain mail: disadvantage on Stealth checks.', 'chain mail: Str 16 meets 13 (speed 30), Stealth disadvantage noted');
    // Dueling: +2 damage one-handed, only while it is the only weapon equipped.
    raw.choices = { fightingStyles: ['Dueling'] };
    ch = WASD.rules.derive(raw);
    ok(atk(ch, 'longsword').damage[0].bonus === 5 && atk(ch, 'longsword-2h').damage[0].bonus === 3 && /Dueling \+2 damage/.test(atk(ch, 'longsword').note), 'Dueling: 1d8+5 one-handed, not with two hands');
    withItem(raw, ...srdWeapon('handaxe'));
    ch = WASD.rules.derive(raw);
    ok(atk(ch, 'longsword').damage[0].bonus === 3, 'Dueling stops with a second weapon equipped');
    ok(atk(ch, 'handaxe').range === 'reach 5 ft or thrown 20/60 ft' && atk(ch, 'handaxe').toHit === 5, 'Handaxe: thrown range, Str +5');
    // Shield: no two-handed row for the longsword.
    withItem(raw, { id: 'shield', srd: 'shield', name: 'Shield', kind: 'shield', qty: 1, equipped: true, modifiers: [{ stat: 'ac', value: 2 }] });
    ch = WASD.rules.derive(raw);
    ok(!atk(ch, 'longsword-2h') && ch.combat.armorClass === 18, 'with a shield: AC 18, no two-handed row');

    // Great Weapon Fighting, through the Combat card. Greatsword 2d6+3.
    raw = make('Fighter', 'Human');
    raw.choices = { fightingStyles: ['Great Weapon Fighting'] };
    raw.equipment.items.forEach((i) => { if (i.kind === 'weapon') i.equipped = false; });
    withItem(raw, ...srdWeapon('greatsword'));
    WASD.addCharacter(raw); await tick();
    location.hash = '#/card/combat'; await tick(150);
    ok(/Great Weapon Fighting: rerolls 1s and 2s/.test($('#view-card').textContent) && /Heavy, two-handed/.test($('#view-card').textContent), 'Greatsword row names the style and its properties');
    // Dice: 1 and 6, the 1 is rerolled as a 4: 4 + 6 + 3 = 13.
    await forceSeq([1, 6, 4], () => click('#roll-dmg-greatsword'));
    ok(/^Greatsword damage: rolled 4 and 6, \+3, total 13 slashing\. Great Weapon Fighting rerolled a 1\.$/.test(status()), 'GWF reroll: ' + status());
    ok(/Great Weapon Fighting rerolled 1 \(now 4\)/.test($('#view-card').textContent), 'shown in Last roll');

    // Stealth with chain mail: disadvantage. Fighter Stealth: Dex +2, not proficient.
    location.hash = '#/card/skills'; await tick(150);
    ok(/disadvantage \(Chain mail\)/.test($('#view-card').textContent), 'Stealth says disadvantage (Chain mail) in text');
    await forceSeq([15, 4], () => click('#skill-stealth'));
    ok(/^Stealth check: rolled 4 \(disadvantage: 15 and 4\), from Chain mail, \+2, total 6\.$/.test(status()), 'Stealth rolls with disadvantage: ' + status());
    await click('#roll-mode-skills-advantage');
    await forceSeq([12], () => click('#skill-stealth'));
    ok(/^Stealth check: rolled 12, advantage cancelled by Chain mail, \+2, total 14\.$/.test(status()), 'advantage and disadvantage cancel: ' + status());

    // ---------- Add an item ----------
    location.hash = '#/card/equipment'; await tick(150);
    $('#item-new').focus(); await click('#item-new');
    ok($('#wizard-dialog').open && $('#wizard-kicker').textContent === 'Add an item' && $('#itemKind-weapon').checked && $('label[for="weaponId"]'), 'Add an item opens on Weapon, labelled list');
    ok(document.querySelectorAll('#weaponId optgroup').length === 4 && document.querySelectorAll('#weaponId option').length === 37, 'weapons grouped: simple/martial, melee/ranged, and one with your own numbers');
    await click('#wizard-next');
    ok(/Choose a weapon/.test($('#wizard-error').textContent) && document.activeElement.id === 'weaponId', 'must choose one; focus on the list');
    await pick('#weaponId', 'rapier');
    ok(/1d8 piercing\. Martial melee weapon\. Finesse\. Test is proficient\./.test(body()) && document.activeElement.id === 'weaponId', 'facts and proficiency shown, focus kept: ' + $('#item-facts').textContent);
    await click('#wizard-next'); await tick(150);
    const rapier = WASD.raw.equipment.items.find((i) => i.srd === 'rapier');
    ok(rapier && !rapier.equipped && WASD.raw.combat.attacks.some((a) => a.itemId === rapier.id) && /^Rapier added to your items\. Press Equip to use it\.$/.test(status()) && document.activeElement.id === 'item-new', 'Rapier added unequipped with its attack; focus back');
    await click('#equip-rapier');
    // Rapier: finesse, better of Str +3 / Dex +2 = +3: +5, 1d8+3.
    ok(atk(WASD.character, 'rapier').toHit === 5 && atk(WASD.character, 'rapier').damage[0].bonus === 3, 'equipped Rapier: +5, 1d8+3');

    // Armor: plate. Fighter Str 16 meets 15.
    await click('#item-new');
    await click('#itemKind-armor');
    ok(document.activeElement.id === 'itemKind-armor' && $('#armorId') && document.querySelectorAll('#armorId optgroup').length === 4, 'Armor list: light, medium, heavy, shield');
    await pick('#armorId', 'plate');
    ok(/AC 18\. Needs Strength 15, or your speed drops by 10 feet\. Disadvantage on Stealth checks\. Test is proficient\./.test(body()), 'plate facts: ' + $('#item-facts').textContent);
    await click('#wizard-next'); await tick(150);
    await click('#equip-plate');
    ok(WASD.character.combat.armorClass === 18 && WASD.character.combat.speed === 30 && /Chain mail unequipped/.test(status()), 'plate on: AC 18, chain mail off, speed 30');

    // Other item: validation, then gear and a consumable.
    await click('#item-new'); await click('#itemKind-gear');
    await click('#wizard-next');
    ok(/Enter the item’s name/.test($('#wizard-error').textContent) && document.activeElement.id === 'gearName', 'name required');
    typeIn('#gearName', 'Arrows'); typeIn('#gearQty', '0'); await click('#wizard-next');
    ok(/whole number from 1 to 999/.test($('#wizard-error').textContent) && document.activeElement.id === 'gearQty', 'quantity checked');
    typeIn('#gearQty', '20'); await click('#gearUse-consumable'); await click('#wizard-next'); await tick(150);
    const arrows = WASD.raw.equipment.items.find((i) => i.name === 'Arrows');
    ok(arrows && arrows.consumable && arrows.qty === 20 && /Currency & consumables tab/.test(status()), 'Arrows ×20 added as a consumable');
    await click('#item-new'); await click('#itemKind-gear'); typeIn('#gearName', 'Rope, hempen (50 feet)'); await click('#wizard-next'); await tick(150);
    ok(WASD.raw.equipment.items.some((i) => i.name === 'Rope, hempen (50 feet)' && i.kind === 'gear' && !i.consumable) && /Rope, hempen \(50 feet\)/.test($('#view-card').textContent), 'gear listed');

    // Remove (asks first). Cancel keeps it; Remove takes the item and its attack.
    $('#remove-rapier').focus(); await click('#remove-rapier');
    ok($('#confirm-dialog').open && $('#confirm-title').textContent === 'Remove Rapier?' && /Its attack goes too/.test($('#confirm-message').textContent), 'asks before removing');
    await click('#confirm-no'); await tick(120);
    ok(WASD.raw.equipment.items.some((i) => i.id === 'rapier'), 'Cancel keeps it');
    await click('#remove-rapier'); await click('#confirm-yes'); await tick(150);
    ok(!WASD.raw.equipment.items.some((i) => i.id === 'rapier') && !WASD.raw.combat.attacks.some((a) => a.itemId === 'rapier') && /^Rapier removed\.$/.test(status()) && document.activeElement.id === 'item-new', 'removed with its attack, focus on Add an item');
    await click('#remove-plate'); await click('#confirm-yes'); await tick(150);
    ok(/^Plate armor removed\. Armor Class 12\.$/.test(status()), 'removing worn armor says the new AC (unarmored 10 + Dex 2): ' + status());

    // ---------- Proficiency, Strength and race rules (derive only) ----------
    // Human Wizard: Str 9 (-1). Plate needs 15: speed 30 - 10 = 20, and not proficient with heavy armor.
    raw = unequipArmor(make('Wizard', 'Human'));
    withItem(raw, srdArmor('plate'));
    ch = WASD.rules.derive(raw);
    ok(ch.combat.speed === 20 && ch.combat.armorNotes.some((n) => /needs Strength 15: speed −10 feet/.test(n)) && ch.combat.armorNotes.some((n) => /Not proficient with heavy armor/.test(n) && /can’t cast spells/.test(n)), 'Wizard in plate: speed 20, not proficient');
    withItem(raw, ...srdWeapon('longsword'));
    ch = WASD.rules.derive(raw);
    ok(atk(ch, 'longsword').toHit === -1 && /Not proficient/.test(atk(ch, 'longsword').note), 'Wizard longsword: -1 to hit (no proficiency)');
    // Hill Dwarf Wizard: speed 25, heavy armor doesn't slow; Dwarven Combat Training: battleaxe -1 + 2 = +1.
    raw = unequipArmor(make('Wizard', 'Dwarf'));
    withItem(raw, srdArmor('plate')); withItem(raw, ...srdWeapon('battleaxe'));
    ch = WASD.rules.derive(raw);
    ok(ch.combat.speed === 25 && ch.combat.armorNotes.some((n) => /doesn’t slow you \(Dwarf\)/.test(n)) && atk(ch, 'battleaxe').toHit === 1, 'Dwarf: not slowed by plate, battleaxe +1');
    // High Elf Wizard: Elf Weapon Training, longsword -1 + 2 = +1.
    raw = make('Wizard', 'Elf'); withItem(raw, ...srdWeapon('longsword'));
    ok(atk(WASD.rules.derive(raw), 'longsword').toHit === 1, 'High Elf Wizard: longsword +1 (Elf Weapon Training)');
    // Ranger 2 with Archery: Dex 16 (+3). Dagger is a melee weapon even when thrown: +5. Longbow +7.
    raw = make('Ranger', 'Human'); raw.identity.level = 2; raw.choices = { fightingStyles: ['Archery'] };
    withItem(raw, ...srdWeapon('dagger'));
    ch = WASD.rules.derive(raw);
    ok(atk(ch, 'dagger').toHit === 5 && atk(ch, 'longbow').toHit === 7 && atk(ch, 'longbow').range === '150/600 ft', 'Archery: longbow +7, thrown dagger +5 (not a ranged weapon)');
    // Halfling Fighter: heavy weapon note.
    raw = make('Fighter', 'Halfling'); withItem(raw, ...srdWeapon('greatsword'));
    ok(/disadvantage on attack rolls for a Small creature/.test(atk(WASD.rules.derive(raw), 'greatsword').note), 'Halfling: heavy weapons are noted');

    // ---------- Two-weapon fighting (Kira: Dex +3, proficiency +2, shortsword equipped) ----------
    WASD.resetCharacter(); await tick();
    WASD.updateCharacter((r) => { withItem(r, ...srdWeapon('dagger')); });
    ch = WASD.character;
    ok(atk(ch, 'dagger').toHit === 5 && atk(ch, 'shortsword-off') && atk(ch, 'dagger-off') && atk(ch, 'dagger-off').damage[0].bonus === 0 && /No ability modifier/.test(atk(ch, 'dagger-off').note),
      'two light weapons: off-hand rows, no Dex to damage');
    ok(atk(ch, 'shortsword').damage[0].bonus === 3 && atk(ch, 'shortbow').toHit === 5, 'Kira’s numbers are unchanged: shortsword 1d6+3, shortbow +5');

    // ---------- Optional rule: carrying weight (SRD 5.1) ----------
    // Kira: Str 10, capacity 150 lb; variant: encumbered over 50, heavily over 100.
    // Known weights: studded leather 13 + shortsword 2 + shortbow 2 = 17; 23 coins / 50 = 0.46. Total 17.46 lb.
    WASD.resetCharacter(); await tick();
    location.hash = '#/card/equipment'; await tick(150);
    document.querySelectorAll('[role=tab]')[0].click(); await tick();
    ok($('#load-mode') && $('#load-mode').value === 'off' && $('label[for="load-mode"]').textContent === 'Track weight (optional rule)' && !$('#weight-shortsword'), 'off by default: no weights shown');
    const tw = async (id, v) => { typeIn('#weight-' + id, v); await tick(); };
    $('#load-mode').focus(); typeIn('#load-mode', 'variant'); await tick(150);
    const eq = () => $('#view-card').textContent.replace(/\s+/g, ' ');
    ok(/Carrying 17\.46 lb of 150 lb \(Strength 10 × 15\)/.test(eq()) && /Push, drag or lift up to 300 lb/.test(eq()) && /Encumbered above 50 lb; heavily encumbered above 100 lb/.test(eq())
      && /Now: Not encumbered/.test(eq()) && document.activeElement.id === 'load-mode' && /Weight tracking on \(variant: encumbrance\)\. Carrying 17\.46 lb of 150 lb/.test(status()), 'variant on: 17.46 of 150 lb, announced: ' + status());
    ok($('#weight-shortsword').value === '2' && $('#weight-studded').value === '13' && $('#weight-crowbar').value === '' && /No weight yet for Ring of Protection, Arrows/.test(eq())
      && $('label[for="weight-crowbar"]').textContent.includes('Crowbar'), 'SRD weights filled in; labelled empty fields for the rest');
    await tw('crowbar', '5'); await tw('burglars-pack', '30');
    ok(/Carrying 52\.46 lb/.test(eq()) && /Now: Encumbered: speed −10 feet/.test(eq()) && WASD.character.combat.speed === 20, 'over 50 lb: encumbered, speed 30 - 10 = 20');
    location.hash = '#/card/combat'; await tick(150);
    ok(/Load: Encumbered: speed -10 feet \(included\)/.test($('#view-card').textContent), 'Combat card says why speed dropped');
    location.hash = '#/card/equipment'; await tick(150);
    await tw('burglars-pack', '90');
    ok(/Carrying 112\.46 lb/.test(eq()) && /Heavily encumbered/.test(eq()) && WASD.character.combat.speed === 10, 'over 100 lb: heavily encumbered, speed 10');
    {
      const fx = WASD.character;
      const dis = (e) => e.dis.join();
      ok(['str', 'dex', 'con'].every((k) => { const a = fx.abilities.find((x) => x.key === k); return dis(a.checkEffects) === 'Heavy load' && dis(a.saveEffects) === 'Heavy load'; })
        && ['int', 'wis', 'cha'].every((k) => { const a = fx.abilities.find((x) => x.key === k); return !dis(a.checkEffects) && !dis(a.saveEffects); })
        && dis(atk(fx, 'shortsword').effects) === 'Heavy load', 'heavy load: disadvantage on Str, Dex and Con rolls only');
      ok(/Heavy load/.test(WASD.rollModeHTML('x')), 'and it is listed by the roll choice');
      // Kira (Rogue) in chain mail she isn't proficient with: Strength and Dexterity rolls, not Constitution.
      const r = JSON.parse(JSON.stringify(WASD.raw));
      r.options = { encumbrance: 'off' };
      r.equipment.items.forEach((i) => { if (i.armor) i.equipped = false; });
      r.equipment.items.push({ id: 'chain-mail', srd: 'chain-mail', name: 'Chain mail', qty: 1, kind: 'armor', equipped: true, modifiers: [], armor: { base: 16, addDex: false } });
      const c = WASD.rules.derive(r);
      const ab = (k) => c.abilities.find((x) => x.key === k);
      ok(dis(ab('dex').saveEffects) === 'Not proficient with heavy armor' && dis(ab('str').checkEffects) === 'Not proficient with heavy armor' && !dis(ab('con').saveEffects), 'untrained armor: disadvantage on Str and Dex rolls');
    }
    typeIn('#load-mode', 'capacity'); await tick(150);
    ok(/Within your carrying capacity/.test(eq()) && WASD.character.combat.speed === 30 && !/Encumbered above/.test(eq()), 'carrying capacity only: no speed change');
    await tw('burglars-pack', '200');
    ok(/Over your carrying capacity/.test(eq()), 'over 150 lb: told it is over capacity');
    await tw('burglars-pack', '');
    ok(WASD.raw.equipment.items.find((i) => i.id === 'burglars-pack').weight === undefined && /No weight yet for .*Burglar/.test(eq()), 'clearing a weight removes it');
    typeIn('#load-mode', 'off'); await tick(150);
    ok(!$('#weight-crowbar') && /Weight tracking off/.test(status()), 'off again: weights hidden (kept for next time)');

    // --- Ammunition (SRD 5.1): each attack uses one piece, none left means no attack, recover half after the battle ---
    {
      const gear = (id, name, qty) => ({ id, name, kind: 'gear', qty, consumable: true });
      const raw = make('Fighter', 'Human');
      const [bow, bowAtk] = srdWeapon('longbow');
      withItem(raw, bow, bowAtk);
      ['hand-crossbow', 'sling'].forEach((id) => { const [it, at] = srdWeapon(id); withItem(raw, it, at); });
      const plain = WASD.rules.derive(raw);
      ok(!atk(plain, 'longbow').ammo, 'no consumables: nothing to count ammunition from, no Ammunition choice');
      [gear('arrows', 'Arrows', 3), gear('crossbow-bolts', 'Crossbow bolts', 20), gear('potion', 'Potion of healing', 1)].forEach((g) => raw.equipment.items.push(g));
      const ch = WASD.rules.derive(raw);
      ok(atk(ch, 'longbow').ammo.id === 'arrows' && atk(ch, 'hand-crossbow').ammo.id === 'crossbow-bolts' && atk(ch, 'sling').ammo.id === '',
        'found by name: arrows for the longbow, bolts for the crossbow, nothing yet for the sling');
      ok(atk(ch, 'longbow').ammo.options.length === 3 && !(ch.combat.attacks.find((a) => !a.ranged && a.ammo)), 'every consumable can be chosen; melee weapons have no ammunition');
      WASD.addCharacter(raw); await tick();
      location.hash = '#/card/combat'; await tick(150);
      const sel = $('#ammo-longbow');
      ok(sel && sel.value === 'arrows' && /Ammunition\s*for Longbow/.test($('label[for="ammo-longbow"]').textContent) && /Arrows \(3 left\)/.test(sel.options[sel.selectedIndex].textContent),
        'Combat card: a labelled Ammunition choice on the longbow, Arrows (3 left)');
      await click('#roll-hit-longbow');
      const arrows = () => WASD.raw.equipment.items.find((i) => i.id === 'arrows');
      ok(arrows().qty === 2 && arrows().spent === 1 && /Used 1 of your Arrows: 2 left\./.test(status()) && /Used 1 of your Arrows/.test($('.roll-result').textContent),
        'Roll to hit uses one arrow, said and shown in the last roll: ' + status());
      await click('#roll-hit-longbow'); await click('#roll-hit-longbow');
      const last = $('.roll-result').textContent;
      await click('#roll-hit-longbow');
      ok(arrows().qty === 0 && arrows().spent === 3 && /No Arrows left: Longbow needs ammunition/.test(status()) && $('.roll-result').textContent === last,
        'none left: no roll, and told why: ' + status());
      ok(/Recover 1\s*Arrows\s*\(half of 3 used\)/.test($('#recover-longbow').textContent), 'a Recover button: half of 3, rounded down');
      await click('#recover-longbow');
      ok(arrows().qty === 1 && arrows().spent === undefined && /Arrows: recovered 1 of the 3 used\. 1 now\./.test(status()) && !$('#recover-longbow'), 'recovering adds 1 back: ' + status());
      typeIn('#ammo-longbow', 'none'); await tick(150);
      ok(WASD.raw.combat.attacks.find((a) => a.id === 'longbow').ammo === 'none' && /ammunition not counted/.test(status()), 'Not counted is saved with the attack');
      await click('#roll-hit-longbow');
      ok(arrows().qty === 1 && !/Used 1/.test(status()), 'not counted: rolling uses nothing');
      typeIn('#ammo-sling', 'crossbow-bolts'); await tick(150);
      ok(/Sling uses Crossbow bolts: 20 left/.test(status()), 'any consumable can be chosen: ' + status());
      await click('#roll-hit-sling');
      ok(WASD.raw.equipment.items.find((i) => i.id === 'crossbow-bolts').qty === 19, 'the sling used a bolt');
      location.hash = '#/card/equipment'; await tick(150);
      await click('#equip-tab-money');
      ok($('#recover-item-crossbow-bolts') && /Recover 0/.test($('#recover-item-crossbow-bolts').textContent) && !$('#recover-item-arrows'), 'the Recover button is on the Currency & consumables tab too');
    }
    WASD.resetCharacter(); WASD.hub.resetOrder(); location.hash = '#/'; await tick(150);
  } catch (e) { log('EXCEPTION', e.stack); }
  const pre = document.createElement('pre'); pre.id = 'test-out'; pre.textContent = out.join('\n'); document.body.appendChild(pre);
})();
