/*
 * pack-feats.js: the dialog for a feat in a content pack (js/packs/packs.js), with the forms a feat can give.
 *   WASD.packForms.feat({ opener, entry })   add one to a content pack, or edit `entry`
 * What a character does with a feat is in js/play/feats.js.
 */
(function (WASD) {
  'use strict';

  const { esc, slug } = WASD;
  const { cap, orList } = WASD.words;
  const K = WASD.packs;
  const F = WASD.packForms;
  const E = F.entry;
  const { open, boxes, boxed, COUNTS, picksFrom, pickFields, pair } = F.entryForm;
  const { applied } = WASD.featUI;
  const { addSpeeds, speedFields, speedsFrom, speedError, powerRows, addPowers, powersFrom, powerError, listRows, listPicksFrom, addListPicks, val, names, whole, input, number, area, select, tick, group, onSelect, badText, rowIds, addRow, rowActions, rows, filled, addBonuses, bonusRows, bonusesFrom, bonusError, USES, usesValue, usesFrom, usesError, againValue, againFrom, againField } = WASD.formParts;
  const { ABILITIES } = WASD.rules;
  const SKILLS = WASD.rules.SKILLS.map((s) => s.name);
  const { abilityName } = WASD.rules;

  // ---------- Forms a feat gives (js/play/transform.js) ----------

  /*
   * Short lines instead of many fields, in the words the app shows them in:
   *   changes   "Strength 17, +2 Dexterity, +1 AC"     speeds   "climb walk, fly 60"
   *   weapons   one a line: "Claws, 1d8 slashing, Strength or Dexterity, 5 ft."  ("ranged" for a ranged attack)
   */
  const FORM_STATS = ['ac', 'speed', 'toHit', 'damage', 'save', 'check', 'initiative', ...ABILITIES.map((a) => a.key)];
  const statNamed = (t) => FORM_STATS.find((k) => slug(WASD.rules.STAT_LABELS[k]) === slug(t) || k === slug(t));
  const DIE_SIZES = ['d4', 'd6', 'd8', 'd10', 'd12'];
  function changesOf(line) {
    return names(line).map((part) => {
      const t = part.replace(/−/g, '-');
      const before = /^([+-]\d{1,3})\s+(.+)$/.exec(t); // "+1 AC"
      const after = /^(.+?)\s+([+-]\d{1,3})$/.exec(t); // "AC +1"
      const stat = statNamed(before ? before[2] : after ? after[1] : '');
      if (stat) return { stat, value: Number(before ? before[1] : after[2]) };
      const set = /^(.+?)\s+(\d{1,2})$/.exec(t);
      const key = set && ABILITIES.find((a) => slug(a.name) === slug(set[1]) || a.key === slug(set[1]));
      return key ? { stat: key.key, set: Number(set[2]) } : { bad: part };
    });
  }
  const formSpeedsOf = (line) => names(line).map((part) => {
    const m = /^(climb|swim|fly)\s+(walk|\d{1,3})(?:\s*ft\.?)?$/i.exec(part);
    return m ? { kind: m[1].toLowerCase(), feet: m[2].toLowerCase() === 'walk' ? 'walk' : Number(m[2]) } : { bad: part };
  });
  const formWeaponsOf = (textLines) => String(textLines || '').split('\n').map((x) => x.trim()).filter(Boolean).map((line) => {
    const [name, hit, by, ...rest] = line.split(',').map((x) => x.trim());
    const d = /^(\d{1,2}d\d{1,2})\s+([a-z]+)$/i.exec(hit || '');
    const ability = String(by || '').split(/\s+or\s+/i).map((x) => (ABILITIES.find((a) => slug(a.name) === slug(x) || a.key === slug(x)) || {}).key);
    if (!name || !d || !K.DAMAGE.includes(d[2].toLowerCase()) || !ability.length || ability.some((x) => !x)) return { bad: line };
    const ranged = rest.some((x) => /^ranged$/i.test(x));
    const range = rest.filter((x) => !/^ranged$/i.test(x)).join(', ');
    return { name, dice: d[1].toLowerCase(), type: d[2].toLowerCase(), ability, ...(ranged ? { ranged } : {}), ...(range ? { range } : {}) };
  });
  const formWeaponText = (a) => [a.name, `${a.dice} ${a.type}`, orList(a.ability.map(abilityName)).replace(/, /g, ' or '), a.ranged ? 'ranged' : '', a.range || ''].filter(Boolean).join(', ');
  const addForms = (f, forms) => (forms || []).forEach((x) => addRow(f, 'form', {
    name: x.name, text: x.text || '', beast: x.beast || '', ac: x.ac ? String(x.ac) : '', changes: (x.modifiers || []).map(WASD.rules.formatModifier).join(', '),
    speeds: (x.speeds || []).map((s) => `${s.kind} ${s.feet}`).join(', '), weapons: (x.attacks || []).map(formWeaponText).join('\n'),
    regain: x.regain ? String(x.regain) : '', exhaustion: String(x.exhaustion || 0), noSpells: !!x.noSpells, was: x.name,
  }));
  /** entry: what was saved before, so the notes of natural weapons (the form has no field for them) are kept. */
  const formsFrom = (f, entry) => filled(f, 'form', 'name').map((n) => {
    const p = `form${n}-`;
    const old = ((entry && entry.forms) || []).find((x) => x.name === f[`${p}was`]) || {};
    const noteOf = (a) => ((old.attacks || []).find((y) => slug(y.name) === slug(a.name)) || {}).note;
    return {
      name: val(f, `${p}name`), text: val(f, `${p}text`), beast: f[`${p}beast`] || '', ac: whole(f, `${p}ac`) || 0, modifiers: changesOf(f[`${p}changes`]), speeds: formSpeedsOf(f[`${p}speeds`]),
      attacks: formWeaponsOf(f[`${p}weapons`]).map((a) => (noteOf(a) ? { ...a, note: noteOf(a) } : a)), noSpells: !!f[`${p}noSpells`], regain: whole(f, `${p}regain`) || 0, exhaustion: Number(f[`${p}exhaustion`]) || 0,
    };
  });
  const formRows = (f) => rows(f, 'form', 'Form', 'name', { beast: '', exhaustion: '0' }, (p) => input(f, `${p}name`, 'Name', { max: K.MAX.name })
    + area(f, `${p}text`, 'What it does (optional)', { rows: 3 })
    + select(f, `${p}beast`, 'Has the statistics of a beast (optional)', [['', 'No, the character’s own'], ...WASD.BEASTS.map((b) => [b.name, b.name])], { hint: 'The beast’s Strength, Dexterity, Constitution, AC, speeds and attacks. Hit points stay the character’s.' })
    + input(f, `${p}changes`, 'Scores and bonuses (optional)', { hint: 'With commas between them, for example: Strength 17, +1 AC, +10 Speed. A score without a plus becomes that number, unless it is already higher.' })
    + number(f, `${p}ac`, 'Armor Class at least (optional)', { min: 1, max: 30 })
    + input(f, `${p}speeds`, 'Other speeds (optional)', { hint: 'For example: climb walk, fly 60. “walk” is the same as the walking speed.' })
    + area(f, `${p}weapons`, 'Natural weapons (optional)', { rows: 2, max: 1000, hint: 'One on each line, for example: Claws, 1d8 slashing, Strength or Dexterity, 5 ft. Write “ranged” at the end for a ranged attack.' })
    + tick(f, `${p}noSpells`, 'No spells in this form')
    + number(f, `${p}regain`, 'Hit points back each turn, at half or less (optional)', { min: 1, max: 50, hint: 'The Constitution modifier is added. The player presses a button.' })
    + select(f, `${p}exhaustion`, 'Levels of exhaustion when it ends', [['0', 'None'], ...[1, 2, 3, 4, 5].map((x) => [String(x), String(x)])], { narrow: true }));
  function formError(f) {
    for (const n of rowIds(f, 'form')) {
      const p = `form${n}-`;
      if (!val(f, `${p}name`)) return { message: 'Give the form a name, or remove it.', field: `${p}name` };
      const bad = badText(f, ['name', 'text', 'changes', 'speeds', 'weapons'].map((k) => p + k));
      if (bad) return bad;
      const c = changesOf(f[`${p}changes`]).find((x) => x.bad);
      if (c) return { message: `“${c.bad}” can’t be read. Write it like Strength 17 or +1 AC.`, field: `${p}changes` };
      const s = formSpeedsOf(f[`${p}speeds`]).find((x) => x.bad);
      if (s) return { message: `“${s.bad}” can’t be read. Write it like climb 30, or climb walk.`, field: `${p}speeds` };
      const w = formWeaponsOf(f[`${p}weapons`]).find((x) => x.bad);
      if (w) return { message: `“${w.bad}” can’t be read. Write it like: Claws, 1d8 slashing, Strength or Dexterity.`, field: `${p}weapons` };
      for (const [k, hi] of [['ac', 30], ['regain', 50]]) { const v = whole(f, p + k); if (val(f, p + k) && !(v >= 1 && v <= hi)) return { message: `Enter a whole number from 1 to ${hi}, or leave it empty.`, field: p + k }; }
    }
    return null;
  }

  // ---------- Feat ----------

  function featFields(s) {
    const f = {
      entryName: s.name, featText: s.summary, needsText: s.prerequisiteText || '', needsRace: (s.prerequisiteRace || []).join(', '), toolNames: (s.tools || []).join(', '), languageNames: (s.languages || []).join(', '),
      raiseBy: String((s.raise || { by: 0 }).by), raiseSave: !!(s.raise && s.raise.save), ...pickFields(s), featSpells: (s.spells || []).join(', '), spellAbility: s.spellAbility || '', spellSlots: !!s.spellSlots,
    };
    const needs = Object.keys(s.prerequisite || {});
    f.needsAbility = needs[0] || '';
    f.needsOr = s.prerequisiteAny ? needs[1] || '' : '';
    f.needsScore = needs.length ? String(s.prerequisite[needs[0]]) : '13';
    f.needsCasts = !!s.prerequisiteCasts;
    f.needsClassCasting = !!s.prerequisiteClassCasting;
    f.needsSmall = s.prerequisiteSize === 'small';
    f.needsArmor = s.prerequisiteArmor || '';
    f.needsLevel = s.prerequisiteLevel ? String(s.prerequisiteLevel) : '';
    f.needsFeats = (s.prerequisiteFeats || []).join(', ');
    f.pairGroup = s.pair || '';
    f.repeatable = !!s.repeatable;
    f.spellClass = s.spellClass || '';
    f.cantripsAttack = !!s.cantripsAttack;
    addSpeeds(f, s.speeds);
    f.mediumDex = s.mediumArmor && s.mediumArmor.maxDex ? String(s.mediumArmor.maxDex) : '';
    f.mediumStealth = !!(s.mediumArmor && s.mediumArmor.stealth);
    f.unarmedDie = s.unarmedDie || '';
    f.unarmedDex = !!s.unarmedDex;
    addForms(f, s.forms);
    addPowers(f, s.powers);
    f.powerWeapons = s.powerAttack ? s.powerAttack.weapons : '';
    f.powerHit = s.powerAttack ? String(s.powerAttack.hit) : '-5';
    f.powerDamage = s.powerAttack ? String(s.powerAttack.damage) : '10';
    ((s.raise && s.raise.from) || []).forEach((k) => { f[`raise-${k}`] = true; });
    (s.armorProf || []).forEach((x) => { f[`prof-armor-${x}`] = true; });
    (s.weaponProf || []).forEach((x) => { f[`prof-weapon-${x}`] = true; });
    (s.skills || []).forEach((x) => { f[`prof-skill-${slug(x)}`] = true; });
    (s.saves || []).forEach((x) => { f[`prof-save-${x}`] = true; });
    addBonuses(f, s.modifiers);
    (s.resources || []).forEach((r) => addRow(f, 'uses', { name: r.name, count: usesValue(r), rest: r.recharge, addsTo: r.addsTo || '', die: r.die || '', again: againValue(r) }));
    addListPicks(f, s.listPicks);
    return f;
  }
  const KEYS = ABILITIES.map((a) => a.key);
  /** The scores a feat needs, from the form: one, or one of two (“or”) with the same score. */
  function needsFrom(f, entry) {
    const before = (entry && entry.prerequisite) || {};
    const shown = entry ? featFields(entry) : {};
    // Unchanged: keep what was saved, also what the form can't show (an imported feat with several scores, or two different ones).
    if (entry && ['needsAbility', 'needsOr', 'needsScore'].every((k) => String(f[k] || '') === String(shown[k] || ''))) return { prerequisite: { ...before }, prerequisiteAny: !!entry.prerequisiteAny };
    const n = whole(f, 'needsScore');
    const or = f.needsAbility && f.needsOr && f.needsOr !== f.needsAbility ? f.needsOr : '';
    // Without an “or”, the other scores an imported feat needs stay as they were.
    const more = entry && !entry.prerequisiteAny && !or ? Object.fromEntries(Object.entries(before).slice(1)) : {};
    return { prerequisite: { ...(f.needsAbility ? { [f.needsAbility]: n } : {}), ...(or ? { [or]: n } : {}), ...more }, prerequisiteAny: !!or };
  }
  /** What an imported feat's spells cost (the form shows it but has no fields for it), for the spells and counters still in the form. */
  function costsFrom(f, entry) {
    const has = (list, n) => list.some((x) => slug(x) === slug(n));
    const counters = filled(f, 'uses', 'name').map((n) => val(f, `uses${n}-name`));
    return ((entry && entry.spellCosts) || []).filter((x) => has(names(f.featSpells), x.spell))
      // The feat's only counter with a new name is still the one they spend.
      .map((x) => (x.cost && !has(counters, x.counter) && counters.length === 1 ? { ...x, counter: counters[0] } : x))
      .filter((x) => !x.cost || has(counters, x.counter));
  }
  const featFrom = (f, entry) => {
    return {
      name: val(f, 'entryName'), summary: val(f, 'featText'), ...needsFrom(f, entry), prerequisiteCasts: !!f.needsCasts, prerequisiteClassCasting: !!f.needsClassCasting, prerequisiteSize: f.needsSmall ? 'small' : '', prerequisiteArmor: f.needsArmor || '',
      prerequisiteRace: names(f.needsRace), prerequisiteText: val(f, 'needsText'), repeatable: !!f.repeatable,
      prerequisiteLevel: Number(f.needsLevel) || null, prerequisiteFeats: names(f.needsFeats), pair: val(f, 'pairGroup'),
      raise: Number(f.raiseBy) ? { from: KEYS.filter((k) => f[`raise-${k}`]), by: Number(f.raiseBy), save: !!f.raiseSave } : null,
      modifiers: bonusesFrom(f),
      speeds: speedsFrom(f),
      armorProf: F.PROFS.filter(([k, v]) => k === 'armor' && f[`prof-armor-${v}`]).map(([, v]) => v),
      weaponProf: F.PROFS.filter(([k, v]) => k === 'weapon' && f[`prof-weapon-${v}`]).map(([, v]) => v),
      skills: boxed(f, 'prof-skill', SKILLS), saves: boxed(f, 'prof-save', KEYS), tools: names(f.toolNames), languages: names(f.languageNames),
      pick: picksFrom(f, ['skills', 'skillsOrTools', 'expertise', 'tools', 'languages', 'weapons', 'cantrips', 'spells', 'invocations']),
      unarmedDie: f.unarmedDie || '', unarmedDex: !!f.unarmedDex, forms: formsFrom(f, entry),
      powerAttack: f.powerWeapons ? { weapons: f.powerWeapons, hit: whole(f, 'powerHit'), damage: whole(f, 'powerDamage') } : null,
      resources: filled(f, 'uses', 'name').map((n) => ({ name: val(f, `uses${n}-name`), ...usesFrom(f[`uses${n}-count`]), recharge: f[`uses${n}-rest`], addsTo: val(f, `uses${n}-addsTo`), ...(f[`uses${n}-die`] ? { die: f[`uses${n}-die`] } : {}), ...againFrom(f[`uses${n}-again`]) })),
      spells: E.realNames(f.featSpells), spellAbility: f.spellAbility, spellSlots: !!f.spellSlots, spellCosts: costsFrom(f, entry),
      spellClass: Number(f['pick-cantrips']) || Number(f['pick-spells']) ? f.spellClass || '' : '',
      cantripsAttack: !!Number(f['pick-cantrips']) && !!f.cantripsAttack,
      mediumArmor: { ...(f.mediumDex ? { maxDex: Number(f.mediumDex) } : {}), ...(f.mediumStealth ? { stealth: true } : {}) },
      listPicks: listPicksFrom(f, false), powers: powersFrom(f),
    };
  };
  F.feat = ({ opener, entry }) => open({
    kind: 'feats', one: 'feat', entry, opener,
    initial: entry ? featFields(entry) : { ...E.firstPack(), entryName: '', featText: '', needsAbility: '', needsOr: '', needsScore: '13', needsArmor: '', needsText: '', raiseBy: '0', spellAbility: '', spellClass: '', powerHit: '-5', powerDamage: '10' },
    from: (f) => featFrom(f, entry),
    steps: [
      {
        title: 'Name and text',
        rerenderOnChange: onSelect,
        actions: rowActions, // the checkboxes
        render: ({ fields: f }) => `
          ${entry ? '<p>Characters that have it are updated when you save.</p>' : E.packFields(f)}
          ${input(f, 'entryName', 'Feat name', { max: K.MAX.name })}
          ${area(f, 'featText', 'What it does', { rows: 5 })}
          ${group('Prerequisite (optional)', select(f, 'needsAbility', 'Ability score needed', [['', 'None'], ...ABILITIES.map((a) => [a.key, a.name])], { narrow: true })
            + (f.needsAbility ? select(f, 'needsOr', 'Or this one instead', [['', 'None'], ...ABILITIES.filter((a) => a.key !== f.needsAbility).map((a) => [a.key, a.name])], { narrow: true })
              + number(f, 'needsScore', 'At least', { min: 1, max: 30 }) : '')
            + tick(f, 'needsCasts', 'The ability to cast at least one spell')
            + tick(f, 'needsClassCasting', 'The Spellcasting or Pact Magic feature (from a class)')
            + tick(f, 'needsSmall', 'Or any Small race (with the races above, or alone)')
            + select(f, 'needsArmor', 'Armor proficiency needed', [['', 'None'], ['light', 'Light armor'], ['medium', 'Medium armor'], ['heavy', 'Heavy armor']], { narrow: true })
            + input(f, 'needsRace', 'Race needed (optional)', { max: 400, hint: 'Races or subraces with commas between them; any one is enough. For example: Elf, Half-Elf.' })
            + select(f, 'needsLevel', 'Character level needed', [['', 'Any level'], ...Array.from({ length: 19 }, (_, i) => [String(i + 2), `Level ${i + 2}`])], { narrow: true })
            + input(f, 'needsFeats', 'Feats needed (optional)', { max: 400, hint: 'Names of feats with commas between them; all are needed.' })
            + input(f, 'needsText', 'Anything else', { hint: 'The app shows this but can’t check it.' }))}
          ${tick(f, 'repeatable', 'Can be taken more than once')}
          ${input(f, 'pairGroup', 'Two for one (optional)', { max: 60, hint: 'A group name. In Level Up, two feats of the same group, or one of them and +1 to an ability score, count as one Ability Score Improvement.' })}`,
        validate({ fields: f }) {
          const e = (!entry && E.packError(f)) || E.nameError(f, 'feats', '', entry) || (!val(f, 'featText') && { message: 'Write what the feat does.', field: 'featText' }) || badText(f, ['featText', 'needsText', 'needsRace', 'needsFeats', 'pairGroup']) || (names(f.needsFeats).length > 6 && { message: 'Up to 6 feats.', field: 'needsFeats' }) || (names(f.needsRace).length > 6 && { message: 'Up to 6 races.', field: 'needsRace' });
          if (e) return e;
          const n = whole(f, 'needsScore');
          return f.needsAbility && !(n >= 1 && n <= 30) ? { message: 'Enter the score, a whole number from 1 to 30.', field: 'needsScore' } : null;
        },
      },
      {
        title: 'Scores and bonuses (optional)',
        rerenderOnChange: onSelect,
        actions: rowActions,
        render: ({ fields: f }) => `
          <p>The app can add these for you. Skip what your feat doesn’t have. Everything else stays as text.</p>
          ${select(f, 'raiseBy', 'Raises an ability score', [['0', 'No'], ['1', 'By 1'], ['2', 'By 2']], { narrow: true })}
          ${Number(f.raiseBy) ? boxes(f, 'raise', 'Which one? Check several if the player chooses', ABILITIES.map((a) => [a.key, a.name]), 'No score can go above 20.')
            + tick(f, 'raiseSave', 'Also gives proficiency in saving throws with that ability') : ''}
          <h3>Bonuses</h3>
          ${bonusRows(f)}
          ${speedFields(f)}`,
        validate({ fields: f }) {
          if (Number(f.raiseBy) && !KEYS.some((k) => f[`raise-${k}`])) return { message: 'Check which ability score goes up.', field: 'raise-str' };
          return bonusError(f) || speedError(f);
        },
      },
      {
        title: 'Proficiencies (optional)',
        rerenderOnChange: onSelect,
        actions: rowActions,
        render: ({ fields: f }) => `
          ${group('Armor and weapons', F.PROFS.map(([k, v, label]) => tick(f, `prof-${k}-${v}`, label)).join(''))}
          ${select(f, 'unarmedDie', 'Unarmed strikes deal', [['', '1 + Strength (the usual)'], ['d4', '1d4 + Strength'], ['d6', '1d6 + Strength'], ['d8', '1d8 + Strength'], ['d10', '1d10 + Strength']], { narrow: true, hint: 'Shown as an Unarmed strike row on the Combat card. A Monk’s Martial Arts row is kept instead.' })}
          ${f.unarmedDie ? tick(f, 'unarmedDex', 'Or with Dexterity, in light or no armor') : ''}
          ${group('Less to hit, more damage', select(f, 'powerWeapons', 'With', [['', 'None'], ['heavy', 'Heavy melee weapons'], ['ranged', 'Ranged weapons']], { narrow: true, hint: 'Weapons the character is proficient with get a second row on the Combat card with these numbers.' })
            + (f.powerWeapons ? number(f, 'powerHit', 'To hit', { min: -10, max: -1 }) + number(f, 'powerDamage', 'Damage', { min: 1, max: 20 }) : ''))}
          ${group('In medium armor', select(f, 'mediumDex', 'Dexterity added to AC, at most', [['', '+2 (the usual)'], ['3', '+3']], { narrow: true })
            + tick(f, 'mediumStealth', 'No disadvantage on Stealth checks'))}
          ${boxes(f, 'prof-skill', 'These skills', SKILLS.map((n) => [n, n]))}
          ${boxes(f, 'prof-save', 'Saving throws', ABILITIES.map((a) => [a.key, a.name]))}
          ${input(f, 'toolNames', 'These tools', { max: 400, hint: 'Names with commas between them.' })}
          ${input(f, 'languageNames', 'These languages', { max: 400, hint: 'Names with commas between them.' })}
          ${group('The player chooses', select(f, 'pick-skills', 'Skills', COUNTS(6), { narrow: true }) + select(f, 'pick-skillsOrTools', 'Skills or tools, in any mix', COUNTS(6), { narrow: true }) + select(f, 'pick-expertise', 'Skills for expertise (double proficiency)', COUNTS(4), { narrow: true })
            + select(f, 'pick-tools', 'Tools', COUNTS(4), { narrow: true }) + select(f, 'pick-languages', 'Languages', COUNTS(4), { narrow: true })
            + select(f, 'pick-weapons', 'Weapons (proficiency)', COUNTS(4), { narrow: true }))}
          ${listRows(f)}`,
        validate({ fields: f }) {
          const bad = badText(f, ['toolNames', 'languageNames']);
          if (bad || !f.powerWeapons) return bad;
          const hit = whole(f, 'powerHit');
          const dmg = whole(f, 'powerDamage');
          if (!(hit >= -10 && hit <= -1)) return { message: 'Enter the to hit change, a whole number from −10 to −1.', field: 'powerHit' };
          return dmg >= 1 && dmg <= 20 ? null : { message: 'Enter the extra damage, a whole number from 1 to 20.', field: 'powerDamage' };
        },
      },
      {
        title: 'Uses, powers and spells (optional)',
        rerenderOnChange: onSelect,
        actions: rowActions,
        render: ({ fields: f }) => `
          <h3>Limited uses</h3>
          <p class="hint">For something you can do a number of times before a rest. It gets a counter on the Combat card.</p>
          ${rows(f, 'uses', 'Limited use', 'name', { count: '1', rest: 'long' }, (p) => input(f, `${p}name`, 'Name', { max: K.MAX.name }) + select(f, `${p}count`, 'How many uses', USES)
            + select(f, `${p}rest`, 'Uses come back after', [['long', 'A long rest'], ['short', 'A short or long rest']]) + againField(f, p)
            + input(f, `${p}addsTo`, 'Adds to this counter, if the character has it (optional)', { max: K.MAX.name, hint: 'For example: Superiority Dice. The uses join that counter instead of getting their own.' })
            + select(f, `${p}die`, 'Its die (optional)', [['', 'No die'], ...DIE_SIZES.map((d) => [d, d])], { narrow: true, hint: 'Shown with the counter, and named when it joins a counter with another die.' }))}
          ${powerRows(f, { from: 1, unit: 'character level', feat: true })}
          <h3>Spells</h3>
          <p class="hint">Cantrips can be cast at will, other spells once per long rest without a spell slot.</p>
          ${costsFrom(f, entry).length ? `<p>From the pack’s file, and kept when you save: ${esc(costsFrom(f, entry).map((x) => `${x.spell} ${WASD.rules.spellCostWords(x)}`).join('; '))}.</p>` : ''}
          ${input(f, 'featSpells', 'Spells it gives', { max: 400, hint: 'Names with commas between them.' })}
          ${select(f, 'pick-cantrips', 'Cantrips the player chooses', COUNTS(4), { narrow: true })}
          ${Number(f['pick-cantrips']) ? tick(f, 'cantripsAttack', 'Only cantrips that need an attack roll') : ''}
          ${select(f, 'pick-spells', '1st-level spells the player chooses', COUNTS(4), { narrow: true })}
          ${select(f, 'pick-invocations', 'Eldritch Invocations the player chooses', COUNTS(4), { narrow: true, hint: 'One with a prerequisite can be chosen only by a warlock who meets it.' })}
          ${Number(f['pick-cantrips']) || Number(f['pick-spells']) ? select(f, 'spellClass', 'They choose from the spell list of', [['', 'Any class'], ...Object.keys(WASD.classData).map((c) => [c, c])], { narrow: true }) : ''}
          ${select(f, 'spellAbility', 'Spellcasting ability for these spells', [['', 'Choose'], ...ABILITIES.map((a) => [a.key, a.name])], { narrow: true })}
          ${tick(f, 'spellSlots', 'They can also be cast with spell slots')}`,
        validate({ fields: f }) {
          const e = usesError(f) || powerError(f) || badText(f, filled(f, 'uses', 'name').map((n) => `uses${n}-addsTo`)) || E.spellError(f, 'featSpells');
          if (e) return e;
          return (names(f.featSpells).length || Number(f['pick-cantrips']) || Number(f['pick-spells'])) && !f.spellAbility ? { message: 'Choose the ability these spells use.', field: 'spellAbility' } : null;
        },
      },
      {
        title: 'Forms (optional)',
        actions: rowActions,
        render: ({ fields: f }) => `
          <p>For a feat that lets the character change shape. Each form gets a button on the Combat card, and the sheet changes while they are in it. Most feats have none.</p>
          ${formRows(f)}`,
        validate: ({ fields: f }) => formError(f),
      },
    ],
    review: (s) => {
      const what = applied(s);
      return `
        <dl class="pair-list review-list">
          ${pair('Feat', s.name)}
          ${pair('Prerequisite', WASD.featPrerequisiteText(s) || 'None')}
          ${s.repeatable ? pair('Taken', 'More than once') : ''}
          ${s.pair ? pair('Two for one', `Two ${s.pair} feats, or one and +1 to an ability score, for one Ability Score Improvement`) : ''}
          ${pair('The app applies', what.length ? cap(what.join('; ')) : 'Nothing: the feat is text')}
        </dl>
        <p class="hint">To use it, pick “A feat instead” at an Ability Score Improvement in Level Up, or press Add a feat on the Feats tab of the Features card.</p>`;
    },
  });
})(window.WASD);
