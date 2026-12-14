/*
 * lists.js: option lists in content packs (js/packs/packs.js). An option list is a list the player types, like a fighting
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
  const { val, input, area, select, levelsFrom, badText, rowIds, addRow, rowActions, rows, filled, tick, group } = WASD.formParts;

  /** The Pact Boons an option can need: the free rules' and those packs add (cur: one saved that isn't in use now). */
  const pactNames = (cur) => {
    const list = [['', 'No Pact Boon'], ...WASD.CHOICE_GROUPS.pactBoon.options.map((o) => [o.id, o.name])];
    return cur && !list.some(([v]) => v === cur) ? [...list, [cur, cur]] : list;
  };
  // What an option can need and give: for invocations and Pact Boons. A fighting style: the classes that can choose it.
  const gives = (f) => f.addsTo === 'Eldritch Invocations' || f.addsTo === 'Pact Boon';
  const styleClasses = () => Object.keys(WASD.classData).filter((c) => WASD.classData[c].fightingStyle);
  const CAST_NAMES = [['atWill', 'At will, without a spell slot'], ['once', 'Once per long rest, with a spell slot'], ['free', 'Once per long rest, without a spell slot']];
  const names = (v) => String(v || '').split(',').map((x) => x.trim()).filter(Boolean);
  // An option that joins a free-rules class pick can let the class choose more: cantrips from a class's list, and options
  // from a list (js/packs/packs.js keeps them only then).
  const teaches = (f) => K.addableLists().includes(f.addsTo);
  const COUNTS = [1, 2, 3, 4].map((x) => [String(x), String(x)]);
  const USES = [['', 'No counter'], ...[1, 2, 3, 4, 5].map((x) => [String(x), String(x)]), ['pb', 'Proficiency bonus'], ['pb2', 'Twice the proficiency bonus']];

  function listFields(s) {
    const f = { entryName: s.name, blurb: s.blurb || '', addsTo: s.addsTo || '' };
    s.options.forEach((o) => addRow(f, 'opt', {
      name: o.name, text: o.summary || '', level: o.level ? String(o.level) : '',
      pact: o.pact || '', needsSpell: o.needsSpell || '', needsAny: (o.needsAny || []).join(', '), spell: o.spell || '', cast: o.cast || 'atWill',
      uses: o.uses ? String(o.uses) : o.prof === 2 ? 'pb2' : o.prof ? 'pb' : '', recharge: o.recharge || 'short', joins: o.joins || '', die: o.die || '',
      cantrips: o.cantrips ? String(o.cantrips.count) : '', cantripClass: o.cantrips ? o.cantrips.from : '',
      pickList: (o.listPicks || [])[0] ? o.listPicks[0].list : '', pickCount: (o.listPicks || [])[0] ? String(o.listPicks[0].count) : '1',
      ...Object.fromEntries((o.classes || []).map((c) => [`cls-${WASD.slug(c)}`, true])),
    }));
    return f;
  }
  const listFrom = (f) => ({
    name: val(f, 'entryName'), blurb: val(f, 'blurb'), ...(f.addsTo ? { addsTo: f.addsTo } : {}),
    options: filled(f, 'opt', 'name').map((n) => {
      const p = `opt${n}-`;
      return {
        name: val(f, `${p}name`), summary: val(f, `${p}text`), ...(Number(f[`${p}level`]) > 1 ? { level: Number(f[`${p}level`]) } : {}),
        // What a class pick can need and give: only when the list adds to one (js/packs/packs.js keeps them only then).
        ...(gives(f) && f[`${p}pact`] ? { pact: f[`${p}pact`] } : {}),
        ...(gives(f) && val(f, `${p}needsSpell`) ? { needsSpell: val(f, `${p}needsSpell`) } : {}),
        ...(gives(f) && names(f[`${p}needsAny`]).length ? { needsAny: names(f[`${p}needsAny`]) } : {}),
        ...(gives(f) && val(f, `${p}spell`) ? { spell: val(f, `${p}spell`), cast: f[`${p}cast`] || 'atWill' } : {}),
        ...(f.addsTo === 'Fighting Style' && styleClasses().some((c) => f[`${p}cls-${WASD.slug(c)}`]) ? { classes: styleClasses().filter((c) => f[`${p}cls-${WASD.slug(c)}`]) } : {}),
        ...(teaches(f) && f[`${p}cantrips`] ? { cantrips: { count: Number(f[`${p}cantrips`]), from: f[`${p}cantripClass`] } } : {}),
        ...(teaches(f) && f[`${p}pickList`] ? { listPicks: [{ list: f[`${p}pickList`], count: Number(f[`${p}pickCount`]) || 1 }] } : {}),
        ...(f[`${p}uses`] ? { ...(f[`${p}uses`] === 'pb' ? { prof: true } : f[`${p}uses`] === 'pb2' ? { prof: 2 } : { uses: Number(f[`${p}uses`]) }),
          recharge: f[`${p}recharge`] || 'short', ...(val(f, `${p}joins`) ? { joins: val(f, `${p}joins`) } : {}), ...(f[`${p}die`] ? { die: f[`${p}die`] } : {}) } : {}),
      };
    }),
  });
  /** One option's fields. A list that adds to a class's picks also has what the option needs and gives. */
  const optionFields = (f, p) => input(f, `${p}name`, 'Name', { max: K.MAX.name }) + area(f, `${p}text`, 'What it does (optional)')
    + select(f, `${p}level`, 'Needs level', [['', 'Any level'], ...levelsFrom(2)], { narrow: true, hint: 'In the class that chooses it (character level for a race or feat).' })
    + (f.addsTo === 'Fighting Style' ? group('Classes that can choose it', `<p class="hint">Tick none for every class with a Fighting Style.</p>${styleClasses().map((c) => tick(f, `${p}cls-${WASD.slug(c)}`, c)).join('')}`) : '')
    + (gives(f) ? select(f, `${p}pact`, 'Needs a Pact Boon', pactNames(f[`${p}pact`]), { narrow: true })
      + input(f, `${p}needsSpell`, 'Needs a spell you know (optional)', { max: K.MAX.name, hint: 'For example: Eldritch Blast.' })
      + input(f, `${p}needsAny`, 'Needs one of these (optional)', { hint: 'Spells, features or other choices, separated by commas (up to 5). One is enough.' })
      + input(f, `${p}spell`, 'A spell it gives (optional)', { max: K.MAX.name })
      + select(f, `${p}cast`, 'How that spell is cast', CAST_NAMES) : '')
    + (teaches(f) ? select(f, `${p}cantrips`, 'Cantrips it teaches', [['', 'None'], ...COUNTS], { narrow: true, hint: 'Picked by the character. They count as spells of the class that chose this option.' })
      + select(f, `${p}cantripClass`, 'From the spell list of', [['', 'Choose a class'], ...spellClasses(f[`${p}cantripClass`]).map((c) => [c, c])], { narrow: true })
      + select(f, `${p}pickList`, 'It also lets you choose from', [['', 'No list'], ...[...new Set([...K.listNames(), ...(f[`${p}pickList`] ? [f[`${p}pickList`]] : [])])].filter((n) => !K.same(n, f.addsTo)).map((n) => [n, n])], { hint: 'For example: one maneuver from Maneuvers.' })
      + select(f, `${p}pickCount`, 'How many', COUNTS, { narrow: true }) : '')
    + select(f, `${p}uses`, 'Uses (optional)', USES, { narrow: true, hint: 'A counter on the Combat card for an option that works a set number of times.' })
    + select(f, `${p}recharge`, 'The uses come back after', [['short', 'A short or long rest'], ['long', 'A long rest']], { narrow: true })
    + select(f, `${p}die`, 'Its die (optional)', [['', 'No die'], ...['d4', 'd6', 'd8', 'd10', 'd12'].map((d) => [d, d])], { narrow: true, hint: 'Shown with the counter, and named when it joins a counter with another die.' })
    + input(f, `${p}joins`, 'Its uses join this counter (optional)', { max: K.MAX.name, hint: 'For example: Superiority Dice. If the character has that counter, the uses are added to it; if not, they are a counter of their own.' });
  /** The classes with a spell list (the one saved is kept even if its pack is off). */
  const spellClasses = (cur) => [...new Set([...Object.keys(WASD.classData).filter((c) => WASD.classData[c].casting), ...(cur ? [cur] : [])])];
  /** What an option teaches and its counter, for the review. */
  const optionGivesText = (o) => [o.cantrips ? `${o.cantrips.count} ${o.cantrips.from} ${o.cantrips.count === 1 ? 'cantrip' : 'cantrips'}` : '',
    ...(o.listPicks || []).map((x) => `${x.count} from ${x.list}`),
    o.uses || o.prof ? `${o.uses || (o.prof === 2 ? 'twice the proficiency bonus' : 'proficiency bonus')} ${o.uses === 1 ? 'use' : 'uses'}${o.die ? ` (${o.die})` : ''}${o.joins ? `, added to ${o.joins}` : ''}` : ''].filter(Boolean).join('; ');
  const optionNeeds = (o) => [o.level ? `level ${o.level}` : '', o.pact ? pactNames(o.pact).find(([v]) => v === o.pact)[1] : '', o.needsSpell || '', (o.needsAny || []).length ? `one of ${WASD.listNames(o.needsAny, 'or')}` : ''].filter(Boolean).join(', ');

  /** The lists a list can add to: the free rules' class picks, and other packs' lists (and the one it adds to now). */
  const addTargets = (f) => [...new Set([...K.addableLists(), ...K.listNames().filter((n) => !['Metamagic', 'Fighting Style'].includes(n) && !K.same(n, val(f, 'entryName'))), ...(f.addsTo ? [f.addsTo] : [])])];

  F.list = ({ opener, entry }) => open({
    kind: 'lists', one: 'option list', entry, opener,
    initial: entry ? listFields(entry) : (() => { const f = { ...E.firstPack(), entryName: '', blurb: '' }; addRow(f, 'opt', {}); return f; })(),
    from: listFrom,
    steps: [
      {
        title: 'Name',
        rerenderOnChange: (el) => el.id === 'packId',
        actions: { toggle: (state, el) => { state.fields[el.id] = !state.fields[el.id]; } },
        render: ({ fields: f }) => `
          ${entry ? '<p>Characters that chose from it are updated when you save. A renamed option is no longer chosen.</p>' : E.packFields(f)}
          ${input(f, 'entryName', 'List name', { max: K.MAX.name, hint: 'For example: Maneuvers.' })}
          ${input(f, 'blurb', 'Short description (optional)', { max: 300, hint: 'Shown with the choices on the Features card.' })}
          ${select(f, 'addsTo', 'Where its options go', [['', 'A list of its own'], ...addTargets(f).map((n) => [n, `Added to ${n}`])], { hint: 'A list of its own is chosen from by a subclass, feat or race. Added to another list: they are chosen with its options, like a warlock’s invocations or a pack’s maneuvers.' })}`,
        validate: ({ fields: f }) => (!entry && E.packError(f)) || E.nameError(f, 'lists', '', entry) || badText(f, ['blurb']),
      },
      {
        title: 'Options',
        actions: { ...rowActions, toggle: (state, el) => { state.fields[el.id] = !state.fields[el.id]; } },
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
            if (teaches(f) && f[`${p}cantrips`] && !f[`${p}cantripClass`]) return { message: 'Choose the class list the cantrips come from.', field: `${p}cantripClass` };
            if (f[`${p}die`] && !f[`${p}uses`]) return { message: 'Choose its uses, or leave the die empty.', field: `${p}uses` };
            if (val(f, `${p}joins`) && !f[`${p}uses`]) return { message: 'Choose its uses, or leave the counter to join empty.', field: `${p}uses` };
            const bad = badText(f, [`${p}name`, `${p}text`, `${p}needsSpell`, `${p}needsAny`, `${p}spell`, `${p}joins`]);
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
        ${pair('Options', s.options.map((o) => `${o.name}${optionNeeds(o) ? ` (needs ${optionNeeds(o)})` : ''}${(o.classes || []).length ? ` (for ${WASD.listNames(o.classes, 'or')})` : ''}${optionGivesText(o) ? ` (gives ${optionGivesText(o)})` : ''}`).join(', '))}
      </dl>
      <p class="hint">${s.addsTo ? `A character chooses them with the other ${esc(s.addsTo)}.` : `To use it, add a choice from ${esc(s.name)} to a subclass, feat, race or subrace (in its form, under Choices from a list).`}</p>`,
  });
})(window.WASD);
