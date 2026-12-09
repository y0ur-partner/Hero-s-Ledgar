// Items suite: magic items and items with their own numbers. Bonuses, attunement, charges, extra damage,
// editing, and hit points that follow Constitution. The items are made up for the tests.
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
const card = () => flat($('#view-card'));
const error = () => ($('#wizard-error').hidden ? '' : $('#wizard-error').textContent);
const next = () => click('#wizard-next');
const go = async (hash) => { location.hash = hash; await tick(150); };
const focusId = () => document.activeElement.id;
const C = () => WASD.character.combat;
const atk = (id) => C().attacks.find((a) => a.id === id);
const item = (id) => WASD.raw.equipment.items.find((i) => i.id === id);
const res = (id) => C().resources.find((x) => x.id === id);
/** "1d8+4 slashing, 1d6+0 cold" */
const dmg = (a) => a.damage.map((p) => `${p.dice}+${p.bonus} ${p.type}`).join(', ');
const build = (className) => {
  const f = { charName: 'Tess', className, race: 'Human' };
  Object.entries(WASD.classData[className].suggested).forEach(([k, v]) => { f['score-' + k] = String(v); });
  return WASD.newCharacter.build(f);
};

async function magicWeapon() {
  // Human Fighter 1: Str 16 (+3), Dex 14 (+2), Con 15 (+2), proficiency +2, chain mail AC 16, HP 10 + 2 = 12.
  WASD.addCharacter(build('Fighter')); await go('#/card/equipment');
  ok(C().hp.max === 12 && C().armorClass === 16 && atk('longsword').toHit === 5 && dmg(atk('longsword')) === '1d8+3 slashing', 'the start: HP 12, AC 16, longsword +5, 1d8+3');
  await click('#item-new');
  ok(/Choose the item/.test(heading()) && !/of 2/.test(heading()) && $('#wizard-next').textContent.trim() === 'Add item', 'an ordinary item is one step: ' + heading());
  await put('#weaponId', 'longsword'); await click('#itemMagic');
  ok(/Step 1 of 2/.test(heading()) && $('#itemMagic').checked && focusId() === 'itemMagic' && $('#wizard-next').textContent.trim() !== 'Add item', 'checking “magic” adds a step, and the button says so: ' + heading() + ', ' + $('#wizard-next').textContent.trim());
  await next();
  ok($('#itemName').value === 'Longsword' && /Magic bonus to hit and damage/.test(body()), 'its name starts as Longsword');
  await put('#itemName', ''); await next(); ok(/Enter the item’s name/.test(error()) && focusId() === 'itemName', 'it needs a name');
  await put('#itemName', 'Frost <b>'); await next(); ok(/Leave out/.test(error()), 'no < or >');
  await put('#itemName', 'Frosty'); await put('#plus', '1'); await put('#extraDice', '1d7'); await next(); ok(/dice like 2d6/.test(error()) && focusId() === 'extraDice', 'extra dice are checked');
  await put('#extraDice', '1d6'); await put('#extraType', 'cold'); await click('#attunement');
  await put('#chargesMax', '0'); await next(); ok(/1 to 99/.test(error()) && focusId() === 'chargesMax', 'charges are checked');
  await put('#chargesMax', '3'); await put('#itemText', 'It is cold.\nVery cold.'); await put('#itemWeight', '3');
  await click('#bonus-add'); ok(focusId() === 'bonus1-stat', 'Add a bonus moves focus to it'); await put('#bonus1-value', ''); await next(); ok(/whole number/.test(error()) && focusId() === 'bonus1-value', 'a bonus needs a number');
  await put('#bonus1-stat', 'initiative'); await put('#bonus1-value', '2'); await next();
  ok(status() === 'Frosty added to your items. Press Equip to use it, and Attune for its magic.' && focusId() === 'item-new', 'added: ' + status());
  ok(item('frosty').srd === 'longsword' && item('frosty').attuned === false && !item('frosty').equipped && !atk('frosty') && !res('item-frosty'), 'not equipped, not attuned: no attack, no charges');
  ok(/Frosty.*\+1 to hit, \+1 damage, \+2 initiative, \+1d6 cold damage, 3 charges, requires attunement/.test(card()) && !!$('#equip-frosty') && $('#attune-frosty').getAttribute('aria-pressed') === 'false' && $('#attune-frosty').getAttribute('aria-label') === 'Attuned: Frosty', 'the row says what it does: ' + card().slice(0, 400));
  ok(/About Frosty/.test(card()) && $('.item-about p').textContent === 'It is cold.\nVery cold.', 'its text is under “About Frosty”');

  await click('#equip-frosty');
  ok(/^Frosty equipped\. Armor Class 16, Speed 30 feet\. Its magic needs attunement: press Attune\.$/.test(status()), 'equipped: ' + status());
  ok(atk('frosty').toHit === 5 && dmg(atk('frosty')) === '1d8+3 slashing' && C().initiative === 2, 'without attunement it is an ordinary longsword');
  await click('#attune-frosty');
  ok(/^Attuned to Frosty\. 1 of 3 attuned\.$/.test(status()) && $('#attune-frosty').getAttribute('aria-pressed') === 'true' && focusId() !== 'body', 'attuned: ' + status());
  ok(atk('frosty').toHit === 6 && dmg(atk('frosty')) === '1d8+4 slashing, 1d6+0 cold' && dmg(atk('frosty-2h')) === '1d10+4 slashing, 1d6+0 cold' && C().initiative === 4, 'now +6, 1d8+4 and 1d6 cold, 1d10+4 with two hands, initiative +4');
  ok(atk('longsword').toHit === 5 && dmg(atk('longsword')) === '1d8+3 slashing', 'the other longsword stays +5, 1d8+3');
}

