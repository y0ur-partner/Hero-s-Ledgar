/*
 * IDENTITY CARD: name, race, subrace, class, level, background, the
 * character's Level history (restore an earlier level) and Export.
 * OWNER: Person C
 *
 * Every Level Up saves the level being left (WASD.saveSnapshot). Restoring a
 * level asks first; the level you leave is saved too, so you can switch back.
 * Import and the full character list are on the Characters page (js/characters.js).
 */
(function (WASD) {
  'use strict';

  WASD.actions['restore-level'] = async (el) => {
    const level = Number(el.dataset.level);
    const ch = WASD.character;
    const name = ch.identity.name;
    const now = ch.identity.level;
    const ok = await WASD.confirm({
      opener: el,
      title: `Restore ${name} to level ${level}?`,
      message: `${name}'s sheet goes back to how it was at level ${level}. The current level ${now} sheet is kept in Level history, so you can switch back.`,
      confirmLabel: `Restore level ${level}`,
    });
    if (!ok) { WASD.announce('Nothing changed.'); return; }
    WASD.restoreLevel(level);
    const after = WASD.character;
    WASD.announce(`${name} is level ${after.identity.level} again. HP ${after.combat.hp.current} of ${after.combat.hp.max}. Level ${now} is saved in Level history.`);
  };

  WASD.registerCard({
    id: 'identity',
    title: 'Identity',
    icon: 'user',

    summary(ch) {
      const id = ch.identity;
      return `${id.raceLabel} ${id.className} ${id.level} · ${id.background}`;
    },

    render(ch, ctx) {
      const { esc } = WASD;
      const id = ch.identity;
      const h = ctx.sub;
      const history = WASD.getHistory();
      const rows = history.map((s) => `
        <li class="item-row">
          <span>Level ${s.level}${s.savedAt ? ` <span class="muted">(saved ${esc(s.savedAt)})</span>` : ''}</span>
          <button type="button" class="btn btn--small" id="restore-level-${s.level}" data-action="restore-level" data-level="${s.level}"
                  aria-label="Restore ${esc(id.name)} to level ${s.level}" aria-haspopup="dialog">Restore</button>
        </li>`).join('');

      return `
        <dl class="pair-list">
          <div><dt>Name</dt><dd>${esc(id.name)}</dd></div>
          <div><dt>Race</dt><dd>${esc(id.race)}</dd></div>
          <div><dt>Subrace</dt><dd>${id.subrace ? esc(id.subrace) : 'None'}</dd></div>
          <div><dt>Class</dt><dd>${esc(id.className)}${id.subclass ? ` (${esc(id.subclass)})` : ''}</dd></div>
          <div><dt>Level</dt><dd>${id.level}</dd></div>
          <div><dt>Background</dt><dd>${esc(id.background)}</dd></div>
          <div><dt>Alignment</dt><dd>${esc(id.alignment)}</dd></div>
          <div><dt>Experience</dt><dd>${id.experience} XP</dd></div>
        </dl>
        <${h}>Level history</${h}>
        ${history.length
          ? `<p class="hint">Each Level Up saves the level before it. Restore one to go back; the level you leave is kept.</p><ul class="item-list">${rows}</ul>`
          : '<p class="muted">No earlier levels saved yet. Each Level Up saves the level before it.</p>'}
        <${h}>Character file</${h}>
        <p class="hint" id="file-hint">Save this character, with its level history, as a file on your device. Import files on the <a href="#/characters">Characters page</a>.</p>
        <div class="button-row">
          <button type="button" class="btn btn--small" id="export-character" data-action="export-character" aria-describedby="file-hint">Export character</button>
        </div>`;
    },
  });
})(window.WASD);
