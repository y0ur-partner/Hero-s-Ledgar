/*
 * LEVEL UP action (bottom action bar): a step-by-step wizard (test task 2).
 * OWNER: Person A
 *
 *   0. Class           which class gains this level. Only for a character with several classes, or after
 *                      "Choose another class" on the Hit points step (multiclassing, js/data/multiclass.js)
 *   0. Subclass        only at the class's subclass level, and only when a content pack (js/packs.js) has
 *                      others than the SRD's one. "Choose another class" is then on this step
 *   1. Hit points      take the average, roll the hit die in the app, or type a real-dice roll
 *   2. Ability Score Improvement   only at the class's ASI levels (e.g. 4 and 8): +2 to one
 *                      ability or +1 to two, never above 20, or a feat (js/data/backgrounds.js, content packs)
 *   3. Proficiency     proficiency bonus and EVERY number that changes because of the new level
 *                      (and the ASI choice), including class table values such as Rages
 *   4. New features    from js/data/classes.js (class + subclass). The SRD has one subclass per
 *                      class, so without packs it is taken automatically at its level. Missing data is shown
 *                      as missing, never invented.
 *   5. Class choices   only when the level adds picks (invocations, Expertise, Metamagic, a feat's skills...),
 *                      see js/class-choices.js. It comes before the spell steps.
 *   6. Spells          Cantrips / Spells / Prepared spells, only when the class table gives new ones
 *                      (js/spell-picker.js)
 *   7. Review          nothing changes until "Confirm level up"
 *
 * Confirming first saves the current level in the character's Level history
 * (WASD.saveSnapshot), so the player can go back from the Identity card.
 *
 * The Proficiency step is calculated, not hand-written: it runs rules.derive() on the
 * character at the current level and at the next level and lists every
 * difference (saves, skills, attacks, Sneak Attack dice, passive Perception...).
 */
