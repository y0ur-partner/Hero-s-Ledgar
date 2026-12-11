// Demo suite: one play session from start to finish, with every number checked.
const out = [];
const ok = (c, m) => out.push((c ? 'PASS ' : 'FAIL ') + m);
window.addEventListener('error', (e) => out.push('JSERROR ' + e.message));
const $ = (s) => document.querySelector(s);
const tick = (ms) => new Promise((r) => setTimeout(r, ms || 100));
const click = async (s) => { $(s).click(); await tick(); };
const type = (s, v) => { $(s).value = v; $(s).dispatchEvent(new Event('input', { bubbles: true })); };
const header = () => $('#header-stats').innerText.replace(/\s+/g, ' ').replace('/ of ', '/'); // drop the screen-reader-only "of"
const status = () => $('#status').textContent;
(async () => {
  try {
    // 0 Before you start: no characters, then import demo/kira.json from the start screen (the real Import field).
    WASD.listCharacters().forEach((c) => WASD.deleteCharacter(c.id)); WASD.hub.resetOrder(); location.hash = '#/'; await tick(150);
    ok(!$('#start-screen').hidden && !!$('#start-import'), 'empty: start screen with Import');
    const xhr = new XMLHttpRequest(); xhr.open('GET', '../../demo/kira.json', false); xhr.send();
    const dt = new DataTransfer(); dt.items.add(new File([xhr.responseText], 'kira.json', { type: 'application/json' }));
    $('#start-import').files = dt.files; $('#start-import').dispatchEvent(new Event('input', { bubbles: true }));
    // The message follows the import by 50 ms (WASD.announce), so wait for both.
    for (let i = 0; i < 30 && !(WASD.hasCharacter() && /Imported/.test(status())); i++) await tick(100);
    ok(WASD.hasCharacter() && WASD.raw.identity.name === 'Kira' && /Imported Kira, a level 4 Human Rogue\. HP 27 of 31/.test(status()), 'demo/kira.json imported: ' + status());
    ok(/Level 4/.test(header()) && /27\s*\/\s*31/.test(header()) && /15/.test(header()), 'start: ' + header());
    // 1 Hub
    await click('#edit-layout'); await click('#move-down-combat');
    ok(WASD.hub.getOrder()[1] === 'combat', 'Combat moved down');
    await click('#reset-layout'); await click('#edit-layout');
    ok(WASD.hub.getOrder()[0] === 'combat', 'order reset');
    ok($('#card-combat-body').hidden && /Initiative \+3/.test($('#card-combat-toggle .card__summary').textContent), 'Combat closed, its summary shows initiative');
    // 2 Combat
    await click('#card-combat-toggle');
    ok(!$('#card-combat-body').hidden, 'Combat opened');
    type('#hp-amount', '5'); await click('#hp-damage');
    ok(WASD.raw.combat.hp.current === 22 && status() === 'Kira took 5 damage. HP 22 of 31.', '5 damage: ' + status());
    type('#hp-amount', '10'); await click('#hp-damage');
    ok(WASD.raw.combat.hp.current === 12 && !!$('.hp-state--low') && /Half HP or less/.test($('.hp-state--low').textContent), '10 damage -> 12, "Half HP or less" shown');
    ok(!/bloodied/i.test(document.body.innerText), 'no 2024 "Bloodied" wording on screen');
    type('#hp-amount', '5'); await click('#hp-heal');
    ok(WASD.raw.combat.hp.current === 17 && !$('.hp-state--low'), 'heal 5 -> 17, low-HP label gone');
    await click('#roll-hit-shortsword'); await click('#roll-dmg-shortsword');
    ok(/piercing/.test($('.roll-result').textContent), 'damage shown as piercing');
    // 3 Quick Page + Equipment
    await click('#open-quick-page');
    $('#quick-page').dispatchEvent(new KeyboardEvent('keydown', { key: '5', bubbles: true })); await tick(150);
    ok(location.hash === '#/card/equipment', 'Quick Page key 5 -> Equipment');
    await click('#equip-studded');
    ok(/13/.test(header()) && WASD.character.combat.armorClass === 13, 'armor off -> AC 13');
    await click('#equip-studded');
    ok(WASD.character.combat.armorClass === 15, 'armor on -> AC 15');
    await click('#equip-tab-modifiers');
    ok(/Ring of Protection/.test($('#equip-panel-modifiers').textContent) && /Not equipped/.test($('#equip-panel-modifiers').textContent), 'modifiers tab');
    await click('.back-link');
    // 4 Level Up
    await click('#level-up-btn');
    ok($('#wizard-heading').textContent === 'Step 1 of 4: Hit points', 'level up step 1');
    await click('#hp-method-average');
    ok(/Max HP 31 → 38 \(gain 7\)/.test($('#wizard-body').innerText), 'average 31 -> 38');
    await click('#wizard-next');
    ok(/15 values/.test($('#wizard-body').innerText), '15 changes listed (the unarmed strike’s to hit too)');
    await click('#wizard-next');
    ok(/Uncanny Dodge/.test($('#wizard-body').innerText), 'Uncanny Dodge');
    await click('#wizard-next'); await click('#wizard-next'); await tick(150);
    ok(/Kira is now level 5/.test(status()), 'status: ' + status());
    ok(/Level 5/.test(header()) && /24\s*\/\s*38/.test(header()), 'header after level up: ' + header());
    // 5 Guided build
    await click('#new-character'); type('#char-name-input', 'Mira');
    $('#wizard-form').requestSubmit(); await tick();
    ok($('#wizard-heading').textContent === 'Step 2 of 6 to 9: Class', 'Enter -> class step');
    await click('#className-Wizard'); await click('#wizard-next'); await click('#race-Elf'); await click('#wizard-next');
    ok($('#wizard-heading').textContent === 'Step 4 of 9: Skills' && $('#classSkills-Arcana').checked && $('#classSkills-Investigation').checked, 'Skills step: Arcana and Investigation checked');
    await click('#wizard-next');
    await click('#suggest-scores'); await click('#wizard-next');
    // A Wizard then has Cantrips, Spells and Prepared spells, filled with suggested spells.
    for (let i = 0; i < 4 && !/Review/.test($('#wizard-heading').textContent); i++) await click('#wizard-next');
    const rv = $('#wizard-body').innerText.replace(/\s+/g, ' ');
    ok(/Hit points 8/.test(rv) && /Armor Class 12/.test(rv) && /Magic Missile/.test(rv), 'review HP 8, AC 12, spells');
    await click('#wizard-next'); await tick(150);
    ok(/^Created Mira, a level 1 High Elf Wizard\./.test(status()), 'status: ' + status());
    // 6 Themes
    await click('#settings-btn'); await click('#theme-contrast'); await click('#large-text');
    ok(document.documentElement.dataset.theme === 'contrast' && document.documentElement.dataset.text === 'large', 'contrast + large text');
    await click('#theme-parchment'); await click('#large-text'); await click('#close-settings');
    ok(document.documentElement.dataset.theme === 'parchment' && !document.documentElement.dataset.text, 'back to parchment');
    ok(document.activeElement.id === 'settings-btn', 'focus back on gear');
    // 7 Characters and level history
    location.hash = '#/characters'; await tick(150);
    ok(document.querySelectorAll('.character-row').length === 2, 'Characters page lists Kira and Mira');
    const kira = WASD.listCharacters().find((c) => c.name === 'Kira');
    await click('#char-open-' + kira.id); await tick(150);
    ok(/Level 5/.test(header()) && /24\s*\/\s*38/.test(header()), 'Kira opened, level 5: ' + header());
    location.hash = '#/card/identity'; await tick(150);
    await click('#restore-level-4');
    ok(document.activeElement.id === 'confirm-no', 'Cancel focused');
    await click('#confirm-yes'); await tick(150);
    // Level 4 was saved when Kira leveled up, at 17 of 31 HP (after the Combat step).
    ok(status() === 'Kira is level 4 again. HP 17 of 31. Level 5 is saved in Level history.', 'status: ' + status());
    ok(/Level 4/.test(header()) && /17\s*\/\s*31/.test(header()), 'header: ' + header());
  } catch (e) { out.push('EXCEPTION ' + e.stack); }
  const pre = document.createElement('pre'); pre.id = 'test-out'; pre.textContent = out.join('\n'); document.body.appendChild(pre);
})();
