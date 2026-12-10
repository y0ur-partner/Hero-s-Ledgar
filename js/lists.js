/*
 * lists.js: option lists in content packs (js/packs.js). An option list is a list the player types, like a fighting
 * subclass's maneuvers. A subclass, feat, race or subrace can let a character choose from it ("Choices from a list"),
 * and from the free rules' Metamagic and Fighting Style lists too.
 *   WASD.packForms.list({ opener, entry })   add an option list, or edit `entry`
 * The picks work like a Warlock's invocations (js/data/choices.js): chosen in Level Up, New character or with Choose
 * on the Features card, and listed there with their text. A fighting style chosen this way works like a class's.
 */
(function (WASD) {
  'use strict';

  const { esc } = WASD;
  const K = WASD.packs;
  const F = WASD.packForms;
  const E = F.entry;
  const { open, pair } = F.entryForm;
  const { val, input, area, select, levelsFrom, badText, rowIds, addRow, rowActions, rows, filled } = WASD.formParts;

  function listFields(s) {
    const f = { entryName: s.name, blurb: s.blurb || '' };
    s.options.forEach((o) => addRow(f, 'opt', { name: o.name, text: o.summary || '', level: o.level ? String(o.level) : '' }));
    return f;
  }
  const listFrom = (f) => ({
    name: val(f, 'entryName'), blurb: val(f, 'blurb'),
    options: filled(f, 'opt', 'name').map((n) => ({ name: val(f, `opt${n}-name`), summary: val(f, `opt${n}-text`), ...(Number(f[`opt${n}-level`]) > 1 ? { level: Number(f[`opt${n}-level`]) } : {}) })),
  });

  F.list = ({ opener, entry }) => open({
    kind: 'lists', one: 'option list', entry, opener,
    initial: entry ? listFields(entry) : (() => { const f = { ...E.firstPack(), entryName: '', blurb: '' }; addRow(f, 'opt', {}); return f; })(),
    from: listFrom,
    steps: [
      {
        title: 'Name',
        rerenderOnChange: (el) => el.id === 'packId',
        render: ({ fields: f }) => `
          ${entry ? '<p>Characters that chose from it are updated when you save. A renamed option is no longer chosen.</p>' : E.packFields(f)}
          ${input(f, 'entryName', 'List name', { max: K.MAX.name, hint: 'For example: Maneuvers.' })}
          ${input(f, 'blurb', 'Short description (optional)', { max: 300, hint: 'Shown with the choices on the Features card.' })}`,
        validate: ({ fields: f }) => (!entry && E.packError(f)) || E.nameError(f, 'lists', '', entry) || badText(f, ['blurb']),
      },
      {
        title: 'Options',
        actions: rowActions,
        render: ({ fields: f }) => `
          <p>One group for each option. The text and level are optional.</p>
          ${rows(f, 'opt', 'Option', 'name', {}, (p) => input(f, `${p}name`, 'Name', { max: K.MAX.name }) + area(f, `${p}text`, 'What it does (optional)')
            + select(f, `${p}level`, 'Needs level', [['', 'Any level'], ...levelsFrom(2)], { narrow: true, hint: 'In the class that chooses it (character level for a race or feat).' }))}`,
        validate({ fields: f }) {
          const seen = [];
          for (const n of rowIds(f, 'opt')) {
            const p = `opt${n}-`;
            if (val(f, `${p}text`) && !WASD.slug(val(f, `${p}name`))) return { message: 'Give this option a name.', field: `${p}name` };
            if (seen.includes(WASD.slug(val(f, `${p}name`)))) return { message: `${val(f, `${p}name`)} is in the list twice.`, field: `${p}name` };
            if (val(f, `${p}name`)) seen.push(WASD.slug(val(f, `${p}name`)));
            const bad = badText(f, [`${p}name`, `${p}text`]);
            if (bad) return bad;
          }
          return seen.length ? null : { message: 'Add at least one option.', field: rowIds(f, 'opt').length ? `opt${f.opt[0]}-name` : 'opt-add' };
        },
      },
    ],
    review: (s) => `
      <dl class="pair-list review-list">
        ${pair('Option list', s.name)}
        ${pair('Options', s.options.map((o) => (o.level ? `${o.name} (level ${o.level})` : o.name)).join(', '))}
      </dl>
      <p class="hint">To use it, add a choice from ${esc(s.name)} to a subclass, feat, race or subrace (in its form, under Choices from a list).</p>`,
  });
})(window.WASD);
