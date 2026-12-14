/*
 * check-parts.js: checking a content pack, the building blocks: text, numbers, dice, and the parts that several kinds
 * of entry have (attacks, powers, companions, bonuses, limited uses, picks, spellcasting).
 *
 * Everything read from a file or from storage is checked: each function copies only the fields in
 * docs/content-pack-format.md and refuses anything that is wrong (fail), so the rest of the app can trust it.
 */
(function (WASD) {
  'use strict';

  const { MAX, DAMAGE, ABILITIES, ABILITY_NAMES, DIE_SIZES, SKILLS, STATS, CASTER_TYPES, PREPARE, PACT_SHARES, BAD, slug, same } = WASD.packParts;

  // ---------- Checking ----------

  class Problem extends Error {}
  const fail = (message) => { throw new Problem(message); };
  const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const listOf = (v, what, max) => {
    if (v === undefined || v === null) return [];
    if (!Array.isArray(v)) fail(`${what} should be a list.`);
    if (v.length > max) fail(`${what}: more than ${max} entries.`);
    return v;
  };
  function text(v, what, max, optional) {
    if (optional && (v === undefined || v === null || v === '')) return '';
    if (typeof v !== 'string' || !v.trim()) fail(`${what} is missing.`);
    if (BAD.test(v)) fail(`${what} has a character that isn’t allowed (< > or \`).`);
    if (v.trim().length > max) fail(`${what} is too long (over ${max} characters).`);
    return v.trim();
  }
  /** A name on one line, with at least one letter or number in it. */
  function nameOf(v, what) {
    const n = text(v, what, MAX.name).replace(/\s+/g, ' ');
    if (!slug(n)) fail(`${what} needs at least one letter or number.`);
    return n;
  }
  const int = (v, lo, hi, what) => { if (!Number.isInteger(v) || v < lo || v > hi) fail(`${what} should be a whole number from ${lo} to ${hi}.`); return v; };
  const oneOf = (v, options, what) => { if (!options.includes(v)) fail(`${what} should be one of: ${options.join(', ')}.`); return v; };
  const diceOf = (v, what) => {
    const d = typeof v === 'string' ? v.trim().toLowerCase() : '';
    if (!/^([1-9]\d?)d(4|6|8|10|12|20)$/.test(d)) fail(`${what} should look like 2d6.`);
    return d;
  };
  /**
   * Attack rows a subclass or optional class feature adds to the Combat card (ATTACK in docs/content-pack-format.md).
   * lo: the first class level; columns: its own table, for a die that grows.
   */
  function attacksOf(v, name, lo, columns) {
    return listOf(v, `${name}: attacks`, 6).map((a) => {
      if (!isObject(a)) fail(`${name}: an attack can’t be read.`);
      const n = nameOf(a.name, `${name}: the name of an attack`);
      const ability = known(Array.isArray(a.ability) ? a.ability : a.ability ? [a.ability] : [], ABILITIES, `${n}: the ability`);
      if (!ability.length) fail(`${n}: choose the ability it uses.`);
      let dice;
      if (a.die !== undefined && a.die !== null && a.die !== '') {
        // A column of its table (a die that grows), or the Monk's Martial Arts die.
        const col = (columns || []).find((c) => same(c.label, a.die));
        if (!col && !same(a.die, 'Martial Arts')) fail(`${n}: the table has no column called “${String(a.die).slice(0, 40)}” for the damage die.`);
        dice = { die: col ? col.label : 'Martial Arts', count: int(a.count === undefined ? 1 : a.count, 1, 10, `${n}: the number of dice`) };
      } else dice = { dice: diceOf(a.dice, `${n}: the damage dice`) };
      const extra = a.extra ? { dice: diceOf(a.extra.dice, `${n}: the extra damage`), type: oneOf(a.extra.type, DAMAGE, `${n}: the extra damage type`) } : null;
      return filled({
        name: n, level: int(a.level === undefined ? lo : a.level, lo, 20, `${n}: the level`), ability, spell: !!a.spell, ...dice,
        type: oneOf(a.type, DAMAGE, `${n}: the damage type`), range: text(a.range, `${n}: the range`, 40, true),
        noMod: !!a.noMod, extra, power: a.power ? nameOf(a.power, `${n}: the power it needs`) : '', note: text(a.note, `${n}: the note`, 200, true),
      });
    });
  }
  /**
   * Powers a player switches on (POWER in docs/content-pack-format.md), like a song of blades: from a level, spending a use
   * of a counter; while on, and while the armor it needs is worn, its bonuses count. A bonus can be an ability modifier
   * (at least 1). Not to ability scores.
   */
  function powersOf(v, name, lo) {
    return listOf(v, `${name}: powers`, 4).map((p) => {
      if (!isObject(p)) fail(`${name}: a power can’t be read.`);
      const n = nameOf(p.name, `${name}: the name of a power`);
      const modifiers = listOf(p.modifiers, `${n}: bonuses`, 6).map((m) => {
        if (!isObject(m)) fail(`${n}: a bonus can’t be read.`);
        const stat = oneOf(m.stat, STATS.filter((k) => !ABILITIES.includes(k)), `${n}: a bonus`);
        if ((m.ability === undefined) === (m.value === undefined)) fail(`${n}: give a bonus a number or an ability, not both.`);
        return m.ability !== undefined ? { stat, ability: oneOf(m.ability, ABILITIES, `${n}: the ability for a bonus`) } : { stat, value: int(m.value, -10, 30, `${n}: a bonus`) };
      });
      return filled({
        name: n, level: int(p.level === undefined ? lo : p.level, lo, 20, `${n}: the level`), text: text(p.text, `${n}: what it does`, MAX.line),
        spends: p.spends ? nameOf(p.spends, `${n}: the counter it spends`) : '',
        armor: p.armor ? oneOf(p.armor, ['none', 'light'], `${n}: the armor it allows`) : '', noShield: !!p.noShield, modifiers,
        tempPerLevel: p.tempPerLevel ? int(p.tempPerLevel, 1, 10, `${n}: the temporary hit points`) : null,
        advantage: known(p.advantage, ['attack', 'check', 'save'], `${n}: what it gives advantage on`), stays: !!p.stays,
        weapon: !p.weapon ? null : p.weapon === 'halfProf' ? 'halfProf' : int(p.weapon, 1, 5, `${n}: the weapon bonus`),
        group: p.group ? nameOf(p.group, `${n}: its group`) : '', freeSwitch: p.group && p.freeSwitch ? int(p.freeSwitch, lo, 20, `${n}: the level changing is free from`) : null,
      });
    });
  }
  /**
   * Creatures that fight beside you (COMPANION in docs/content-pack-format.md), like a beast or a construct: a small stat
   * block whose numbers can grow with you (your proficiency bonus, your class level, an ability modifier of yours,
   * your spell attack). Two or more: the player picks one.
   */
  function companionsOf(v, name, lo) {
    const list = listOf(v, `${name}: companions`, 6).map((c) => {
      if (!isObject(c)) fail(`${name}: a companion can’t be read.`);
      const n = nameOf(c.name, `${name}: the name of a companion`);
      const scores = {};
      if (c.scores !== undefined && c.scores !== null) {
        if (!isObject(c.scores)) fail(`${n}: the ability scores can’t be read.`);
        Object.keys(c.scores).forEach((k) => { if (!ABILITIES.includes(k)) fail(`${n}: “${String(k).slice(0, 20)}” isn’t an ability (str, dex, con, int, wis or cha).`); scores[k] = int(c.scores[k], 1, 30, `${n}: its ${ABILITY_NAMES[k]}`); });
      }
      const traits = listOf(c.traits, `${n}: traits`, 4).map((t) => {
        if (!isObject(t)) fail(`${n}: a trait can’t be read.`);
        const tn = nameOf(t.name, `${n}: the name of a trait`);
        return { name: tn, text: text(t.text, `${n}: ${tn}`, MAX.line * 4) };
      });
      const attacks = listOf(c.attacks, `${n}: attacks`, 2).map((a) => {
        if (!isObject(a)) fail(`${n}: an attack can’t be read.`);
        const an = nameOf(a.name, `${n}: the name of an attack`);
        // To hit: your spell attack, its ability modifier plus your proficiency bonus, or a number (plus your bonus if hitProf).
        let hit;
        if (a.hit === 'spell' || ABILITIES.includes(a.hit)) hit = a.hit;
        else if (typeof a.hit === 'number') hit = int(a.hit, -5, 20, `${an}: to hit`);
        else fail(`${an}: to hit is 'spell', one of its abilities (like 'str') or a number.`);
        if (ABILITIES.includes(hit) && !(hit in scores)) fail(`${an}: to hit uses its ${ABILITY_NAMES[hit]}, so give it that score.`);
        return filled({
          name: an, hit, hitProf: typeof hit === 'number' && !!a.hitProf, dice: diceOf(a.dice, `${an}: the damage dice`),
          bonus: a.bonus === undefined ? 0 : int(a.bonus, -5, 20, `${an}: the damage bonus`), damageProf: !!a.damageProf,
          type: oneOf(a.type, DAMAGE, `${an}: the damage type`), range: text(a.range, `${an}: the range`, 40, true), note: text(a.note, `${an}: the note`, 200, true),
        });
      });
      const hp = isObject(c.hp) ? c.hp : { base: c.hp };
      return filled({
        name: n, level: int(c.level === undefined ? lo : c.level, lo, 20, `${n}: the level`), kind: text(c.kind, `${n}: its size and type`, 60, true),
        // The feature that gives it: an optional feature that replaces that feature takes the companion away too.
        feature: c.feature ? nameOf(c.feature, `${n}: the feature that gives it`) : '',
        ac: int(c.ac, 1, 30, `${n}: its Armor Class`), acProf: !!c.acProf,
        hp: filled({
          base: int(hp.base === undefined ? 0 : hp.base, 0, 999, `${n}: its hit points`), perLevel: int(hp.perLevel === undefined ? 0 : hp.perLevel, 0, 20, `${n}: hit points for each class level`),
          ability: hp.ability ? oneOf(hp.ability, ABILITIES, `${n}: the ability for its hit points`) : '', higher: !!hp.higher,
        }),
        // AC from a class level on: { 15: 2 } (the highest reached counts).
        acAt: c.acAt === undefined || c.acAt === null ? {} : numbersByLevel(c.acAt, `${n}: more Armor Class by level`, 1, 10),
        speed: text(c.speed, `${n}: its speed`, 80), scores,
        saves: known(c.saves, ABILITIES, `${n}: its saving throws`), skills: known(c.skills, SKILLS, `${n}: its skills`),
        expertSkills: known(c.expertSkills, SKILLS, `${n}: its skills with twice the bonus`),
        traits, attacks,
      });
    });
    list.forEach((c) => {
      if (!c.hp.base && !c.hp.perLevel) fail(`${c.name}: give it hit points.`);
      const both = (c.expertSkills || []).find((k) => (c.skills || []).includes(k));
      if (both) fail(`${c.name}: ${both} is in both skill lists. Keep it in one.`);
    });
    const twice = list.find((c, i) => list.findIndex((x) => same(x.name, c.name)) !== i);
    if (twice) fail(`${name}: two companions are called ${twice.name}.`);
    return list;
  }
  /**
   * A subclass's bonuses (BONUS in docs/content-pack-format.md): from a class level, a number or an ability modifier,
   * optionally only in some armor. Not to ability scores (js/core/rules.js adds them once the modifiers are known).
   */
  const BONUS_ARMOR = ['none', 'light', 'heavy'];
  function subBonusesOf(v, name, lo) {
    return listOf(v, `${name}: bonuses`, 10).map((m) => {
      if (!isObject(m)) fail(`${name}: a bonus can’t be read.`);
      const stat = oneOf(m.stat, STATS.filter((k) => !ABILITIES.includes(k)), `${name}: a bonus`);
      const label = `${name}: ${WASD.rules.STAT_LABELS[stat]}`;
      if ((m.ability === undefined) === (m.value === undefined)) fail(`${label}: give a number or an ability, not both.`);
      const most = stat === 'speed' || stat === 'hp' ? 200 : 20;
      const amount = m.ability !== undefined ? { ability: oneOf(m.ability, ABILITIES, `${label}: the ability`) } : { value: int(m.value, -most, most, label) };
      if (amount.value === 0) fail(`${label} should be more or less than 0.`);
      return filled({ stat, ...amount, level: int(m.level === undefined ? lo : m.level, lo, 20, `${label}: the level`),
        armor: m.armor ? oneOf(m.armor, BONUS_ARMOR, `${label}: the armor it needs`) : '' });
    });
  }
  /**
   * Extra damage added to a hit (EXTRA in docs/content-pack-format.md), a row on the Combat card like Divine Strike: dice, a
   * column of its table, a bonus (a number, the proficiency bonus, the class level or half of it, an ability modifier), or both.
   */
  const EXTRA_BONUS = ['prof', 'level', 'halfLevel'];
  function extraDamageOf(v, name, lo, columns) {
    return listOf(v, `${name}: extra damage`, 4).map((x) => {
      if (!isObject(x)) fail(`${name}: extra damage can’t be read.`);
      const n = nameOf(x.name, `${name}: the name of extra damage`);
      let dice = {};
      if (x.die !== undefined && x.die !== null && x.die !== '') {
        const col = (columns || []).find((c) => same(c.label, x.die));
        if (!col) fail(`${n}: the table has no column called “${String(x.die).slice(0, 40)}” for the die.`);
        dice = { die: col.label, count: int(x.count === undefined ? 1 : x.count, 1, 10, `${n}: the number of dice`) };
      } else if (x.dice !== undefined && x.dice !== null && x.dice !== '') dice = { dice: diceOf(x.dice, `${n}: the dice`) };
      let bonus = '';
      if (x.bonus !== undefined && x.bonus !== null && x.bonus !== '') {
        bonus = typeof x.bonus === 'number' ? int(x.bonus, 1, 20, `${n}: the bonus`) : oneOf(x.bonus, [...EXTRA_BONUS, ...ABILITIES], `${n}: the bonus`);
      }
      if (!dice.dice && !dice.die && !bonus) fail(`${n}: give it dice, a bonus or both.`);
      // types: the player chooses one of these (a choice group); otherwise one type.
      const types = x.types === undefined || x.types === null ? [] : known(x.types, DAMAGE, `${n}: a damage type to choose from`);
      if (x.types !== undefined && x.types !== null && types.length < 2) fail(`${n}: give at least two damage types to choose from, or one type.`);
      return filled({
        name: n, level: int(x.level === undefined ? lo : x.level, lo, 20, `${n}: the level`), ...dice, bonus,
        ...(types.length ? { types } : { type: x.type === 'weapon' ? 'weapon' : oneOf(x.type, DAMAGE, `${n}: the damage type`) }), power: x.power ? nameOf(x.power, `${n}: the power it needs`) : '', note: text(x.note, `${n}: the note`, 200, true),
      });
    });
  }
  /**
   * Other speeds (SPEEDS in docs/content-pack-format.md): climb, swim or fly, in feet or equal to the walking speed ('walk'),
   * from a level (a class level; a character level for a race; none for a feat), with a note on when it works.
   */
  const SPEED_KINDS = ['climb', 'swim', 'fly'];
  const SPEED_WORD = { climb: 'climbing', swim: 'swimming', fly: 'flying' };
  function speedsOf(v, name, lo) {
    const list = listOf(v, `${name}: other speeds`, 3).map((x) => {
      if (!isObject(x)) fail(`${name}: a speed can’t be read.`);
      const kind = oneOf(x.kind, SPEED_KINDS, `${name}: the kind of speed (climb, swim or fly)`);
      return filled({
        kind, feet: x.feet === 'walk' ? 'walk' : int(x.feet, 5, 120, `${name}: the ${SPEED_WORD[kind]} speed`),
        ...(lo === null ? {} : { level: int(x.level === undefined ? lo : x.level, lo, 20, `${name}: the level of the ${SPEED_WORD[kind]} speed`) }),
        note: text(x.note, `${name}: the note on the ${SPEED_WORD[kind]} speed`, 100, true),
      });
    });
    const twice = list.find((x, i) => list.findIndex((y) => y.kind === x.kind && (y.level || 0) === (x.level || 0)) !== i);
    if (twice) fail(`${name}: two ${SPEED_WORD[twice.kind]} speeds.`);
    return list;
  }
  /** { 3: value } with class levels (or, for a race, character levels) as keys. */
  function byLevel(v, lo, what, each, unit) {
    const out = {};
    if (v === undefined || v === null) return out;
    if (!isObject(v)) fail(`${what} should be sorted by ${unit || 'class level'}.`);
    Object.keys(v).forEach((k) => {
      if (!/^\d+$/.test(k) || Number(k) < lo || Number(k) > 20) fail(`${what}: “${k}” isn’t a level from ${lo} to 20.`);
      const list = listOf(v[k], `${what}, level ${k}`, 20).map((x) => each(x, `${what}, level ${k}`));
      if (list.length) out[Number(k)] = list;
    });
    return out;
  }

  // ---------- Parts that several kinds share ----------

  /** armorProf, skills, saves...: names from a fixed list, each once. */
  const known = (v, options, what) => listOf(v, what, options.length).map((x) => oneOf(x, options, what)).filter((x, i, all) => all.indexOf(x) === i);
  const namesOf = (v, what, max) => listOf(v, what, max || 20).map((x) => nameOf(x, what));
  /** How many uses a limited use has: { uses }, { ability } or { prof } (prof: 2 is twice the proficiency bonus). */
  const usesOf = (r, n) => (r.prof ? { prof: String(r.prof) === '2' ? 2 : true }
    : r.ability ? { ability: oneOf(r.ability, ABILITIES, `${n}: the ability`), ...(String(r.times) === '2' ? { times: 2 } : {}) } : { uses: int(r.uses, 1, 99, `${n}: the number of uses`) });
  /** ARTIFICE above: more attunement, saves per attuned item, an ability for magic weapons. from: the first level allowed. */
  function artificeOf(s, name, from) {
    const out = {};
    const tune = numbersByLevel(s.attunement, `${name}: magic items you can attune to`, 4, 10);
    Object.keys(tune).forEach((k) => { if (Number(k) < from) fail(`${name}: magic items you can attune to at level ${k}: the level is ${from} or higher.`); });
    if (Object.keys(tune).length) out.attunement = tune;
    if (s.attunedSaves !== undefined && s.attunedSaves !== null && s.attunedSaves !== false) out.attunedSaves = int(s.attunedSaves, from, 20, `${name}: the level of saving throws per attuned item`);
    if (s.magicWeapons) {
      if (!isObject(s.magicWeapons)) fail(`${name}: the ability for magic weapons can’t be read.`);
      out.magicWeapons = { ability: oneOf(s.magicWeapons.ability, ABILITIES, `${name}: the ability for magic weapons`), level: int(s.magicWeapons.level, from, 20, `${name}: the level of the ability for magic weapons`) };
    }
    return out;
  }
  /** Once spent, a use can come back by spending a spell slot of this level or higher ({ slot: 1 } is any level), or one use of another counter. */
  function againOf(r, n) {
    if (r.again === undefined || r.again === null || r.again === '') return {};
    if (!isObject(r.again)) fail(`${n}: how it is used again can’t be read.`);
    if (r.again.slot !== undefined) return { again: { slot: int(r.again.slot, 1, 9, `${n}: the spell slot level to use it again`) } };
    const counter = nameOf(r.again.counter, `${n}: the counter spent to use it again`);
    if (same(counter, n)) fail(`${n}: it can’t be used again by spending itself.`);
    return { again: { counter } };
  }
  /** columns: a class's or subclass's table columns, whose numbers can be the count ({ column: 'Flares' }) and whose
   *  other values can be shown as the die ({ die: 'Lantern die' }). */
  function usesList(v, name, each, columns) {
    const list = listOf(v, `${name}: limited uses`, 20).map((r) => {
      if (!isObject(r)) fail(`${name}: a limited use can’t be read.`);
      const n = nameOf(r.name, `${name}: the name of a limited use`);
      let count;
      if (columns && r.column !== undefined) {
        const col = columns.find((c) => same(c.label, r.column));
        if (!col) fail(`${n}: the table has no column called “${String(r.column).slice(0, 40)}”.`);
        if (!Object.values(col.values).some((x) => /^\d+$/.test(x))) fail(`${n}: the ${col.label} column has no numbers to count uses with.`);
        count = { column: col.label };
      } else count = usesOf(r, n);
      if (r.die !== undefined && r.die !== null && r.die !== '') {
        // A column of the table (a die that grows), or a fixed die (a feat's superiority die is a d6, a healer's dice are d6s).
        const col = columns && columns.find((c) => same(c.label, r.die));
        if (col) count.die = col.label;
        else if (columns && !DIE_SIZES.includes(r.die)) fail(`${n}: the table has no column called “${String(r.die).slice(0, 40)}” to show the die from.`);
        else count.die = oneOf(r.die, DIE_SIZES, `${n}: the die`);
      }
      // shortRegain: this many uses come back on a short rest (all of them on a long rest), like Sorcerous Restoration.
      if (r.shortRegain) count.shortRegain = int(r.shortRegain, 1, 20, `${n}: the uses a short rest gives back`);
      // shortIfEmpty: only when none are left (Power Surge). longRestTo: a long rest sets it to this many, not to full.
      if (r.shortIfEmpty) { if (!count.shortRegain) fail(`${n}: say how many a short rest gives back when none are left.`); count.shortIfEmpty = true; }
      if (r.longRestTo !== undefined && r.longRestTo !== null) {
        if (r.recharge !== 'long') fail(`${n}: a count after a long rest needs uses that come back after a long rest.`);
        count.longRestTo = int(r.longRestTo, 0, 20, `${n}: the uses after a long rest`);
      }
      return { name: n, ...each(r, n), ...count, recharge: oneOf(r.recharge, ['short', 'long'], `${n}: the rest`), ...againOf(r, n) };
    });
    if (list.some((r, i) => list.findIndex((x) => same(x.name, r.name)) !== i)) fail(`${name}: two limited uses have the same name.`);
    return list;
  }
  function modifiersOf(v, name) {
    return listOf(v, `${name}: bonuses`, 20).map((m) => {
      if (!isObject(m)) fail(`${name}: a bonus can’t be read.`);
      const stat = oneOf(m.stat, STATS, `${name}: a bonus`);
      const label = `${name}: ${WASD.rules.STAT_LABELS[stat]}`;
      if (m.set) {
        if (!ABILITIES.includes(stat)) fail(`${label} can’t be set to a number. Add a bonus instead.`);
        return { stat, set: int(m.set, 1, 30, label) };
      }
      const most = stat === 'speed' || stat === 'hp' ? 200 : 20;
      if (int(m.value, -most, most, label) === 0) fail(`${label} should be more or less than 0.`);
      return { stat, value: m.value };
    });
  }
  function picksOf(v, options, name) {
    const out = {};
    if (v === undefined || v === null) return out;
    if (!isObject(v)) fail(`${name}: the picks can’t be read.`);
    Object.keys(options).filter((k) => v[k]).forEach((k) => { out[k] = int(v[k], 1, 10, `${name}: the number of ${k} to pick`); });
    return out;
  }
  /** Choices from an option list: [{ list, count, level }]. lo: the first level (a subclass's), or null for a feat (no level). */
  function listPicksOf(v, name, lo) {
    return listOf(v, `${name}: choices from a list`, 10).map((x) => {
      if (!isObject(x)) fail(`${name}: a choice from a list can’t be read.`);
      const list = nameOf(x.list, `${name}: the list to choose from`);
      return { list, count: int(x.count, 1, 10, `${name}: how many to choose from ${list}`), ...(lo == null ? {} : { level: int(x.level || lo, lo, 20, `${name}: the level for ${list}`) }) };
    });
  }
  /** A class table column as 20 values, one per level: { 1: 'd4', 5: 'd6' } -> ['d4' x4, 'd6' ...]. null before the first; numbers as numbers. */
  const tableOf = (values) => {
    const out = [];
    let now = null;
    for (let l = 1; l <= 20; l++) {
      if (values[l] !== undefined) now = /^\d+$/.test(values[l]) ? Number(values[l]) : values[l];
      out.push(now);
    }
    return out;
  };
  /**
   * A limited use as js/core/rules.js reads it. Counted from a column: a table of 20 numbers, where "Unlimited" is null
   * (no limit, like Rage at 20) and levels before the first value are 0. A die column: the die at each level.
   */
  const resourceOf = (r, track, id) => {
    const out = { ...r, id };
    if (r.column) { delete out.column; out.table = (track[r.column] || []).map((v) => (typeof v === 'number' ? v : /^unlimited$/i.test(String(v)) ? null : 0)); }
    if (r.die && track[r.die]) { delete out.die; out.dieTable = track[r.die].map((v) => (v == null ? '' : String(v))); } // else a fixed die, kept
    const most = out.table ? Math.max(0, ...out.table.filter((v) => v !== null)) : out.uses || 0;
    return most > 6 ? { ...out, pool: true } : out;
  };
  /** Leave out what is empty, so a pack file stays short. */
  const filled = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v !== false && v !== undefined && v !== null && !(Array.isArray(v) && !v.length) && !(isObject(v) && !Object.keys(v).length)));

  /** Whole numbers by class level: { 1: 2, 10: 3 }. */
  function numbersByLevel(v, what, lo, hi) {
    const out = {};
    if (v === undefined || v === null) return out;
    if (!isObject(v)) fail(`${what} should be numbers by class level.`);
    Object.keys(v).forEach((k) => {
      if (!/^\d+$/.test(k) || Number(k) < 1 || Number(k) > 20) fail(`${what}: “${k}” isn’t a level from 1 to 20.`);
      out[Number(k)] = int(v[k], lo, hi, `${what} at level ${k}`);
    });
    return out;
  }
  /** Spellcasting (CASTING above). from: the first class level it can start at (a subclass's level). */
  function cleanCasting(c, name, from) {
    if (!isObject(c)) fail(`${name}: the spellcasting can’t be read.`);
    const type = oneOf(c.type, CASTER_TYPES, `${name}: the kind of spellcaster`);
    const prepare = oneOf(c.prepare, PREPARE, `${name}: how it gets its spells`);
    const out = {
      ability: oneOf(c.ability, ABILITIES, `${name}: the spellcasting ability`), type,
      from: int(c.from === undefined ? from : c.from, from, 20, `${name}: the level spellcasting starts`), prepare,
    };
    const cantrips = numbersByLevel(c.cantrips, `${name}: cantrips known`, 0, 20);
    if (Object.keys(cantrips).length) out.cantrips = cantrips;
    if (prepare === 'known') {
      out.known = numbersByLevel(c.known, `${name}: spells known`, 0, 60);
      if (!Object.values(out.known).some((n) => n > 0)) fail(`${name}: give the number of spells known by class level.`);
    }
    if (type === 'pact') {
      out.pactSlots = numbersByLevel(c.pactSlots, `${name}: pact slots`, 0, 9);
      out.pactLevel = numbersByLevel(c.pactLevel, `${name}: the pact slot level`, 1, 9);
      if (!Object.values(out.pactSlots).some((n) => n > 0)) fail(`${name}: give the number of pact slots by class level.`);
      if (!Object.keys(out.pactLevel).length) fail(`${name}: give the level of the pact slots by class level.`);
      if (c.pactShare !== undefined && c.pactShare !== null && c.pactShare !== '') out.pactShare = oneOf(c.pactShare, PACT_SHARES, `${name}: how its levels join another Pact Magic class`);
    }
    const lists = namesOf(c.lists, `${name}: a class whose spells it can choose`, 12);
    if (lists.length) out.lists = lists;
    const spells = namesOf(c.spells, `${name}: a spell on its list`, 600);
    if (spells.length) out.spells = spells;
    if (c.ritual) out.ritual = true;
    return out;
  }

  Object.assign(WASD.packParts, { Problem, fail, isObject, listOf, text, nameOf, int, oneOf, diceOf, attacksOf, powersOf, companionsOf, subBonusesOf,
    extraDamageOf, speedsOf, byLevel, known, namesOf, artificeOf, usesList, modifiersOf, picksOf, listPicksOf, tableOf, resourceOf, filled,
    numbersByLevel, cleanCasting });
})(window.WASD);