async function charges() {
  await go('#/card/combat');
  ok(res('item-frosty').max === 3 && res('item-frosty').recharge === 'long' && /Frosty/.test(card()) && /3 of 3 charges/.test(card()), 'the charges are on the Combat card: ' + (card().match(/Frosty.{0,80}/g) || []).join(' | '));
  await put('#res-amount-item-frosty', '2'); await click('#res-spend-item-frosty');
  ok(res('item-frosty').left === 1, 'two used: ' + status());
  await go('#/card/equipment'); await click('#edit-item-frosty'); await put('#chargesMax', '1'); await next();
  ok(res('item-frosty').max === 1 && res('item-frosty').left === 0, 'fewer charges than were used: none left, not below zero');
  await click('#edit-item-frosty'); await put('#chargesMax', '5'); await put('#chargesRest', 'none'); await next();
  WASD.updateCharacter((raw) => { WASD.combat.setUsed(raw, 'item-frosty', 4); }); await tick();
  await go('#/card/combat'); await click('#long-rest'); if ($('#confirm-dialog') && $('#confirm-dialog').open) await click('#confirm-yes');
  await tick(150);
  ok(res('item-frosty').left === 1, 'charges that don’t come back stay used after a long rest: ' + status());
  await go('#/card/equipment');
}

