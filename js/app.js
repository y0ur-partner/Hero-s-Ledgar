/*
 * app.js: bootstrap. Loads the characters, fills the header, starts the router,
 * and opens the tutorial on a player's first visit.
 * OWNER: Person A
 * Loaded LAST in index.html.
 */
(function (WASD) {
  'use strict';

  // Loads the player's characters from localStorage. A first-time visitor has none.
  WASD.loadCharacter();
  document.dispatchEvent(new Event('wasd:ready'));

  /** Header zone: character name plus three stat tiles (Level, HP, AC unless changed in Settings). */
  WASD.renderHeader = function () {
    const ch = WASD.character;
    const stats = document.getElementById('header-stats');
    document.getElementById('char-name').textContent = ch ? `${ch.identity.name}${WASD.inPractice && WASD.inPractice() ? ' (practice, not saved)' : ''}` : 'No character yet';
    stats.hidden = !ch;
    stats.innerHTML = ch ? WASD.settings.headerTiles(ch)
      // A label with several lines (the Level tile: a line per class): a pause between them for screen readers.
      .map((t) => `<div class="header-stat"><dt>${[].concat(t.label).map((l) => WASD.esc(l)).join('<span class="visually-hidden">; </span><br>')}</dt><dd>${t.value}</dd></div>`).join('') : '';
  };

  /** Called after every change to the characters. */
  WASD.refresh = function () {
    WASD.renderHeader();
    WASD.router.refresh();
    document.dispatchEvent(new Event('wasd:refreshed')); // e.g. the guided practice checks its task
  };

  WASD.renderHeader();
  WASD.router.start();

  // Work offline: save the app's files in the browser (only over https, e.g. GitHub Pages).
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(() => { /* offline support is optional */ });
  }

  // First visit: show the tutorial once. It ends with "Create my first character".
  if (!WASD.help.seen()) WASD.help.openTutorial(document.getElementById('start-tour') || document.getElementById('help-link'));
})(window.WASD);
