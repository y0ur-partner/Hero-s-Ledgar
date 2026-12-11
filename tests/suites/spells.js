// Spells suite: SRD spell data (levels 0-5), spell slots from the class tables, Level Up slot changes,
// Paladins starting to cast at 2nd level, and Warlock pact slots on a short rest. Numbers worked out by hand.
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
const ch = () => WASD.character;
const spell = (n) => WASD.spells.find((s) => s.name === n);
const slots = () => ch().spellcasting.slots.map((s) => `${s.level}:${s.total - s.used}/${s.total}`).join(' ');

function make(className) {
  const f = { charName: className + ' test', className, race: 'Human' };
  Object.entries(WASD.classData[className].suggested).forEach(([k, v]) => { f['score-' + k] = String(v); });
  WASD.addCharacter(WASD.newCharacter.build(f));
}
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
async function levelUp() {
  const seen = {};
  await click('#level-up-btn'); await click('#hp-method-average');
  for (let guard = 0; guard < 8 && $('#wizard-dialog').open; guard++) {
    const title = heading().replace(/^Step \d+ of \d+(?: to \d+)?: /, '');
    if (title === 'Ability Score Improvement') { await click('#asi-plus2'); const a = $('#asiA'); a.value = a.options[1].value; a.dispatchEvent(new Event('change', { bubbles: true })); await tick(); }
    if (title === 'Class choices') await fillChoices();
    seen[title] = body();
    await click('#wizard-next'); await tick(60);
  }
  return seen;
}

