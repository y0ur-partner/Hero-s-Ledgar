/*
 * NEW CHARACTER (Hub, "New character" button): the guided first-time build (test task 3).
 * OWNER: Person C
 *
 * Steps: Name, Class, Race, Skills, Ability scores (standard array, 4d6, 3d6 or typed),
 * then Cantrips / Spells / Prepared spells for classes that cast at 1st level, and Review.
 * It builds a level 1 character from js/data/classes.js and loads it into the same cards.
 * Skills are the class's SRD list (Rogues also pick Expertise); level 1 choices such as a
 * Ranger's favored enemy or a High Elf's cantrip can be picked here or later. Background and
 * alignment start as "Not chosen yet" (Edit details on the Identity card). The new character
 * is ADDED to the player's characters (see the Characters page); nothing is replaced.
 *
 * Race and subrace are separate choices on the Race step. The SRD has one
 * subrace for Elf, Dwarf, Gnome and Halfling, so it is pre-selected. Dragonborn
 * pick a dragon ancestry; Half-Elves pick two +1 abilities and two skills.
 * Content packs can add races, and subraces to any race (js/packs/packs.js); they ask for the same kinds of picks.
 * The Cleric's Divine Domain is the SRD's only one, Life. With a content pack that has others (js/packs/packs.js),
 * Clerics, Sorcerers and Warlocks choose on the Class step.
 */
