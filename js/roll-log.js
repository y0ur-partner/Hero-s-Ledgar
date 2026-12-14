/*
 * roll-log.js: the roll history: every roll made in play, newest first. No DOM; the Roll dialog shows it (js/actions/roll.js).
 *
 *   WASD.rollLog.add({ title, total, detail })   keep a roll
 *   WASD.rollLog.list()                          [{ title, total, detail, at }], newest first
 *   WASD.rollLog.clear()
 *
 * Attacks, damage, spells and powers are added when WASD.lastRoll is set (js/cards/combat.js); checks, saves, initiative,
 * death saves, hit dice and the dice roller add their own. Rolls that build a character (ability scores, hit points for a
 * level) aren't kept.
 * It belongs to the open character and is saved apart from it, so an export or a saved level doesn't carry it. Opening
 * another character starts a new one. In guided practice nothing is saved.
 */
(function (WASD) {
  'use strict';

  const KEY = 'wasd.rolls.v1'; // { id: the character's, rolls }
  const MAX = 100;
  let rolls = null; // null: not read yet

  const owner = () => (WASD.listCharacters().find((c) => c.active) || { id: '' }).id;
  const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');

  function read() {
    if (WASD.inPractice()) return [];
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (e) { saved = null; }
    if (!saved || saved.id !== owner() || !Array.isArray(saved.rolls)) return [];
    return saved.rolls.filter((r) => r && typeof r.title === 'string').slice(0, MAX)
      .map((r) => ({ title: str(r.title, 300), total: str(r.total, 300), detail: str(r.detail, 2000), at: Number.isFinite(r.at) ? r.at : 0 }));
  }
  function save() {
    if (WASD.inPractice()) return;
    try { localStorage.setItem(KEY, JSON.stringify({ id: owner(), rolls })); } catch (e) { /* no room: kept until the page closes */ }
  }
  const list = () => { if (!rolls) rolls = read(); return rolls; };

  // Another character, or the same one at another level or after practice: its own saved rolls, if they are still there.
  document.addEventListener('wasd:character-replaced', () => { rolls = null; });

  WASD.rollLog = {
    MAX,
    add({ title, total = '', detail = '' }) {
      rolls = [{ title: String(title), total: String(total), detail: String(detail), at: Date.now() }, ...list()].slice(0, MAX);
      save();
    },
    list: () => list().slice(),
    clear() { rolls = []; save(); },
  };
})(window.WASD);
