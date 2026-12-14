/*
 * spell-cast.js: casting a spell from the Spellcasting card, and concentration.
 * OWNER: Person C
 *
 * Cast (2014 rules, SRD 5.1):
 *   - Cantrips need no slot. Their damage dice grow at character levels 5, 11 and 17.
 *   - A leveled spell spends a slot of its level or higher. A higher slot adds the
 *     "At Higher Levels" dice (some every two slot levels). If there's a choice (several
 *     slot levels, or casting as a ritual) a small dialog asks; otherwise it casts at once.
 *   - Rituals (Bard, Cleric, Druid, Wizard, and content pack classes with ritual casting) take 10 minutes longer and use no slot.
 *     Wizards can ritual-cast any ritual in their spellbook, prepared or not.
 *   - Attack spells roll d20 + spell attack bonus; a natural 20 doubles the damage dice.
 *     Save spells show the save and your spell save DC.
 *   - Spells with one cast per rest (Mystic Arcanum, Signature Spells without a slot, some
 *     invocations, a feat's spell) are marked used when cast. A rest, or Regain, brings them back.
 *   - Spells of a feat that spend its counter (a pack's spellCosts) take that many uses from it, more for
 *     a higher level if the feat allows it. They are cast as often as the counter lasts, without a slot.
 *   - Magic Missile darts, Scorching Ray rays and Eldritch Blast beams are rolled one by one.
 * With several classes each spell uses its own class's ability, save DC and attack bonus, any slot can
 * cast any class's spells, and a Warlock's pact slots are listed beside the shared ones.
 * Concentration: one spell at a time. Starting another ends the first. Taking damage
 * reminds you of the Constitution save (DC 10 or half the damage, whichever is higher);
 * dropping to 0 hit points ends it.
 * Results go to "Last roll" (shown on the Spellcasting and Combat cards) and are announced.
 */
