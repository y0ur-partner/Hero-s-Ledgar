/*
 * entry-form.js: what most content pack dialogs are made of (WASD.packForms.entryForm).
 *   open({ kind, one, entry, opener, initial, steps, from, review })   the dialog: its steps, then Review, then saving
 *   boxes / boxed           checkboxes for a list (skills, saving throws), and the ones ticked
 *   COUNTS, picksFrom, pickFields   how many of something the player chooses
 *   pair(label, text)       one line of the Review step
 */
(function (WASD) {
  'use strict';

  const { esc, slug } = WASD;
  const K = WASD.packs;
  const F = WASD.packForms;
  const E = F.entry;
  const { tick } = WASD.formParts;

  /** Checkboxes whose fields are `${prefix}-${id}`: skills, saving throws. */
  const boxes = (f, prefix, legend, options, hint) => `<fieldset class="choices form-group skill-picks"><legend>${esc(legend)}</legend>${hint ? `<p class="hint">${esc(hint)}</p>` : ''}${options.map(([v, label]) => tick(f, `${prefix}-${slug(v)}`, label)).join('')}</fieldset>`;
  const boxed = (f, prefix, values) => values.filter((v) => f[`${prefix}-${slug(v)}`]);
  const COUNTS = (max) => [['0', 'None'], ...Array.from({ length: max }, (_, i) => [String(i + 1), String(i + 1)])];
  const picksFrom = (f, keys) => Object.fromEntries(keys.filter((k) => Number(f[`pick-${k}`])).map((k) => [k, Number(f[`pick-${k}`])]));
  const pickFields = (s) => Object.fromEntries(Object.keys((s && s.pick) || {}).map((k) => [`pick-${k}`, String(s.pick[k])]));
  const open = ({ kind, one, entry, opener, initial, steps, from, review }) => WASD.wizard.open({
    title: entry ? `Edit ${entry.name}` : `Add ${/^[aeiou]/.test(one) ? 'an' : 'a'} ${one}`,
    finishLabel: `Save ${one}`,
    opener,
    initial,
    steps: [...steps, {
      title: 'Review',
      render({ fields: f }) { const r = K.checkEntry(kind, from(f)); return r.error ? `<p>${esc(r.error)}</p>` : review(r.value); },
      validate({ fields: f }) { const r = K.checkEntry(kind, from(f)); return r.error ? { message: r.error } : null; },
    }],
    onFinish({ fields: f }) {
      const { value } = K.checkEntry(kind, from(f));
      const pack = E.store(kind, f, value, entry);
      WASD.announce(pack ? `${value.name} saved in ${pack}.` : F.SAVE_FAILED);
    },
    onCancel() { WASD.announce(entry ? `${entry.name} not changed.` : `No ${one} added.`); },
  });
  const pair = (label, text) => (text ? `<div><dt>${label}</dt><dd>${esc(text)}</dd></div>` : '');

  F.entryForm = { open, boxes, boxed, COUNTS, picksFrom, pickFields, pair };
})(window.WASD);
