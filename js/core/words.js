/*
 * words.js: small helpers for writing text, shared by the whole app. They only change words, never rules.
 *   WASD.words.cap('fire')               "Fire"
 *   WASD.words.many(2, 'spell')          "2 spells"; many(1, 'die', 'dice') "1 die"
 *   WASD.words.orList(['A', 'B', 'C'])   "A, B or C"
 *   WASD.words.ORD[3], ordinal(11)       "3rd", "11th" (ORD goes to 9, for spell levels; ORD[0] is '')
 *   WASD.listNames(['A', 'B', 'C'])      "A, B and C"
 */
(function (WASD) {
  'use strict';

  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const many = (n, one, more) => `${n} ${n === 1 ? one : more || `${one}s`}`;
  /** "A, B and C" (or with word 'or': "A, B or C"). */
  const listNames = (names, word = 'and') => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} ${word} ${names[names.length - 1]}`);
  const orList = (names) => listNames(names, 'or');
  const ORD = ['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th'];
  const ordinal = (n) => ORD[n] || `${n}th`;

  WASD.listNames = listNames;
  WASD.words = { cap, many, orList, ORD, ordinal };
})(window.WASD);
