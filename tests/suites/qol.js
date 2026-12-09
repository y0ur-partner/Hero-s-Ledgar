// QoL suite: Parchment and Volcanic themes, the Back to hub button, click-to-roll on abilities, saves and
// skills, and the ability score methods in New character (standard array, 4d6 drop lowest, 3d6, reroll 1s, typed).
const out = [];
const log = (...a) => out.push(a.join(' '));
const ok = (cond, msg) => log(cond ? 'PASS' : 'FAIL', msg);
window.addEventListener('error', (e) => log('JSERROR', e.message, e.filename + ':' + e.lineno));
const $ = (s) => document.querySelector(s);
const tick = (ms) => new Promise((r) => setTimeout(r, ms || 100));
const click = async (sel) => { const el = $(sel); if (!el) { log('FAIL missing', sel); return; } el.click(); await tick(); };
const status = () => $('#status').textContent;
const heading = () => $('#wizard-heading').textContent;
const err = () => $('#wizard-error').textContent;
/** WASD.dice.roll returns values from `seq` in turn (cycling) while fn runs. */
const forceSeq = async (seq, fn) => {
  const real = WASD.dice.roll; let i = 0;
  WASD.dice.roll = (count) => Array.from({ length: count }, () => seq[i++ % seq.length]);
  try { await fn(); } finally { WASD.dice.roll = real; }
};
const pick = (sel, v) => { const el = $(sel); el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); };
const typeIn = (sel, v) => { const el = $(sel); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };

