/*
 * rules.js: D&D 5e calculations. Pure functions, no DOM.
 *
 * The saved character (the player's own, from
 * localStorage) holds only RAW INPUTS: scores, proficiencies, level, gear.
 * WASD.rules.derive(raw) turns that into the full "sheet" object the cards
 * read (modifiers, saves, skill bonuses, AC, to-hit...). Cards never do math.
 *
 * Change a raw value (e.g. level 4 -> 5, or unequip an item) and every
 * derived number follows.
 *
 * A character can have several classes (js/data/multiclass.js). Below, `level` is the CHARACTER level
 * (proficiency bonus, cantrip dice, racial traits) and `c.level` is the level in one class
 * (features, uses per rest, spells known). With one class the two are the same.
 *
 * Parts of the sheet have files of their own in js/core/rules/ (WASD.rulesParts, only for these files).
 */
(function (WASD) {
  'use strict';

  const { ABILITIES, SKILLS, CONDITIONS, EXHAUSTION, abilityName, num, uniq, isAttuned, isActive, isReplaced, started, spellData, resetSpells, rollEffects,
    abilityMod, classTrackOf, critRollOf, featuresOf, companionsOf, attacksOf, spellcastingOf, resourcesOf, speedsOf, hitDiceOf } = WASD.rulesParts;

  /** Proficiency multiplier per level of skill training. */
  const PROF_MULT = { none: 0, proficient: 1, expertise: 2 };

  /** Display names for item modifier stats. */
  // What an item or a feat can change: modifiers: [{ stat, value }], or { stat: 'str', set: 19 } for a score.
  // toHit and damage on a weapon count for that weapon only; on anything else, for every weapon attack.
  const STAT_LABELS = {
    toHit: 'to hit', damage: 'damage', ac: 'AC', speed: 'Speed', save: 'saving throws', check: 'ability checks',
    initiative: 'initiative', passive: 'passive Perception', hp: 'hit point maximum', hpPerLevel: 'hit points per level',
    spellAttack: 'spell attacks', spellDC: 'spell save DC',
    str: 'Strength', dex: 'Dexterity', con: 'Constitution',
    int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma',
  };

  const proficiencyBonus = (level) => Math.ceil(level / 4) + 1;

  /** "1d6" + 3 -> "1d6+3"; "1d6" + 0 -> "1d6"; "1d6" + -1 -> "1d6-1" */
  const withMod = (dice, mod) => (mod === 0 ? dice : `${dice}${WASD.signed(mod)}`);

  /** "+1 to hit", "+5 Speed", "+3 Strength", "Strength 19" */
  const formatModifier = (m) => (m.set ? `${STAT_LABELS[m.stat] || m.stat} ${m.set}` : `${WASD.signed(m.value)} ${STAT_LABELS[m.stat] || m.stat}`);

  /** A creature can be attuned to three magic items at most (isAttuned: js/core/rules/shared.js). */
  const MAX_ATTUNED = 3;
  const SHIELD_AC = [{ stat: 'ac', value: 2 }];
  const activeMods =(item) => (isActive(item) ? item.modifiers || [] : item.equipped && item.kind === 'shield' ? SHIELD_AC : []);

  /** One damage part { dice:'1d6', bonus:3, type:'piercing' } -> "1d6+3 piercing" */
  const formatPart = (p) => `${p.dice ? withMod(p.dice, p.bonus) : Math.max(0, p.bonus || 0)} ${p.type}`; // no dice: a flat number
  /** All parts: "1d6+3 piercing + 1d6 fire". Damage types stay separate on purpose. */
  const formatDamage = (parts) => parts.map(formatPart).join(' + ');

  /** "Strength and Dexterity" */
  const listAbilities = (keys) => { const n = keys.map((k) => (ABILITIES.find((a) => a.key === k) || { name: k }).name); return n.length < 2 ? n.join('') : `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`; };
  /** What a custom condition does, in words: "disadvantage on attack rolls; speed halved; -2 Armor Class (added for you)". */
  function conditionWords(fx) {
    return [fx.attack ? `${fx.attack === 'adv' ? 'advantage' : 'disadvantage'} on attack rolls` : '', fx.check ? `${fx.check === 'adv' ? 'advantage' : 'disadvantage'} on ability checks` : '',
      fx.saveAdv.length ? `advantage on ${listAbilities(fx.saveAdv)} saves` : '', fx.saveDis.length ? `disadvantage on ${listAbilities(fx.saveDis)} saves` : '',
      fx.saveFail.length ? `${listAbilities(fx.saveFail)} saves fail automatically` : '',
      ...fx.speeds.map((v) => (v === 'zero' ? 'speed 0' : v === 'half' ? 'speed halved' : `${v} feet less speed`)),
      fx.modifiers.length ? `${fx.modifiers.map((m) => `${m.value > 0 ? '+' : ''}${m.value} ${STAT_LABELS[m.stat] || m.stat}`).join(', ')} (added for you)` : ''].filter(Boolean).join('; ');
  }

  const ALL = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
  /**
   * What changes your d20 rolls right now: [{ name, text, attack, check, saveDis, saveFail, abilities }].
   * abilities: only rolls that use one of these (missing = every roll). melee: only melee attacks.
   */
  function rollSources(conditions, exhaustion, heavyLoad, untrained) {
    const list = CONDITIONS.filter((c) => c.rolls && conditions.includes(c.id)).map((c) => ({ name: c.name, ...c.rolls }));
    // Exhaustion 1: ability checks. Exhaustion 3: attack rolls and saving throws too (death saves included).
    if (exhaustion >= 3) list.push({ name: `Exhaustion ${exhaustion}`, attack: 'dis', check: 'dis', saveDis: [...ALL, 'death'], text: 'disadvantage on ability checks, attack rolls and saving throws' });
    else if (exhaustion >= 1) list.push({ name: `Exhaustion ${exhaustion}`, check: 'dis', text: 'disadvantage on ability checks' });
    if (heavyLoad) list.push({ name: 'Heavy load', attack: 'dis', check: 'dis', saveDis: ALL, abilities: ['str', 'dex', 'con'], text: 'disadvantage on rolls that use Strength, Dexterity or Constitution' });
    if (untrained) list.push({ name: untrained, attack: 'dis', check: 'dis', saveDis: ALL, abilities: ['str', 'dex'], text: 'disadvantage on rolls that use Strength or Dexterity' });
    return list;
  }

  /** "advantage on attack rolls and saving throws": what a pack's power gives (advantage). */
  const advantageWords = (list) => (list.length ? `advantage on ${WASD.listNames([['attack', 'attack rolls'], ['check', 'ability checks'], ['save', 'saving throws']].filter(([k]) => list.includes(k)).map(([, w]) => w))}` : '');

  /** The optional class features in use for a class (js/packs/packs.js). */
  const optionsFor = (name) => (WASD.packs && WASD.packs.classOptionsFor ? WASD.packs.classOptionsFor(name) : []);
  /**
   * A pack subclass with kinds (one the player picks, saved in the choice group <subclass key>-kind): the subclass with
   * that kind's features, always prepared spells and spells added, from the kind's level.
   */
  function withKind(sub, c, raw) {
    if (!sub || !sub.kinds || !WASD.packs) return sub;
    const pick = (((raw.choices || {})[`${WASD.packs.subGroupKey(c.name, sub.name)}-kind`]) || [])[0];
    const k = sub.kinds.options.find((o) => WASD.slug(o.name) === pick);
    if (!k || c.level < (sub.kinds.level || 1)) return sub;
    const join = (a, b2) => { const out = { ...(a || {}) }; Object.keys(b2 || {}).forEach((l) => { out[l] = [...(out[l] || []), ...b2[l]]; }); return out; };
    const named = (list) => list.map((n) => (WASD.spells.find((x) => x.name.toLowerCase() === n.toLowerCase()) || {}).name).filter(Boolean);
    const always = Object.fromEntries(Object.keys(k.alwaysPrepared || {}).map((l) => [l, named(k.alwaysPrepared[l])]));
    return { ...sub, kind: k.name, features: join(sub.features, k.features), alwaysPrepared: join(sub.alwaysPrepared, always), spellList: [...(sub.spellList || []), ...named(k.spellList || [])],
      speeds: [...(sub.speeds || []), ...(k.speeds || [])] };
  }

  /**
   * The whole sheet. In Wild Shape (raw.combat.wildshape, js/play/wild-shape.js) it is worked out with the beast's numbers and
   * without the equipment, which merges into the form; the character's own hit points are then in combat.hp.own.
   */
  function derive(raw) {
    const own = deriveSheet(raw, null);
    const form = WASD.wildShape ? WASD.wildShape.formOf(raw) : null;
    if (!form) return withForm(raw, own);
    const items = raw.equipment.items.map((i) => ({ ...i, equipped: false }));
    const sheet = deriveSheet({ ...raw, equipment: { ...raw.equipment, items } }, form);
    const { current, max, temp } = own.combat.hp;
    return {
      ...sheet,
      equipment: own.equipment,
      combat: { ...sheet.combat, hp: { current: form.hp, max: form.beast.hp, temp, own: { current, max } }, hpExtra: own.combat.hpExtra, hpPerLevel: own.combat.hpPerLevel,
        resources: own.combat.resources, armorNotes: [], armorName: `${form.beast.name}${form.beast.armor ? `, ${form.beast.armor}` : ''}`, wildshape: form },
    };
  }

  /**
   * The sheet in a form that a pack feat gives (raw.combat.form, js/play/transform.js), or `own` in normal form. With a beast's
   * statistics the hit points stay the character's, and the equipment does nothing unless it is worn (the player says so).
   */
  function withForm(raw, own) {
    const shift = WASD.forms ? WASD.forms.formOf(raw) : null;
    if (!shift) return own;
    const b = shift.data;
    if (!b) { const sheet = deriveSheet(raw, null, shift); return { ...sheet, combat: { ...sheet.combat, form: shift } }; }
    const items = shift.gear ? raw.equipment.items : raw.equipment.items.map((i) => ({ ...i, equipped: false }));
    const sheet = deriveSheet({ ...raw, equipment: { ...raw.equipment, items } }, WASD.wildShape.numbersOf(b), shift);
    return {
      ...sheet,
      equipment: own.equipment,
      combat: { ...sheet.combat, hp: own.combat.hp, hpExtra: own.combat.hpExtra, hpPerLevel: own.combat.hpPerLevel, resources: own.combat.resources,
        ...(shift.gear ? {} : { armorNotes: [], armorName: `${b.name}${b.armor ? `, ${b.armor}` : ''}` }), form: shift },
    };
  }

  /**
   * form: the beast whose numbers count (Wild Shape, or a pack feat's form with a beast), or null.
   * shift: the pack feat's form the character is in (js/play/transform.js), or nothing.
   */
  function deriveSheet(raw, form, shift) {
    // Every class with its data and (if taken) subclass data. The first one is the starting class.
    const classes = WASD.classesOf(raw).map((c, i) => {
      const cd = (WASD.classData && Object.prototype.hasOwnProperty.call(WASD.classData, c.name) && WASD.classData[c.name]) || null;
      // casting: the class's spellcasting, or its subclass's (WASD.castingOf).
      // opts: the optional class features from packs the player turned on (each from its level); replaced: the names they replace.
      const on = cd ? (raw.choices || {})[`optional-${WASD.slug(c.name)}`] : null;
      // An option for a subclass's feature counts only with that subclass.
      const opts = Array.isArray(on) ? optionsFor(c.name).filter((o) => on.includes(o.id) && c.level >= o.level && (!o.subclass || WASD.slug(o.subclass) === WASD.slug(c.subclass || ''))) : [];
      return { ...c, first: i === 0, cd, sub: cd ? withKind(WASD.subclassOf(c.name, c.subclass), c, raw) : null, casting: cd ? WASD.castingOf(c.name, c.subclass) : null,
        opts, replaced: opts.flatMap((o) => o.replaces || []) };
    });
    const [main] = classes;
    const multi = classes.length > 1;
    const level = classes.reduce((n, c) => n + c.level, 0);
    const classLevel = (name) => (classes.find((c) => c.name === name) || { level: 0 }).level;
    const classWith = (key) => classes.find((c) => c.cd && started(c, c.cd[key]));
    const subWith = (key) => classes.find((c) => c.sub && started(c, c.sub[key]));
    const pb = proficiencyBonus(level);
    const items = raw.equipment.items;
    const equipped = items.filter((i) => i.equipped);
    // How many magic items you can be attuned to: 3, or more from a pack class or subclass ({ 10: 4, 14: 5 } by class level).
    const attuneAt = (t, lv) => Object.keys(t || {}).filter((k) => lv >= Number(k)).reduce((m, k) => Math.max(m, t[k]), 0);
    const maxAttuned = Math.max(MAX_ATTUNED, ...classes.flatMap((c) => [attuneAt(c.cd && c.cd.attunement, c.level), attuneAt(c.sub && c.sub.attunement, c.level)]));

    // Feats (js/data/backgrounds.js and content packs). The character keeps the name, the text and the ability picked;
    // what the feat does is read from its data, so it stops when its pack is off.
    const feats = (raw.feats || []).map((x) => {
      const def = WASD.featData ? WASD.featData(x.name) : null;
      const from = (def && def.raise && def.raise.from) || [];
      return { ...x, def, raises: from.length === 1 ? from[0] : from.includes(x.ability) ? x.ability : '' };
    });
    const featDefs = feats.map((x) => x.def).filter(Boolean);
    // A feat taken twice (repeatable) gives its bonuses and picks twice, but one counter for its uses and one copy of its spells.
    const featOnce = [...new Set(featDefs)];

    // Race and subrace are separate; old saves had the subrace in `race` ("High Elf").
    // Most of what they give is read here from their data, so a race from a content pack stops when its pack is off.
    // Ability score increases, speed, skills and traits were saved with the character when it was made.
    const split = WASD.splitRace ? WASD.splitRace(raw.identity.race, raw.identity.subrace) : { race: raw.identity.race, subrace: raw.identity.subrace || '' };
    const raceDef = WASD.raceDef ? WASD.raceDef(split.race) : null;
    const raceSub = raceDef && (raceDef.subraces || []).find((x) => x.name === split.subrace);
    const raceParts = [raceDef, raceSub].filter(Boolean);
    const fromRace = (key) => raceParts.flatMap((p) => p[key] || []);

    // Add up the modifiers of feats and of the items in use (equipped, and attuned if they need it), by stat.
    // A magic weapon's own to hit and damage stay with that weapon (ownBonus).
    const bonus = {};      // from items
    const featBonus = {};
    const setTo = {};      // { str: 19 }: the score becomes 19 unless it is already higher
    const ofWeapon = (i, m) => i.kind === 'weapon' && (m.stat === 'toHit' || m.stat === 'damage');
    const addTo = (totals, m) => {
      if (m.set) setTo[m.stat] = Math.max(setTo[m.stat] || 0, num(m.set));
      else totals[m.stat] = (totals[m.stat] || 0) + num(m.value);
    };
    equipped.forEach((i) => activeMods(i).filter((m) => !ofWeapon(i, m)).forEach((m) => addTo(bonus, m)));
    [...featDefs, ...raceParts].forEach((d) => (d.modifiers || []).forEach((m) => addTo(featBonus, m))); // a pack race's bonuses work like a feat's
    // A form's bonuses too. With a beast's statistics its ability scores come later, on top of the beast's.
    const shiftMods = (shift && shift.modifiers) || [];
    const isScore = (m) => ABILITIES.some((a) => a.key === m.stat);
    shiftMods.filter((m) => !(form && isScore(m))).forEach((m) => addTo(featBonus, m));
    // An optional class feature's bonuses, from their class level (Roving: +5 speed at 6th).
    classes.forEach((c) => c.opts.forEach((o) => (o.modifiers || []).filter((m) => c.level >= (m.level || 1)).forEach((m) => addTo(featBonus, m))));
    const b = (stat) => (bonus[stat] || 0) + (featBonus[stat] || 0);
    /** A weapon's own magic: { toHit, damage, extra: [{ dice, type }] }. */
    const ownBonus = (itemId) => {
      const i = equipped.find((x) => x.id === itemId);
      const sum = (stat) => (i ? activeMods(i).filter((m) => ofWeapon(i, m) && m.stat === stat).reduce((n, m) => n + num(m.value), 0) : 0);
      return { toHit: sum('toHit'), damage: sum('damage'), extra: (i && isActive(i) && i.extra) || [] };
    };

    // Weapon and armor proficiencies (SRD 5.1): class, subclass (Life Domain: heavy armor), race and subrace.
    // A class taken later gives only some of its proficiencies (js/data/multiclass.js).
    const profsOf = (c, key) => ((c.first ? c.cd : WASD.MULTICLASS[c.name]) || {})[key] || [];
    const weaponProfs = uniq([...classes.flatMap((c) => [...profsOf(c, 'weaponProf'), ...((c.sub && c.sub.weaponProf) || [])]), ...fromRace('weaponProf'), ...featDefs.flatMap((d) => d.weaponProf || [])]);
    const armorProfs = uniq([...classes.flatMap((c) => [...profsOf(c, 'armorProf'), ...((c.sub && c.sub.armorProf) || [])]), ...fromRace('armorProf'), ...featDefs.flatMap((d) => d.armorProf || [])]);
    // A campaign setting can give a class more weapons by name: a free-rules weapon's id, or a pack weapon's name ('name:<slug>').
    const setting = WASD.packs && WASD.packs.setting ? WASD.packs.setting() : null;
    if (setting && setting.weaponProfs) {
      classes.forEach((c) => Object.keys(setting.weaponProfs).filter((k) => WASD.slug(k) === WASD.slug(c.name)).forEach((k) => setting.weaponProfs[k].forEach((n) => {
        const w = WASD.WEAPONS.find((x) => WASD.slug(x.name) === WASD.slug(n) || x.id === WASD.slug(n));
        const id = w ? w.id : `name:${WASD.slug(n)}`;
        if (!weaponProfs.includes(id)) weaponProfs.push(id);
      })));
    }
    const knowsWeapon = (w, name) => !main.cd || weaponProfs.includes(w.cat) || weaponProfs.includes(w.id) || (!!name && weaponProfs.includes(`name:${WASD.slug(name)}`));
    const knowsArmor = (cat) => !main.cd || armorProfs.includes(cat);
    // Half proficiency on checks you aren't proficient in: Jack of All Trades (Bard 2, rounded down)
    // and Remarkable Athlete (Champion 7, rounded up, Strength/Dexterity/Constitution only).
    const halfRules = classes.flatMap((c) => [c.cd && c.cd.halfProf, c.sub && c.sub.halfProf].filter((h) => started(c, h)));
    const half = (ability) => Math.max(0, ...halfRules.filter((h) => !h.abilities || h.abilities.includes(ability))
      .map((h) => (h.roundUp ? Math.ceil(pb / 2) : Math.floor(pb / 2))));

    const scores = {};
    const mods = {};
    const bases = {}; // the scores without items: what an Ability Score Improvement works with
    // Barbarian 20, Primal Champion: Strength and Constitution +4, maximum 24.
    const capstone = (classWith('scoreBonus') || { cd: {} }).cd.scoreBonus;
    const withCapstone = (k, n) => (capstone && capstone.scores[k] ? Math.min(capstone.max, n + capstone.scores[k]) : n);
    ABILITIES.forEach((a) => {
      const saved = raw.abilityScores[a.key];
      // A feat that raises a score stops at 20, like an Ability Score Improvement.
      const up = feats.reduce((n, x) => n + (x.raises === a.key ? x.def.raise.by : 0), 0);
      bases[a.key] = withCapstone(a.key, up ? Math.max(saved, Math.min(20, saved + up)) : saved);
      scores[a.key] = Math.max(bases[a.key] + b(a.key), setTo[a.key] || 0);
      mods[a.key] = abilityMod(scores[a.key]);
    });
    // Powers from packs that are switched on (raw.combat.active[id], js/play/powers.js): while what they need is worn (no armor,
    // or light armor; no shield), their bonuses count, a number or an ability modifier (at least 1). Not ability scores,
    // so they are added here, once the modifiers are known.
    const armorWorn = equipped.find((i) => i.armor);
    const armorKind = !armorWorn ? 'none' : armorWorn.armor.addDex === false ? 'heavy' : armorWorn.armor.maxDex != null ? 'medium' : 'light';
    // A feat's powers count from the moment it is taken, and go by the character's level.
    const powerSources = [...classes.flatMap((c) => [c.sub, ...c.opts].map((src) => ({ c, src }))), ...featOnce.map((src) => ({ c: { name: '', level, replaced: [] }, src, feat: true }))];
    const packPowers = powerSources.filter(({ src }) => src && src.powers).flatMap(({ c, src, feat }) => src.powers
      .filter((q) => feat || (c.level >= (q.level || 1) && !isReplaced(q.name, c.replaced)))
      .map((q) => {
        const id = feat ? `pack-feat-${WASD.slug(src.name)}-${WASD.slug(q.name)}` : `pack-${WASD.slug(c.name)}-${WASD.slug(q.name)}`;
        const blocked = [q.armor === 'none' && armorKind !== 'none' ? 'armor' : '', q.armor === 'light' && ['medium', 'heavy'].includes(armorKind) ? `${armorKind} armor` : '',
          q.noShield && equipped.some((i) => i.kind === 'shield') ? 'a shield' : ''].filter(Boolean);
        const parts = (q.modifiers || []).map((m) => ({ stat: m.stat, value: m.ability ? Math.max(1, mods[m.ability]) : num(m.value) }));
        return { id, name: q.name, cls: c.name, level: q.level || 1, spends: q.spends || '', text: q.text || '', source: src.name, on: !!(raw.combat.active || {})[id], blocked, parts,
          temp: (q.tempPerLevel || 0) * c.level, group: q.group || '', freeSwitch: !!q.freeSwitch && c.level >= q.freeSwitch, stays: !!q.stays, feat: !!feat,
          advantage: q.advantage || [], weapon: q.weapon === 'halfProf' ? Math.floor(pb / 2) : num(q.weapon) };
      }));
    // An attack or extra damage that a power gives shows only while that power is on.
    const powerOn = (c, name) => !name || packPowers.some((q) => q.on && !q.blocked.length && q.cls === c.name && WASD.slug(q.name) === WASD.slug(name));
    packPowers.filter((q) => q.on && !q.blocked.length).forEach((q) => q.parts.forEach((m) => addTo(featBonus, m)));
    // The player's own conditions (content packs), with their level and time left: raw.combat.customConditions
    // [{ name, level, left }]. Their bonuses count here; their rolls and speed below. One whose pack is off does nothing.
    const customConditions = (raw.combat.customConditions || []).filter((x) => x && typeof x.name === 'string').map((x) => {
      const def = WASD.packs && WASD.packs.conditionData ? WASD.packs.conditionData(x.name) : null;
      const maxLevel = def ? 1 + (def.levels || []).length : 1;
      const lv = Math.max(1, Math.min(maxLevel, Math.floor(Number(x.level) || 1)));
      const parts = def ? [def, ...(def.levels || []).slice(0, lv - 1)] : [];
      const join = (k) => [...new Set(parts.flatMap((y) => y[k] || []))];
      const last = (k) => parts.reduce((v, y) => y[k] || v, '');
      const fx = { attack: last('attack'), check: last('check'), saveAdv: join('saveAdv'), saveDis: join('saveDis'), saveFail: join('saveFail'),
        speeds: parts.map((y) => y.speed).filter((v) => v !== undefined && v !== ''), modifiers: parts.flatMap((y) => y.modifiers || []) };
      const left = def && def.duration && Number.isFinite(Number(x.left)) ? Math.max(0, Math.floor(Number(x.left))) : null;
      return { name: def ? def.name : x.name, missing: !def, summary: def ? def.summary : '', levelText: lv > 1 ? (def.levels[lv - 2].summary || '') : '',
        level: lv, maxLevel, left, unit: def && def.duration ? def.duration.unit : '', ends: (def && def.ends) || '', pack: def ? def.pack : '', fx };
    });
    customConditions.filter((c) => !c.missing).forEach((c) => c.fx.modifiers.forEach((m) => addTo(featBonus, m)));
    // A pack subclass's bonuses, from their class level: a number or an ability modifier, some only in some armor
    // (none; light or none; heavy). Like the powers, added once the modifiers are known.
    const armorFits = (need) => !need || (need === 'none' ? armorKind === 'none' : need === 'light' ? ['none', 'light'].includes(armorKind) : armorKind === need);
    classes.filter((c) => c.sub && c.sub.pack && c.sub.modifiers).forEach((c) => c.sub.modifiers
      .filter((m) => c.level >= (m.level || 1) && armorFits(m.armor))
      .forEach((m) => addTo(featBonus, { stat: m.stat, value: m.ability ? mods[m.ability] : num(m.value) })));

    // Hit points: the saved maximum is what the levels gave. Feats and items come on top while they count:
    // flat, for each level, and 1 for each level when they raise the Constitution modifier.
    const hpExtra = (mods.con - abilityMod(withCapstone('con', raw.abilityScores.con))) * level + b('hp') + b('hpPerLevel') * level;
    const hpMax = Math.max(1, raw.combat.hp.max + hpExtra);
    // Wild Shape: the beast's Strength, Dexterity and Constitution, from here on. The hit points above are the character's own.
    if (form) ['str', 'dex', 'con'].forEach((k) => { scores[k] = form.beast.scores[k]; mods[k] = abilityMod(scores[k]); });
    if (form) shiftMods.filter(isScore).forEach((m) => { scores[m.stat] = m.set ? Math.max(scores[m.stat], num(m.set)) : scores[m.stat] + num(m.value); mods[m.stat] = abilityMod(scores[m.stat]); });

    // Save proficiencies: the starting class's two, plus Diamond Soul (Monk 14: all) or Slippery Mind (Rogue 15: Wisdom).
    const saveProfs = (raw.proficiencies.saves || []).slice();
    classes.flatMap((c) => ((c.cd && c.cd.saveProfAt) || []).filter((x) => started(c, x))).forEach((x) => {
      (x.all ? ABILITIES.map((a) => a.key) : [x.ability]).forEach((k) => { if (!saveProfs.includes(k)) saveProfs.push(k); });
    });
    feats.filter((x) => x.def).forEach((x) => saveProfs.push(...(x.def.saves || []), ...(x.def.raise && x.def.raise.save && x.raises ? [x.raises] : [])));
    // A pack subclass's saving throw (save: from its level). A character that already has it chooses one of `instead`
    // (the choice group <subclass key>-save, read here before the choices are worked out, like the optional features).
    const savesBefore = saveProfs.slice();
    classes.forEach((c) => {
      const sv = c.sub && c.sub.save;
      if (!sv || c.level < (sv.level || c.sub.level || 1)) return;
      if (!savesBefore.includes(sv.ability)) { if (!saveProfs.includes(sv.ability)) saveProfs.push(sv.ability); return; }
      const pick = (((raw.choices || {})[`${WASD.packs.subGroupKey(c.name, c.sub.name)}-save`]) || [])[0];
      if ((sv.instead || []).includes(pick) && !saveProfs.includes(pick)) saveProfs.push(pick);
    });
    // Paladin Aura of Protection (6th level): add Charisma modifier (at least +1) to your saving throws.
    const auraRule = (classWith('saveAura') || { cd: {} }).cd.saveAura;
    const aura = auraRule ? Math.max(auraRule.min, mods[auraRule.ability]) : 0;
    // A pack class or subclass rule (attunedSaves: from that level): +1 to every saving throw for each magic item you are attuned to.
    const attunedSaves = classes.some((c) => started(c, c.cd && c.cd.attunedSaves) || started(c, c.sub && c.sub.attunedSaves)) ? items.filter(isAttuned).length : 0;
    const abilities = ABILITIES.map((a) => {
      const saveProficient = saveProfs.includes(a.key);
      return {
        key: a.key,
        name: a.name,
        score: scores[a.key],
        base: bases[a.key], // without items
        mod: mods[a.key],
        check: mods[a.key] + half(a.key) + b('check'), // ability check bonus (modifier + any half proficiency)
        // 'save' item bonuses (e.g. Ring of Protection) apply to every saving throw.
        save: mods[a.key] + (saveProficient ? pb : 0) + b('save') + aura + attunedSaves,
        saveProficient,
      };
    });

    // Class, subclass and race choices (js/data/choices.js): Expertise, Lore skills, invocations,
    // Pact Boon, Metamagic, favored enemy and terrain, land, bonus cantrips, Magical Secrets...
    const casters = classes.filter((c) => c.casting && c.level >= c.casting.from);
    /** The highest spell level a class gives on its own table: what it can learn, whatever the shared slots are. */
    const maxSpellOf = (c) => (casters.includes(c) ? WASD.slotsAt(c.casting, c.level).reduce((m, t) => (t.total > 0 ? Math.max(m, t.level) : m), 0) : 0);
    // Background (the SRD has one, Acolyte): skills, a feature and language choices. Any other
    // background is free text and adds nothing by itself.
    const bgDef = WASD.backgroundData ? WASD.backgroundData(raw.identity.background) : null;
    const given = [...(bgDef ? [bgDef] : []), ...featDefs]; // both can give skills, languages and tools
    // Languages and tools that need no choice: race, subrace, class, background.
    // (Druidic and Thieves' Cant are class features, so a class taken later gives them too.)
    // A pack subclass can give skills, tools and languages too (a class taken later gets them all: they aren't the class's own).
    const fromSub = (key) => classes.flatMap((c) => (c.sub && Array.isArray(c.sub[key]) ? c.sub[key] : []));
    const fixedLanguages = uniq([...fromRace('languages'), ...classes.flatMap((c) => (c.cd && c.cd.languages) || []), ...fromSub('languages'), ...given.flatMap((d) => d.languages || [])]);
    const fixedTools = uniq([...fromRace('tools'), ...classes.flatMap((c) => profsOf(c, 'tools')), ...fromSub('tools'), ...given.flatMap((d) => d.tools || [])]);
    // Spells from feats: the ability they use, and whether a spell slot can cast them too.
    const featCaster = featDefs.find((d) => d.spellAbility) || {};
    const givenSkills = [...given.flatMap((d) => d.skills || []), ...fromSub('skills')];
    // Fighting Style (Fighter 1, Paladin 2, Ranger 2; Champion 10 gets a second). Only names the
    // class can choose count, so a hand-edited file can't add anything else.
    // Each class has its own picks, but no style counts twice.
    const fsChosen = [];
    const fsSlots = classes.flatMap((c) => {
      const def = c.cd && c.cd.fightingStyle;
      if (!def || c.level < def.from) return [];
      const saved = raw.choices || {};
      const allowed = 1 + (c.sub && c.sub.extraFightingStyle && c.level >= c.sub.extraFightingStyle ? 1 : 0);
      const mine = [];
      ((c.first ? saved.fightingStyles : (saved.fightingStylesOf || {})[c.name]) || []).forEach((n) => {
        if (mine.length < allowed && def.options.includes(n) && !fsChosen.includes(n)) { mine.push(n); fsChosen.push(n); }
      });
      return Array.from({ length: allowed }, (_, index) => ({ cls: c.name, first: c.first, index, options: def.options, chosen: mine[index] || '' }));
    });
    // Racial spells use the race's ability (High Elf: Intelligence; a pack race says which).
    // A pack race's ability can be the player's choice (raceAbility-<race key> in the choices; the first until then).
    const abilityOfPart = (p, key) => (Array.isArray(p.spellAbility) ? ([].concat((raw.choices || {})[`raceAbility-${key}`] || []).find((k) => p.spellAbility.includes(k)) || p.spellAbility[0]) : p.spellAbility);
    const raceAbility = (raceSub && raceSub.spellAbility && abilityOfPart(raceSub, `${WASD.slug(split.race)}-${WASD.slug(raceSub.name)}`)) || (raceDef && raceDef.spellAbility && abilityOfPart(raceDef, WASD.slug(split.race))) || '';
    const cantripClass = (raceSub && raceSub.cantripClass) || (raceDef && raceDef.cantripClass) || '';
    // Cantrips a pack race or subrace lets you pick: from one class's list, or any.
    const cantripsFrom = raceSub && (raceSub.pick || {}).cantrips ? split.subrace : split.race;
    const groupDefs = { raceCantrips: { className: cantripClass, anyClass: !cantripClass, ability: raceAbility, source: cantripsFrom, name: `Cantrips (${cantripsFrom})` } };
    const choices = WASD.resolveChoices
      ? WASD.resolveChoices(raw, { level, classes, raceDef, raceSub, given, givenSkills, featCaster, maxSpellOf, languages: fixedLanguages, tools: fixedTools, weaponProfs: main.cd ? weaponProfs : null, groupDefs, fightingStyles: fsChosen.slice(),
        styleOwners: fsSlots.filter((x) => x.chosen).map((x) => ({ name: x.chosen, owner: classes.find((c) => c.name === x.cls) })), savesBefore })
      : { groups: [], skills: {}, spells: [], marks: {}, languages: [], tools: [], weapons: [], agonizing: false, landSpells: [], resources: [] };
    // Weapons picked for a feat (ids) count like the others, from here on (attacks are worked out below).
    (choices.weapons || []).forEach((id) => { if (!weaponProfs.includes(id)) weaponProfs.push(id); });
    // Spells a feat always gives: cantrips at will, others once per long rest without a slot. A spell with a cost
    // (spellCosts) spends the feat's counter instead, as often as it lasts; cost 0 is at will.
    featOnce.forEach((d) => (d.spells || []).forEach((name) => {
      const leveled = (spellData(name) || { level: 1 }).level > 0;
      const costs = (d.spellCosts || []).find((x) => x.spell === name);
      const counter = costs && costs.cost ? (d.resources || []).find((r) => r.name === costs.counter) : null;
      choices.spells.push({ name, source: d.name, cls: '', ability: d.spellAbility, innate: leveled, withSlots: !!d.spellSlots, atWill: !!costs && !costs.cost && leveled,
        charges: counter ? { id: counter.id, joins: counter.addsTo || '', name: counter.name, cost: costs.cost, perLevel: costs.perLevel || 0, to: costs.to || 0 } : null });
    }));
    // Spells a pack race gives at a character level: once per long rest without a slot (cantrips at will).
    raceParts.forEach((p) => Object.keys(p.spellsAt || {}).filter((l) => level >= Number(l)).forEach((l) => p.spellsAt[l].forEach((name) => {
      choices.spells.push({ name, source: p.spellSource || split.race, cls: '', ability: raceAbility, innate: (spellData(name) || { level: 1 }).level > 0, withSlots: false });
    })));
    // Spells an optional class feature gives at a class level: known, once per long rest without a slot, and with the class's slots.
    classes.forEach((c) => c.opts.forEach((o) => Object.keys(o.spellsAt || {}).filter((l) => c.level >= Number(l)).forEach((l) => o.spellsAt[l].forEach((name) => {
      choices.spells.push({ name, source: o.name, cls: c.name, innate: (spellData(name) || { level: 1 }).level > 0, withSlots: !!c.casting });
    }))));
    // Saved skills, then what choices add (a choice never lowers expertise to proficient).
    const skillProfs = { ...(raw.proficiencies.skills || {}) };
    givenSkills.forEach((n) => { if (!skillProfs[n]) skillProfs[n] = 'proficient'; });
    Object.keys(choices.skills).forEach((n) => {
      if (choices.skills[n] === 'expertise' || !skillProfs[n]) skillProfs[n] = choices.skills[n];
    });
    const skills = SKILLS.map((s) => {
      // Wild Shape: you gain the beast's skill proficiencies, and use its bonus when that is higher.
      const beastSkill = form ? form.beast.skills[s.name] : undefined;
      const proficiency = skillProfs[s.name] || (beastSkill !== undefined ? 'proficient' : 'none');
      const ownSkill = mods[s.ability] + pb * PROF_MULT[proficiency] + (proficiency === 'none' ? half(s.ability) : 0);
      return { name: s.name, ability: s.ability, proficiency, bonus: Math.max(ownSkill, beastSkill === undefined ? -99 : beastSkill) + b('check'),
        // Reliable Talent (Rogue 11): a d20 roll of 9 or lower counts as 10 on proficient checks.
        minRoll: classWith('reliableTalent') && proficiency !== 'none' ? 10 : 0,
        // Heavy and some medium armor: disadvantage on Stealth (filled in below, once armor is known).
        disadvantage: '' };
    });
    const perception = skills.find((s) => s.name === 'Perception');
    const stealthSkill = skills.find((s) => s.name === 'Stealth');

    // A fighting style chosen from the Fighting Style list (a feat, race or pack subclass) works like a class's.
    ((choices.picked || {}).extraFightingStyle || []).forEach((id) => {
      const n = Object.keys(WASD.FIGHTING_STYLES).find((k) => WASD.slug(k) === id);
      if (n && !fsChosen.includes(n)) fsChosen.push(n);
    });
    const hasStyle = (n) => fsChosen.includes(n);

    // Armor Class: the equipped armor's base + Dex (capped for medium armor), or 10 + Dex unarmored.
    const armorItem = equipped.find((i) => i.armor);
    const shieldOn = equipped.some((i) => i.kind === 'shield'); // its +2 AC is an item modifier
    // The armor's table entry (an item can carry its own numbers, item.stats: one that isn't in the SRD tables).
    const armorInfo = armorItem && WASD.armorData ? armorItem.stats || WASD.armorData(armorItem.srd, armorItem.id, armorItem.name) : null;
    // A pack feat's medium armor rule: more Dexterity to AC, no Stealth disadvantage. Several feats: the best of each.
    const inMedium = !!(armorInfo && armorInfo.cat === 'medium');
    const mediumRule = featOnce.filter((d) => d.mediumArmor).reduce((o, d) => ({
      maxDex: Math.max(o.maxDex, d.mediumArmor.maxDex || 0), stealth: o.stealth || (d.mediumArmor.stealth ? d.name : ''),
    }), { maxDex: 0, stealth: '' });
    let armorClass;
    if (armorItem) {
      const a = armorItem.armor;
      const most = a.maxDex != null && inMedium && mediumRule.maxDex ? Math.max(a.maxDex, mediumRule.maxDex) : a.maxDex;
      const dex = most == null ? mods.dex : Math.min(mods.dex, most);
      armorClass = a.base + (a.addDex === false ? 0 : dex);
      if (hasStyle('Defense')) armorClass += 1; // Defense: +1 AC while wearing armor
    } else {
      // Unarmored: 10 + Dex, or a class/subclass rule such as Unarmored Defense
      // (Barbarian 10 + Dex + Con, Monk 10 + Dex + Wis) or Draconic Resilience (13 + Dex).
      // A Monk's Unarmored Defense doesn't work with a shield (Barbarian's does).
      // With several ways to work out AC you use the best one. Unarmored Defense counts from one class only.
      const ways = [{ base: 10, add: ['dex'] }];
      // Natural armor from a pack race: its own base, with or without Dexterity. A shield still adds.
      raceParts.filter((p) => p.unarmored && !form).forEach((p) => ways.push({ base: p.unarmored.base, add: p.unarmored.dex ? ['dex'] : [] }));
      let hasDefense = false;
      classes.forEach((c) => {
        const defense = !!(c.cd && c.cd.unarmoredDefense);
        const rule = c.first ? raw.combat.unarmored : (c.sub && c.sub.unarmored) || (c.cd && c.cd.start && c.cd.start.unarmored);
        if (rule && !(defense && hasDefense) && !(c.cd && c.cd.unarmoredNoShield && shieldOn)) ways.push(rule);
        if (defense) hasDefense = true;
      });
      armorClass = Math.max(...ways.map((w) => w.base + w.add.reduce((sum, k) => sum + mods[k], 0)), form ? form.beast.ac : 0);
    }
    // A pack feat's form: the Armor Class can't be lower than the form's, or the beast's when the armor is worn over it.
    const fromShift = shift ? Math.max(shift.ac || 0, form ? form.beast.ac : 0) : 0;
    const shiftAc = fromShift > armorClass;
    if (shiftAc) armorClass = fromShift;
    armorClass += b('ac');

    // Armor rules from the SRD table: Strength requirement (speed -10 ft), Stealth disadvantage,
    // and what happens without proficiency. Shown as notes on the Combat card.
    const armorNotes = [];
    let armorSpeed = 0;
    // Optional rule: weight. 'capacity' shows carrying capacity (Strength x 15); 'variant' is the SRD's
    // Variant: Encumbrance (over 5 x Strength: speed -10; over 10 x Strength: speed -20 and disadvantage
    // on Strength, Dexterity and Constitution checks, attacks and saves; it replaces armor's Strength column).
    const loadMode = form ? 'off' : (raw.options && raw.options.encumbrance) || 'off';
    const weightOf = (i) => {
      if (typeof i.weight === 'number') return i.weight;
      const w = (i.kind === 'weapon' && WASD.weaponData && WASD.weaponData(i.srd, i.id, i.name))
        || ((i.armor || i.kind === 'shield') && WASD.armorData && WASD.armorData(i.srd, i.id, i.name));
      return w && typeof w.weight === 'number' ? w.weight : null;
    };
    const coinCount = Object.values(raw.equipment.coins || {}).reduce((t, n) => t + (Number(n) || 0), 0);
    const carried = items.reduce((t, i) => t + (weightOf(i) || 0) * (i.qty || 1), 0) + coinCount / 50;
    const unweighed = items.filter((i) => weightOf(i) === null).map((i) => i.name);
    const capacity = scores.str * 15;
    let loadState = 'none';
    let loadSpeed = 0;
    if (loadMode !== 'off') {
      if (carried > capacity) loadState = 'over';
      else if (loadMode === 'variant' && carried > scores.str * 10) loadState = 'heavy';
      else if (loadMode === 'variant' && carried > scores.str * 5) loadState = 'encumbered';
      if (loadMode === 'variant') loadSpeed = loadState === 'heavy' || loadState === 'over' ? -20 : loadState === 'encumbered' ? -10 : 0;
    }
    const load = {
      mode: loadMode, weight: Math.round(carried * 100) / 100, capacity, pushDrag: scores.str * 30,
      encumberedAt: scores.str * 5, heavyAt: scores.str * 10, state: loadState, speed: loadSpeed, unweighed,
      weightOf: Object.fromEntries(items.map((i) => [i.id, weightOf(i)])),
    };
    if (armorInfo && armorInfo.str && scores.str < armorInfo.str && loadMode === 'variant') {
      armorNotes.push(`${armorItem.name} needs Strength ${armorInfo.str}, but the encumbrance rule replaces that (your carried weight sets your speed).`);
    } else if (armorInfo && armorInfo.str && scores.str < armorInfo.str) {
      if (raceParts.some((p) => p.heavyArmorNoSlow)) armorNotes.push(`${armorItem.name} needs Strength ${armorInfo.str}, but heavy armor doesn’t slow you (${split.race}).`);
      else { armorSpeed = -10; armorNotes.push(`${armorItem.name} needs Strength ${armorInfo.str}: speed −10 feet (included).`); }
    }
    const noStealthPenalty = inMedium && armorInfo.stealth && mediumRule.stealth;
    const stealthDisadvantage = armorInfo && armorInfo.stealth && !noStealthPenalty ? armorItem.name : '';
    stealthSkill.disadvantage = stealthDisadvantage;
    if (stealthDisadvantage) armorNotes.push(`${armorItem.name}: disadvantage on Stealth checks.`);
    if (noStealthPenalty) armorNotes.push(`${armorItem.name}: no disadvantage on Stealth checks (${mediumRule.stealth}).`);
    const lacks = [];
    if (armorInfo && !knowsArmor(armorInfo.cat)) lacks.push(`${armorInfo.cat} armor`);
    if (shieldOn && !knowsArmor('shield')) lacks.push('shields');
    if (lacks.length) armorNotes.push(`Not proficient with ${lacks.join(' or ')}: disadvantage on ability checks, saving throws and attack rolls that use Strength or Dexterity, and you can’t cast spells.`);

    // Conditions, exhaustion, a heavy load and armor you aren't proficient with change your d20 rolls.
    const conditions = (raw.combat.conditions || []).filter((id) => CONDITIONS.some((c) => c.id === id));
    const exhaustion = Math.max(0, Math.min(6, raw.combat.exhaustion || 0));
    // Powers that are switched on (js/play/powers.js): rage, reckless attack, sacred weapon.
    const on = raw.combat.active || {};
    const heavyArmor = !!armorItem && armorItem.armor.addDex === false;
    const rager = on.rage ? classWith('rageFrom') : null;
    const raging = !!rager;
    const rageHelps = raging && !heavyArmor; // no benefits in heavy armor
    const reckless = !!(on.reckless && classWith('recklessFrom'));
    const sacred = on.sacred && subWith('sacredWeapon') ? on.sacred : null; // the weapon's attack id
    const mindless = raging && !!subWith('mindlessRage');
    const rageDamage = rageHelps ? Number(((rager.cd.track || {})['Rage damage'] || [])[rager.level - 1]) || 0 : 0;
    const active = [];
    if (raging) {
      active.push({ id: 'rage', name: on.frenzy ? 'Raging (frenzy)' : 'Raging', text: `${rageHelps
        ? `+${rageDamage} damage with Strength melee weapon attacks, advantage on Strength checks and saves (both added for you), and resistance to bludgeoning, piercing and slashing damage (halve it yourself)`
        : 'no benefits while you wear heavy armor'}. No spells or concentration.${mindless ? ' You can’t be charmed or frightened.' : ''}${on.frenzy ? ' One melee weapon attack as a bonus action each turn after the first.' : ''}` });
    }
    packPowers.filter((q) => q.on).forEach((q) => active.push({ id: q.id, name: q.name, text: q.blocked.length
      ? `no benefits while you have ${WASD.listNames(q.blocked, 'or')}. ${q.text}`
      : (() => {
        const gives = [...q.parts.map((m) => `${m.value >= 0 ? '+' : ''}${m.value} ${STAT_LABELS[m.stat]}`), q.weapon ? `+${q.weapon} to hit and damage with weapons, natural weapons and unarmed strikes` : '', advantageWords(q.advantage)].filter(Boolean);
        return `${gives.length ? `${gives.join(', ')} (added for you). ` : ''}${q.text}`;
      })() }));
    if (reckless) active.push({ id: 'reckless', name: 'Reckless Attack', text: 'advantage on your Strength melee weapon attacks this turn; attacks against you have advantage until your next turn.' });
    const sources = rollSources(mindless ? conditions.filter((c) => c !== 'frightened') : conditions, exhaustion, loadMode === 'variant' && (loadState === 'heavy' || loadState === 'over'),
      lacks.length ? `Not proficient with ${lacks.join(' or ')}` : '');
    packPowers.filter((q) => q.on && !q.blocked.length && q.advantage.length).forEach((q) => sources.push({ name: q.name, ...(q.advantage.includes('attack') ? { attack: 'adv' } : {}),
      ...(q.advantage.includes('check') ? { check: 'adv' } : {}), saveAdv: q.advantage.includes('save') ? [...ABILITIES.map((a) => a.key), 'death'] : [], text: advantageWords(q.advantage) }));
    if (rageHelps) sources.push({ name: 'Rage', check: 'adv', saveAdv: ['str'], abilities: ['str'], text: 'advantage on Strength checks and Strength saves' });
    // The player's own conditions: their rolls, as the free rules' do.
    customConditions.filter((c) => !c.missing).forEach((c) => {
      const { fx } = c;
      const words = [fx.attack ? `${fx.attack === 'adv' ? 'advantage' : 'disadvantage'} on attack rolls` : '', fx.check ? `${fx.check === 'adv' ? 'advantage' : 'disadvantage'} on ability checks` : '',
        fx.saveAdv.length ? `advantage on ${listAbilities(fx.saveAdv)} saves` : '', fx.saveDis.length ? `disadvantage on ${listAbilities(fx.saveDis)} saves` : '',
        fx.saveFail.length ? `${listAbilities(fx.saveFail)} saves fail automatically` : ''].filter(Boolean);
      if (words.length) sources.push({ name: c.level > 1 ? `${c.name} ${c.level}` : c.name, ...(fx.attack ? { attack: fx.attack } : {}), ...(fx.check ? { check: fx.check } : {}), saveAdv: fx.saveAdv, saveDis: fx.saveDis, saveFail: fx.saveFail, text: words.join(', ') });
    });
    if (reckless) sources.push({ name: 'Reckless Attack', attack: 'adv', abilities: ['str'], melee: true, text: 'advantage on Strength melee weapon attacks' });
    // Indomitable Might (Barbarian 18): a Strength check total is at least the Strength score.
    const minStr = classWith('indomitableMight') ? scores.str : 0;
    abilities.forEach((a) => { if (a.key === 'str') a.minTotal = minStr; });
    skills.forEach((s) => { if (s.ability === 'str') s.minTotal = minStr; });
    abilities.forEach((a) => { a.checkEffects = rollEffects(sources, 'check', a.key); a.saveEffects = rollEffects(sources, 'save', a.key); });
    skills.forEach((s) => { s.effects = rollEffects(sources, 'check', s.ability); });

    const attacks = attacksOf({ raw, classes, level, mods, pb, b, items, equipped, featOnce, raceDef, choices, form, shift, packPowers,
      sources, active, sacred, rageDamage, armorKind, shieldOn, classLevel, classWith, hasStyle, knowsWeapon, ownBonus, powerOn });

    const usedMap = raw.combat.resourcesUsed || {};
    const spellcasting = spellcastingOf({ raw, classes, casters, maxSpellOf, choices, raceParts, raceDef, raceSub, raceAbility, split, main, multi,
      mods, pb, b, sources, usedMap });

    const resources = resourcesOf({ classes, raceParts, featOnce, choices, items, level, mods, pb, usedMap, spellcasting });
    const { speed, otherSpeeds } = speedsOf({ raw, classes, form, shift, b, armorItem, shieldOn, heavyArmor, armorSpeed, load, customConditions, conditions, exhaustion,
      raceParts, raceSub, split, level, featDefs });
    const hitDicePools = hitDiceOf(raw, classes);
    const ds = raw.combat.deathSaves || {};

    const classTrack = classTrackOf(classes);
    const critOn = critRollOf(classes);
    const features = featuresOf({ raw, classes, split, raceParts, raceSub });
    const companions = companionsOf({ raw, classes, mods, pb, b });

    return {
      identity: {
        ...raw.identity, race: split.race, subrace: split.subrace, raceLabel: split.subrace || split.race,
        level, // character level
        backgroundMissing: !!raw.identity.backgroundPack && !bgDef, // it came from a pack that isn't on
        // The race or subrace came from a pack that isn't on: its name, or ''.
        raceMissing: (raw.identity.racePack && !raceDef && split.race) || (raw.identity.subracePack && !raceSub && split.subrace) || '',
        racePack: (raceSub && raceSub.pack) || (raceDef && raceDef.pack) || '',
        // missing: the subclass isn't in the app or a pack that is on; classMissing: the same for the class (classPack: its pack)
        classes: classes.map((c) => ({ name: c.name, level: c.level, subclass: c.subclass, pack: (c.sub && c.sub.pack) || '', missing: !!(c.cd && c.subclass && !c.sub),
          classPack: (c.cd && c.cd.pack) || '', classMissing: !c.cd })),
        classLabel: multi ? classes.map((c) => `${c.name} ${c.level}`).join(' / ') : main.name, // "Rogue" or "Fighter 3 / Wizard 2"
      },
      proficiencyBonus: pb,
      classTrack, // [{ label, value, cls, sub? }]; value null = not yet; sub: the subclass whose table it is
      packPowers: packPowers.map(({ parts, ...q }) => q), // [{ id, name, cls, level, spends, text, source, on, blocked }] (js/play/powers.js)
      companions, // [{ id, name, kind, source, cls, ac, hp: { current, max }, speed, scores, saves, skills, traits, attacks }] (Combat card)
      supremeHealing: !!subWith('maxHealDice'), // Life Domain 17
      combat: {
        armorClass,
        armorNotes,          // Strength requirement, Stealth disadvantage, missing proficiency
        stealthDisadvantage, // name of the armor that gives it, or ''
        armorName: shiftAc ? `${shift.name}${shieldOn ? ' and shield' : ''}` : shieldOn ? (armorItem ? `${armorItem.name} and shield` : 'Shield') : (armorItem ? armorItem.name : 'No armor'),
        // In Wild Shape these are the beast's, and own: { current, max } is the character's (derive above).
        hp: { ...raw.combat.hp, max: hpMax, current: Math.min(hpMax, raw.combat.hp.current) },
        hpExtra,                       // how much of the maximum comes from feats and items now
        hpPerLevel: b('hpPerLevel'),   // of that, for each level
        initiative: mods.dex + half('dex') + b('check') + b('initiative'), // initiative is a Dexterity check
        // Feral Instinct (Barbarian 7): advantage on initiative.
        initiativeEffects: (() => { const e = rollEffects(sources, 'check', 'dex'); return classWith('feralInstinct') ? { ...e, adv: [...e.adv, 'Feral Instinct'] } : e; })(),
        deathSaveEffects: rollEffects(sources, 'save', 'death'),
        rollSources: sources, // what changes your d20 rolls now: [{ name, text, ... }]
        speed: speed.speed,
        speedNote: speed.note,
        otherSpeeds, // [{ kind: 'climb' | 'swim' | 'fly', name, feet, note }] from packs
        hitDice: hitDicePools.map((p) => `${p.max}d${p.die}`).join(' + '),
        hitDie: raw.combat.hitDie,
        hitDicePools, // [{ die, max, used, left }], the starting class's die first
        hitDiceLeft: hitDicePools.reduce((n, p) => n + p.left, 0),
        deathSaves: { successes: ds.successes || 0, failures: ds.failures || 0 },
        conditions,
        // The player's own conditions: [{ name, missing (its pack is off), summary, levelText, level, maxLevel, left (null:
        // no countdown), unit, ends ('short' | 'long' | ''), pack, effects (in words) }]
        customConditions: customConditions.map(({ fx, ...c }) => ({ ...c, effects: conditionWords(fx) })),
        exhaustion,
        active,      // powers switched on: [{ id, name, text }]
        raging,
        critOn, // a d20 roll to hit of this or higher is a critical hit
        lucky: !!(raceDef && raceDef.lucky), // Halfling: a 1 on an attack, check or save is rerolled (WASD.d20)
        // This fight's initiative: { roll, total }, or null when it hasn't been rolled.
        initiativeRoll: ((r) => (r && Number.isInteger(r.roll) && Number.isInteger(r.total) ? { roll: r.roll, total: r.total } : null))(raw.combat.initiativeRoll),
        inspiration: !!raw.combat.inspiration, // the DM's Inspiration (you have it or you don't)
        resources, // [{ id, name, max, used, left, pool, unit, recharge: 'short'|'long', note }]
        attacks,
      },
      abilities,
      skills,
      passivePerception: 10 + perception.bonus + b('passive'),
      spellcasting,
      equipment: {
        items,
        load,   // optional weight rule (see the Armor Class section)
        coins: raw.equipment.coins,
        bonus, // totals from the items in use, e.g. { ac: 1, speed: 5 } (a weapon's own bonus isn't in it)
        setTo, // { str: 19 }: scores an item sets
        attuned: items.filter(isAttuned).length,
        maxAttuned,
        weaponProfs: main.cd ? weaponProfs : null, // categories and weapon ids; null = unknown class, everything counts
        armorProfs: main.cd ? armorProfs : null,
        weaponNames: equipped.filter((i) => i.kind === 'weapon').map((i) => i.name),
      },
      // The background's feature is listed with the class and race features.
      features: bgDef && bgDef.feature ? [...features, { ...bgDef.feature, source: `${raw.identity.background} background`, ...(bgDef.pack ? { pack: bgDef.pack } : {}) }] : features,
      languages: uniq([...fixedLanguages, ...choices.languages]),
      tools: uniq([...fixedTools, ...choices.tools]),
      // [{ id, name, type, allowed, picks: [{ id, name, summary }], left, options, summary }]
      choices: choices.groups,
      // { allowed, slots: [{ cls, index, options, chosen }], chosen: [{ name, summary, applied }] }, or null without one (yet).
      fightingStyle: fsSlots.length ? {
        allowed: fsSlots.length,
        slots: fsSlots,
        chosen: fsChosen.map((n) => ({ name: n, summary: WASD.FIGHTING_STYLES[n].summary, applied: !!WASD.FIGHTING_STYLES[n].applied })),
      } : null,
      // [{ name, source, summary, ability, pack, missing, def }]: missing = its content pack isn't on
      feats: feats.map((x) => ({ name: x.name, source: x.source, summary: x.def ? x.def.summary : x.summary, ability: x.raises, pack: (x.def && x.def.pack) || '', missing: !!x.pack && !x.def, def: x.def })),
      traits: raw.traits,
      backstory: raw.backstory,
    };
  }

  /** How a spent counter is used again (its again field), in words: "a spell slot of level 2 or higher", "a use of Psionic Energy". */
  /** What a feat's spell costs: "costs 1 from Charges, 1 more for each higher level up to 3rd", "at will". */
  const spellCostWords = (c) => (!c.cost ? 'at will' : `costs ${c.cost} from ${c.counter}${c.perLevel ? `, ${c.perLevel} more for each higher level up to ${['', '1st', '2nd', '3rd'][c.to] || `${c.to}th`}` : ''}`);
  const againWords = (a) => (!a ? '' : a.counter ? `a use of ${a.counter}` : a.slot > 1 ? `a spell slot of level ${a.slot} or higher` : 'a spell slot of any level');

  WASD.rules = {
    ABILITIES,
    CONDITIONS,
    EXHAUSTION,
    SKILLS,
    STAT_LABELS,
    MAX_ATTUNED,
    isAttuned,
    isActive,
    abilityMod,
    proficiencyBonus,
    abilityName,
    formatModifier,
    advantageWords,
    formatPart,
    formatDamage,
    againWords,
    spellCostWords,
    derive,
    spellData,
    resetSpells,
  };
})(window.WASD);