(async () => {
  try {
    // ---------- Spell data ----------
    ok(WASD.spells.filter((s) => s.level <= 5).length === 237 && WASD.spells.every((s) => s.level >= 0 && s.level <= 9), '237 SRD spells from cantrips to 5th level (plus 6th-9th below)');
    ok(WASD.spells.every((s) => s.classes.length && s.text.length && s.castingTime && s.range && s.components && s.duration), 'every spell has classes, text, casting time, range, components and duration');
    const fb = spell('Fireball');
    ok(fb.level === 3 && fb.school === 'evocation' && fb.classes.join() === 'Sorcerer,Wizard' && fb.range === '150 feet' && /8d6 fire damage/.test(fb.text[0]), 'Fireball: 3rd-level evocation, Sorcerer and Wizard, SRD text');
    ok(fb.roll.save === 'dex' && fb.roll.damage[0].dice === '8d6' && fb.roll.upcast === '1d6', 'Fireball rolls: Dex save, 8d6 fire, +1d6 per slot level');
    ok(spell('Cure Wounds').roll.heal.dice === '1d8' && spell('Cure Wounds').roll.heal.addMod, 'Cure Wounds heals 1d8 + spellcasting modifier');
    ok(spell('Magic Missile').roll.multi === 'darts' && spell('Magic Missile').roll.damage[0].bonus === 1, 'Magic Missile: darts of 1d4 + 1');
    ok(spell('Guidance').concentration && spell('Guidance').duration === 'Concentration, up to 1 minute' && spell('Alarm').ritual, 'concentration and ritual tags');
    ok(!spell('Dimension Door').roll, 'damage to the caster is not rolled as the spell\'s damage (Dimension Door)');
    ok(!WASD.spells.some((s) => /<|>/.test(JSON.stringify(s))), 'no markup in the spell data');

    // ---------- Slots from the class tables ----------
    make('Wizard'); await tick();
    // Human Wizard: Int 16 (+3). Prepare Int + level = 4. 1st level: two 1st-level slots, 3 cantrips.
    ok(slots() === '1:2/2' && ch().spellcasting.cantripsKnown === 3 && ch().spellcasting.preparedMax === 4, 'Wizard 1: two 1st-level slots, 3 cantrips, prepare 4');
    let s = await levelUp();
    ok(slots() === '1:3/3' && /1st-level spell slots 2 3/.test(s['Proficiency and bonuses']) && /Spells you can prepare 4 5/.test(s['Proficiency and bonuses']), 'Wizard 2: three 1st-level slots, prepare 5');
    s = await levelUp();
    ok(slots() === '1:4/4 2:2/2' && /2nd-level spell slots — 2/.test(s['Proficiency and bonuses']), 'Wizard 3: 4 + two new 2nd-level slots');
    location.hash = '#/card/spellcasting'; await tick(150);
    await click('#slot-use-2');
    ok(slots() === '1:4/4 2:1/2' && /Used a level 2 spell slot\. 1 of 2 left/.test(status()), 'a new slot level can be used (saved on first use)');
    location.hash = '#/'; await tick(150);

    // Paladin: no spells at 1st level; at 2nd: two 1st-level slots, prepare Cha 2 + half level 1 = 3.
    make('Paladin'); await tick();
    ok(!ch().spellcasting, 'Paladin 1: no spellcasting yet');
    s = await levelUp();
    ok(ch().spellcasting && slots() === '1:2/2' && ch().spellcasting.ability === 'Charisma' && ch().spellcasting.preparedMax === 3 && ch().spellcasting.saveDC === 12,
      'Paladin 2: two slots, Charisma, prepare 3, save DC 8 + 2 + 2 = 12');
    ok(/1st-level spell slots — 2/.test(s['Proficiency and bonuses']), 'Level Up lists the first slots');

    // Warlock: pact slots are one level and come back on a short rest.
    make('Warlock'); await tick();
    ok(slots() === '1:1/1' && ch().spellcasting.slots[0].pact, 'Warlock 1: one pact slot');
    await levelUp(); s = await levelUp();
    ok(slots() === '2:2/2', 'Warlock 3: two pact slots, now 2nd level (' + slots() + ')');
    location.hash = '#/card/spellcasting'; await tick(150);
    await click('#slot-use-2'); await click('#slot-use-2');
    ok(slots() === '2:0/2' && /0 of 2 left/.test(status()) && $('#slot-use-2').getAttribute('aria-disabled') === 'true', 'both pact slots used; Use is disabled');
    location.hash = '#/card/combat'; await tick(150);
    await click('#short-rest');
    ok(slots() === '2:2/2' && /Pact Magic slots restored/.test(status()), 'Short rest restores pact slots: ' + status());

    // A Bard's slots come back on a long rest, not a short rest.
    make('Bard'); await tick();
    location.hash = '#/card/spellcasting'; await tick(150);
    await click('#slot-use-1');
    location.hash = '#/card/combat'; await tick(150);
    await click('#short-rest');
    ok(slots() === '1:1/2' && !/Pact Magic/.test(status()), 'a short rest does not restore a Bard\'s slots');
    await click('#long-rest'); await click('#confirm-yes'); await tick(150);
    ok(slots() === '1:2/2', 'a long rest does');
    location.hash = '#/'; await tick(150);

    // ---------- Choosing spells: New character (Bard) ----------
    await click('#new-character');
    const nm = $('#char-name-input'); nm.value = 'Lyra'; nm.dispatchEvent(new Event('input', { bubbles: true }));
    await click('#wizard-next'); await click('#className-Bard'); await click('#wizard-next');
    await click('#race-Human'); await click('#wizard-next'); await click('#wizard-next'); await click('#suggest-scores'); await click('#wizard-next');
    ok(heading() === 'Step 6 of 8: Cantrips' && /2 of 2 chosen/.test(body()) && $('#pickCantrips-vicious-mockery').checked, 'Bard: Cantrips step, 2 suggested');
    await click('#pickCantrips-minor-illusion');
    ok(!$('#pickCantrips-minor-illusion').checked && /You can choose 2\. Remove one first/.test($('#wizard-live').textContent), 'cannot pick more than 2');
    await click('#pickCantrips-light'); await click('#pickCantrips-minor-illusion');
    ok($('#pickCantrips-minor-illusion').checked && !$('#pickCantrips-light').checked && document.activeElement.id === 'pickCantrips-minor-illusion', 'swap Light for Minor Illusion, focus kept');
    const box = $('#pickCantripsFilter'); box.value = 'mock'; box.dispatchEvent(new Event('input', { bubbles: true })); await tick();
    const visibleRows = [...document.querySelectorAll('[data-spell-row="pickCantrips"]')].filter((li) => !li.hidden).map((li) => li.dataset.spellName);
    ok(visibleRows.join() === 'vicious mockery', 'Find a spell filters as you type: ' + visibleRows.join());
    ok(/About Vicious Mockery/.test(body()) && /1d4 psychic damage/.test($('#wizard-body').textContent), 'each spell has its SRD text in an About section');
    await click('#wizard-next');
    ok(heading() === 'Step 7 of 8: Spells' && /4 of 4 chosen/.test(body()) && /Up to 1st level/.test(body()), 'Spells step: 4 known, up to 1st level');
    ok(!document.querySelector('#pickSpells-fireball'), 'no spells above your highest slot are offered');
    // Filters: dropdowns narrow the list in place, the count says how many are shown, empty level headings hide, Clear resets.
    const shownNames = () => [...document.querySelectorAll('[data-spell-row="pickSpells"]')].filter((li) => !li.hidden).map((li) => li.dataset.spellFull);
    const all = shownNames().length;
    const setF = async (id, v) => { const el = $(id); el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); await tick(); };
    ok($('#pickSpellsSchool') && $('#pickSpellsDoes') && $('#pickSpellsShow') && $('label[for="pickSpellsSchool"]') && new RegExp(`Showing all ${all} spells`).test(body()), 'filters with labels, and a count: ' + all);
    await setF('#pickSpellsDoes', 'heal');
    ok(shownNames().length > 0 && shownNames().every((n) => { const r = WASD.rules.spellData(n).roll || {}; return r.heal || r.tempHp; }) && shownNames().includes('Healing Word')
      && new RegExp(`Showing ${shownNames().length} of ${all} spells`).test($('#pickSpells-shown').textContent), 'What it does: heals: ' + shownNames().join());
    await setF('#pickSpellsShow', 'chosen');
    ok(shownNames().every((n) => $(`[data-spell="${n}"]`).checked), 'Only chosen, with the other filter too');
    // Not chosen: checking one keeps it in view with focus on it (it would hide otherwise).
    await setF('#pickSpellsShow', 'open'); await setF('#pickSpellsDoes', '');
    const first = shownNames()[0]; const cb = $(`[data-spell="${first}"]`);
    if ($('#pickSpells-count') && /4 of 4/.test($('#pickSpells-count').textContent)) { const off = [...document.querySelectorAll('[data-pick="pickSpells"]:checked')][0]; off.focus(); off.click(); await tick(); }
    $(`[data-spell="${first}"]`).focus(); $(`[data-spell="${first}"]`).click(); await tick();
    ok($(`[data-spell="${first}"]`) && $(`[data-spell="${first}"]`).checked && !$(`[data-spell="${first}"]`).closest('li').hidden && document.activeElement === $(`[data-spell="${first}"]`), 'Not chosen: the one just checked stays, with focus: ' + first);
    $('#pickSpellsDoes').focus(); await click('#pickSpells-clear');
    ok(shownNames().length === all && !$('#pickSpellsDoes').value && !$('#pickSpellsShow').value && document.activeElement.id === 'pickSpellsFilter', 'Clear filters: every spell again, focus on the name box');
    const school = $('#pickSpellsSchool').options[1].value;
    await setF('#pickSpellsSchool', school);
    ok(shownNames().length && shownNames().every((n) => WASD.rules.spellData(n).school === school), `School: ${school} only`);
    await click('#pickSpells-clear');
    // Wide screens: spells in two columns in the dialog (the test window is 1280 wide, 80rem); never sideways scrolling.
    const ul = document.querySelector('#wizard-body .spell-list');
    const cols = getComputedStyle(ul).gridTemplateColumns.split(' ').length;
    const dlgS = $('#wizard-dialog');
    ok((window.innerWidth >= 1280 ? cols === 2 : cols === 1) && dlgS.scrollWidth <= dlgS.clientWidth + 1, `spell rows: ${cols} columns at ${window.innerWidth}px, no sideways scrolling`);
    await click('#wizard-next');
    ok(heading() === 'Step 8 of 8: Review' && /Minor Illusion/.test(body()) && /Healing Word/.test(body()), 'review lists the picked spells');
    await click('#wizard-next'); await tick(150);
    ok(ch().identity.name === 'Lyra' && ch().spellcasting.spells.map((x) => x.name).includes('Minor Illusion') && ch().spellcasting.cantripsChosen === 2 && ch().spellcasting.spellsChosen === 4, 'Lyra created with her picks');
    location.hash = '#/card/spellcasting'; await tick(150);
    const card = $('#card-view-body').textContent.replace(/\s+/g, ' ');
    ok(/Cantrips 2 of 2 · Spells known 4 of 4/.test(card) && /Cantrips/.test($('#card-view-body .spell-group').textContent), 'card: counts and spells grouped by level');

    // ---------- Always-prepared domain spells and Change spells (Cleric) ----------
    make('Cleric'); await tick();
    // Human Cleric: Wis 16 (+3), level 1: prepare 3 + 1 = 4. Bless and Cure Wounds are Life Domain spells.
    ok(/Prepared 4 of 4 · 2 always prepared/.test($('#card-view-body').textContent.replace(/\s+/g, ' ')), 'Cleric: prepared 4 of 4 plus 2 always prepared');
    ok(ch().spellcasting.spells.filter((x) => x.always).map((x) => x.name).join() === 'Bless,Cure Wounds' && /Always prepared/.test($('#card-view-body').textContent), 'Bless and Cure Wounds are always prepared, tagged in words');
    await click('#change-spells');
    ok($('#wizard-dialog').open && /Change spells/.test($('#wizard-kicker').textContent), 'Change spells opens the picker');
    for (let i = 0; i < 4 && !/Spells$/.test(heading()); i++) await click('#wizard-next');
    ok(/Prepare up to 4 spells/.test(body()) && !document.querySelector('#pickSpells-bless'), 'Prepare up to 4; domain spells are not in the list');
    await click('#pickSpells-command'); await click('#pickSpells-sanctuary'); await click('#wizard-next'); await tick(150);
    ok(ch().spellcasting.spells.some((x) => x.name === 'Sanctuary') && !ch().spellcasting.spells.some((x) => x.name === 'Command') && /Spells saved: 3 cantrips, 4 prepared/.test(status()), 'saved: ' + status());
    ok(document.activeElement.id === 'change-spells', 'focus back on Change spells');
    location.hash = '#/'; await tick(150);

    // ---------- Level Up: new spells ----------
    make('Wizard'); await tick();
    let lu = await levelUp();
    // Wizard 2: spellbook 6 + 2 = 8; prepare Int 3 + 2 = 5.
    ok('Spells' in lu && /Choose 8 spells for your spellbook/.test(lu.Spells) && /Prepare up to 5 spells/.test(lu['Prepared spells']), 'Wizard 2: two new spellbook spells, prepare 5');
    make('Bard'); await tick();
    lu = await levelUp();
    ok('Spells' in lu && !('Cantrips' in lu) && /Choose 5 spells you know/.test(lu.Spells), 'Bard 2: one more spell known, no new cantrip');
    make('Paladin'); await tick();
    lu = await levelUp();
    ok('Spells' in lu && /Prepare up to 3 spells/.test(lu.Spells), 'Paladin 2: starts preparing spells (3)');
    make('Fighter'); await tick();
    lu = await levelUp();
    ok(!('Spells' in lu) && !('Cantrips' in lu), 'Fighter: no spell steps');
    make('Cleric'); await tick();
    await levelUp(); lu = await levelUp();
    // Cleric 3: 2nd-level slots, Life Domain adds Lesser Restoration and Spiritual Weapon.
    ok(ch().spellcasting.spells.filter((x) => x.always).map((x) => x.name).join() === 'Bless,Cure Wounds,Lesser Restoration,Spiritual Weapon', 'Cleric 3: two more domain spells always prepared');

    // ---------- Casting (batch 4). Every die rolls 1 except the d20, which rolls `d20`. ----------
    const withDice = async (d20, fn) => {
      const real = WASD.dice.roll;
      WASD.dice.roll = (count, sides) => Array(count).fill(sides === 20 ? d20 : 1);
      crypto.getRandomValues = (b) => { b.fill(0); return b; }; // dice rolled inside damage helpers come up 1
      try { await fn(); } finally { WASD.dice.roll = real; delete crypto.getRandomValues; }
    };
    const lr = () => WASD.lastRoll.lines.join(' | ');
    make('Wizard'); await tick(); // Human Wizard 1: Int 16 (+3), spell attack +5, save DC 13
    location.hash = '#/card/spellcasting'; await tick(150);
    await withDice(12, () => click('#cast-fire-bolt'));
    ok(/ranged spell attack: d20 rolled 12, \+5 = 17/.test(lr()) && /1d10 fire: rolled 1 = 1/.test(lr()) && /^Cast Fire Bolt\. Attack 17; 1 fire damage\.$/.test(status()), 'Fire Bolt: attack 12 + 5 = 17, 1d10 fire: ' + status());
    await withDice(20, () => click('#cast-fire-bolt'));
    ok(/natural 20: critical hit/.test(lr()) && /2d10 fire: rolled 1, 1 = 2/.test(lr()), 'a natural 20 doubles the cantrip dice');
    ok(slots() === '1:2/2', 'cantrips use no slot');
    // Magic Missile with the only slot level (1st): cast at once, three darts of 1d4 + 1.
    await withDice(10, () => click('#cast-magic-missile'));
    ok(!$('#wizard-dialog').open && (lr().match(/Dart \d: 1d4 force: rolled 1, \+1 = 2/g) || []).length === 3 && slots() === '1:1/2', 'Magic Missile: 3 darts of 2, one slot spent');
    // Sleep: 5d8 pool (all 1s) = 5.
    await withDice(10, () => click('#cast-sleep'));
    ok(/5d8: rolled 1, 1, 1, 1, 1 = 5 hit points of creatures that fall asleep/.test(lr()) && slots() === '1:0/2', 'Sleep: 5d8 pool');
    ok(!$('#cast-burning-hands'), 'Burning Hands is in the spellbook but not prepared: no Cast');
    ok($('#cast-detect-magic') && $('#cast-detect-magic').getAttribute('aria-disabled') !== 'true', 'Detect Magic (ritual) can still be cast from the spellbook');
    await withDice(10, () => click('#cast-detect-magic'));
    ok(/Cast Detect Magic as a ritual\. Concentrating on Detect Magic\./.test(status()) && slots() === '1:0/2', 'a ritual uses no slot; concentration starts: ' + status());
    ok($('#cast-magic-missile').getAttribute('aria-disabled') === 'true', 'no slots left: Magic Missile cannot be cast');

    // Level 5 Wizard: Fireball (save) and a slot choice for Magic Missile.
    WASD.updateCharacter((r) => { r.identity.level = 5; r.spellcasting.spells.push({ name: 'Fireball', level: 3, prepared: true }, { name: 'Scorching Ray', level: 2, prepared: true }); r.spellcasting.slots = []; }); await tick();
    // PB +3, Int +3: DC 14, attack +6.
    await withDice(10, () => click('#cast-fireball'));
    ok(/Targets make a Dexterity saving throw against DC 14; half damage on a success/.test(lr()) && /8d6 fire: rolled 1, 1, 1, 1, 1, 1, 1, 1 = 8/.test(lr()), 'Fireball: Dex save DC 14, 8d6');
    await click('#cast-magic-missile');
    // Level 5 slots: 1st 4, 2nd 3, 3rd 2 (one used by Fireball).
    ok($('#wizard-dialog').open && /Cast it with/.test(body()) && $('#cast-how-1') && $('#cast-how-2') && $('#cast-how-3') && /3rd-level slot \(1 of 2 left\)/.test(body()), 'several slot levels: the dialog asks which');
    await click('#cast-how-2');
    await withDice(10, () => click('#wizard-next'));
    ok((WASD.lastRoll.lines.filter((l) => /^Dart/.test(l))).length === 4 && /with a 2nd-level slot/.test(WASD.lastRoll.title), 'Magic Missile at 2nd level: 4 darts');
    await click('#cast-scorching-ray');
    await click('#cast-how-2');
    await withDice(15, () => click('#wizard-next'));
    ok((WASD.lastRoll.lines.filter((l) => /^Ray \d: ranged spell attack: d20 rolled 15, \+6 = 21/.test(l))).length === 3, 'Scorching Ray: three rays, each with its own attack (+6)');
    await withDice(10, () => click('#cast-fire-bolt'));
    ok(/2d10 fire/.test(lr()), 'Fire Bolt at character level 5: 2d10');
    // Feeblemind: "an Intelligence saving throw", cast with "an 8th-level slot".
    WASD.updateCharacter((r) => { r.identity.level = 15; r.spellcasting.spells.push({ name: 'Feeblemind', level: 8, prepared: true }); r.spellcasting.slots = []; }); await tick();
    await withDice(10, async () => { WASD.spellCast.cast('feeblemind', 8); await tick(); });
    ok(/Targets make an Intelligence saving throw against DC/.test(lr()) && /with an 8th-level slot/.test(WASD.lastRoll.title), 'Feeblemind: an Intelligence save, an 8th-level slot: ' + WASD.lastRoll.title + ' | ' + lr());

    // Cleric: healing adds Wisdom; concentration moves from one spell to the next.
    make('Cleric'); await tick();
    location.hash = '#/card/spellcasting'; await tick(150);
    await withDice(10, () => click('#cast-cure-wounds'));
    ok(/Healing 1d8\+3: rolled 1, \+3 = 4 hit points/.test(lr()), 'Cure Wounds: 1d8 + Wis 3 = 4');
    await withDice(10, () => click('#cast-bless'));
    ok(ch().spellcasting.concentrating === 'Bless' && /Concentrating on\s*Bless/.test($('#card-view-body').textContent), 'Bless: concentrating, shown on the card');
    WASD.updateCharacter((r) => { r.spellcasting.slots = []; }); await tick(); // both 1st-level slots are spent: refill them
    await withDice(10, () => click('#cast-shield-of-faith'));
    ok(ch().spellcasting.concentrating === 'Shield of Faith' && /Bless ends/.test(status()), 'a new concentration spell ends Bless: ' + status());
    location.hash = '#/card/combat'; await tick(150);
    ok(/Concentrating on\s*Shield of Faith/.test($('#card-view-body').textContent) && $('#end-conc-combat'), 'Combat card shows concentration with an End button');
    const amount = $('#hp-amount'); amount.value = '9'; amount.dispatchEvent(new Event('input', { bubbles: true }));
    await click('#hp-damage');
    ok(/make a Constitution saving throw, DC 10/.test(status()), 'damage 9: concentration save DC 10');
    amount.value = '1'; amount.dispatchEvent(new Event('input', { bubbles: true }));
    const big = $('#hp-amount'); big.value = '50'; big.dispatchEvent(new Event('input', { bubbles: true }));
    await click('#hp-damage');
    ok(!ch().spellcasting.concentrating && /Concentration on Shield of Faith ends/.test(status()), 'dropping to 0 HP ends concentration');
    await click('#hp-plus');
    location.hash = '#/card/spellcasting'; await tick(150);
    await withDice(10, () => click('#cast-bless'));
    await click('#end-conc-spells');
    ok(!ch().spellcasting.concentrating && /Concentration on Bless ended/.test(status()), 'End concentration');

    // ---------- 6th to 9th level spells (SRD 5.1) ----------
    ok(WASD.spells.length === 319 && [6, 7, 8, 9].map((l) => WASD.spells.filter((s) => s.level === l).length).join() === '31,20,16,15', 'all 319 SRD spells: 31 of 6th, 20 of 7th, 16 of 8th and 15 of 9th level');
    const dis = spell('Disintegrate');
    ok(dis.roll.save === 'dex' && dis.roll.damage[0].dice === '10d6' && dis.roll.damage[0].bonus === 40 && dis.roll.upcast === '3d6' && dis.classes.join() === 'Sorcerer,Wizard', 'Disintegrate: Dex save, 10d6 + 40 force, +3d6 per slot level above 6th');
    ok(spell('Meteor Swarm').roll.damage.map((p) => `${p.dice} ${p.type}`).join() === '20d6 fire,20d6 bludgeoning' && !spell('Wish').roll && spell('Regenerate').roll.heal.bonus === 15,
      'Meteor Swarm: fire and bludgeoning; Wish: no roll; Regenerate: 4d8 + 15');
    ok(WASD.spellPicker.listFor('Wizard', 6, 6).some((s) => s.name === 'Disintegrate') && WASD.spellPicker.LEVEL_NAME[9] === '9th level', 'spell lists and level names go to 9th level');
    const build = (cls, level, sub, extra) => {
      const f = { charName: cls, className: cls, race: 'Human' };
      Object.entries(WASD.classData[cls].suggested).forEach(([k, v]) => { f['score-' + k] = String(v); });
      const r = WASD.newCharacter.build(f);
      r.identity.level = level;
      if (sub) r.identity.subclass = WASD.classData[cls].subclass.name;
      if (extra) extra(r);
      return r;
    };
    // Warlock 11 (Human: Cha 16, +3; proficiency +4): Mystic Arcanum Circle of Death, DC 8 + 4 + 3 = 15, no slot used.
    WASD.addCharacter(build('Warlock', 11, true, (r) => { r.choices = { arcanum6: ['Circle of Death'] }; })); await tick();
    location.hash = '#/card/spellcasting'; await tick(150);
    ok(/Circle of Death/.test($('#view-card').textContent) && /Once per long rest, no slot/.test($('#view-card').textContent), 'Mystic Arcanum: Circle of Death, tagged once per long rest');
    const pactBefore = slots();
    await withDice(10, () => click('#cast-circle-of-death'));
    ok(/^Cast Circle of Death with Mystic Arcanum\. Constitution save DC 15; 8 necrotic damage\./.test(status()) && slots() === pactBefore, 'cast without a slot: ' + status());
    // Once per long rest: used now, until a long rest (a short rest doesn't bring it back) or Regain.
    const castOff = (id) => $(id).getAttribute('aria-disabled') === 'true';
    ok(/Back after a long rest\./.test(status()) && castOff('#cast-circle-of-death') && /is used\. It comes back after a long rest/.test($('#cast-circle-of-death').title)
      && /Circle of Death.*?Used.*?Comes back after a long rest/s.test($('#view-card').textContent), 'Mystic Arcanum used: Cast disabled, "Used" in words: ' + [status(), castOff('#cast-circle-of-death'), $('#cast-circle-of-death').title, $('#cast-circle-of-death').closest('li').textContent.replace(/\s+/g, ' ').slice(0, 200)].join(' | '));
    $('#regain-spell-circle-of-death').focus(); await click('#regain-spell-circle-of-death');
    ok(!castOff('#cast-circle-of-death') && !$('#regain-spell-circle-of-death') && document.activeElement.id === 'cast-circle-of-death' && /Regained Circle of Death \(Mystic Arcanum\)\. 1 of 1 left/.test(status()), 'Regain takes it back, focus on Cast: ' + status());
    await click('#cast-circle-of-death');
    location.hash = '#/card/combat'; await tick(150);
    ok(/Circle of Death \(Mystic Arcanum\)\s*Long rest\s*0 of 1 left/.test($('#view-card').textContent), 'listed with the resources on the Combat card: 0 of 1');
    await click('#short-rest');
    ok(ch().spellcasting.spells.find((s) => s.name === 'Circle of Death').limit.used, 'a short rest does not bring Mystic Arcanum back');
    await click('#long-rest'); await click('#confirm-yes'); await tick(120);
    ok(!ch().spellcasting.spells.find((s) => s.name === 'Circle of Death').limit.used, 'a long rest does');
    // Thief of Five Fates: bane once per long rest, WITH a pact slot (5th level at warlock 11).
    WASD.addCharacter(build('Warlock', 11, true, (r) => { r.choices = { invocations: ['thief-of-five-fates'] }; })); await tick();
    location.hash = '#/card/spellcasting'; await tick(150);
    await click('#cast-bane');
    ok(slots() === '5:2/3' && /with a 5th-level slot/.test(status()) && castOff('#cast-bane'), 'Thief of Five Fates: uses a slot, then Bane is used even with slots left: ' + slots());
    // Signature Spells (Wizard 20): free once per short rest, and still castable with slots after that.
    WASD.addCharacter(build('Wizard', 20, true, (r) => { r.spellcasting.spells.push({ name: 'Fireball' }, { name: 'Fly' }); r.choices = { signatureSpells: ['Fireball', 'Fly'] }; })); await tick();
    location.hash = '#/card/spellcasting'; await tick(150);
    const third = () => ch().spellcasting.slots.find((s) => s.level === 3).used;
    await click('#cast-fireball');
    ok($('#cast-how-atwill') && $('#cast-how-atwill').checked && $('#cast-how-3'), 'Signature Spell: free cast offered first, slots too');
    await click('#wizard-next'); await tick(120);
    ok(third() === 0 && /as a Signature Spell, no slot/.test(status()) && /Back after a short or long rest/.test(status()) && !castOff('#cast-fireball'), 'free cast uses no slot: ' + status());
    await click('#cast-fireball');
    ok(!$('#cast-how-atwill') && $('#cast-how-3').checked, 'the second cast needs a slot');
    await click('#wizard-next'); await tick(120);
    ok(third() === 1 && !ch().spellcasting.spells.find((s) => s.name === 'Fly').limit.used, 'a slot is spent; the other Signature Spell is still free');
    location.hash = '#/card/combat'; await tick(150); await click('#short-rest');
    ok(!ch().spellcasting.spells.find((s) => s.name === 'Fireball').limit.used && third() === 1, 'a short rest brings the free cast back, not the slot');
    // Life Cleric 13 (Wis 16, +3): Regenerate with the 7th-level slot heals 4d8 + 15; all dice 1: 19. At 17, Supreme Healing: 32 + 15 = 47.
    WASD.addCharacter(build('Cleric', 13, true, (r) => { r.spellcasting.spells.push({ name: 'Regenerate' }); })); await tick();
    location.hash = '#/card/spellcasting'; await tick(150);
    await withDice(10, () => click('#cast-regenerate'));
    ok(/Heals 19 hit points/.test(status()) && /7th-level slot/.test(status()), 'Regenerate: 4 + 15 = 19: ' + status());
    WASD.updateCharacter((r) => { r.identity.level = 17; }); await tick();
    await withDice(10, () => click('#cast-regenerate'));
    if ($('#wizard-dialog').open) { await click('#wizard-next'); await tick(120); }
    ok(/Heals 47 hit points/.test(status()) && /an 8th-level slot/.test(status()) && /Supreme Healing/.test($('#view-card').textContent), 'Supreme Healing at 17: 32 + 15 = 47: ' + status());
    location.hash = '#/'; await tick(150);
  } catch (e) { log('EXCEPTION', e.stack); }
  const pre = document.createElement('pre'); pre.id = 'test-out'; pre.textContent = out.join('\n'); document.body.appendChild(pre);
})();
