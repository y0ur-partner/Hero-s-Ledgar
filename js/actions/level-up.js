/*
 * LEVEL UP action (bottom action bar): a step-by-step wizard (test task 2).
 * OWNER: Person A
 *
 *   1. Hit points      take the average, roll the hit die in the app, or type a real-dice roll
 *   2. Ability Score Improvement   only at the class's ASI levels (e.g. 4 and 8): +2 to one
 *                      ability or +1 to two, never above 20
 *   3. Proficiency     proficiency bonus and EVERY number that changes because of the new level
 *                      (and the ASI choice), including class table values such as Rages
 *   4. New features    from js/data/classes.js (class + subclass). The SRD has one subclass per
 *                      class, so it is taken automatically at its level. Missing data is shown
 *                      as missing, never invented.
 *   5. Class choices   only when the level adds picks (invocations, Expertise, Metamagic...),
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
    a.combat.attacks.forEach((x, i) => {
      const y = b.combat.attacks[i];
      if (x.toHit !== null) add(`${x.name} to hit`, signed(x.toHit), signed(y.toHit));
      add(`${x.name} damage`, WASD.rules.formatDamage(x.damage), WASD.rules.formatDamage(y.damage));
    });
    add('Hit dice', a.combat.hitDice, b.combat.hitDice);
    // Class table numbers (Rages, Ki points, Channel Divinity uses...). "—" = not yet.
    const track = (sheet) => Object.fromEntries((sheet.classTrack || []).map((t) => [t.label, t.value == null ? '—' : String(t.value)]));
    const ta = track(a);
    const tb = track(b);
    Object.keys({ ...ta, ...tb }).forEach((k) => add(k, ta[k] || '—', tb[k] || '—'));
    if (a.spellcasting && b.spellcasting) {
      add('Spell save DC', a.spellcasting.saveDC, b.spellcasting.saveDC);
      add('Spell attack', signed(a.spellcasting.attackBonus), signed(b.spellcasting.attackBonus));
    }
    // Spell slots per slot level, and how many cantrips and spells the class table allows. "—" = none.
    const ord = (n) => ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th'][n - 1];
    const slotMap = (sheet) => Object.fromEntries(((sheet.spellcasting || {}).slots || []).map((x) => [x.level, x.total]));
    const sa = slotMap(a);
    const sb = slotMap(b);
    Object.keys({ ...sa, ...sb }).sort().forEach((n) => add(`${ord(Number(n))}-level spell slots`, String(sa[n] || '—'), String(sb[n] || '—')));
    const sc = (sheet, k) => (sheet.spellcasting && sheet.spellcasting[k] != null ? String(sheet.spellcasting[k]) : '—');
    add('Cantrips known', sc(a, 'cantripsKnown'), sc(b, 'cantripsKnown'));
    add('Spells known', sc(a, 'spellsKnown'), sc(b, 'spellsKnown'));
    add('Spells you can prepare', sc(a, 'preparedMax'), sc(b, 'preparedMax'));
    return out;
  }

  function open() {
    if (!WASD.hasCharacter()) {
      WASD.announce('There is no character to level up yet. Create or open one first.');
      return;
    }
    const raw = WASD.raw;
    const name = raw.identity.name;
    const cls = raw.identity.className;
    const level = raw.identity.level;
    if (level >= MAX_LEVEL) {
      WASD.announce(`${name} is already level ${MAX_LEVEL}, the highest level.`);
      return;
    }
    const newLevel = level + 1;
    const die = raw.combat.hitDie;
    const con = WASD.rules.abilityMod(WASD.character.abilities.find((a) => a.key === 'con').score);
    const average = die / 2 + 1;
    const before = WASD.character;
    const classInfo = WASD.classData[cls];
    const sub = classInfo && classInfo.subclass;
    // The SRD has one subclass per class, taken automatically at the class's subclass level.
    const gainsSubclass = !!sub && newLevel === sub.level && raw.identity.subclass !== sub.name;
    const subName = gainsSubclass ? sub.name : raw.identity.subclass;
    const asiHere = !!classInfo && newLevel <= WASD.CLASS_MAX_LEVEL && (classInfo.asi || []).includes(newLevel);
    const newFeatures = WASD.featuresAt(cls, newLevel, subName); // null = no data for this level

    // Extra hit points every level: Hill Dwarf (Dwarven Toughness), Draconic Bloodline (Draconic Resilience).
    const raceHp = (WASD.raceInfo(raw.identity.race, { subrace: raw.identity.subrace }) || {}).hpPerLevel || 0;
    const subHp = sub && sub.hpPerLevel && subName === sub.name ? sub.hpPerLevel : 0;
    const toughness = raceHp + subHp;
    const conText = `${signed(con)} Constitution${raceHp ? `, +${raceHp} Dwarven Toughness` : ''}${subHp ? `, +${subHp} ${sub.hpPerLevelName || sub.name}` : ''}`;

    const ABIL = WASD.rules.ABILITIES;
    const abilityName = (k) => ABIL.find((a) => a.key === k).name;
    /** The Ability Score Improvement picked: { dex: 2 } or { dex: 1, con: 1 } (empty if none yet). */
    function asiBonus(f) {
      if (!asiHere) return {};
      if (f.asiMode === 'plus2' && f.asiA) return { [f.asiA]: 2 };
      if (f.asiMode === 'split' && f.asiA && f.asiB && f.asiA !== f.asiB) return { [f.asiA]: 1, [f.asiB]: 1 };
      return {};
    }
    /** Feats that can be taken now: { name, why } (why = the reason it can't, e.g. "needs Strength 13"). */
    function featOptions() {
      const taken = (raw.feats || []).map((x) => x.name);
      return Object.keys(WASD.FEATS).map((name) => {
        const pre = WASD.FEATS[name].prerequisite || {};
        const low = Object.keys(pre).find((k) => before.abilities.find((a) => a.key === k).score < pre[k]);
        return { name, why: taken.includes(name) ? 'already taken' : low ? `needs ${abilityName(low)} ${pre[low]}` : '' };
      });
    }
    /** The character as it will be after leveling up with these choices. */
    function nextRaw(f) {
      const r = clone(raw);
      r.identity.level = newLevel;
      if (gainsSubclass) r.identity.subclass = sub.name;
      const bonus = asiBonus(f);
      Object.keys(bonus).forEach((k) => { r.abilityScores[k] += bonus[k]; });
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

    /**
     * HP gained for the chosen method, or null if not decided yet.
     * Die + Con is floored at 1: a common table ruling, not SRD text.
     */
    function gain(f) {
      let dieValue = null;
      if (f.hpMethod === 'average') dieValue = average;
      else if (f.hpMethod === 'roll' && f.hpRolled) dieValue = Number(f.hpRolled);
      else if (f.hpMethod === 'manual' && /^\d+$/.test(f.hpManual || '') && Number(f.hpManual) >= 1 && Number(f.hpManual) <= die) dieValue = Number(f.hpManual);
      return dieValue === null ? null : Math.max(1, dieValue + con) + toughness;
    }
    // New spells at this level: only when the class table gives something new.
    const P = WASD.spellPicker;
    const castBefore = before.spellcasting;
    const spellRules = (st) => (classInfo && classInfo.casting ? P.rulesFor(afterFor(st.fields), 'levelup', castBefore ? castBefore.spellsChosen : 0) : null);
    function spellGains(st) {
      const r = spellRules(st);
      if (!r) return {};
      const b = castBefore || {};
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
    const spellSteps = P.steps(spellRules).map((stp, i) => ({ ...stp, when: (st) => stp.when(st) && !!spellGains(st)[['cantrips', 'spells', 'prepared'][i]] }));
    const gainsSpells = (st) => Object.values(spellGains(st)).some(Boolean);
    /** Spells picked on the spell steps that the character didn't have before. */
    const newSpellNames = (f) => {
      const had = ((castBefore || {}).spells || []).map((x) => x.name);
      return [...(f.pickCantrips || []), ...(f.pickSpells || [])].filter((n) => !had.includes(n));
    };

    /** Total max HP gained: the level's roll plus any Constitution increase. */
    const total = (f) => (gain(f) === null ? null : gain(f) + conBoost(f));

    const radio = (value, label, f) => `
      <div class="choice">
        <input type="radio" name="hpMethod" id="hp-method-${value}" value="${value}"${f.hpMethod === value ? ' checked' : ''}>
        <label for="hp-method-${value}">${label}</label>
      </div>`;

    const steps = [
      {
        title: 'Hit points',
        rerenderOnChange: true,
        render({ fields: f }) {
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
            : `<p class="callout"><strong>Max HP ${raw.combat.hp.max} → ${raw.combat.hp.max + g}</strong> (gain ${g}${conBoost(f) ? `, including ${conBoost(f)} from higher Constitution` : ''}).</p>`;
          return `
            <p>${WASD.esc(cls)}s use a d${die} hit die. You add your Constitution modifier (${signed(con)}) to it.</p>
            <fieldset class="choices">
              <legend>How do you want to increase hit points?</legend>
              ${radio('average', `Take the average: ${average} ${conText} = <strong>${Math.max(1, average + con) + toughness} HP</strong>`, f)}
              ${radio('roll', `Roll a d${die} in the app (${conText})`, f)}
              ${radio('manual', `Enter a roll from real dice (${conText})`, f)}
            </fieldset>
            ${extra}
            ${f.hpMethod === 'manual' ? '' : preview}`;
        },
        actions: {
          roll(state) {
            state.fields.hpRolled = String(WASD.dice.roll(1, die)[0]);
            const g = total(state.fields);
            return `Rolled ${state.fields.hpRolled}. Gain ${g} HP. Max HP ${raw.combat.hp.max + g}.`;
          },
        },
        validate({ fields: f }) {
          if (!f.hpMethod) return { message: 'Choose how to increase hit points.', field: 'hp-method-average' };
          if (f.hpMethod === 'roll' && !f.hpRolled) return { message: `Press "Roll d${die}" first.`, field: 'hp-roll' };
          if (f.hpMethod === 'manual' && gain(f) === null) return { message: `Enter a whole number from 1 to ${die}.`, field: 'hp-manual' };
          return null;
        },
      },
      ...(asiHere ? [{
        title: 'Ability Score Improvement',
        rerenderOnChange: true,
        render({ fields: f }) {
          // Only abilities that can take the increase without going above 20 are offered.
          const opts = (cap, current) => ABIL.filter((a) => raw.abilityScores[a.key] <= cap)
            .map((a) => `<option value="${a.key}"${current === a.key ? ' selected' : ''}>${a.name} (${raw.abilityScores[a.key]})</option>`).join('');
          const select = (id, label, cap) => `
            <div class="field">
              <label for="${id}">${label}</label>
              <select class="input" id="${id}" name="${id}"><option value="">Choose</option>${opts(cap, f[id])}</select>
            </div>`;
          const bonus = asiBonus(f);
          const preview = Object.keys(bonus).map((k) => {
            const from = raw.abilityScores[k];
            const to = from + bonus[k];
            return `<li>${abilityName(k)} ${from} → <strong>${to}</strong> (modifier ${signed(WASD.rules.abilityMod(from))} → ${signed(WASD.rules.abilityMod(to))})</li>`;
          }).join('');
          const hpNote = conBoost(f) ? `<p class="hint">Your Constitution modifier goes up, so your hit point maximum also goes up by ${conBoost(f)} (1 for each level).</p>` : '';
          // Optional rule (SRD 5.1, Feats): take a feat instead. Feats already taken aren't offered again.
          const feats = featOptions();
          const featPicker = f.asiMode === 'feat' ? `
            <div class="field">
              <label for="featName">Feat</label>
              <select class="input" id="featName" name="featName" aria-describedby="featName-hint"><option value="">Choose</option>
                ${feats.map((x) => `<option value="${WASD.esc(x.name)}"${f.featName === x.name ? ' selected' : ''}${x.why ? ' disabled' : ''}>${WASD.esc(x.name)}${x.why ? ` (${WASD.esc(x.why)})` : ''}</option>`).join('')}
              </select>
              <p class="hint" id="featName-hint">${f.featName && WASD.FEATS[f.featName]
                ? `${WASD.esc(f.featName)} (prerequisite: ${WASD.esc(WASD.FEATS[f.featName].prerequisiteText || 'none')}): ${WASD.esc(WASD.FEATS[f.featName].summary)}`
                : 'The free rules (SRD) have one feat, Grappler.'}</p>
            </div>` : '';
          return `
            <p>At ${WASD.esc(cls)} level ${newLevel} you can raise one ability by 2, or two abilities by 1 each. No score can go above 20.
              With the optional feats rule, you can take a feat instead.</p>
            <fieldset class="choices">
              <legend>How do you want to raise your scores?</legend>
              <div class="choice"><input type="radio" name="asiMode" id="asi-plus2" value="plus2"${f.asiMode === 'plus2' ? ' checked' : ''}><label for="asi-plus2">+2 to one ability</label></div>
              <div class="choice"><input type="radio" name="asiMode" id="asi-split" value="split"${f.asiMode === 'split' ? ' checked' : ''}><label for="asi-split">+1 to two abilities</label></div>
              <div class="choice"><input type="radio" name="asiMode" id="asi-feat" value="feat"${f.asiMode === 'feat' ? ' checked' : ''}><label for="asi-feat">A feat instead (optional rule)</label></div>
            </fieldset>
            ${featPicker}
            ${f.asiMode === 'plus2' ? select('asiA', 'Ability to raise by 2', 18) : ''}
            ${f.asiMode === 'split' ? select('asiA', 'First ability (+1)', 19) + select('asiB', 'Second ability (+1)', 19) : ''}
            ${preview ? `<ul class="plain-list">${preview}</ul>` : ''}
            ${hpNote}`;
        },
        validate({ fields: f }) {
          if (!f.asiMode) return { message: 'Choose +2 to one ability, +1 to two, or a feat.', field: 'asi-plus2' };
          if (f.asiMode === 'feat') {
            const x = featOptions().find((o) => o.name === f.featName);
            if (!x) return { message: 'Choose a feat.', field: 'featName' };
            if (x.why) return { message: `${x.name}: ${x.why}.`, field: 'featName' };
            return null;
          }
          if (!f.asiA) return { message: f.asiMode === 'plus2' ? 'Choose the ability to raise by 2.' : 'Choose the first ability.', field: 'asiA' };
          if (f.asiMode === 'split' && !f.asiB) return { message: 'Choose the second ability.', field: 'asiB' };
          if (f.asiMode === 'split' && f.asiA === f.asiB) return { message: 'Choose two different abilities.', field: 'asiB' };
          const cap = f.asiMode === 'plus2' ? 18 : 19;
          const over = [f.asiA, f.asiMode === 'split' ? f.asiB : null].find((k) => k && raw.abilityScores[k] > cap);
          if (over) return { message: `${abilityName(over)} can't go above 20.`, field: 'asiA' };
          return null;
        },
      }] : []),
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
        render() {
          if (!newFeatures) {
            return `<p class="callout">${WASD.icon('warning')} This app has no ${WASD.esc(cls)} level ${newLevel} feature data yet,
              so no features are added. You can still finish leveling up.</p>`;
          }
          const subLine = gainsSubclass
            ? `<p class="callout">${WASD.esc(sub.title)}: <strong>${WASD.esc(sub.name)}</strong>. It is the only ${WASD.esc(sub.title.toLowerCase())} in the free rules (SRD), so it is chosen for you.</p>`
            : '';
          const asiLine = asiHere ? '<p>Plus the Ability Score Improvement you chose.</p>' : '';
          if (!newFeatures.length) return `${subLine}<p>No new features at ${WASD.esc(cls)} level ${newLevel}.</p>${asiLine}`;
          return `${subLine}<p>At ${WASD.esc(cls)} level ${newLevel}, ${WASD.esc(name)} gains:</p>
            <ul class="plain-list plain-list--spaced">${newFeatures.map((x) =>
              `<li><strong>${WASD.esc(x.name)}</strong> <span class="muted">(${WASD.esc(x.source)})</span><br>${WASD.esc(x.summary)}</li>`).join('')}</ul>${asiLine}`;
        },
      },
      choiceStep,
      ...spellSteps,
      {
        title: 'Review',
        render({ fields: f }) {
          const g = total(f);
          const hp = raw.combat.hp;
          const after = afterFor(f);
          const changes = differences(before, after);
          const how = { average: 'average', roll: `rolled ${f.hpRolled}`, manual: `rolled ${f.hpManual}` }[f.hpMethod]
            + (conBoost(f) ? `, +${conBoost(f)} from higher Constitution` : '');
          const bonus = asiBonus(f);
          const asiText = f.asiMode === 'feat' ? `Feat: ${f.featName}` : Object.keys(bonus).map((k) => `${abilityName(k)} +${bonus[k]}`).join(', ');
          return `
            <dl class="pair-list review-list">
              <div><dt>Level</dt><dd>${level} → <strong>${newLevel}</strong></dd></div>
              <div><dt>Max HP</dt><dd>${hp.max} → <strong>${hp.max + g}</strong> (gain ${g}, ${how} ${conText})</dd></div>
              <div><dt>Current HP</dt><dd>${hp.current} → <strong>${Math.min(hp.max + g, hp.current + g)}</strong></dd></div>
              <div><dt>Proficiency bonus</dt><dd>${signed(before.proficiencyBonus)} → <strong>${signed(after.proficiencyBonus)}</strong></dd></div>
              ${asiHere ? `<div><dt>Ability Score Improvement</dt><dd>${WASD.esc(asiText)}</dd></div>` : ''}
              ${gainsSubclass ? `<div><dt>${WASD.esc(sub.title)}</dt><dd>${WASD.esc(sub.name)}</dd></div>` : ''}
              ${choiceStep.gained(f).length ? `<div><dt>Choices</dt><dd>${WASD.esc(choiceNames(f))}</dd></div>` : ''}
              ${gainsSpells({ fields: f }) ? `<div><dt>New spells</dt><dd>${WASD.esc(newSpellNames(f).join(', ') || 'none chosen')}</dd></div>` : ''}
              <div><dt>Other values changed</dt><dd>${Math.max(0, changes.length - (before.proficiencyBonus === after.proficiencyBonus ? 0 : 1))}</dd></div>
              <div><dt>New features</dt><dd>${newFeatures ? WASD.esc(newFeatures.map((x) => x.name).join(', ')) : 'none (no data)'}</dd></div>
            </dl>
            <p class="hint">Nothing is saved until you choose “Confirm level up”. Use Back to change your choices.
              Level ${level} is kept in Level history on the Identity card, so you can go back to it.</p>`;
        },
      },
    ];

    WASD.wizard.open({
      title: `Level Up: ${name}, ${cls} ${level} → ${newLevel}`,
      finishLabel: 'Confirm level up',
      opener: btn,
      steps,
      initial: { ...P.currentPicks(before), ...WASD.choiceUI.initialFields(before) },
      onFinish({ fields: f }) {
        const g = total(f);
        const bonus = asiBonus(f);
        // Keep the level being left in the character's Level history (Identity card), so it can be restored.
        WASD.saveSnapshot();
        WASD.updateCharacter((r) => {
          r.identity.level = newLevel;
          if (gainsSubclass) r.identity.subclass = sub.name;
          Object.keys(bonus).forEach((k) => { r.abilityScores[k] += bonus[k]; });
          if (asiHere && f.asiMode === 'feat' && WASD.FEATS[f.featName]) {
            r.feats = r.feats || [];
            r.feats.push({ name: f.featName, source: `Feat (level ${newLevel})`, summary: WASD.FEATS[f.featName].summary });
          }
          WASD.choiceUI.applyAll(r, f);
          r.combat.hp.max += g;
          if (gainsSpells({ fields: f })) {
            const kind = spellRules({ fields: f }).kind;
            P.apply(r, f, kind, classInfo.casting.ability);
          }
          const wasDown = r.combat.hp.current === 0;
          r.combat.hp.current = Math.min(r.combat.hp.max, r.combat.hp.current + g);
          // Gaining hit points at 0 HP ends dying, like any healing: death saves reset.
          if (wasDown && r.combat.hp.current > 0) r.combat.deathSaves = { successes: 0, failures: 0 };
          (newFeatures || []).forEach((feat) => {
            r.features.push({ name: feat.name, source: feat.source, summary: feat.summary });
          });
        });
        const hp = WASD.raw.combat.hp;
        const subText = gainsSubclass ? ` ${sub.title}: ${sub.name}.` : '';
        const asiText = f.asiMode === 'feat' && asiHere ? ` New feat: ${f.featName}.`
          : Object.keys(bonus).length ? ` ${Object.keys(bonus).map((k) => `${abilityName(k)} +${bonus[k]}`).join(', ')}.` : '';
        WASD.announce(`${name} is now level ${newLevel}.${subText}${asiText} Max HP ${hp.max}. Proficiency bonus ${signed(WASD.character.proficiencyBonus)}.`);
      },
      onCancel() {
        WASD.announce('Level up cancelled. Nothing changed.');
      },
    });
  }

  btn.addEventListener('click', open);
  WASD.levelUp = { open, differences };
})(window.WASD);
