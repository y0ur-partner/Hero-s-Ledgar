/*
 * ABILITIES & SAVING THROWS CARD
 * OWNER: Person B
 *
 * Every modifier and save is a button: press it to roll a d20 + that bonus.
 * WASD.rollCheck() is shared with the Skills card. The result is read out and
 * shown on the card ("Last roll").
 */
(function (WASD) {
  'use strict';

  WASD.lastCheck = null; // { what, roll, mod, total, note }
  document.addEventListener('wasd:character-replaced', () => { WASD.lastCheck = null; });

  /** Roll a d20 for an ability check, saving throw or skill check, then show and announce it. */
  WASD.rollCheck = function (what, mod, disadvantageFrom, minRoll) {
    const chosen = WASD.rollMode;
    const d = WASD.d20(!!disadvantageFrom); // honours Advantage / Disadvantage for this one roll
    if (disadvantageFrom) d.text += chosen === 'advantage' ? `, advantage cancelled by ${disadvantageFrom}` : `, from ${disadvantageFrom}`;
    // Reliable Talent (Rogue 11): a d20 roll of 9 or lower counts as 10.
    if (minRoll && d.roll < minRoll) { d.text += `, counts as ${minRoll} (Reliable Talent)`; d.roll = minRoll; }
    const roll = d.roll;
    const total = roll + mod;
    const note = roll === 20 ? 'Natural 20.' : roll === 1 ? 'Natural 1.' : '';
    WASD.lastCheck = { what, roll, rollText: d.text, mod, total, note };
    WASD.refresh();
    WASD.announce(`${what}: rolled ${d.text}, ${WASD.signed(mod)}, total ${total}.${note ? ` ${note}` : ''}`);
  };

  /** "Last roll" line for the Abilities and Skills cards. */
  WASD.lastCheckHTML = function () {
    const c = WASD.lastCheck;
    if (!c) return '';
    return `<p class="check-result"><strong>Last roll:</strong> ${WASD.esc(c.what)} <strong>${c.total}</strong>
      (d20 rolled ${WASD.esc(c.rollText || String(c.roll))}, ${WASD.signed(c.mod)})${c.note ? ` ${c.note}` : ''}</p>`;
  };

  /** A bonus you can press to roll it. The visible "+3" is part of the button's name. */
  WASD.rollButton = function (id, what, mod, disadvantageFrom, minRoll) {
    return `<button type="button" class="btn btn--small roll-chip" id="${id}" data-action="roll-check"
      data-what="${WASD.esc(what)}" data-mod="${mod}"${disadvantageFrom ? ` data-dis="${WASD.esc(disadvantageFrom)}"` : ''}${minRoll ? ` data-min="${minRoll}"` : ''} aria-label="Roll ${WASD.esc(what)}, ${WASD.signed(mod)}">${WASD.icon('dice')}<span>${WASD.signed(mod)}</span></button>`;
  };

  WASD.actions['roll-check'] = (el) => WASD.rollCheck(el.dataset.what, Number(el.dataset.mod), el.dataset.dis || '', Number(el.dataset.min || 0));

  WASD.registerCard({
    id: 'abilities',
    title: 'Abilities & Saves',
    icon: 'bolt',

    summary(ch) {
      const top = ch.abilities.reduce((best, a) => (a.score > best.score ? a : best));
      const saves = ch.abilities.filter((a) => a.saveProficient).map((a) => a.key.toUpperCase());
      return `${top.key.toUpperCase()} ${top.score} highest · Proficient saves: ${saves.join(', ')}`;
    },

    render(ch) {
      const { esc } = WASD;

      const rows = ch.abilities.map((a) => `
        <tr>
          <th scope="row">${esc(a.name)}</th>
          <td>${a.score} <span class="muted">(${WASD.signed(a.mod)})</span></td>
          <td>${WASD.rollButton(`check-${a.key}`, `${a.name} check`, a.check)}</td>
          <td>${WASD.rollButton(`save-${a.key}`, `${a.name} saving throw`, a.save)}${a.saveProficient ? ' <span class="tag">proficient</span>' : ''}</td>
        </tr>`).join('');

      return `
        <p class="hint">Press a check or a save to roll a d20 with it.</p>
        ${WASD.rollModeHTML('abilities')}
        <div class="table-scroll" tabindex="0" role="region" aria-label="Ability scores and saving throws">
        <table class="data-table">
          <caption class="visually-hidden">Ability scores and saving throws</caption>
          <thead>
            <tr><th scope="col">Ability</th><th scope="col">Score (modifier)</th><th scope="col">Check</th><th scope="col">Save</th></tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
        </div>
        ${WASD.lastCheckHTML()}`;
    },
  });
})(window.WASD);
