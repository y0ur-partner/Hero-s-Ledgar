/*
 * pack-classes.js: classes in content packs (js/packs/packs.js). The SRD's twelve are in js/data/classes.js.
 *   WASD.packForms.class({ opener, entry })   add a class to a content pack, or edit `entry`
 *   WASD.classUI.describe(s) / applied(s)     a pack class in words
 * A class is mostly text: features by class level. On top of that the player fills in what the app already knows how
 * to apply: hit die, saving throws, proficiencies, skills, starting gear, Ability Score Improvements, the subclass
 * level, a fighting style, the class table (a die that grows, uses that grow), limited uses, choices from an option
 * list, spellcasting (js/packs/forms/pack-casting.js) and the multiclassing rules.
 */
(function (WASD) {
  'use strict';

  const { esc, slug } = WASD;
  const K = WASD.packs;
  const F = WASD.packForms;
  const E = F.entry;
  const C = WASD.castingForm;
  const { open, boxes, boxed, COUNTS, pair } = F.entryForm;
  const { val, names, input, area, select, tick, group, onSelect, levelsFrom, badText, rowIds, addRow, rowActions, rows, filled, USES, usesValue, usesError, againValue, againFrom, againField, artificeValues, artificeFields, artificeError, artificeFrom, artificeText, listRows, listPicksFrom, addListPicks, listPickText } = WASD.formParts;
  const ABILITIES = WASD.rules.ABILITIES;
  const KEYS = ABILITIES.map((a) => a.key);
  const SKILLS = WASD.rules.SKILLS.map((s) => s.name);
  const { abilityName } = WASD.rules;
  const STYLES = Object.keys(WASD.FIGHTING_STYLES);
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const many = (n, one, more) => `${n} ${n === 1 ? one : more || `${one}s`}`;
  const isCategory = (x) => x === 'simple' || x === 'martial';
  const weaponNamed = (n) => WASD.WEAPONS.find((w) => K.same(w.name, n) || w.id === n);
  const ARMORS = () => WASD.ARMOR.filter((a) => a.cat !== 'shield');
  const DEFAULT_ASI = [4, 8, 12, 16, 19];

  const { parseValues, valuesText, columnRows, columnsError, columnUses, dieField, usesCountFrom, attackRows, addAttacks, attacksFrom, attackError, attackText } = WASD.formParts;

  // ---------- In words ----------

  const profWords = (armor, weapons) => [
    ...F.PROFS.filter(([k, v]) => ((k === 'armor' ? armor : weapons) || []).includes(v)).map(([, , label]) => label.toLowerCase()),
    ...(weapons || []).filter((x) => !isCategory(x)).map((x) => `${(weaponNamed(x) || { name: x }).name.toLowerCase()}s`),
  ];
  /** "Strength 13 or Dexterity 13", "Dexterity 13 and Wisdom 13" */
  const needsText = (needs) => (needs || []).map((g) => g.map((k) => `${abilityName(k)} 13`).join(' or ')).join(' and ');
  const usesWords = (r) => (r.column ? `the ${r.column} column` : r.prof ? `${r.prof === 2 ? 'twice your ' : ''}proficiency bonus` : r.ability ? `${r.times === 2 ? 'twice your ' : ''}${abilityName(r.ability)} modifier` : many(r.uses, 'use'));
  /** What the app does for a pack class, in words. */
  function applied(s) {
    const prof = profWords(s.armorProf, s.weaponProf);
    const mc = s.multiclass || {};
    const mcProf = profWords(mc.armorProf, mc.weaponProf);
    return [
      prof.length ? `proficiency with ${WASD.listNames(prof)}` : '',
      (s.tools || []).length ? `proficiency with ${WASD.listNames(s.tools)}` : '',
      `${many(s.skills.count, 'skill')} from ${s.skills.from ? WASD.listNames(s.skills.from) : 'any skills'}`,
      s.asi.length ? `Ability Score Improvements at levels ${WASD.listNames(s.asi.map(String))}` : 'no Ability Score Improvements',
      s.subclass ? `${s.subclass.title} at level ${s.subclass.level}` : '',
      s.fightingStyle ? `a fighting style from level ${s.fightingStyle.from} (${WASD.listNames(s.fightingStyle.options)})` : '',
      ...(s.columns || []).map((c) => `the ${c.label} column (${valuesText(c.values)})`),
      ...(s.resources || []).map((r) => `${r.name} (${usesWords(r)}, on the Combat card${r.from > 1 ? `, from level ${r.from}` : ''}${r.again ? `, used again by spending ${WASD.rules.againWords(r.again)}` : ''})`),
      s.unarmored ? `Armor Class ${s.unarmored.base} + ${WASD.listNames((s.unarmored.add || []).map((k) => `${abilityName(k)} modifier`))} without armor${s.unarmored.noShield ? ' or a shield' : ''}` : '',
      s.speedBonus ? `${s.speedBonus.name || 'more speed'} from the ${s.speedBonus.column} column (${s.speedBonus.needs === 'noHeavyArmor' ? 'without heavy armor' : 'without armor or a shield'})` : '',
      s.saveAura ? `your ${abilityName(s.saveAura.ability)} modifier${s.saveAura.min ? ` (at least +${s.saveAura.min})` : ''} on your saving throws from level ${s.saveAura.level}` : '',
      ...attackText(s.attacks, 1),
      ...listPickText(s.listPicks),
      ...artificeText(s),
      C.words(s.casting),
      (mc.needs || []).length ? `multiclassing needs ${needsText(mc.needs)}` : '',
      mcProf.length || (mc.tools || []).length || mc.skills ? `taken as another class, it gives ${WASD.listNames([...mcProf, ...(mc.tools || []), ...(mc.skills ? [many(mc.skills, 'skill')] : [])])}` : '',
    ].filter(Boolean);
  }
  /** One line for the Content packs page. */
  const describe = (s) => [`d${s.hitDie} hit die`, `Saves: ${s.saves.map(abilityName).join(', ')}`,
    many(Object.values(s.features || {}).flat().length, 'feature'), s.subclass ? `${s.subclass.title} at level ${s.subclass.level}` : '',
    s.casting ? 'Casts spells' : ''].filter(Boolean).join(' · ');

  // ---------- The form ----------

  function classFields(s) {
    const mc = s.multiclass || {};
    const needs = mc.needs || [];
    const f = {
      entryName: s.name, blurb: s.blurb || '', hitDie: String(s.hitDie), primary1: (s.primary || [])[0] || '', primary2: (s.primary || [])[1] || '',
      toolNames: (s.tools || []).join(', '), weaponNames: (s.weaponProf || []).filter((x) => !isCategory(x)).map((x) => (weaponNamed(x) || { name: x }).name).join(', '),
      skillCount: String(s.skills.count), startWeapon: s.start.weapon, startArmor: s.start.armor || '',
      subLevel: s.subclass ? String(s.subclass.level) : '', subTitle: s.subclass ? s.subclass.title : '',
      fsFrom: s.fightingStyle ? String(s.fightingStyle.from) : '',
      // The form shows two scores: "A and B" is two groups, "A or B" one group with both. An imported class can need more:
      // that is kept as long as these fields aren't changed (needsShown).
      mcNeed1: (needs[0] || [])[0] || '', mcJoin: needs.length > 1 ? 'and' : 'or', mcNeed2: needs.length > 1 ? needs[1][0] : (needs[0] || [])[1] || '',
      mcWeaponNames: (mc.weaponProf || []).filter((x) => !isCategory(x)).map((x) => (weaponNamed(x) || { name: x }).name).join(', '),
      mcToolNames: (mc.tools || []).join(', '), mcSkills: String(mc.skills || 0),
      ...C.fields(s.casting),
    };
    s.saves.forEach((k) => { f[`csave-${k}`] = true; });
    (s.skills.from || []).forEach((x) => { f[`cskill-${slug(x)}`] = true; });
    s.asi.forEach((l) => { f[`asi-${l}`] = true; });
    (s.armorProf || []).forEach((x) => { f[`prof-armor-${x}`] = true; });
    (s.weaponProf || []).filter(isCategory).forEach((x) => { f[`prof-weapon-${x}`] = true; });
    ((s.fightingStyle || {}).options || []).forEach((x) => { f[`fs-${slug(x)}`] = true; });
    (mc.armorProf || []).forEach((x) => { f[`mc-armor-${x}`] = true; });
    (mc.weaponProf || []).filter(isCategory).forEach((x) => { f[`mc-weapon-${x}`] = true; });
    Object.keys(s.features || {}).forEach((l) => s.features[l].forEach((x) => addRow(f, 'feature', { level: l, name: x.name, text: x.summary })));
    (s.columns || []).forEach((c) => addRow(f, 'col', { label: c.label, values: valuesText(c.values) }));
    (s.resources || []).forEach((r) => addRow(f, 'uses', { name: r.name, from: String(r.from || 1), count: usesValue(r), die: r.die || '', rest: r.recharge, again: againValue(r) }));
    addListPicks(f, s.listPicks);
    Object.assign(f, artificeValues(s));
    // The free rules' class rules (js/packs/check-classes.js classRulesOf).
    if (s.unarmored) { f.unBase = String(s.unarmored.base); (s.unarmored.add || []).forEach((k) => { f[`un-add-${k}`] = true; }); f.unNoShield = !!s.unarmored.noShield; }
    if (s.speedBonus) { f.sbColumn = `column:${s.speedBonus.column}`; f.sbNeeds = s.speedBonus.needs; f.sbName = s.speedBonus.name || ''; }
    if (s.saveAura) { f.auraLevel = String(s.saveAura.level); f.auraAbility = s.saveAura.ability; f.auraMin = String(s.saveAura.min); }
    addAttacks(f, s.attacks);
    f.needsShown = needsKey(f);
    return f;
  }
  const needsKey = (f) => [f.mcNeed1, f.mcJoin, f.mcNeed2].join('|');
  /** Can the form show these prerequisites as they are? */
  const fits = (needs) => (needs.length <= 1 && (needs[0] || []).length <= 2) || (needs.length === 2 && needs.every((g) => g.length === 1));
  const weaponIds = (f, id) => names(f[id]).map((n) => (weaponNamed(n) || { id: n }).id);
  const profs = (f, prefix, kind) => F.PROFS.filter(([k, v]) => k === kind && f[`${prefix}-${kind}-${v}`]).map(([, v]) => v);
  /** The form's answers as a pack entry (checked by js/packs/packs.js before it is saved). entry: the class being edited. */
  function classFrom(f, entry) {
    const features = {};
    filled(f, 'feature', 'name').forEach((n) => { const l = f[`feature${n}-level`]; (features[l] = features[l] || []).push({ name: val(f, `feature${n}-name`), summary: val(f, `feature${n}-text`) }); });
    const need = [f.mcNeed1, f.mcNeed2].filter((k, i, all) => k && all.indexOf(k) === i);
    const oldNeeds = ((entry && entry.multiclass) || {}).needs || [];
    const keep = !fits(oldNeeds) && f.needsShown === needsKey(f);
    return {
      name: val(f, 'entryName'), blurb: val(f, 'blurb'), hitDie: Number(f.hitDie), saves: KEYS.filter((k) => f[`csave-${k}`]),
      primary: [f.primary1, f.primary2].filter((k, i, all) => k && all.indexOf(k) === i),
      armorProf: profs(f, 'prof', 'armor'), weaponProf: [...profs(f, 'prof', 'weapon'), ...weaponIds(f, 'weaponNames')], tools: names(f.toolNames),
      skills: { count: Number(f.skillCount), from: boxed(f, 'cskill', SKILLS) },
      start: { weapon: f.startWeapon, ...(f.startArmor ? { armor: f.startArmor } : {}) },
      asi: Array.from({ length: 20 }, (_, i) => i + 1).filter((l) => f[`asi-${l}`]),
      subclass: f.subLevel ? { level: Number(f.subLevel), title: val(f, 'subTitle') } : null,
      fightingStyle: f.fsFrom ? { from: Number(f.fsFrom), options: STYLES.filter((x) => f[`fs-${slug(x)}`]) } : null,
      features,
      columns: filled(f, 'col', 'label').map((n) => ({ label: val(f, `col${n}-label`), values: parseValues(f[`col${n}-values`]).values || {} })),
      resources: filled(f, 'uses', 'name').map((n) => {
        return { name: val(f, `uses${n}-name`), from: Number(f[`uses${n}-from`]), ...usesCountFrom(f, `uses${n}-`), recharge: f[`uses${n}-rest`], ...againFrom(f[`uses${n}-again`]) };
      }),
      listPicks: listPicksFrom(f, true),
      ...(f.unBase ? { unarmored: { base: Number(f.unBase), add: KEYS.filter((k) => f[`un-add-${k}`]), ...(f.unNoShield ? { noShield: true } : {}) } } : {}),
      ...(f.sbColumn ? { speedBonus: { column: f.sbColumn.replace(/^column:/, ''), needs: f.sbNeeds || 'noArmor', ...(val(f, 'sbName') ? { name: val(f, 'sbName') } : {}) } } : {}),
      ...(f.auraLevel && f.auraAbility ? { saveAura: { level: Number(f.auraLevel), ability: f.auraAbility, min: Number(f.auraMin || 1) } } : {}),
      attacks: attacksFrom(f),
      casting: C.from(f, val(f, 'entryName')),
      ...artificeFrom(f, 1),
      multiclass: {
        needs: keep ? oldNeeds : f.mcJoin === 'and' ? need.map((k) => [k]) : need.length ? [need] : [],
        armorProf: profs(f, 'mc', 'armor'), weaponProf: [...profs(f, 'mc', 'weapon'), ...weaponIds(f, 'mcWeaponNames')], tools: names(f.mcToolNames), skills: Number(f.mcSkills) || 0,
      },
    };
  }
  const weaponError = (f, id) => {
    const wrong = names(f[id]).find((n) => !weaponNamed(n));
    return wrong ? { message: `“${wrong}” isn’t a weapon in the free rules. Check the spelling, or use simple or martial weapons above.`, field: id } : null;
  };
  const ABILITY_OPTIONS = [['', 'None'], ...ABILITIES.map((a) => [a.key, a.name])];
  const LEVELS = levelsFrom(1);

  function form({ opener, entry }) {
    return open({
      kind: 'classes', one: 'class', entry, opener,
      initial: entry ? classFields(entry) : {
        ...E.firstPack(), entryName: '', blurb: '', hitDie: '8', primary1: '', primary2: '', skillCount: '2', startWeapon: 'club', startArmor: '',
        subLevel: '3', subTitle: '', fsFrom: '', mcNeed1: '', mcJoin: 'or', mcNeed2: '', mcSkills: '0', ...Object.fromEntries(DEFAULT_ASI.map((l) => [`asi-${l}`, true])),
        ...C.fields(null),
      },
      from: (f) => classFrom(f, entry),
      steps: [
        {
          title: 'Name and basics',
          rerenderOnChange: onSelect,
          actions: rowActions, // the checkboxes
          render: ({ fields: f }) => `
            ${entry ? '<p>Characters that have this class are updated when you save. Their hit points and saving throws stay as they are.</p>' : E.packFields(f)}
            ${input(f, 'entryName', 'Class name', { max: K.MAX.name })}
            ${input(f, 'blurb', 'Short description (optional)', { max: 300, hint: 'Shown when you choose a class in New character.' })}
            ${select(f, 'hitDie', 'Hit die', [['6', 'd6'], ['8', 'd8'], ['10', 'd10'], ['12', 'd12']], { narrow: true })}
            ${boxes(f, 'csave', 'Saving throw proficiencies', ABILITIES.map((a) => [a.key, a.name]), 'Most classes have two.')}
            ${group('Best ability scores (optional)', '<p class="hint">New character suggests putting your highest scores here.</p>'
              + select(f, 'primary1', 'Most important', ABILITY_OPTIONS, { narrow: true }) + select(f, 'primary2', 'Second most important', ABILITY_OPTIONS, { narrow: true }))}`,
          validate({ fields: f }) {
            const e = (!entry && E.packError(f)) || E.nameError(f, 'classes', '', entry) || badText(f, ['blurb']);
            if (e) return e;
            if (/\//.test(f.entryName)) return { message: 'Leave the slash (/) out of the name: it separates classes.', field: 'entryName' };
            return KEYS.some((k) => f[`csave-${k}`]) ? null : { message: 'Choose at least one saving throw.', field: 'csave-str' };
          },
        },
        {
          title: 'Proficiencies and skills',
          rerenderOnChange: onSelect,
          actions: rowActions,
          render: ({ fields: f }) => `
            ${group('Armor and weapons', F.PROFS.map(([k, v, label]) => tick(f, `prof-${k}-${v}`, label)).join('')
              + input(f, 'weaponNames', 'These weapons', { max: 600, hint: 'Weapons from the free rules, with commas between them, for example: Longsword, Shortbow.' }))}
            ${input(f, 'toolNames', 'Tools (optional)', { max: 400, hint: 'Names with commas between them.' })}
            ${select(f, 'skillCount', 'Skills the player chooses at level 1', Array.from({ length: 8 }, (_, i) => [String(i + 1), String(i + 1)]), { narrow: true })}
            ${boxes(f, 'cskill', 'From these skills', SKILLS.map((n) => [n, n]), 'Leave them all unchecked if the player can choose any skills.')}`,
          validate({ fields: f }) {
            const e = weaponError(f, 'weaponNames') || badText(f, ['toolNames', 'weaponNames']);
            if (e) return e;
            const from = boxed(f, 'cskill', SKILLS).length;
            return from && from < Number(f.skillCount) ? { message: `Check at least ${f.skillCount} skills, or choose fewer.`, field: 'skillCount' } : null;
          },
        },
        {
          title: 'Starting gear',
          render: ({ fields: f }) => `
            <p>New character gives these, plus an explorer’s pack. Players can change their gear on the Equipment card.</p>
            ${select(f, 'startWeapon', 'Weapon', WASD.WEAPONS.map((w) => [w.id, w.name]))}
            ${select(f, 'startArmor', 'Armor', [['', 'None'], ...ARMORS().map((a) => [a.id, a.name])])}`,
        },
        {
          title: 'Features',
          rerenderOnChange: onSelect,
          actions: rowActions,
          render: ({ fields: f }) => `
            <p>What the class gives at each class level, as text. They are listed on the Features card. Groups you leave empty are skipped.</p>
            ${rows(f, 'feature', 'Feature', 'level', { level: '1' }, (p) => select(f, `${p}level`, 'Class level', LEVELS, { narrow: true })
              + input(f, `${p}name`, 'Name', { max: K.MAX.name }) + area(f, `${p}text`, 'What it does'))}
            ${group('Ability Score Improvement levels', `<p class="hint">Level Up offers +2 to scores, or a feat, at these class levels.</p>${LEVELS.map(([l]) => tick(f, `asi-${l}`, `Level ${l}`)).join('')}`)}
            ${group('Subclasses', select(f, 'subLevel', 'Subclass at class level', [['', 'No subclasses'], ...LEVELS], { narrow: true })
              + (f.subLevel ? input(f, 'subTitle', 'What the subclasses are called', { max: K.MAX.name, hint: 'For example: Martial Archetype. Add the subclasses with Add a subclass on the Content packs page.' }) : ''))}`,
          validate({ fields: f }) {
            for (const n of rowIds(f, 'feature')) {
              const p = `feature${n}-`;
              if (val(f, `${p}text`) && !slug(val(f, `${p}name`))) return { message: 'Give this feature a name.', field: `${p}name` };
              if (val(f, `${p}name`) && !val(f, `${p}text`)) return { message: `Write what ${val(f, `${p}name`)} does.`, field: `${p}text` };
              const bad = badText(f, [`${p}name`, `${p}text`]);
              if (bad) return bad;
            }
            if (!filled(f, 'feature', 'name').length) return { message: 'Add at least one feature.', field: rowIds(f, 'feature').length ? `feature${f.feature[0]}-name` : 'feature-add' };
            if (f.subLevel && !slug(val(f, 'subTitle'))) return { message: 'Enter what the subclasses are called.', field: 'subTitle' };
            return badText(f, ['subTitle']);
          },
        },
        {
          title: 'Class table (optional)',
          actions: rowActions,
          render: ({ fields: f }) => `
            <p>Numbers that change with the class level, like a die that grows or a number of uses. They are shown on the Features card and in Level Up.</p>
            ${columnRows(f, 'class level', 'Lantern die')}`,
          validate: ({ fields: f }) => columnsError(f),
        },
        {
          title: 'Rules the app applies (optional)',
          rerenderOnChange: onSelect,
          actions: rowActions,
          render: ({ fields: f }) => {
            const cols = columnUses(f);
            return `
            <p>The app can do these for you. Skip what your class doesn’t have.</p>
            ${group('Fighting style', select(f, 'fsFrom', 'Choose a fighting style from class level', [['', 'None'], ...LEVELS], { narrow: true })
              + (f.fsFrom ? STYLES.map((x) => tick(f, `fs-${slug(x)}`, x)).join('') : ''))}
            <h3>Limited uses</h3>
            <p class="hint">For features you can use a number of times before a rest. They get a counter on the Combat card. A number of uses that grows can come from a column of the class table.</p>
            ${rows(f, 'uses', 'Limited use', 'name', { from: '1', count: '1', rest: 'long' }, (p) => input(f, `${p}name`, 'Name', { max: K.MAX.name })
              + select(f, `${p}from`, 'From class level', LEVELS, { narrow: true }) + select(f, `${p}count`, 'How many uses', [...cols, ...USES]) + dieField(f, p)
              + select(f, `${p}rest`, 'Uses come back after', [['long', 'A long rest'], ['short', 'A short or long rest']]) + againField(f, p))}
            ${listRows(f, { from: 1, unit: 'class level' })}
            ${artificeFields(f, 1, 'class level')}
            <h3>Like the free rules’ classes</h3>
            ${group('Armor Class without armor (like Unarmored Defense)', select(f, 'unBase', 'Base', [['', 'None'], ...[10, 11, 12, 13, 14].map((n) => [String(n), String(n)])], { narrow: true })
              + (f.unBase ? `<p class="hint">Plus these modifiers:</p>${KEYS.map((k) => tick(f, `un-add-${k}`, abilityName(k))).join('')}${tick(f, 'unNoShield', 'Not with a shield')}` : ''))}
            ${group('Speed by level (like Unarmored Movement)', select(f, 'sbColumn', 'Feet more from', [['', 'None'], ...cols.map(([v, l]) => [v, l])], { hint: cols.length ? 'A column of the class table with the feet at each level.' : 'Add a column to the class table first (feet by level).' })
              + (f.sbColumn ? select(f, 'sbNeeds', 'It counts', [['noArmor', 'Without armor or a shield'], ['noHeavyArmor', 'Without heavy armor']], { narrow: true }) + input(f, 'sbName', 'Its name (optional)', { max: 60 }) : ''))}
            ${group('A bonus to your saving throws (like Aura of Protection)', select(f, 'auraLevel', 'From class level', [['', 'None'], ...LEVELS], { narrow: true })
              + (f.auraLevel ? select(f, 'auraAbility', 'Your modifier of', ABILITY_OPTIONS.slice(1), { narrow: true }) + select(f, 'auraMin', 'At least', [['0', '0'], ['1', '+1']], { narrow: true }) : ''))}
            ${attackRows(f, { from: 1, unit: 'class level' })}`;
          },
          validate({ fields: f }) {
            if (f.fsFrom && !STYLES.some((x) => f[`fs-${slug(x)}`])) return { message: 'Check the fighting styles the class can choose from.', field: `fs-${slug(STYLES[0])}` };
            if (f.unBase && !KEYS.some((k) => f[`un-add-${k}`])) return { message: 'Check the modifiers added to the Armor Class without armor.', field: 'un-add-dex' };
            if (f.auraLevel && !f.auraAbility) return { message: 'Choose the modifier for the bonus to saves.', field: 'auraAbility' };
            return usesError(f) || artificeError(f, 1) || attackError(f);
          },
        },
        {
          title: 'Spellcasting (optional)',
          rerenderOnChange: onSelect,
          actions: rowActions,
          render: ({ fields: f }) => `
            <p>For a class that casts spells. Its spells are chosen in New character, in Level Up and with Change spells on the Spellcasting card.</p>
            ${C.render(f, { lo: 1, unit: 'class level' })}
            ${f.castType && f.castType !== 'pact' ? C.slotTable(C.from(f, val(f, 'entryName')), 'class level') : ''}`,
          validate: ({ fields: f }) => C.error(f),
        },
        {
          title: 'Spell list',
          when: ({ fields: f }) => !!f.castType,
          actions: { ...rowActions, pickSpell: WASD.spellPicker.toggle },
          render: ({ fields: f }) => `
            <p>The spells a ${esc(val(f, 'entryName') || 'class')} can choose from. Spells in your packs made for it are on its list by themselves.</p>
            ${C.listPicker(f, val(f, 'entryName'))}`,
        },
        {
          title: 'Multiclassing (optional)',
          rerenderOnChange: onSelect,
          actions: rowActions,
          render: ({ fields: f }) => `
            <p>For a character who takes this class as a second class in Level Up.</p>
            ${group('Ability scores needed (13 or higher)', (entry && !fits(((entry.multiclass || {}).needs) || []) && f.needsShown === needsKey(f)
              ? `<p class="hint">This class needs ${esc(needsText(entry.multiclass.needs))}. That stays unless you change these.</p>` : '')
              + select(f, 'mcNeed1', 'First ability', ABILITY_OPTIONS, { narrow: true })
              + (f.mcNeed1 ? select(f, 'mcNeed2', 'Second ability (optional)', ABILITY_OPTIONS, { narrow: true }) : '')
              + (f.mcNeed1 && f.mcNeed2 ? select(f, 'mcJoin', 'With two abilities', [['or', 'Either one is enough'], ['and', 'Both are needed']]) : ''))}
            ${group('Proficiencies it gives as a second class', F.PROFS.map(([k, v, label]) => tick(f, `mc-${k}-${v}`, label)).join('')
              + input(f, 'mcWeaponNames', 'These weapons', { max: 600, hint: 'Weapons from the free rules, with commas between them.' })
              + input(f, 'mcToolNames', 'Tools', { max: 400, hint: 'Names with commas between them.' })
              + select(f, 'mcSkills', 'Skills from the class’s list', COUNTS(4), { narrow: true }))}`,
          validate: ({ fields: f }) => weaponError(f, 'mcWeaponNames') || badText(f, ['mcWeaponNames', 'mcToolNames']),
        },
      ],
      review: (s) => {
        const what = applied(s);
        const w = WASD.WEAPONS.find((x) => x.id === s.start.weapon);
        const a = WASD.ARMOR.find((x) => x.id === s.start.armor);
        return `
          <dl class="pair-list review-list">
            ${pair('Class', s.name)}
            ${pair('Hit die', `d${s.hitDie}`)}
            ${pair('Saving throws', s.saves.map(abilityName).join(', '))}
            ${pair('Starting gear', [w && w.name, a && a.name].filter(Boolean).join(', '))}
            ${Object.keys(s.features || {}).map((l) => pair(`Level ${l}`, s.features[l].map((x) => x.name).join(', '))).join('')}
            ${pair('The app applies', cap(what.join('; ')))}
          </dl>
          ${C.slotTable(s.casting, 'class level')}
          <p class="hint">To use it, choose it in New character, or as another class in Level Up.${s.subclass ? ` Add its subclasses with Add a subclass on the Content packs page.` : ''}</p>`;
      },
    });
  }
  F.class = form;

  WASD.classUI = { describe, applied, parseValues, valuesText };
})(window.WASD);