async function worn() {
  // A ring that gives +1 AC, +1 to saving throws and sets Constitution to 19 (+4 instead of +2: 2 more HP per level).
  const save = (k) => WASD.character.abilities.find((a) => a.key === k).save;
  const [str, wis] = [save('str'), save('wis')];
  await click('#item-new'); await click('#itemKind-accessory');
  ok(!!$('#gearName') && !$('#weaponId') && /Step 1 of 2/.test(heading()), 'a worn item has a name and a second step');
  await put('#gearName', 'Ring of Tests'); await next();
  ok(/Bonuses/.test(body()) && !$('#plus') && !$('#extraDice') && !$('#itemName'), 'no weapon fields, and the name is not asked twice');
  await click('#bonus-add'); await click('#bonus-add'); await put('#bonus2-stat', 'save'); await click('#bonus-add'); await put('#bonus3-stat', 'set-con');
  ok(/The new score/.test(body()), 'a score that becomes a number asks for the new score');
  await put('#bonus3-value', '31'); await next(); ok(/1 to 30/.test(error()), 'up to 30'); await put('#bonus3-value', '19'); await next();
  ok(/Ring of Tests added.*Press Equip to use it\.$/.test(status()), status());
  WASD.updateCharacter((raw) => { raw.combat.hp.current = 12; }); await tick();
  await click('#equip-ring-of-tests');
  ok(/^Ring of Tests equipped\. Armor Class 17, Speed 30 feet, Max HP 14, Constitution 19\.$/.test(status()), 'equipping says what changed: ' + status());
  ok(C().hp.max === 14 && C().hp.current === 12 && WASD.raw.combat.hp.max === 12 && save('str') === str + 1 && save('wis') === wis + 1, 'HP 12 of 14 (the saved maximum stays 12), saving throws +1');
  // The Combat card heals to the new maximum, and taking the ring off lowers current HP.
  WASD.updateCharacter((raw) => { raw.combat.hp.current = 14; }); await tick(); await click('#equip-ring-of-tests');
  ok(C().hp.max === 12 && C().hp.current === 12 && WASD.raw.combat.hp.current === 12 && /Max HP 12, Constitution 15\.$/.test(status()), 'taken off: HP 12 of 12. ' + status());
  await click('#equip-ring-of-tests');
  // Level Up with the ring on: d10 average 6 + 4 = 10, so 14 + 10 = 24. Without it: 12 + 6 + 2 = 20.
  await go('#/'); await click('#level-up-btn');
  for (let i = 0; i < 4 && !$('#hp-method-average'); i++) await next();
  await click('#hp-method-average'); ok(/14 → 24/.test(body()), 'Level Up: 14 to 24: ' + body().slice(0, 200));
  for (let i = 0; i < 8 && $('#wizard-dialog').open; i++) await next();
  await tick(150);
  ok(WASD.character.identity.level === 2 && C().hp.max === 24 && WASD.raw.combat.hp.max === 20, `level 2: HP ${C().hp.max}, saved ${WASD.raw.combat.hp.max}`);
  await go('#/card/equipment'); await click('#equip-ring-of-tests'); ok(C().hp.max === 20, 'the ring off: 20, as if it was never there'); await click('#equip-ring-of-tests');

  // Three attuned at most.
  for (const n of ['One', 'Two', 'Three']) WASD.updateCharacter((raw) => { const x = WASD.items.give(raw, { name: n, kind: 'accessory', attunement: true, modifiers: [{ stat: 'ac', value: 1 }] }); x.equipped = true; });
  await tick(); const ac = C().armorClass;
  await click('#attune-one'); await click('#attune-two'); ok(C().armorClass === ac + 2 && /Attuned to 3 of 3 magic items/.test(card()) && /Armor Class 19. 3 of 3 attuned/.test(status()), 'three attuned: ' + status());
  await click('#attune-three'); ok(/3 items at most/.test(status()) && C().armorClass === ac + 2 && item('three').attuned === false, 'a fourth is refused: ' + status());
  await click('#attune-one'); await click('#attune-three'); ok(C().armorClass === ac + 2 && item('three').attuned === true, 'after ending one there is room');
  for (const n of ['one', 'two', 'three']) WASD.updateCharacter((raw) => WASD.items.take(raw, n));
  await tick();
}

