/*
 * races.js: races and subraces in content packs (js/packs/packs.js). The SRD's nine races are in js/data/classes.js.
 *   WASD.packForms.race / subrace({ opener, entry })   add one to a content pack, or edit `entry`
 *   WASD.raceUI.describe(s) / applied(s)               a pack race or subrace in words
 * A race is chosen in New character. Its ability score increases, speed, skills and traits are saved with the
 * character then. The rest (proficiencies, languages, picks, natural armor, bonuses, uses, spells) is read from
 * the pack, so it stops while the pack is off. A subrace can belong to an SRD race or to a pack race.
 */
(function (WASD) {
  'use strict';

  const { esc } = WASD;
  const K = WASD.packs;
  const F = WASD.packForms;
  const E = F.entry;
  const { open, boxes, boxed, COUNTS, picksFrom, pickFields, pair, PICK_WORDS } = F.entryForm;
  const { val, names, whole, input, number, area, select, tick, group, onSelect, levelsFrom, badText, rowIds, addRow, rowActions, rows, filled, addBonuses, bonusRows, bonusesFrom, bonusError, bonusText, USES, usesValue, usesFrom, usesError, againValue, againFrom, againField, listRows, listPicksFrom, addListPicks, listPickText } = WASD.formParts;
  const ABILITIES = WASD.rules.ABILITIES;
  const KEYS = ABILITIES.map((a) => a.key);
  const SKILLS = WASD.rules.SKILLS.map((s) => s.name);
  const { abilityName } = WASD.rules;
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const many = (n, one, more) => `${n} ${n === 1 ? one : more || `${one}s`}`;
  const isCategory = (x) => x === 'simple' || x === 'martial';
  const weaponNamed = (n) => WASD.WEAPONS.find((w) => K.same(w.name, n) || w.id === n);
  const spellNamed = (n) => WASD.spells.find((s) => K.same(s.name, n));

  // ---------- In words ----------

  /** "+2 Dexterity", "-1 Strength" */
  const bonusWords = (s) => Object.keys(s.bonuses || {}).map((k) => `${WASD.signed(s.bonuses[k])} ${abilityName(k)}`);
  const choiceWords = (s) => (!s.abilityPicks ? '' : s.abilityPicks.spread ? '+2 to one ability score and +1 to another, or +1 to three, of your choice'
    : `+${s.abilityPicks.by || s.abilityPicks.value} to ${many(s.abilityPicks.count, 'ability score')} of your choice${s.abilityPicks.others || s.abilityPicks.exclude ? ' (not those above)' : ''}`);
  /** What the app does for a pack race or subrace beyond what is saved with the character, in words. */
  function applied(s) {
    const prof = F.PROFS.filter(([k, v]) => ((k === 'armor' ? s.armorProf : s.weaponProf) || []).includes(v)).map(([, , label]) => label.toLowerCase());
    const weapons = (s.weaponProf || []).filter((x) => !isCategory(x)).map((x) => (weaponNamed(x) || { name: x }).name.toLowerCase());
    const picks = Object.keys(s.pick || {}).map((k) => `${many(s.pick[k], ...PICK_WORDS[k])} of your choice${k === 'cantrips' && s.cantripClass ? ` from the ${s.cantripClass.toLowerCase()} list` : ''}`);
    return [
      prof.length || weapons.length ? `proficiency with ${WASD.listNames([...prof, ...weapons])}` : '',
      (s.skills || []).length ? `proficiency in ${WASD.listNames(s.skills)}` : '',
      (s.tools || []).length ? `proficiency with ${WASD.listNames(s.tools)}` : '',
      (s.languages || []).length ? `the ${s.languages.length === 1 ? 'language' : 'languages'} ${WASD.listNames(s.languages)}` : '',
      ...picks,
      s.feat ? 'one feat of your choice (chosen in New character)' : '',
      s.heavyArmorNoSlow ? 'heavy armor doesn’t lower your speed' : '',
      s.unarmored ? `natural armor: Armor Class ${s.unarmored.base}${s.unarmored.dex ? ' + your Dexterity modifier' : ''} when you wear no armor` : '',
      ...bonusText(s.modifiers),
      ...WASD.formParts.speedText(s.speeds, 1),
      ...(s.resources || []).map((r) => `${r.name} (uses on the Combat card${r.from > 1 ? `, from level ${r.from}` : ''}${r.again ? `, used again by spending ${WASD.rules.againWords(r.again)}` : ''})`),
      (s.cantrips || []).length ? `the ${s.cantrips.length === 1 ? 'cantrip' : 'cantrips'} ${WASD.listNames(s.cantrips)}` : '',
      ...Object.keys(s.spellsAt || {}).map((l) => `${WASD.listNames(s.spellsAt[l])} once per long rest from level ${l}`),
      ...listPickText(s.listPicks),
    ].filter(Boolean);
  }
  /** One line for the Content packs page. */
  const describe = (s) => [s.speed ? `Speed ${s.speed} ft` : '', s.size === 'small' ? 'Small' : '', bonusWords(s).join(', '), choiceWords(s),
    (s.features || []).length ? many(s.features.length, 'trait') : ''].filter(Boolean).join(' · ') || 'Text only';

  // ---------- The form ----------

  const INCREASES = [['0', 'None'], ['1', '+1'], ['2', '+2'], ['3', '+3'], ['-1', '−1'], ['-2', '−2']];
  /** Races a subrace can belong to: those in use, and those in packs that are off. */
  const raceNames = () => [...new Set([...Object.keys(WASD.raceData), ...K.list().flatMap((p) => p.races.map((r) => r.name))])];

  function raceFields(s) {
    const f = {
      entryName: s.name, blurb: s.blurb || '', size: s.size || 'medium', speed: s.speed ? String(s.speed) : '', raceName: s.race || '',
      pickAbilities: s.abilityPicks && s.abilityPicks.spread ? 'spread' : String((s.abilityPicks || { count: 0 }).count), pickBy: String((s.abilityPicks || { by: 1 }).by), pickOthers: !!(s.abilityPicks && s.abilityPicks.others),
      languageNames: (s.languages || []).join(', '), toolNames: (s.tools || []).join(', '), ...pickFields(s), cantripClass: s.cantripClass || '',
      weaponNames: (s.weaponProf || []).filter((x) => !isCategory(x)).map((x) => (weaponNamed(x) || { name: x }).name).join(', '),
      heavyNoSlow: !!s.heavyArmorNoSlow, raceFeat: !!s.feat, armorBase: s.unarmored ? String(s.unarmored.base) : '', armorDex: !!(s.unarmored && s.unarmored.dex),
      cantripNames: (s.cantrips || []).join(', '), spellAbility: Array.isArray(s.spellAbility) ? s.spellAbility.join(',') : s.spellAbility || '',
    };
    KEYS.forEach((k) => { f[`inc-${k}`] = String((s.bonuses || {})[k] || 0); });
    (s.skills || []).forEach((x) => { f[`prof-skill-${WASD.slug(x)}`] = true; });
    (s.skillsFrom || []).forEach((x) => { f[`from-skill-${WASD.slug(x)}`] = true; });
    (s.armorProf || []).forEach((x) => { f[`prof-armor-${x}`] = true; });
    (s.weaponProf || []).filter(isCategory).forEach((x) => { f[`prof-weapon-${x}`] = true; });
    (s.features || []).forEach((x) => addRow(f, 'trait', { name: x.name, text: x.summary }));
    addBonuses(f, s.modifiers);
    WASD.formParts.addSpeeds(f, s.speeds);
    (s.resources || []).forEach((r) => addRow(f, 'uses', { name: r.name, from: String(r.from || 1), count: usesValue(r), rest: r.recharge, again: againValue(r) }));
    Object.keys(s.spellsAt || {}).forEach((l) => addRow(f, 'spellAt', { level: l, names: s.spellsAt[l].join(', ') }));
    addListPicks(f, s.listPicks);
    return f;
  }
  /** The form's answers as a pack entry (checked by js/packs/packs.js before it is saved). */
  function raceFrom(f, isSub) {
    const spellsAt = {};
    filled(f, 'spellAt', 'names').forEach((n) => { const l = f[`spellAt${n}-level`]; spellsAt[l] = [...(spellsAt[l] || []), ...E.realNames(f[`spellAt${n}-names`])]; });
    return {
      ...(isSub ? { race: f.raceName } : { size: f.size, abilityPicks: f.pickAbilities === 'spread' ? { spread: true } : Number(f.pickAbilities) ? { count: Number(f.pickAbilities), by: Number(f.pickBy), others: !!f.pickOthers } : null }),
      name: val(f, 'entryName'), blurb: val(f, 'blurb'), speed: whole(f, 'speed') || (isSub ? 0 : null),
      bonuses: Object.fromEntries(KEYS.filter((k) => Number(f[`inc-${k}`])).map((k) => [k, Number(f[`inc-${k}`])])),
      skills: boxed(f, 'prof-skill', SKILLS), languages: names(f.languageNames), tools: names(f.toolNames),
      armorProf: F.PROFS.filter(([k, v]) => k === 'armor' && f[`prof-armor-${v}`]).map(([, v]) => v),
      weaponProf: [...F.PROFS.filter(([k, v]) => k === 'weapon' && f[`prof-weapon-${v}`]).map(([, v]) => v), ...names(f.weaponNames).map((n) => (weaponNamed(n) || { id: n }).id)],
      pick: picksFrom(f, ['skills', 'languages', 'tools', 'cantrips']), cantripClass: f.cantripClass,
      skillsFrom: Number(f['pick-skills']) ? boxed(f, 'from-skill', SKILLS) : [],
      heavyArmorNoSlow: !!f.heavyNoSlow, feat: !!f.raceFeat, unarmored: f.armorBase ? { base: Number(f.armorBase), dex: !!f.armorDex } : null,
      features: filled(f, 'trait', 'name').map((n) => ({ name: val(f, `trait${n}-name`), summary: val(f, `trait${n}-text`) })),
      modifiers: bonusesFrom(f),
      speeds: WASD.formParts.speedsFrom(f, { from: 1 }),
      resources: filled(f, 'uses', 'name').map((n) => ({ name: val(f, `uses${n}-name`), from: Number(f[`uses${n}-from`]), ...usesFrom(f[`uses${n}-count`]), recharge: f[`uses${n}-rest`], ...againFrom(f[`uses${n}-again`]) })),
      cantrips: E.realNames(f.cantripNames), spellsAt, spellAbility: String(f.spellAbility || '').includes(',') ? f.spellAbility.split(',') : f.spellAbility,
      listPicks: listPicksFrom(f, true),
    };
  }
  const weaponError = (f) => {
    const wrong = names(f.weaponNames).find((n) => !weaponNamed(n));
    return wrong ? { message: `“${wrong}” isn’t a weapon in the free rules. Check the spelling, or use simple or martial weapons above.`, field: 'weaponNames' } : null;
  };
  const cantripError = (f) => {
    const wrong = names(f.cantripNames).find((n) => spellNamed(n) && spellNamed(n).level > 0);
    return wrong ? { message: `${spellNamed(wrong).name} isn’t a cantrip. Put it under spells at a character level.`, field: 'cantripNames' } : null;
  };

  function form({ opener, entry }, isSub) {
    const kind = isSub ? 'subraces' : 'races';
    const one = isSub ? 'subrace' : 'race';
    return open({
      kind, one, entry, opener,
      initial: entry ? raceFields(entry) : {
        ...E.firstPack(), entryName: '', blurb: '', size: 'medium', speed: isSub ? '' : '30', raceName: '', pickAbilities: '0', pickBy: '1',
        cantripClass: '', armorBase: '', spellAbility: '', ...Object.fromEntries(KEYS.map((k) => [`inc-${k}`, '0'])),
      },
      from: (f) => raceFrom(f, isSub),
      steps: [
        {
          title: 'Name and speed',
          rerenderOnChange: onSelect,
          render: ({ fields: f }) => `
            ${entry ? `<p>${isSub ? `A subrace of ${esc(entry.race)}. ` : ''}Characters that have it are updated when you save. Their ability scores, speed, skills and hit points stay as they are.</p>`
              : E.packFields(f) + (isSub ? select(f, 'raceName', 'Race it belongs to', [['', 'Choose'], ...raceNames().map((n) => [n, n])]) : '')}
            ${input(f, 'entryName', `${cap(one)} name`, { max: K.MAX.name })}
            ${input(f, 'blurb', 'Short description (optional)', { max: 300, hint: `Shown when you choose a ${one} in New character.` })}
            ${isSub ? '' : select(f, 'size', 'Size', [['medium', 'Medium'], ['small', 'Small (disadvantage with heavy weapons)']], { narrow: true })}
            ${number(f, 'speed', isSub ? 'Speed in feet, if it isn’t the race’s (optional)' : 'Speed in feet', { min: 5, max: 120, step: 5 })}`,
          validate({ fields: f }) {
            const e = (!entry && E.packError(f)) || (isSub && !f.raceName && { message: 'Choose the race it belongs to.', field: 'raceName' })
              || E.nameError(f, kind, f.raceName, entry) || badText(f, ['blurb']);
            if (e) return e;
            const n = whole(f, 'speed');
            return (val(f, 'speed') || !isSub) && !(n >= 5 && n <= 120) ? { message: 'Enter the speed in feet, a whole number from 5 to 120.', field: 'speed' } : null;
          },
        },
        {
          title: 'Ability scores',
          rerenderOnChange: onSelect,
          actions: rowActions,
          render: ({ fields: f }) => `
            ${group('Ability score increases', `<p class="hint">Added to the scores when a character is made.${isSub ? ' They come on top of the race’s.' : ''}</p>`
              + ABILITIES.map((a) => select(f, `inc-${a.key}`, a.name, INCREASES, { narrow: true })).join(''))}
            ${isSub ? '' : group('Scores the player chooses (optional)', select(f, 'pickAbilities', 'How many', [...COUNTS(6), ['spread', '+2 and +1, or +1 to three (the player chooses)']], { narrow: true })
              + (Number(f.pickAbilities) ? select(f, 'pickBy', 'Each goes up by', [['1', '1'], ['2', '2']], { narrow: true }) + tick(f, 'pickOthers', 'Only scores without an increase above') : ''))}`,
          validate({ fields: f }) {
            const free = KEYS.filter((k) => !Number(f[`inc-${k}`])).length;
            return !isSub && Number(f.pickAbilities) && f.pickOthers && Number(f.pickAbilities) > free
              ? { message: `Only ${free} ability ${free === 1 ? 'score has' : 'scores have'} no increase. Choose fewer, or uncheck the last box.`, field: 'pickAbilities' } : null;
          },
        },
        {
          title: 'Proficiencies and languages',
          rerenderOnChange: onSelect,
          actions: rowActions,
          render: ({ fields: f }) => `
            ${boxes(f, 'prof-skill', 'Skills (optional)', SKILLS.map((n) => [n, n]))}
            ${input(f, 'languageNames', 'Languages', { max: 400, hint: 'Names with commas between them, for example: Common, Elvish. Languages the player picks are below.' })}
            ${input(f, 'toolNames', 'Tools (optional)', { max: 400, hint: 'Names with commas between them.' })}
            ${group('Armor and weapons (optional)', F.PROFS.map(([k, v, label]) => tick(f, `prof-${k}-${v}`, label)).join('')
              + input(f, 'weaponNames', 'These weapons', { max: 600, hint: 'Weapons from the free rules, with commas between them, for example: Longsword, Shortbow.' })
              + tick(f, 'heavyNoSlow', 'Heavy armor doesn’t lower the speed'))}
            ${group('The player chooses (optional)', select(f, 'pick-skills', 'Skills', COUNTS(6), { narrow: true })
              + (Number(f['pick-skills']) ? boxes(f, 'from-skill', 'Only from these skills (tick none for any)', SKILLS.map((n) => [n, n])) : '')
              + select(f, 'pick-languages', 'Languages', COUNTS(4), { narrow: true }) + select(f, 'pick-tools', 'Tools', COUNTS(4), { narrow: true })
              + tick(f, 'raceFeat', 'One feat, chosen when the character is made'))}`,
          validate: ({ fields: f }) => weaponError(f) || badText(f, ['languageNames', 'toolNames', 'weaponNames']),
        },
        {
          title: 'Traits',
          actions: rowActions,
          render: ({ fields: f }) => `
            <p>What the ${one} can do, as text: darkvision, resistances and so on. They are listed on the Features card.</p>
            ${rows(f, 'trait', 'Trait', 'name', {}, (p) => input(f, `${p}name`, 'Name', { max: K.MAX.name }) + area(f, `${p}text`, 'What it does'))}`,
          validate({ fields: f }) {
            for (const n of rowIds(f, 'trait')) {
              const p = `trait${n}-`;
              if (val(f, `${p}text`) && !WASD.slug(val(f, `${p}name`))) return { message: 'Give this trait a name.', field: `${p}name` };
              if (val(f, `${p}name`) && !val(f, `${p}text`)) return { message: `Write what ${val(f, `${p}name`)} does.`, field: `${p}text` };
              const bad = badText(f, [`${p}name`, `${p}text`]);
              if (bad) return bad;
            }
            return null;
          },
        },
        {
          title: 'Rules the app applies (optional)',
          rerenderOnChange: onSelect,
          actions: rowActions,
          render: ({ fields: f }) => `
            <p>The app can do these for you. Skip what your ${one} doesn’t have.</p>
            ${group('Natural armor', select(f, 'armorBase', 'Armor Class when wearing no armor', [['', 'None'], ...Array.from({ length: 11 }, (_, i) => [String(10 + i), String(10 + i)])], { narrow: true })
              + (f.armorBase ? tick(f, 'armorDex', 'Add the Dexterity modifier') : '')
              + '<p class="hint">It counts when you wear no armor, and the best way to work out your Armor Class is used. A shield still adds its bonus.</p>')}
            <h3>Bonuses</h3>
            ${bonusRows(f, { scores: false })}
            ${WASD.formParts.speedFields(f, { from: 1, unit: 'character level' })}
            <h3>Limited uses</h3>
            <p class="hint">For something you can do a number of times before a rest, like a breath weapon. It gets a counter on the Combat card.</p>
            ${rows(f, 'uses', 'Limited use', 'name', { from: '1', count: '1', rest: 'long' }, (p) => input(f, `${p}name`, 'Name', { max: K.MAX.name })
              + select(f, `${p}from`, 'From character level', levelsFrom(1), { narrow: true }) + select(f, `${p}count`, 'How many uses', USES)
              + select(f, `${p}rest`, 'Uses come back after', [['long', 'A long rest'], ['short', 'A short or long rest']]) + againField(f, p))}
            ${listRows(f, { from: 1, unit: 'character level' })}`,
          validate: ({ fields: f }) => bonusError(f) || WASD.formParts.speedError(f) || usesError(f),
        },
        {
          title: 'Spells (optional)',
          rerenderOnChange: onSelect,
          actions: rowActions,
          render: ({ fields: f }) => `
            <p>Type spell names with commas between them. Racial spells don’t count against a class’s spells.</p>
            ${input(f, 'cantripNames', 'Cantrips you always know', { max: 400, hint: 'Cast at will.' })}
            ${select(f, 'pick-cantrips', 'Cantrips the player chooses', COUNTS(4), { narrow: true })}
            ${Number(f['pick-cantrips']) ? select(f, 'cantripClass', 'From the spell list of', [['', 'Any class'], ...Object.keys(WASD.classData).map((c) => [c, c])], { narrow: true }) : ''}
            <h3>Spells from a character level</h3>
            <p class="hint">Cast once per long rest without a spell slot.</p>
            ${rows(f, 'spellAt', 'Spell group', 'level', { level: '3' }, (p) => select(f, `${p}level`, 'From character level', levelsFrom(1), { narrow: true }) + input(f, `${p}names`, 'Spells', { max: 400 }))}
            ${select(f, 'spellAbility', 'Spellcasting ability for these spells', [['', 'Choose'], ...ABILITIES.map((a) => [a.key, a.name]), ['int,wis,cha', 'The player chooses: Intelligence, Wisdom or Charisma']], { narrow: true })}`,
          validate({ fields: f }) {
            const e = ['cantripNames', ...rowIds(f, 'spellAt').map((n) => `spellAt${n}-names`)].reduce((x, id) => x || E.spellError(f, id), null) || cantripError(f);
            if (e) return e;
            const casts = names(f.cantripNames).length || Number(f['pick-cantrips']) || filled(f, 'spellAt', 'names').length;
            return casts && !f.spellAbility ? { message: 'Choose the ability these spells use.', field: 'spellAbility' } : null;
          },
        },
      ],
      review: (s) => {
        const what = applied(s);
        return `
          <dl class="pair-list review-list">
            ${pair(cap(one), isSub ? `${s.name}, a subrace of ${s.race}` : s.name)}
            ${pair('Speed', s.speed ? `${s.speed} feet` : 'The race’s')}
            ${isSub ? '' : pair('Size', s.size === 'small' ? 'Small' : 'Medium')}
            ${pair('Ability scores', [...bonusWords(s), choiceWords(s)].filter(Boolean).join(', ') || 'No change')}
            ${pair('Traits', (s.features || []).map((x) => x.name).join(', ') || 'None')}
            ${pair('The app applies', what.length ? cap(what.join('; ')) : 'Nothing more')}
          </dl>
          <p class="hint">To use it, choose it on the Race step of New character.</p>`;
      },
    });
  }
  F.race = (o) => form(o, false);
  F.subrace = (o) => form(o, true);

  WASD.raceUI = { describe, applied };
})(window.WASD);