(function (WASD) {
  'use strict';

  const btn = document.getElementById('new-character');
  const { esc, signed } = WASD;
  const ABILITIES = WASD.rules.ABILITIES;
  const { cap } = WASD.words;

  /** Base scores the player picked, e.g. { str: 15, ... }; missing ones are null. */
  /*
   * Ability scores can come from four methods (2014 rules, plus typing your own):
   *   array   the standard array 15, 14, 13, 12, 10, 8, assigned with dropdowns
   *   roll4   roll 4d6 six times, drop the lowest die each time, then assign
   *   roll3   roll 3d6 six times, then assign
   *   manual  type each score (3 to 18), e.g. rolled with real dice
   * "Reroll 1s" (rolling only): a die that shows 1 is rolled again until it isn't.
   */
  const METHODS = [
    { value: 'array', label: 'Standard array', desc: '15, 14, 13, 12, 10 and 8. Everyone gets the same numbers.' },
    { value: 'roll4', label: 'Roll 4d6, drop the lowest', desc: 'Roll four six-sided dice for each score and keep the best three.' },
    { value: 'roll3', label: 'Roll 3d6', desc: 'Roll three six-sided dice for each score. More random.' },
    { value: 'manual', label: 'Type your own', desc: 'Rolled with real dice, or your DM gave you numbers? Type each score.' },
  ];
  const method = (f) => f.scoreMethod || 'array';
  /** The numbers to assign: the standard array, or the six rolled totals. */
  const pool = (f) => (method(f) === 'array' ? WASD.STANDARD_ARRAY.slice() : (f.rolled || []).map((r) => r.total));

  /** Base scores the player picked, e.g. { str: 15, ... }; missing ones are null. */
  function baseScores(f) {
    const out = {};
    const manual = method(f) === 'manual';
    ABILITIES.forEach((a) => {
      const v = String(f[`${manual ? 'manual' : 'score'}-${a.key}`] || '').trim();
      out[a.key] = /^\d+$/.test(v) ? Number(v) : null;
    });
    return out;
  }

  /** One rolled score: { dice: [6, 5, 3, 1], dropped: 1, total: 14 }. */
  function rollScore(kind, rerollOnes) {
    const dice = [];
    for (let i = 0; i < (kind === 'roll4' ? 4 : 3); i++) {
      let v = WASD.dice.roll(1, 6)[0];
      for (let tries = 0; rerollOnes && v === 1 && tries < 50; tries++) v = WASD.dice.roll(1, 6)[0];
      dice.push(v);
    }
    const dropped = kind === 'roll4' ? Math.min(...dice) : null;
    return { dice, dropped, total: dice.reduce((x, y) => x + y, 0) - (dropped || 0) };
  }
  const andList = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

  /** The race choices from the wizard, in the shape WASD.raceInfo() takes. Fields racePick1.. and raceSkill1.. */
  const numbered = (f, key, n) => Array.from({ length: n }, (_, i) => f[`${key}${i + 1}`]);
  const raceOpts = (f) => {
    const picks = WASD.racePicks(f.race, f.subrace);
    return {
      subrace: f.subrace, ancestry: f.ancestry,
      abilityPicks: numbered(f, 'racePick', pickCount(f)), skillPicks: numbered(f, 'raceSkill', picks.skills), spread: f.raceSpread,
      ...(moving(f) ? { moves: numbered(f, 'raceMove', increases(f).length) } : {}),
    };
  };
  /** The race's own increases, and whether the player moves them (an optional rule from a pack that is on). */
  const increases = (f) => (f.race ? WASD.raceIncreases(f.race, (WASD.splitRace(f.race, f.subrace) || {}).subrace || f.subrace) : []);
  const moving = (f) => f.raceMoveOn === 'move' && WASD.packs.ruleFrom('moveRaceIncreases').length > 0;
  const ORDINAL = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth'];
  /** How many scores the race lets the player raise now (a spread: 2 for +2 and +1, 3 for +1 three times). */
  const pickCount = (f) => { const a = WASD.racePicks(f.race, f.subrace).abilities; return !a ? 0 : a.spread ? (f.raceSpread === '111' ? 3 : 2) : a.count; };
  const pickValue = (f, i) => { const a = WASD.racePicks(f.race, f.subrace).abilities; return a.spread ? (f.raceSpread === '111' ? 1 : [2, 1][i - 1]) : a.value; };
  /** Safe id from a value with spaces ("High Elf" -> "High-Elf"). */
  const slug = (v) => String(v).replace(/[^A-Za-z0-9]+/g, '-');

  /**
   * Skill proficiencies: the race's, the class picks from the Skills step (or the class's suggested
   * ones when there are no picks, e.g. from tests), then Expertise (Rogue) last so it wins.
   */
  function startSkills(f, cls, race) {
    if (!Array.isArray(f.classSkills)) return { ...cls.start.skills, ...race.skills };
    const bg = backgroundSkills(f); // these count through the background itself: only Expertise in one is saved here
    const swapped = replacementSkills(f, Object.keys(race.skills || {}));
    const out = { ...race.skills };
    f.classSkills.forEach((n) => { out[n] = 'proficient'; });
    (f.expertise || []).forEach((n) => { if (out[n] || bg.includes(n) || swapped.includes(n)) out[n] = 'expertise'; });
    return out;
  }
  /** The choice group for skills a background lets you pick (a content pack's can), or null; and the skills it gives, picks too. */
  const backgroundGroup = (f) => ((WASD.backgroundData(f.background) || {}).choices || []).find((c) => (WASD.CHOICE_GROUPS[c.group] || {}).ofBackground) || null;
  function backgroundSkills(f) {
    const def = WASD.backgroundData(f.background);
    const g = backgroundGroup(f);
    const picked = g ? [].concat(f[`choice-${g.group}`] || f[`one-${g.group}`] || []).slice(0, g.count) : [];
    return def ? [...def.skills, ...picked.filter((n) => !def.skills.includes(n))] : [];
  }
  /** Skills chosen in place of one that both the race and the background give (the Replacement skill choice). */
  function replacementSkills(f, race) {
    const def = WASD.backgroundData(f.background);
    const n = def ? def.skills.filter((x) => race.includes(x)).length : 0;
    return n ? [].concat(f['choice-replaceSkills'] || f['one-replaceSkills'] || []).slice(0, n) : [];
  }
  /** What the Skills step offers: { count, options, race (skills the race gives), expertise }. */
  function skillRules(f) {
    const cls = WASD.classData[f.className];
    if (!cls || !cls.skillChoice) return null;
    const race = f.race ? Object.keys(WASD.raceInfo(f.race, raceOpts(f)).skills || {}) : [];
    // A background's skills (Acolyte: Insight, Religion) are left out too: the rules say to pick another.
    const bg = backgroundSkills(f).filter((n) => !race.includes(n));
    const all = WASD.rules.SKILLS.map((x) => x.name);
    const swapped = replacementSkills(f, race);
    const options = (cls.skillChoice.from || all).filter((n) => !race.includes(n) && !bg.includes(n) && !swapped.includes(n));
    return { count: cls.skillChoice.count, any: !cls.skillChoice.from, options, race, bg, swapped, expertise: cls.skillChoice.expertise || 0 };
  }
  /** Start the picks from the class's suggestions; start again when the class or race skills change. */
  function skillPicks(f) {
    const r = skillRules(f);
    const fixed = (WASD.backgroundData(f.background) || { skills: [] }).skills; // not its picks: they can't be one of these
    const key = `${f.className}|${r.race.join()}|${r.bg.filter((n) => fixed.includes(n)).join()}`;
    if (f.classSkillsFor !== key) {
      const sug = Object.keys(WASD.classData[f.className].start.skills);
      f.classSkills = sug.filter((n) => r.options.includes(n)).slice(0, r.count);
      f.expertise = sug.filter((n) => WASD.classData[f.className].start.skills[n] === 'expertise' && f.classSkills.includes(n));
      f.classSkillsFor = key;
    }
    // Expertise only for skills the character is proficient in.
    f.expertise = (f.expertise || []).filter((n) => f.classSkills.includes(n) || r.race.includes(n) || r.bg.includes(n) || r.swapped.includes(n));
    return r;
  }
  const abilityShort = (n) => { const sk = WASD.rules.SKILLS.find((x) => x.name === n); return sk ? sk.ability.toUpperCase() : ''; };
  function skillBoxes(key, list, chosen, max, legend, hint) {
    const rows = list.map((n) => {
      const id = `${key}-${slug(n)}`;
      return `
        <div class="choice choice--inline">
          <input type="checkbox" id="${id}" data-wiz-action="pickSkill" data-pick="${key}" data-max="${max}" data-skill="${esc(n)}"${chosen.includes(n) ? ' checked' : ''}>
          <label for="${id}">${esc(n)} <span class="tag">${esc(abilityShort(n))}</span></label>
        </div>`;
    }).join('');
    return `
      <fieldset class="choices skill-picks">
        <legend>${esc(legend)}</legend>
        <p class="hint" id="${key}-count"><strong>${chosen.length} of ${max} chosen</strong>${hint ? `. ${esc(hint)}` : ''}</p>
        ${rows}
      </fieldset>`;
  }
  function toggleSkill(state, el) {
    const key = el.dataset.pick;
    const name = el.dataset.skill;
    const max = Number(el.dataset.max);
    const list = (state.fields[key] || []).slice();
    const i = list.indexOf(name);
    if (i >= 0) {
      list.splice(i, 1);
      state.fields[key] = list;
      if (key === 'classSkills') state.fields.expertise = (state.fields.expertise || []).filter((n) => n !== name);
      return `${name} removed. ${list.length} of ${max} chosen.`;
    }
    if (list.length >= max) return `You can choose ${max}. Remove one first.`;
    list.push(name);
    state.fields[key] = list;
    return `${name} chosen. ${list.length} of ${max} chosen.`;
  }

  /** The race or subrace (from a content pack) that gives a feat at 1st level, or ''. */
  function featGiver(f) {
    const r = WASD.raceDef(f.race);
    if (!r) return '';
    const sub = r.subraces.find((x) => x.name === f.subrace);
    return sub && sub.feat ? sub.name : r.feat ? f.race : '';
  }
  /** Turn the wizard's answers into a raw character (same shape as tests/fixtures/kira.js). */
  function build(f) {
    const raw = withSpells(buildBase(f), f);
    const giver = featGiver(f);
    if (giver && WASD.featData(f.featName)) WASD.addFeat(raw, f.featName, `Feat (${giver})`, f.featAbility);
    WASD.choiceUI.applyAll(raw, f); // level 1 choices: Ranger favored enemy and terrain, High Elf cantrip, the feat's picks
    return raw;
  }
  /** The sheet without the race's feat, and with it: the feat list checks the first, the feat's choices come from the second. */
  const sheetOf = (f, withFeat) => WASD.rules.derive(build(withFeat ? f : { ...f, featName: '' }));
  const featGained = (f) => {
    if (!featGiver(f) || !WASD.featData(f.featName)) return [];
    const had = sheetOf(f, false).choices || [];
    return (sheetOf(f, true).choices || []).filter((g) => g.allowed > ((had.find((x) => x.id === g.id) || { allowed: 0 }).allowed));
  };
  /** Level 1 choices from the class (where: 'class'), the race ('race') or the background's skills and any overlap with it ('background'), as pickers. */
  function levelOneChoices(f, where) {
    if (!f.className || !f.race || !WASD.classData[f.className] || !WASD.raceDef(f.race)) return '';
    let sheet;
    try { sheet = WASD.rules.derive(build({ charName: 'x', ...f, ...ABILITIES.reduce((o, a) => ({ ...o, [`score-${a.key}`]: f[`score-${a.key}`] || '10' }), {}) })); } catch (e) { return ''; }
    const cls = WASD.classData[f.className];
    const race = WASD.raceDef(f.race);
    // A subclass at 1st level (Cleric, Sorcerer, Warlock) can have choices too, like a pack subclass's choices from a list.
    const ids = ((where === 'background' ? [backgroundGroup(f), { group: 'replaceSkills', level: 1 }, { group: 'replaceTools', level: 1 }].filter(Boolean) : where === 'class' ? [...(cls.choices || []), ...((firstSub(f) || {}).choices || [])] : [...(race.choices || []), ...((race.subraces.find((s) => s.name === f.subrace) || {}).choices || [])]) || [])
      .filter((g) => g.level === 1).map((g) => g.group);
    const groups = (sheet.choices || []).filter((g) => ids.includes(g.id) && g.id !== 'expertise');
    return groups.map((g) => WASD.choiceUI.picker(g, { fields: f }, sheet, { compact: true })).join('');
  }

  /** Classes that take their subclass at 1st level (Cleric, Sorcerer, Warlock): the choices, when there is more than one. */
  const subOptions = (f) => {
    const list = WASD.subclassesFor(f.className);
    return list.length > 1 && list[0].level === 1 ? list : [];
  };
  /** The subclass at 1st level: the one picked, else the first (the SRD's). null for the other classes, and for a pack class without one yet. */
  const firstSub = (f) => {
    const cls = WASD.classData[f.className];
    if (!cls || !cls.subclass || cls.subclass.level !== 1) return null;
    const list = WASD.subclassesFor(f.className);
    return list.find((s) => s.name === f.subclassPick) || list[0] || null;
  };
  const wantsDragon = (f) => WASD.packForms.wantsDragon(f.className, subOptions(f).length ? f.subclassPick : (firstSub(f) || {}).name);
  /** Spells are suggested again when this changes: another subclass can bring other spells. */
  const picksKey = (f) => `${f.className}/${(firstSub(f) || { name: '' }).name}`;

  /** Remember a race or subrace from a content pack, so the sheet can say when its pack is off. */
  function racePacks(race) {
    const r = WASD.raceDef(race.race);
    const s = r && r.subraces.find((x) => x.name === race.subrace);
    return { ...(r && r.pack ? { racePack: true } : {}), ...(s && s.pack ? { subracePack: true } : {}) };
  }

  /** Everything but the spells. */
  function buildBase(f) {
    const cls = WASD.classData[f.className];
    const race = WASD.raceInfo(f.race, raceOpts(f));
    // Clerics, Sorcerers and Warlocks take their subclass at 1st level.
    const sub = firstSub(f);
    const base = baseScores(f);
    const abilityScores = {};
    ABILITIES.forEach((a) => { abilityScores[a.key] = base[a.key] + (race.bonuses[a.key] || 0); });
    // Moved increases (an optional rule from a pack) can't take a score above 20.
    if (moving(f)) ABILITIES.forEach((a) => { abilityScores[a.key] = Math.min(Math.max(20, base[a.key]), abilityScores[a.key]); });
    const conMod = WASD.rules.abilityMod(abilityScores.con);
    // Level 1: the full hit die + Con modifier. The floor of 1 is a common table
    // ruling, not SRD text (it only matters with a negative Con modifier).
    // Hill Dwarves add 1 more (Dwarven Toughness).
    const hpMax = Math.max(1, cls.hitDie + conMod) + race.hpPerLevel + ((sub && sub.hpPerLevel) || 0);
    const s = cls.start;

    const items = [];
    if (s.armor) items.push({ id: s.armor.id, name: s.armor.name, kind: 'armor', qty: 1, equipped: true, armor: s.armor.armor, modifiers: [] });
    items.push({ id: s.weapon.id, name: s.weapon.name, kind: 'weapon', qty: 1, equipped: true, modifiers: [] });
    items.push({ id: 'pack', name: "Explorer's pack", kind: 'gear', qty: 1 });
    // Background starting equipment (SRD: Acolyte, or a background from a content pack).
    const bgDef = WASD.backgroundData(f.background);
    const addGear = (n, more) => {
      const base = `bg-${n.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
      let id = base;
      for (let i = 2; items.some((x) => x.id === id); i++) id = `${base}-${i}`;
      items.push({ id, name: n, kind: 'gear', qty: 1, ...more });
    };
    if (bgDef) {
      (bgDef.equipment || []).forEach((n) => addGear(n));
      (bgDef.consumables || []).forEach((c) => addGear(c.name, { qty: c.qty, consumable: true }));
    }

    const attacks = [{
      id: s.weapon.id, itemId: s.weapon.id, name: s.weapon.name, ability: s.weapon.ability,
      damage: [{ dice: s.weapon.dice, type: s.weapon.type }], ...(s.weapon.range ? { range: s.weapon.range } : {}),
    }];
    if (s.martialArts) attacks.push({ id: 'unarmed', name: 'Unarmed strike', special: 'martialArts' });
    if (s.sneakAttack) attacks.push({ id: 'sneak', name: 'Sneak Attack', special: 'sneakAttack', note: 'once per turn' });
    if (race.breath) attacks.push({ id: 'breath', name: 'Breath Weapon', special: 'breath', ...race.breath });

    const notYet = 'Not written yet.';
    return {
      schema: WASD.SCHEMA,
      identity: {
        name: f.charName.trim(), race: race.race, subrace: race.subrace, ...racePacks(race), className: f.className, subclass: sub ? sub.name : '',
        level: 1, background: bgDef ? f.background : 'Not chosen yet', ...(bgDef && bgDef.pack ? { backgroundPack: true } : {}), alignment: 'Not chosen yet', experience: 0,
      },
      abilityScores,
      proficiencies: { saves: cls.saves.slice(), skills: startSkills(f, cls, race) },
      combat: {
        hp: { current: hpMax, max: hpMax, temp: 0 }, hitDie: cls.hitDie, speed: race.speed, attacks,
        // Unarmored Defense (Barbarian, Monk) or Draconic Resilience: AC when not wearing armor.
        ...((sub && sub.unarmored) || s.unarmored ? { unarmored: (sub && sub.unarmored) || s.unarmored } : {}),
      },
      spellcasting: null, // filled below from the Spells steps (or the class's suggested spells)
      equipment: { items, coins: { cp: 0, sp: 0, gp: 10 + ((bgDef && bgDef.gold) || 0), pp: 0 } },
      features: [
        ...WASD.nameDragon(WASD.featuresAt(f.className, 1, sub ? sub.name : ''), wantsDragon(f) || !subOptions(f).length ? f.dragonAncestor : ''),
        ...race.features,
      ],
      feats: [],
      traits: { personality: notYet, ideal: notYet, bond: notYet, flaw: notYet },
      backstory: notYet,
    };
  }

  /**
   * The character as built so far, with any missing ability scores filled from the class's
   * suggestions (so the number of spells can be counted before scores are final).
   */
  function preview(f) {
    if (!f.className || !WASD.classData[f.className]) return null;
    const g = { ...f, race: f.race || 'Human' }; // a stand-in race until one is chosen, just for counting
    const sug = WASD.classData[f.className].suggested;
    ABILITIES.forEach((a) => { if (!g[`score-${a.key}`] && !g[`manual-${a.key}`]) g[`score-${a.key}`] = String(sug[a.key]); });
    if (g.scoreMethod && g.scoreMethod !== 'array' && !g.rolled) g.scoreMethod = 'array';
    return WASD.rules.derive(withSpells(buildBase(g), g));
  }

  /** The spellcasting of the class (or of a subclass taken at level 1) when it starts at level 1, or null. */
  const castsAtOne = (f) => {
    const t = f.className ? WASD.castingOf(f.className, (firstSub(f) || {}).name) : null;
    return t && t.from <= 1 ? t : null;
  };
  /** What this character can pick, for the Spells steps. Starts the picks from the class's suggestions. */
  function spellRules(st) {
    const f = st.fields;
    if (!castsAtOne(f)) return null;
    const r = WASD.spellPicker.rulesFor(preview(f), 'create');
    if (r && f.picksFor !== picksKey(f)) {
      Object.assign(f, WASD.spellPicker.suggestedPicks(f.className, r));
      f.picksFor = picksKey(f);
    }
    return r;
  }

  /** Spells for a new character: the picks from the Spells steps, or the class's suggestions. */
  function withSpells(raw, f) {
    const t = castsAtOne(f);
    if (!t) return raw;
    raw.spellcasting = { ability: t.ability, slots: [], spells: [] };
    const r = WASD.spellPicker.rulesFor(WASD.rules.derive(raw), 'create');
    if (!r) return raw;
    const picks = f.picksFor === picksKey(f) ? f : WASD.spellPicker.suggestedPicks(f.className, r);
    WASD.spellPicker.apply(raw, picks, r.kind, t.ability);
    return raw;
  }

  /** Radio "cards" for class, race and subrace. */
  function choices(name, legend, options, current) {
    const items = options.map((o) => {
      const id = `${name}-${slug(o.value)}`;
      return `
      <div class="choice choice--card">
        <input type="radio" name="${name}" id="${id}" value="${esc(o.value)}"${current === o.value ? ' checked' : ''}
               aria-describedby="${id}-desc">
        <label for="${id}"><strong>${esc(o.label || o.value)}</strong>
          <span class="choice__desc" id="${id}-desc">${esc(o.desc)}</span></label>
      </div>`;
    }).join('');
    return `<fieldset class="choices"><legend>${esc(legend)}</legend>${items}</fieldset>`;
  }

  /** A labelled dropdown that saves into state.fields[name]. */
  function picker(name, label, options, current) {
    const opts = options.map((o) => `<option value="${esc(o.value)}"${current === o.value ? ' selected' : ''}>${esc(o.label)}</option>`).join('');
    return `
      <div class="field">
        <label for="${name}">${esc(label)}</label>
        <select class="input" id="${name}" name="${name}"><option value="">Choose</option>${opts}</select>
      </div>`;
  }

  /** The extra choices under the race list: subrace, dragon ancestry, Half-Elf picks. */
  function raceOptions(f) {
    const r = WASD.raceDef(f.race);
    if (!r) return '';
    let html = '';
    // Subrace: keep the player's pick if it belongs to this race, otherwise pre-select the first.
    if (r.subraces.length) {
      if (!r.subraces.some((s) => s.name === f.subrace)) f.subrace = r.subraces[0].name;
      html += choices('subrace', `${f.race} subrace`, r.subraces.map((s) => ({ value: s.name, desc: `${s.blurb || ''}${s.pack ? ` From your pack ${s.pack}.` : ''}`.trim() })), f.subrace);
      if (r.subraces.length === 1) html += '<p class="hint">This race has one subrace, so it is chosen for you.</p>';
    } else {
      f.subrace = '';
      html += `<p class="hint">${esc(f.race)} has no subraces.</p>`;
    }
    if (r.ancestry) {
      html += picker('ancestry', 'Draconic ancestry (sets your breath weapon and resistance)', r.ancestry.map((a) => ({
        value: a.id, label: `${a.name}: ${a.type}, ${a.area}, ${a.save === 'dex' ? 'Dexterity' : 'Constitution'} save`,
      })), f.ancestry);
    }
    const picks = WASD.racePicks(f.race, f.subrace);
    if (picks.abilities) {
      const { exclude } = picks.abilities;
      if (picks.abilities.spread) {
        html += picker('raceSpread', 'Ability score increases', [{ value: '21', label: '+2 to one score and +1 to another' }, { value: '111', label: '+1 to three scores' }], f.raceSpread || '21');
        if (!f.raceSpread) f.raceSpread = '21';
      }
      const count = pickCount(f);
      const abil = ABILITIES.filter((a) => !exclude.includes(a.key)).map((a) => ({ value: a.key, label: a.name }));
      for (let i = 1; i <= count; i++) html += picker(`racePick${i}`, `${count > 1 ? `${ORDINAL[i - 1]} ability` : 'Ability'} +${pickValue(f, i)}`, abil, f[`racePick${i}`]);
    }
    // An optional rule from a pack: the race's own increases can go to other ability scores.
    const rulePacks = WASD.packs.ruleFrom('moveRaceIncreases');
    const inc = increases(f);
    if (rulePacks.length && inc.length) {
      html += picker('raceMoveOn', `Ability score increases (an optional rule from ${WASD.listNames(rulePacks)})`,
        [{ value: 'keep', label: 'Keep them as the race has them' }, { value: 'move', label: 'Move them to other ability scores' }], f.raceMoveOn || 'keep');
      if (f.raceMoveOn === 'move') {
        const abil = ABILITIES.map((a) => ({ value: a.key, label: a.name }));
        inc.forEach((x, i) => { if (!f[`raceMove${i + 1}`]) f[`raceMove${i + 1}`] = x.key; });
        inc.forEach((x, i) => { html += picker(`raceMove${i + 1}`, `+${x.value} (${x.from}’s ${WASD.rules.abilityName(x.key)} increase) goes to`, abil, f[`raceMove${i + 1}`]); });
        html += '<p class="hint">Two increases can’t go to the same ability score, and no score can go above 20.</p>';
      }
    }
    if (picks.skills) {
      // Any skills; the Skills step that follows leaves these out of the class list.
      const skills = WASD.rules.SKILLS.filter((s) => !picks.skillsFrom || picks.skillsFrom.includes(s.name)).map((s) => ({ value: s.name, label: s.name }));
      const what = r.pack ? f.race : 'Skill Versatility';
      for (let i = 1; i <= picks.skills; i++) html += picker(`raceSkill${i}`, `${picks.skills > 1 ? `${ORDINAL[i - 1]} skill` : 'Skill'} (${what})`, skills, f[`raceSkill${i}`]);
    }
    html += levelOneChoices(f, 'race');
    return `<div class="race-options">${html}</div>`;
  }

  const steps = [
    {
      title: 'Name',
      render: ({ fields: f }) => `
        <div class="field">
          <label for="char-name-input">Character name</label>
          <input class="input" type="text" id="char-name-input" name="charName" maxlength="40" autocomplete="off"
                 value="${esc(f.charName || '')}" aria-describedby="char-name-hint">
          <p class="hint" id="char-name-hint">Up to 40 characters. You can change everything else later.</p>
        </div>`,
      validate: ({ fields: f }) => ((f.charName || '').trim()
        ? null
        : { message: 'Enter a name for your character.', field: 'char-name-input' }),
    },
    {
      title: 'Class',
      render: ({ fields: f }) => {
        const list = choices('className', 'Choose a class', offeredClasses().map((k) => {
          const c = WASD.classData[k];
          const subs = WASD.subclassesFor(k).map((s) => s.name).join(', ');
          const sub = c.subclass ? ` ${c.subclass.title} at level ${c.subclass.level}${subs ? `: ${subs}` : ''}.` : '';
          return { value: k, desc: `${c.blurb ? `${c.blurb} ` : ''}d${c.hitDie} hit die. Saves: ${c.saves.map(cap).join(', ')}.${sub}${c.pack ? ` From your pack ${c.pack}.` : ''}` };
        }), f.className);
        // Draconic Bloodline sorcerers pick their dragon ancestor at 1st level.
        const subs = f.className && subOptions(f).length ? `<div class="race-options">${WASD.packForms.subclassChoices(f.className, f.subclassPick, 'subclassPick')}</div>` : '';
        return `${list}${subs}${f.className && wantsDragon(f) ? WASD.packForms.dragonField(f) : ''}`;
      },
      rerenderOnChange: true,
      validate: ({ fields: f }) => {
        if (!f.className || !offeredClasses().includes(f.className)) return { message: 'Choose a class.', field: `className-${slug(offeredClasses()[0] || "")}` };
        if (subOptions(f).length && !subOptions(f).some((s) => s.name === f.subclassPick)) return { message: 'Choose a subclass.', field: WASD.packForms.firstChoice(f.className, 'subclassPick') };
        if (wantsDragon(f) && !f.dragonAncestor) return { message: 'Choose your dragon ancestor.', field: 'dragonAncestor' };
        return null;
      },
    },
    {
      title: 'Race',
      rerenderOnChange: true,
      actions: WASD.choiceUI.actions, // race choices with several picks
      render: ({ fields: f }) => `
        ${settingNote()}${choices('race', 'Choose a race', offeredRaces().map((k) => {
          const r = WASD.raceData[k];
          const subs = r.subraces.length ? ` ${r.subraces.length > 1 ? 'Subraces' : 'Subrace'}: ${r.subraces.map((s) => s.name).join(', ')}.` : '';
          return { value: k, desc: `${r.blurb ? `${r.blurb} ` : ''}Speed ${r.speed} ft.${r.pack && r.small ? ' Small.' : ''}${subs}${r.pack ? ` From your pack ${r.pack}.` : ''}` };
        }), f.race)}
        ${raceOptions(f)}`,
      validate({ fields: f }) {
        const r = WASD.raceDef(f.race);
        if (!r || !offeredRaces().includes(f.race)) return { message: 'Choose a race.', field: `race-${slug(offeredRaces()[0] || 'Human')}` };
        if (r.ancestry && !f.ancestry) return { message: 'Choose a draconic ancestry.', field: 'ancestry' };
        const picks = WASD.racePicks(f.race, f.subrace);
        /** Every numbered pick chosen, and no two the same. */
        const all = (key, n, what) => {
          const list = numbered(f, key, n);
          for (let i = 0; i < n; i++) {
            const word = n > 1 ? `${ORDINAL[i].toLowerCase()} ` : '';
            if (!list[i]) return { message: `Choose the ${word}${what}.`, field: `${key}${i + 1}` };
            if (list.indexOf(list[i]) < i) return { message: `Choose ${n === 2 ? 'two' : n} different ${what === 'skill' ? 'skills' : 'abilities'}.`, field: `${key}${i + 1}` };
          }
          return null;
        };
        if (moving(f)) {
          // Each increase to a different ability score, the moved ones and the ones picked.
          const n = increases(f).length;
          const targets = [...numbered(f, 'raceMove', n), ...(picks.abilities ? numbered(f, 'racePick', pickCount(f)) : [])];
          const twice = targets.findIndex((k, i) => k && targets.indexOf(k) < i);
          if (twice >= 0) return { message: 'Two increases can’t go to the same ability score. Choose different ones.', field: twice < n ? `raceMove${twice + 1}` : `racePick${twice - n + 1}` };
        }
        return (picks.abilities && all('racePick', pickCount(f), 'ability to raise'))
          || (picks.skills && all('raceSkill', picks.skills, 'skill')) || null;
      },
    },
    {
      title: 'Skills',
      rerenderOnChange: true, // the background changes which class skills are offered
      render({ fields: f }) {
        const r = skillPicks(f);
        const bgNames = Object.keys(WASD.backgrounds).sort((a, b) => a.localeCompare(b));
        const bgDef = WASD.backgroundData(f.background);
        const bgPicker = `<div class="field">
          <label for="background">Background</label>
          <select class="input" id="background" name="background" aria-describedby="background-hint">
            <option value="">Choose later (or write your own)</option>
            ${bgNames.map((n) => `<option value="${esc(n)}"${f.background === n ? ' selected' : ''}>${esc(n)}</option>`).join('')}
          </select>
          <p class="hint" id="background-hint">${bgDef
            ? esc(`${f.background}: ${bgDef.blurb ? `${bgDef.blurb} ` : ''}${WASD.featUI.backgroundText(bgDef)}${bgDef.pack ? ` From your pack ${bgDef.pack}.` : ''}`)
            : `The free rules (SRD) have one background, Acolyte. ${bgNames.length > 1 ? 'The others are from your content packs.' : 'You can add others on the Content packs page.'} You can also type your own later with Edit details on the Identity card.`}</p>
        </div>`;
        const cls = f.className;
        const from = r.any ? 'any skills' : 'the list below';
        const raceNote = r.race.length ? ` Your race already gives ${andList(r.race)}, so ${r.race.length === 1 ? 'it is' : 'they are'} not in the list.` : '';
        const bgNote = r.bg.length ? ` Your background gives ${andList(r.bg)}, so ${r.bg.length === 1 ? 'it is' : 'they are'} left out too.` : '';
        const usual = Object.keys(WASD.classData[cls].start.skills).length ? ' The class’s usual picks are checked; change them if you like.' : '';
        let html = `${bgPicker}${levelOneChoices(f, 'background')}<p>${esc(cls)}s choose ${r.count} ${r.count === 1 ? 'skill' : 'skills'} from ${from}.${usual}${esc(raceNote)}${esc(bgNote)}</p>
          ${f.background ? '' : '<p class="hint">A background gives two more skills. Without one, add them later with Change skills on the Skills card.</p>'}
          ${skillBoxes('classSkills', r.options, f.classSkills, r.count, `${cls} skills: choose ${r.count}`)}`;
        if (r.expertise) {
          const have = [...r.race, ...r.bg, ...r.swapped, ...f.classSkills];
          html += skillBoxes('expertise', WASD.rules.SKILLS.map((x) => x.name).filter((n) => have.includes(n)), f.expertise, r.expertise,
            `Expertise: choose ${r.expertise} of your skills`, 'Your proficiency bonus is doubled for them. (The rules also allow thieves’ tools, which this sheet does not track.)');
        }
        const more = levelOneChoices(f, 'class');
        if (more) html += `<div class="race-options">${more}</div>`;
        return html;
      },
      actions: { pickSkill: toggleSkill, ...WASD.choiceUI.actions }, // + level 1 choices (Bard instruments...)
      validate({ fields: f }) {
        const r = skillRules(f);
        if (f.classSkills.length !== r.count) return { message: `Choose ${r.count} skills (${f.classSkills.length} chosen).`, field: `classSkills-${slug((r.options.find((n) => !f.classSkills.includes(n))) || r.options[0])}` };
        if (r.expertise && f.expertise.length !== r.expertise) return { message: `Choose ${r.expertise} skills for Expertise (${f.expertise.length} chosen).`, field: `expertise-${slug([...r.race, ...f.classSkills].find((n) => !f.expertise.includes(n)) || f.classSkills[0])}` };
        return null;
      },
    },
    {
      title: 'Ability scores',
      rerenderOnChange: true,
      render({ fields: f }) {
        const m = method(f);
        // Switching method clears the picks, so numbers from one method never mix with another.
        if (f.lastMethod !== undefined && f.lastMethod !== m) {
          ABILITIES.forEach((a) => { delete f[`score-${a.key}`]; });
          delete f.rolled; // rolls from 4d6 don't carry over to 3d6, and the other way round
        }
        f.lastMethod = m;
        const base = baseScores(f);
        const race = WASD.raceInfo(f.race, raceOpts(f));
        const resultFor = (a) => {
          const bonus = race.bonuses[a.key] || 0;
          // Name where each bonus comes from, e.g. "+2 Elf +1 High Elf".
          const from = (race.bonusParts[a.key] || []).map((p) => `${signed(p.value)} ${esc(p.from)}`).join(' ');
          if (!base[a.key]) return from;
          const final = base[a.key] + bonus;
          return `${bonus ? `${base[a.key]} ${from} = ` : ''}<strong>${final}</strong> (modifier ${signed(WASD.rules.abilityMod(final))})`;
        };
        const methodPicker = choices('scoreMethod', 'How do you want to get your ability scores?', METHODS, m);

        if (m === 'manual') {
          const rows = ABILITIES.map((a) => `
            <div class="score-row">
              <label for="manual-${a.key}">${a.name}</label>
              <input class="input" type="number" inputmode="numeric" min="3" max="18" step="1" id="manual-${a.key}" name="manual-${a.key}"
                     value="${esc(f[`manual-${a.key}`] || '')}" aria-describedby="manual-${a.key}-result">
              <span class="score-row__result" id="manual-${a.key}-result">${resultFor(a)}</span>
            </div>`).join('');
          return `${methodPicker}
            <p>Type each score from 3 to 18, before your race's bonuses. The bonuses are added for you.</p>
            <div class="score-list">${rows}</div>`;
        }

        const numbers = pool(f);
        let rolling = '';
        if (m !== 'array') {
          const list = (f.rolled || []).map((r) => `<li><strong>${r.total}</strong>: rolled ${andList(r.dice.map(String))}${r.dropped ? ` (dropped a ${r.dropped})` : ''}</li>`).join('');
          rolling = `
            <div class="choice choice--inline">
              <input type="checkbox" id="reroll-ones" data-wiz-action="toggleReroll"${f.rerollOnes ? ' checked' : ''} aria-describedby="reroll-ones-hint">
              <label for="reroll-ones">Reroll 1s</label>
            </div>
            <p class="hint" id="reroll-ones-hint">Any die that shows a 1 is rolled again until it isn't a 1. Check with your DM first.</p>
            <button type="button" class="btn btn--primary" id="roll-scores" data-wiz-action="rollScores">${f.rolled ? 'Roll all six again' : 'Roll six scores'}</button>
            ${list ? `<p>Your six scores:</p><ul class="plain-list rolled-list">${list}</ul>` : ''}`;
          if (!f.rolled) return `${methodPicker}${rolling}`;
        }

        // Assign the numbers with dropdowns. A number can be used as often as it appears in the list.
        const count = {};
        numbers.forEach((n) => { count[n] = (count[n] || 0) + 1; });
        const usedBy = {};
        ABILITIES.forEach((a) => { if (base[a.key]) (usedBy[base[a.key]] = usedBy[base[a.key]] || []).push(a.name); });
        const left = numbers.slice().sort((x, y) => y - x);
        ABILITIES.forEach((a) => { const i = left.indexOf(base[a.key]); if (base[a.key] && i >= 0) left.splice(i, 1); });
        const unique = [...new Set(numbers)].sort((x, y) => y - x);
        const rows = ABILITIES.map((a) => {
          const opts = unique.map((n) => {
            const others = (usedBy[n] || []).filter((name) => name !== a.name);
            const full = others.length >= count[n];
            return `<option value="${n}"${base[a.key] === n ? ' selected' : ''}>${n}${full ? ` (used by ${others.join(' and ')})` : ''}</option>`;
          }).join('');
          return `
            <div class="score-row">
              <label for="score-${a.key}">${a.name}</label>
              <select class="input" id="score-${a.key}" name="score-${a.key}" aria-describedby="score-${a.key}-result">
                <option value="">Choose</option>${opts}
              </select>
              <span class="score-row__result" id="score-${a.key}-result">${resultFor(a)}</span>
            </div>`;
        }).join('');

        const intro = m === 'array'
          ? `<p>Give each ability one number from the standard array: ${WASD.STANDARD_ARRAY.join(', ')}. Use each number once.</p>`
          : '<p>Give each ability one of your rolled scores. Use each one once.</p>';
        return `${methodPicker}${rolling}
          ${intro}
          <button type="button" class="btn" id="suggest-scores" data-wiz-action="suggest">Use suggested scores for ${esc(f.className)}</button>
          <p class="hint">Numbers left: <strong>${left.length ? left.join(', ') : 'none'}</strong></p>
          <div class="score-list">${rows}</div>`;
      },
      actions: {
        // The class's preferred order (best score first), filled from whichever numbers are in use.
        suggest(state) {
          const f = state.fields;
          const s = WASD.classData[f.className].suggested;
          const order = Object.keys(s).sort((x, y) => s[y] - s[x]);
          const numbers = pool(f).sort((x, y) => y - x);
          order.forEach((k, i) => { f[`score-${k}`] = String(numbers[i]); });
          return `Suggested scores filled in for ${f.className}.`;
        },
        rollScores(state) {
          const f = state.fields;
          f.rolled = Array.from({ length: 6 }, () => rollScore(method(f), !!f.rerollOnes));
          ABILITIES.forEach((a) => { delete f[`score-${a.key}`]; });
          return `Rolled ${andList(f.rolled.map((r) => String(r.total)))}. Now give each ability one of them.`;
        },
        toggleReroll(state) {
          state.fields.rerollOnes = !state.fields.rerollOnes;
          return state.fields.rerollOnes ? 'Reroll 1s on.' : 'Reroll 1s off.';
        },
      },
      validate({ fields: f }) {
        const m = method(f);
        const base = baseScores(f);
        if (m === 'manual') {
          const bad = ABILITIES.find((a) => !(base[a.key] >= 3 && base[a.key] <= 18));
          return bad ? { message: `Enter a whole number from 3 to 18 for ${bad.name}.`, field: `manual-${bad.key}` } : null;
        }
        if (m !== 'array' && !f.rolled) return { message: 'Roll your six scores first.', field: 'roll-scores' };
        const empty = ABILITIES.find((a) => !base[a.key]);
        if (empty) return { message: `Choose a score for ${empty.name}.`, field: `score-${empty.key}` };
        const count = {};
        pool(f).forEach((n) => { count[n] = (count[n] || 0) + 1; });
        const users = {};
        for (const a of ABILITIES) {
          const n = base[a.key];
          (users[n] = users[n] || []).push(a.name);
          if (users[n].length > (count[n] || 0)) {
            return {
              message: (count[n] || 0) <= 1
                ? `${n} is used for both ${users[n][0]} and ${a.name}. Use each number once.`
                : `${n} is used ${users[n].length} times, but it is in your list ${count[n]} times.`,
              field: `score-${a.key}`,
            };
          }
        }
        return null;
      },
    },
    // A race that gives a feat (a content pack's, like a variant human): after the scores, so its prerequisites can be checked.
    {
      title: 'Feat',
      when: (st) => !!featGiver(st.fields),
      maybe: (st) => !st.fields.race && raceGivesFeat(),
      rerenderOnChange: true,
      render: ({ fields: f }) => `<p>As ${/^[aeiou]/i.test(featGiver(f)) ? 'an' : 'a'} ${esc(featGiver(f))}, you gain one feat of your choice.</p>
        ${WASD.featUI.picker(sheetOf(f, false), f)}
        <p class="hint">You can also leave it for now and add it later with Add a feat, on the Feats tab of the Features card.</p>`,
      validate: ({ fields: f }) => (f.featName ? WASD.featUI.check(sheetOf(f, false), f) : null),
    },
    {
      title: 'Feat choices',
      when: (st) => featGained(st.fields).length > 0,
      maybe: (st) => ((!st.fields.race && raceGivesFeat()) || !!featGiver(st.fields)) && !st.fields.featName,
      rerenderOnChange: true,
      render(state) {
        const after = sheetOf(state.fields, true);
        return `<p>${esc(state.fields.featName)} lets you choose.</p>${featGained(state.fields).map((g) => WASD.choiceUI.picker(g, state, after)).join('')}`;
      },
      actions: WASD.choiceUI.actions,
      validate: (state) => WASD.choiceUI.checkFull(featGained(state.fields), state.fields),
    },
    // Cantrips, Spells (and a Wizard's prepared spells): only for classes that cast at 1st level.
    // Until a class is chosen, they may still come (the heading says "of 6 to 9").
    ...WASD.spellPicker.steps(spellRules).map((stp) => ({ ...stp, maybe: (st) => !st.fields.className })),
    {
      title: 'Review',
      render({ fields: f }) {
        const raw = build(f);
        const ch = WASD.rules.derive(raw);
        const scores = ch.abilities.map((a) => `${a.key.toUpperCase()} ${a.score} (${signed(a.mod)})`).join(', ');
        const skills = ch.skills.filter((s) => s.proficiency !== 'none').map((s) => `${s.name} ${signed(s.bonus)}`).join(', ');
        const spells = ch.spellcasting ? `<div><dt>Spells</dt><dd>${esc(ch.spellcasting.spells.map((s) => s.name).join(', '))}</dd></div>` : '';
        return `
          <dl class="pair-list review-list">
            <div><dt>Name</dt><dd>${esc(raw.identity.name)}</dd></div>
            <div><dt>Race</dt><dd>${esc(raw.identity.race)}${raw.identity.subrace ? `, subrace ${esc(raw.identity.subrace)}` : ''}</dd></div>
            <div><dt>Class</dt><dd>${esc(f.className)}${raw.identity.subclass ? ` (${esc(raw.identity.subclass)})` : ''}, level 1</dd></div>
            <div><dt>Hit points</dt><dd>${ch.combat.hp.max}</dd></div>
            <div><dt>Armor Class</dt><dd>${ch.combat.armorClass} (${esc(ch.combat.armorName)})</dd></div>
            <div><dt>Speed</dt><dd>${ch.combat.speed} ft</dd></div>
            <div><dt>Ability scores</dt><dd>${esc(scores)}</dd></div>
            <div><dt>Proficient skills</dt><dd>${esc(skills)}</dd></div>
            <div><dt>Features</dt><dd>${esc(ch.features.map((x) => x.name).join(', '))}</dd></div>
            ${ch.feats.length ? `<div><dt>Feat</dt><dd>${esc(ch.feats.map((x) => x.name).join(', '))}</dd></div>` : ''}
            ${spells}
          </dl>
          <p class="hint">${esc(raw.identity.name)} is added to your characters. You can switch between characters on the Characters page.</p>`;
      },
    },
  ];

  // A campaign setting (a content pack's) can leave some of the free rules' classes and races out.
  const offeredClasses = () => Object.keys(WASD.classData).filter((c) => WASD.packs.allowsClass(c));
  const offeredRaces = () => Object.keys(WASD.raceData).filter((r) => WASD.packs.allowsRace(r));
  const settingNote = () => { const st = WASD.packs.setting(); return st && (st.classes || st.races) ? `<p class="hint">The setting in your pack ${esc(st.pack)} offers some of the free rules’ classes and races only.</p>` : ''; };

  /** Can any race give a feat (a content pack's)? Then the Feat step may come until a race is chosen. */
  const raceGivesFeat = () => Object.values(WASD.raceData).some((r) => r.feat);

  /** Open the guided build. `opener` gets focus back if it is cancelled. */
  function open(opener) {
    WASD.wizard.open({
      title: 'New character',
      finishLabel: 'Create character',
      opener: opener || btn,
      steps,
      onFinish({ fields: f }) {
        WASD.lastRoll = null;
        WASD.addCharacter(build(f));
        WASD.announce(`Created ${f.charName.trim()}, a level 1 ${WASD.character.identity.raceLabel} ${f.className}. HP ${WASD.raw.combat.hp.max}, AC ${WASD.character.combat.armorClass}.`);
      },
      onCancel() {
        WASD.announce('New character cancelled. Nothing changed.');
      },
    });
  }
  btn.addEventListener('click', () => open(btn));

  WASD.newCharacter = { build, open };
})(window.WASD);
