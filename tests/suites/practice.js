// Practice suite: guided practice. A practice character in memory only (the saved roster never
// changes), the guide panel, each task finishing by itself through the real controls, Show me,
// Skip this step, End practice, and a real character ending practice.
const out = [];
const log = (...a) => out.push(a.join(' '));
const ok = (cond, msg) => log(cond ? 'PASS' : 'FAIL', msg);
window.addEventListener('error', (e) => log('JSERROR', e.message, e.filename + ':' + e.lineno));
const $ = (s) => document.querySelector(s);
const tick = (ms) => new Promise((r) => setTimeout(r, ms || 100));
const click = async (sel) => { const el = $(sel); if (!el) { log('FAIL missing', sel); return; } el.click(); await tick(); };
const title = () => ($('#practice-title') || { textContent: '' }).textContent.replace(/\s+/g, ' ').trim();
const live = () => ($('#practice-live') || { textContent: '' }).textContent;
const typeIn = (sel, v) => { const el = $(sel); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); };
const saved = () => localStorage.getItem('wasd.roster.v1');

(async () => {
  try {
    WASD.resetCharacter(); WASD.hub.resetOrder(); location.hash = '#/'; await tick(150);
    const before = saved();

    // ---------- Start from Help ----------
    await click('#help-link'); await tick(150);
    ok(!!$('#help-practice') && /Nothing is saved/.test($('#page-view-body').textContent), 'Help offers guided practice');
    await click('#help-practice'); await tick(300);
    ok(WASD.inPractice() && WASD.character.identity.name === 'Practice Hero' && WASD.character.identity.className === 'Fighter', 'practice with a Human Fighter');
    ok(/Practice Hero \(practice, not saved\)/.test($('#char-name').textContent), 'header says it is practice: ' + $('#char-name').textContent);
    ok(!$('#practice-panel').hidden && $('#practice-panel').getAttribute('aria-label') === 'Guided practice' && document.activeElement.id === 'practice-title', 'panel shown, labelled region, focus on its title');
    ok(/step 1 of 7: Open the Combat page/.test(title()) && /Nothing is saved/.test(live()), 'step 1, announced: ' + title());
    ok(saved() === before && WASD.listCharacters().length === 1 && WASD.listCharacters()[0].name === 'Kira', 'the saved characters are untouched');

    // Step 1: Show me focuses Quick Page; opening the Combat page finishes it.
    await click('#practice-show'); await tick(250);
    ok(document.activeElement.id === 'open-quick-page' && document.activeElement.classList.contains('practice-target'), 'Show me: focus on Quick Page, outlined');
    location.hash = '#/card/combat'; await tick(250);
    ok(/step 2 of 7: Take damage/.test(title()) && /^Done: Open the Combat page\. Next, step 2 of 7: A goblin hits you for 7/.test(live()), 'step 1 done by itself: ' + live());

    // Step 2: take 7 damage. Fighter: Con 15 (+2), HP 12.
    typeIn('#hp-amount', '3'); await click('#hp-damage'); await tick(150);
    ok(/step 2 of 7/.test(title()), 'only 3 damage: not done yet');
    typeIn('#hp-amount', '7'); await click('#hp-damage'); await tick(150);
    ok(/step 3 of 7: Heal/.test(title()) && WASD.character.combat.hp.current === 2, 'took 7 more: step 3 (HP 12 - 3 - 7 = 2)');
    ok(saved() === before, 'practice damage is not saved');
    // Step 3: heal.
    typeIn('#hp-amount', '3'); await click('#hp-heal'); await tick(150);
    ok(/step 4 of 7: Roll to hit/.test(title()), 'healed: step 4');
    // Step 4 and 5: Show me finds the Longsword buttons.
    await click('#practice-show'); await tick(250);
    ok(document.activeElement.id === 'roll-hit-longsword', 'Show me: focus on Roll to hit (Longsword)');
    await click('#roll-hit-longsword'); await tick(150);
    ok(/step 5 of 7: Roll damage/.test(title()), 'rolled to hit: step 5');
    await click('#roll-dmg-longsword'); await tick(150);
    ok(/step 6 of 7: Saving throw with advantage/.test(title()), 'rolled damage: step 6');
    // Step 6: Show me opens the Abilities page and focuses Advantage.
    await click('#practice-show'); await tick(350);
    ok(location.hash === '#/card/abilities' && document.activeElement.id === 'roll-mode-abilities-advantage', 'Show me: Abilities page, focus on Advantage');
    await click('#save-str'); await tick(150);
    ok(/step 6 of 7/.test(title()), 'a save without advantage does not count');
    await click('#roll-mode-abilities-advantage'); await click('#save-str'); await tick(150);
    ok(/step 7 of 7: Level up/.test(title()), 'save with advantage: step 7');
    // Step 7: level up through the dialog.
    await click('#level-up-btn'); await click('#hp-method-average');
    for (let i = 0; i < 8 && $('#wizard-dialog').open; i++) await click('#wizard-next');
    await tick(200);
    ok(/Guided practice: finished/.test(title()) && /7 of 7 tasks done/.test($('#practice-panel').textContent) && /Practice finished/.test(live()), 'finished: 7 of 7');
    ok(saved() === before, 'still nothing saved after a level up');
    // The list of steps says what was done, in words.
    ok([...document.querySelectorAll('.practice-panel__list li')].every((li) => /^Done/.test(li.textContent.trim())), 'every step marked Done');

    // ---------- End practice ----------
    $('#practice-end').focus(); await click('#practice-end'); await tick(250);
    ok(!WASD.inPractice() && WASD.character.identity.name === 'Kira' && WASD.character.identity.level === 4 && $('#practice-panel').hidden, 'End practice: back to Kira, level 4');
    ok(document.activeElement.id === 'hub-title' && /Practice ended\. Nothing from practice was saved\./.test($('#status').textContent), 'focus on the hub heading, announced');
    ok(saved() === before, 'the saved roster is exactly as before');

    // ---------- Skip, and a real character ends practice ----------
    location.hash = '#/help'; await tick(150);
    await click('#help-practice'); await tick(300);
    $('#practice-skip').focus(); await click('#practice-skip'); await tick(100);
    ok(document.activeElement.id === 'practice-skip', 'focus stays on Skip after the panel redraws');
    ok(/step 2 of 7/.test(title()) && /^Step skipped\./.test(live()) && /Skipped\s*Open the Combat page/.test($('.practice-panel__list').textContent), 'Skip this step: step 2, the list says Skipped');
    $('.practice-panel__list').open = true; $('#practice-list').focus(); await click('#practice-skip');
    ok($('.practice-panel__list').open && document.activeElement.id === 'practice-list', 'the step list stays open and keeps focus when the panel is redrawn');
    for (let i = 0; i < 5; i++) { $('#practice-skip').focus(); await click('#practice-skip'); }
    ok(/finished/.test(title()) && document.activeElement.id === 'practice-title', 'skipping the last step: focus on the panel title (Skip is gone)');
    WASD.switchCharacter(WASD.listCharacters()[0].id); await tick(200);
    ok(!WASD.inPractice() && $('#practice-panel').hidden && WASD.character.identity.name === 'Kira', 'opening a real character ends practice and hides the panel');
    // "Create my own character" after practice without one: Cancel keeps focus on the page, and it never opens over another dialog.
    const toEnd = async () => {
      WASD.listCharacters().forEach((c) => WASD.deleteCharacter(c.id)); location.hash = '#/'; await tick(200);
      await click('#start-practice'); await tick(300); for (let i = 0; i < 7 && $('#practice-skip'); i++) await click('#practice-skip');
    };
    await toEnd(); await click('#practice-create'); await tick(300); ok($('#wizard-dialog').open, 'Create my own character opens New character');
    await click('#wizard-cancel'); ok(document.activeElement.id === 'start-new', 'Cancel: focus on Create a character, not lost');
    await toEnd(); $('#practice-create').click(); $('#roll-btn').click(); await tick(400); ok(document.querySelectorAll('dialog[open]').length === 1, 'it doesn’t open over another dialog'); await click('#close-roll');
    WASD.resetCharacter(); WASD.hub.resetOrder(); location.hash = '#/'; await tick(150);
  } catch (e) { log('EXCEPTION', e.stack); }
  const pre = document.createElement('pre'); pre.id = 'test-out'; pre.textContent = out.join('\n'); document.body.appendChild(pre);
})();
