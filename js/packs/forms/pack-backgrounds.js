/*
 * pack-backgrounds.js: the dialog for a background in a content pack (js/packs/packs.js).
 *   WASD.packForms.background({ opener, entry })   add one to a content pack, or edit `entry`
 */
(function (WASD) {
  'use strict';

  const { slug } = WASD;
  const { cap } = WASD.words;
  const K = WASD.packs;
  const F = WASD.packForms;
  const E = F.entry;
  const { open, boxes, boxed, COUNTS, picksFrom, pickFields, pair } = F.entryForm;
  const { pickText } = WASD.featUI;
  const { val, names, whole, input, number, area, select, group, badText, rowActions } = WASD.formParts;
  const SKILLS = WASD.rules.SKILLS.map((s) => s.name);

  const TABLES = [['personality', 'Personality traits'], ['ideal', 'Ideals'], ['bond', 'Bonds'], ['flaw', 'Flaws']];
  const lines = (s) => String(s || '').split('\n').map((x) => x.trim()).filter(Boolean);
  /** "Torch x5, Rope" -> equipment ['Rope'], consumables [{ name: 'Torch', qty: 5 }] */
  function gearFrom(text) {
    const out = { equipment: [], consumables: [] };
    names(text).forEach((x) => { const m = /^(.+?)\s+[x×](\d{1,3})$/i.exec(x); if (m) out.consumables.push({ name: m[1], qty: Number(m[2]) }); else out.equipment.push(x); });
    return out;
  }
  function backgroundFields(s) {
    const f = {
      entryName: s.name, blurb: s.blurb || '', toolNames: (s.tools || []).join(', '), languageNames: (s.languages || []).join(', '), ...pickFields(s),
      featureName: (s.feature || { name: '' }).name, featureText: (s.feature || { summary: '' }).summary, gold: String(s.gold || 0),
      gear: [...(s.equipment || []), ...(s.consumables || []).map((x) => `${x.name} x${x.qty}`)].join(', '),
    };
    (s.skills || []).forEach((x) => { f[`prof-skill-${slug(x)}`] = true; });
    (s.skillsFrom || []).forEach((x) => { f[`from-skill-${slug(x)}`] = true; });
    TABLES.forEach(([k]) => { f[`table-${k}`] = ((s.characteristics || {})[k] || []).join('\n'); });
    return f;
  }
  const backgroundFrom = (f) => ({
    name: val(f, 'entryName'), blurb: val(f, 'blurb'), skills: boxed(f, 'prof-skill', SKILLS), tools: names(f.toolNames), languages: names(f.languageNames),
    pick: picksFrom(f, ['skills', 'languages', 'artisan', 'instruments', 'gaming']), skillsFrom: Number(f['pick-skills']) ? boxed(f, 'from-skill', SKILLS) : [],
    feature: val(f, 'featureName') ? { name: val(f, 'featureName'), summary: val(f, 'featureText') } : null,
    ...gearFrom(f.gear), gold: whole(f, 'gold') || 0,
    characteristics: Object.fromEntries(TABLES.map(([k]) => [k, lines(f[`table-${k}`])])),
  });
  F.background = ({ opener, entry }) => open({
    kind: 'backgrounds', one: 'background', entry, opener,
    initial: entry ? backgroundFields(entry) : { ...E.firstPack(), entryName: '', blurb: '', featureName: '', featureText: '', gear: '', gold: '10' },
    from: backgroundFrom,
    steps: [
      {
        title: 'Name and proficiencies',
        rerenderOnChange: (el) => el.id === 'packId' || el.id === 'pick-skills',
        actions: rowActions,
        render: ({ fields: f }) => `
          ${entry ? '<p>Characters that have it are updated when you save. Their gear stays as it is.</p>' : E.packFields(f)}
          ${input(f, 'entryName', 'Background name', { max: K.MAX.name })}
          ${input(f, 'blurb', 'Short description (optional)', { max: 300, hint: 'Shown when you choose a background.' })}
          ${boxes(f, 'prof-skill', 'Skills', SKILLS.map((n) => [n, n]), 'Most backgrounds give two. Skills the player chooses are below.')}
          ${input(f, 'toolNames', 'Tools (optional)', { max: 400, hint: 'Names with commas between them, for example: Disguise kit, Thieves’ tools.' })}
          ${input(f, 'languageNames', 'Languages (optional)', { max: 400, hint: 'Only fixed ones. Languages the player picks are below.' })}
          ${group('The player chooses', select(f, 'pick-skills', 'Skills', COUNTS(4), { narrow: true }) + select(f, 'pick-languages', 'Languages', COUNTS(4), { narrow: true }) + select(f, 'pick-artisan', 'Kinds of artisan’s tools', COUNTS(2), { narrow: true })
            + select(f, 'pick-instruments', 'Musical instruments', COUNTS(2), { narrow: true }) + select(f, 'pick-gaming', 'Gaming sets', COUNTS(2), { narrow: true }))}
          ${Number(f['pick-skills']) ? boxes(f, 'from-skill', 'Skills to choose from (tick none for any)', SKILLS.map((n) => [n, n])) : ''}`,
        validate: ({ fields: f }) => (!entry && E.packError(f)) || E.nameError(f, 'backgrounds', '', entry) || badText(f, ['blurb', 'toolNames', 'languageNames']),
      },
      {
        title: 'Feature and gear',
        render: ({ fields: f }) => `
          ${input(f, 'featureName', 'Feature name (optional)', { max: K.MAX.name })}
          ${area(f, 'featureText', 'What the feature does', { rows: 4 })}
          ${area(f, 'gear', 'Starting gear (optional)', { rows: 2, max: 1500, hint: 'Names with commas between them. Write x5 after something that is used up, for example: Torch x5, Common clothes.' })}
          ${number(f, 'gold', 'Starting gold pieces', { max: 10000 })}`,
        validate({ fields: f }) {
          if (val(f, 'featureText') && !slug(val(f, 'featureName'))) return { message: 'Give the feature a name.', field: 'featureName' };
          if (val(f, 'featureName') && !val(f, 'featureText')) return { message: `Write what ${val(f, 'featureName')} does.`, field: 'featureText' };
          const g = whole(f, 'gold');
          if (val(f, 'gold') && !(g >= 0 && g <= 10000)) return { message: 'Enter a whole number from 0 to 10000.', field: 'gold' };
          return badText(f, ['featureName', 'featureText', 'gear']);
        },
      },
      {
        title: 'Traits tables (optional)',
        render: ({ fields: f }) => `
          <p>Ideas for the character’s traits, one on each line. “Roll traits” in Edit details on the Identity card picks from them.</p>
          ${TABLES.map(([k, label]) => area(f, `table-${k}`, label, { rows: 3 })).join('')}`,
        validate({ fields: f }) {
          const long = TABLES.find(([k]) => lines(f[`table-${k}`]).length > 20 || lines(f[`table-${k}`]).some((x) => x.length > 500));
          return long ? { message: 'Use at most 20 lines, each up to 500 characters.', field: `table-${long[0]}` } : badText(f, TABLES.map(([k]) => `table-${k}`));
        },
      },
    ],
    review: (s) => {
      const gear = [...(s.equipment || []), ...(s.consumables || []).map((x) => `${x.name} ×${x.qty}`), ...(s.gold ? [`${s.gold} gp`] : [])];
      return `
        <dl class="pair-list review-list">
          ${pair('Background', s.name)}
          ${pair('Skills', WASD.listNames(s.skills || []) || 'None')}
          ${pair('Tools and languages', cap([...(s.tools || []), ...(s.languages || []), ...pickText(s)].join(', ')) || 'None')}
          ${pair('Feature', (s.feature || {}).name || 'None')}
          ${pair('Starting gear', gear.join(', ') || 'None')}
        </dl>
        <p class="hint">To use it, choose it in New character, or type its name in Edit details on the Identity card. Starting gear is only given to new characters.</p>`;
    },
  });
})(window.WASD);
