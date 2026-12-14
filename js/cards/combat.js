/*
 * COMBAT CARD: AC, HP (damage / heal / temp / undo), death saves, rests,
 * initiative, speed, proficiency, attacks, conditions.
 * OWNER: Person B
 *
 * This is the most-used card at the table (test task 1: "What's your AC?").
 * Armor Class is the FIRST value in both the summary and the body, so it is
 * seen first AND announced first by screen readers.
 *
 * When the card has room (a wide hub card or the Combat page) it shows two
 * columns: HP and rests on the left, attacks and conditions on the right.
 * On narrow screens it is one column in the same order.
 *
 * Every control has a stable id so keyboard focus survives the redraw that
 * follows each change (see WASD.refresh in app.js). Every change is announced
 * with WASD.announce (a polite live region).
 *
 * Rules (SRD 5.1, 2014): death saving throws, instant death from massive
 * damage, short rests (spend hit dice), long rests, conditions, exhaustion.
 */
(function (WASD) {
  'use strict';

  // Things typed into the card that must survive a redraw.
  // crit: the "Critical hit" toggle. When on, Roll damage rolls the damage dice twice.
  const ui = { amount: '1', temp: '0', error: '', tempError: '', crit: false };
  // WASD.lastRoll: { title, lines: [...], total, note } shown under "Last roll". Setting it also keeps it in the roll
  // history (newest first, ROLL_HISTORY at most), shown under "Earlier rolls" (players asked to look back over a fight).
  // Setting null (a new character) clears both.
  const ROLL_HISTORY = 10;
  const rolls = [];
  Object.defineProperty(WASD, 'lastRoll', {
    configurable: true,
    get: () => rolls[0] || null,
    set: (roll) => {
      if (!roll) { rolls.length = 0; return; }
      rolls.unshift(roll);
      rolls.length = Math.min(rolls.length, ROLL_HISTORY);
      // The long history behind the Roll button has every roll (js/core/roll-log.js).
      WASD.rollLog.add({ title: roll.title, total: roll.total, detail: [...roll.lines.map((l) => String(l).replace(/\.$/, '')), roll.note].filter(Boolean).join('; ') });
    },
  });
  WASD.rollHistory = () => rolls.slice(); // newest first

  // Undo for HP changes: snapshots of HP, death saves and hit dice, newest last.
  const undo = [];
  const UNDO_LIMIT = 20;

  // A new or reset character starts with a clean card: no old errors, rolls, typed amounts or undo history.
  document.addEventListener('wasd:character-replaced', () => {
    Object.assign(ui, { amount: '1', temp: '0', error: '', tempError: '', crit: false });
    WASD.lastRoll = null;
    undo.length = 0;
  });

  const signed = (n) => WASD.signed(n);
  const whole = (text) => (/^\d+$/.test(String(text).trim()) ? Number(String(text).trim()) : null);
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  const hitDice = (n) => `${n} hit ${n === 1 ? 'die' : 'dice'}`;

  /** Saved death saves, with defaults for characters saved before death saves existed. */
  const saves = (raw) => {
    raw.combat.deathSaves = raw.combat.deathSaves || { successes: 0, failures: 0 };
    return raw.combat.deathSaves;
  };
  const resetSaves = (raw) => { raw.combat.deathSaves = { successes: 0, failures: 0 }; };

  /** The sheet's hit points. Its maximum counts feats and items; the saved one (raw) is what the levels gave. */
  const hpNow = () => WASD.character.combat.hp;

  /** Remember the HP state before a change, so "Undo" can put it back. */
  function remember(label) {
    const c = WASD.raw.combat;
    undo.push({
      label,
      hp: { ...c.hp },
      deathSaves: { ...(c.deathSaves || { successes: 0, failures: 0 }) },
      hitDiceUsed: c.hitDiceUsed || 0,
      hitDiceOther: c.hitDiceOther && { ...c.hitDiceOther },
      wildshape: c.wildshape && { ...c.wildshape }, // the form and its hit points; `uses` is added when a form is taken (js/play/wild-shape.js)
      form: c.form && { ...c.form }, // a pack feat's form (js/play/transform.js)
    });
    if (undo.length > UNDO_LIMIT) undo.shift();
    return undo[undo.length - 1];
  }

  /** Heal yourself from a power (js/play/powers.js): can be undone like any healing. Returns the HP gained. */
  function healSelf(n, label) {
    const before = hpNow().current;
    remember(label);
    WASD.updateCharacter((raw) => {
      if (raw.combat.wildshape) { raw.combat.wildshape.hp = Math.min(hpNow().max, before + n); return; } // the beast's hit points
      if (raw.combat.hp.current === 0 && n > 0) resetSaves(raw);
      raw.combat.hp.current = Math.min(hpNow().max, raw.combat.hp.current + n);
    });
    return hpNow().current - before;
  }
  function setTemp(n, label) {
    remember(label);
    WASD.updateCharacter((raw) => { raw.combat.hp.temp = Math.max(raw.combat.hp.temp, n); }); // temporary HP don't add up
  }
  /** Show a result under "Last roll" and read it out. */
  function showRoll(roll, said) { WASD.lastRoll = { note: '', total: '', ...roll }; WASD.refresh(); WASD.announce(said); }
  WASD.combat = { remember, healSelf, setTemp, showRoll, setCondition, setCustom, isCrit: () => ui.crit, setUsed: (raw, id, n) => { raw.combat.resourcesUsed = { ...(raw.combat.resourcesUsed || {}), [id]: n }; } };

  // ---------- HP ----------

  /** kind: 'damage' | 'heal'. amountText comes from the input (or '1' for the quick buttons). */
  function changeHp(kind, amountText) {
    const n = whole(amountText);
    if (n === null || n < 1 || n > 999) {
      ui.error = 'Enter a whole number from 1 to 999.';
      WASD.refresh();
      const input = document.getElementById('hp-amount');
      if (input) input.focus();
      WASD.announce(ui.error);
      return;
    }
    ui.error = '';

    const name = WASD.raw.identity.name;
    const before = { ...hpNow() };
    // In Wild Shape hpNow is the beast's; damage past its last hit point goes on to the character's own (before.own).
    const form = WASD.character.combat.wildshape;
    const max = form && kind === 'damage' ? before.own.max : before.max;
    let formEnds = '';
    let absorbed = 0;
    let deathNote = '';

    if (kind === 'heal' && before.current >= max) {
      WASD.refresh();
      WASD.announce(`${name} is already at full HP, ${max} of ${max}.`);
      return;
    }

    remember(kind === 'damage' ? `${n} damage` : `heal ${n}`);
    WASD.updateCharacter((raw) => {
      const hp = raw.combat.hp;
      if (kind === 'damage') {
        // Temporary HP soaks up damage first.
        absorbed = Math.min(hp.temp, n);
        hp.temp -= absorbed;
        let rest = n - absorbed;
        if (form && rest > 0) {
          const left = before.current - rest;
          if (left > 0) { raw.combat.wildshape.hp = left; return; }
          rest = -left;
          delete raw.combat.wildshape;
          formEnds = ` The ${form.name.toLowerCase()} form drops to 0 HP: ${name} is back in normal form.${rest ? ` ${rest} damage carries over.` : ''}`;
        }
        if (rest > 0 && before.current === 0) {
          // Damage at 0 HP: a failed death save, or instant death if it is at least the HP maximum.
          const ds = saves(raw);
          ds.successes = 0; // a stable creature that takes damage is no longer stable
          if (rest >= max) { ds.failures = 3; deathNote = ' The damage is at least the hit point maximum: instant death.'; }
          else { ds.failures = Math.min(3, ds.failures + 1); deathNote = ` Damage at 0 HP counts as a failed death save (${ds.failures} of 3). A critical hit counts as two: mark one more.`; }
        } else if (rest > 0 && rest - hp.current >= max) {
          // Massive damage: the damage left over after reaching 0 is at least the HP maximum.
          saves(raw).failures = 3;
          deathNote = ' The damage left over after 0 HP is at least the hit point maximum: instant death.';
        }
        hp.current = Math.max(0, hp.current - rest);
      } else if (form) {
        raw.combat.wildshape.hp = Math.min(max, before.current + n);
      } else {
        hp.current = Math.min(max, hp.current + n);
        if (before.current === 0) resetSaves(raw); // regaining any HP resets death saves
      }
    });

    const hp = hpNow();
    // Concentration: damage calls for a Constitution save; 0 hit points ends it.
    let concNote = '';
    const conc = WASD.raw.spellcasting && WASD.raw.spellcasting.concentrating;
    if (kind === 'damage' && conc) {
      if (hp.current === 0) {
        WASD.updateCharacter((raw) => { raw.spellcasting.concentrating = null; });
        concNote = ` Concentration on ${conc} ends.`;
      } else {
        concNote = ` To keep concentrating on ${conc}, make a Constitution saving throw, DC ${Math.max(10, Math.floor(n / 2))}.`;
      }
    }
    // Falling unconscious ends a rage, unless a feature may still keep you up (js/play/powers.js).
    const rageNote = kind === 'damage' && hp.current === 0 && before.current > 0 ? WASD.powers.onDown(undo[undo.length - 1]) : '';
    let msg;
    if (kind === 'damage') {
      msg = `${name} took ${n} damage.`;
      if (absorbed) msg += ` ${absorbed} absorbed by temporary HP.`;
      msg += formEnds;
      msg += hp.current === 0 ? ` ${name} is down at 0 HP.` : ` HP ${hp.current} of ${hp.max}.`;
      msg += deathNote + concNote + rageNote;
    } else {
      msg = before.current === 0
        ? `${name} healed ${hp.current - before.current} and is back up. HP ${hp.current} of ${hp.max}.`
        : `${name} healed ${hp.current - before.current}. HP ${hp.current} of ${hp.max}.`;
    }
    WASD.announce(msg);
  }

  WASD.actions['hp-damage'] = () => {
    const el = document.getElementById('hp-amount');
    ui.amount = el ? el.value : ui.amount;
    changeHp('damage', ui.amount);
  };
  WASD.actions['hp-heal'] = () => {
    const el = document.getElementById('hp-amount');
    ui.amount = el ? el.value : ui.amount;
    changeHp('heal', ui.amount);
  };
  WASD.actions['hp-minus'] = () => changeHp('damage', '1');
  WASD.actions['hp-plus'] = () => changeHp('heal', '1');
  WASD.inputs['hp-amount'] = (el) => { ui.amount = el.value; };

  // ---------- Companions (from a pack): their own hit points, damage and healing ----------
  // ui.comp[id]: { amount, error } for each companion's form. The damage taken is saved: raw.combat.companions[id].lost.
  ui.comp = {};
  const compUi = (id) => (ui.comp[id] = ui.comp[id] || { amount: '1', error: '' });
  const companionOf = (id) => (WASD.character.companions || []).find((m) => m.id === id);
  function changeCompanion(kind, id) {
    const m = companionOf(id);
    if (!m) return;
    const u = compUi(id);
    const el = document.getElementById(`comp-amount-${id}`);
    if (el) u.amount = el.value;
    const n = whole(u.amount);
    if (n === null || n < 1 || n > 999) {
      u.error = 'Enter a whole number from 1 to 999.';
      WASD.refresh();
      const input = document.getElementById(`comp-amount-${id}`);
      if (input) input.focus();
      WASD.announce(`${m.name}: ${u.error}`);
      return;
    }
    u.error = '';
    const { current, max } = m.hp;
    if (kind === 'heal' && current >= max) { WASD.refresh(); WASD.announce(`${m.name} is already at full HP, ${max} of ${max}.`); return; }
    const now = kind === 'damage' ? Math.max(0, current - n) : Math.min(max, current + n);
    WASD.updateCharacter((raw) => {
      const all = raw.combat.companions = raw.combat.companions || {};
      if (now === max) delete all[id]; else all[id] = { lost: max - now };
    });
    WASD.announce(kind === 'damage'
      ? `${m.name} takes ${n} damage: ${now} of ${max} HP.${now === 0 ? ` ${m.name} drops to 0 hit points.` : ''}`
      : `${m.name} heals ${now - current}: ${now} of ${max} HP.`);
  }
  WASD.actions['comp-damage'] = (el) => changeCompanion('damage', el.dataset.comp);
  WASD.actions['comp-heal'] = (el) => changeCompanion('heal', el.dataset.comp);
  WASD.inputs['comp-amount'] = (el) => { compUi(el.dataset.comp).amount = el.value; };

  /** Each companion: a small stat block with its own hit points, and its attacks rolled like yours. */
  function companionsHTML(ch, h) {
    const list = ch.companions || [];
    if (!list.length) return '';
    const { esc, signed } = WASD;
    const h2 = h === 'h2' ? 'h3' : 'h4';
    const words = { str: 'Str', dex: 'Dex', con: 'Con', int: 'Int', wis: 'Wis', cha: 'Cha' };
    const one = (m) => {
      const u = compUi(m.id);
      const attacks = m.attacks.map((a) => `
          <li class="attack">
            <div class="attack__info">
              <strong>${esc(a.name)}</strong>${a.range || a.note ? ` <span class="muted">(${esc([a.range, a.note].filter(Boolean).join(' · '))})</span>` : ''}
              <div class="attack__stats">${a.toHit === null ? '' : `<span class="attack__stat">To hit <strong>${signed(a.toHit)}</strong></span>`}
                <span class="attack__stat">Damage <strong>${esc(WASD.rules.formatDamage(a.damage))}</strong></span></div>
            </div>
            <div class="attack__buttons">${a.toHit === null ? '' : `
              <button type="button" class="btn btn--small" id="roll-hit-${a.id}" data-action="roll-hit" data-attack="${a.id}" aria-label="Roll to hit with ${esc(a.name)}">Roll to hit</button>`}
              <button type="button" class="btn btn--small" id="roll-dmg-${a.id}" data-action="roll-damage" data-attack="${a.id}" aria-label="Roll damage for ${esc(a.name)}">Roll damage</button>
            </div>
          </li>`).join('');
      const line = (label, items) => (items.length ? `<p class="companion__line"><strong>${label}:</strong> ${esc(items.join(', '))}</p>` : '');
      const down = m.hp.current === 0;
      return `
        <section class="companion" aria-labelledby="comp-name-${m.id}">
          <${h2} id="comp-name-${m.id}">${esc(m.name)}</${h2}>
          <p class="muted">${esc([m.kind, m.source].filter(Boolean).join(' · '))}</p>
          <dl class="stat-list stat-list--three">
            <div class="stat"><dt>Armor Class</dt><dd>${m.ac}</dd></div>
            <div class="stat"><dt>Hit Points</dt><dd>${m.hp.current}<span aria-hidden="true"> / </span><span class="visually-hidden"> of </span>${m.hp.max}</dd></div>
            <div class="stat"><dt>Speed</dt><dd class="companion__speed">${esc(m.speed || '—')}</dd></div>
          </dl>
          ${down ? `<p class="hp-state hp-state--down">${WASD.icon('warning')}<span><strong>0 hit points.</strong> ${esc(m.name)} is down.</span></p>` : ''}
          <div class="hp-form">
            <label for="comp-amount-${m.id}">Amount<span class="visually-hidden"> for ${esc(m.name)}</span></label>
            <input id="comp-amount-${m.id}" class="input" type="number" inputmode="numeric" min="1" max="999" step="1" value="${esc(u.amount)}"
                   data-input="comp-amount" data-comp="${m.id}"${u.error ? ` aria-invalid="true" aria-describedby="comp-error-${m.id}"` : ''}>
            <div class="hp-form__buttons">
              <button type="button" class="btn" id="comp-damage-${m.id}" data-action="comp-damage" data-comp="${m.id}" aria-label="Damage ${esc(m.name)}">Damage</button>
              <button type="button" class="btn" id="comp-heal-${m.id}" data-action="comp-heal" data-comp="${m.id}" aria-label="Heal ${esc(m.name)}">Heal</button>
            </div>
          </div>
          ${u.error ? `<p class="field-error" id="comp-error-${m.id}">${WASD.icon('warning')} ${esc(u.error)}</p>` : ''}
          ${line('Abilities', m.scores.map((x) => `${words[x.key]} ${x.score} (${signed(x.mod)})`))}
          ${line('Saving throws', m.saves.map((x) => `${words[x.key]} ${signed(x.mod)}`))}
          ${line('Skills', m.skills.map((x) => `${x.name} ${signed(x.mod)}`))}
          ${attacks ? `<ul class="attack-list" aria-label="Attacks of ${esc(m.name)}">${attacks}</ul>` : ''}
          ${m.traits.length ? `<ul class="plain-list companion__traits">${m.traits.map((t) => `<li><strong>${esc(t.name)}.</strong> ${esc(t.text)}</li>`).join('')}</ul>` : ''}
        </section>`;
    };
    return `<${h}>${list.length === 1 ? 'Companion' : 'Companions'}</${h}>
      <p class="hint">Its hit points are kept for you; a long rest brings it back to full. Its attack rolls use the roll mode above, not your conditions.</p>
      ${list.map(one).join('')}`;
  }

  WASD.inputs['temp-hp'] = (el) => { ui.temp = el.value; };
  WASD.actions['temp-set'] = () => {
    const el = document.getElementById('temp-hp');
    ui.temp = el ? el.value : ui.temp;
    const n = whole(ui.temp);
    if (n === null || n > 999) {
      ui.tempError = 'Enter a whole number from 0 to 999.';
      WASD.refresh();
      const input = document.getElementById('temp-hp');
      if (input) input.focus();
      WASD.announce(ui.tempError);
      return;
    }
    ui.tempError = '';
    remember(`temporary HP ${n}`);
    WASD.updateCharacter((raw) => { raw.combat.hp.temp = n; });
    WASD.announce(`Temporary HP set to ${n}.`);
  };

  WASD.actions['hp-undo'] = () => {
    const last = undo.pop();
    if (!last) { WASD.announce('Nothing to undo.'); return; }
    WASD.updateCharacter((raw) => {
      // Only current and temporary HP go back: the maximum may have changed since (Level Up, Change subclass).
      raw.combat.hp = { ...last.hp, max: raw.combat.hp.max };
      raw.combat.deathSaves = { ...last.deathSaves };
      if (last.wildshape) raw.combat.wildshape = { ...last.wildshape }; else delete raw.combat.wildshape;
      if (last.form) raw.combat.form = { ...last.form }; else delete raw.combat.form;
      if (last.uses !== undefined) WASD.combat.setUsed(raw, 'wildshape', last.uses); // a form taken by mistake: its use comes back
      raw.combat.hitDiceUsed = last.hitDiceUsed;
      if (last.hitDiceOther) raw.combat.hitDiceOther = { ...last.hitDiceOther }; else delete raw.combat.hitDiceOther;
      if (last.before) { raw.combat.active = last.before.active; raw.combat.exhaustion = last.before.exhaustion; } // the rage this damage ended
    });
    const hp = hpNow();
    WASD.announce(`Undid ${last.label}. HP ${hp.current} of ${hp.max}${hp.temp ? `, ${hp.temp} temporary` : ''}.`);
  };

  // ---------- Death saving throws (only at 0 HP) ----------

  const deathState = (ds) => (ds.failures >= 3 ? 'dead' : ds.successes >= 3 ? 'stable' : 'dying');

  /** Add successes or failures, then say where things stand. */
  function markSave(successes, failures, rolled, rollText) {
    const name = WASD.raw.identity.name;
    remember(rolled ? `death save roll ${rolled}` : (successes ? 'a death save success' : 'a death save failure'));
    WASD.updateCharacter((raw) => {
      const ds = saves(raw);
      ds.successes = Math.min(3, ds.successes + successes);
      ds.failures = Math.min(3, ds.failures + failures);
    });
    const ds = WASD.raw.combat.deathSaves;
    const state = deathState(ds);
    let msg = rolled ? `Death save: rolled ${rollText}. ` : '';
    if (rolled === 1) msg += 'A natural 1 counts as two failures. ';
    msg += state === 'dead' ? `Third failure: ${name} dies.`
      : state === 'stable' ? `Third success: ${name} is stable, unconscious at 0 HP.`
      : `${ds.successes} ${ds.successes === 1 ? 'success' : 'successes'}, ${plural(ds.failures, 'failure')}.`;
    WASD.announce(msg);
  }

  WASD.actions['death-roll'] = () => {
    // A death save is a saving throw: exhaustion 3 gives disadvantage on it.
    const d = WASD.d20(WASD.character.combat.deathSaveEffects);
    const r = d.roll;
    WASD.rollLog.add({ title: 'Death save', total: r === 20 ? `${r}, back up with 1 hit point` : r === 1 ? `${r}, two failures` : r >= 10 ? `${r}, success` : `${r}, failure`, detail: `d20 rolled ${d.text}` });
    if (r === 20) {
      // A natural 20 on a death save: regain 1 hit point (and the saves reset).
      remember('death save roll 20');
      WASD.updateCharacter((raw) => { raw.combat.hp.current = 1; resetSaves(raw); });
      WASD.announce(`Death save: rolled ${d.text}. ${WASD.raw.identity.name} regains 1 hit point and is back up. HP 1 of ${hpNow().max}.`);
      return;
    }
    if (r === 1) markSave(0, 2, r, d.text);
    else if (r >= 10) markSave(1, 0, r, d.text);
    else markSave(0, 1, r, d.text);
  };
  WASD.actions['death-success'] = () => markSave(1, 0);
  WASD.actions['death-failure'] = () => markSave(0, 1);

  // ---------- Rests ----------

  /** Change how many Hit Dice of one size are spent. Sizes other than the starting class's are kept apart. */
  function setHitDice(raw, die, used) {
    const c = raw.combat;
    if (die === c.hitDie) c.hitDiceUsed = used;
    else c.hitDiceOther = { ...(c.hitDiceOther || {}), [die]: used };
  }

  WASD.actions['spend-hit-die'] = (el) => {
    const ch = WASD.character;
    const c = ch.combat;
    const several = c.hitDicePools.length > 1;
    const die = Number(el.dataset.die) || c.hitDie;
    const pool = c.hitDicePools.find((p) => p.die === die);
    if (c.wildshape) { WASD.announce('In Wild Shape your own hit dice have to wait. Press Turn back first.'); return; }
    if (c.hitDiceLeft <= 0) { WASD.announce('No hit dice left. A long rest gives some back.'); return; }
    if (pool.left <= 0) { WASD.announce(`No d${die} hit dice left. You can still spend another size.`); return; }
    if (c.hp.current >= c.hp.max) { WASD.announce(`${ch.identity.name} is already at full HP. No hit die spent.`); return; }
    const con = ch.abilities.find((a) => a.key === 'con').mod;
    const r = WASD.dice.roll(1, die)[0];
    const gain = Math.max(0, r + con); // a negative total heals nothing
    WASD.rollLog.add({ title: 'Hit die', total: `${gain} hit points`, detail: `d${die} rolled ${r}, ${signed(con)} Constitution` });
    remember('spending a hit die');
    WASD.updateCharacter((raw) => {
      setHitDice(raw, die, pool.used + 1);
      if (raw.combat.hp.current === 0 && gain > 0) resetSaves(raw);
      raw.combat.hp.current = Math.min(c.hp.max, raw.combat.hp.current + gain);
    });
    const after = WASD.character.combat;
    WASD.announce(`${several ? `d${die} hit die` : 'Hit die'}: rolled ${r}, ${signed(con)} Constitution, regain ${gain} HP. HP ${after.hp.current} of ${after.hp.max}. ${several ? `${after.hitDicePools.map((p) => `${p.left} d${p.die}`).join(' and ')} hit dice` : hitDice(after.hitDiceLeft)} left.`);
  };

  // Short rest: Warlock pact slots come back. Hit dice are spent with "Spend a hit die".
  // ---------- Resources (Rage, Ki points, Second Wind...) ----------
  // Uses: Use / Regain one. Pools (Ki, Sorcery points, Lay on Hands): spend or regain an amount.
  const resUi = {}; // typed amounts per pool, kept across redraws
  document.addEventListener('wasd:character-replaced', () => { Object.keys(resUi).forEach((k) => delete resUi[k]); });
  const findRes = (id) => WASD.character.combat.resources.find((x) => x.id === id);
  function changeResource(id, delta) {
    const res = findRes(id);
    if (!res) return;
    if (delta > 0 && res.left < delta) {
      const back = res.recharge === 'none' ? (res.item ? 'Use Regain when its charges come back.' : 'It doesn’t come back with a rest.') : `${res.recharge === 'short' ? 'A short or long rest' : 'A long rest'} brings ${res.item ? 'them' : 'it'} back.`;
      WASD.announce(res.left ? `Only ${res.left} left for ${res.name}.` : `No ${res.item ? `charges left in ${res.name}` : `${res.name} left`}. ${back}`);
      return;
    }
    if (delta <= 0 && res.used <= 0) { WASD.announce(`${res.name} is already full.`); return; }
    WASD.updateCharacter((raw) => {
      raw.combat.resourcesUsed = raw.combat.resourcesUsed || {};
      raw.combat.resourcesUsed[id] = res.used + delta;
    });
    const after = findRes(id);
    const what = res.item ? `${res.name}: ${delta > 0 ? 'spent' : 'regained'} ${plural(Math.abs(delta), 'charge')}` : res.pool ? `${delta > 0 ? 'Spent' : 'Regained'} ${Math.abs(delta)} ${res.unit || ''} ${res.name}`.replace(/\s+/g, ' ')
      : `${delta > 0 ? 'Used' : 'Regained'} ${res.name}`;
    WASD.announce(`${what}. ${after.left} of ${after.max} left.`);
  }
  const amountOf = (id) => {
    const el = document.getElementById(`res-amount-${id}`);
    const v = whole(el ? el.value : resUi[id] || '1');
    return v && v > 0 ? v : null;
  };
  WASD.inputs['res-amount'] = (el) => { resUi[el.dataset.res] = el.value; };
  // Some resources do something when used (Second Wind heals, Rage starts a rage): see js/play/powers.js.
  WASD.actions['res-use'] = (el) => { if (!WASD.powers.runFor(el.dataset.res, el)) changeResource(el.dataset.res, 1); };
  WASD.actions['res-regain'] = (el) => changeResource(el.dataset.res, -1);
  // Use again: some counters, once spent, can be used again by spending a spell slot or a use of another counter.
  // The counter stays spent; the slot (the lowest one that is high enough) or the other counter pays for it.
  const againReady = (x) => !x.left && (x.again.counter
    ? WASD.character.combat.resources.some((y) => y.name.toLowerCase() === x.again.counter.toLowerCase() && (y.unlimited || y.left))
    : ((WASD.character.spellcasting || {}).slots || []).some((s) => s.level >= x.again.slot && s.total > s.used));
  WASD.actions['res-again'] = (el) => {
    const res = findRes(el.dataset.res);
    if (!res || !res.again) return;
    const how = WASD.rules.againWords(res.again);
    if (res.left) { WASD.announce(`${res.name} isn’t spent yet. Use it first; Use again spends ${how} once it is.`); return; }
    if (res.again.counter) {
      const other = WASD.character.combat.resources.find((x) => x.name.toLowerCase() === res.again.counter.toLowerCase());
      if (!other) { WASD.announce(`You don’t have ${res.again.counter} to spend.`); return; }
      if (!other.unlimited && !other.left) { WASD.announce(`No ${other.name} left to spend.`); return; }
      if (!other.unlimited) {
        WASD.updateCharacter((raw) => {
          raw.combat.resourcesUsed = raw.combat.resourcesUsed || {};
          raw.combat.resourcesUsed[other.id] = other.used + 1;
        });
      }
      const after = findRes(other.id);
      WASD.announce(`Used ${res.name} again, spending a use of ${other.name}.${other.unlimited ? '' : ` ${after.left} of ${after.max} ${other.name} left.`}`);
      return;
    }
    const slot = ((WASD.character.spellcasting || {}).slots || []).filter((s) => s.level >= res.again.slot && s.total > s.used).sort((a, b) => a.level - b.level)[0];
    if (!slot) { WASD.announce(`No ${res.again.slot > 1 ? `spell slots of level ${res.again.slot} or higher` : 'spell slots'} left. A long rest restores them.`); return; }
    WASD.updateCharacter((raw) => { WASD.spellSlots.rawSlot(raw, slot.key).used = slot.used + 1; });
    const after = WASD.spellSlots.shown(slot.key);
    WASD.announce(`Used ${res.name} again, spending a ${WASD.spellSlots.slotName(slot)}. ${after.total - after.used} of ${after.total} ${WASD.spellSlots.slotName(slot)}s left.`);
  };
  WASD.actions['res-spend'] = (el) => {
    const n = amountOf(el.dataset.res);
    if (!n) { WASD.announce('Enter a whole number of 1 or more.'); return; }
    changeResource(el.dataset.res, n);
  };
  WASD.actions['res-restore'] = (el) => {
    const n = amountOf(el.dataset.res);
    if (!n) { WASD.announce('Enter a whole number of 1 or more.'); return; }
    changeResource(el.dataset.res, -Math.min(n, findRes(el.dataset.res).used));
  };
  /** Refill resources after a rest (inside updateCharacter); returns the names that came back. */
  function refillResources(raw, kind) {
    const list = WASD.character.combat.resources.filter((x) => x.recharge !== 'none' && (kind === 'long' || x.recharge === 'short'));
    const back = list.filter((x) => x.used > 0).map((x) => x.name);
    // Sorcerous Restoration (Sorcerer 20): 4 sorcery points on a short rest.
    const part = kind === 'short' ? WASD.character.combat.resources.filter((x) => x.shortRegain && x.used > 0 && x.recharge !== 'short' && (!x.shortIfEmpty || x.left === 0)) : [];
    // A long rest brings everything back, so it also clears uses of spells you no longer have.
    // (Items whose charges don't come back by themselves keep their count, also while they aren't equipped.)
    const saved = raw.combat.resourcesUsed || {};
    const stay = raw.equipment.items.filter((i) => i.charges && i.charges.recharge === 'none').map((i) => `item-${i.id}`).filter((id) => saved[id]);
    const used = kind === 'long' ? Object.fromEntries(stay.map((id) => [id, saved[id]])) : saved;
    list.forEach((x) => { delete used[x.id]; });
    // A long rest that sets a counter to a number, not to full (a pack's longRestTo: Power Surge resets to one).
    if (kind === 'long') WASD.character.combat.resources.filter((x) => typeof x.longRestTo === 'number' && x.max > x.longRestTo).forEach((x) => { used[x.id] = x.max - x.longRestTo; });
    delete used.relentlessrage; // Relentless Rage: the DC is 10 again
    part.forEach((x) => { used[x.id] = Math.max(0, x.used - x.shortRegain); back.push(`${Math.min(x.used, x.shortRegain)} ${x.name.toLowerCase()}`); });
    raw.combat.resourcesUsed = used;
    return back;
  }

  // Initiative rolled with real dice: type the d20, the app adds the bonus.
  WASD.actions['initiative-enter'] = (el) => {
    const bonus = WASD.character.combat.initiative;
    const read = (f) => { const n = whole(f.initiativeD20); return n >= 1 && n <= 20 ? n : null; };
    WASD.wizard.open({
      title: 'Initiative',
      finishLabel: 'Save initiative',
      opener: el,
      steps: [{
        title: 'Enter your roll',
        render: ({ fields: f }) => `
          <div class="field field--narrow">
            <label for="initiative-d20">Your d20 roll (1 to 20)</label>
            <input class="input" type="number" inputmode="numeric" min="1" max="20" step="1" id="initiative-d20" name="initiativeD20" value="${WASD.esc(f.initiativeD20 || '')}" aria-describedby="initiative-d20-hint">
          </div>
          <p class="hint" id="initiative-d20-hint">Type the number on the die. Your initiative bonus (${signed(bonus)}) is added for you. With advantage or disadvantage, type the die you keep.</p>`,
        validate: ({ fields: f }) => (read(f) ? null : { message: 'Enter a whole number from 1 to 20.', field: 'initiative-d20' }),
      }],
      onFinish({ fields: f }) {
        WASD.rollCheck('Initiative', bonus, { typed: read(f) });
        document.getElementById('roll-initiative').focus(); // "Enter a roll" is now Clear
      },
      onCancel() { WASD.announce('Initiative not changed.'); },
    });
  };
  // The initiative rolled for this fight (saved by WASD.showCheck). Rests clear it too.
  WASD.actions['initiative-clear'] = () => {
    WASD.updateCharacter((raw) => { delete raw.combat.initiativeRoll; });
    document.getElementById('roll-initiative').focus(); // the Clear button is gone
    WASD.announce('Initiative cleared.');
  };

  WASD.actions['short-rest'] = () => {
    const sc = WASD.character.spellcasting;
    const pact = sc && sc.slots.find((x) => x.pact);
    let back = [];
    let ended = '';
    let endedConds = [];
    WASD.updateCharacter((raw) => {
      if (pact && pact.used) WASD.spellSlots.rawSlot(raw, pact.key).used = 0;
      delete raw.combat.initiativeRoll; // the fight is over
      back = refillResources(raw, 'short');
      endedConds = endCustomOnRest(raw, 'short');
      ended = WASD.powers.endAll(raw); // rage and other 1-minute powers are over
    });
    const slots = pact ? (pact.used ? ' Pact Magic slots restored.' : ' Pact Magic slots were already full.') : '';
    WASD.announce(`Short rest finished.${slots}${back.length ? ` Back: ${back.join(', ')}.` : ''}${ended ? ` ${ended}` : ''}${endedConds.length ? ` Ended: ${WASD.listNames(endedConds)}.` : ''}`);
  };

  WASD.actions['long-rest'] = async (el) => {
    const ch = WASD.character;
    const name = ch.identity.name;
    if (ch.combat.hp.current === 0) {
      WASD.announce(`${name} has 0 HP. A character needs at least 1 hit point to benefit from a long rest.`);
      return;
    }
    const level = ch.identity.level;
    const regain = Math.max(1, Math.floor(level / 2));
    const ok = await WASD.confirm({
      opener: el,
      title: 'Take a long rest?',
      message: `At least 8 hours of rest. ${name} regains all hit points and up to ${regain} spent ${regain === 1 ? 'hit die' : 'hit dice'}, ${((ch.spellcasting || {}).slots || []).length ? 'all spell slots come back, ' : ''}temporary HP and death saves are cleared, ${(ch.companions || []).length ? 'companions are back to full HP, ' : ''}and exhaustion drops by 1 (with food and drink). HP undo history is cleared.`,
      confirmLabel: 'Long rest',
    });
    if (!ok) return;
    undo.length = 0; // cleared before the redraw, so Undo shows as unavailable
    let longEnded = [];
    WASD.updateCharacter((raw) => {
      const c = raw.combat;
      c.hp.current = (hpNow().own || hpNow()).max;
      delete c.wildshape; // back in normal form
      c.hp.temp = 0;
      // Half of all your Hit Dice come back, of any size: the largest first, which heal the most.
      let back = regain;
      ch.combat.hitDicePools.slice().sort((a, b) => b.die - a.die).forEach((p) => {
        const n = Math.min(back, p.used);
        back -= n;
        setHitDice(raw, p.die, p.used - n);
      });
      resetSaves(raw);
      WASD.powers.endAll(raw);
      c.exhaustion = Math.max(0, (c.exhaustion || 0) - 1);
      delete c.initiativeRoll;
      refillResources(raw, 'long');
      longEnded = endCustomOnRest(raw, 'long');
      delete c.companions; // companions are back to full hit points
      if (raw.spellcasting) (raw.spellcasting.slots || []).forEach((s) => { s.used = 0; delete s.extra; });
      if (raw.spellcasting && raw.spellcasting.pact) raw.spellcasting.pact.used = 0;
    });
    const c = WASD.character.combat;
    WASD.announce(`Long rest finished. HP ${c.hp.current} of ${c.hp.max}. ${c.hitDiceLeft} of ${level} hit dice left.${((WASD.character.spellcasting || {}).slots || []).length ? ' Spell slots restored.' : ''}${longEnded.length ? ` Ended: ${WASD.listNames(longEnded)}.` : ''}`);
  };

  // ---------- Conditions ----------

  WASD.actions['condition-toggle'] = (el) => setCondition(el.dataset.condition, el.checked);
  // Condensed conditions: active ones listed with Remove; add one from a dropdown + Add button
  // (adding on change would fire while arrowing through the list); the full checkbox grid is in
  // a "Show all conditions" disclosure that stays open across redraws.
  const condUi = { pick: '', allOpen: false };
  document.addEventListener('wasd:character-replaced', () => { condUi.pick = ''; });
  WASD.inputs['condition-pick'] = (el) => { condUi.pick = el.value; };
  document.addEventListener('toggle', (event) => {
    if (event.target.id === 'conditions-all') condUi.allOpen = event.target.open;
  }, true);
  function setCondition(id, on) {
    // Read the disclosure's state now: its toggle event may not have arrived yet.
    const all = document.getElementById('conditions-all');
    if (all) condUi.allOpen = all.open;
    const cond = WASD.rules.CONDITIONS.find((x) => x.id === id);
    WASD.updateCharacter((raw) => {
      const list = (raw.combat.conditions || []).filter((x) => x !== id);
      if (on) list.push(id);
      raw.combat.conditions = list;
    });
    const c = WASD.character.combat;
    if (on && id === 'unconscious' && c.wildshape) { WASD.wildShape.end('Unconscious: Wild Shape ends.'); return; }
    WASD.announce(`${cond.name} ${on ? 'on' : 'off'}.${on ? ` ${cond.summary}${cond.rolls ? ' Applied to your rolls.' : ''}` : ''}${c.speedNote ? ` Speed ${c.speed} feet.` : ''}`);
  }
  WASD.actions['condition-add'] = () => {
    const el = document.getElementById('condition-pick');
    const id = el ? el.value : condUi.pick;
    if (!id) { WASD.announce('Choose a condition to add first.'); if (el) el.focus(); return; }
    condUi.pick = '';
    if (id.startsWith('pack:')) setCustom(id.slice(5), true); else setCondition(id, true);
  };

  // ---------- The player's own conditions (content packs): levels, a countdown, ended by a rest ----------
  // Saved as raw.combat.customConditions [{ name, level, left }]; js/core/rules.js works out what they do.
  const customOf = (raw, name) => (raw.combat.customConditions || []).find((x) => x.name === name);
  const unitWord = (unit, n) => `${n} ${n === 1 ? unit.replace(/s$/, '') : unit}`;
  function setCustom(name, on) {
    const def = WASD.packs.conditionData(name);
    const all = document.getElementById('conditions-all');
    if (all) condUi.allOpen = all.open;
    WASD.updateCharacter((raw) => {
      const list = (raw.combat.customConditions || []).filter((x) => x.name !== name);
      if (on && def) list.push({ name: def.name, level: 1, ...(def.duration ? { left: def.duration.amount } : {}) });
      raw.combat.customConditions = list;
    });
    const c = (WASD.character.combat.customConditions || []).find((x) => x.name === name);
    WASD.announce(on && c ? `${c.name} on. ${c.summary}${c.effects ? ` Applied: ${c.effects}.` : ''}${c.left !== null ? ` ${unitWord(c.unit, c.left)} left.` : ''}` : `${name} off.`);
  }
  WASD.actions['ccond-toggle'] = (el) => setCustom(el.dataset.name, el.checked);
  WASD.actions['ccond-remove'] = (el) => {
    setCustom(el.dataset.name, false);
    const next = document.querySelector('[data-action="ccond-remove"], [data-action="condition-remove"]') || document.getElementById('condition-pick');
    if (next) next.focus();
  };
  // A level up or down (like exhaustion): its effects add up to that level.
  WASD.actions['ccond-level'] = (el) => {
    const step = Number(el.dataset.step);
    const before = (WASD.character.combat.customConditions || []).find((x) => x.name === el.dataset.name);
    if (!before) return;
    const level = Math.max(1, Math.min(before.maxLevel, before.level + step));
    if (level === before.level) { WASD.announce(`${before.name} is already level ${level}${step > 0 ? ', the highest' : ''}.`); return; }
    WASD.updateCharacter((raw) => { const x = customOf(raw, el.dataset.name); if (x) x.level = level; });
    const c = WASD.character.combat.customConditions.find((x) => x.name === el.dataset.name);
    WASD.announce(`${c.name} level ${c.level} of ${c.maxLevel}.${c.levelText ? ` ${c.levelText}` : ''}${c.effects ? ` Applied: ${c.effects}.` : ''}`);
  };
  // One round (minute, hour) passes: the countdown goes down; at 0 the condition ends.
  WASD.actions['ccond-tick'] = (el) => {
    const c = (WASD.character.combat.customConditions || []).find((x) => x.name === el.dataset.name);
    if (!c || c.left === null) return;
    const left = c.left - 1;
    if (left <= 0) {
      WASD.updateCharacter((raw) => { raw.combat.customConditions = (raw.combat.customConditions || []).filter((x) => x.name !== c.name); });
      WASD.announce(`${c.name} has ended.`);
      const next = document.getElementById('condition-pick'); if (next) next.focus();
      return;
    }
    WASD.updateCharacter((raw) => { const x = customOf(raw, c.name); if (x) x.left = left; });
    WASD.announce(`${c.name}: ${unitWord(c.unit, left)} left.`);
  };
  /** After a rest: the conditions that end with it go away. Returns their names. */
  function endCustomOnRest(raw, kind) {
    const ends = (WASD.character.combat.customConditions || []).filter((c) => c.ends === 'short' || (kind === 'long' && c.ends === 'long')).map((c) => c.name);
    if (ends.length) raw.combat.customConditions = (raw.combat.customConditions || []).filter((x) => !ends.includes(x.name));
    return ends;
  }
  WASD.actions['condition-remove'] = (el) => {
    setCondition(el.dataset.condition, false);
    // The Remove button is gone now: put focus somewhere sensible.
    const next = document.querySelector('[data-action="condition-remove"]') || document.getElementById('condition-pick');
    if (next) next.focus();
  };

  WASD.inputs.exhaustion = (el) => {
    const level = Number(el.value);
    WASD.updateCharacter((raw) => { raw.combat.exhaustion = level; });
    WASD.announce(level ? `Exhaustion level ${level}: ${WASD.rules.EXHAUSTION.slice(1, level + 1).join('; ')}.` : 'Exhaustion cleared.');
  };

  // ---------- Attack rolls: to-hit and damage are SEPARATE rolls ----------

  function findAttack(id) {
    return WASD.character.combat.attacks.find((a) => a.id === id) || (WASD.character.companions || []).flatMap((m) => m.attacks).find((a) => a.id === id);
  }

  WASD.actions['roll-hit'] = (el) => {
    const a = findAttack(el.dataset.attack);
    if (!a || a.toHit === null) return;
    // Ammunition (SRD 5.1): you need a piece to attack, and each attack uses one (rules.js finds the item).
    const ammo = a.ammo && a.ammo.id ? a.ammo : null;
    if (ammo && ammo.qty <= 0) {
      WASD.announce(`No ${ammo.name} left: ${a.name} needs ammunition to attack. Add more with Add one on the Equipment card, or choose other ammunition.`);
      return;
    }
    const dr = WASD.d20(a.effects, a.disadvantage, a.companion ? { noLuck: true } : null); // Advantage / Disadvantage, conditions, load (not a companion's)
    const r = dr.roll;
    const total = r + a.toHit;
    let note = '';
    // Each roll to hit sets the Critical hit toggle: on for a natural 20 (or 19 with the
    // Champion's Improved Critical), off otherwise.
    const critOn = (!a.companion && WASD.character.combat.critOn) || 20;
    ui.crit = r >= critOn;
    if (r === 20) note = 'Natural 20: critical hit. Critical hit is now on, so Roll damage rolls the damage dice twice.';
    else if (r >= critOn) note = `Natural ${r}: critical hit (your weapon attacks score a critical hit on ${critOn} or higher). Critical hit is now on, so Roll damage rolls the damage dice twice.`;
    else if (r === 1) note = 'Natural 1: automatic miss.';
    const used = ammo ? `Used 1 of your ${ammo.name}: ${ammo.qty - 1} left.` : '';
    WASD.lastRoll = {
      title: `${a.name}: roll to hit`,
      lines: [`d20 rolled ${dr.text}`, `Modifier ${signed(a.toHit)}`, ...(used ? [used] : [])],
      total: `${total} to hit`,
      note,
    };
    if (ammo) {
      WASD.updateCharacter((raw) => {
        const item = raw.equipment.items.find((i) => i.id === ammo.id);
        item.qty = Math.max(0, (Number(item.qty) || 0) - 1);
        item.spent = Math.max(0, Math.floor(Number(item.spent) || 0)) + 1; // half can be recovered after the battle
      });
    } else WASD.refresh();
    WASD.announce(`${a.name} to hit: rolled ${dr.text}, ${signed(a.toHit)}, total ${total}.${note ? ' ' + note : ''}${used ? ` ${used}` : ''}`);
  };

  // Which consumable a ranged weapon fires ('none': not counted). Kept on the weapon's attack.
  WASD.inputs['attack-ammo'] = (el) => {
    WASD.updateCharacter((raw) => { const at = raw.combat.attacks.find((x) => x.id === el.dataset.attack); if (at) at.ammo = el.value; });
    const a = findAttack(el.dataset.attack);
    WASD.announce(a && a.ammo && a.ammo.id ? `${a.name} uses ${a.ammo.name}: ${a.ammo.qty} left. Each roll to hit uses one.` : `${a ? a.name : 'This weapon'}: ammunition not counted.`);
  };
  // SRD 5.1: at the end of the battle, a minute's search recovers half your expended ammunition (rounded down).
  WASD.actions['ammo-recover'] = (el) => {
    const find = (raw) => raw.equipment.items.find((i) => i.id === el.dataset.item);
    const item = find(WASD.raw);
    if (!item) return;
    const spent = Math.max(0, Math.floor(Number(item.spent) || 0));
    const back = Math.floor(spent / 2);
    WASD.updateCharacter((raw) => { const it = find(raw); it.qty = (Number(it.qty) || 0) + back; delete it.spent; });
    WASD.announce(`${item.name}: recovered ${back} of the ${spent} used. ${find(WASD.raw).qty} now.`);
  };

  WASD.actions['roll-damage'] = (el) => {
    const a = findAttack(el.dataset.attack);
    if (!a) return;
    // 2014 critical hit: roll all of the attack's damage dice twice (Sneak Attack too),
    // then add modifiers once. rollParts does the doubling. A breath weapon is a saving
    // throw, not an attack roll, so it can't crit.
    const crit = ui.crit && !a.noCrit;
    const parts = WASD.dice.rollParts(a.damage, { crit }).map((p) => ({ ...p, total: Math.max(0, p.total) }));
    const notes = [];
    if (crit) notes.push('Critical hit: damage dice rolled twice, bonus added once.');
    // Brutal Critical and Savage Attacks: extra weapon dice, already in the first line.
    const extra = crit ? (a.critFrom || []).map((x) => `${x.name}: ${plural(x.dice, 'extra weapon die').replace('dies', 'dice')}`) : [];
    if (extra.length) notes.push(`${extra.join('. ')} (included).`);
    if (ui.crit && a.noCrit) notes.push('Not an attack roll, so it can’t be a critical hit.');
    if (parts.length > 1) notes.push('Apply resistance per damage type.');
    const rerolled = parts.flatMap((p) => p.rerolls || []);
    if (rerolled.length) notes.push(`Great Weapon Fighting rerolled ${rerolled.map((x) => `${x.from} (now ${x.to})`).join(', ')}.`);
    // One line and one total PER DAMAGE TYPE, so resistance/vulnerability can be applied per type.
    WASD.lastRoll = {
      title: `${a.name}: roll damage${crit ? ' (critical hit)' : ''}`,
      lines: parts.map((p) => (p.dice ? `${p.dice} ${p.type}: rolled ${p.rolls.join(', ')}${p.bonus ? `, ${signed(p.bonus)}` : ''} = ${p.total}` : `${p.type}: no dice, ${p.total}`)),
      total: parts.map((p) => `${p.total} ${p.type}`).join(' + '),
      note: notes.join(' '),
    };
    WASD.refresh();
    // Same shape as the to-hit message: the dice first, then the bonus, then the total.
    // e.g. "Shortsword damage: rolled 6, +3, total 9 piercing."
    const diceList = (r) => (r.length === 1 ? `${r[0]}` : `${r.slice(0, -1).join(', ')} and ${r[r.length - 1]}`);
    const said = parts.map((p) => (p.dice ? `rolled ${diceList(p.rolls)}${p.bonus ? `, ${signed(p.bonus)}` : ''}, total ${p.total} ${p.type}` : `no dice, ${p.total} ${p.type}`));
    WASD.announce(`${a.name} ${crit ? 'critical ' : ''}damage: ${said.join('; ')}.${extra.length ? ` ${extra.join('. ')}.` : ''}${rerolled.length ? ` Great Weapon Fighting rerolled ${rerolled.map((x) => `a ${x.from}`).join(', ')}.` : ''}`);
  };

  // Inspiration (SRD 5.1): the DM gives it; you have it or you don't. Spend it for advantage on
  // one attack roll, saving throw or ability check: it sets the next d20 roll to Advantage.
  WASD.actions['inspiration-toggle'] = () => {
    WASD.updateCharacter((raw) => { raw.combat.inspiration = !raw.combat.inspiration; });
    WASD.announce(WASD.raw.combat.inspiration ? 'You have inspiration.' : 'Inspiration removed.');
  };
  WASD.actions['inspiration-use'] = () => {
    if (!WASD.raw.combat.inspiration) { WASD.announce('You have no inspiration to spend.'); return; }
    WASD.rollMode = 'advantage';
    WASD.updateCharacter((raw) => { raw.combat.inspiration = false; });
    WASD.announce('Inspiration spent: your next attack roll, saving throw or ability check has advantage.');
  };

  WASD.actions['crit-toggle'] = () => {
    ui.crit = !ui.crit;
    WASD.refresh();
    WASD.announce(ui.crit
      ? 'Critical hit on. Roll damage rolls the damage dice twice.'
      : 'Critical hit off. Damage dice are rolled normally.');
  };

  /** Recover half the ammunition used since the last recovery (SRD 5.1), rounded down. On the Equipment card too. */
  const recoverBtn = WASD.ammoRecoverButton = (id, item) => `<button type="button" class="btn btn--small" id="${id}" data-action="ammo-recover" data-item="${WASD.esc(item.id)}">Recover ${Math.floor(item.spent / 2)}<span class="visually-hidden"> ${WASD.esc(item.name)}</span> (half of ${item.spent} used)</button>`;

  /**
   * The rolls before the last one, newest first: what was rolled, the total and the dice. In a box that scrolls; it can
   * take focus, so the arrow keys scroll it too.
   */
  function earlierRolls(h) {
    const { esc } = WASD;
    const earlier = rolls.slice(1);
    if (!earlier.length) return '';
    const items = earlier.map((r) => `<li><strong>${esc(r.title)}</strong>${r.total ? `: ${esc(r.total)}` : ''}<br>
      <span class="muted">${esc(r.lines.map((l) => String(l).replace(/\.$/, '')).join('; '))}</span></li>`).join('');
    return `
        <${h} id="earlier-rolls-title">Earlier rolls</${h}>
        <p class="hint" id="earlier-rolls-hint">Newest first, up to ${ROLL_HISTORY - 1} before the last roll. The Roll button has every roll, checks and saves too.</p>
        <div class="roll-history" role="region" aria-labelledby="earlier-rolls-title" aria-describedby="earlier-rolls-hint" tabindex="0">
          <ol class="plain-list roll-history__list">${items}</ol>
        </div>`;
  }

  // ---------- Card ----------

  WASD.registerCard({
    id: 'combat',
    title: 'Combat',
    icon: 'shield',

    summary(ch) {
      const c = ch.combat;
      const conds = [...c.conditions.map((id) => WASD.rules.CONDITIONS.find((x) => x.id === id).name), ...(c.customConditions || []).map((x) => (x.maxLevel > 1 ? `${x.name} ${x.level}` : x.name))];
      if (c.exhaustion) conds.push(`Exhaustion ${c.exhaustion}`);
      conds.unshift(...c.active.map((x) => x.name));
      if (c.wildshape) conds.unshift(`Wild Shape: ${c.wildshape.name}`);
      if (c.form) conds.unshift(c.form.name);
      return `AC ${c.armorClass} · HP ${c.hp.current}/${c.hp.max} · Initiative ${c.initiativeRoll ? c.initiativeRoll.total : signed(c.initiative)} · Speed ${c.speed} ft · Proficiency ${signed(ch.proficiencyBonus)}${conds.length ? ` · ${conds.join(', ')}` : ''}`;
    },

    render(ch, ctx) {
      const { esc, icon, rules } = WASD;
      const c = ch.combat;
      const hp = c.hp;
      const h = ctx.sub;
      const ds = c.deathSaves;
      const dState = deathState(ds);

      // State label: text + icon, never color alone.
      let state = '';
      if (hp.current === 0 && dState === 'dead') {
        state = `<p class="hp-state hp-state--down">${icon('warning')}<span><strong>Dead.</strong> ${esc(ch.identity.name)} failed three death saves or took massive damage.</span></p>`;
      } else if (hp.current === 0) {
        state = `<p class="hp-state hp-state--down">${icon('warning')}<span><strong>Down: 0 HP.</strong> ${esc(ch.identity.name)} is unconscious${dState === 'stable' ? ' but stable' : ''}.</span></p>`;
      } else if (hp.current <= Math.floor(hp.max / 2)) {
        // Plain words on purpose: "Bloodied" is a 2024 rules term, and this app follows 2014.
        state = `<p class="hp-state hp-state--low">${icon('warning')}<span><strong>Half HP or less.</strong></span></p>`;
      }

      // Death saves: shown only at 0 HP. Counts are written out, never shown by color alone.
      const pips = (n, mark) => `<span class="pips" aria-hidden="true">${[0, 1, 2].map((i) => (i < n ? mark : '○')).join(' ')}</span>`;
      const done = dState !== 'dying';
      const dis = done ? ' aria-disabled="true"' : '';
      const deathSaves = hp.current === 0 ? `
        <section class="death-saves" aria-labelledby="death-saves-title">
          <${h} id="death-saves-title">Death saves</${h}>
          <p class="death-saves__counts"><span>Successes: <strong>${ds.successes} of 3</strong> ${pips(ds.successes, '✓')}</span>
            <span>Failures: <strong>${ds.failures} of 3</strong> ${pips(ds.failures, '✗')}</span></p>
          <p class="hint" id="death-hint">${dState === 'dead' ? 'Three failures: the character is dead.'
            : dState === 'stable' ? 'Three successes: stable. No more death saves; still unconscious at 0 HP.'
              : 'At the start of each turn at 0 HP, roll a d20: 10 or higher succeeds. A 1 counts as two failures; a 20 brings you back with 1 HP. Healing resets both counts.'}</p>
          <div class="button-row">
            <button type="button" class="btn btn--small" id="death-roll" data-action="death-roll" aria-describedby="death-hint"${dis}>Roll death save</button>
            <button type="button" class="btn btn--small" id="death-success" data-action="death-success"${dis}>Mark success</button>
            <button type="button" class="btn btn--small" id="death-failure" data-action="death-failure"${dis}>Mark failure</button>
          </div>
        </section>` : '';

      const lastUndo = undo[undo.length - 1];
      const undoBtn = `
        <div class="undo-row">
          <button type="button" class="btn btn--small" id="hp-undo" data-action="hp-undo" aria-describedby="hp-undo-hint"${lastUndo ? '' : ' aria-disabled="true"'}>Undo</button>
          <p class="hint" id="hp-undo-hint">${lastUndo ? `Last HP change: ${esc(lastUndo.label)}.` : 'No HP changes to undo yet.'}</p>
        </div>`;

      const attacks = WASD.favorites.sort('attacks', c.attacks, (a) => a.id).map((a) => {
        const bits = [a.range, a.note].filter(Boolean);
        const detail = bits.length ? ` <span class="muted">(${esc(bits.join(' · '))})</span>` : '';
        const toHit = a.toHit === null
          ? ''
          : `<span class="attack__stat">To hit <strong>${signed(a.toHit)}</strong></span>`;
        const hitBtn = a.toHit === null ? '' : `
          <button type="button" class="btn btn--small" id="roll-hit-${a.id}" data-action="roll-hit" data-attack="${a.id}"
                  aria-label="Roll to hit with ${esc(a.name)}">Roll to hit</button>`;
        // Ammunition: which consumable it fires (counted down by Roll to hit), and recovering half after the battle.
        const am = a.ammo;
        const ammo = am ? `
              <div class="attack__ammo">
                <label for="ammo-${a.id}">Ammunition<span class="visually-hidden"> for ${esc(a.name)}</span></label>
                <select class="input input--narrow" id="ammo-${a.id}" data-input="attack-ammo" data-attack="${a.id}">
                  <option value="none"${am.id ? '' : ' selected'}>Not counted</option>
                  ${am.options.map((o) => `<option value="${esc(o.id)}"${o.id === am.id ? ' selected' : ''}>${esc(o.name)} (${o.qty} left)</option>`).join('')}
                </select>
                ${am.id && am.spent ? recoverBtn(`recover-${a.id}`, { id: am.id, name: am.name, spent: am.spent }) : ''}
              </div>` : '';
        return `
          <li class="attack">
            <div class="attack__info">
              <strong>${esc(a.name)}</strong>${detail}
              <div class="attack__stats">${toHit}${a.damage.length ? `
                <span class="attack__stat">Damage <strong>${esc(rules.formatDamage(a.damage))}</strong></span>` : ''}</div>${ammo}
            </div>
            <div class="attack__buttons">${hitBtn}${a.damage.length ? `
              <button type="button" class="btn btn--small" id="roll-dmg-${a.id}" data-action="roll-damage" data-attack="${a.id}"
                      aria-label="Roll damage for ${esc(a.name)}">Roll damage</button>` : ''}
              ${WASD.favorites.button('attacks', a.id, a.name, `attack-${a.id}`)}
            </div>
          </li>`;
      }).join('');

      const last = WASD.lastRoll;
      const lastRoll = last ? `
        <${h}>Last roll</${h}>
        <div class="roll-result">
          <p class="roll-result__title">${esc(last.title)}</p>
          <ul class="plain-list">${last.lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
          <p class="roll-result__total">${esc(last.total)}</p>
          ${last.note ? `<p class="roll-result__note">${esc(last.note)}</p>` : ''}
        </div>${earlierRolls(h)}` : '';

      // Rests: spend hit dice (short rest) and long rest.
      const level = ch.identity.level;
      // Resources: counts and recharge in words; the pips only repeat the count.
      const resRows = c.resources.map((x) => {
        const own = WASD.powers.forResource(x.id); // { label, off } when Use does more than count
        if (x.unlimited) {
          return `
          <li class="resource-row">
            <span class="resource-row__info"><strong>${esc(x.name)}</strong> <span class="tag tag--on">Unlimited</span><br>No uses to track at this level.${own && own.text ? `<br><span class="muted">${esc(own.text)}</span>` : ''}</span>
            ${own ? `<span class="resource-row__buttons"><button type="button" class="btn btn--small" id="res-use-${x.id}" data-action="res-use" data-res="${x.id}"${own.off ? ' aria-disabled="true"' : ''}>${esc(own.label)}</button></span>` : ''}
          </li>`;
        }
        const tag = `<span class="tag">${x.recharge === 'short' ? 'Short or long rest' : x.recharge === 'none' ? 'Doesn’t come back with a rest' : 'Long rest'}</span>`;
        const count = `<strong>${x.left} of ${x.max}</strong>${x.unit ? ` ${esc(x.unit)}` : ''} left`;
        const againNote = x.again && !x.pool ? `Once spent, Use again spends ${WASD.rules.againWords(x.again)}.` : '';
        const pips = !x.pool && x.max <= 10 ? ` <span class="pips" aria-hidden="true">${Array.from({ length: x.max }, (_, i) => (i < x.left ? '●' : '○')).join(' ')}</span>` : '';
        const buttons = x.pool ? `
            <label class="visually-hidden" for="res-amount-${x.id}">Amount of ${esc(x.name)}</label>
            <input class="input input--narrow" type="number" inputmode="numeric" min="1" max="${x.max}" step="1" id="res-amount-${x.id}" data-input="res-amount" data-res="${x.id}" value="${esc(resUi[x.id] || '1')}">
            <button type="button" class="btn btn--small" id="res-spend-${x.id}" data-action="res-spend" data-res="${x.id}" aria-label="Spend ${esc(x.name)}"${x.left ? '' : ' aria-disabled="true"'}>Spend</button>
            <button type="button" class="btn btn--small" id="res-restore-${x.id}" data-action="res-restore" data-res="${x.id}" aria-label="Regain ${esc(x.name)}"${x.used ? '' : ' aria-disabled="true"'}>Regain</button>` : `
            <button type="button" class="btn btn--small" id="res-use-${x.id}" data-action="res-use" data-res="${x.id}" aria-label="${own ? esc(own.name) : `Use ${esc(x.name)}`}"${own ? (own.off ? ' aria-disabled="true"' : '') : x.left ? '' : ' aria-disabled="true"'}>${own ? esc(own.label) : 'Use'}</button>
            <button type="button" class="btn btn--small" id="res-regain-${x.id}" data-action="res-regain" data-res="${x.id}" aria-label="Regain ${esc(x.name)}"${x.used ? '' : ' aria-disabled="true"'}>Regain</button>${x.again ? `
            <button type="button" class="btn btn--small" id="res-again-${x.id}" data-action="res-again" data-res="${x.id}" aria-label="Use ${esc(x.name)} again, spending ${esc(WASD.rules.againWords(x.again))}"${againReady(x) ? '' : ' aria-disabled="true"'}>Use again</button>` : ''}`;
        return `
          <li class="resource-row">
            <span class="resource-row__info"><strong>${esc(x.name)}</strong> ${tag}<br>${count}${pips}${x.note || (own && own.text) || againNote ? `<br><span class="muted">${esc([own && own.text, x.note, againNote].filter(Boolean).join(' '))}</span>` : ''}</span>
            <span class="resource-row__buttons">${buttons}</span>
          </li>`;
      }).join('');
      const resourcesHtml = resRows ? `
        <${h}>Resources</${h}>
        <ul class="resource-list">${resRows}</ul>` : '';
      const powersHtml = WASD.powers.listHTML(h);
      // What is switched on now (rage...), near the top so it isn't forgotten.
      const activeHtml = c.active.length ? `
        <div class="callout active-powers"><ul class="plain-list">${c.active.map((x) => `<li><strong>${esc(x.name)}:</strong> ${esc(x.text)}</li>`).join('')}</ul></div>` : '';

      const several = c.hitDicePools.length > 1; // one button per die size
      const dieButtons = c.hitDicePools.map((p, i) => `
          <button type="button" class="btn btn--small" id="spend-hit-die${i ? `-${p.die}` : ''}" data-action="spend-hit-die" data-die="${p.die}" aria-describedby="rest-hint"${p.left && !c.wildshape ? '' : ' aria-disabled="true"'}>Spend a ${several ? `d${p.die} ` : ''}hit die</button>`).join('');
      const slotKinds = (ch.spellcasting || {}).slots || []; // the hint only mentions slots you have
      const rests = `
        <${h}>Rest</${h}>
        <p>Hit dice: ${several ? c.hitDicePools.map((p) => `<strong>${p.left} of ${p.max}</strong> d${p.die}`).join(', ') + ' left' : `<strong>${c.hitDiceLeft} of ${level}</strong> left (d${c.hitDie})`}</p>
        <div class="button-row">${dieButtons}
          <button type="button" class="btn btn--small" id="short-rest" data-action="short-rest" aria-describedby="rest-hint">Short rest</button>
          <button type="button" class="btn btn--small" id="long-rest" data-action="long-rest" aria-describedby="rest-hint">Long rest</button>
        </div>
        <p class="hint" id="rest-hint">Short rest: spend hit dice one at a time (each heals the roll + Constitution modifier), then press Short rest${slotKinds.some((s) => s.pact) ? '; your pact slots come back' : ''}. Long rest: all HP${slotKinds.length ? ', half your hit dice and all spell slots' : ' and half your hit dice'} come back.</p>`;

      // Conditions: real checkboxes with names; active ones also listed with a reminder.
      const active = c.conditions.map((id) => rules.CONDITIONS.find((x) => x.id === id));
      // The player's own (content packs): level buttons, a countdown, what ends it, and Remove.
      const mine = c.customConditions || [];
      const cid = (x) => `ccond-${WASD.slug(x.name)}`;
      const customItem = (x) => `<li class="condition-item"><span><strong>${esc(x.name)}${x.maxLevel > 1 ? ` (level ${x.level} of ${x.maxLevel})` : ''}:</strong> ${esc(x.summary)}${x.levelText ? ` ${esc(x.levelText)}` : ''}
            ${x.missing ? `<br>${icon('warning')} Its pack is off or gone, so it does nothing now.` : x.effects ? `<br><span class="muted">Applied: ${esc(x.effects)}.</span>` : ''}
            ${x.left !== null ? `<br><strong>${unitWord(x.unit, x.left)} left.</strong>` : ''}${x.ends ? ` <span class="muted">Ends after a ${x.ends === 'short' ? 'short or long' : 'long'} rest.</span>` : ''}</span>
            <span class="condition-item__buttons">${x.maxLevel > 1 ? `
              <button type="button" class="btn btn--small" id="${cid(x)}-down" data-action="ccond-level" data-name="${esc(x.name)}" data-step="-1" aria-label="${esc(x.name)}: one level lower"${x.level <= 1 ? ' aria-disabled="true"' : ''}>Level −</button>
              <button type="button" class="btn btn--small" id="${cid(x)}-up" data-action="ccond-level" data-name="${esc(x.name)}" data-step="1" aria-label="${esc(x.name)}: one level higher"${x.level >= x.maxLevel ? ' aria-disabled="true"' : ''}>Level +</button>` : ''}${x.left !== null ? `
              <button type="button" class="btn btn--small" id="${cid(x)}-tick" data-action="ccond-tick" data-name="${esc(x.name)}" aria-label="${esc(x.name)}: 1 ${esc(x.unit.replace(/s$/, ''))} passes">1 ${esc(x.unit.replace(/s$/, ''))} passes</button>` : ''}
              <button type="button" class="btn btn--small" id="${cid(x)}-remove" data-action="ccond-remove" data-name="${esc(x.name)}" aria-label="Remove ${esc(x.name)}">Remove</button></span></li>`;
      const activeList = active.length || mine.length || c.exhaustion ? `
        <ul class="plain-list plain-list--spaced condition-active">
          ${active.map((x) => `<li class="condition-item"><span><strong>${esc(x.name)}:</strong> ${esc(x.summary)}</span>
            <button type="button" class="btn btn--small" id="cond-remove-${x.id}" data-action="condition-remove" data-condition="${x.id}" aria-label="Remove ${esc(x.name)}">Remove</button></li>`).join('')}
          ${mine.map(customItem).join('')}
          ${c.exhaustion ? `<li><strong>Exhaustion ${c.exhaustion}:</strong> ${esc(rules.EXHAUSTION.slice(1, c.exhaustion + 1).join('; '))}.</li>` : ''}
        </ul>` : '<p class="muted">No conditions.</p>';
      const boxes = rules.CONDITIONS.map((x) => `
        <div class="choice choice--inline">
          <input type="checkbox" id="cond-${x.id}" data-action="condition-toggle" data-condition="${x.id}"${c.conditions.includes(x.id) ? ' checked' : ''}>
          <label for="cond-${x.id}">${esc(x.name)}</label>
        </div>`).join('');
      const exOpts = rules.EXHAUSTION.map((effect, i) => `<option value="${i}"${c.exhaustion === i ? ' selected' : ''}>${i === 0 ? 'None' : `Level ${i}: ${esc(effect)}`}</option>`).join('');
      const inactive = rules.CONDITIONS.filter((x) => !c.conditions.includes(x.id));
      const packConds = WASD.packs.conditions().filter((x) => !mine.some((m) => m.name === x.name));
      const pickOpts = inactive.map((x) => `<option value="${x.id}"${condUi.pick === x.id ? ' selected' : ''}>${esc(x.name)}</option>`).join('')
        + (packConds.length ? `<optgroup label="From your packs">${packConds.map((x) => `<option value="pack:${esc(x.name)}"${condUi.pick === `pack:${x.name}` ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</optgroup>` : '');
      const packBoxes = WASD.packs.conditions().map((x) => `
        <div class="choice choice--inline">
          <input type="checkbox" id="ccond-box-${WASD.slug(x.name)}" data-action="ccond-toggle" data-name="${esc(x.name)}"${mine.some((m) => m.name === x.name) ? ' checked' : ''}>
          <label for="ccond-box-${WASD.slug(x.name)}">${esc(x.name)} <span class="muted">(${esc(x.pack)})</span></label>
        </div>`).join('');
      const conditions = `
        <${h}>Conditions</${h}>
        ${activeList}
        ${c.speedNote ? `<p class="hint">${esc(c.speedNote)}. Speed shown as ${c.speed} ft.</p>` : ''}
        <div class="condition-controls">
          <div class="field">
            <label for="condition-pick">Add a condition</label>
            <div class="condition-add">
              <select class="input" id="condition-pick" data-input="condition-pick"><option value="">Choose</option>${pickOpts}</select>
              <button type="button" class="btn btn--small" id="condition-add" data-action="condition-add">Add</button>
            </div>
          </div>
          <div class="field">
            <label for="exhaustion">Exhaustion</label>
            <select class="input" id="exhaustion" data-input="exhaustion">${exOpts}</select>
          </div>
        </div>
        <details class="condition-all" id="conditions-all"${condUi.allOpen ? ' open' : ''}>
          <summary>Show all conditions</summary>
          <fieldset class="condition-grid">
            <legend>Conditions on ${esc(ch.identity.name)}</legend>
            ${boxes}${packBoxes}
          </fieldset>
        </details>`;

      // Blocks in reading order: staying alive, your turn, conditions, then resources and rests.
      // css/components.css puts them in one or two columns, and in three in a wide card in Compact mode.
      return `
        <div class="combat-layout"><div class="combat-cols">
        <div class="combat-col combat-health">
        <dl class="stat-list stat-list--two">
          <div class="stat stat--big"><dt>${icon('shield')} Armor Class</dt><dd>${c.armorClass}</dd><dd class="stat__note">${esc(c.armorName)}</dd></div>
          <div class="stat stat--big"><dt>${icon('heart')} Hit Points</dt>
            <dd>${hp.current}<span aria-hidden="true"> / </span><span class="visually-hidden"> of </span>${hp.max}</dd>
            ${hp.temp ? `<dd class="stat__note">+${hp.temp} temporary</dd>` : ''}${c.wildshape ? `<dd class="stat__note">${esc(c.wildshape.name)} form. Your own: ${hp.own.current} of ${hp.own.max}</dd>` : ''}</div>
        </dl>
        ${state}
        ${WASD.wildShape.formHTML(ch, h)}
        ${WASD.forms.html(ch, h)}
        ${activeHtml}
        ${ch.spellcasting ? WASD.concentrationHTML('end-conc-combat') : ''}
        ${deathSaves}
        <div class="hp-stepper" role="group" aria-label="Adjust hit points by 1">
          <button type="button" class="btn btn--icon" id="hp-minus" data-action="hp-minus" aria-label="Take 1 damage">${icon('minus')}</button>
          <span class="muted" aria-hidden="true">Adjust 1 HP</span>
          <button type="button" class="btn btn--icon" id="hp-plus" data-action="hp-plus" aria-label="Heal 1 HP">${icon('plus')}</button>
        </div>
        <dl class="stat-list stat-list--three">
          <div class="stat"><dt>Initiative</dt><dd class="initiative">${WASD.rollButton('roll-initiative', 'Initiative', c.initiative, { effects: c.initiativeEffects })}${c.initiativeRoll
            ? `<span class="initiative__total"><span class="visually-hidden">This fight: </span>${c.initiativeRoll.total}</span>` : ''}</dd>${c.initiativeRoll
            ? `<dd class="stat__note initiative">Rolled ${c.initiativeRoll.roll} <button type="button" class="btn btn--small" id="initiative-clear" data-action="initiative-clear" aria-label="Clear initiative">Clear</button></dd>`
            : '<dd class="stat__note"><button type="button" class="btn btn--small" id="initiative-enter" data-action="initiative-enter" aria-haspopup="dialog" aria-label="Enter a roll for initiative">Enter a roll</button></dd>'}</div>
          <div class="stat"><dt>Speed</dt><dd>${c.speed} ft</dd>${c.speedNote ? `<dd class="stat__note">${esc(c.speedNote)}</dd>` : ''}${(c.otherSpeeds || []).map((x) => `<dd class="stat__note">${esc(x.name)} ${x.feet} ft${x.note ? ` (${esc(x.note)})` : ''}</dd>`).join('')}</div>
          <div class="stat"><dt>Proficiency</dt><dd>${signed(ch.proficiencyBonus)}</dd></div>
        </dl>
        <div class="inspiration-row">
          <button type="button" class="btn btn--small btn--toggle" id="inspiration-toggle" data-action="inspiration-toggle" aria-pressed="${c.inspiration}" aria-label="Inspiration"
                  aria-describedby="inspiration-hint">${c.inspiration ? 'Inspiration' : 'No inspiration'}</button>
          <button type="button" class="btn btn--small" id="inspiration-use" data-action="inspiration-use"${c.inspiration ? '' : ' aria-disabled="true"'}>Spend for advantage</button>
          <p class="hint" id="inspiration-hint">Your DM gives inspiration. Spend it for advantage on your next d20 roll.</p>
        </div>
        ${c.armorNotes.length || ch.equipment.load.speed ? `<ul class="plain-list armor-notes">${c.armorNotes.map((n) => `<li><strong>Armor:</strong> ${esc(n)}</li>`).join('')}${ch.equipment.load.speed
          ? `<li><strong>Load:</strong> ${ch.equipment.load.state === 'encumbered' ? 'Encumbered' : 'Heavily encumbered'}: speed ${ch.equipment.load.speed} feet (included). See Equipment.</li>` : ''}</ul>` : ''}

        <${h}>Damage / Heal</${h}>
        <div class="hp-form">
          <label for="hp-amount">Amount</label>
          <input id="hp-amount" class="input" type="number" inputmode="numeric" min="1" max="999" step="1"
                 value="${esc(ui.amount)}" data-input="hp-amount"
                 aria-describedby="hp-hint${ui.error ? ' hp-error' : ''}"${ui.error ? ' aria-invalid="true"' : ''}>
          <div class="hp-form__buttons">
            <button type="button" class="btn" id="hp-damage" data-action="hp-damage">Damage</button>
            <button type="button" class="btn btn--primary" id="hp-heal" data-action="hp-heal">Heal</button>
          </div>
        </div>
        <p class="hint" id="hp-hint">Enter a whole number, then choose Damage or Heal. Temporary HP absorbs damage first.</p>
        ${ui.error ? `<p class="field-error" id="hp-error">${icon('warning')} ${esc(ui.error)}</p>` : ''}
        ${undoBtn}

        <div class="hp-form">
          <label for="temp-hp">Temporary HP</label>
          <input id="temp-hp" class="input" type="number" inputmode="numeric" min="0" max="999" step="1"
                 value="${esc(ui.tempError ? ui.temp : String(hp.temp))}" data-input="temp-hp"${ui.tempError ? ' aria-invalid="true" aria-describedby="temp-error"' : ''}>
          <div class="hp-form__buttons">
            <button type="button" class="btn" id="temp-set" data-action="temp-set">Set temp HP</button>
          </div>
        </div>
        ${ui.tempError ? `<p class="field-error" id="temp-error">${icon('warning')} ${esc(ui.tempError)}</p>` : ''}
        </div>

        <div class="combat-col combat-right">
        <div class="combat-turn">
        <${h}>Attacks</${h}>
        ${WASD.rollModeHTML('combat')}
        <div class="crit-toggle">
          <button type="button" class="btn btn--small btn--toggle" id="crit-toggle" data-action="crit-toggle"
                  aria-pressed="${ui.crit}" aria-describedby="crit-hint">Critical hit</button>
          <p class="hint" id="crit-hint">Doubles the damage dice. A natural ${c.critOn < 20 ? `${c.critOn} or 20` : '20'} turns it on; any other roll to hit turns it off.</p>
        </div>
        <ul class="attack-list">${attacks || (c.wildshape ? '<li>This beast has no attacks.</li>' : '<li>No weapons equipped. Equip a weapon on the Equipment card.</li>')}</ul>
        ${lastRoll}
        ${powersHtml}
        ${companionsHTML(ch, h)}
        </div>
        <div class="combat-conditions">${conditions}</div>
        </div>

        <div class="combat-col combat-rest">
        ${resourcesHtml}
        ${rests}
        </div>
        </div></div>`;
    },
  });
})(window.WASD);