(function (WASD) {
  'use strict';

  const btn = document.getElementById('level-up-btn');
  const MAX_LEVEL = 20;

  const clone = (o) => JSON.parse(JSON.stringify(o));
  const { signed } = WASD;

  /** Every derived value that differs between two sheets, as { label, from, to }. */
  function differences(a, b) {
    const out = [];
    const add = (label, from, to) => { if (from !== to) out.push({ label, from, to }); };
    add('Proficiency bonus', signed(a.proficiencyBonus), signed(b.proficiencyBonus));
    a.abilities.forEach((x, i) => add(`${x.name} score`, `${x.score} (${signed(x.mod)})`, `${b.abilities[i].score} (${signed(b.abilities[i].mod)})`));
    add('Armor Class', a.combat.armorClass, b.combat.armorClass);
    add('Initiative', signed(a.combat.initiative), signed(b.combat.initiative));
    add('Speed', `${a.combat.speed} ft`, `${b.combat.speed} ft`);
    a.abilities.forEach((x, i) => add(`${x.name} save`, signed(x.save), signed(b.abilities[i].save)));
    a.skills.forEach((x, i) => add(x.name, signed(x.bonus), signed(b.skills[i].bonus)));
    add('Passive Perception', a.passivePerception, b.passivePerception);
    const many = b.identity.classes.length > 1;
    a.combat.attacks.forEach((x, i) => {
      const y = b.combat.attacks.find((z) => z.id === x.id) || b.combat.attacks[i];
      if (x.toHit !== null) add(`${x.name} to hit`, signed(x.toHit), signed(y.toHit));
      add(`${x.name} damage`, WASD.rules.formatDamage(x.damage), WASD.rules.formatDamage(y.damage));
    });
    // A new class can bring an attack: Sneak Attack, or a Monk's unarmed strike.
    if (many) b.combat.attacks.filter((y) => !a.combat.attacks.some((x) => x.id === y.id)).forEach((y) => add(`${y.name} damage`, '—', WASD.rules.formatDamage(y.damage)));
    add('Hit dice', a.combat.hitDice, b.combat.hitDice);
    // Class table numbers (Rages, Ki points, Channel Divinity uses...). "—" = not yet.
    const track = (sheet) => Object.fromEntries((sheet.classTrack || []).map((t) => [many ? `${t.label} (${t.cls})` : t.label, t.value == null ? '—' : String(t.value)]));
    const ta = track(a);
    const tb = track(b);
    Object.keys({ ...ta, ...tb }).forEach((k) => add(k, ta[k] || '—', tb[k] || '—'));
    // Spell slots per slot level, and how many cantrips and spells the class table allows. "—" = none.
    const ord = (n) => ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th'][n - 1];
    // With several classes, Pact Magic slots are a line of their own, apart from the shared slots.
    const slotMap = (sheet) => Object.fromEntries(((sheet.spellcasting || {}).slots || []).map((x) => (many && x.pact ? ['pact', `${x.total} (${ord(x.level)} level)`] : [x.level, x.total])));
    const sa = slotMap(a);
    const sb = slotMap(b);
    const slotLines = Object.keys({ ...sa, ...sb }).sort().map((n) => [n === 'pact' ? 'Pact Magic slots' : `${ord(Number(n))}-level spell slots`, String(sa[n] || '—'), String(sb[n] || '—')]);
    // Each casting class has its own numbers. One (or none): the sheet's, with plain labels.
    const casting = (b.spellcasting || {}).classes || [];
    const sets = casting.length > 1
      ? casting.map((c) => [`${c.name}: `, (((a.spellcasting || {}).classes) || []).find((x) => x.name === c.name), c])
      : [['', a.spellcasting, b.spellcasting]];
    const label = (pre, text) => (pre ? pre + text.charAt(0).toLowerCase() + text.slice(1) : text);
    sets.forEach(([pre, x, y]) => {
      if (!x || !y) return;
      add(label(pre, 'Spell save DC'), x.saveDC, y.saveDC);
      add(label(pre, 'Spell attack'), signed(x.attackBonus), signed(y.attackBonus));
    });
    slotLines.forEach((x) => add(...x));
    const num = (x, k) => (x && x[k] != null ? String(x[k]) : '—');
    sets.forEach(([pre, x, y]) => {
      add(label(pre, 'Cantrips known'), num(x, 'cantripsKnown'), num(y, 'cantripsKnown'));
      add(label(pre, 'Spells known'), num(x, 'spellsKnown'), num(y, 'spellsKnown'));
      add(label(pre, 'Spells you can prepare'), num(x, 'preparedMax'), num(y, 'preparedMax'));
    });
    return out;
  }

  function open() {
    if (!WASD.hasCharacter()) {
      WASD.announce('There is no character to level up yet. Create or open one first.');
      return;
    }
    if (WASD.character.combat.wildshape) {
      WASD.announce(`${WASD.character.identity.name} is in Wild Shape, so the numbers are the beast’s. Press Turn back on the Combat card first, then Level Up.`);
      return;
    }
    if (WASD.character.combat.form) {
      WASD.announce(`${WASD.character.identity.name} is in ${WASD.character.combat.form.name}, which changes the numbers. Press Normal form on the Combat card first, then Level Up.`);
      return;
    }
    const raw = WASD.raw;
    const name = raw.identity.name;
    const level = raw.identity.level;
    if (level >= MAX_LEVEL) {
      WASD.announce(`${name} is already level ${MAX_LEVEL}, the highest level.`);
      return;
    }
    const newLevel = level + 1; // the character's level; a class's own level is plan(f).classLevel
    const con = WASD.rules.abilityMod(WASD.character.abilities.find((a) => a.key === 'con').score);
    const before = WASD.character;
    const mine = before.identity.classes; // [{ name, level, subclass }]
    const firstClass = mine[0].name;
    const several = mine.length > 1;
    // A class from a content pack that is off can't gain levels: its features aren't known.
    if (!several && mine[0].classMissing) {
      WASD.announce(`${firstClass} isn’t in a content pack that is on, so ${name} can’t level up in it. Turn its pack on or import it on the Content packs page.`);
      return;
    }
    const savedDie = (cls) => (WASD.classesOf(raw).find((c) => c.name === cls) || {}).hitDie || raw.combat.hitDie;
    // Extra hit points every level: Hill Dwarf (Dwarven Toughness), Draconic Bloodline (Draconic Resilience).
    const raceHp = (WASD.raceInfo(raw.identity.race, { subrace: raw.identity.subrace }) || {}).hpPerLevel || 0;

    /** Everything that depends on which class gains the level (f.levelClass) and the subclass picked (f.subclassPick). */
    const plans = {};
    function makePlan(cls, pick) {
      const had = mine.find((c) => c.name === cls);
      const info = WASD.classData[cls];
      const classLevel = (had ? had.level : 0) + 1;
      const oldSub = had ? had.subclass : '';
      // At the class's subclass level: the SRD's one is taken automatically, unless a content pack has more.
      const options = info && info.subclass && classLevel === info.subclass.level && !WASD.subclassOf(cls, oldSub) ? WASD.subclassesFor(cls) : [];
      const picksSub = options.length > 1;
      const gained = picksSub ? options.find((s) => s.name === pick) : options[0];
      const gainsSubclass = !!gained;
      const subName = options.length ? (gained || { name: '' }).name : oldSub;
      const sub = gained || WASD.subclassOf(cls, oldSub);
      const die = cls === firstClass ? raw.combat.hitDie : info ? info.hitDie : savedDie(cls);
      const all = WASD.featuresAt(cls, classLevel, subName); // null = no data for this level
      const { features, notes } = all ? WASD.overlaps(before, cls, all) : { features: null, notes: [] };
      const subHp = (sub && sub.hpPerLevel) || 0;
      const moreHp = before.combat.hpPerLevel; // feats and items the character already has
      if (had && had.missing && !options.length) notes.push(`${oldSub} isn’t in a content pack that is on, so its features for this level aren’t shown. They appear when you turn the pack on or import it.`);
      return {
        cls, info, classLevel, isNew: !had, sub, gainsSubclass, picksSub, subTitle: options.length ? options[0].title : '',
        takes: options.length ? subName || null : undefined, // what WASD.gainLevel gets
        die, average: die / 2 + 1,
        asiHere: !!info && classLevel <= WASD.CLASS_MAX_LEVEL && (info.asi || []).includes(classLevel),
        features, notes,
        toughness: raceHp + subHp + moreHp,
        conText: `${signed(con)} Constitution${raceHp ? `, +${raceHp} Dwarven Toughness` : ''}${subHp ? `, +${subHp} ${sub.hpPerLevelName || sub.name}` : ''}${moreHp ? `, ${signed(moreHp)} from feats and items` : ''}`,
        castBefore: ((before.spellcasting || {}).classes || []).find((c) => c.name === cls) || null,
      };
    }
    const planFor = (cls, pick) => { const key = `${cls}/${pick || ''}`; plans[key] = plans[key] || makePlan(cls, pick); return plans[key]; };
    const plan = (f) => planFor(f.levelClass || firstClass, f.subclassPick);
    const newFeatures = (f) => { const p = plan(f); return p.features && (p.isNew ? WASD.nameDragon(p.features, f.dragonAncestor) : p.features); };

    const ABIL = WASD.rules.ABILITIES;
    const abilityName = (k) => ABIL.find((a) => a.key === k).name;
    /** The Ability Score Improvement picked: { dex: 2 } or { dex: 1, con: 1 } (empty if none yet). */
    function asiBonus(f) {
      if (!plan(f).asiHere) return {};
      if (f.asiMode === 'plus2' && f.asiA) return { [f.asiA]: 2 };
      if (f.asiMode === 'split' && f.asiA && f.asiB && f.asiA !== f.asiB) return { [f.asiA]: 1, [f.asiB]: 1 };
      if (pairOf(f) && f.pairWith === 'score' && f.asiA) return { [f.asiA]: 1 };
      return {};
    }
    /** A score without items: what an increase is added to, and what can't go above 20. */
    const baseOf = (k) => before.abilities.find((a) => a.key === k).base;
    /** The feat picked instead of raising scores, or ''. */
    const featOf = (f) => (plan(f).asiHere && f.asiMode === 'feat' && WASD.featData(f.featName) ? f.featName : '');
    /** Its pair group: a pack can let two such feats, or one and +1 to a score, count as one improvement. */
    const pairOf = (f) => (featOf(f) ? WASD.featData(f.featName).pair || '' : '');
    const second = (f) => ({ n: '2', group: pairOf(f), level: newLevel, also: [f.featName] });
    /** The feats picked: [{ name, ability }], none, one or two. */
    const feats = (f) => (featOf(f) ? [{ name: f.featName, ability: f.featAbility },
      ...(pairOf(f) && f.pairWith === 'feat' && (WASD.featData(f.featName2) || {}).pair === pairOf(f) && !WASD.whyNotFeat(before, f.featName2, second(f)) ? [{ name: f.featName2, ability: f.featAbility2 }] : [])] : []);
    /** The character as it will be after leveling up with these choices. */
    function nextRaw(f) {
      const r = clone(raw);
      WASD.gainLevel(r, plan(f).cls, plan(f).takes);
      const bonus = asiBonus(f);
      Object.keys(bonus).forEach((k) => { r.abilityScores[k] += bonus[k]; });
      feats(f).forEach((x) => WASD.addFeat(r, x.name, `Feat (level ${newLevel})`, x.ability));
      WASD.choiceUI.applyAll(r, f); // class choices picked in this dialog
      return r;
    }
    const afterFor = (f) => WASD.rules.derive(nextRaw(f));
    /**
     * A higher Constitution modifier raises max HP by 1 per level, this new level included (2014 rules).
     * It can come from an Ability Score Improvement or a class feature (Primal Champion, Barbarian 20),
     * so it compares the whole sheet before and after.
     */
    const conBoost = (f) => (afterFor(f).abilities.find((a) => a.key === 'con').mod - con) * newLevel;
    /** Hit points a new feat gives on its own, for every level it counts. */
    const featBoost = (f) => {
      const mods = feats(f).flatMap((x) => WASD.featData(x.name).modifiers || []);
      const sum = (stat) => mods.filter((m) => m.stat === stat).reduce((n, m) => n + m.value, 0);
      return sum('hp') + sum('hpPerLevel') * newLevel;
    };
    const boostText = (f) => [conBoost(f) && `${conBoost(f)} from higher Constitution`, featBoost(f) && `${featBoost(f)} from ${WASD.listNames(feats(f).map((x) => x.name))}`].filter(Boolean);

    /**
     * HP gained for the chosen method, or null if not decided yet.
     * Die + Con is floored at 1: a common table ruling, not SRD text.
     */
    function gain(f) {
      const { die, average, toughness } = plan(f);
      let dieValue = null;
      if (f.hpMethod === 'average') dieValue = average;
      else if (f.hpMethod === 'roll' && f.hpRolled) dieValue = Number(f.hpRolled);
      else if (f.hpMethod === 'manual' && /^\d+$/.test(f.hpManual || '') && Number(f.hpManual) >= 1 && Number(f.hpManual) <= die) dieValue = Number(f.hpManual);
      return dieValue === null ? null : Math.max(1, dieValue + con) + toughness;
    }
    // New spells at this level: only when the class table gives something new. The spellcasting can be the class's
    // or its subclass's, maybe taken at this level (a content pack's Fighter who learns spells).
    const P = WASD.spellPicker;
    const spellRules = (st) => {
      const p = plan(st.fields);
      // A new class starts with the spells of a level 1 character (a Wizard's 6 in the spellbook).
      return p.info && WASD.castingOf(p.cls, (p.sub || {}).name) ? P.rulesFor(afterFor(st.fields), p.isNew ? 'create' : 'levelup', p.castBefore ? p.castBefore.spellsChosen : 0, p.cls) : null;
    };
    function spellGains(st) {
      const r = spellRules(st);
      if (!r) return {};
      const b = plan(st.fields).castBefore || {};
      return {
        cantrips: r.cantripMax > (b.cantripsKnown || 0),
        spells: r.kind === 'known' ? r.spellMax > (b.spellsKnown || 0)
          : r.kind === 'spellbook' ? r.maxSpellLevel > 0
            : r.spellMax > (b.preparedMax || 0) || r.maxSpellLevel > (b.maxSpellLevel || 0),
        prepared: r.kind === 'spellbook' && r.maxSpellLevel > 0,
      };
    }
    // Class choices (invocations, Expertise, Metamagic...): a step when this level adds picks.
    // It comes before the spell steps, because Magical Secrets use up spells known.
    const choiceStep = WASD.choiceUI.levelUpStep(before, afterFor);
    const choiceNames = (f) => choiceStep.gained(f).map((g) => `${g.name}: ${WASD.choiceUI.picksFrom(f, g).map((v) => {
      const o = g.options && g.options.find((x) => x.id === v);
      return o ? o.name : v;
    }).join(', ')}`).join('; ');
    // Until the class that gains the level is chosen (or a feat picked for an Ability Score Improvement), more steps may come.
    const classOpen = (f) => (several || !!f.chooseClass) && !f.levelClass;
    const spellSteps = P.steps(spellRules).map((stp, i) => ({ ...stp, when: (st) => stp.when(st) && !!spellGains(st)[['cantrips', 'spells', 'prepared'][i]], maybe: (st) => classOpen(st.fields) }));
    const gainsSpells = (st) => Object.values(spellGains(st)).some(Boolean);
    /** Spells picked on the spell steps that the character didn't have before. */
    const newSpellNames = (f) => {
      const had = ((before.spellcasting || {}).spells || []).filter((x) => x.cls === plan(f).cls).map((x) => x.name);
      return [...(f.pickCantrips || []), ...(f.pickSpells || [])].filter((n) => !had.includes(n));
    };

    /** Total max HP gained: the level's roll plus any Constitution increase and what a new feat gives. */
    const total = (f) => (gain(f) === null ? null : gain(f) + conBoost(f) + featBoost(f));
    /** The part of it to save: what feats and items give is worked out again on every sheet (rules.js). */
    const savedGain = (f) => total(f) - (afterFor(f).combat.hpExtra - before.combat.hpExtra);
    const maxHp = before.combat.hp.max;

    const radio = (value, label, f) => `
      <div class="choice">
        <input type="radio" name="hpMethod" id="hp-method-${value}" value="${value}"${f.hpMethod === value ? ' checked' : ''}>
        <label for="hp-method-${value}">${label}</label>
      </div>`;

    /** The dialog's answers for a class: its spells and choices as they are now, everything else open. */
    const freshFields = (cls) => ({
      hpMethod: '', hpRolled: '', hpManual: '', asiMode: '', asiA: '', asiB: '', featName: '', featAbility: '', pairWith: '', featName2: '', featAbility2: '', subclassPick: '',
      ...P.currentPicks(before, cls), ...WASD.choiceUI.initialFields(before),
    });
    const classId = (cls) => `level-class-${WASD.slug(cls)}`;
    /** One class on the Class step: what its next level brings. */
    function classRadio(cls, f) {
      const p = planFor(cls);
      const gives = p.isNew ? WASD.multiclassGives(cls) : [];
      const news = [...(p.features || []).map((x) => x.name), ...(p.picksSub ? [`${p.subTitle} (your choice)`] : []), ...(p.asiHere ? ['Ability Score Improvement'] : [])];
      const desc = [`d${p.die} hit die.`, news.length ? `New: ${news.join(', ')}.` : 'No new features.', gives.length ? `Proficiencies: ${gives.join(', ')}.` : ''].filter(Boolean).join(' ');
      return `
        <div class="choice">
          <input type="radio" name="levelClass" id="${classId(cls)}" value="${WASD.esc(cls)}"${f.levelClass === cls ? ' checked' : ''}>
          <label for="${classId(cls)}"><strong>${WASD.esc(cls)}${p.isNew ? ' 1' : ` ${p.classLevel - 1} → ${p.classLevel}`}</strong>${p.isNew ? ' (new class)' : ''}<span class="choice__desc">${WASD.esc(desc)}</span></label>
        </div>`;
    }
    // A new Sorcerer picks a dragon: on the Class step, or on the Subclass step when there is a choice.
    const F = WASD.packForms;
    const needsDragon = (f) => { const p = plan(f); return !!f.levelClass && p.isNew && !p.picksSub && F.wantsDragon(p.cls, p.sub && p.sub.name); };
    /** "This level goes to Bard. Choose another class": on the first step of a character with one class. */
    const otherClass = (f) => (several || f.chooseClass ? '' : `
            <div class="button-row level-class"><span>This level goes to <strong>${WASD.esc(plan(f).cls)}</strong>.</span>
              <button type="button" class="btn btn--small" id="other-class" data-wiz-action="otherClass">Choose another class</button></div>`);
    const openClassStep = (state) => { state.fields.chooseClass = true; }; // the Class step appears before this one

    const steps = [
      {
        title: 'Class',
        when: ({ fields: f }) => several || !!f.chooseClass,
        rerenderOnChange: true, // a Sorcerer also picks a dragon
        render({ fields: f }) {
          const stop = WASD.whyNoNewClass(before);
          const others = Object.keys(WASD.classData).filter((c) => !mine.some((m) => m.name === c) && WASD.packs.allowsClass(c)); // a setting can leave some out
          const open = stop ? [] : others.filter((c) => !WASD.whyNotClass(before, c));
          const closed = stop ? [] : others.filter((c) => !open.includes(c));
          const dragon = needsDragon(f) ? F.dragonField(f) : '';
          return `
            <p>Each level goes to one class. A level in another class (multiclassing) gives that class’s features, but your own class doesn’t go up.</p>
            <fieldset class="choices">
              <legend>Which class gains this level?</legend>
              ${mine.map((c) => classRadio(c.name, f)).join('')}
              ${open.map((c) => classRadio(c, f)).join('')}
            </fieldset>
            ${dragon}
            ${stop ? `<p class="callout">${WASD.esc(stop)}</p>` : ''}
            ${closed.length ? `<h3>Classes you can’t take yet</h3>
            <ul class="plain-list">${closed.map((c) => `<li>${WASD.esc(WASD.whyNotClass(before, c))}</li>`).join('')}</ul>` : ''}`;
        },
        validate({ fields: f }) {
          if (!f.levelClass) return { message: 'Choose which class gains this level.', field: classId(firstClass) };
          if (!WASD.classData[f.levelClass]) return { message: `${f.levelClass} isn’t in a content pack that is on, so it can’t gain a level. Choose another class, or turn its pack on first.`, field: classId(f.levelClass) };
          if (needsDragon(f) && !f.dragonAncestor) return { message: 'Choose your dragon ancestor.', field: 'dragonAncestor' };
          // Another class than before: its die, spells and choices are different, so start those again.
          if (f.startedWith !== f.levelClass) {
            Object.keys(f).filter((k) => /^(one|choice|pick)/.test(k)).forEach((k) => delete f[k]);
            Object.assign(f, freshFields(f.levelClass), { startedWith: f.levelClass });
          }
          return null;
        },
      },
      {
        title: 'Subclass',
        when: ({ fields: f }) => !!f.levelClass && plan(f).picksSub,
        maybe: ({ fields: f }) => classOpen(f),
        rerenderOnChange: true,
        render: ({ fields: f }) => `${otherClass(f)}
            <p>At ${WASD.esc(plan(f).cls)} level ${plan(f).classLevel} you choose a subclass.</p>
            ${F.subclassChoices(plan(f).cls, f.subclassPick, 'subclassPick')}
            ${F.wantsDragon(plan(f).cls, f.subclassPick) ? F.dragonField(f) : ''}`,
        actions: { otherClass: openClassStep },
        validate({ fields: f }) {
          if (!plan(f).gainsSubclass) return { message: 'Choose a subclass.', field: F.firstChoice(plan(f).cls, 'subclassPick') };
          if (F.wantsDragon(plan(f).cls, f.subclassPick) && !f.dragonAncestor) return { message: 'Choose your dragon ancestor.', field: 'dragonAncestor' };
          return null;
        },
      },
      {
        title: 'Hit points',
        rerenderOnChange: true,
        render({ fields: f }) {
          const { cls, die, average, conText, toughness } = plan(f);
          const other = plan(f).picksSub ? '' : otherClass(f);
          let extra = '';
          if (f.hpMethod === 'roll') {
            extra = f.hpRolled
              ? `<p class="callout">You rolled <strong>${f.hpRolled}</strong> on the d${die}.</p>`
              : `<button type="button" class="btn" id="hp-roll" data-wiz-action="roll">Roll d${die}</button>`;
          } else if (f.hpMethod === 'manual') {
            extra = `
              <div class="field field--narrow">
                <label for="hp-manual">Your d${die} roll (1 to ${die})</label>
                <input class="input" type="number" inputmode="numeric" min="1" max="${die}" step="1"
                       id="hp-manual" name="hpManual" value="${WASD.esc(f.hpManual || '')}">
              </div>`;
          }
          const g = total(f);
          const preview = g === null
            ? ''
            : `<p class="callout"><strong>Max HP ${maxHp} → ${maxHp + g}</strong> (gain ${g}${boostText(f).length ? `, including ${WASD.esc(WASD.listNames(boostText(f)))}` : ''}).</p>`;
          return `${other}
            <p>${WASD.esc(cls)}s use a d${die} hit die. You add your Constitution modifier (${signed(con)}) to it.</p>
            <fieldset class="choices">
              <legend>How do you want to increase hit points?</legend>
              ${radio('average', `Take the average: ${average} (${die / 2 + 0.5} rounded up) ${conText} = <strong>${Math.max(1, average + con) + toughness} HP</strong>`, f)}
              ${radio('roll', `Roll a d${die} in the app (${conText})`, f)}
              ${radio('manual', `Enter a roll from real dice (${conText})`, f)}
            </fieldset>
            ${extra}
            ${f.hpMethod === 'manual' ? '' : preview}`;
        },
        actions: {
          otherClass: openClassStep,
          roll(state) {
            state.fields.hpRolled = String(WASD.dice.roll(1, plan(state.fields).die)[0]);
            const g = total(state.fields);
            return `Rolled ${state.fields.hpRolled}. Gain ${g} HP. Max HP ${maxHp + g}.`;
          },
        },
        validate({ fields: f }) {
          const { die } = plan(f);
          if (!f.hpMethod) return { message: 'Choose how to increase hit points.', field: 'hp-method-average' };
          if (f.hpMethod === 'roll' && !f.hpRolled) return { message: `Press "Roll d${die}" first.`, field: 'hp-roll' };
          if (f.hpMethod === 'manual' && gain(f) === null) return { message: `Enter a whole number from 1 to ${die}.`, field: 'hp-manual' };
          return null;
        },
      },
      {
        title: 'Ability Score Improvement',
        when: ({ fields: f }) => plan(f).asiHere,
        maybe: ({ fields: f }) => classOpen(f),
        rerenderOnChange: true,
        render({ fields: f }) {
          // Only abilities that can take the increase without going above 20 are offered.
          const opts = (cap, current) => ABIL.filter((a) => baseOf(a.key) <= cap)
            .map((a) => `<option value="${a.key}"${current === a.key ? ' selected' : ''}>${a.name} (${baseOf(a.key)})</option>`).join('');
          const select = (id, label, cap) => `
            <div class="field">
              <label for="${id}">${label}</label>
              <select class="input" id="${id}" name="${id}"><option value="">Choose</option>${opts(cap, f[id])}</select>
            </div>`;
          const bonus = asiBonus(f);
          const preview = Object.keys(bonus).map((k) => {
            const from = baseOf(k);
            const to = from + bonus[k];
            return `<li>${abilityName(k)} ${from} → <strong>${to}</strong> (modifier ${signed(WASD.rules.abilityMod(from))} → ${signed(WASD.rules.abilityMod(to))})</li>`;
          }).join('');
          const hpNote = conBoost(f) ? `<p class="hint">Your Constitution modifier goes up, so your hit point maximum also goes up by ${conBoost(f)} (1 for each level).</p>` : '';
          // Optional rule (SRD 5.1, Feats): take a feat instead. Feats already taken aren't offered again.
          const featPicker = f.asiMode === 'feat' ? WASD.featUI.picker(before, f, { level: newLevel }) : '';
          const group = pairOf(f);
          const pairPicker = !group ? '' : `
            <fieldset class="choices">
              <legend>${WASD.esc(`And with this ${group} feat`)}</legend>
              <div class="choice"><input type="radio" name="pairWith" id="pair-feat" value="feat"${f.pairWith === 'feat' ? ' checked' : ''}><label for="pair-feat">${WASD.esc(`A second ${group} feat`)}</label></div>
              <div class="choice"><input type="radio" name="pairWith" id="pair-score" value="score"${f.pairWith === 'score' ? ' checked' : ''}><label for="pair-score">+1 to one ability</label></div>
            </fieldset>
            ${f.pairWith === 'feat' ? WASD.featUI.picker(before, f, second(f)) : ''}
            ${f.pairWith === 'score' ? select('asiA', 'Ability to raise by 1', 19) : ''}`;
          return `
            <p>At ${WASD.esc(plan(f).cls)} level ${plan(f).classLevel} you can raise one ability by 2, or two abilities by 1 each. No score can go above 20.
              With the optional feats rule, you can take a feat instead.</p>
            <fieldset class="choices">
              <legend>How do you want to raise your scores?</legend>
              <div class="choice"><input type="radio" name="asiMode" id="asi-plus2" value="plus2"${f.asiMode === 'plus2' ? ' checked' : ''}><label for="asi-plus2">+2 to one ability</label></div>
              <div class="choice"><input type="radio" name="asiMode" id="asi-split" value="split"${f.asiMode === 'split' ? ' checked' : ''}><label for="asi-split">+1 to two abilities</label></div>
              <div class="choice"><input type="radio" name="asiMode" id="asi-feat" value="feat"${f.asiMode === 'feat' ? ' checked' : ''}><label for="asi-feat">A feat instead (optional rule)</label></div>
            </fieldset>
            ${featPicker}${pairPicker}
            ${f.asiMode === 'plus2' ? select('asiA', 'Ability to raise by 2', 18) : ''}
            ${f.asiMode === 'split' ? select('asiA', 'First ability (+1)', 19) + select('asiB', 'Second ability (+1)', 19) : ''}
            ${preview ? `<ul class="plain-list">${preview}</ul>` : ''}
            ${hpNote}`;
        },
        validate({ fields: f }) {
          if (!f.asiMode) return { message: 'Choose +2 to one ability, +1 to two, or a feat.', field: 'asi-plus2' };
          if (f.asiMode === 'feat') {
            const wrong = WASD.featUI.check(before, f, { level: newLevel });
            const group = pairOf(f);
            if (wrong || !group) return wrong;
            if (f.pairWith === 'feat') return WASD.featUI.check(before, f, second(f));
            if (f.pairWith !== 'score') return { message: `Choose a second ${group} feat, or +1 to one ability.`, field: 'pair-feat' };
            return !f.asiA || baseOf(f.asiA) > 19 ? { message: 'Choose the ability to raise by 1.', field: 'asiA' } : null;
          }
          if (!f.asiA) return { message: f.asiMode === 'plus2' ? 'Choose the ability to raise by 2.' : 'Choose the first ability.', field: 'asiA' };
          if (f.asiMode === 'split' && !f.asiB) return { message: 'Choose the second ability.', field: 'asiB' };
          if (f.asiMode === 'split' && f.asiA === f.asiB) return { message: 'Choose two different abilities.', field: 'asiB' };
          const cap = f.asiMode === 'plus2' ? 18 : 19;
          const over = [f.asiA, f.asiMode === 'split' ? f.asiB : null].find((k) => k && baseOf(k) > cap);
          if (over) return { message: `${abilityName(over)} can't go above 20.`, field: 'asiA' };
          return null;
        },
      },
      {
        title: 'Proficiency and bonuses',
        render({ fields: f }) {
          const after = afterFor(f);
          const changes = differences(before, after);
          const pbLine = before.proficiencyBonus === after.proficiencyBonus
            ? `<p>Your proficiency bonus stays <strong>${signed(after.proficiencyBonus)}</strong>.</p>`
            : `<p class="callout">Proficiency bonus <strong>${signed(before.proficiencyBonus)} → ${signed(after.proficiencyBonus)}</strong>. Everything you are proficient in goes up with it.</p>`;
          if (!changes.length) return `${pbLine}<p>No other numbers change at level ${newLevel}.</p>`;
          const rows = changes.map((c) => `
            <tr><th scope="row">${WASD.esc(c.label)}</th><td>${WASD.esc(c.from)}</td><td><strong>${WASD.esc(c.to)}</strong></td></tr>`).join('');
          return `${pbLine}
            <div class="table-scroll" tabindex="0" role="region" aria-labelledby="changes-caption">
              <table class="data-table">
                <caption id="changes-caption">What changes at level ${newLevel} (${changes.length} values)</caption>
                <thead><tr><th scope="col">Value</th><th scope="col">Level ${level}</th><th scope="col">Level ${newLevel}</th></tr></thead>
                <tbody>${rows}</tbody>
              </table>
            </div>`;
        },
      },
      {
        title: 'New features',
        render({ fields: f }) {
          const { cls, classLevel, sub, gainsSubclass, picksSub, asiHere, notes, isNew } = plan(f);
          const list = newFeatures(f);
          if (!list) {
            return `<p class="callout">${WASD.icon('warning')} This app has no ${WASD.esc(cls)} level ${classLevel} feature data yet,
              so no features are added. You can still finish leveling up.</p>`;
          }
          const subLine = gainsSubclass && picksSub
            ? `<p class="callout">${WASD.esc(sub.title)}: <strong>${WASD.esc(sub.name)}</strong>${sub.pack ? `, from your pack ${WASD.esc(sub.pack)}` : ''}.</p>`
            : gainsSubclass
            ? `<p class="callout">${WASD.esc(sub.title)}: <strong>${WASD.esc(sub.name)}</strong>. It is the only ${WASD.esc(sub.title.toLowerCase())} in the free rules (SRD), so it is chosen for you.</p>`
            : '';
          const gives = isNew ? WASD.multiclassGives(cls) : [];
          const profLine = isNew ? `<p>${WASD.esc(gives.length ? `Proficiencies from ${cls} as an added class: ${gives.join(', ')}.` : `${cls} gives no new proficiencies as an added class.`)}
            Saving throws and starting equipment come only from your first class.</p>` : '';
          const noteLines = notes.map((n) => `<p class="callout">${WASD.esc(n)}</p>`).join('');
          const asiLine = asiHere ? '<p>Plus the Ability Score Improvement you chose.</p>' : '';
          if (!list.length) return `${subLine}${noteLines}<p>No new features at ${WASD.esc(cls)} level ${classLevel}.</p>${profLine}${asiLine}`;
          return `${subLine}<p>At ${WASD.esc(cls)} level ${classLevel}, ${WASD.esc(name)} gains:</p>
            <ul class="plain-list plain-list--spaced">${list.map((x) =>
              `<li><strong>${WASD.esc(x.name)}</strong> <span class="muted">(${WASD.esc(x.source)})</span><br>${WASD.esc(x.summary)}</li>`).join('')}</ul>${noteLines}${profLine}${asiLine}`;
        },
      },
      { ...choiceStep, maybe: ({ fields: f }) => classOpen(f) || (plan(f).asiHere && (!f.asiMode || (f.asiMode === 'feat' && (!featOf(f) || (pairOf(f) && !f.pairWith))))) },
      ...spellSteps,
      {
        title: 'Review',
        render({ fields: f }) {
          const { cls, classLevel, average, conText, asiHere, gainsSubclass, sub } = plan(f);
          const list = newFeatures(f);
          const g = total(f);
          const { hp } = before.combat;
          const after = afterFor(f);
          const changes = differences(before, after);
          const how = { average: `average ${average}`, roll: `rolled ${f.hpRolled}`, manual: `rolled ${f.hpManual}` }[f.hpMethod];
          const boosts = boostText(f).map((x) => `, +${x}`).join('');
          const bonus = asiBonus(f);
          const taken = feats(f);
          const featNames = after.feats.slice(after.feats.length - taken.length).map((x) => `${x.name}${x.ability ? ` (${abilityName(x.ability)} ${baseOf(x.ability)} → ${after.abilities.find((a) => a.key === x.ability).base})` : ''}`);
          const raised = Object.keys(bonus).map((k) => `${abilityName(k)} +${bonus[k]}`).join(', ');
          const asiText = [taken.length ? `${taken.length > 1 ? 'Feats' : 'Feat'}: ${featNames.join(', ')}` : '', raised].filter(Boolean).join('; ');
          return `
            <dl class="pair-list review-list">
              <div><dt>${after.identity.classes.length > 1 ? 'Character level' : 'Level'}</dt><dd>${level} → <strong>${newLevel}</strong></dd></div>
              ${after.identity.classes.length > 1 ? `<div><dt>Class</dt><dd><strong>${WASD.esc(`${cls} ${classLevel}`)}</strong>${classLevel === 1 ? ' (new class)' : ''}. You are now ${WASD.esc(after.identity.classLabel)}</dd></div>` : ''}
              <div><dt>Max HP</dt><dd>${hp.max} → <strong>${hp.max + g}</strong> (gain ${g}: ${WASD.esc(`${how}, ${conText}${boosts}`)})</dd></div>
              <div><dt>Current HP</dt><dd>${hp.current} → <strong>${Math.min(hp.max + g, hp.current + g)}</strong></dd></div>
              <div><dt>Proficiency bonus</dt><dd>${signed(before.proficiencyBonus)} → <strong>${signed(after.proficiencyBonus)}</strong></dd></div>
              ${asiHere ? `<div><dt>Ability Score Improvement</dt><dd>${WASD.esc(asiText)}</dd></div>` : ''}
              ${gainsSubclass ? `<div><dt>${WASD.esc(sub.title)}</dt><dd>${WASD.esc(sub.name)}</dd></div>` : ''}
              ${choiceStep.gained(f).length ? `<div><dt>Choices</dt><dd>${WASD.esc(choiceNames(f))}</dd></div>` : ''}
              ${gainsSpells({ fields: f }) ? `<div><dt>New spells</dt><dd>${WASD.esc(newSpellNames(f).join(', ') || 'none chosen')}</dd></div>` : ''}
              <div><dt>Other values changed</dt><dd>${Math.max(0, changes.length - (before.proficiencyBonus === after.proficiencyBonus ? 0 : 1))}</dd></div>
              <div><dt>New features</dt><dd>${list ? WASD.esc(list.map((x) => x.name).join(', ')) : 'none (no data)'}</dd></div>
            </dl>
            <p class="hint">Nothing is saved until you choose “Confirm level up”. Use Back to change your choices.
              Level ${level} is kept in Level history on the Identity card, so you can go back to it.</p>`;
        },
      },
    ];

    WASD.wizard.open({
      title: ({ fields: f }) => {
        if (!several && plan(f).cls === firstClass) return `Level Up: ${name}, ${firstClass} ${level} → ${newLevel}`;
        return `Level Up: ${name}, level ${level} → ${newLevel}${f.levelClass ? ` (${f.levelClass} ${plan(f).classLevel})` : ''}`;
      },
      finishLabel: 'Confirm level up',
      opener: btn,
      steps,
      // With several classes the player says which one gains the level; with one it is that class.
      initial: several ? { levelClass: '' } : { levelClass: firstClass, startedWith: firstClass, ...freshFields(firstClass) },
      onFinish({ fields: f }) {
        const { cls, gainsSubclass, sub, takes } = plan(f);
        const g = total(f);
        const toSave = savedGain(f);
        const taken = feats(f);
        const bonus = asiBonus(f);
        // Worked out before anything is saved: they compare with the character as it is now.
        const features = newFeatures(f) || [];
        const spellRule = gainsSpells({ fields: f }) ? spellRules({ fields: f }) : null;
        // Keep the level being left in the character's Level history (Identity card), so it can be restored.
        WASD.saveSnapshot();
        WASD.updateCharacter((r) => {
          WASD.gainLevel(r, cls, takes);
          Object.keys(bonus).forEach((k) => { r.abilityScores[k] += bonus[k]; });
          taken.forEach((x) => WASD.addFeat(r, x.name, `Feat (level ${newLevel})`, x.ability));
          WASD.choiceUI.applyAll(r, f);
          r.combat.hp.max = Math.max(1, r.combat.hp.max + toSave);
          if (spellRule) P.apply(r, f, spellRule.kind, spellRule.abilityKey, cls);
          const wasDown = r.combat.hp.current === 0;
          r.combat.hp.current += g; // the store keeps it at or below the maximum
          // Gaining hit points at 0 HP ends dying, like any healing: death saves reset.
          if (wasDown && r.combat.hp.current > 0) r.combat.deathSaves = { successes: 0, failures: 0 };
          features.forEach((feat) => {
            r.features.push({ name: feat.name, source: feat.source, summary: feat.summary });
          });
        });
        const { hp } = WASD.character.combat;
        const subText = gainsSubclass ? ` ${sub.title}: ${sub.name}.` : '';
        const asiText = (taken.length ? ` New ${taken.length > 1 ? 'feats' : 'feat'}: ${WASD.listNames(taken.map((x) => x.name))}.` : '')
          + (Object.keys(bonus).length ? ` ${Object.keys(bonus).map((k) => `${abilityName(k)} +${bonus[k]}`).join(', ')}.` : '');
        const id = WASD.character.identity;
        WASD.announce(`${name} is now level ${newLevel}${id.classes.length > 1 ? `: ${id.classLabel}` : ''}.${subText}${asiText} Max HP ${hp.max}. Proficiency bonus ${signed(WASD.character.proficiencyBonus)}.`);
      },
      onCancel() {
        WASD.announce('Level up cancelled. Nothing changed.');
      },
    });
  }

  btn.addEventListener('click', open);
  WASD.levelUp = { open, differences };
})(window.WASD);