(function (WASD) {
  'use strict';

  const { signed } = WASD;
  const ORD = ['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th'];
  const RITUAL_CLASSES = ['Bard', 'Cleric', 'Druid', 'Wizard'];
  const ABIL = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };

  /** "1d6" with `more` extra dice and the count multiplied: ('1d10', 0, 2) -> "2d10". */
  function dice(expr, more, times) {
    const m = /^(\d+)d(\d+)$/.exec(expr);
    return `${Number(m[1]) * (times || 1) + (more || 0)}d${m[2]}`;
  }

  /** Cantrip tier: 1 at levels 1-4, 2 at 5-10, 3 at 11-16, 4 at 17+. */
  const tier = (level) => (level >= 17 ? 4 : level >= 11 ? 3 : level >= 5 ? 2 : 1);

  /** The character's spell entry (with SRD data) by key (one per class that has the spell), or by name. */
  const entry = (id) => {
    const list = (WASD.character.spellcasting || {}).spells || [];
    return list.find((x) => x.key === id) || list.find((x) => x.name === id);
  };

  /** Can this spell be cast as a ritual by this character? (A content pack class says so with `ritual`.) */
  function canRitual(sp) {
    const pack = ((WASD.character.spellcasting || {}).classes || []).some((c) => c.name === sp.cls && c.ritual);
    return !!(sp.data && sp.data.ritual && (RITUAL_CLASSES.includes(sp.cls) || pack));
  }

  /** The free cast is extra: the spell can also be cast with a slot. */
  const slotsToo = (sp) => !!(sp.signature || sp.withSlots);

  /** Ways to cast with a feat's counter, one for each level it can pay for: value 'c3' is "at 3rd level". */
  function chargeOptions(sp) {
    const c = sp.charges;
    const opts = [];
    for (let l = sp.level; l <= (c.perLevel && sp.level ? Math.max(sp.level, c.to) : sp.level); l++) {
      const cost = c.cost + c.perLevel * (l - sp.level);
      if (cost <= c.left) opts.push({ value: `c${l}`, cost, level: l, label: `${l ? `At ${ORD[l]} level: ` : ''}${cost} from ${c.name} (${c.left} left)` });
    }
    return opts;
  }

  /** Ways to cast: [{ value: '3', label: '3rd-level slot (2 left)' }, { value: 'ritual', ... }]. */
  function castOptions(sp) {
    const sc = WASD.character.spellcasting;
    // At-will invocations (Armor of Shadows...) never use a slot; Mystic Arcanum only once per long rest.
    if (sp.atWill) return [{ value: 'atwill', label: 'At will: no spell slot' }];
    if (sp.charges && !sp.withSlots) return chargeOptions(sp);
    if (sp.limit && sp.limit.used && !slotsToo(sp)) return []; // back after a long rest
    if (sp.innate && !sp.withSlots) return [{ value: 'atwill', label: 'From your feat: no spell slot, once per long rest' }];
    if (sp.arcanum) return [{ value: 'atwill', label: 'Mystic Arcanum: no spell slot, once per long rest' }];
    const free = sp.charges ? chargeOptions(sp) : sp.mastery && sp.prepared ? [{ value: 'atwill', label: `Spell Mastery: at ${sp.level === 1 ? '1st' : '2nd'} level, no spell slot` }]
      : sp.signature && !sp.limit.used ? [{ value: 'atwill', label: 'Signature Spell: at 3rd level, no spell slot (once per short or long rest)' }]
        : sp.innate && !sp.limit.used ? [{ value: 'atwill', label: 'From your feat: no spell slot (once per long rest)' }] : [];
    const opts = sc.slots.filter((s) => s.level >= sp.level && s.total - s.used > 0)
      .map((s) => ({ value: String(s.key), label: `${ORD[s.level]}-level ${s.pact ? 'pact ' : ''}slot (${s.total - s.used} of ${s.total} left)` }));
    if (canRitual(sp) || (sp.ritual && sp.data && sp.data.ritual)) opts.push({ value: 'ritual', label: 'As a ritual: no slot, 10 minutes longer' });
    return free.concat(opts);
  }
  /**
   * The ways this character can cast it now. A spell that isn't prepared can't use a slot;
   * a Wizard can still cast a ritual from the spellbook as a ritual.
   */
  function ways(sp) {
    const opts = castOptions(sp);
    if (sp.prepared) return opts;
    return sp.cls === 'Wizard' ? opts.filter((o) => o.value === 'ritual') : [];
  }
  /** Does casting it this way spend its one cast per rest? (A Signature Spell cast with a slot doesn't.) */
  const spendsUse = (sp, how) => !!sp.limit && (!slotsToo(sp) || how === 'atwill');
  const restText = (sp) => (sp.limit.recharge === 'short' ? 'a short or long rest' : 'a long rest');
  /** Why it can't be cast now, in words. */
  const blocked = () => {
    const { raging, wildshape, form } = WASD.character.combat;
    return form && form.noSpells ? `You can’t cast spells in ${form.name}.` : raging ? 'You can’t cast spells while raging.' : wildshape && !wildshape.canCast ? 'You can’t cast spells in Wild Shape.' : '';
  };
  const whyNot = (sp) => (blocked() || (sp.limit && sp.limit.used && !slotsToo(sp)
    ? `${sp.name} is used. It comes back after ${restText(sp)}.`
    : sp.charges && !sp.withSlots ? `${sp.name} costs ${sp.charges.cost} from ${sp.charges.name}, and ${sp.charges.left || 'none'} ${sp.charges.left === 1 ? 'is' : 'are'} left.`
    : `No spell slots of ${ORD[sp.level]} level or higher left for ${sp.name}.`));
  /** Can this spell be cast right now? Cantrips always; leveled spells need a slot or a ritual. */
  const castable = (sp) => !blocked() && ((sp.level === 0 && !sp.charges) || ways(sp).length > 0);

  /** Roll one damage part set; crit doubles the dice. Returns { lines, totals: [{ total, type }] }. */
  function rollDamage(parts, crit) {
    const rolled = WASD.dice.rollParts(parts, { crit }).map((p) => ({ ...p, total: Math.max(0, p.total) }));
    return {
      lines: rolled.map((p) => `${p.dice} ${p.type}: rolled ${p.rolls.join(', ')}${p.bonus ? `, ${signed(p.bonus)}` : ''} = ${p.total}`),
      totals: rolled.map((p) => `${p.total} ${p.type}`),
    };
  }

  /**
   * Cast a spell (its key or name). how: null (cantrip), a slot's key (its level, or 'pact'), 'ritual', 'atwill', or
   * 'c3' (at 3rd level, with a feat's counter). Spends the slot or the uses, sets concentration, rolls, shows "Last roll" and announces.
   */
  function cast(id, how) {
    const ch = WASD.character;
    const sc = ch.spellcasting;
    const sp = entry(id);
    const { name } = sp;
    const d = sp.data;
    const r = d.roll || {};
    const level = ch.identity.level; // character level: cantrips grow with it, whatever the class
    const mod = ch.abilities.find((a) => a.key === sp.abilityKey).mod;
    const used = how === 'pact' || (typeof how === 'number' && how > 0) ? WASD.spellSlots.shown(how) : null;
    const charge = sp.charges ? chargeOptions(sp).find((o) => o.value === how) : null;
    const slot = used ? used.level : charge ? charge.level : null; // the level it is cast at
    const above = slot ? slot - d.level : 0;
    const extra = r.upcast && above > 0 ? Math.floor(above / (r.upcastEvery || 1)) : 0;
    const times = r.cantripScale && d.level === 0 ? tier(level) : 1;

    // Spend the slot and handle concentration.
    let ended = '';
    WASD.updateCharacter((raw) => {
      if (used) WASD.spellSlots.rawSlot(raw, used.key).used = Math.min(used.used + 1, used.total);
      if (spendsUse(sp, how)) raw.combat.resourcesUsed = { ...(raw.combat.resourcesUsed || {}), [sp.limit.id]: 1 };
      if (charge) raw.combat.resourcesUsed = { ...(raw.combat.resourcesUsed || {}), [sp.charges.id]: sp.charges.used + charge.cost };
      if (d.concentration) {
        // granted: this character has no spells of its own, only what a feat or race gives.
        raw.spellcasting = raw.spellcasting || { granted: true, slots: [], spells: [] };
        if (raw.spellcasting.concentrating && raw.spellcasting.concentrating !== name) ended = raw.spellcasting.concentrating;
        raw.spellcasting.concentrating = name;
      }
    });

    const lines = [];
    const said = [];
    const how2 = charge ? (slot ? ` at ${ORD[slot]} level` : '') : how === 'ritual' ? ' as a ritual' : how === 'atwill' ? (sp.arcanum ? ' with Mystic Arcanum' : sp.signature ? ' as a Signature Spell, no slot' : sp.innate && !sp.atWill ? ' without a slot' : ' at will') : slot ? ` with ${slot === 8 ? 'an' : 'a'} ${ORD[slot]}-level ${used.key === 'pact' ? 'pact ' : ''}slot` : '';
    // How many separate attacks/missiles.
    let count = 1;
    if (r.multi === 'darts') count = 3 + Math.max(0, (slot || 1) - 1);
    if (r.multi === 'rays') count = 3 + Math.max(0, (slot || 2) - 2);
    if (r.multi === 'beams') count = tier(level);
    const baseParts = (r.damage || []).map((p, i) => ({
      dice: dice(p.dice, i === 0 ? extra * Number(/^(\d+)d/.exec(r.upcast || '1d1')[1]) : 0, times),
      bonus: (p.bonus || 0) + (p.addMod ? mod : 0) + (i === 0 && sc.spellBonus && sc.spellBonus[name] ? sc.spellBonus[name].bonus : 0),
      type: p.type,
    }));
    let totals = [];
    // Conditions apply to every attack of the spell; so does "Ignore these for the next roll".
    const effects = WASD.rollSkip ? null : sc.attackEffects;
    const extraFrom = sc.spellBonus && sc.spellBonus[name];
    if (extraFrom && baseParts.length) lines.push(`${extraFrom.from}: ${signed(extraFrom.bonus)} damage on each hit (included).`);
    for (let i = 0; i < count; i++) {
      const tag = count > 1 ? `${r.multi === 'darts' ? 'Dart' : r.multi === 'rays' ? 'Ray' : 'Beam'} ${i + 1}: ` : '';
      let crit = false;
      let hit = true;
      if (r.attack) {
        const dr = WASD.d20(effects); // the chosen Advantage / Disadvantage applies to the first attack only (then resets)
        const d20 = dr.roll;
        crit = d20 === 20;
        const total = d20 + sp.attackBonus;
        lines.push(`${tag}${r.attack} spell attack: d20 rolled ${dr.text}, ${signed(sp.attackBonus)} = ${total}${crit ? ' (natural 20: critical hit, damage dice doubled)' : d20 === 1 ? ' (natural 1: miss)' : ''}`);
        said.push(`${tag}attack ${total}${crit ? ', critical hit' : d20 === 1 ? ', natural 1, miss' : ''}`);
        hit = d20 !== 1;
      }
      if (baseParts.length && hit) {
        const dmg = rollDamage(baseParts, crit);
        lines.push(...dmg.lines.map((l) => tag + l));
        totals = totals.concat(dmg.totals);
        said.push(`${tag}${dmg.totals.join(' and ')} damage`);
      }
    }
    if (r.save) {
      const half = /half as much damage/.test(d.text.join(' '));
      lines.push(`Targets make ${/^[aeiou]/i.test(ABIL[r.save]) ? 'an' : 'a'} ${ABIL[r.save]} saving throw against DC ${sp.saveDC}${half && baseParts.length ? '; half damage on a success' : ''}.`);
      said.unshift(`${ABIL[r.save]} save DC ${sp.saveDC}`);
    }
    if (r.heal) {
      const healDice = dice(r.heal.dice, extra * Number(/^(\d+)d/.exec(r.upcast || '1d1')[1]));
      const [hCount, hSides] = /^(\d+)d(\d+)$/.exec(healDice).slice(1).map(Number);
      // Supreme Healing (Life Domain 17): every healing die counts as its highest number.
      const supreme = ch.supremeHealing;
      const rolls = supreme ? Array(hCount).fill(hSides) : WASD.dice.roll(hCount, hSides);
      if (supreme) lines.push('Supreme Healing: each healing die counts as its highest number.');
      const bonus = (r.heal.addMod ? mod : 0) + (r.heal.bonus || 0); // Regenerate: 4d8 + 15
      const total = Math.max(0, rolls.reduce((a, b) => a + b, 0) + bonus);
      lines.push(`Healing ${healDice}${bonus ? signed(bonus) : ''}: rolled ${rolls.join(', ')}${bonus ? `, ${signed(bonus)}` : ''} = ${total} hit points`);
      said.push(`heals ${total} hit points`);
    }
    if (r.pool) {
      const poolDice = dice(r.pool.dice, above > 0 ? above * Number(/^(\d+)d/.exec(r.upcast)[1]) : 0);
      const rolls = WASD.dice.roll(...(/^(\d+)d(\d+)$/.exec(poolDice).slice(1).map(Number)));
      const total = rolls.reduce((a, b) => a + b, 0);
      lines.push(`${poolDice}: rolled ${rolls.join(', ')} = ${total} ${r.pool.label}`);
      said.push(`${total} ${r.pool.label}`);
    }
    if (r.tempHp) {
      const rolls = WASD.dice.roll(...(/^(\d+)d(\d+)$/.exec(r.tempHp.dice).slice(1).map(Number)));
      const total = rolls.reduce((a, b) => a + b, 0) + r.tempHp.bonus + (r.upcastFlat || 0) * Math.max(0, above);
      lines.push(`Temporary hit points: ${r.tempHp.dice} rolled ${rolls.join(', ')}, +${r.tempHp.bonus + (r.upcastFlat || 0) * Math.max(0, above)} = ${total}`);
      said.push(`${total} temporary hit points`);
    }
    if (r.note) lines.push(r.note);
    if (d.concentration) lines.push(`Concentrating on ${name}.${ended ? ` ${ended} ends.` : ''}`);

    WASD.lastRoll = {
      title: `${name}: cast${how2}`,
      lines: lines.length ? lines : ['No roll needed. See the spell for its effect.'],
      total: totals.length ? `${totals.join(' + ')}` : '',
      note: '',
    };
    WASD.refresh();
    const after = used && WASD.spellSlots.shown(used.key);
    const left = after ? ` ${ORD[slot]}-level ${after.key === 'pact' ? 'pact ' : ''}slots left: ${after.total - after.used}.` : charge ? ` ${sp.charges.name}: ${charge.cost} spent, ${sp.charges.left - charge.cost} left.` : '';
    const summary = said.join('; ');
    WASD.announce(`Cast ${name}${how2}.${summary ? ` ${summary.charAt(0).toUpperCase()}${summary.slice(1)}.` : ''}${d.concentration ? ` Concentrating on ${name}.` : ''}${ended ? ` ${ended} ends.` : ''}${left}${spendsUse(sp, how) ? ` Back after ${restText(sp)}.` : ''}`);
  }

  const howOf = (v) => (v === 'ritual' || v === 'atwill' || v === 'pact' || /^c\d$/.test(v) ? v : Number(v));
  WASD.actions['cast-spell'] = (el) => {
    const sp = entry(el.dataset.spell);
    if (!sp || !sp.data) return;
    if (blocked()) { WASD.announce(whyNot(sp)); return; }
    if (sp.level === 0 && !sp.charges) { cast(sp.key, null); return; }
    const opts = ways(sp);
    if (!opts.length) { WASD.announce(whyNot(sp)); return; }
    if (opts.length === 1) { cast(sp.key, howOf(opts[0].value)); return; }
    // Several ways to cast: ask which, in the step-by-step dialog (one step).
    WASD.wizard.open({
      title: `Cast ${sp.name}`,
      finishLabel: 'Cast',
      opener: el,
      initial: { castHow: opts[0].value },
      steps: [{
        title: `Cast ${sp.name}`,
        render: ({ fields: f }) => `
          <p>${WASD.esc(WASD.spellPicker.facts(sp.data))}</p>
          ${sp.data.higher ? `<p class="hint" data-keep-words><strong>At Higher Levels.</strong> ${WASD.esc(sp.data.higher)}</p>` : ''}
          <fieldset class="choices">
            <legend>Cast it with</legend>
            ${opts.map((o) => `<div class="choice"><input type="radio" name="castHow" id="cast-how-${o.value}" value="${o.value}"${f.castHow === o.value ? ' checked' : ''}><label for="cast-how-${o.value}">${WASD.esc(o.label)}</label></div>`).join('')}
          </fieldset>`,
        validate: ({ fields: f }) => (f.castHow ? null : { message: 'Choose how to cast it.', field: `cast-how-${opts[0].value}` }),
      }],
      onFinish({ fields: f }) { cast(sp.key, howOf(f.castHow)); },
      onCancel() { WASD.announce(`${sp.name} not cast.`); },
    });
  };

  WASD.actions['end-concentration'] = () => {
    const sc = WASD.character.spellcasting;
    const name = sc && sc.concentrating;
    if (!name) return;
    WASD.updateCharacter((raw) => { raw.spellcasting.concentrating = null; });
    WASD.announce(`Concentration on ${name} ended.`);
  };

  /** "Concentrating on Bless" line with an End button. `id` keeps ids unique per card. */
  WASD.concentrationHTML = function (id) {
    const sc = WASD.character.spellcasting;
    if (!sc || !sc.concentrating) return '';
    return `<p class="callout concentration">${WASD.icon('star')}<span>Concentrating on <strong>${WASD.esc(sc.concentrating)}</strong>.</span>
      <button type="button" class="btn btn--small" id="${id}" data-action="end-concentration">End concentration</button></p>`;
  };

  WASD.spellCast = { cast, castable, whyNot, restText, castOptions, tier, dice };
})(window.WASD);
