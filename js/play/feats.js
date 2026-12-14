/*
 * feats.js: feats and backgrounds. The SRD has one of each (js/data/backgrounds.js); content packs add more.
 *   WASD.featUI.picker(ch, fields) / check(ch, fields)   the feat list in a dialog: Level Up and Add a feat
 *   WASD.featUI.section(ch, h)                           the Feats tab of the Features card (Add a feat, Remove)
 *   WASD.featUI.applied(def)                             what the app does for a feat, in words
 *   WASD.featUI.backgroundText(def)                      what a background gives, in words
 *   WASD.featUI.pickText(def), PICK_WORDS                what a feat or background lets you choose, in words
 * A feat is text plus what the app can apply (see js/data/backgrounds.js). Anything else stays text.
 * The dialogs to add them to a content pack are in js/packs/forms/pack-feats.js and pack-backgrounds.js.
 */
(function (WASD) {
  'use strict';

  const { esc } = WASD;
  const { cap, many, orList } = WASD.words;
  const F = WASD.packForms;
  const { powerText, listPickText, bonusText } = WASD.formParts;
  const { abilityName } = WASD.rules;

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

  WASD.featUI = { picker, check, section, applied, backgroundText, pickText, PICK_WORDS };
})(window.WASD);
