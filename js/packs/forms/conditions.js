/*
 * conditions.js: the player's own conditions in content packs (js/packs/packs.js, kind `conditions`), next to the free rules'.
 *   WASD.packForms.condition({ opener, entry })   add a condition, or edit `entry`
 *   WASD.conditionForm.describe(s)                 what it does, in a line (Content packs page)
 * A character gets one from the Conditions part of the Combat card. What it does is worked out in js/core/rules.js:
 * advantage or disadvantage on attack rolls and ability checks, on saves by ability, saves that fail, speed (zero, halved
 * or feet less) and bonuses. It can have levels like exhaustion (each adds its effects), a countdown in rounds, minutes or
 * hours, and end after a short or long rest.
 */
(function (WASD) {
  'use strict';

  const { esc } = WASD;
  const K = WASD.packs;
  const F = WASD.packForms;
  const E = F.entry;
  const { open, pair } = F.entryForm;
  const { val, whole, input, area, select, tick, group, onSelect, badText, rowIds, addRow, rowActions, rows, addBonuses, bonusRows, bonusesFrom, bonusError, bonusText } = WASD.formParts;
  const ABILITIES = WASD.rules.ABILITIES;
  const ROLL = [['', 'No change'], ['adv', 'Advantage'], ['dis', 'Disadvantage']];
  const SPEED = [['', 'No change'], ['zero', 'Speed 0'], ['half', 'Speed halved'], ...[5, 10, 15, 20, 30].map((n) => [String(n), `${n} feet less`])];
  const SAVES = [['saveAdv', 'Advantage on saving throws'], ['saveDis', 'Disadvantage on saving throws'], ['saveFail', 'Saving throws that fail automatically']];
  const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);

  /** The effect fields of the condition (p '') or of one level (p 'lvl3-'). */
  const effectFields = (f, p) => `
    ${select(f, `${p}attack`, 'Attack rolls', ROLL, { narrow: true })}
    ${select(f, `${p}check`, 'Ability checks', ROLL, { narrow: true })}
    ${SAVES.map(([k, legend]) => group(legend, ABILITIES.map((a) => tick(f, `${p}${k}-${a.key}`, a.name)).join(''))).join('')}
    ${select(f, `${p}speed`, 'Speed', SPEED, { narrow: true })}`;
  const effectsFrom = (f, p) => ({
    ...(f[`${p}attack`] ? { attack: f[`${p}attack`] } : {}), ...(f[`${p}check`] ? { check: f[`${p}check`] } : {}),
    ...Object.fromEntries(SAVES.map(([k]) => [k, ABILITIES.filter((a) => f[`${p}${k}-${a.key}`]).map((a) => a.key)]).filter(([, v]) => v.length)),
    ...(f[`${p}speed`] ? { speed: /^\d+$/.test(f[`${p}speed`]) ? Number(f[`${p}speed`]) : f[`${p}speed`] } : {}),
  });
  const effectValues = (x, p) => ({
    [`${p}attack`]: x.attack || '', [`${p}check`]: x.check || '', [`${p}speed`]: x.speed === undefined ? '' : String(x.speed),
    ...Object.fromEntries(SAVES.flatMap(([k]) => (x[k] || []).map((a) => [`${p}${k}-${a}`, true]))),
  });

  /** What a condition (or a level of it) does, in words: "disadvantage on attack rolls, speed halved, -2 Armor Class". */
  const effectText = (x) => [
    x.attack ? `${x.attack === 'adv' ? 'advantage' : 'disadvantage'} on attack rolls` : '', x.check ? `${x.check === 'adv' ? 'advantage' : 'disadvantage'} on ability checks` : '',
    ...SAVES.map(([k]) => ((x[k] || []).length ? `${WASD.listNames(x[k].map((a) => WASD.rules.abilityName(a)))} saves ${k === 'saveFail' ? 'fail' : `with ${k === 'saveAdv' ? 'advantage' : 'disadvantage'}`}` : '')),
    x.speed === 'zero' ? 'speed 0' : x.speed === 'half' ? 'speed halved' : x.speed ? `${x.speed} feet less speed` : '',
    ...bonusText(x.modifiers || []),
  ].filter(Boolean);
  const durationText = (s) => (s.duration ? `${s.duration.amount} ${s.duration.amount === 1 ? s.duration.unit.replace(/s$/, '') : s.duration.unit}` : '');
  /** The Content packs page's line: "Disadvantage on attack rolls, speed halved · 3 levels · 1 minute · ends after a long rest". */
  const describe = (s) => [cap(effectText(s).join(', ')) || 'Text only', (s.levels || []).length ? `${s.levels.length + 1} levels` : '', durationText(s),
    s.ends ? `ends after a ${s.ends === 'short' ? 'short or long' : 'long'} rest` : ''].filter(Boolean).join(' · ');

  function conditionFields(s) {
    const f = { entryName: s.name, condText: s.summary || '', ...effectValues(s, ''), durAmount: s.duration ? String(s.duration.amount) : '', durUnit: s.duration ? s.duration.unit : 'rounds', ends: s.ends || '' };
    addBonuses(f, s.modifiers);
    (s.levels || []).forEach((x) => {
      const m = (x.modifiers || [])[0];
      addRow(f, 'lvl', { text: x.summary || '', ...effectValues(x, ''), bstat: m ? m.stat : '', bvalue: m ? String(m.value) : '' });
    });
    return f;
  }
  function conditionFrom(f) {
    return {
      name: val(f, 'entryName'), summary: val(f, 'condText'), ...effectsFrom(f, ''), modifiers: bonusesFrom(f),
      levels: rowIds(f, 'lvl').map((n) => {
        const p = `lvl${n}-`;
        return { ...(val(f, `${p}text`) ? { summary: val(f, `${p}text`) } : {}), ...effectsFrom(f, p),
          ...(f[`${p}bstat`] && whole(f, `${p}bvalue`) ? { modifiers: [{ stat: f[`${p}bstat`], value: whole(f, `${p}bvalue`) }] } : {}) };
      }),
      ...(whole(f, 'durAmount') ? { duration: { amount: whole(f, 'durAmount'), unit: f.durUnit || 'rounds' } } : {}),
      ...(f.ends ? { ends: f.ends } : {}),
    };
  }
  const STAT_CHOICES = () => [['', 'No bonus'], ...Object.keys(WASD.rules.STAT_LABELS).filter((k) => !ABILITIES.some((a) => a.key === k)).map((k) => [k, WASD.rules.STAT_LABELS[k]])];

  F.condition = ({ opener, entry }) => open({
    kind: 'conditions', one: 'condition', entry, opener,
    initial: entry ? conditionFields(entry) : { ...E.firstPack(), entryName: '', condText: '', durUnit: 'rounds' },
    from: conditionFrom,
    steps: [
      {
        title: 'Name and text',
        rerenderOnChange: (el) => el.id === 'packId',
        render: ({ fields: f }) => `
          ${entry ? '<p>Characters that have it are updated when you save.</p>' : E.packFields(f)}
          ${input(f, 'entryName', 'Condition name', { max: K.MAX.name, hint: 'For example: Bleeding. It can’t have the name of one in the free rules, like Poisoned.' })}
          ${area(f, 'condText', 'What it does', { hint: 'Shown on the Combat card while a character has it.' })}`,
        validate: ({ fields: f }) => (!entry && E.packError(f)) || E.nameError(f, 'conditions', '', entry) || (!val(f, 'condText') && { message: 'Write what it does.', field: 'condText' }) || badText(f, ['condText']),
      },
      {
        title: 'Rules the app applies (optional)',
        rerenderOnChange: onSelect,
        actions: rowActions,
        render: ({ fields: f }) => `
          <p>The app applies these while a character has it. Skip what it doesn’t do; the text is always shown.</p>
          ${effectFields(f, '')}
          <h3>Bonuses and penalties</h3>
          ${bonusRows(f, { scores: false })}`,
        validate: ({ fields: f }) => bonusError(f),
      },
      {
        title: 'Levels (optional)',
        rerenderOnChange: onSelect,
        actions: rowActions,
        render: ({ fields: f }) => `
          <p>For a condition with levels, like exhaustion: level 1 is what you set before. Each level you add here (level 2, 3…) adds its own effects to the ones before. Skip this for a condition without levels.</p>
          ${rows(f, 'lvl', 'Level', 'text', {}, (p) => input(f, `${p}text`, 'What this level adds (optional)', { max: 200 })
            + effectFields(f, p)
            + select(f, `${p}bstat`, 'A bonus or penalty (optional)', STAT_CHOICES(), { narrow: true })
            + (f[`${p}bstat`] ? input(f, `${p}bvalue`, 'By how much', { max: 4, narrow: true, hint: 'For example -2.' }) : ''))}`,
        validate({ fields: f }) {
          for (const n of rowIds(f, 'lvl')) {
            const p = `lvl${n}-`;
            if (f[`${p}bstat`] && !whole(f, `${p}bvalue`)) return { message: 'Enter the bonus as a whole number other than 0, like -2.', field: `${p}bvalue` };
            const bad = badText(f, [`${p}text`]);
            if (bad) return bad;
          }
          return rowIds(f, 'lvl').length > 9 ? { message: 'Up to 10 levels in all.', field: 'lvl-add' } : null;
        },
      },
      {
        title: 'How long it lasts (optional)',
        render: ({ fields: f }) => `
          <p>A countdown on the Combat card: press “1 round passes” and it ends by itself at 0. Leave it empty if it lasts until it is removed.</p>
          ${input(f, 'durAmount', 'It lasts (optional)', { max: 3, narrow: true, hint: 'A whole number, for example 10.' })}
          ${select(f, 'durUnit', 'Of', [['rounds', 'Rounds'], ['minutes', 'Minutes'], ['hours', 'Hours']], { narrow: true })}
          ${select(f, 'ends', 'It ends by itself after', [['', 'No rest (it is removed by hand)'], ['short', 'A short or long rest'], ['long', 'A long rest']])}`,
        validate({ fields: f }) {
          if (val(f, 'durAmount') && !(whole(f, 'durAmount') >= 1 && whole(f, 'durAmount') <= 600)) return { message: 'Enter how long it lasts as a whole number from 1 to 600, or leave it empty.', field: 'durAmount' };
          return null;
        },
      },
    ],
    review: (s) => `
      <dl class="pair-list review-list">
        ${pair('Condition', s.name)}
        ${pair('What it does', s.summary)}
        ${pair('The app applies', cap(effectText(s).join(', ')))}
        ${(s.levels || []).map((x, i) => pair(`Level ${i + 2}`, [x.summary, cap(effectText(x).join(', '))].filter(Boolean).join('. '))).join('')}
        ${pair('It lasts', durationText(s))}
        ${pair('It ends', s.ends ? `After a ${s.ends === 'short' ? 'short or long' : 'long'} rest` : '')}
      </dl>
      <p class="hint">To use it, choose it under Add a condition on the Combat card.</p>`,
  });

  WASD.conditionForm = { describe, effectText };
})(window.WASD);
