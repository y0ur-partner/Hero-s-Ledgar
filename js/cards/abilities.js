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

  WASD.lastCheck = null; // { what, roll, rollText, mod, total, note } or { what, failed: 'Stunned' }
  document.addEventListener('wasd:character-replaced', () => { WASD.lastCheck = null; });

  /**
   * Draw the last check again. An initiative roll is also saved with the character: it counts for the whole
   * fight, so it stays in the Initiative box until a rest, Clear or a new roll.
   */
  WASD.showCheck = function () {
    const { what, roll, total } = WASD.lastCheck;
    if (what === 'Initiative') WASD.updateCharacter((raw) => { raw.combat.initiativeRoll = { roll, total }; });
    else WASD.refresh();
  };

  /**
   * Roll a d20 for an ability check, saving throw or skill check, then show and announce it.
   *   opts.effects  { adv, dis, fail } from the rules (conditions, exhaustion, load, untrained armor)
   *   opts.always   armor that always gives disadvantage on this check (Stealth)
   *   opts.minRoll  Reliable Talent
   *   opts.typed    the d20 roll from real dice, instead of rolling here
   *   opts.minTotal Indomitable Might: the lowest a Strength check total can be
   */
  WASD.rollCheck = function (what, mod, opts) {
    const { effects, always, minRoll, minTotal, typed } = opts || {};
    const prefix = (opts && opts.prefix) || '';
    const again = { what, mod, opts: { ...opts, prefix: '' }, mode: WASD.rollMode, skip: WASD.rollSkip }; // for rerolls (Indomitable, Diamond Soul)
    // Stunned, paralyzed...: Strength and Dexterity saves fail without a roll.
    if (effects && effects.fail.length && !WASD.rollSkip) {
      WASD.lastCheck = { what, failed: WASD.listNames(effects.fail) };
      WASD.refresh();
      WASD.announce(`${what}: fails automatically (${WASD.lastCheck.failed}). No roll.`);
      return;
    }
    const d = typed ? { roll: typed, text: `${typed} (your dice)` } : WASD.d20(effects, always); // honours Advantage / Disadvantage for this one roll
    // Reliable Talent (Rogue 11): a d20 roll of 9 or lower counts as 10.
    if (minRoll && d.roll < minRoll) { d.text += `, counts as ${minRoll} (Reliable Talent)`; d.roll = minRoll; }
    const roll = d.roll;
    const total = Math.max(roll + mod, minTotal || 0);
    const notes = [roll === 20 ? 'Natural 20.' : roll === 1 ? 'Natural 1.' : '', total > roll + mod ? `Indomitable Might: ${roll + mod} counts as your Strength score, ${total}.` : ''];
    if (what === 'Initiative' && WASD.powers) notes.push(WASD.powers.onInitiative()); // Perfect Self, Superior Inspiration
    const note = notes.filter(Boolean).join(' ');
    WASD.lastCheck = { what, roll, rollText: d.text, mod, total, note, again, save: /saving throw$/.test(what) };
    WASD.rollLog.add({ title: what, total, detail: `d20 rolled ${d.text}, ${WASD.signed(mod)}${note ? `. ${note}` : ''}` });
    WASD.showCheck();
    WASD.announce(`${prefix}${what}: rolled ${d.text}, ${WASD.signed(mod)}, total ${total}.${note ? ` ${note}` : ''}`);
  };

  /** "Last roll" line for the Abilities and Skills cards, with powers that change it (key keeps ids unique per card). */
  WASD.lastCheckHTML = function (key) {
    const c = WASD.lastCheck;
    if (!c) return '';
    if (c.failed) return `<p class="check-result"><strong>Last roll:</strong> ${WASD.esc(c.what)} <strong>fails automatically</strong> (${WASD.esc(c.failed)}). No roll.</p>`;
    return `<p class="check-result" id="last-check-${key}" tabindex="-1"><strong>Last roll:</strong> ${WASD.esc(c.what)} <strong>${c.total}</strong>
      (d20 rolled ${WASD.esc(c.rollText || String(c.roll))}, ${WASD.signed(c.mod)})${c.note ? ` ${WASD.esc(c.note)}` : ''}</p>${WASD.powers.afterRollHTML(key)}`;
  };

  /** A bonus you can press to roll it (opts as for rollCheck). The visible "+3" is part of the button's name. */
  WASD.rollButton = function (id, what, mod, opts) {
    const { effects, always, minRoll, minTotal } = opts || {};
    const active = effects && (effects.adv.length || effects.dis.length || effects.fail.length);
    return `<button type="button" class="btn btn--small roll-chip" id="${id}" data-action="roll-check"
      data-what="${WASD.esc(what)}" data-mod="${mod}"${always ? ` data-always="${WASD.esc(always)}"` : ''}${active ? ` data-effects="${WASD.esc(JSON.stringify(effects))}"` : ''}${minRoll ? ` data-min="${minRoll}"` : ''}${minTotal ? ` data-min-total="${minTotal}"` : ''} aria-label="Roll ${WASD.esc(what)}, ${WASD.signed(mod)}">${WASD.icon('dice')}<span>${WASD.signed(mod)}</span></button>`;
  };

  WASD.actions['roll-check'] = (el) => WASD.rollCheck(el.dataset.what, Number(el.dataset.mod), {
    effects: el.dataset.effects ? JSON.parse(el.dataset.effects) : null,
    always: el.dataset.always || '',
    minRoll: Number(el.dataset.min || 0),
    minTotal: Number(el.dataset.minTotal || 0),
  });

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
          <td>${WASD.rollButton(`check-${a.key}`, `${a.name} check`, a.check, { effects: a.checkEffects, minTotal: a.minTotal })}</td>
          <td>${WASD.rollButton(`save-${a.key}`, `${a.name} saving throw`, a.save, { effects: a.saveEffects })}${a.saveProficient ? ' <span class="tag">proficient</span>' : ''}</td>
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
        ${WASD.lastCheckHTML('abilities')}`;
    },
  });
})(window.WASD);