async function ownNumbers() {
  // A weapon that isn't in the SRD tables: simple melee, 1d10 force, finesse, thrown 30/90, versatile 2d6.
  await click('#item-new'); await put('#weaponId', 'own');
  ok(/You enter its numbers on the next step/.test(body()) && !$('#itemMagic') && /Step 1 of 3/.test(heading()), heading()); await next();
  await next(); ok(/dice like 1d8/.test(error()) && focusId() === 'w-dice', 'a weapon needs dice');
  await put('#w-cat', 'simple'); await put('#w-dice', '1d10'); await put('#w-type', 'force');
  await click('#w-prop-finesse'); await click('#w-prop-thrown'); ok(!!$('#w-range') && focusId() === 'w-prop-thrown', 'thrown asks for the range');
  await next(); ok(/range like 20\/60/.test(error()) && focusId() === 'w-range', 'and it is needed');
  await put('#w-range', '30/90'); await click('#w-prop-versatile'); await put('#w-versatile', '2d6'); await next();
  ok($('#itemName').value === '', 'its own weapon has no name yet'); await put('#itemName', 'Boomblade'); await next(); await click('#equip-boomblade');
  const b = atk('boomblade');
  ok(b.toHit === 5 && dmg(b) === '1d10+3 force' && /reach 5 ft or thrown 30\/90 ft/.test(b.range) && dmg(atk('boomblade-2h')) === '2d6+3 force', `+5 (Str is better than Dex), ${dmg(b)}, ${b.range}`);
  await click('#edit-item-boomblade'); ok(/Step 1 of 2: The weapon’s numbers/.test(heading()) && $('#w-dice').value === '1d10' && $('#w-prop-finesse').checked && $('#w-prop-thrown').checked, 'Edit shows its numbers');
  await put('#w-kind', 'ranged'); await put('#w-dice', '1d12'); await click('#w-prop-versatile'); await next(); await next();
  ok(atk('boomblade').toHit === 5 && dmg(atk('boomblade')) === '1d12+3 force' && !atk('boomblade-2h') && atk('boomblade').ranged, 'changed: ' + dmg(atk('boomblade')) + ', ' + status());

  // Armor that isn't in the tables: medium, 15 + Dex (2 at most) = 17. Needs Strength 18: speed 20.
  await click('#item-new'); await click('#itemKind-armor'); await put('#armorId', 'own'); await next(); await put('#a-base', '9'); await next(); ok(/10 to 25/.test(error()), 'AC 10 to 25');
  await put('#a-cat', 'medium'); await put('#a-base', '15'); await put('#a-str', '18'); await click('#a-stealth'); await next(); await put('#itemName', 'Test plate'); await put('#plus', '2'); await next();
  await click('#equip-ring-of-tests'); await click('#equip-test-plate');
  ok(C().armorClass === 19 && C().speed === 20 && /Chain mail unequipped/.test(status()) && WASD.character.skills.find((s) => s.name === 'Stealth').disadvantage === 'Test plate', 'worn: AC 15 + 2 + 2 = 19, speed 20, Stealth at a disadvantage: ' + status());
  // A +1 shield: +3, or +2 while a magic one isn't attuned.
  await click('#item-new'); await click('#itemKind-armor'); await put('#armorId', 'shield'); await click('#itemMagic'); await next();
  await put('#itemName', 'Door'); await put('#plus', '1'); await click('#attunement'); await next(); await click('#equip-door');
  ok(C().armorClass === 21, 'a +1 shield without attunement is a shield: +2'); await click('#attune-door'); ok(C().armorClass === 22, 'attuned: +3');
  await click('#edit-item-door'); ok($('#plus').value === '1' && !$('#bonus1-stat'), 'Edit shows +1, not the shield’s own 2'); await put('#plus', '0'); await next(); ok(C().armorClass === 21 && /Armor Class 21/.test(status()), 'without the bonus: ' + status());
}

