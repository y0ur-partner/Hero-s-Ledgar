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
    ok([...document.querySelectorAll('#theme-list input')].map((i) => i.value).join() === 'parchment,dark,contrast,volcanic,forest,arcane', 'theme order: Volcanic above Forest');
    ok(getComputedStyle(document.documentElement).getPropertyValue('--color-accent').trim() === '#7a4219', 'Parchment primary is brown');
    await click('#settings-btn');
    ok(!!$('#theme-volcanic') && /Volcanic/.test($('label[for="theme-volcanic"]').textContent), 'Volcanic is in the theme list');
    await click('#theme-volcanic');
    ok(document.documentElement.dataset.theme === 'volcanic' && bg() === 'rgb(250, 247, 242)'
      && getComputedStyle(document.documentElement).getPropertyValue('--color-accent').trim() === '#9b1c1c', 'Volcanic has the old crimson palette');
    ok(/Volcanic theme on/.test($('#settings-live').textContent), 'theme change announced');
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
    location.hash = '#/'; await tick(150);

    // ---------- Ability score methods ----------
    const toScores = async () => {
      await click('#new-character');
      typeIn('#char-name-input', 'Test'); await click('#wizard-next');
      await click('#className-Fighter'); await click('#wizard-next');
      await click('#race-Human'); await click('#wizard-next');
    };
    await toScores();
    ok(heading() === 'Step 4 of 5: Ability scores' && $('#scoreMethod-array').checked, 'standard array is the default method');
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
    ok(heading() === 'Step 5 of 5: Review' && /STR 19/.test($('#wizard-body').innerText), 'rolled 18 + Human 1 = 19 in the review');
    await click('#wizard-back');

    // 3d6: dice all come up 3, so each score is 9. Duplicates are fine as long as each roll is used once.
    await click('#scoreMethod-roll3');
    ok(!$('.rolled-list'), 'switching method starts fresh');
    await click('#reroll-ones'); // off again
    await forceSeq([3], () => click('#roll-scores'));
    ok(/9: rolled 3, 3 and 3/.test($('.rolled-list').textContent) && !/dropped/.test($('.rolled-list').textContent), '3d6 rolls, nothing dropped');
    await click('#suggest-scores'); await click('#wizard-next');
    ok(heading() === 'Step 5 of 5: Review' && /STR 10/.test($('#wizard-body').innerText), '3d6: 9 + Human 1 = 10');
    await click('#wizard-back');

    // A rolled list with different numbers: each number can only be used as often as it was rolled.
    await forceSeq([6, 5, 4, 3, 2, 1, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1], () => click('#roll-scores'));
    const totals = [...document.querySelectorAll('.rolled-list strong')].map((x) => x.textContent);
    pick('#score-str', totals[0]); await tick(); pick('#score-dex', totals[0]); await tick();
    ['con', 'int', 'wis', 'cha'].forEach((k, i) => { pick('#score-' + k, totals[i + 1]); });
    await tick(); await click('#wizard-next');
    const sameTwice = totals.filter((t) => t === totals[0]).length > 1;
    ok(sameTwice ? heading() === 'Step 5 of 5: Review' : /is used for both Strength and Dexterity/.test(err()), 'a roll can\'t be used twice: ' + (err() || heading()));

    // Typed scores: 3 to 18 only.
    if (heading() === 'Step 5 of 5: Review') await click('#wizard-back');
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
    ok(heading() === 'Step 5 of 5: Review' && /Hit points 13/.test(review) && /STR 18/.test(review), 'typed scores used: HP 13, STR 18');
    await click('#wizard-cancel');
  } catch (e) { log('EXCEPTION', e.stack); }
  const pre = document.createElement('pre'); pre.id = 'test-out'; pre.textContent = out.join('\n'); document.body.appendChild(pre);
})();
