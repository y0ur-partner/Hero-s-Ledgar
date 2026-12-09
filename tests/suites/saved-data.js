// Saved-data suite (with saved-data-head.js): old, corrupt and unknown saved data must never break the app.
const out = [];
const ok = (c, m) => out.push((c ? 'PASS ' : 'FAIL ') + m);
const errors = [];
window.addEventListener('error', (e) => errors.push(e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno));
const $ = (s) => document.querySelector(s);
const tick = (ms) => new Promise((r) => setTimeout(r, ms || 100));
const click = async (s) => { $(s).click(); await tick(); };
const type = (s, v) => { $(s).value = v; $(s).dispatchEvent(new Event('input', { bubbles: true })); };
const startShown = () => !$('#start-screen').hidden && !!$('#start-new') && document.querySelectorAll('.card').length === 0;
(async () => {
  try {
    const q = location.search;
    if (q.includes('old=1') || q.includes('badjson=1')) {
      ok(errors.length === 0, 'app loads without errors: ' + errors.join(' | '));
      ok(!WASD.hasCharacter() && startShown(), 'unusable saved data is ignored: start screen shown');
      ok($('#char-name').textContent === 'No character yet' && $('#header-stats').hidden, 'header says there is no character');
      if (q.includes('badjson')) ok(document.documentElement.dataset.theme === 'contrast', 'unknown saved theme falls back to High contrast: ' + document.documentElement.dataset.theme);
      // The app still works: create a character from the start screen.
      ok(WASD.listCharacters().length === 0, 'no characters');
    } else if (q.includes('v2=1')) {
      ok(errors.length === 0, 'app loads without errors: ' + errors.join(' | '));
      const list = WASD.listCharacters();
      ok(list.length === 1 && list[0].name === 'Kira' && WASD.raw.combat.hp.current === 12, 'single saved character moved into the Characters list, HP kept (12)');
      ok(localStorage.getItem('wasd.character.v2') === null, 'old save key removed after moving (no duplicate on next load)');
      ok(JSON.parse(localStorage.getItem('wasd.roster.v1')).characters.length === 1, 'saved in the new list');
    } else if (q.includes('badroster=1')) {
      ok(errors.length === 0, 'app loads without errors: ' + errors.join(' | '));
      const list = WASD.listCharacters();
      ok(document.documentElement.dataset.theme === 'dark', 'first visit on a dark device: Dark');
      ok(list.length === 1 && list[0].name === 'Kira' && WASD.raw.identity.name === 'Kira', 'broken entry skipped, good one opened');
      const kept = () => (JSON.parse(localStorage.getItem('wasd.roster.v1')).unreadable || []).map((c) => c.id).join();
      WASD.updateCharacter((r) => { r.combat.hp.temp = 1; }); await tick();
      ok(kept() === 'broken,newer', 'characters this version can’t read are kept, not deleted: ' + kept());
      ok(WASD.getHistory().length === 0, 'broken level history entry skipped');
      ok(document.querySelectorAll('.card').length === 7, 'hub shows 7 cards');
    } else {
      ok(!WASD.hasCharacter() && startShown(), 'empty storage: start screen');
      ok(document.documentElement.dataset.theme === 'contrast' && $('#theme-contrast') === $('#theme-list input'), 'first visit: High contrast, first in the list');
      // R2: temp HP field shows stale number after temp HP is used up
      WASD.resetCharacter(); await tick();
      type('#temp-hp', '5'); await click('#temp-set');
      type('#hp-amount', '8'); await click('#hp-damage');
      ok(WASD.raw.combat.hp.temp === 0, 'temp HP used up');
      ok($('#temp-hp').value === '0', 'temp field shows current temp HP (shows "' + $('#temp-hp').value + '")');
      // R3: an error message must not carry over to a different character
      type('#hp-amount', 'abc'); await click('#hp-heal');
      ok(!!$('#hp-error'), 'error shown');
      WASD.addCharacter(window.KIRA); await tick(150);
      ok(!$('#hp-error'), 'error cleared when another character opens');
      ok($('#hp-amount').value === '1', 'amount back to 1 (is "' + $('#hp-amount').value + '")');
      ok(errors.length === 0, 'no JS errors: ' + errors.join(' | '));
    }
  } catch (e) { out.push('EXCEPTION ' + e.stack); }
  const pre = document.createElement('pre'); pre.id = 'test-out'; pre.textContent = out.join('\n'); document.body.appendChild(pre);
})();
