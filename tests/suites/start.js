// Start suite (?firstrun): a first-time visitor with empty storage. The tutorial opens by itself and ends
// with "Create my first character"; the start screen, Help page and change log work with no character.
const out = [];
const log = (...a) => out.push(a.join(' '));
const ok = (cond, msg) => log(cond ? 'PASS' : 'FAIL', msg);
window.addEventListener('error', (e) => log('JSERROR', e.message, e.filename + ':' + e.lineno));
const $ = (s) => document.querySelector(s);
const tick = (ms) => new Promise((r) => setTimeout(r, ms || 100));
const click = async (sel) => { const el = $(sel); if (!el) { log('FAIL missing', sel); return; } el.click(); await tick(); };
const status = () => $('#status').textContent;
const heading = () => $('#wizard-heading').textContent;
const phase = sessionStorage.getItem('phase') || 'one';

(async () => {
  try {
    if (phase === 'one') {
      // ---------- First visit ----------
      ok(!WASD.hasCharacter() && WASD.listCharacters().length === 0, 'no character on a first visit (no Kira)');
      ok($('#wizard-dialog').open && $('#wizard-kicker').textContent === 'Tutorial' && heading() === 'Step 1 of 6: Welcome', 'tutorial opens by itself: ' + heading());
      ok(localStorage.getItem('wasd.tutorialSeen.v1') === '1', 'remembered as seen');
      ok($('#wizard-back').hidden, 'no Back on step 1');
      for (let i = 2; i <= 6; i++) await click('#wizard-next');
      ok(heading() === 'Step 6 of 6: Make it yours' && $('#wizard-next').textContent === 'Create my first character', 'last step offers "Create my first character"');
      await click('#wizard-back');
      ok(heading() === 'Step 5 of 6: The bottom bar' && document.activeElement.id === 'wizard-heading', 'Back works, focus on the step heading');
      await click('#wizard-next'); await click('#wizard-next'); await tick(150);
      ok($('#wizard-dialog').open && $('#wizard-kicker').textContent === 'New character' && heading() === 'Step 1 of 6 to 9: Name', 'finishing the tutorial starts New character (a class that casts adds up to 3 steps)');
      await click('#wizard-cancel'); await tick(150);
      ok(!$('#wizard-dialog').open && document.activeElement.id === 'start-new', 'cancel: focus on "Create a character"');

      // ---------- Start screen ----------
      ok(!$('#start-screen').hidden && document.querySelectorAll('.card').length === 0 && $('#hub-actions').hidden, 'start screen instead of cards and the hub toolbar');
      ok(/Welcome to\s*Hero's Ledger/.test($('#hub-title').textContent) && document.title === "Welcome · Hero's Ledger", 'heading and tab title: ' + document.title);
      ok($('#char-name').textContent === 'No character yet' && $('#header-stats').hidden, 'header: no character');
      ok(!!$('#start-import') && $('label[for="start-import"]') && !!$('#start-tour'), 'Import field and tutorial button, both labelled');
      location.hash = '#/card/combat'; await tick(150);
      ok(!$('#start-screen').hidden && $('#view-card').hidden, 'a card address with no character shows the start screen');
      $('#level-up-btn').focus(); await click('#level-up-btn');
      ok(!$('#wizard-dialog').open && /no character to level up/.test(status()), 'Level Up explains: ' + status());
      await click('#open-quick-page');
      ok($('#quick-page').open && /No character yet/.test($('#quick-page-list').textContent) && document.activeElement.id === 'close-quick-page', 'Quick Page says there is no character, focus on Close');
      await click('#close-quick-page');

      // ---------- Help page and What's new ----------
      await click('#help-link'); await tick(150);
      ok(location.hash === '#/help' && $('#page-view-title').textContent === 'Help' && document.activeElement.id === 'page-view-title', 'Help page, focus on its heading (' + (document.activeElement && document.activeElement.id) + ', ' + location.hash + ')');
      const entries = document.querySelectorAll('.changelog-entry');
      ok(entries.length === WASD.changelog.length && entries.length >= 5 && entries[0].querySelector('h3').textContent.includes(WASD.changelog[0].title), `What's new lists ${entries.length} entries, newest first`);
      ok([...document.querySelectorAll('#page-view-body h2')].map((h) => h.textContent).join('|') === "Tutorial|Keyboard|Your own content|Notes and paper|Use it offline|What's new", 'sections: Tutorial, Keyboard, Your own content, Notes and paper, Use it offline, What\'s new');
      await click('#help-tutorial');
      ok($('#wizard-dialog').open && heading() === 'Step 1 of 6: Welcome', 'tutorial reopens from Help');
      $('#wizard-dialog').dispatchEvent(new Event('cancel', { cancelable: true })); await tick(150);
      ok(!$('#wizard-dialog').open && document.activeElement.id === 'help-tutorial' && /Tutorial closed/.test(status()), 'Escape closes it, focus back on the button');

      // ---------- Create a character from the start screen ----------
      location.hash = '#/'; await tick(150);
      await click('#start-new');
      const set = (sel, v, ev) => { $(sel).value = v; $(sel).dispatchEvent(new Event(ev || 'input', { bubbles: true })); };
      set('#char-name-input', 'Rook'); await click('#wizard-next');
      await click('#className-Fighter'); await click('#wizard-next');
      await click('#race-Human'); await click('#wizard-next'); await click('#wizard-next'); // Skills: the Fighter's usual picks
      await click('#suggest-scores'); await click('#wizard-next'); await click('#wizard-next'); await tick(200);
      // Human Fighter: Con 14+1=15 (+2): HP 10+2=12. Chain mail 16.
      ok(WASD.hasCharacter() && WASD.raw.identity.name === 'Rook' && WASD.character.combat.hp.max === 12 && WASD.character.combat.armorClass === 16, 'created Rook: HP 12, AC 16');
      ok($('#start-screen').hidden && document.querySelectorAll('.card').length === 7 && !$('#hub-actions').hidden, 'hub with 7 cards after creating');
      ok(document.activeElement && document.activeElement !== document.body, 'focus not lost after the start screen closes (' + document.activeElement.id + ')');
      ok($('#char-name').textContent === 'Rook' && document.title === "Rook · Hero's Ledger", 'header and title: ' + document.title);
      await click('#help-link'); await click('#help-tutorial');
      for (let i = 2; i <= 6; i++) await click('#wizard-next');
      ok($('#wizard-next').textContent === 'Finish', 'with a character, the tutorial ends with "Finish"');
      await click('#wizard-next'); await tick(150);
      ok(!$('#wizard-dialog').open && /Tutorial finished/.test(status()), 'finish: ' + status());
      ok(errors().length === 0, 'no JS errors');
      sessionStorage.setItem('phase', 'two');
      sessionStorage.setItem('results', out.join('\n'));
      location.reload();
      return;
    }
    // ---------- Second visit (real reload) ----------
    out.push(...(sessionStorage.getItem('results') || '').split('\n'));
    ok(!$('#wizard-dialog').open, 'the tutorial does not open again on the next visit');
    ok(WASD.raw && WASD.raw.identity.name === 'Rook', 'Rook is still there after a reload');
  } catch (e) { log('EXCEPTION', e.stack); }
  sessionStorage.clear();
  const pre = document.createElement('pre'); pre.id = 'test-out'; pre.textContent = out.join('\n'); document.body.appendChild(pre);
})();
function errors() { return out.filter((l) => l.startsWith('JSERROR')); }