(async () => {
  try {
    WASD.resetCharacter(); WASD.hub.resetOrder(); localStorage.removeItem('wasd.settings.v1'); await tick();

    // ---------- Themes ----------
    const bg = () => getComputedStyle(document.body).backgroundColor;
    document.documentElement.setAttribute('data-theme', 'parchment'); await tick();
    ok(bg() === 'rgb(255, 255, 255)', 'Parchment page background is white: ' + bg());
    ok(getComputedStyle(document.documentElement).getPropertyValue('--color-surface').trim() === '#fffaf0', 'Parchment cards are cream');
    ok([...document.querySelectorAll('#theme-list input')].map((i) => i.value).join() === 'contrast,dark,parchment,volcanic,forest,arcane', 'theme order: High contrast, Dark, then the colored themes');
    ok(getComputedStyle(document.documentElement).getPropertyValue('--color-accent').trim() === '#7a4219', 'Parchment primary is brown');
    await click('#settings-btn');
    ok(!!$('#theme-volcanic') && /Volcanic/.test($('label[for="theme-volcanic"]').textContent), 'Volcanic is in the theme list');
    const spot = (id) => $(`#theme-${id}`).closest('.choice').getBoundingClientRect();
    ok(spot('contrast').top === spot('dark').top && spot('dark').left > spot('contrast').left && spot('parchment').top > spot('dark').top && $('label[for="theme-contrast"]').offsetHeight === $('label[for="theme-dark"]').offsetHeight, 'themes in two columns, each on one line');
    ok(/High contrast \(default\)/.test($('label[for="theme-contrast"]').textContent) && document.querySelectorAll('#theme-list .muted').length === 1, 'High contrast is marked as the default, in words');
    await click('#theme-volcanic');
    ok(document.documentElement.dataset.theme === 'volcanic' && bg() === 'rgb(250, 247, 242)'
      && getComputedStyle(document.documentElement).getPropertyValue('--color-accent').trim() === '#9b1c1c', 'Volcanic has the old crimson palette');
    ok(/Volcanic theme on/.test($('#settings-live').textContent), 'theme change announced');
    await click('#theme-dark');
    ok(getComputedStyle(document.documentElement).getPropertyValue('--color-accent').trim() === '#ffffff', 'Dark has a white primary');
    await click('#theme-parchment'); await click('#close-settings');

    // ---------- Back to hub ----------
    location.hash = '#/card/abilities'; await tick(150);
    const back = getComputedStyle($('#view-card .back-link'));
    ok(parseFloat(back.borderTopWidth) >= 2 && back.fontWeight >= 700 && parseFloat(back.minHeight) >= 44, `Back to hub is an outlined, bold, 44px target (${back.borderTopWidth}, ${back.fontWeight}, ${back.minHeight})`);

    // ---------- Click to roll (Kira: Dex 16 +3, Dex save +5, Stealth +7) ----------
    ok($('#check-dex').getAttribute('aria-label') === 'Roll Dexterity check, +3' && /\+3/.test($('#check-dex').textContent), 'modifier is a labelled roll button');
    $('#check-dex').focus();
    await forceSeq([15], () => click('#check-dex'));
    ok(/^Dexterity check: rolled 15, \+3, total 18\.$/.test(status()), 'ability check: ' + status());
    ok(/Last roll:\s*Dexterity check\s*18/.test($('.check-result').textContent) && document.activeElement.id === 'check-dex', 'shown on the card, focus kept');
    await forceSeq([10], () => click('#save-dex'));
    ok(/^Dexterity saving throw: rolled 10, \+5, total 15\.$/.test(status()), 'saving throw: ' + status());
    location.hash = '#/card/skills'; await tick(150);
    ok($('#skill-stealth').getAttribute('aria-label') === 'Roll Stealth check, +7', 'skill bonus is a labelled roll button');
    await forceSeq([20], () => click('#skill-stealth'));
    ok(/^Stealth check: rolled 20, \+7, total 27\. Natural 20\.$/.test(status()), 'skill check: ' + status());
    await forceSeq([1], () => click('#skill-sleight-of-hand'));
    ok(/rolled 1, \+7, total 8\. Natural 1\./.test(status()), 'natural 1 noted');

    // ---------- Advantage / disadvantage (two d20s, keep higher / lower, then back to Normal) ----------
    ok(['normal', 'advantage', 'disadvantage'].every((v) => $('#roll-mode-skills-' + v) && $(`label[for="roll-mode-skills-${v}"]`))
      && $('#roll-mode-skills-normal').checked && $('.roll-mode legend').textContent === 'Next d20 roll', 'labelled Normal / Advantage / Disadvantage, Normal by default');
    $('#roll-mode-skills-advantage').focus(); await click('#roll-mode-skills-advantage');
    ok(WASD.rollMode === 'advantage' && /Next d20 roll with advantage/.test(status()) && document.activeElement.id === 'roll-mode-skills-advantage', 'advantage chosen, announced, focus kept: ' + WASD.rollMode + ' | ' + status() + ' | ' + (document.activeElement && document.activeElement.id));
    await forceSeq([4, 17], () => click('#skill-stealth'));
    ok(/^Stealth check: rolled 17 \(advantage: 4 and 17\), \+7, total 24\.$/.test(status()), 'advantage keeps the higher: ' + status());
    ok(WASD.rollMode === 'normal' && $('#roll-mode-skills-normal').checked, 'back to Normal after one roll');
    await click('#roll-mode-skills-disadvantage');
    await forceSeq([4, 17], () => click('#skill-stealth'));
    ok(/^Stealth check: rolled 4 \(disadvantage: 4 and 17\), \+7, total 11\.$/.test(status()), 'disadvantage keeps the lower: ' + status());
    ok(/d20 rolled 4 \(disadvantage: 4 and 17\)/.test($('.check-result').textContent), 'both dice shown in Last roll');

    // ---------- Initiative roll (Kira: Dex +3) ----------
    location.hash = '#/card/combat'; await tick(150);
    ok($('#roll-initiative') && $('#roll-initiative').getAttribute('aria-label') === 'Roll Initiative, +3', 'Initiative is a roll button');
    ok(!!$('#roll-mode-combat-advantage'), 'Combat card has the advantage choice too');
    await click('#roll-mode-combat-advantage');
    await forceSeq([9, 12], () => click('#roll-initiative'));
    ok(/^Initiative: rolled 12 \(advantage: 9 and 12\), \+3, total 15\.$/.test(status()) && document.activeElement.id === 'roll-initiative', 'initiative with advantage: ' + status());
    // The total stays for the whole fight.
    const initBox = () => $('#roll-initiative').closest('.stat').innerText.replace(/\s+/g, ' ');
    const combatLine = () => WASD.getCard('combat').summary(WASD.character);
    await forceSeq([2], () => click('#roll-dmg-shortsword')); await click('#hp-minus');
    ok(/15 Rolled 12 Clear/.test(initBox()) && /Initiative 15 /.test(combatLine()), 'initiative stays after other rolls and damage: ' + initBox());
    ok(WASD.settings.HEADER_STATS.find((x) => x.id === 'initiative').tile(WASD.character).value === '15', 'header stat shows it');
    ok(JSON.parse(localStorage.getItem('wasd.roster.v1')).characters.some((x) => x.raw.combat.initiativeRoll && x.raw.combat.initiativeRoll.total === 15), 'saved, so a reload keeps it');
    WASD.rollCheck('Stealth check', 7, {}); await tick();
    ok(WASD.character.combat.initiativeRoll.total === 15, 'another check leaves it alone');
    await click('#initiative-clear');
    ok(!$('#initiative-clear') && /Initiative \+3 /.test(combatLine()) && status() === 'Initiative cleared.' && document.activeElement.id === 'roll-initiative', 'Clear: back to the bonus, announced, focus on the roll button');
    // Real dice: type the d20.
    await click('#initiative-enter'); typeIn('#initiative-d20', '21'); await click('#wizard-next');
    ok(/from 1 to 20/.test($('#wizard-error').textContent) && document.activeElement.id === 'initiative-d20' && !WASD.character.combat.initiativeRoll, 'typed 21 is refused');
    typeIn('#initiative-d20', '14'); await click('#wizard-next'); await tick();
    ok(WASD.character.combat.initiativeRoll.total === 17 && status() === 'Initiative: rolled 14 (your dice), +3, total 17.' && document.activeElement.id === 'roll-initiative' && !$('#initiative-enter'), 'typed 14 + 3 = 17: ' + status());
    await click('#initiative-clear'); await click('#initiative-enter'); await click('#wizard-cancel');
    ok(!WASD.character.combat.initiativeRoll && document.activeElement.id === 'initiative-enter', 'Cancel changes nothing, focus back');
    ok(!/pact|spell slots/i.test($('#rest-hint').textContent), 'a Rogue’s rest hint mentions no slots');
    await forceSeq([10], () => click('#roll-initiative')); await click('#short-rest');
    ok(!WASD.character.combat.initiativeRoll, 'a short rest clears it');
    const realConfirm = WASD.confirm; WASD.confirm = async () => true;
    await forceSeq([10], () => click('#roll-initiative')); await click('#long-rest'); await tick(); WASD.confirm = realConfirm;
    ok(!WASD.character.combat.initiativeRoll, 'a long rest clears it');
    ok(WASD.rules.derive({ ...WASD.raw, combat: { ...WASD.raw.combat, initiativeRoll: { roll: 'x', total: 5 } } }).combat.initiativeRoll === null, 'a damaged saved value is ignored');
    await click('#roll-mode-combat-disadvantage');
    await forceSeq([9, 12], () => click('#roll-hit-shortsword'));
    ok(/to hit: rolled 9 \(disadvantage: 9 and 12\)/.test(status()), 'attack with disadvantage: ' + status());

    // ---------- Inspiration (SRD 5.1): have it or not; spend it for advantage on the next d20 roll ----------
    ok($('#inspiration-toggle').getAttribute('aria-pressed') === 'false' && $('#inspiration-toggle').getAttribute('aria-label') === 'Inspiration'
      && $('#inspiration-use').getAttribute('aria-disabled') === 'true', 'no inspiration: toggle off, Spend disabled');
    $('#inspiration-toggle').focus(); await click('#inspiration-toggle');
    ok(WASD.character.combat.inspiration && $('#inspiration-toggle').getAttribute('aria-pressed') === 'true' && /You have inspiration/.test(status()) && document.activeElement.id === 'inspiration-toggle', 'gained, announced, focus kept');
    await click('#inspiration-use');
    ok(!WASD.character.combat.inspiration && WASD.rollMode === 'advantage' && $('#roll-mode-combat-advantage').checked && /Inspiration spent/.test(status()), 'spent: the next d20 roll has advantage');
    await forceSeq([5, 16], () => click('#roll-initiative'));
    ok(/^Initiative: rolled 16 \(advantage: 5 and 16\)/.test(status()) && WASD.rollMode === 'normal', 'the next roll used it: ' + status());
    ok($('#inspiration-use').getAttribute('aria-disabled') === 'true' && !WASD.character.combat.inspiration, 'spent: Spend is disabled again (a disabled button ignores presses, like every disabled button)');
    // ---------- Conditions and exhaustion change the rolls (SRD 5.1) ----------
    const state = async (conditions, exhaustion) => { WASD.updateCharacter((r) => { r.combat.conditions = conditions; r.combat.exhaustion = exhaustion || 0; }); await tick(); };
    const card = async (id) => { location.hash = '#/card/' + id; await tick(150); };
    ok(!$('.roll-effects'), 'nothing active: no effects box');
    await state(['poisoned']);
    ok(/Poisoned: disadvantage on attack rolls and ability checks/.test($('.roll-effects').textContent) && $('label[for="roll-skip-combat"]').textContent === 'Ignore these for the next roll', 'Combat card lists what is applied, with a labelled way to ignore it');
    await forceSeq([15, 6], () => click('#roll-hit-shortsword'));
    ok(/to hit: rolled 6 \(disadvantage: 15 and 6\), from Poisoned/.test(status()), 'Poisoned attack: ' + status());
    await forceSeq([15, 6], () => click('#roll-initiative'));
    ok(/^Initiative: rolled 6 \(disadvantage: 15 and 6\), from Poisoned, \+3, total 9\./.test(status()), 'initiative is an ability check: ' + status());
    await click('#roll-mode-combat-advantage');
    await forceSeq([15, 6], () => click('#roll-initiative'));
    ok(/^Initiative: rolled 15, advantage cancelled by Poisoned, \+3, total 18\./.test(status()), 'chosen advantage cancels it: one die: ' + status());
    $('#roll-skip-combat').focus(); await click('#roll-skip-combat');
    ok(WASD.rollSkip && $('#roll-skip-combat').checked && document.activeElement.id === 'roll-skip-combat' && /ignores these effects/.test(status()), 'Ignore: checked, announced, focus kept');
    await forceSeq([15, 6], () => click('#roll-initiative'));
    ok(/^Initiative: rolled 15, \+3, total 18\./.test(status()) && !WASD.rollSkip && !$('#roll-skip-combat').checked, 'ignored for one roll only: ' + status());
    await state(['invisible']);
    await forceSeq([4, 13], () => click('#roll-hit-shortsword'));
    ok(/rolled 13 \(advantage: 4 and 13\), from Invisible/.test(status()), 'Invisible: advantage on attacks: ' + status());
    await state(['invisible', 'poisoned', 'prone']);
    await forceSeq([4, 13], () => click('#roll-hit-shortsword'));
    ok(/rolled 4, advantage from Invisible cancelled by Poisoned and Prone/.test(status()), 'one advantage and two disadvantages still cancel: ' + status());
    await card('abilities');
    await state(['poisoned', 'restrained']);
    await forceSeq([12, 3], () => click('#save-dex'));
    ok(/rolled 3 \(disadvantage: 12 and 3\), from Restrained/.test(status()), 'Restrained: Dexterity saves only, Poisoned does not touch saves: ' + status());
    await forceSeq([12, 3], () => click('#save-wis'));
    ok(/^Wisdom saving throw: rolled 12, /.test(status()), 'Wisdom save normal: ' + status());
    await state(['stunned']);
    await forceSeq([20], () => click('#save-dex'));
    ok(/^Dexterity saving throw: fails automatically \(Stunned\)\. No roll\.$/.test(status()) && /fails automatically/.test($('.check-result').textContent), 'Stunned: Dexterity save fails: ' + status());
    await state([], 1);
    await forceSeq([12, 3], () => click('#check-wis'));
    ok(/rolled 3 \(disadvantage: 12 and 3\), from Exhaustion 1/.test(status()), 'exhaustion 1: ability checks');
    await forceSeq([12, 3], () => click('#save-wis'));
    ok(/rolled 12, /.test(status()), 'exhaustion 1: saves are normal');
    await state([], 3);
    await forceSeq([12, 3], () => click('#save-wis'));
    ok(/rolled 3 \(disadvantage: 12 and 3\), from Exhaustion 3/.test(status()), 'exhaustion 3: saves too');
    await card('combat');
    WASD.updateCharacter((r) => { r.combat.hp.current = 0; }); await tick();
    await forceSeq([12, 3], () => click('#death-roll'));
    ok(WASD.raw.combat.deathSaves.failures === 1 && /^Death save: rolled 3 \(disadvantage: 12 and 3\), from Exhaustion 3\. 0 successes, 1 failure\./.test(status()), 'exhaustion 3: death saves too: ' + status());
    WASD.updateCharacter((r) => { r.combat.hp.current = r.combat.hp.max; r.combat.deathSaves = { successes: 0, failures: 0 }; });
    await state([], 0);
    ok(!$('.roll-effects'), 'cleared: the box is gone');
    // ---------- Change skills (Kira: Stealth expertise +7, Athletics not proficient +0) ----------
    location.hash = '#/card/skills'; await tick(150);
    $('#change-skills').focus(); await click('#change-skills');
    ok($('#wizard-dialog').open && heading() === 'Step 1 of 1: Skill proficiencies' && document.querySelectorAll('#wizard-body select').length === 18
      && $('label[for="edit-skill-athletics"]') && $('#edit-skill-stealth').value === 'expertise' && $('#edit-skill-athletics').value === 'none', 'Change skills: 18 labelled dropdowns with the current levels');
    ok(/Rogue: 4 skills from Acrobatics/.test($('#wizard-body').textContent), 'shows the class rule from the SRD');
    pick('#edit-skill-athletics', 'proficient'); pick('#edit-skill-history', 'expertise'); await tick();
    await click('#wizard-next'); await tick(150);
    const sk = (n) => WASD.character.skills.find((s) => s.name === n);
    // Kira level 4: proficiency +2. Athletics Str 10 (+0) +2 = +2. History Int 12 (+1) + 4 = +5.
    ok(sk('Athletics').bonus === 2 && sk('History').bonus === 5 && sk('History').proficiency === 'expertise', `saved: Athletics +2, History +5 (got ${sk('Athletics').bonus}, ${sk('History').bonus})`);
    ok(/^Skills saved\. Proficient in \d+ skills\.$/.test(status()) && document.activeElement.id === 'change-skills', 'announced, focus back: ' + status());
    await click('#change-skills'); await click('#wizard-cancel');
    ok(sk('Athletics').bonus === 2, 'Cancel changes nothing');
    location.hash = '#/'; await tick(150);

    // ---------- Cards start closed; the ones the player opens are remembered ----------
    const openCards = () => [...document.querySelectorAll('.card__toggle[aria-expanded=true]')].map((b) => b.closest('.card').dataset.cardId).join();
    ok(openCards() === '', 'every card closed by default');
    await click('#card-combat-toggle'); await click('#card-skills-toggle');
    ok(openCards() === 'combat,skills' && JSON.parse(localStorage.getItem('wasd.cardOpen.v1')).join() === 'combat,skills', 'Combat and Skills opened and saved');
    location.hash = '#/card/equipment'; await tick(150); location.hash = '#/'; await tick(150);
    ok(openCards() === 'combat,skills', 'still open after leaving the hub and coming back');
    await click('#card-combat-toggle');
    location.hash = '#/characters'; await tick(150); location.hash = '#/'; await tick(150);
    ok(openCards() === 'skills', 'a closed card stays closed');
    WASD.hub.resetOrder(); await tick();
    ok(openCards() === '' && localStorage.getItem('wasd.cardOpen.v1') === '[]', 'Reset order closes every card');

    // ---------- Ability score methods ----------
    const toScores = async () => {
      await click('#new-character');
      typeIn('#char-name-input', 'Test'); await click('#wizard-next');
      await click('#className-Fighter'); await click('#wizard-next');
      await click('#race-Human'); await click('#wizard-next'); await click('#wizard-next');
    };
    await toScores();
    ok(heading() === 'Step 5 of 6: Ability scores' && $('#scoreMethod-array').checked, 'standard array is the default method');
    ok(['scoreMethod-array', 'scoreMethod-roll4', 'scoreMethod-roll3', 'scoreMethod-manual'].every((id) => $('#' + id) && $(`label[for="${id}"]`)), 'four labelled methods');

    // 4d6 drop lowest. Dice come up 1, 6, 1, 6 ... : each score is 6+6+1 = 13 (one 1 dropped).
    await click('#scoreMethod-roll4');
    await click('#wizard-next');
    ok(/Roll your six scores first/.test(err()) && document.activeElement.id === 'roll-scores', 'must roll first');
    await forceSeq([1, 6], () => click('#roll-scores'));
    ok($('.rolled-list').children.length === 6 && /13: rolled 1, 6, 1 and 6 \(dropped a 1\)/.test($('.rolled-list').textContent), 'six rolls listed with the dropped die: ' + $('.rolled-list li').textContent);
    ok(/Rolled 13, 13, 13, 13, 13 and 13/.test($('#wizard-live').textContent), 'roll announced in the dialog');
    // Reroll 1s: every 1 is rolled again (comes up 6), so each score is 6+6+6 = 18.
    await click('#reroll-ones');
    ok($('#reroll-ones').checked && document.activeElement.id === 'reroll-ones', 'Reroll 1s on, focus kept');
    await forceSeq([1, 6], () => click('#roll-scores'));
    ok(/^18: rolled 6, 6, 6 and 6 \(dropped a 6\)/.test($('.rolled-list li').textContent.trim()), 'reroll 1s: ' + $('.rolled-list li').textContent.trim());
    await click('#suggest-scores');
    ok($('#score-str').value === '18' && $('#score-cha').value === '18', 'suggested order fills the rolled scores');
    await click('#wizard-next');
    ok(heading() === 'Step 6 of 6: Review' && /STR 19/.test($('#wizard-body').innerText), 'rolled 18 + Human 1 = 19 in the review');
    await click('#wizard-back');

    // 3d6: dice all come up 3, so each score is 9. Duplicates are fine as long as each roll is used once.
    await click('#scoreMethod-roll3');
    ok(!$('.rolled-list'), 'switching method starts fresh');
    await click('#reroll-ones'); // off again
    await forceSeq([3], () => click('#roll-scores'));
    ok(/9: rolled 3, 3 and 3/.test($('.rolled-list').textContent) && !/dropped/.test($('.rolled-list').textContent), '3d6 rolls, nothing dropped');
    await click('#suggest-scores'); await click('#wizard-next');
    ok(heading() === 'Step 6 of 6: Review' && /STR 10/.test($('#wizard-body').innerText), '3d6: 9 + Human 1 = 10');
    await click('#wizard-back');

    // A rolled list with different numbers: each number can only be used as often as it was rolled.
    await forceSeq([6, 5, 4, 3, 2, 1, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1], () => click('#roll-scores'));
    const totals = [...document.querySelectorAll('.rolled-list strong')].map((x) => x.textContent);
    pick('#score-str', totals[0]); await tick(); pick('#score-dex', totals[0]); await tick();
    ['con', 'int', 'wis', 'cha'].forEach((k, i) => { pick('#score-' + k, totals[i + 1]); });
    await tick(); await click('#wizard-next');
    const sameTwice = totals.filter((t) => t === totals[0]).length > 1;
    ok(sameTwice ? heading() === 'Step 6 of 6: Review' : /is used for both Strength and Dexterity/.test(err()), 'a roll can\'t be used twice: ' + (err() || heading()));

    // Typed scores: 3 to 18 only.
    if (heading() === 'Step 6 of 6: Review') await click('#wizard-back');
    await click('#scoreMethod-manual');
    ok(['str', 'dex', 'con', 'int', 'wis', 'cha'].every((k) => $('#manual-' + k) && $('#manual-' + k).type === 'number' && $(`label[for="manual-${k}"]`)), 'six labelled number fields');
    typeIn('#manual-str', '2'); await tick();
    await click('#wizard-next');
    ok(/Enter a whole number from 3 to 18 for Strength/.test(err()) && document.activeElement.id === 'manual-str', 'out-of-range score rejected');
    [['str', 17], ['dex', 12], ['con', 16], ['int', 8], ['wis', 11], ['cha', 9]].forEach(([k, v]) => typeIn('#manual-' + k, String(v)));
    await tick();
    ok(/17 \+1 Human = 18/.test($('#manual-str-result').textContent), 'racial bonus shown next to a typed score');
    await click('#wizard-next');
    // Human Fighter, typed: Con 16+1 = 17 (+3): HP 10+3 = 13.
    const review = $('#wizard-body').innerText.replace(/\s+/g, ' ');
    ok(heading() === 'Step 6 of 6: Review' && /Hit points 13/.test(review) && /STR 18/.test(review), 'typed scores used: HP 13, STR 18');
    await click('#wizard-cancel');

    // ---------- Halfling Lucky (SRD 5.1) ----------
    const build = (className, race) => { const f = { charName: 'Pip', className, race }; Object.entries(WASD.classData[className].suggested).forEach(([k, v]) => { f['score-' + k] = String(v); }); return WASD.newCharacter.build(f); };
    const d20 = async (seq, mode) => { let d; WASD.rollMode = mode || 'normal'; await forceSeq(seq, async () => { d = WASD.d20(); }); return d; };
    WASD.addCharacter(build('Wizard', 'Halfling')); location.hash = '#/card/combat'; await tick(150);
    let d = await d20([1, 12]);
    ok(d.roll === 12 && d.text === '12, Lucky rerolled a 1 into 12', 'a 1 is rerolled: ' + d.text);
    ok((await d20([1, 1, 15])).roll === 1, 'the new roll counts, even another 1');
    ok((await d20([2, 12])).roll === 2, 'only a 1 is rerolled');
    d = await d20([1, 13, 17], 'advantage');
    ok(d.roll === 17 && d.text === '17 (advantage: 17 and 13), Lucky rerolled a 1 into 17', 'with advantage: ' + d.text);
    ok((await d20([1, 1, 9, 15], 'disadvantage')).roll === 1, 'two 1s: only one die is rerolled');
    ok(/all spell slots/.test($('#rest-hint').textContent) && !/pact/.test($('#rest-hint').textContent), 'a Wizard’s rest hint: spell slots, no pact slots');
    WASD.addCharacter(build('Warlock', 'Human')); await tick(150);
    ok((await d20([1, 12])).roll === 1, 'other races keep their 1');
    ok(/your pact slots come back/.test($('#rest-hint').textContent), 'a Warlock’s rest hint: pact slots');
    const bow = WASD.character.combat.attacks.find((a) => a.name === 'Light crossbow');
    ok(!bow || (bow.range === '80/320 ft' && /^Ammunition, loading, two-handed/.test(bow.note)), 'range shown once: ' + (bow ? `${bow.range} · ${bow.note}` : 'no crossbow'));
  } catch (e) { log('EXCEPTION', e.stack); }
  const pre = document.createElement('pre'); pre.id = 'test-out'; pre.textContent = out.join('\n'); document.body.appendChild(pre);
})();
