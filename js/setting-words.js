/*
 * setting-words.js: a campaign setting's own words for spellcasting (a content pack's setting.words, js/packs.js):
 * "Creations" for spells, "Tricks" for cantrips, "Creativity" for spellcasting, while that pack is on.
 * It changes what is shown and read: text on the page and in dialogs, button and field names (aria-label, title) and
 * announcements, so a name read aloud matches the one on screen. It never changes saved data, ids, or the free rules'
 * spell descriptions (word for word, in .spell-details and [data-keep-words]).
 */
(function (WASD) {
  'use strict';

  // Longest first, so "spellcasting ability" is changed before "spellcasting".
  const PAIRS = [
    ['spellcasting ability', 'creative ability'], ['spell save DC', 'creation save DC'], ['spell attack', 'creation attack'],
    ['spell slots', 'creation slots'], ['spell slot', 'creation slot'], ['spellcasting', 'creativity'],
    ['spells', 'creations'], ['spell', 'creation'], ['cantrips', 'tricks'], ['cantrip', 'trick'],
  ];
  const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);
  // Whole words only, any case: "Spells" -> "Creations", "SPELLS" -> "CREATIONS".
  const RULES = PAIRS.map(([from, to]) => [new RegExp(`\\b${from.replace(/ /g, '\\s+')}\\b`, 'gi'), to]);
  function swap(text) {
    return RULES.reduce((t, [re, to]) => t.replace(re, (m) => (m === m.toUpperCase() && m.length > 1 ? to.toUpperCase() : m.charAt(0) === m.charAt(0).toUpperCase() ? cap(to) : to)), text);
  }
  const on = () => !!(WASD.packs && WASD.packs.setting && (WASD.packs.setting() || {}).words);
  WASD.settingWords = (text) => (on() ? swap(String(text)) : text);

  /** Change the words in a part of the page (its text and its accessible names). */
  function apply(root) {
    if (!on() || !root) return;
    const skip = (el) => !!(el && el.closest && el.closest('script, style, textarea, [data-keep-words], .spell-details > p'));
    if (root.nodeType === Node.TEXT_NODE) { if (!skip(root.parentElement)) { const t = swap(root.data); if (t !== root.data) root.data = t; } return; }
    if (root.nodeType !== Node.ELEMENT_NODE || skip(root)) return;
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      if (skip(n.parentElement)) continue;
      const t = swap(n.data);
      if (t !== n.data) n.data = t;
    }
    [root, ...root.querySelectorAll('[aria-label], [title]')].forEach((el) => {
      if (skip(el)) return;
      ['aria-label', 'title'].forEach((a) => { const v = el.getAttribute && el.getAttribute(a); if (v) { const t = swap(v); if (t !== v) el.setAttribute(a, t); } });
    });
  }
  // Whatever is drawn later (a card, a dialog step) gets the words too.
  new MutationObserver((list) => {
    if (!on()) return;
    list.forEach((m) => m.addedNodes.forEach(apply));
  }).observe(document.documentElement, { childList: true, subtree: true });
  // Announcements: the same words as on screen.
  const announce = WASD.announce;
  if (announce) WASD.announce = (message) => announce(WASD.settingWords(message));
  WASD.applySettingWords = () => apply(document.body);
})(window.WASD);