async function gearAndEdits() {
  await click('#item-new'); await click('#itemKind-gear'); await put('#gearName', 'Odd Stone'); await click('#itemMagic'); await next();
  ok(!$('#bonus-add') && /has no bonuses/.test(body()), 'gear has no bonuses, and the form says why'); await put('#chargesMax', '2'); await put('#itemText', 'It hums.'); await next();
  ok(res('item-odd-stone').max === 2, 'gear with charges has a counter without being equipped');
  await click('#edit-item-odd-stone'); ok($('#itemName').value === 'Odd Stone' && $('#gearQty').value === '1', 'Edit: name and number'); await put('#itemName', 'Odder Stone'); await put('#gearQty', '2'); await next();
  ok(item('odd-stone').name === 'Odder Stone' && item('odd-stone').qty === 2 && /^Odder Stone saved\.$/.test(status()) && focusId() === 'edit-item-odd-stone', 'renamed, and focus is back on Edit: ' + status());
  await click('#remove-odd-stone'); await click('#confirm-yes'); await tick(100); ok(!item('odd-stone') && !res('item-odd-stone'), 'removed with its counter');

  // Renaming an SRD weapon keeps its rules: the character's own longsword.
  await click('#equip-door'); // two hands need the shield off
  await click('#edit-item-longsword'); ok($('#plus').value === '0', 'the starting longsword has no bonus'); await put('#itemName', 'Old Faithful'); await put('#plus', '3'); await next();
  ok(atk('longsword').name === 'Old Faithful' && atk('longsword').toHit === 8 && dmg(atk('longsword-2h')) === '1d10+6 slashing', 'renamed and +3: still versatile, +8');

  // The same item twice gets its own id.
  WASD.updateCharacter((raw) => { WASD.items.give(raw, { name: 'Twin', kind: 'weapon', base: 'dagger' }); WASD.items.give(raw, { name: 'Twin', kind: 'weapon', base: 'dagger' }); });
  ok(!!item('twin') && !!item('twin-2') && WASD.raw.combat.attacks.filter((a) => /^twin/.test(a.id)).length === 2, 'two of the same name stay apart');

  // Modifiers tab.
  const tabs = [...document.querySelectorAll('#view-card [role=tab]')]; const tab = tabs.find((t) => /Modifiers/.test(t.textContent)); tab.click(); await tick();
  ok(/this weapon only/.test(card()) && /Constitution 19/.test(card()) && /Not equipped/.test(card()), 'the Modifiers tab: a weapon’s bonus is for that weapon only');
  tabs[0].click(); await tick();

  // A file with such items survives export and import, and an odd one does no harm.
  const file = JSON.stringify({ app: "Hero's Ledger", format: 2, character: WASD.raw, history: [] });
  const back = WASD.checkImport(file);
  ok(!back.error, 'the character file can be imported again: ' + (back.error || 'yes'));
}

async function undoKeepsMax() {
  // Undo after the maximum changed (Level Up adds to the saved maximum): only current HP goes back.
  await go('#/card/combat');
  const max = WASD.raw.combat.hp.max;
  WASD.updateCharacter((raw) => { raw.combat.hp.current = max; }); await tick();
  await put('#hp-amount', '3'); await click('#hp-damage');
  WASD.updateCharacter((raw) => { raw.combat.hp.max += 8; }); await tick();
  await click('#hp-undo');
  ok(WASD.raw.combat.hp.max === max + 8 && WASD.raw.combat.hp.current === max, `Undo after a new maximum keeps it: ${WASD.raw.combat.hp.current} of ${WASD.raw.combat.hp.max}`);
  await go('#/card/equipment');
}

async function older() {
  // Items saved before attunement was tracked (no `attuned`) keep working. Kira's ring of protection: +1 AC and saves.
  const raw = JSON.parse(JSON.stringify(WASD.raw));
  raw.equipment.items = [{ id: 'old-ring', name: 'Old ring', kind: 'accessory', qty: 1, equipped: true, attunement: true, modifiers: [{ stat: 'ac', value: 1 }] }];
  raw.combat.attacks = [];
  const d = WASD.rules.derive(raw);
  ok(d.combat.armorClass === 13 && d.equipment.attuned === 1, 'an older ring counts as attuned: AC 10 + 2 + 1');
  raw.equipment.items[0].charges = { max: 'x' }; raw.equipment.items[0].modifiers = [{ stat: 'ac', value: 'x' }, { stat: 'nonsense', value: 1 }];
  ok(WASD.rules.derive(raw).combat.armorClass === 12, 'damaged numbers count as nothing');
}

(async () => {
  try {
    WASD.resetCharacter(); WASD.hub.resetOrder(); await tick();
    await magicWeapon();
    await charges();
    await worn();
    await ownNumbers();
    await gearAndEdits();
    await undoKeepsMax();
    await older();
  } catch (e) { log('EXCEPTION', e && e.stack); }
  const pre = document.createElement('pre'); pre.id = 'test-out'; pre.textContent = out.join('\n'); document.body.appendChild(pre);
})();
