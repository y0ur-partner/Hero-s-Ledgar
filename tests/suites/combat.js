// Combat suite: hub, HP damage/heal/temp/limits, attack rolls, equipment and tabs, coins, dice roller, Delete character.
const out = [];
const log = (...a) => out.push(a.join(' '));
const ok = (cond, msg) => log(cond ? 'PASS' : 'FAIL', msg);
window.addEventListener('error', (e) => log('JSERROR', e.message, e.filename + ':' + e.lineno));
const $ = (s) => document.querySelector(s);
const click = (sel) => { const el = $(sel); if (!el) { log('FAIL missing', sel); return; } el.click(); };
const tick = (ms) => new Promise((r) => setTimeout(r, ms || 80));
const status = () => $('#status').textContent;
const setVal = (sel, v) => { $(sel).value = v; $(sel).dispatchEvent(new Event('input', { bubbles: true })); };
(async () => {
  try {
    WASD.resetCharacter(); WASD.hub.resetOrder();
    await tick();
    ok(document.querySelectorAll('.card').length === 7, '7 cards on hub');
    ok(document.querySelectorAll('.card__toggle[aria-expanded=true]').length === 0 && $('#card-combat-body').hidden, 'every card closed by default, Combat too');
    await click('#card-combat-toggle');
    const sum = $('#card-combat-toggle .card__summary').textContent;
    ok(sum.includes('Initiative +3') && sum.includes('Speed 30 ft') && sum.includes('Proficiency +2'), 'Hub summary: ' + sum);
    ok(WASD.character.combat.armorClass === 15, 'AC 15');
    ok($('#header-stats').textContent.includes('Level 4'), 'header shows level 4');

    click('#hp-damage'); await tick(120);
    ok(WASD.raw.combat.hp.current === 26, 'damage 1 -> 26 (got ' + WASD.raw.combat.hp.current + ')');
    ok(/took 1 damage\. HP 26 of 31/.test(status()), 'announce: ' + status());
    ok(document.activeElement.id === 'hp-damage', 'focus stays on Damage button');
    setVal('#hp-amount', '30');
    click('#hp-damage'); await tick(120);
    ok(WASD.raw.combat.hp.current === 0, 'HP floors at 0');
    ok(!!$('.hp-state--down'), 'down state shown at 0 HP: ' + ($('.hp-state--down') || {}).textContent);
    ok(/down at 0 HP/.test(status()), 'announce down: ' + status());
    setVal('#hp-amount', '100');
    click('#hp-heal'); await tick(120);
    ok(WASD.raw.combat.hp.current === 31, 'HP caps at max 31');
    click('#hp-heal'); await tick(120);
    ok(/already at full/.test(status()), 'full HP message: ' + status());
    setVal('#hp-amount', 'abc');
    click('#hp-heal'); await tick(120);
    ok(!!$('#hp-error') && $('#hp-amount').getAttribute('aria-invalid') === 'true', 'invalid amount shows error');
    ok(document.activeElement.id === 'hp-amount', 'focus moves to the bad field');
    setVal('#hp-amount', '1');
    setVal('#temp-hp', '5');
    click('#temp-set'); await tick(120);
    ok(WASD.raw.combat.hp.temp === 5, 'temp HP set');
    setVal('#hp-amount', '8');
    click('#hp-damage'); await tick(120);
    ok(WASD.raw.combat.hp.temp === 0 && WASD.raw.combat.hp.current === 28, 'temp absorbed first (temp ' + WASD.raw.combat.hp.temp + ', hp ' + WASD.raw.combat.hp.current + ')');
    click('#hp-minus'); await tick(120);
    ok(WASD.raw.combat.hp.current === 27, 'quick -1');

    click('#roll-hit-shortsword'); await tick(120);
    ok(WASD.lastRoll && /to hit/.test(WASD.lastRoll.title) && /to hit$/.test(WASD.lastRoll.total), 'roll to hit: ' + JSON.stringify(WASD.lastRoll));
    ok(/to hit: rolled/.test(status()), 'announce hit: ' + status());
    click('#roll-dmg-shortsword'); await tick(120);
    ok(/piercing$/.test(WASD.lastRoll.total), 'damage keeps type: ' + WASD.lastRoll.total);
    ok(!$('#roll-hit-sneak') && !!$('#roll-dmg-sneak'), 'Sneak Attack has damage but no to-hit button');
    ok(WASD.character.combat.attacks[2].damage[0].dice === '2d6', 'sneak 2d6 at L4');
    // A natural 20 must say how 2014 crits work (roll the damage dice twice).
    const realRoll = WASD.dice.roll;
    WASD.dice.roll = (n) => Array(n).fill(20);
    try { click('#roll-hit-shortsword'); await tick(120); } finally { WASD.dice.roll = realRoll; }
    ok(/critical hit/.test(WASD.lastRoll.note) && /damage dice twice/.test(WASD.lastRoll.note), 'nat 20 note: ' + WASD.lastRoll.note);
    // 2014 crits (SRD 5.1 "Critical Hits"): roll ALL the attack's damage dice twice, Sneak Attack too, add modifiers once.
    // Every die is forced to roll 1, so the expected totals are exact.
    ok($('#crit-toggle').getAttribute('aria-pressed') === 'true', 'nat 20 turns Critical hit on');
    const ones = async (fn) => {
      crypto.getRandomValues = (b) => { b.fill(0); return b; }; // every die rolls 1
      try { await fn(); } finally { delete crypto.getRandomValues; }
    };
    await ones(async () => { click('#roll-dmg-shortsword'); await tick(120); });
    // Shortsword 1d6+3 -> crit 2d6+3 = 1+1+3 = 5
    ok(WASD.lastRoll.lines[0] === '2d6 piercing: rolled 1, 1, +3 = 5' && WASD.lastRoll.total === '5 piercing', 'crit shortsword 2d6+3 = 5: ' + WASD.lastRoll.lines[0]);
    ok(/critical hit/.test(WASD.lastRoll.title) && /dice rolled twice, bonus added once/.test(WASD.lastRoll.note), 'crit damage labelled: ' + WASD.lastRoll.title);
    ok(/^Shortsword critical damage: rolled 1 and 1, \+3, total 5 piercing\.$/.test(status()), 'announce crit damage, dice and bonus apart: ' + status());
    await ones(async () => { click('#roll-dmg-sneak'); await tick(120); });
    ok(WASD.lastRoll.lines[0].startsWith('4d6 ') && /= 4$/.test(WASD.lastRoll.lines[0]), 'crit Sneak Attack 2d6 -> 4d6 = 4: ' + WASD.lastRoll.lines[0]);
    WASD.dice.roll = (n) => Array(n).fill(10);
    try { click('#roll-hit-shortsword'); await tick(120); } finally { WASD.dice.roll = realRoll; }
    ok($('#crit-toggle').getAttribute('aria-pressed') === 'false', 'a normal roll to hit turns Critical hit off');
    await ones(async () => { click('#roll-dmg-shortsword'); await tick(120); });
    ok(WASD.lastRoll.lines[0] === '1d6 piercing: rolled 1, +3 = 4' && !/critical/.test(WASD.lastRoll.title), 'normal damage 1d6+3 = 4: ' + WASD.lastRoll.lines[0]);
    ok(/^Shortsword damage: rolled 1, \+3, total 4 piercing\.$/.test(status()), 'damage announced like to-hit (rolled, bonus, total): ' + status());
    // Earlier rolls: the ones before the last, newest first, in a labelled box that scrolls and takes focus.
    const hist = () => [...document.querySelectorAll('.roll-history li strong')].map((x) => x.textContent);
    ok(WASD.rollHistory().length === 7 && hist().length === 6 && hist()[0] === 'Shortsword: roll to hit' && hist()[1].startsWith('Sneak Attack') && hist()[5] === 'Shortsword: roll to hit',
      'Earlier rolls: the 6 before the last one, newest first: ' + hist().join(' | '));
    ok(/: 5 piercing/.test(document.querySelectorAll('.roll-history li')[2].textContent) && /2d6 piercing: rolled 1, 1, \+3 = 5/.test(document.querySelectorAll('.roll-history li')[2].textContent),
      'each shows its total and dice: ' + document.querySelectorAll('.roll-history li')[2].textContent.replace(/\s+/g, ' '));
    const box = () => $('.roll-history');
    ok(box().getAttribute('tabindex') === '0' && box().getAttribute('role') === 'region' && $('#' + box().getAttribute('aria-labelledby')).textContent === 'Earlier rolls',
      'a labelled region that takes focus, so the arrow keys scroll it');
    for (let i = 0; i < 5; i++) { click('#roll-dmg-shortsword'); await tick(60); }
    ok(WASD.rollHistory().length === 10 && hist().length === 9, 'ten rolls at most: the last one and 9 earlier');
    ok(getComputedStyle(box()).overflowY === 'auto' && box().scrollHeight > box().clientHeight, 'nine earlier rolls scroll inside the box');
    document.dispatchEvent(new Event('wasd:character-replaced')); await tick();
    ok(!WASD.lastRoll && !WASD.rollHistory().length, 'another character starts with no rolls');
    WASD.refresh(); await tick();
    $('#crit-toggle').focus(); click('#crit-toggle'); await tick(120);
    ok($('#crit-toggle').getAttribute('aria-pressed') === 'true' && /Critical hit on/.test(status()), 'toggle on by hand, announced: ' + status());
    ok(document.activeElement.id === 'crit-toggle', 'focus stays on Critical hit');
    click('#crit-toggle'); await tick(120);
    ok($('#crit-toggle').getAttribute('aria-pressed') === 'false' && /Critical hit off/.test(status()), 'toggle off: ' + status());

    location.hash = '#/card/equipment'; await tick(150);
    ok(!$('#view-card').hidden, 'equipment page shown');
    ok(document.querySelectorAll('#card-list li').length === 0, 'hub list emptied on card page');
    click('#equip-ring'); await tick(120);
    ok(WASD.character.combat.armorClass === 16, 'ring equipped -> AC 16');
    ok($('#equip-ring').textContent.trim() === 'Equipped' && $('#equip-ring').getAttribute('aria-pressed') === 'true', 'equipped button reads "Equipped": ' + $('#equip-ring').textContent.trim());
    ok(/Ring of Protection equipped.*Armor Class 16/.test(status()), 'announce: ' + status());
    const save = (k) => WASD.character.abilities.find((a) => a.key === k).save;
    ok(save('dex') === 6 && save('str') === 1, `2014 ring: +1 to every saving throw (Dex +6, Str +1; got ${save('dex')}, ${save('str')})`);
    ok(/requires attunement/.test($('#equip-panel-items').textContent), 'ring shows "requires attunement"');
    ok(document.activeElement.id === 'equip-ring', 'focus kept on equip button');
    click('#equip-studded'); await tick(120);
    ok($('#equip-studded').textContent.trim() === 'Equip' && $('#equip-studded').getAttribute('aria-pressed') === 'false', 'unequipped button reads "Equip": ' + $('#equip-studded').textContent.trim());
    ok($('#equip-studded').getAttribute('aria-label') === 'Equipped: Studded leather', 'screen-reader name stays the same');
    ok(WASD.character.combat.armorClass === 14, 'armor off, ring on -> 14 (got ' + WASD.character.combat.armorClass + ')');
    click('#equip-shortsword'); await tick(120);
    ok(!WASD.character.combat.attacks.some((a) => a.id === 'shortsword'), 'unequipped sword hides its attack');
    click('#equip-studded'); await tick(100); click('#equip-ring'); await tick(100); click('#equip-shortsword'); await tick(150);
    ok(WASD.character.combat.armorClass === 15, 'back to AC 15');

    const tabs = [...document.querySelectorAll('[role=tab]')];
    ok(tabs.length === 3 && tabs[0].getAttribute('aria-selected') === 'true', '3 tabs, first selected');
    tabs[0].focus();
    tabs[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    ok(document.activeElement === tabs[1] && tabs[1].getAttribute('aria-selected') === 'true' && !document.getElementById(tabs[1].getAttribute('aria-controls')).hidden, 'ArrowRight moves tab and panel');
    tabs[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    ok(document.activeElement === tabs[2], 'End goes to last tab');
    click('#use-arrows'); await tick(120);
    ok(WASD.raw.equipment.items.find((i) => i.id === 'arrows').qty === 19, 'use arrow -> 19');
    // Arrows count one at a time, and the screen always shows the saved number.
    const arrows = () => WASD.raw.equipment.items.find((i) => i.id === 'arrows').qty;
    const shown = () => ($('#use-arrows').closest('li').querySelector('.tag') || {}).textContent;
    for (let i = 0; i < 3; i++) { click('#use-arrows'); await tick(80); }
    ok(arrows() === 16 && shown() === '×16', `three more uses -> 16 (data ${arrows()}, screen ${shown()})`);
    click('#add-arrows'); await tick(80);
    ok(arrows() === 17 && shown() === '×17' && /Arrows: added one\. 17 now/.test(status()), `add one -> 17 (data ${arrows()}, screen ${shown()}): ${status()}`);
    click('#use-arrows'); await tick(80);
    ok(/Arrows: used one\. 16 left/.test(status()), 'announce use: ' + status());
    // Down to the last arrow: never a negative count, and a clear message at 0.
    WASD.updateCharacter((r) => { r.equipment.items.find((i) => i.id === 'arrows').qty = 1; }); await tick(80);
    click('#use-arrows'); await tick(80);
    ok(arrows() === 0 && shown() === '×0' && /Arrows: used one\. 0 left/.test(status()), `last arrow -> 0: ${status()}`);
    click('#use-arrows'); await tick(80);
    ok(arrows() === 0 && /No Arrows left/.test(status()), 'at 0: ' + status());
    click('#add-arrows'); await tick(80);
    WASD.updateCharacter((r) => { r.equipment.items.find((i) => i.id === 'arrows').qty = 19; }); await tick(80);
    ok($('[role=tab][aria-selected=true]').textContent.startsWith('Currency'), 'stays on Currency tab after redraw');
    click('#coin-plus-gp'); await tick(100);
    ok(WASD.raw.equipment.coins.gp === 16, 'gold +1');
    for (let i = 0; i < 3; i++) click('#coin-minus-cp');
    ok(WASD.raw.equipment.coins.cp === 0, 'copper cannot go negative');
    // Any amount at once, for coins and for items you have several of.
    const put = (sel, v) => { const el = $(sel); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); };
    const coinsNow = () => WASD.raw.equipment.coins;
    ok($('#coin-pick').value === 'gp' && $('label[for="coin-pick"]') && $('label[for="coin-amount"]') && $('label[for="item-amount"]'), 'amount forms are labelled, gold comes first');
    put('#coin-amount', '250'); $('#coin-bulk-add').focus(); click('#coin-bulk-add'); await tick(100);
    ok(coinsNow().gp === 266 && /^Gold: added 250\. 266 now\.$/.test(status()) && $('#coin-amount').value === '' && document.activeElement.id === 'coin-bulk-add', 'add 250 gold: ' + status());
    put('#coin-amount', '66'); click('#coin-bulk-less'); await tick(100);
    ok(coinsNow().gp === 200 && /^Gold: spent 66\. 200 left\.$/.test(status()), 'spend 66: ' + status());
    put('#coin-amount', '201'); click('#coin-bulk-less'); await tick(100);
    ok(coinsNow().gp === 200 && /you only have 200/.test(status()) && document.activeElement.id === 'coin-amount' && $('#coin-amount').getAttribute('aria-describedby') === 'coin-amount-error' && $('#coin-amount').value === '201', 'more than you have: nothing spent, ' + status());
    for (const bad of ['', '0', '-5', '1.5', '1000000']) { put('#coin-amount', bad); click('#coin-bulk-add'); await tick(60); ok(coinsNow().gp === 200 && /whole number from 1 to 999,999/.test(status()), `"${bad}" is refused`); }
    put('#coin-amount', '999999'); click('#coin-bulk-add'); await tick(60);
    ok(coinsNow().gp === 200 && /the most you can have is 999,999/.test(status()), 'over the limit: ' + status());
    put('#coin-pick', 'sp'); const sp = coinsNow().sp; put('#coin-amount', '30'); click('#coin-bulk-add'); await tick(100);
    ok(coinsNow().sp === sp + 30 && coinsNow().gp === 200 && $('#coin-pick').value === 'sp' && !$('#coin-amount-error'), 'another coin: silver, which stays chosen, and the error is gone');
    put('#item-pick', 'arrows'); put('#item-amount', '40'); click('#item-bulk-add'); await tick(100);
    ok(arrows() === 59 && shown() === '×59' && /^Arrows: added 40\. 59 now\.$/.test(status()), 'add 40 arrows: ' + status());
    put('#item-amount', '59'); click('#item-bulk-less'); await tick(100);
    ok(arrows() === 0 && /^Arrows: used 59\. 0 left\.$/.test(status()), 'a consumable can go to 0: ' + status());
    WASD.updateCharacter((r) => { r.equipment.items.find((i) => i.id === 'arrows').qty = 19; r.equipment.items.find((i) => i.name === 'Crowbar').qty = 3; }); await tick(80);
    const crowbar = () => WASD.raw.equipment.items.find((i) => i.name === 'Crowbar');
    put('#item-pick', crowbar().id); put('#item-amount', '3'); click('#item-bulk-less'); await tick(100);
    ok(crowbar().qty === 3 && /press Remove on the Items tab/.test(status()), 'gear you have several of is in the list, but is not used up: ' + status());
    put('#item-amount', '2'); click('#item-bulk-less'); await tick(100);
    ok(crowbar().qty === 1 && /1 left/.test(status()) && $('#item-pick').value === 'arrows', 'down to 1: ' + status());
    ok($('#coin-bulk-less').getAttribute('aria-label') === 'Spend coins' && $('#item-bulk-less').getAttribute('aria-label') === 'Use items', 'the buttons say what they change');
    WASD.updateCharacter((r) => { r.equipment.coins.gp = 16; r.equipment.coins.sp = sp; }); await tick(80);

    location.hash = '#/card/features'; await tick(150);
    const ft = [...document.querySelectorAll('[role=tab]')].map((t) => t.textContent);
    ok(ft.join('|') === 'Features|Feats|Backstory', 'features tabs: ' + ft.join('|'));
    for (const id of ['abilities', 'spellcasting', 'identity', 'combat']) {
      location.hash = '#/card/' + id; await tick(100);
      ok($('#card-view-body').innerHTML.length > 50, 'card page renders: ' + id);
    }
    location.hash = '#/card/skills'; await tick(100);
    click('#skills-filter'); await tick(100);
    ok(document.querySelectorAll('.skill-row').length === 6, 'proficient-only shows 6 skills (got ' + document.querySelectorAll('.skill-row').length + ')');

    location.hash = '#/'; await tick(100);
    click('#roll-btn'); await tick(100);
    ok($('#roll-dialog').open && document.activeElement.dataset.sides === '20', 'roll dialog open, focus on d20');
    $('#roll-mod').value = '3';
    $('[data-sides="20"]').click(); await tick(150);
    const total = Number($('#roll-total').textContent);
    ok(total >= 4 && total <= 23, 'd20+3 in range: ' + total + ' | ' + $('#roll-detail').textContent);
    ok(/Total/.test($('#roll-result').textContent), 'live region text: ' + $('#roll-result').textContent);
    $('#roll-count').value = '2';
    $('[data-sides="6"]').click(); await tick(150);
    ok(/2d6\+3: rolled \d, \d/.test($('#roll-detail').textContent), 'two dice listed: ' + $('#roll-detail').textContent);
    // The roll history: every roll of this page so far, newest first, with its time.
    const rollsNow = () => [...document.querySelectorAll('#roll-history li')].map((x) => x.textContent.replace(/\s+/g, ' ').trim());
    ok(/^Dice roller: 2d6\+3: \d+ .*rolled \d, \d, modifier \+3$/.test(rollsNow()[0]) && rollsNow().length === WASD.rollLog.list().length, 'the dice roller is in the history: ' + rollsNow()[0]);
    ok($('#roll-log').getAttribute('tabindex') === '0' && $('#' + $('#roll-log').getAttribute('aria-labelledby')).textContent === 'Roll history', 'a labelled box that takes focus');
    $('#roll-count').value = '0';
    $('[data-sides="100"]').click(); await tick(100);
    ok(!$('#roll-error').hidden, 'bad count shows error');
    const tied = (sel) => $(sel).getAttribute('aria-invalid') === 'true' && $(sel).getAttribute('aria-describedby') === 'roll-error';
    const free = (sel) => !$(sel).hasAttribute('aria-invalid') && !$(sel).hasAttribute('aria-describedby');
    ok($('#roll-error').getAttribute('role') === 'alert' && /from 1 to 20/.test($('#roll-error').textContent), 'the error is announced: ' + $('#roll-error').textContent);
    ok(tied('#roll-count') && free('#roll-mod') && document.activeElement.id === 'roll-count', 'it is tied to Number of dice only, with the focus there');
    $('#roll-count').value = '1'; $('#roll-mod').value = '100'; await click('[data-sides="6"]');
    ok(tied('#roll-mod') && free('#roll-count') && document.activeElement.id === 'roll-mod' && /from -99 to 99/.test($('#roll-error').textContent), 'a bad modifier: tied to Modifier only');
    $('#roll-mod').value = '0'; await click('[data-sides="6"]');
    ok($('#roll-error').hidden && free('#roll-count') && free('#roll-mod'), 'a good roll clears the error from both fields');
    $('#roll-dialog').dispatchEvent(new Event('cancel', { cancelable: true })); await tick(100);
    ok(!$('#roll-dialog').open && document.activeElement.id === 'roll-btn', 'Escape closes, focus returns to Roll');
    location.hash = '#/card/abilities'; await tick(100); click('#save-dex'); await tick(100);
    location.hash = '#/card/combat'; await tick(100); click('#roll-hit-shortsword'); await tick(100);
    WASD.updateCharacter((r) => { r.combat.hp.current = 0; }); await tick(100); click('#death-roll'); await tick(100);
    click('#roll-btn'); await tick(100);
    ok(/^Death save: \d+, /.test(rollsNow()[0]) && /^Shortsword: roll to hit: \d+ to hit/.test(rollsNow()[1]) && /^Dexterity saving throw: \d+ .*d20 rolled/.test(rollsNow()[2]), 'death saves, attacks and saves are kept: ' + rollsNow().slice(0, 3).join(' | '));
    const kept = JSON.parse(localStorage.getItem('wasd.rolls.v1'));
    ok(kept.rolls.length === WASD.rollLog.list().length && kept.id === WASD.listCharacters().find((c) => c.active).id, 'saved for this character');
    document.dispatchEvent(new Event('wasd:character-replaced'));
    ok(WASD.rollLog.list().length === kept.rolls.length && WASD.rollLog.list()[0].title === 'Death save', 'read back as after a reload');
    for (let i = 0; i < 120; i++) WASD.rollLog.add({ title: `<b>${i}` });
    ok(WASD.rollLog.list().length === 100 && WASD.rollLog.list()[0].title === '<b>119', 'a hundred at most');
    click('#roll-log-clear'); await tick(150);
    ok(!WASD.rollLog.list().length && $('#roll-log').hidden && document.activeElement.id === 'close-roll' && /Roll history cleared/.test($('#roll-result').textContent) && /No rolls yet/.test($('#roll-log-hint').textContent), 'Clear empties it, says so, and focus moves to Close');
    click('#close-roll'); await tick(100);
    WASD.rollLog.add({ title: 'Mine' }); WASD.startPractice(JSON.parse(JSON.stringify(window.KIRA))); await tick(100);
    ok(!WASD.rollLog.list().length, 'practice starts without rolls'); WASD.rollLog.add({ title: 'Practice' }); WASD.endPractice(); await tick(100);
    ok(WASD.rollLog.list().map((r) => r.title).join() === 'Mine', 'practice rolls aren’t saved, yours are still there');
    WASD.updateCharacter((r) => { r.combat.hp.current = r.combat.hp.max; });

    // Delete character (Characters page) uses the confirm dialog: Cancel is focused first and keeps everything.
    location.hash = '#/characters'; await tick(150);
    const del = () => $('[data-action="char-delete"]');
    const delId = del().id;
    click('#' + delId); await tick(100);
    ok($('#confirm-dialog').open && document.activeElement.id === 'confirm-no', 'confirm opens with Cancel focused');
    click('#confirm-no'); await tick(100);
    ok(!$('#confirm-dialog').open && document.activeElement.id === delId && WASD.raw.equipment.coins.gp === 16, 'cancel keeps the character, focus back');
    // Cancel, then reopen straight away: the first dialog's late "close" event must not cancel the new one.
    click('#' + delId); await tick(100); click('#confirm-no'); click('#' + delId); await tick(100);
    ok($('#confirm-dialog').open, 'confirm reopened right after Cancel stays open');
    click('#confirm-no'); await tick(100);
    click('#' + delId); await tick(100); click('#confirm-yes'); await tick(200);
    ok(!WASD.hasCharacter() && WASD.listCharacters().length === 0 && /^Deleted Kira\. No characters left\.$/.test(status()), 'delete: ' + status());
    ok(document.activeElement.id === 'page-view-title', 'focus moves to the page heading when the row is gone');
    ok(WASD.lastRoll === null, 'last roll cleared');
    location.hash = '#/'; await tick(150);
    ok(!$('#start-screen').hidden && !!$('#start-new'), 'no characters: start screen');
  } catch (e) { log('EXCEPTION', e.stack); }
  const pre = document.createElement('pre'); pre.id = 'test-out'; pre.textContent = out.join('\n'); document.body.appendChild(pre);
})();
