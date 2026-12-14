/*
 * powers.js: class powers as buttons (2014 rules, checked against the SRD 5.1 text).
 *
 * A power spends its resource and does what it says: Second Wind heals, Rage adds its damage and
 * advantage until it ends, Arcane Recovery gives slots back, Stunning Strike tells you the DC.
 *   POWERS      shown on the Combat card. One with `own: true` is the Use button of its resource
 *               (Rage, Second Wind...); the others are listed under "Class powers".
 *   AFTER_ROLL  change a check or save after you see it (Indomitable, Dark One's Own Luck...):
 *               buttons under "Last roll" on the Abilities and Skills cards.
 * Each power: { id, name, cls or race, sub (needs the subclass), from (level), res + cost, text(x),
 *   needs(x) -> why it can't be used now ('' = it can), run(x, p, el), atZero: usable at 0 hit points }
 * x is the character as the power sees it: for a class power, x.level is the level in that class and
 * x.spellDC is that class's save DC (they differ from the character's only with several classes).
 * Powers that stay on (rage, frenzy, reckless, sacred, and a content pack's) are saved in raw.combat.active; their effect
 * on the numbers is in js/core/rules.js.
 */
(function (WASD) {
  'use strict';

  const { signed, esc } = WASD;
  const ORD = ['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th'];
  const sum = (list) => list.reduce((a, b) => a + b, 0);

  /** Everything a power needs to know about the character now. */
  function context() {
    const ch = WASD.character;
    const mod = (k) => ch.abilities.find((a) => a.key === k).mod;
    const inClass = (list, name) => list.find((c) => c.name === name);
    return {
      ch,
      mod,
      track: (label) => ((ch.classTrack || []).find((t) => t.label === label) || {}).value,
      name: ch.identity.name,
      level: ch.identity.level,
      cls: (name) => inClass(ch.identity.classes, name), // { name, level, subclass }, or undefined without that class
      dcOf: (name) => (inClass((ch.spellcasting || {}).classes || [], name) || { saveDC: 0 }).saveDC,
      hp: ch.combat.hp,
      active: WASD.raw.combat.active || {},
      slots: ch.spellcasting ? ch.spellcasting.slots : [],
      spellDC: ch.spellcasting ? ch.spellcasting.saveDC : 0,
      kiDC: 8 + ch.proficiencyBonus + mod('wis'),
      res: (id) => ch.combat.resources.find((r) => r.id === id),
    };
  }

  /** The character as power p sees it. */
  const at = (p, x) => (p.cls ? { ...x, level: (x.cls(p.cls) || { level: 0 }).level, spellDC: x.dcOf(p.cls) } : x);

  // ---------- Shared pieces ----------

  const resource = (p) => p.res && WASD.character.combat.resources.find((r) => r.id === p.res);
  /** Spend a power's cost (inside updateCharacter). Unlimited resources (Rage at 20) cost nothing. */
  function pay(raw, p) {
    const r = resource(p);
    if (r && !r.unlimited) WASD.combat.setUsed(raw, p.res, r.used + (p.cost || 1));
  }
  /** "Ki points: 3 of 5 left." after paying, or '' for free and unlimited powers. */
  function leftText(p) {
    const r = resource(p);
    return r && !r.unlimited ? ` ${r.name}: ${r.left} of ${r.max} left.` : '';
  }
  const UNITS = { ki: 'ki point', sorcery: 'sorcery point', inspiration: 'Bardic Inspiration', channel: 'Channel Divinity', rage: 'Rage' };
  function costText(p) {
    if (p.costLabel) return p.costLabel;
    if (!p.res) return 'No cost';
    const n = p.cost || 1;
    return `${n} ${UNITS[p.res]}${n > 1 ? 's' : ''}`;
  }

  /** Spend it and say what happens; the player does the rest. */
  const tell = (x, p) => {
    WASD.updateCharacter((raw) => pay(raw, p));
    WASD.announce(`${p.name}: ${p.text(x)}${leftText(p)}`);
  };
  /** Spend it and regain hit points: an optional die plus a bonus. */
  const heal = (die, bonus) => (x, p) => {
    const rolled = die ? WASD.dice.roll(1, die)[0] : 0;
    const add = bonus(x);
    const n = Math.max(0, rolled + add);
    WASD.updateCharacter((raw) => pay(raw, p));
    const got = WASD.combat.healSelf(n, p.name);
    const { hp } = WASD.character.combat;
    WASD.combat.showRoll(
      { title: p.name, lines: [die ? `1d${die} rolled ${rolled}, ${signed(add)}` : 'No roll needed'], total: `${n} hit points` },
      `${p.name}: ${die ? `rolled ${rolled}, ${signed(add)}, ` : ''}regained ${got} HP. HP ${hp.current} of ${hp.max}.${leftText(p)}`,
    );
  };
  /** Spend it and roll some dice. sides can depend on the level (Bardic Inspiration). */
  const roll = (count, sides, bonus, what) => (x, p) => {
    const s = typeof sides === 'function' ? sides(x) : sides;
    const add = bonus ? bonus(x) : 0;
    const rolls = WASD.dice.roll(count, s);
    const total = sum(rolls) + add;
    WASD.updateCharacter((raw) => pay(raw, p));
    const how = `${count}d${s} rolled ${rolls.join(', ')}${add ? `, ${signed(add)}` : ''}`;
    WASD.combat.showRoll({ title: p.name, lines: [how], total: `${total} ${what}` }, `${p.name}: ${how}, total ${total} ${what}.${leftText(p)}`);
  };
  const fullHp = (x) => (x.hp.current >= x.hp.max ? 'You are at full hit points.' : '');
  const dieSides = (label) => (x) => Number(String(x.track(label) || 'd6').slice(1));

  /** One question in the step-by-step dialog. */
  function ask({ title, finish, el, initial, render, validate, done }) {
    WASD.wizard.open({
      title,
      finishLabel: finish,
      opener: el,
      initial,
      steps: [{ title, render: ({ fields }) => render(fields), validate: ({ fields }) => (validate ? validate(fields) : null) }],
      onFinish: ({ fields }) => done(fields),
      onCancel() { WASD.announce(`${title} cancelled. Nothing was spent.`); },
    });
  }
  const radios = (name, legend, options, value) => `
    <fieldset class="choices"><legend>${esc(legend)}</legend>
      ${options.map((o) => `<div class="choice"><input type="radio" name="${name}" id="${name}-${o.value}" value="${o.value}"${String(value) === String(o.value) ? ' checked' : ''}><label for="${name}-${o.value}">${esc(o.label)}</label></div>`).join('')}
    </fieldset>`;

  // ---------- Powers that stay on ----------

  /**
   * End rage, reckless attack and sacred weapon (inside updateCharacter). A frenzy leaves one level
   * of exhaustion. Returns what ended, as a sentence ('' = nothing to say).
   */
  function endAll(raw) {
    const a = raw.combat.active || {};
    const said = [];
    if (a.rage) said.push('Rage ended.');
    if (a.rage && a.frenzy) {
      raw.combat.exhaustion = Math.min(6, (raw.combat.exhaustion || 0) + 1);
      said.push(`The frenzy leaves you with exhaustion level ${raw.combat.exhaustion}.`);
    }
    if (a.sacred) said.push('Sacred Weapon ended.');
    // A pack's power can stay on through rests (stays): it ends only when the player ends it.
    raw.combat.active = Object.fromEntries(((WASD.character || {}).packPowers || []).filter((q) => q.stays && a[q.id]).map((q) => [q.id, true]));
    return said.join(' ');
  }
  function startRage(x, p, frenzy) {
    let lost = '';
    WASD.updateCharacter((raw) => {
      pay(raw, p);
      raw.combat.active = { ...(raw.combat.active || {}), rage: true, frenzy };
      if (raw.spellcasting && raw.spellcasting.concentrating) { lost = raw.spellcasting.concentrating; raw.spellcasting.concentrating = null; }
    });
    const on = WASD.character.combat.active.find((a) => a.id === 'rage');
    WASD.announce(`${on.name}: ${on.text}${lost ? ` Concentration on ${lost} ends.` : ''}${leftText(p)}`);
  }
  function endRage() {
    let said = '';
    WASD.updateCharacter((raw) => { said = endAll(raw); });
    WASD.announce(said);
  }

  // ---------- Getting spell slots back ----------

  const slotField = (s) => `slot${s.key}`;
  /** "3rd-level" or "3rd-level pact": which slot this is. */
  const slotName = (s) => `${ORD[s.level]}-level${s.pact ? ' pact' : ''}`;
  /** Expended slots with a combined level up to half yours (Arcane Recovery, Natural Recovery). */
  function recoverSlots(x, p, el) {
    const budget = Math.ceil(x.level / 2);
    const spent = x.slots.filter((s) => s.level <= 5 && s.used > 0);
    const count = (f, s) => Number(f[slotField(s)] || 0);
    ask({
      title: p.name,
      finish: 'Get slots back',
      el,
      initial: {},
      render: (f) => `
        <p>Choose spent slots with a combined level of up to <strong>${budget}</strong> (half your ${esc(p.cls.toLowerCase())} level, rounded up). None can be 6th level or higher.</p>
        ${spent.map((s) => `
          <div class="field">
            <label for="${slotField(s)}">${slotName(s)} slots (${s.used} spent)</label>
            <select class="input" id="${slotField(s)}" name="${slotField(s)}">${Array.from({ length: Math.min(s.used, Math.floor(budget / s.level)) + 1 }, (_, i) => `<option value="${i}"${i === count(f, s) ? ' selected' : ''}>${i}</option>`).join('')}</select>
          </div>`).join('')}`,
      validate: (f) => {
        const n = sum(spent.map((s) => s.level * count(f, s)));
        if (!n) return { message: 'Choose at least one slot.', field: slotField(spent[0]) };
        return n > budget ? { message: `That is ${n} levels of slots. The most you can get back is ${budget}.`, field: slotField(spent[0]) } : null;
      },
      done: (f) => {
        WASD.updateCharacter((raw) => {
          pay(raw, p);
          spent.forEach((s) => { WASD.spellSlots.rawSlot(raw, s.key).used = s.used - count(f, s); });
        });
        const got = spent.filter((s) => count(f, s)).map((s) => `${count(f, s)} of ${ORD[s.level]} level`);
        WASD.announce(`${p.name}: spell slots back, ${WASD.listNames(got)}.`);
      },
    });
  }
  const noSpentSlots = (x) => (x.slots.some((s) => s.level <= 5 && s.used > 0) ? '' : 'No spent slots to get back.');
  const openSlots = (x) => x.slots.filter((s) => s.total > s.used);
  const spendSlot = (raw, s) => { WASD.spellSlots.rawSlot(raw, s.key).used = s.used + 1; };
  const SLOT_COST = { 1: 2, 2: 3, 3: 5, 4: 6, 5: 7 }; // SRD table: Creating Spell Slots

  // ---------- Small lookups ----------

  /** Relentless Rage: DC 10, and 5 more for each use since the last rest. */
  const relentlessDC = () => 10 + 5 * ((WASD.raw.combat.resourcesUsed || {}).relentlessrage || 0);
  const dead = () => WASD.character.combat.deathSaves.failures >= 3;
  const breathAttack = () => WASD.character.combat.attacks.find((a) => a.id === 'breath');
  /** Attacks of the weapons you hold, without the two-handed and off-hand rows. */
  const heldWeapons = () => WASD.character.combat.attacks.filter((a) => WASD.raw.combat.attacks.some((r) => r.id === a.id && r.itemId));
  const sacredBonus = (x) => signed(Math.max(1, x.mod('cha')));
  const blessing = (x) => Math.max(1, x.mod('cha') + x.level);

  // ---------- The powers ----------

  const POWERS = [
    // Barbarian
    { id: 'rage', name: 'Rage', cls: 'Barbarian', from: 1, res: 'rage', own: true,
      isOn: (x) => !!x.active.rage, onLabel: 'End rage', offLabel: 'Start rage',
      text: () => 'Bonus action, lasts 1 minute.',
      run: (x, p) => (x.active.rage ? endRage() : startRage(x, p, false)) },
    { id: 'frenzy', name: 'Frenzied rage', cls: 'Barbarian', sub: true, from: 3, res: 'rage', offLabel: 'Start',
      text: () => 'Start a rage with a frenzy: a bonus action melee attack on each later turn. When the rage ends, you gain one level of exhaustion.',
      needs: (x) => (x.active.rage ? 'You are already raging.' : ''),
      run: (x, p) => startRage(x, p, true) },
    { id: 'reckless', name: 'Reckless Attack', cls: 'Barbarian', from: 2, toggle: true,
      isOn: (x) => !!x.active.reckless,
      text: () => 'Advantage on your Strength melee weapon attacks this turn; attacks against you have advantage until your next turn. Turn it off when your turn ends.',
      run: (x) => {
        const on = !x.active.reckless;
        WASD.updateCharacter((raw) => { raw.combat.active = { ...(raw.combat.active || {}), reckless: on }; });
        WASD.announce(on ? 'Reckless Attack on. Your Strength melee weapon attacks have advantage, and attacks against you have advantage.' : 'Reckless Attack off.');
      } },
    { id: 'relentlessrage', name: 'Relentless Rage', cls: 'Barbarian', from: 11, atZero: true, offLabel: 'Roll save',
      text: () => `When you drop to 0 hit points while raging: Constitution save, DC ${relentlessDC()}, to have 1 hit point instead. The DC goes up by 5 each time until a rest.`,
      needs: (x) => {
        if (x.hp.current > 0) return 'Only at 0 hit points.';
        if (!x.active.rage) return 'Only while raging.';
        return dead() ? 'Not after dying outright.' : '';
      },
      run: (x, p) => {
        const dc = relentlessDC();
        const con = x.ch.abilities.find((a) => a.key === 'con');
        const d = WASD.d20(con.saveEffects);
        const total = d.roll + con.save;
        const success = total >= dc;
        let ended = '';
        // Failed, but Relentless Endurance (Half-Orc) can still keep you up: the rage goes on for now.
        const other = POWERS.find((q) => q.atZero && q !== p && has(q, x) && !whyNot(q, x));
        WASD.updateCharacter((raw) => {
          WASD.combat.setUsed(raw, 'relentlessrage', (dc - 10) / 5 + 1);
          if (!success) ended = other ? `You can still use ${other.name}.` : endAll(raw);
        });
        if (success) WASD.combat.healSelf(1, p.name);
        const how = `rolled ${d.text}, ${signed(con.save)}, total ${total} against DC ${dc}`;
        WASD.combat.showRoll({ title: p.name, lines: [how], total: success ? 'Success: 1 hit point' : 'Failure' },
          `${p.name}: ${how}. ${success ? `Success: ${x.name} has 1 hit point and keeps raging.` : `Failure. ${ended}`}`);
      } },

    // Bard
    { id: 'cuttingwords', name: 'Cutting Words', cls: 'Bard', sub: true, from: 3, res: 'inspiration',
      text: () => 'Reaction: subtract your die from an attack roll, ability check or damage roll of a creature you can see within 60 feet.',
      run: roll(1, dieSides('Bardic Inspiration die'), null, 'to subtract') },
    { id: 'songofrest', name: 'Song of Rest', cls: 'Bard', from: 2, offLabel: 'Roll',
      text: () => 'At the end of a short rest, you and friends who spent hit dice each regain this many extra hit points.',
      run: roll(1, dieSides('Song of Rest die'), null, 'extra hit points each') },

    // Cleric
    { id: 'turnundead', name: 'Turn Undead', cls: 'Cleric', from: 2, res: 'channel', run: tell,
      text: (x) => `Action: each undead within 30 feet that can see or hear you makes a Wisdom save, DC ${x.spellDC}, or is turned for 1 minute or until it takes damage.` },
    { id: 'preservelife', name: 'Preserve Life', cls: 'Cleric', sub: true, from: 2, res: 'channel', run: tell,
      text: (x) => `Action: share ${5 * x.level} hit points among creatures within 30 feet, none above half its maximum. For your own share, use Heal.` },
    { id: 'intervention', name: 'Divine Intervention', cls: 'Cleric', from: 10, res: 'intervention', own: true, offLabel: 'Ask',
      text: (x) => (x.level >= 20 ? 'Your deity answers, no roll needed.' : `Rolls d100: on ${x.level} or lower, your deity answers.`),
      run: (x, p) => {
        const r = x.level >= 20 ? null : WASD.dice.roll(1, 100)[0];
        const yes = r === null || r <= x.level;
        WASD.updateCharacter((raw) => pay(raw, p));
        WASD.combat.showRoll(
          { title: p.name, lines: [r === null ? 'No roll needed at level 20' : `d100 rolled ${r}, needs ${x.level} or lower`], total: yes ? 'Answered' : 'No answer' },
          `${p.name}: ${r === null ? '' : `rolled ${r}. `}${yes ? 'Your deity answers. You can’t use this again for 7 days.' : 'No answer. Try again after a long rest.'}`,
        );
      } },

    // Paladin
    { id: 'divinesmite', name: 'Divine Smite', cls: 'Paladin', from: 2, costLabel: '1 spell slot',
      text: () => 'When a melee weapon attack hits: 2d8 extra radiant damage, 1d8 more for each slot level above 1st (up to 5d8), and 1d8 more against undead and fiends.',
      needs: (x) => (openSlots(x).length ? '' : 'No spell slots left.'),
      run: (x, p, el) => {
        const open = openSlots(x);
        const crit = WASD.combat.isCrit();
        const dice = (level) => Math.min(5, 1 + level);
        ask({
          title: p.name,
          finish: 'Smite',
          el,
          initial: { smiteSlot: String(open[0].key), smiteFoe: 'no' },
          render: (f) => `
            ${crit ? '<p class="callout">Critical hit is on, so the smite dice are doubled too.</p>' : ''}
            ${radios('smiteSlot', 'Spell slot to spend', open.map((s) => ({ value: s.key, label: `${ORD[s.level]} level${s.pact ? ' (pact)' : ''}: ${dice(s.level)}d8 (${s.total - s.used} of ${s.total} left)` })), f.smiteSlot)}
            ${radios('smiteFoe', 'Is the target undead or a fiend?', [{ value: 'no', label: 'No' }, { value: 'yes', label: 'Yes: 1d8 more' }], f.smiteFoe)}`,
          done: (f) => {
            const slot = open.find((s) => String(s.key) === f.smiteSlot);
            const n = (dice(slot.level) + (f.smiteFoe === 'yes' ? 1 : 0)) * (crit ? 2 : 1);
            const rolls = WASD.dice.roll(n, 8);
            WASD.updateCharacter((raw) => spendSlot(raw, slot));
            WASD.combat.showRoll({ title: p.name, lines: [`${n}d8 radiant: rolled ${rolls.join(', ')}`], total: `${sum(rolls)} radiant`, note: 'Add it to the weapon’s damage.' },
              `Divine Smite with ${slot.level === 8 ? 'an' : 'a'} ${slotName(slot)} slot: ${n}d8, total ${sum(rolls)} radiant damage.`);
          },
        });
      } },
    { id: 'layself', name: 'Lay on Hands on yourself', cls: 'Paladin', from: 1, costLabel: 'From the pool', offLabel: 'Heal',
      text: () => 'Action: heal yourself from the Lay on Hands pool. For someone else, use Spend.',
      needs: (x) => (x.res('layonhands').left ? fullHp(x) : 'The pool is empty.'),
      run: (x, p, el) => {
        const most = Math.min(x.res('layonhands').left, x.hp.max - x.hp.current);
        ask({
          title: 'Lay on Hands',
          finish: 'Heal',
          el,
          initial: { layAmount: String(most) },
          render: (f) => `
            <div class="field field--narrow"><label for="layAmount">Hit points to restore (1 to ${most})</label>
              <input class="input" type="number" inputmode="numeric" min="1" max="${most}" step="1" id="layAmount" name="layAmount" value="${esc(f.layAmount)}"></div>`,
          validate: (f) => (/^\d+$/.test(f.layAmount || '') && Number(f.layAmount) >= 1 && Number(f.layAmount) <= most
            ? null : { message: `Enter a whole number from 1 to ${most}.`, field: 'layAmount' }),
          done: (f) => {
            const spend = { res: 'layonhands', cost: Number(f.layAmount) };
            WASD.updateCharacter((raw) => pay(raw, spend));
            WASD.combat.healSelf(spend.cost, 'Lay on Hands');
            WASD.announce(`Lay on Hands: regained ${spend.cost} HP. HP ${WASD.character.combat.hp.current} of ${WASD.character.combat.hp.max}.${leftText(spend)}`);
          },
        });
      } },
    { id: 'sacredweapon', name: 'Sacred Weapon', cls: 'Paladin', sub: true, from: 3, res: 'channel',
      isOn: (x) => !!x.active.sacred, onLabel: 'End',
      text: (x) => `Action: for 1 minute, ${sacredBonus(x)} to attack rolls with one weapon you hold.`,
      needs: () => (heldWeapons().length ? '' : 'Equip a weapon first.'),
      run: (x, p, el) => {
        if (x.active.sacred) {
          WASD.updateCharacter((raw) => { delete raw.combat.active.sacred; });
          WASD.announce('Sacred Weapon ended.');
          return;
        }
        const held = heldWeapons();
        const start = (id) => {
          WASD.updateCharacter((raw) => { pay(raw, p); raw.combat.active = { ...(raw.combat.active || {}), sacred: id }; });
          WASD.announce(`Sacred Weapon: ${held.find((a) => a.id === id).name} has ${sacredBonus(x)} to hit for 1 minute.${leftText(p)}`);
        };
        if (held.length === 1) { start(held[0].id); return; }
        ask({
          title: p.name,
          finish: 'Start',
          el,
          initial: { sacredId: held[0].id },
          render: (f) => radios('sacredId', 'Which weapon?', held.map((a) => ({ value: a.id, label: a.name })), f.sacredId),
          done: (f) => start(f.sacredId),
        });
      } },
    { id: 'turnunholy', name: 'Turn the Unholy', cls: 'Paladin', sub: true, from: 3, res: 'channel', run: tell,
      text: (x) => `Action: each fiend or undead within 30 feet that can hear you makes a Wisdom save, DC ${x.spellDC}, or is turned for 1 minute or until it takes damage.` },

    // Druid and Wizard
    { id: 'naturalrecovery', name: 'Natural Recovery', cls: 'Druid', sub: true, from: 2, res: 'naturalrecovery', own: true, offLabel: 'Choose slots', text: () => '', needs: noSpentSlots, run: recoverSlots },
    { id: 'arcanerecovery', name: 'Arcane Recovery', cls: 'Wizard', from: 1, res: 'arcanerecovery', own: true, offLabel: 'Choose slots', text: () => '', needs: noSpentSlots, run: recoverSlots },

    // Fighter
    { id: 'secondwind', name: 'Second Wind', cls: 'Fighter', from: 1, res: 'secondwind', own: true, needs: fullHp,
      text: (x) => `Bonus action: regain 1d10 + ${x.level} hit points.`,
      run: heal(10, (x) => x.level) },
    { id: 'survivor', name: 'Survivor', cls: 'Fighter', sub: true, from: 18, offLabel: 'Heal',
      text: (x) => `At the start of your turn, at half your hit points or less: regain ${5 + x.mod('con')}.`,
      needs: (x) => (x.hp.current > x.hp.max / 2 ? 'Only at half your hit points or less.' : ''),
      run: heal(0, (x) => 5 + x.mod('con')) },

    // Monk
    { id: 'flurry', name: 'Flurry of Blows', cls: 'Monk', from: 2, res: 'ki', run: tell, text: () => 'After the Attack action: two unarmed strikes as a bonus action.' },
    { id: 'patient', name: 'Patient Defense', cls: 'Monk', from: 2, res: 'ki', run: tell, text: () => 'Dodge as a bonus action.' },
    { id: 'stepwind', name: 'Step of the Wind', cls: 'Monk', from: 2, res: 'ki', run: tell, text: () => 'Disengage or Dash as a bonus action, and your jump distance doubles this turn.' },
    { id: 'deflect', name: 'Deflect Missiles', cls: 'Monk', from: 3, offLabel: 'Roll',
      text: (x) => `Reaction, when a ranged weapon attack hits you: reduce the damage by 1d10 + ${x.mod('dex') + x.level}. At 0 you can catch the missile, and throw it back for 1 ki point.`,
      run: roll(1, 10, (x) => x.mod('dex') + x.level, 'less damage') },
    { id: 'stunning', name: 'Stunning Strike', cls: 'Monk', from: 5, res: 'ki', run: tell,
      text: (x) => `When a melee weapon attack hits: the target makes a Constitution save, DC ${x.kiDC}, or is stunned until the end of your next turn.` },
    { id: 'wholeness', name: 'Wholeness of Body', cls: 'Monk', sub: true, from: 6, res: 'wholeness', own: true, needs: fullHp,
      text: (x) => `Action: regain ${3 * x.level} hit points.`,
      run: heal(0, (x) => 3 * x.level) },
    { id: 'quivering', name: 'Quivering Palm', cls: 'Monk', sub: true, from: 17, res: 'ki', cost: 3, run: tell,
      text: (x) => `When an unarmed strike hits: start vibrations that last ${x.level} days. End them with an action: Constitution save, DC ${x.kiDC}, or 0 hit points; 10d10 necrotic damage on a success.` },
    { id: 'emptybody', name: 'Empty Body', cls: 'Monk', from: 18, res: 'ki', cost: 4,
      text: () => 'Action: invisible for 1 minute (switches on the Invisible condition), with resistance to all damage but force.',
      run: (x, p) => {
        WASD.updateCharacter((raw) => {
          pay(raw, p);
          raw.combat.conditions = (raw.combat.conditions || []).filter((c) => c !== 'invisible').concat('invisible');
        });
        WASD.announce(`Empty Body: you are invisible for 1 minute, with resistance to all damage but force. Remove the Invisible condition when it ends.${leftText(p)}`);
      } },

    // Sorcerer
    { id: 'makeslot', name: 'Create a spell slot', cls: 'Sorcerer', from: 2, costLabel: '2 to 7 sorcery points', offLabel: 'Choose',
      text: () => 'Bonus action (Flexible Casting): a 1st-level slot costs 2 points, 2nd 3, 3rd 5, 4th 6, 5th 7. It is gone after a long rest.',
      needs: (x) => (x.res('sorcery').left >= 2 ? '' : 'You need at least 2 sorcery points.'),
      run: (x, p, el) => {
        const { left } = x.res('sorcery');
        ask({
          title: p.name,
          finish: 'Create slot',
          el,
          initial: { makeLevel: '1' },
          render: (f) => radios('makeLevel', `Level of the slot (${left} sorcery points left)`,
            [1, 2, 3, 4, 5].filter((n) => SLOT_COST[n] <= left).map((n) => ({ value: n, label: `${ORD[n]} level: ${SLOT_COST[n]} points` })), f.makeLevel),
          done: (f) => {
            const n = Number(f.makeLevel);
            WASD.updateCharacter((raw) => {
              pay(raw, { res: 'sorcery', cost: SLOT_COST[n] });
              const slot = WASD.spellSlots.rawSlot(raw, n);
              slot.extra = (slot.extra || 0) + 1;
            });
            const s = WASD.spellSlots.shown(n);
            WASD.announce(`Created a ${ORD[n]}-level spell slot: ${s.total - s.used} of ${s.total} left.${leftText({ res: 'sorcery' })}`);
          },
        });
      } },
    { id: 'sellslot', name: 'Turn a slot into sorcery points', cls: 'Sorcerer', from: 2, costLabel: '1 spell slot', offLabel: 'Choose',
      text: () => 'Bonus action (Flexible Casting): gain points equal to the slot’s level, never above your maximum.',
      needs: (x) => {
        if (!openSlots(x).length) return 'No spell slots left.';
        return x.res('sorcery').used ? '' : 'Your sorcery points are full.';
      },
      run: (x, p, el) => {
        const open = openSlots(x);
        const { used } = x.res('sorcery');
        const gain = (level) => Math.min(level, used);
        ask({
          title: p.name,
          finish: 'Get points',
          el,
          initial: { sellLevel: String(open[0].key) },
          render: (f) => radios('sellLevel', 'Slot to spend',
            open.map((s) => ({ value: s.key, label: `${ORD[s.level]} level${s.pact ? ' (pact)' : ''}: ${gain(s.level)} point${gain(s.level) === 1 ? '' : 's'} (${s.total - s.used} of ${s.total} left)` })), f.sellLevel),
          done: (f) => {
            const slot = open.find((s) => String(s.key) === f.sellLevel);
            const n = slot.level;
            WASD.updateCharacter((raw) => { spendSlot(raw, slot); WASD.combat.setUsed(raw, 'sorcery', used - gain(n)); });
            WASD.announce(`Spent a ${slotName(slot)} slot for ${gain(n)} sorcery point${gain(n) === 1 ? '' : 's'}.${leftText({ res: 'sorcery' })}`);
          },
        });
      } },
    // Metamagic options you chose. Twinned Spell costs the spell's level, so it uses Spend on the pool.
    ...[['careful', 1], ['distant', 1], ['empowered', 1], ['extended', 1], ['heightened', 3], ['quickened', 2], ['subtle', 1]].map(([id, cost]) => {
      const option = WASD.CHOICE_GROUPS.metamagic.options.find((o) => o.id === id);
      const text = option.summary.replace(/^\d sorcery points?: /, '');
      return { id: `meta-${id}`, name: option.name, cls: 'Sorcerer', from: 3, res: 'sorcery', cost, run: tell,
        text: () => text.charAt(0).toUpperCase() + text.slice(1),
        when: (x) => x.ch.choices.some((g) => g.id === 'metamagic' && g.picks.some((k) => k.id === id)) };
    }),
    { id: 'presence', name: 'Draconic Presence', cls: 'Sorcerer', sub: true, from: 18, res: 'sorcery', cost: 5, run: tell,
      text: (x) => `Action, 1 minute, concentration: hostile creatures that start their turn within 60 feet make a Wisdom save, DC ${x.spellDC}, or are charmed or frightened (your choice).` },

    // Warlock
    { id: 'blessing', name: 'Dark One’s Blessing', cls: 'Warlock', sub: true, from: 1, offLabel: 'Gain',
      text: (x) => `When you bring a hostile creature to 0 hit points: ${blessing(x)} temporary hit points.`,
      run: (x, p) => {
        WASD.combat.setTemp(blessing(x), p.name);
        WASD.announce(`${p.name}: you have ${WASD.raw.combat.hp.temp} temporary HP.`);
      } },
    { id: 'hurl', name: 'Hurl Through Hell', cls: 'Warlock', sub: true, from: 14, res: 'hurl', own: true,
      text: () => 'When an attack hits: the target is gone until the end of your next turn, then takes 10d10 psychic damage unless it is a fiend.',
      run: roll(10, 10, null, 'psychic damage') },
    { id: 'eldritchmaster', name: 'Eldritch Master', cls: 'Warlock', from: 20, res: 'eldritchmaster', own: true,
      text: () => 'Takes 1 minute: all your Pact Magic slots come back.',
      needs: (x) => (x.slots.some((s) => s.pact && s.used) ? '' : 'Your pact slots are full.'),
      run: (x, p) => {
        WASD.updateCharacter((raw) => { pay(raw, p); x.slots.filter((s) => s.pact).forEach((s) => { WASD.spellSlots.rawSlot(raw, s.key).used = 0; }); });
        WASD.announce('Eldritch Master: all Pact Magic slots are back.');
      } },

    // Races
    { id: 'relentless', name: 'Relentless Endurance', race: 'Half-Orc', from: 1, res: 'relentless', own: true, atZero: true,
      text: () => 'When you drop to 0 hit points but aren’t killed outright: have 1 hit point instead.',
      needs: (x) => {
        if (x.hp.current > 0) return 'Only at 0 hit points.';
        return dead() ? 'Not after dying outright.' : '';
      },
      run: (x, p) => {
        WASD.updateCharacter((raw) => pay(raw, p));
        WASD.combat.healSelf(1, p.name);
        WASD.announce(`Relentless Endurance: ${x.name} has 1 hit point.`);
      } },
    { id: 'wildshape', name: 'Wild Shape', cls: 'Druid', from: 2, res: 'wildshape', own: true,
      isOn: (x) => !!x.ch.combat.wildshape, onLabel: 'Turn back', offLabel: 'Choose a beast',
      text: (x) => (x.ch.combat.wildshape ? `You are in another form: ${x.ch.combat.wildshape.beast.name}. Turning back is a bonus action.` : `${WASD.wildShape.rulesOf(WASD.raw).bonusAction ? 'Bonus action' : 'Action'}: take the form of a beast for up to ${WASD.wildShape.hoursText(x.level)}.`),
      run: (x, p, el) => (x.ch.combat.wildshape ? WASD.wildShape.end() : WASD.wildShape.choose(el, x.level)) },
    { id: 'breath', name: 'Breath Weapon', race: 'Dragonborn', from: 1, res: 'breath', own: true, text: () => 'Action: rolls the damage.',
      needs: () => (breathAttack() ? '' : 'This character has no draconic ancestry.'),
      run: (x, p) => {
        const a = breathAttack();
        const [part] = WASD.dice.rollParts(a.damage);
        WASD.updateCharacter((raw) => pay(raw, p));
        WASD.combat.showRoll({ title: p.name, lines: [`${part.dice} ${part.type}: rolled ${part.rolls.join(', ')}`], total: `${part.total} ${part.type}`, note: `${a.note}.` },
          `Breath Weapon: ${part.total} ${part.type} damage. ${a.note}.`);
      } },
  ];

  const has = (p, x) => at(p, x).level >= p.from
    && (!p.race || p.race === x.ch.identity.race)
    && (!p.sub || x.cls(p.cls).subclass === WASD.classData[p.cls].subclass.name)
    && (!p.res || !!x.res(p.res))
    && (!p.when || p.when(x));

  /** Why a power can't be used now ('' = it can). Something that is on can always be ended. */
  function whyNot(p, x) {
    if (p.isOn && p.isOn(x)) return '';
    const r = p.res && x.res(p.res);
    if (r && !r.unlimited && !p.free && r.left < (p.cost || 1)) return 'Not enough left.';
    if (x.hp.current === 0 && !p.atZero) return 'Not at 0 hit points.';
    return p.needs ? p.needs(at(p, x)) : '';
  }
  function run(p, x, el) {
    const no = whyNot(p, x);
    if (no) WASD.announce(`${p.name}: ${no}`);
    else p.run(at(p, x), p, el);
  }
  const label = (p, x) => (p.isOn && p.isOn(x) && p.onLabel ? p.onLabel : p.offLabel || 'Use');
  /** The button's full name. It starts with the visible label, so voice control can use it. */
  function fullName(p, x) {
    const l = label(p, x);
    return l.toLowerCase().includes(p.name.toLowerCase()) ? l : `${l} ${p.name}`;
  }
  const textOf = (p, x) => p.text(at(p, x));
  /**
   * Powers from content packs (js/core/rules.js: ch.packPowers), switched on and off like Rage. One that spends a counter is
   * that counter's Use button; one that spends nothing is listed under Class powers as a toggle. When something else has
   * the counter's button (Wild Shape, or another power with the same counter), it is listed there with its cost.
   * Of a group only one is on at a time. A feat's powers work the same, without a class (cls is '').
   */
  function packPowers(x) {
    const all = x.ch.packPowers || [];
    const counter = (q) => q.spends && x.ch.combat.resources.find((y) => y.name.toLowerCase() === q.spends.toLowerCase());
    return all.map((q) => {
      const r = counter(q);
      const shared = !!r && (POWERS.some((p) => p.own && p.res === r.id) || all.some((y) => y !== q && counter(y) === r));
      const free = q.freeSwitch && all.some((y) => y !== q && y.on && y.group && y.group === q.group);
      return {
        id: q.id, name: q.name, cls: q.cls, feat: q.feat, from: q.level, ...(r ? { res: r.id, own: !shared, free, costLabel: free ? 'No cost now' : `1 use of ${r.name}` } : { toggle: true }),
        isOn: (y) => !!y.active[q.id], onLabel: `End ${q.name}`, offLabel: `Start ${q.name}`,
        text: () => [q.text, q.blocked.length ? `No benefits while you have ${WASD.listNames(q.blocked, 'or')}.` : ''].filter(Boolean).join(' '),
        run: (y, p) => togglePack(y, p, q),
      };
    });
  }
  function togglePack(x, p, q) {
    const on = !x.active[q.id];
    const others = on && q.group ? x.ch.packPowers.filter((y) => y.id !== q.id && y.group === q.group && y.on) : [];
    if (on && q.temp) WASD.combat.setTemp(q.temp, q.name);
    WASD.updateCharacter((raw) => {
      if (on && !p.free) pay(raw, p);
      const a = { ...(raw.combat.active || {}) };
      others.forEach((y) => { delete a[y.id]; });
      if (on) a[q.id] = true; else delete a[q.id];
      raw.combat.active = a;
    });
    const now = WASD.character.combat.active.find((a) => a.id === q.id);
    WASD.announce(on ? `${q.name} on: ${now ? now.text : ''}${others.length ? ` ${WASD.listNames(others.map((y) => y.name))} ended.` : ''}${q.temp ? ` ${WASD.character.combat.hp.temp} temporary hit points.` : ''}${leftText(p)}` : `${q.name} ended.`);
  }
  const allPowers = (x) => [...POWERS, ...packPowers(x)];
  const ownPower = (id, x) => allPowers(x).find((p) => p.own && p.res === id && has(p, x));

  WASD.actions.power = (el) => {
    const x = context();
    const p = allPowers(x).find((y) => y.id === el.dataset.power && has(y, x));
    if (p) run(p, x, el);
  };

  // ---------- Changing a check or save after the roll ----------

  /** Change the last check: new total and note, and remember the power so it can't be used on it twice. */
  function changeCheck(p, change, note) {
    const c = WASD.lastCheck;
    WASD.lastCheck = { ...c, ...change, note: [c.note, note].filter(Boolean).join(' '), changed: [...(c.changed || []), p.id] };
    WASD.rollLog.add({ title: `${c.what}, changed`, total: WASD.lastCheck.total, detail: note });
    WASD.showCheck();
  }
  const addDie = (sides) => (x, p) => {
    const { what, total } = WASD.lastCheck;
    const n = WASD.dice.roll(1, sides(x))[0];
    WASD.updateCharacter((raw) => pay(raw, p));
    changeCheck(p, { total: total + n }, `${p.name}: +${n}.`);
    WASD.announce(`${p.name}: d${sides(x)} rolled ${n}. ${what} total ${total + n}.${leftText(p)}`);
  };
  const reroll = (x, p) => {
    const { what, mod, opts, mode, skip } = WASD.lastCheck.again;
    WASD.updateCharacter((raw) => pay(raw, p));
    WASD.rollMode = mode; // the same advantage or disadvantage as the first roll
    WASD.rollSkip = skip;
    WASD.rollCheck(what, mod, { ...opts, prefix: `${p.name}, use the new roll. ` });
  };
  const AFTER_ROLL = [
    { id: 'indomitable', name: 'Indomitable', cls: 'Fighter', from: 9, res: 'indomitable', run: reroll,
      label: () => 'Failed? Reroll (Indomitable)', applies: (c) => c.save },
    { id: 'diamondsoul', name: 'Diamond Soul', cls: 'Monk', from: 14, res: 'ki', run: reroll,
      label: () => 'Failed? Reroll for 1 ki point (Diamond Soul)', applies: (c) => c.save },
    { id: 'darkluck', name: 'Dark One’s Own Luck', cls: 'Warlock', sub: true, from: 6, res: 'darkluck', run: addDie(() => 10),
      label: () => 'Add a d10 (Dark One’s Own Luck)', applies: () => true },
    { id: 'peerless', name: 'Peerless Skill', cls: 'Bard', sub: true, from: 14, res: 'inspiration', run: addDie(dieSides('Bardic Inspiration die')),
      label: (x) => `Add a ${x.track('Bardic Inspiration die')} for 1 Bardic Inspiration (Peerless Skill)`, applies: (c) => !c.save },
    { id: 'strokeofluck', name: 'Stroke of Luck', cls: 'Rogue', from: 20, res: 'strokeofluck',
      label: () => 'Failed? Count the d20 as 20 (Stroke of Luck)', applies: (c) => !c.save && c.roll < 20,
      run: (x, p) => {
        const { what, total, roll: rolled } = WASD.lastCheck;
        WASD.updateCharacter((raw) => pay(raw, p));
        changeCheck(p, { roll: 20, total: total + 20 - rolled }, 'Stroke of Luck: the d20 counts as 20.');
        WASD.announce(`Stroke of Luck: ${what} total ${total + 20 - rolled}.${leftText(p)}`);
      } },
  ];
  const usableNow = (x) => {
    const c = WASD.lastCheck;
    if (!c || c.failed) return [];
    return AFTER_ROLL.filter((p) => has(p, x) && x.res(p.res).left > 0 && p.applies(c) && !(c.changed || []).includes(p.id));
  };
  WASD.actions['after-roll'] = (el) => {
    const { power, key } = el.dataset;
    const x = context();
    const p = usableNow(x).find((y) => y.id === power);
    if (!p) return;
    p.run(at(p, x), p);
    // The button goes away when it can't be used again: move focus to the result.
    const result = document.getElementById(`last-check-${key}`);
    if (!document.getElementById(`after-${power}-${key}`) && result) result.focus();
  };

  // ---------- For the Combat card and the rolls ----------

  /** At 0 HP with nothing to keep you up: the rage and Sacred Weapon end. The undo entry can put them back. */
  function endWhenDown(undoEntry) {
    const a = WASD.raw.combat.active || {};
    if (!a.rage && !a.sacred) return '';
    undoEntry.before = { active: { ...a }, exhaustion: WASD.raw.combat.exhaustion || 0 };
    let said = '';
    WASD.updateCharacter((raw) => { said = endAll(raw); });
    return ` ${said}`;
  }

  WASD.powers = {
    endAll,
    /** The power behind a resource's Use button: { label, name, text, off }, or null if Use only counts. */
    forResource(id) {
      const x = context();
      const p = ownPower(id, x);
      if (!p) return null;
      const no = whyNot(p, x);
      const r = x.res(id);
      const shown = r.unlimited || r.left ? no : ''; // "0 of 1 left" already says why
      return { label: label(p, x), name: fullName(p, x), off: !!no, text: [textOf(p, x), shown].filter(Boolean).join(' ') };
    },
    /** Run the power behind a resource's Use button. False = there is none, so just count the use. */
    runFor(id, el) {
      const x = context();
      const p = ownPower(id, x);
      if (p) run(p, x, el);
      return !!p;
    },
    /** "Class powers" on the Combat card: the powers that aren't a resource's own Use button. */
    listHTML(h) {
      const x = context();
      const list = allPowers(x).filter((p) => !p.own && has(p, x));
      if (!list.length) return '';
      const row = (p) => {
        const no = whyNot(p, x);
        const on = !!p.isOn && p.isOn(x);
        const name = p.toggle ? p.name : fullName(p, x);
        return `
          <li class="resource-row">
            <span class="resource-row__info"><strong>${esc(p.name)}</strong> <span class="tag">${esc(costText(p))}</span><br>
              <span class="muted">${esc(textOf(p, x))}${no ? ` <strong>${esc(no)}</strong>` : ''}</span></span>
            <span class="resource-row__buttons"><button type="button" class="btn btn--small${p.toggle ? ' btn--toggle' : ''}" id="power-${p.id}" data-action="power" data-power="${p.id}"
              ${p.toggle ? `aria-pressed="${on}"` : `aria-label="${esc(name)}"`}${no ? ' aria-disabled="true"' : ''}>${esc(p.toggle ? p.name : label(p, x))}</button></span>
          </li>`;
      };
      return `
        <${h}>${list.some((p) => p.feat) ? 'Class and feat powers' : 'Class powers'}</${h}>
        <ul class="resource-list">${list.map(row).join('')}</ul>`;
    },
    /** Buttons under "Last roll" that change it. key keeps ids unique per card. */
    afterRollHTML(key) {
      const x = context();
      const list = usableNow(x);
      return list.length ? `<div class="button-row">${list.map((p) => `<button type="button" class="btn btn--small" id="after-${p.id}-${key}" data-action="after-roll" data-power="${p.id}" data-key="${key}">${esc(p.label(x))}</button>`).join('')}</div>` : '';
    },
    /** Just dropped to 0 HP: say what can keep you up, or end the rage. */
    onDown(undoEntry) {
      const x = context();
      const ways = POWERS.filter((p) => p.atZero && has(p, x) && !whyNot(p, x)).map((p) => p.name);
      return ways.length ? ` You can use ${ways.join(' or ')} now.` : endWhenDown(undoEntry);
    },
    /** Rolling initiative with nothing left: Perfect Self (Monk 20), Superior Inspiration (Bard 20). */
    onInitiative() {
      const x = context();
      const rule = [
        { cls: 'Monk', res: 'ki', n: 4, text: 'Perfect Self: you regain 4 ki points.' },
        { cls: 'Bard', res: 'inspiration', n: 1, text: 'Superior Inspiration: you regain one use of Bardic Inspiration.' },
      ].find((k) => at(k, x).level >= 20);
      const r = rule && x.res(rule.res);
      if (!r || r.left > 0) return '';
      WASD.updateCharacter((raw) => WASD.combat.setUsed(raw, rule.res, r.max - rule.n));
      return rule.text;
    },
  };
})(window.WASD);
