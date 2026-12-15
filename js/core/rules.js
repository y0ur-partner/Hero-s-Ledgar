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

  const { ABILITIES, SKILLS, CONDITIONS, EXHAUSTION, abilityName, uniq, isAttuned, isActive, started, spellData, resetSpells, rollEffects,
    abilityMod, proficienciesOf, scoresOf, hitPointsOf, takeBeastScores, saveProfsOf, abilitiesOf, choicesOf, skillsOf,
    bonusesOf, addLaterBonuses, powersOf, customConditionsOf, classTrackOf, critRollOf, featuresOf, companionsOf, armorClassOf, armorNotesOf, loadOf,
    attacksOf, spellcastingOf, resourcesOf, speedsOf, hitDiceOf } = WASD.rulesParts;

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

    // The bonuses of items, feats, the race, a form and optional features, by stat (js/core/rules/bonuses.js).
    const { bonus, featBonus, setTo, addTo, shiftMods, isScore, b, ownBonus } = bonusesOf({ classes, equipped, featDefs, raceParts, form, shift });

    // Weapon and armor proficiencies, and half proficiency on checks (js/core/rules/proficiencies.js).
    const { profsOf, weaponProfs, armorProfs, knowsWeapon, knowsArmor, half } = proficienciesOf({ classes, main, fromRace, featDefs, pb });

    // Ability scores and modifiers (js/core/rules/abilities.js).
    const { scores, mods, bases, withCapstone } = scoresOf({ raw, feats, classWith, b, setTo });
    // What powers, conditions and subclasses give, once the modifiers are known (js/core/rules/powers.js, conditions.js, bonuses.js).
    const armorWorn = equipped.find((i) => i.armor);
    const armorKind = !armorWorn ? 'none' : armorWorn.armor.addDex === false ? 'heavy' : armorWorn.armor.maxDex != null ? 'medium' : 'light';
    const { packPowers, powerOn } = powersOf({ raw, classes, featOnce, equipped, level, pb, mods, armorKind });
    const customConditions = customConditionsOf(raw);
    addLaterBonuses({ classes, mods, armorKind, packPowers, customConditions, featBonus, addTo });

    // Hit points with the character's own Constitution; then a beast's scores, if there is a form; then the saves (abilities.js).
    const { hpExtra, hpMax } = hitPointsOf({ raw, level, mods, b, withCapstone });
    takeBeastScores({ form, shiftMods, isScore, scores, mods });
    const { saveProfs, savesBefore } = saveProfsOf({ raw, classes, feats });
    const abilities = abilitiesOf({ classes, classWith, items, scores, bases, mods, pb, half, b, saveProfs });

    // What the player picked, and what needs no pick: spells, languages, tools, fighting styles (js/core/rules/choices.js).
    const { casters, maxSpellOf, bgDef, fixedLanguages, fixedTools, givenSkills, fsSlots, fsChosen, hasStyle, raceAbility, choices } = choicesOf({ raw, classes, main, level,
      raceParts, raceDef, raceSub, split, fromRace, featDefs, featOnce, profsOf, weaponProfs, savesBefore });
    const skills = skillsOf({ raw, givenSkills, choices, form, mods, pb, half, b, classWith }); // js/core/rules/skills.js
    const perception = skills.find((s) => s.name === 'Perception');
    const stealthSkill = skills.find((s) => s.name === 'Stealth');

    // Armor Class, and the armor's rules as notes (js/core/rules/armor.js); the optional weight rule (js/core/rules/load.js).
    const { armorItem, shieldOn, armorInfo, inMedium, mediumRule, armorClass, shiftAc } = armorClassOf({ raw, classes, raceParts, featOnce, equipped,
      mods, b, form, shift, hasStyle });
    const { loadMode, loadState, load } = loadOf({ raw, items, scores, form });
    const { armorNotes, armorSpeed, stealthDisadvantage, lacks } = armorNotesOf({ armorItem, armorInfo, shieldOn, inMedium, mediumRule, scores,
      loadMode, raceParts, split, knowsArmor });
    stealthSkill.disadvantage = stealthDisadvantage;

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
        load,   // optional weight rule (js/core/rules/load.js)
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
