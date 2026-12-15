/*
 * ROLL action (bottom action bar): a free dice roller in a dialog.
 * OWNER: Person B
 *
 * Choose how many dice and a modifier, then press a die button to roll it.
 * The result shows every individual die AND the total, in text, and is
 * announced through the dialog's own live region (the page behind a modal
 * dialog is inert, so the action-bar status can't be heard while it is open).
 * Below it is the roll history: every roll on every card too (js/core/roll-log.js).
 * Attack to-hit and damage rolls live on the Combat card (cards/combat.js).
 */
(function (WASD) {
  'use strict';

  const dialog = document.getElementById('roll-dialog');
  const openBtn = document.getElementById('roll-btn');
  const countEl = document.getElementById('roll-count');
  const modEl = document.getElementById('roll-mod');
  const errorEl = document.getElementById('roll-error');
  const resultEl = document.getElementById('roll-result');
  const historyEl = document.getElementById('roll-history');
  const logEl = document.getElementById('roll-log');
  const clearEl = document.getElementById('roll-log-clear');
  const modal = WASD.modal(dialog);

  const DICE = [4, 6, 8, 10, 12, 20, 100];
  let clearTimer;

  document.getElementById('roll-dice').innerHTML = DICE.map((s) =>
    `<button type="button" class="btn die-btn" data-sides="${s}" aria-label="Roll d${s}">d${s}</button>`).join('');

  /** Show the error, tied to the field it is about (read out with it), and go to that field. No message: clear it. */
  function showError(msg, field) {
    errorEl.textContent = msg;
    errorEl.hidden = !msg;
    [countEl, modEl].forEach((el) => {
      el.removeAttribute('aria-invalid');
      el.removeAttribute('aria-describedby');
    });
    if (!msg) return;
    field.setAttribute('aria-invalid', 'true');
    field.setAttribute('aria-describedby', 'roll-error');
    field.focus();
  }

  function say(message) {
    // Clear then set, so the same text twice in a row is still announced.
    resultEl.textContent = '';
    clearTimeout(clearTimer);
    clearTimer = setTimeout(() => { resultEl.textContent = message; }, 50);
  }

  function rollDie(sides) {
    const countText = countEl.value.trim();
    const modText = modEl.value.trim() === '' ? '0' : modEl.value.trim();
    if (!/^\d+$/.test(countText) || Number(countText) < 1 || Number(countText) > 20) {
      showError('Number of dice must be a whole number from 1 to 20.', countEl);
      return;
    }
    if (!/^-?\d+$/.test(modText) || Math.abs(Number(modText)) > 99) {
      showError('Modifier must be a whole number from -99 to 99.', modEl);
      return;
    }
    showError('');

    const count = Number(countText);
    const mod = Number(modText);
    const rolls = WASD.dice.roll(count, sides);
    const total = WASD.dice.sum(rolls) + mod;

    const expr = `${count}d${sides}${mod ? WASD.signed(mod) : ''}`;
    const detail = `${expr}: rolled ${rolls.join(', ')}${mod ? `, modifier ${WASD.signed(mod)}` : ''}`;
    let note = '';
    if (sides === 20 && count === 1) {
      if (rolls[0] === 20) note = ' Natural 20.';
      else if (rolls[0] === 1) note = ' Natural 1.';
    }

    resultEl.dataset.total = String(total);
    say(`${detail}. Total ${total}.${note}`);
    document.getElementById('roll-total').textContent = String(total);
    document.getElementById('roll-detail').textContent = `${detail}${note}`;

    WASD.rollLog.add({ title: `Dice roller: ${expr}`, total, detail: `rolled ${rolls.join(', ')}${mod ? `, modifier ${WASD.signed(mod)}` : ''}${note ? `.${note}` : ''}` });
    showHistory();
  }

  /** "14:05", with the date when it wasn't today. */
  function when(at) {
    const d = new Date(at);
    const time = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    return d.toDateString() === new Date().toDateString() ? time : `${d.toLocaleDateString([], { day: 'numeric', month: 'short' })}, ${time}`;
  }
  function showHistory() {
    const list = WASD.rollLog.list();
    const { esc } = WASD;
    logEl.hidden = !list.length;
    clearEl.hidden = !list.length;
    document.getElementById('roll-log-hint').textContent = list.length
      ? `Every roll on every card, newest first: the last ${WASD.rollLog.MAX} at most. Kept in this browser until you clear it or open another character.`
      : 'No rolls yet. Attacks, checks, saves, spells and the dice above are all listed here.';
    historyEl.innerHTML = list.map((r) => `<li><strong>${esc(r.title)}</strong>${r.total ? `: ${esc(r.total)}` : ''} <span class="muted roll-log__time">${esc(when(r.at))}</span>${r.detail ? `<br>
      <span class="muted">${esc(r.detail)}</span>` : ''}</li>`).join('');
    logEl.scrollTop = 0;
  }
  clearEl.addEventListener('click', () => {
    WASD.rollLog.clear();
    showHistory();
    document.getElementById('close-roll').focus(); // the button is gone
    say('Roll history cleared.');
  });

  document.getElementById('roll-dice').addEventListener('click', (event) => {
    const btn = event.target.closest('[data-sides]');
    if (btn) rollDie(Number(btn.dataset.sides));
  });

  openBtn.addEventListener('click', () => {
    showError('');
    showHistory();
    modal.open(openBtn, dialog.querySelector('[data-sides="20"]'));
  });
  document.getElementById('close-roll').addEventListener('click', () => modal.close());
})(window.WASD);
