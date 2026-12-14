/*
 * feats.js: feats and backgrounds. The SRD has one of each (js/data/backgrounds.js); content packs add more.
 *   WASD.featUI.picker(ch, fields) / check(ch, fields)   the feat list in a dialog: Level Up and Add a feat
 *   WASD.featUI.section(ch, h)                           the Feats tab of the Features card (Add a feat, Remove)
 *   WASD.featUI.applied(def)                             what the app does for a feat, in words
 *   WASD.featUI.backgroundText(def)                      what a background gives, in words
 *   WASD.packForms.feat / background({ opener, entry })  add one to a content pack, or edit `entry`
 * A feat is text plus what the app can apply (see js/data/backgrounds.js). Anything else stays text.
 */
(function (WASD) {
  'use strict';

  const { esc, slug } = WASD;
  const K = WASD.packs;
  const F = WASD.packForms;
  const E = F.entry;
  const { val, names, whole, input, number, area, select, tick, group, onSelect, badText, addRow, rowIds, rowActions, rows, filled, addBonuses, bonusRows, bonusesFrom, bonusError, bonusText, USES, usesValue, usesFrom, usesError, againValue, againFrom, againField, listRows, listPicksFrom, addListPicks, listPickText, powerRows, addPowers, powersFrom, powerError, powerText, addSpeeds, speedFields, speedsFrom, speedError, speedText } = WASD.formParts;
  const ABILITIES = WASD.rules.ABILITIES;
  const SKILLS = WASD.rules.SKILLS.map((s) => s.name);
  const { abilityName } = WASD.rules;
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const orList = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} or ${xs[xs.length - 1]}`);
  const many = (n, one, more) => `${n} ${n === 1 ? one : more || `${one}s`}`;

  // ---------- In words ----------

  const PICK_WORDS = {
    skills: ['skill'], skillsOrTools: ['skill or tool', 'skills or tools'], expertise: ['skill for expertise', 'skills for expertise'], tools: ['tool'], languages: ['language'], weapons: ['weapon'], cantrips: ['cantrip'], spells: ['1st-level spell'], invocations: ['Eldritch Invocation'],
    artisan: ['kind of artisan’s tools', 'kinds of artisan’s tools'], instruments: ['musical instrument'], gaming: ['gaming set'],
  };
  const pickText = (s) => Object.keys(s.pick || {}).map((k) => `${many(s.pick[k], ...PICK_WORDS[k])}${k === 'cantrips' && s.cantripsAttack ? ` that ${s.pick[k] === 1 ? 'needs' : 'need'} an attack roll` : ''} of your choice${s.spellClass && (k === 'cantrips' || k === 'spells') ? ` from the ${s.spellClass.toLowerCase()} list` : ''}`);
  /** "in medium armor: up to +3 Dexterity to AC and no disadvantage on Stealth" */
  const mediumText = (m) => (m ? `in medium armor: ${WASD.listNames([m.maxDex ? `up to +${m.maxDex} Dexterity to AC` : '', m.stealth ? 'no disadvantage on Stealth' : ''].filter(Boolean))}` : '');
  /** What the app applies for a feat: ['+1 Strength or Dexterity (to 20 at most)', '+5 initiative'...]. */
  function applied(s) {
    const prof = F.PROFS.filter(([k, v]) => ((k === 'armor' ? s.armorProf : s.weaponProf) || []).includes(v)).map(([, , label]) => label.toLowerCase());
    return [
      s.raise ? `+${s.raise.by} ${orList(s.raise.from.map(abilityName))} (to 20 at most)${s.raise.save ? `, and proficiency in ${s.raise.from.length > 1 ? 'that ability’s' : 'its'} saving throws` : ''}` : '',
      ...bonusText(s.modifiers),
      ...WASD.formParts.speedText(s.speeds, null),
      prof.length ? `proficiency with ${WASD.listNames(prof)}` : '',
      mediumText(s.mediumArmor),
      s.unarmedDie ? `unarmed strikes deal 1${s.unarmedDie} + Strength${s.unarmedDex ? ', or Dexterity in light or no armor' : ''} (a row on the Combat card)` : '',
      s.powerAttack ? `a −${-s.powerAttack.hit} to hit, +${s.powerAttack.damage} damage row for ${s.powerAttack.weapons === 'heavy' ? 'heavy melee weapons' : 'ranged weapons'} you are proficient with, on the Combat card` : '',
      (s.skills || []).length ? `proficiency in ${WASD.listNames(s.skills)}` : '',
      (s.saves || []).length ? `proficiency in ${WASD.listNames(s.saves.map(abilityName))} saving throws` : '',
      (s.tools || []).length ? `proficiency with ${WASD.listNames(s.tools)}` : '',
      (s.languages || []).length ? `the ${s.languages.length === 1 ? 'language' : 'languages'} ${WASD.listNames(s.languages)}` : '',
      ...pickText(s),
      ...(s.resources || []).map((r) => `${r.name} (uses on the Combat card${r.die ? `, a ${r.die}` : ''}${r.addsTo ? `, added to your ${r.addsTo} if you have them` : ''}${r.again ? `, used again by spending ${WASD.rules.againWords(r.again)}` : ''})`),
      (s.spells || []).length ? `the ${s.spells.length === 1 ? 'spell' : 'spells'} ${WASD.listNames(s.spells)}` : '',
      ...(s.spellCosts || []).map((x) => `${x.spell} ${WASD.rules.spellCostWords(x)}${x.cost ? '' : ', no spell slot'}`),
      ...listPickText(s.listPicks),
      ...powerText(s.powers, 1),
      ...(s.forms || []).map((x) => `the form ${x.name} (a button on the Combat card)${WASD.forms.words(x).length ? `: ${WASD.forms.words(x).join(', ')}` : ''}`),
    ].filter(Boolean);
  }
  function backgroundText(s) {
    const groups = (s.choices || []).map((c) => [Object.keys(PICK_WORDS).find((k) => `background${cap(k)}` === c.group), c.count]).filter(([k]) => k);
    const skillPicks = (s.pick || {}).skills;
    const gear = (s.equipment || []).concat((s.consumables || []).map((x) => `${x.name} ×${x.qty}`));
    return [
      (s.skills || []).length ? `Skills: ${WASD.listNames(s.skills)}.` : '',
      skillPicks ? `${cap(many(skillPicks, ...((s.skills || []).length ? ['more skill', 'more skills'] : ['skill', 'skills'])))} of your choice${(s.skillsFrom || []).length ? ` from ${WASD.listNames(s.skillsFrom, 'or')}` : ''}.` : '',
      (s.tools || []).length ? `Tools: ${WASD.listNames(s.tools)}.` : '',
      (s.languages || []).length ? `Languages: ${WASD.listNames(s.languages)}.` : '',
      groups.length ? `${cap(WASD.listNames(groups.map(([k, n]) => many(n, ...PICK_WORDS[k]))))} of your choice (on the Features card).` : '',
      s.feature ? `Feature: ${s.feature.name}.` : '',
      gear.length || s.gold ? `Starting gear: ${WASD.listNames([...gear, ...(s.gold ? [`${s.gold} gp`] : [])])}.` : '',
    ].filter(Boolean).join(' ');
  }

  // ---------- Taking a feat ----------

  const needsAbility = (def) => !!(def && def.raise && def.raise.from.length > 1);
  /**
   * The feat list for a dialog. Fields: featName, and featAbility when the feat raises a score you choose.
   * n: '2' for the second feat of a pair (featName2, featAbility2); group: only feats of this pair group; level, also: see whyNotFeat.
   */
  function picker(ch, f, { n: no = '', group: only = '', level, also } = {}) {
    const [idName, idAbility] = [`featName${no}`, `featAbility${no}`];
    const chosen = f[idName];
    const def = WASD.featData(chosen);
    const list = Object.keys(WASD.FEATS).filter((n) => !only || WASD.FEATS[n].pair === only).sort((a, b) => a.localeCompare(b));
    const what = def ? applied(def) : [];
    return `
      <div class="field">
        <label for="${idName}">${only ? esc(`Second ${only} feat`) : 'Feat'}</label>
        <select class="input" id="${idName}" name="${idName}" aria-describedby="${idName}-hint"><option value="">Choose</option>
          ${list.map((n) => { const why = WASD.whyNotFeat(ch, n, { level, also }); return `<option value="${esc(n)}"${chosen === n ? ' selected' : ''}${why ? ' disabled' : ''}>${esc(n)}${why ? ` (${esc(why)})` : ''}</option>`; }).join('')}
        </select>
        <p class="hint pre-line" id="${idName}-hint">${def
          ? esc(`${chosen} (prerequisite: ${def.prerequisiteText || 'none'}): ${def.summary}${def.pack ? ` From your pack ${def.pack}.` : ''}${def.repeatable ? ' You can take it more than once.' : ''}${def.pair ? ` With an Ability Score Improvement you take two ${def.pair} feats, or one and +1 to an ability score.` : ''}${what.length ? ` The app adds: ${what.join('; ')}.` : ''}`)
          : only ? esc(`Feats your packs mark as ${only}.`) : list.length > 1 ? 'Feats from the free rules (SRD) and from your content packs.' : 'The free rules (SRD) have one feat, Grappler. Add others from a book you own on the Content packs page.'}</p>
      </div>
      ${needsAbility(def) ? `
      <div class="field">
        <label for="${idAbility}">Ability to raise by ${def.raise.by}</label>
        <select class="input" id="${idAbility}" name="${idAbility}"><option value="">Choose</option>
          ${def.raise.from.map((k) => { const { base } = ch.abilities.find((a) => a.key === k); return `<option value="${k}"${f[idAbility] === k ? ' selected' : ''}>${abilityName(k)} (${base}${base >= 20 ? ', can’t go higher' : ''})</option>`; }).join('')}
        </select>
      </div>` : ''}`;
  }
  function check(ch, f, { n = '', group: only = '', level, also } = {}) {
    const [idName, idAbility] = [`featName${n}`, `featAbility${n}`];
    const def = WASD.featData(f[idName]);
    if (!def || (only && def.pair !== only)) return { message: `Choose ${only ? 'the second' : 'a'} feat.`, field: idName };
    const why = WASD.whyNotFeat(ch, f[idName], { level, also });
    if (why) return { message: `${f[idName]}: ${why}.`, field: idName };
    return needsAbility(def) && !def.raise.from.includes(f[idAbility]) ? { message: 'Choose the ability to raise.', field: idAbility } : null;
  }

  const hpText = (before) => { const { hp } = WASD.character.combat; return hp.max !== before.combat.hp.max ? ` Max HP ${hp.max}.` : ''; };
  // Add a feat outside Level Up: one the DM gives, or one for a character that is already past the level.
  // data-pick: the feat chosen already (the button in the Library, js/pages/library.js).
  WASD.actions['feat-add'] = (el) => {
    const before = WASD.character;
    const { name, level } = before.identity;
    const afterRaw = (f) => {
      const r = JSON.parse(JSON.stringify(WASD.raw));
      if (f.featName) WASD.addFeat(r, f.featName, `Feat (added at level ${level})`, f.featAbility);
      WASD.choiceUI.applyAll(r, f);
      return r;
    };
    const step = WASD.choiceUI.levelUpStep(before, (f) => WASD.rules.derive(afterRaw(f)), { title: 'Choices', intro: 'This feat lets you choose. Earlier picks are kept and checked.' });
    WASD.wizard.open({
      title: `Add a feat: ${name}`,
      finishLabel: 'Add feat',
      opener: el,
      initial: { featName: el.dataset.pick || '', featAbility: '', ...WASD.choiceUI.initialFields(before) },
      steps: [
        {
          title: 'Choose a feat',
          rerenderOnChange: true,
          render: ({ fields: f }) => `<p>Feats are an optional rule. At levels with an Ability Score Improvement, Level Up asks for them. Add one here if your DM gives you a feat.</p>${picker(before, f)}`,
          validate: ({ fields: f }) => check(before, f),
        },
        step,
      ],
      onFinish({ fields: f }) {
        const r = afterRaw(f);
        WASD.updateCharacter((raw) => { raw.feats = r.feats; raw.choices = r.choices; });
        WASD.announce(`${f.featName} added.${hpText(before)}`);
      },
      onCancel() { WASD.announce('No feat added.'); },
    });
  };
  WASD.actions['feat-remove'] = async (el) => {
    const before = WASD.character;
    const x = before.feats[Number(el.dataset.feat)];
    if (!x) return;
    if (!await WASD.confirm({ opener: el, title: `Remove ${x.name}?`, message: `${before.identity.name} loses this feat and everything it gives.`, confirmLabel: 'Remove' })) { WASD.announce(`${x.name} was not removed.`); return; }
    WASD.updateCharacter((raw) => { raw.feats.splice(Number(el.dataset.feat), 1); });
    WASD.announce(`${x.name} removed.${hpText(before)}`);
    const next = document.getElementById('feat-add');
    if (next) next.focus();
  };

  /** The Feats tab. */
  function section(ch) {
    const list = ch.feats.map((x, i) => {
      const what = x.def ? applied(x.def) : [];
      return `
        <li><strong>${esc(x.name)}</strong> <span class="tag">${esc(x.source)}</span>${x.pack ? ` <span class="tag">From your pack ${esc(x.pack)}</span>` : ''}${x.missing ? ' <span class="tag">Its pack isn’t on</span>' : ''}
          <br><span class="pre-line">${esc(x.summary)}</span>
          ${x.ability && x.def.raise.from.length > 1 ? `<br>You raised ${esc(abilityName(x.ability))}.` : ''}
          ${what.length ? `<br><span class="muted">Added for you: ${esc(what.join('; '))}.</span>` : ''}
          <div class="button-row"><button type="button" class="btn btn--small" id="feat-remove-${i}" data-action="feat-remove" data-feat="${i}" aria-label="Remove ${esc(x.name)}" aria-haspopup="dialog">Remove</button></div></li>`;
    }).join('');
    return `${list ? `<ul class="plain-list plain-list--spaced">${list}</ul>` : `<p>${esc(ch.identity.name)} has no feats yet.</p>`}
      <div class="button-row"><button type="button" class="btn btn--small" id="feat-add" data-action="feat-add" aria-haspopup="dialog">Add a feat</button></div>`;
  }

  // ---------- Content pack forms: shared fields ----------

  /** Checkboxes whose fields are `${prefix}-${id}`: skills, saving throws. */
  const boxes = (f, prefix, legend, options, hint) => `<fieldset class="choices form-group skill-picks"><legend>${esc(legend)}</legend>${hint ? `<p class="hint">${esc(hint)}</p>` : ''}${options.map(([v, label]) => tick(f, `${prefix}-${slug(v)}`, label)).join('')}</fieldset>`;
  const boxed = (f, prefix, values) => values.filter((v) => f[`${prefix}-${slug(v)}`]);
  const DIE_SIZES = ['d4', 'd6', 'd8', 'd10', 'd12'];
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

  // ---------- Forms a feat gives (js/play/transform.js) ----------

  /*
   * Short lines instead of many fields, in the words the app shows them in:
   *   changes   "Strength 17, +2 Dexterity, +1 AC"     speeds   "climb walk, fly 60"
   *   weapons   one a line: "Claws, 1d8 slashing, Strength or Dexterity, 5 ft."  ("ranged" for a ranged attack)
   */
  const FORM_STATS = ['ac', 'speed', 'toHit', 'damage', 'save', 'check', 'initiative', ...ABILITIES.map((a) => a.key)];
  const statNamed = (t) => FORM_STATS.find((k) => slug(WASD.rules.STAT_LABELS[k]) === slug(t) || k === slug(t));
  const DAMAGE_TYPES = ['acid', 'bludgeoning', 'cold', 'fire', 'force', 'lightning', 'necrotic', 'piercing', 'poison', 'psychic', 'radiant', 'slashing', 'thunder'];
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
    if (!name || !d || !DAMAGE_TYPES.includes(d[2].toLowerCase()) || !ability.length || ability.some((x) => !x)) return { bad: line };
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

  // ---------- Background ----------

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

  WASD.featUI = { picker, check, section, applied, backgroundText };
  // For the other pack forms (js/packs/forms/races.js).
  F.entryForm = { open, boxes, boxed, COUNTS, picksFrom, pickFields, pair, PICK_WORDS };
})(window.WASD);
