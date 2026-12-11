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

  const PACT_NAMES = [['', 'No Pact Boon'], ['chain', 'Pact of the Chain'], ['blade', 'Pact of the Blade'], ['tome', 'Pact of the Tome']];
  const CAST_NAMES = [['atWill', 'At will, without a spell slot'], ['once', 'Once per long rest, with a spell slot'], ['free', 'Once per long rest, without a spell slot']];
  const names = (v) => String(v || '').split(',').map((x) => x.trim()).filter(Boolean);

  function listFields(s) {
    const f = { entryName: s.name, blurb: s.blurb || '', addsTo: s.addsTo || '' };
    s.options.forEach((o) => addRow(f, 'opt', {
      name: o.name, text: o.summary || '', level: o.level ? String(o.level) : '',
      pact: o.pact || '', needsSpell: o.needsSpell || '', needsAny: (o.needsAny || []).join(', '), spell: o.spell || '', cast: o.cast || 'atWill',
      uses: o.uses ? String(o.uses) : '', recharge: o.recharge || 'short',
    }));
    return f;
  }
  const listFrom = (f) => ({
    name: val(f, 'entryName'), blurb: val(f, 'blurb'), ...(f.addsTo ? { addsTo: f.addsTo } : {}),
    options: filled(f, 'opt', 'name').map((n) => {
      const p = `opt${n}-`;
      return {
        name: val(f, `${p}name`), summary: val(f, `${p}text`), ...(Number(f[`${p}level`]) > 1 ? { level: Number(f[`${p}level`]) } : {}),
        // What a class pick can need and give: only when the list adds to one (js/packs.js keeps them only then).
        ...(f.addsTo && f[`${p}pact`] ? { pact: f[`${p}pact`] } : {}),
        ...(f.addsTo && val(f, `${p}needsSpell`) ? { needsSpell: val(f, `${p}needsSpell`) } : {}),
        ...(f.addsTo && names(f[`${p}needsAny`]).length ? { needsAny: names(f[`${p}needsAny`]) } : {}),
        ...(f.addsTo && val(f, `${p}spell`) ? { spell: val(f, `${p}spell`), cast: f[`${p}cast`] || 'atWill' } : {}),
        ...(Number(f[`${p}uses`]) > 0 ? { uses: Number(f[`${p}uses`]), recharge: f[`${p}recharge`] || 'short' } : {}),
      };
    }),
  });
  /** One option's fields. A list that adds to a class's picks also has what the option needs and gives. */
  const optionFields = (f, p) => input(f, `${p}name`, 'Name', { max: K.MAX.name }) + area(f, `${p}text`, 'What it does (optional)')
    + select(f, `${p}level`, 'Needs level', [['', 'Any level'], ...levelsFrom(2)], { narrow: true, hint: 'In the class that chooses it (character level for a race or feat).' })
    + (f.addsTo ? select(f, `${p}pact`, 'Needs a Pact Boon', PACT_NAMES, { narrow: true })
      + input(f, `${p}needsSpell`, 'Needs a spell you know (optional)', { max: K.MAX.name, hint: 'For example: Eldritch Blast.' })
      + input(f, `${p}needsAny`, 'Needs one of these (optional)', { hint: 'Spells, features or other choices, separated by commas (up to 5). One is enough.' })
      + input(f, `${p}spell`, 'A spell it gives (optional)', { max: K.MAX.name })
      + select(f, `${p}cast`, 'How that spell is cast', CAST_NAMES) : '')
    + select(f, `${p}uses`, 'Uses (optional)', [['', 'No counter'], ...[1, 2, 3, 4, 5].map((x) => [String(x), String(x)])], { narrow: true, hint: 'A counter on the Combat card for an option that works a set number of times.' })
    + select(f, `${p}recharge`, 'The uses come back after', [['short', 'A short or long rest'], ['long', 'A long rest']], { narrow: true });
  const optionNeeds = (o) => [o.level ? `level ${o.level}` : '', o.pact ? PACT_NAMES.find(([v]) => v === o.pact)[1] : '', o.needsSpell || '', (o.needsAny || []).length ? `one of ${WASD.listNames(o.needsAny, 'or')}` : ''].filter(Boolean).join(', ');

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
          ${input(f, 'blurb', 'Short description (optional)', { max: 300, hint: 'Shown with the choices on the Features card.' })}
          ${select(f, 'addsTo', 'Where its options go', [['', 'A list of its own'], ...K.addableLists().map((n) => [n, `Added to ${n}`])], { hint: 'A list of its own is chosen from by a subclass, feat or race. Added to Eldritch Invocations: a Warlock chooses them with the others.' })}`,
        validate: ({ fields: f }) => (!entry && E.packError(f)) || E.nameError(f, 'lists', '', entry) || badText(f, ['blurb']),
      },
      {
        title: 'Options',
        actions: rowActions,
        render: ({ fields: f }) => `
          <p>One group for each option. The text and level are optional.</p>
          ${rows(f, 'opt', 'Option', 'name', {}, (p) => optionFields(f, p))}`,
        validate({ fields: f }) {
          const seen = [];
          for (const n of rowIds(f, 'opt')) {
            const p = `opt${n}-`;
            if (val(f, `${p}text`) && !WASD.slug(val(f, `${p}name`))) return { message: 'Give this option a name.', field: `${p}name` };
            if (seen.includes(WASD.slug(val(f, `${p}name`)))) return { message: `${val(f, `${p}name`)} is in the list twice.`, field: `${p}name` };
            if (val(f, `${p}name`)) seen.push(WASD.slug(val(f, `${p}name`)));
            if (names(f[`${p}needsAny`]).length > 5) return { message: 'Up to 5 things it needs one of.', field: `${p}needsAny` };
            const bad = badText(f, [`${p}name`, `${p}text`, `${p}needsSpell`, `${p}needsAny`, `${p}spell`]);
            if (bad) return bad;
          }
          return seen.length ? null : { message: 'Add at least one option.', field: rowIds(f, 'opt').length ? `opt${f.opt[0]}-name` : 'opt-add' };
        },
      },
    ],
    review: (s) => `
      <dl class="pair-list review-list">
        ${pair('Option list', s.name)}
        ${s.addsTo ? pair('Added to', s.addsTo) : ''}
        ${pair('Options', s.options.map((o) => (optionNeeds(o) ? `${o.name} (needs ${optionNeeds(o)})` : o.name)).join(', '))}
      </dl>
      <p class="hint">${s.addsTo ? `A character chooses them with the other ${esc(s.addsTo)}.` : `To use it, add a choice from ${esc(s.name)} to a subclass, feat, race or subrace (in its form, under Choices from a list).`}</p>`,
  });
})(window.WASD);
