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
 */
(function (WASD) {
  'use strict';

  const ABILITIES = [
    { key: 'str', name: 'Strength' },
    { key: 'dex', name: 'Dexterity' },
    { key: 'con', name: 'Constitution' },
    { key: 'int', name: 'Intelligence' },
    { key: 'wis', name: 'Wisdom' },
    { key: 'cha', name: 'Charisma' },
  ];

  const SKILLS = [
    ['Acrobatics', 'dex'], ['Animal Handling', 'wis'], ['Arcana', 'int'],
    ['Athletics', 'str'], ['Deception', 'cha'], ['History', 'int'],
    ['Insight', 'wis'], ['Intimidation', 'cha'], ['Investigation', 'int'],
    ['Medicine', 'wis'], ['Nature', 'int'], ['Perception', 'wis'],
    ['Performance', 'cha'], ['Persuasion', 'cha'], ['Religion', 'int'],
    ['Sleight of Hand', 'dex'], ['Stealth', 'dex'], ['Survival', 'wis'],
  ].map(([name, ability]) => ({ name, ability }));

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

  const abilityMod = (score) => Math.floor((score - 10) / 2);
  const proficiencyBonus = (level) => Math.ceil(level / 4) + 1;
  const abilityName = (key) => (ABILITIES.find((a) => a.key === key) || {}).name || key;

  /** "1d6" + 3 -> "1d6+3"; "1d6" + 0 -> "1d6"; "1d6" + -1 -> "1d6-1" */
  const withMod = (dice, mod) => (mod === 0 ? dice : `${dice}${WASD.signed(mod)}`);

  /** "+1 to hit", "+5 Speed", "+3 Strength", "Strength 19" */
  const formatModifier = (m) => (m.set ? `${STAT_LABELS[m.stat] || m.stat} ${m.set}` : `${WASD.signed(m.value)} ${STAT_LABELS[m.stat] || m.stat}`);

  /** A creature can be attuned to three magic items at most. Items saved before this was tracked count as attuned. */
  const MAX_ATTUNED = 3;
  const isAttuned = (item) => !!item.attunement && item.attuned !== false;
  /** Do an item's magic bonuses count now? Without its attunement it is an ordinary item. */
  const isActive = (item) => !!item.equipped && (!item.attunement || isAttuned(item));
  const SHIELD_AC = [{ stat: 'ac', value: 2 }];
  /** Which consumable a weapon with the ammunition property fires, by name (SRD 5.1 Adventuring Gear: arrows, blowgun
   *  needles, crossbow bolts, sling bullets). Crossbow before bow. */
  const AMMO_WORDS = [[/crossbow/, /bolt/], [/blowgun/, /needle/], [/sling/, /bullet/], [/bow/, /arrow/]];
  const activeMods =(item) => (isActive(item) ? item.modifiers || [] : item.equipped && item.kind === 'shield' ? SHIELD_AC : []);

  /** One damage part { dice:'1d6', bonus:3, type:'piercing' } -> "1d6+3 piercing" */
  const formatPart = (p) => `${p.dice ? withMod(p.dice, p.bonus) : Math.max(0, p.bonus || 0)} ${p.type}`; // no dice: a flat number
  /** All parts: "1d6+3 piercing + 1d6 fire". Damage types stay separate on purpose. */
  const formatDamage = (parts) => parts.map(formatPart).join(' + ');

  /*
   * Conditions (SRD 5.1 appendix PH-A), with short reminders of what they do.
   * Applied for you: speed (see speedRule below) and `rolls`, what the condition does to your own
   * d20 rolls: attack / check: 'adv' | 'dis', saveDis: saves with disadvantage, saveFail: saves that
   * fail automatically. The rest is a reminder, because it depends on the situation.
   */
  const NO_STR_DEX = { saveFail: ['str', 'dex'], text: 'Strength and Dexterity saves fail automatically' };
  const CONDITIONS = [
    { id: 'blinded', name: 'Blinded', summary: 'Can’t see; fails checks that need sight. Attacks against you have advantage; your attacks have disadvantage.', rolls: { attack: 'dis', text: 'disadvantage on attack rolls' } },
    { id: 'charmed', name: 'Charmed', summary: 'Can’t attack or harm the charmer. The charmer has advantage on social checks with you.' },
    { id: 'deafened', name: 'Deafened', summary: 'Can’t hear; fails checks that need hearing.' },
    { id: 'frightened', name: 'Frightened', summary: 'Disadvantage on checks and attacks while the source is in sight. Can’t willingly move closer to it.', rolls: { attack: 'dis', check: 'dis', text: 'disadvantage on attack rolls and ability checks while you can see the source' } },
    { id: 'grappled', name: 'Grappled', summary: 'Speed 0. Ends if the grappler is incapacitated or you are moved out of reach.' },
    { id: 'incapacitated', name: 'Incapacitated', summary: 'Can’t take actions or reactions.' },
    { id: 'invisible', name: 'Invisible', summary: 'Can’t be seen without magic. Attacks against you have disadvantage; your attacks have advantage.', rolls: { attack: 'adv', text: 'advantage on attack rolls' } },
    { id: 'paralyzed', name: 'Paralyzed', summary: 'Incapacitated; can’t move or speak. Fails Str and Dex saves. Attacks against you have advantage; hits from within 5 feet are critical.', rolls: NO_STR_DEX },
    { id: 'petrified', name: 'Petrified', summary: 'Turned to stone: incapacitated, can’t move or speak. Fails Str and Dex saves; resistance to all damage.', rolls: NO_STR_DEX },
    { id: 'poisoned', name: 'Poisoned', summary: 'Disadvantage on attack rolls and ability checks.', rolls: { attack: 'dis', check: 'dis', text: 'disadvantage on attack rolls and ability checks' } },
    { id: 'prone', name: 'Prone', summary: 'Crawl or stand up. Disadvantage on your attacks. Attacks from within 5 feet have advantage, from farther away disadvantage.', rolls: { attack: 'dis', text: 'disadvantage on attack rolls' } },
    { id: 'restrained', name: 'Restrained', summary: 'Speed 0. Attacks against you have advantage; your attacks have disadvantage. Disadvantage on Dex saves.', rolls: { attack: 'dis', saveDis: ['dex'], text: 'disadvantage on attack rolls and Dexterity saves' } },
    { id: 'stunned', name: 'Stunned', summary: 'Incapacitated; can’t move; speaks only falteringly. Fails Str and Dex saves. Attacks against you have advantage.', rolls: NO_STR_DEX },
    { id: 'unconscious', name: 'Unconscious', summary: 'Incapacitated, can’t move or speak, drops what it holds and falls prone. Fails Str and Dex saves. Attacks have advantage; hits from within 5 feet are critical.', rolls: NO_STR_DEX },
  ];
  /** Exhaustion levels 1 to 6; each level also has the effects of the levels below it. */
  const EXHAUSTION = [
    '',
    'Disadvantage on ability checks',
    'Speed halved',
    'Disadvantage on attack rolls and saving throws',
    'Hit point maximum halved',
    'Speed reduced to 0',
    'Death',
  ];

  /** Speed after conditions and exhaustion: { speed, note }. */
  const SPEED_KINDS = ['climb', 'swim', 'fly'];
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
  function speedRule(base, conditions, exhaustion) {
    const zero = conditions.find((c) => c === 'grappled' || c === 'restrained');
    if (zero) return { speed: 0, note: `${CONDITIONS.find((c) => c.id === zero).name}: speed 0` };
    if (exhaustion >= 5) return { speed: 0, note: 'Exhaustion 5: speed 0' };
    if (exhaustion >= 2) return { speed: Math.floor(base / 2), note: `Exhaustion ${exhaustion}: speed halved` };
    return { speed: base, note: '' };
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
  /** The sources that touch one roll. kind: 'attack' | 'check' | 'save' -> { adv: [names], dis: [names], fail: [names] }. */
  function rollEffects(sources, kind, ability, melee) {
    const on = sources.filter((s) => (!s.abilities || s.abilities.includes(ability)) && (!s.melee || melee));
    const names = (test) => on.filter(test).map((s) => s.name);
    if (kind === 'save') return { adv: names((s) => (s.saveAdv || []).includes(ability)), dis: names((s) => (s.saveDis || []).includes(ability)), fail: names((s) => (s.saveFail || []).includes(ability)) };
    return { adv: names((s) => s[kind] === 'adv'), dis: names((s) => s[kind] === 'dis'), fail: [] };
  }

  /** "advantage on attack rolls and saving throws": what a pack's power gives (advantage). */
  const advantageWords = (list) => (list.length ? `advantage on ${WASD.listNames([['attack', 'attack rolls'], ['check', 'ability checks'], ['save', 'saving throws']].filter(([k]) => list.includes(k)).map(([, w]) => w))}` : '');

  /** Dragonborn breath weapon dice by level (2d6, 3d6 at 6th, 4d6 at 11th, 5d6 at 16th). */
  const breathDice = (level) => `${level >= 16 ? 5 : level >= 11 ? 4 : level >= 6 ? 3 : 2}d6`;

  /** Spell data by name (js/data/spells.js and content packs), built once; resetSpells() when the packs change. */
  let spellIndex = null;
  const spellData = (name) => {
    if (!spellIndex) spellIndex = new Map((WASD.spells || []).map((x) => [x.name, x]));
    return spellIndex.get(name) || null;
  };

  /** The optional class features in use for a class (js/packs/packs.js). */
  const optionsFor = (name) => (WASD.packs && WASD.packs.classOptionsFor ? WASD.packs.classOptionsFor(name) : []);
  /**
   * Has an optional class feature replaced this feature? replaced: the names it replaces. A row that names several
   * ("Favored Enemy and Natural Explorer improvements") is replaced when all of them are; "X improvement" goes with X.
   */
  const isReplaced = (name, replaced) => !!replaced && replaced.length > 0 && String(name).replace(/ improvements?$/i, '').split(/ and /i)
    .every((part) => replaced.some((r) => WASD.slug(r) === WASD.slug(part)));
  WASD.isReplaced = isReplaced;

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
    // Has a class rule started? A rule is a class level (rageFrom: 1) or { level, ... } in the class data.
    const started = (c, rule) => !!rule && c.level >= (typeof rule === 'number' ? rule : rule.level);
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
    const num = (v) => (Number.isFinite(v) ? v : 0);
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
    const uniq = (xs) => xs.filter((x, i) => x && xs.indexOf(x) === i);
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
    // Extra weapon dice on a melee critical hit: Brutal Critical (Barbarian), Savage Attacks (Half-Orc).
    const atStep = (steps, lv) => steps.reduce((n, [l, v]) => (lv >= l ? v : n), 0);
    const critDice = [...classes.map((c) => ({ rule: c.cd && c.cd.critDice, lv: c.level })), { rule: raceDef && raceDef.critDice, lv: level }].filter((x) => x.rule)
      .map((x) => ({ name: x.rule.name, dice: atStep(x.rule.steps, x.lv) })).filter((x) => x.dice > 0);
    const critExtra = critDice.reduce((n, x) => n + x.dice, 0);
    /** Rage damage, Sacred Weapon and extra critical dice for one weapon attack. */
    const boosts = (id, strength, melee) => {
      const holy = sacred === id ? Math.max(1, mods.cha) : 0;
      const rage = melee && strength ? rageDamage : 0;
      return { hit: holy, damage: rage, part: melee && critExtra ? { critExtra } : {}, critFrom: melee ? critDice : [],
        notes: [rage && `Rage +${rage} damage`, holy && `Sacred Weapon +${holy} to hit`].filter(Boolean) };
    };
    // A power that makes your weapons, natural weapons (a form's, a beast's) and unarmed strikes better (weapon): not on top of a magic weapon's own bonus, the
    // higher of the two counts.
    const imbue = packPowers.filter((q) => q.on && !q.blocked.length && q.weapon).sort((x, y) => y.weapon - x.weapon)[0];
    const imbued = (own, notes) => {
      if (!imbue || imbue.weapon <= Math.max(own.toHit, own.damage)) return own;
      notes.push(`${imbue.name} +${imbue.weapon} to hit and damage`);
      return { ...own, toHit: imbue.weapon, damage: imbue.weapon };
    };
    const NO_BONUS = { toHit: 0, damage: 0, extra: [] };
    abilities.forEach((a) => { a.checkEffects = rollEffects(sources, 'check', a.key); a.saveEffects = rollEffects(sources, 'save', a.key); });
    skills.forEach((s) => { s.effects = rollEffects(sources, 'check', s.ability); });

    // Weapons: properties from the SRD table (js/data/equipment.js) when the weapon is known.
    const improvedSmite = (classWith('meleeDamage') || { cd: {} }).cd.meleeDamage || null;
    const weaponOf = (x) => {
      const item = x.kind === 'weapon' ? x : items.find((i) => i.id === x.itemId);
      if (item && item.stats) return { id: item.id, ...item.stats };
      return WASD.weaponData ? WASD.weaponData(x.srd || x.weapon, x.itemId || x.id, x.name) : null;
    };
    const equippedWeapons = equipped.filter((i) => i.kind === 'weapon');
    const lightMelee = equippedWeapons.map(weaponOf).filter((w) => w && w.kind === 'melee' && w.props.includes('light'));
    const twoWeapons = lightMelee.length >= 2; // Two-weapon fighting: a bonus-action attack with the other light weapon
    /** Finesse uses the better of Strength and Dexterity. */
    const usedAbility = (ability) => (ability === 'finesse' ? (mods.dex > mods.str ? 'dex' : 'str') : ability);
    const attackEffects = (ability, melee) => rollEffects(sources, 'attack', usedAbility(ability), melee);
    /**
     * Ammunition (SRD 5.1): each attack with the weapon uses one piece, and you need some to attack. It is counted from a
     * consumable item: the one the player chose for this attack (a.ammo: an item id, or 'none' for not counted), or
     * else one named for the weapon (arrows for a bow, bolts for a crossbow). null: nothing to count it from.
     * -> { id ('' = not counted), name, qty, spent (used since the last recovery), options: every consumable }
     */
    const stock = items.filter((i) => i.consumable);
    function ammoOf(a, w) {
      if (!w.props.includes('ammunition') || !stock.length) return null;
      const named = `${w.id || ''} ${w.name || ''} ${a.name}`.toLowerCase();
      const word = (AMMO_WORDS.find(([weapon]) => weapon.test(named)) || [])[1];
      const pick = a.ammo === 'none' ? null : stock.find((i) => i.id === a.ammo) || (word && stock.find((i) => word.test(i.name.toLowerCase())));
      const count = (i) => Math.max(0, Number(i.qty) || 0);
      return { id: pick ? pick.id : '', name: pick ? pick.name : '', qty: pick ? count(pick) : 0, spent: pick ? Math.max(0, Math.floor(Number(pick.spent) || 0)) : 0,
        options: stock.map((i) => ({ id: i.id, name: i.name, qty: count(i) })) };
    }
    // Feats that trade to hit for damage: [{ weapons: 'heavy' | 'ranged', hit: -5, damage: 10, from: feat name }].
    const powerRules = featOnce.filter((d) => d.powerAttack).map((d) => ({ ...d.powerAttack, from: d.name }));
    // A pack class or subclass rule (magicWeapons: { ability, level }): that ability for attacks and damage with magic weapons,
    // when it is better. A weapon item is magic when it has bonuses, extra damage, attunement, charges or a description.
    const magicRule = classes.map((c) => [c.cd && c.cd.magicWeapons, c.sub && c.sub.magicWeapons].find((r) => started(c, r))).filter(Boolean)
      .sort((x, y) => mods[y.ability] - mods[x.ability])[0];
    const isMagic = (itemId) => {
      const i = items.find((x) => x.id === itemId);
      return !!i && ((i.modifiers || []).length > 0 || (i.extra || []).length > 0 || !!i.attunement || !!i.charges || !!i.text);
    };
    /** { mod, ability } with a magic weapon's ability rule, when it beats the usual one. */
    const magicAbility = (itemId, mod, ability) => (magicRule && isMagic(itemId) && mods[magicRule.ability] > mod ? { mod: mods[magicRule.ability], ability: magicRule.ability } : { mod, ability });
    const abilityWord = (k) => ABILITIES.find((x) => x.key === k).name;
    /** The Monk's Martial Arts die, by monk level. */
    const martialDie = (lv) => (lv >= 17 ? 'd10' : lv >= 11 ? 'd8' : lv >= 5 ? 'd6' : 'd4');

    // Martial Arts only works without armor and without a shield.
    const noMartialArts = [armorKind !== 'none' && 'in armor', shieldOn && 'with a shield'].filter(Boolean).join(' or ');

    // Monk weapons: shortswords, and simple melee weapons without the two-handed or heavy property.
    const monkWeapon = (w) => w.kind === 'melee' && (w.id === 'shortsword' || (w.cat === 'simple' && !w.props.includes('two-handed') && !w.props.includes('heavy')));
    const average = (dice) => { const [, n, faces] = /^(\d+)d(\d+)$/.exec(dice) || []; return n ? (n * (Number(faces) + 1)) / 2 : Infinity; };
    function weaponRows(a, w) {
      // Martial Arts with a monk weapon: Dexterity if it is better (like finesse), and the Martial Arts die when it is
      // higher than the weapon's own.
      const monk = !noMartialArts && monkWeapon(w) ? classLevel('Monk') : 0;
      const monkDice = (dice) => (monk && average(`1${martialDie(monk)}`) > average(dice) ? `1${martialDie(monk)}` : dice);
      const finesse = w.props.includes('finesse') || monk > 0;
      const usual = finesse ? 'finesse' : w.kind === 'ranged' ? 'dex' : 'str';
      const { mod, ability } = magicAbility(a.itemId, finesse ? Math.max(mods.str, mods.dex) : w.kind === 'ranged' ? mods.dex : mods.str, usual);
      const effects = attackEffects(ability, w.kind === 'melee');
      const boost = boosts(a.id, usedAbility(ability) === 'str', w.kind === 'melee');
      // Small creatures have disadvantage with heavy weapons, whatever else is going on.
      const always = w.props.includes('heavy') && raceDef && raceDef.small ? 'a heavy weapon (Small creature)' : '';
      const prof = a.proficient !== false && knowsWeapon(w, a.name);
      const melee = w.kind === 'melee';
      const twoHanded = w.props.includes('two-handed');
      const notes = [WASD.weaponPropsText(w, true)];
      if (!prof) notes.push('Not proficient: no proficiency bonus to hit');
      if (w.props.includes('heavy') && raceDef && raceDef.small) notes.push('Heavy: disadvantage on attack rolls for a Small creature');
      if (twoHanded && shieldOn) notes.push('Needs two hands: unequip the shield to use it');
      if (w.special) notes.push(w.special);
      if (ability !== usual) notes.push(`Magic weapon: ${abilityWord(ability)} for attacks and damage`);
      if (a.note) notes.push(a.note);
      const archery = !melee && hasStyle('Archery');
      const dueling = melee && !twoHanded && hasStyle('Dueling') && equippedWeapons.length <= 1;
      const gwf = melee && hasStyle('Great Weapon Fighting');
      const range = !melee ? `${w.range} ft` : w.props.includes('thrown') ? `reach 5 ft or thrown ${w.range} ft` : w.props.includes('reach') ? 'reach 10 ft' : undefined;
      const own = imbued(ownBonus(a.itemId), boost.notes);
      const toHit = mod + (prof ? pb : 0) + b('toHit') + own.toHit + (archery ? 2 : 0) + boost.hit;
      const extraDamage = b('damage') + own.damage + boost.damage;
      const rest = [...a.damage.slice(1), ...own.extra].map((p) => ({ dice: p.dice, bonus: 0, type: p.type }));
      const normal = a.damage[0] || { dice: w.dice, type: w.type };
      const first = { ...normal, dice: monkDice(normal.dice) };
      /** What Martial Arts changes in a row with these weapon dice, for its note. */
      const monkNote = (dice) => {
        const says = [ability === 'finesse' && !w.props.includes('finesse') && mods.dex > mods.str && 'Dexterity', monkDice(dice) !== dice && `${monkDice(dice)} instead of ${dice}`].filter(Boolean);
        return says.length ? `Martial Arts: ${says.join(', ')}` : '';
      };
      // Paladin 11, Improved Divine Smite: every melee weapon hit deals an extra 1d8 radiant.
      const smite = melee ? improvedSmite : null;
      if (smite) rest.push({ dice: smite.dice, bonus: 0, type: smite.type });
      if (smite) notes.push(`${smite.name}: +${smite.dice} ${smite.type}`);
      const style = [archery && 'Archery +2 to hit', dueling && 'Dueling +2 damage', gwf && twoHanded && 'Great Weapon Fighting: rerolls 1s and 2s', monkNote(normal.dice), ...boost.notes].filter(Boolean);
      const rows = [{
        id: a.id, name: a.name, toHit, effects, disadvantage: always, ranged: !melee, range, critFrom: boost.critFrom,
        damage: [{ dice: first.dice, bonus: mod + (dueling ? 2 : 0) + extraDamage, type: first.type, ...boost.part, ...(gwf && twoHanded ? { rerollLow: true } : {}) }, ...rest],
        note: [...style, ...notes].join('. '),
        ...(ammoOf(a, w) ? { ammo: ammoOf(a, w) } : {}),
      }];
      // A pack feat's trade of to hit for damage (heavy melee weapons, or ranged weapons, you are proficient with):
      // a second row with the numbers changed, like the two-handed one.
      powerRules.filter((p) => prof && (p.weapons === 'heavy' ? melee && w.props.includes('heavy') : !melee)).slice(0, 1).forEach((p) => {
        const main = rows[0];
        rows.push({
          ...main, id: `${a.id}-power`, name: `${a.name} (−${-p.hit}/+${p.damage})`, toHit: main.toHit + p.hit,
          damage: [{ ...main.damage[0], bonus: main.damage[0].bonus + p.damage }, ...main.damage.slice(1)],
          note: [`${p.from}: −${-p.hit} to hit, +${p.damage} damage`, ...main.note.split('. ').filter((x) => x && !/^Not proficient/.test(x))].join('. '),
        });
      });
      // Versatile: a second row for the two-handed damage (not while holding a shield).
      if (melee && w.versatile && !shieldOn) {
        rows.push({
          id: `${a.id}-2h`, name: `${a.name} (two hands)`, toHit, effects, disadvantage: always, range, critFrom: boost.critFrom,
          damage: [{ dice: monkDice(w.versatile), bonus: mod + extraDamage, type: first.type, ...boost.part, ...(gwf ? { rerollLow: true } : {}) }, ...rest],
          note: [gwf && 'Great Weapon Fighting: rerolls 1s and 2s', monkNote(w.versatile), ...boost.notes, `Versatile: ${w.versatile} with both hands`].filter(Boolean).join('. '),
        });
      }
      // Two-weapon fighting: the bonus-action attack adds no ability modifier to damage (unless it is
      // negative), except with the Two-Weapon Fighting style.
      if (melee && twoWeapons && w.props.includes('light')) {
        const twf = hasStyle('Two-Weapon Fighting');
        rows.push({
          id: `${a.id}-off`, name: `${a.name} (off-hand, bonus action)`, toHit, effects, disadvantage: always, range, critFrom: boost.critFrom,
          damage: [{ dice: first.dice, bonus: (twf ? mod : Math.min(0, mod)) + extraDamage, type: first.type, ...boost.part }, ...rest],
          note: [monkNote(normal.dice), ...boost.notes].filter(Boolean).map((x) => `${x}. `).join('') + (twf ? 'Two-Weapon Fighting: ability modifier added to damage' : 'After attacking with another light weapon. No ability modifier to damage unless it is negative'),
        });
      }
      return rows;
    }

    // Unarmed strike (SRD 5.1, Combat): everyone is proficient with it; 1 + Strength bludgeoning, a melee weapon attack
    // (Rage adds to it). A pack feat can give a die instead of the 1. A Monk has the Martial Arts row in its place, and
    // gets this one in armor or with a shield (why: what is in the way).
    const unarmedFeat = featOnce.filter((d) => d.unarmedDie).sort((x, y) => Number(y.unarmedDie.slice(1)) - Number(x.unarmedDie.slice(1)))[0];
    const plainUnarmed = (id, name, why) => {
      const boost = boosts(id, true, true);
      // A feat can let you use Dexterity too, in light or no armor (unarmedDex).
      const key = unarmedFeat && unarmedFeat.unarmedDex && mods.dex > mods.str && ['none', 'light'].includes(armorKind) ? 'dex' : 'str';
      const own = imbued(NO_BONUS, boost.notes);
      const bonus = mods[key] + b('damage') + boost.damage + own.damage;
      return {
        id, name, toHit: mods[key] + pb + b('toHit') + boost.hit + own.toHit, effects: attackEffects(key, true), critFrom: unarmedFeat ? boost.critFrom : [],
        damage: [unarmedFeat ? { dice: `1${unarmedFeat.unarmedDie}`, bonus, type: 'bludgeoning', ...boost.part } : { dice: '', bonus: 1 + bonus, type: 'bludgeoning' }],
        note: [why && `No Martial Arts ${why}`, unarmedFeat ? `${unarmedFeat.name}: 1${unarmedFeat.unarmedDie} instead of 1` : 'A punch, kick or head-butt: 1 + Strength, no dice', ...boost.notes].filter(Boolean).join('. '),
      };
    };
    // An attack tied to a weapon item only shows while that item is equipped.
    const attacks = raw.combat.attacks
      .filter((a) => !a.itemId || equipped.some((i) => i.id === a.itemId))
      .flatMap((a) => {
        if (a.special === 'breath') {
          const saveName = a.save === 'con' ? 'Constitution' : 'Dexterity';
          return {
            id: a.id, name: a.name, toHit: null, noCrit: true, range: a.area,
            note: `DC ${8 + mods.con + pb} ${saveName} save, half damage on a success. Once per short or long rest`,
            damage: [{ dice: breathDice(level), bonus: 0, type: a.type }],
          };
        }
        if (a.special === 'martialArts') {
          if (noMartialArts) return plainUnarmed(a.id, a.name, noMartialArts);
          // Monk unarmed strike: Martial Arts die by monk level, better of Str or Dex. A melee weapon attack like any
          // other unarmed strike: damage bonuses count, and Rage's when it uses Strength.
          const key = usedAbility('finesse');
          const boost = boosts(a.id, key === 'str', true);
          const own = imbued(NO_BONUS, boost.notes);
          return {
            id: a.id, name: a.name, toHit: mods[key] + pb + b('toHit') + own.toHit + boost.hit, effects: attackEffects(key, true), critFrom: boost.critFrom,
            damage: [{ dice: `1${martialDie(classLevel('Monk') || level)}`, bonus: mods[key] + b('damage') + boost.damage + own.damage, type: 'bludgeoning', ...boost.part }],
            note: ['Martial Arts', ...boost.notes].join('. '),
          };
        }
        if (a.special === 'sneakAttack') {
          return {
            id: a.id, name: a.name, toHit: null, range: a.range, note: a.note,
            damage: [{ dice: `${Math.ceil((classLevel('Rogue') || level) / 2)}d6`, bonus: 0, type: 'same type as the weapon' }],
          };
        }
        const w = !a.special && a.damage && weaponOf(a);
        if (w) return weaponRows(a, w);
        // Not an SRD weapon: finesse uses the better of Str and Dex.
        const { mod, ability } = magicAbility(a.itemId, a.ability === 'finesse' ? Math.max(mods.str, mods.dex) : mods[a.ability], a.ability);
        const boost = boosts(a.id, usedAbility(ability) === 'str', !a.range);
        const own = a.itemId ? imbued(ownBonus(a.itemId), boost.notes) : NO_BONUS;
        return {
          id: a.id,
          name: a.name,
          effects: attackEffects(ability, !a.range),
          critFrom: boost.critFrom,
          // Archery: +2 to hit with ranged weapons (attacks with a range are bows and crossbows).
          toHit: mod + (a.proficient === false ? 0 : pb) + b('toHit') + own.toHit + (a.range && hasStyle('Archery') ? 2 : 0) + boost.hit,
          // The ability modifier and item damage bonus go on the FIRST part only.
          damage: [...a.damage, ...own.extra].map((p, i) => ({ dice: p.dice, bonus: i === 0 ? mod + b('damage') + own.damage + boost.damage : 0, type: p.type, ...(i === 0 ? boost.part : {}) })),
          range: a.range,
          note: [...boost.notes, ability !== a.ability ? `Magic weapon: ${abilityWord(ability)} for attacks and damage` : '', a.note].filter(Boolean).join('. '),
        };
      });
    if (!raw.combat.attacks.some((a) => a.special === 'martialArts')) attacks.push(plainUnarmed('unarmed', 'Unarmed strike'));
    // Attack rows from a pack subclass or optional class feature (an energy bolt, a blade of the mind), from their level:
    // proficient, the better of its abilities, to hit like a weapon or a spell. Its die can come from a column of its
    // table or the class's, or be the Monk's Martial Arts die.
    classes.forEach((c) => [c.cd && c.cd.pack ? c.cd : null, c.sub, ...c.opts].filter((src) => src && src.attacks).forEach((src) => src.attacks
      .filter((a) => c.level >= (a.level || 1) && !isReplaced(a.name, c.replaced) && powerOn(c, a.power)).forEach((a) => {
        const keys = [].concat(a.ability || []).filter((k) => k in mods);
        if (!keys.length) return;
        const mod = Math.max(...keys.map((k) => mods[k]));
        const key = keys.find((k) => mods[k] === mod);
        const col = a.die && ((src.track || {})[a.die] || ((c.cd && c.cd.track) || {})[a.die]);
        const face = !a.die ? '' : col ? String(col[c.level - 1] || '') : /^martial arts$/i.test(a.die) ? martialDie(c.level) : '';
        const dice = a.dice || (face ? (/^\d/.test(face) ? face : `${a.count || 1}${face.startsWith('d') ? face : `d${face}`}`) : '');
        if (!dice) return;
        // An attack row that says it is an unarmed strike counts as one.
        const notes = [];
        const own = !a.spell && /\bunarmed strike/i.test(`${a.name} ${a.note || ''}`) ? imbued(NO_BONUS, notes) : NO_BONUS;
        attacks.push({
          id: `pack-${WASD.slug(c.name)}-${WASD.slug(a.name)}`, name: a.name, toHit: pb + mod + (a.spell ? b('spellAttack') : b('toHit')) + own.toHit,
          effects: attackEffects(key, !a.range), range: a.range,
          damage: [{ dice, bonus: a.noMod ? 0 : mod + (a.spell ? 0 : b('damage')) + own.damage, type: a.type }, ...(a.extra ? [{ dice: a.extra.dice, bonus: 0, type: a.extra.type }] : [])],
          note: [a.spell ? 'A spell attack' : '', ...notes, a.note, src.name].filter(Boolean).join('. '),
        });
      })));
    // Extra damage from a pack subclass or optional feature, added to a hit (a row like Divine Strike's).
    classes.forEach((c) => [c.sub, ...c.opts].filter((src) => src && src.extraDamage).forEach((src) => src.extraDamage
      .filter((x) => c.level >= (x.level || 1) && !(src === c.sub && isReplaced(x.name, c.replaced)) && powerOn(c, x.power)).forEach((x) => {
        const col = x.die && ((src.track || {})[x.die] || ((c.cd && c.cd.track) || {})[x.die]);
        const face = col ? String(col[c.level - 1] || '') : '';
        const dice = x.dice || (face ? (/^\d/.test(face) ? face : `${x.count || 1}${face.startsWith('d') ? face : `d${face}`}`) : '');
        const bonus = typeof x.bonus === 'number' ? x.bonus : x.bonus === 'prof' ? pb : x.bonus === 'level' ? c.level : x.bonus === 'halfLevel' ? Math.floor(c.level / 2) : x.bonus ? mods[x.bonus] : 0;
        if (!dice && !bonus) return;
        // A type the player chooses: saved in the choice group <subclass or option key>-type-<name>.
        let type = x.type === 'weapon' ? 'same type as the weapon' : x.type;
        let ask = '';
        if (x.types) {
          const key = `${src === c.sub ? WASD.packs.subGroupKey(c.name, src.name) : WASD.packs.optionGroupKey(c.name, src.name)}-type-${WASD.slug(x.name)}`;
          const picked = [].concat((raw.choices || {})[key] || [])[0];
          type = x.types.includes(picked) ? picked : x.types.join(' or ');
          if (!x.types.includes(picked)) ask = 'Choose its damage type on the Features card';
        }
        attacks.push({ id: `extra-${WASD.slug(c.name)}-${WASD.slug(x.name)}`, name: x.name, toHit: null, note: [x.note, ask, src.name].filter(Boolean).join('. '),
          damage: [{ dice, bonus, type }] });
      })));
    if (sacred && equippedWeapons.length) {
      const held = attacks.find((a) => a.id === sacred);
      if (held) active.push({ id: 'sacred', name: 'Sacred Weapon', text: `${held.name}: +${Math.max(1, mods.cha)} to hit (added for you), counts as magical, sheds bright light.` });
    }
    // Extra damage you can add to one weapon hit per turn, rolled on its own like Sneak Attack.
    if (equippedWeapons.length) {
      classes.filter((c) => c.sub && c.sub.strike && !isReplaced(c.sub.strike.name, c.replaced)).forEach((c) => {
        const rule = c.sub.strike;
        const n = atStep(rule.steps, c.level);
        if (n) attacks.push({ id: 'divine-strike', name: rule.name, toHit: null, note: 'once on each of your turns, when a weapon attack hits', damage: [{ dice: `${n}${rule.die}`, bonus: 0, type: rule.type }] });
      });
      if (((choices.picked || {}).huntersPrey || []).includes('colossus-slayer')) {
        attacks.push({ id: 'colossus-slayer', name: 'Colossus Slayer', toHit: null, note: 'once per turn, when a weapon hits a creature below its hit point maximum', damage: [{ dice: '1d8', bonus: 0, type: 'same type as the weapon' }] });
      }
    }

    // Wild Shape: the beast's attacks instead of yours, with its own to hit and damage. Conditions, rage and extra
    // critical dice still count. Rows without a roll to hit are extra dice (poison, a charge).
    // In a pack feat's form the scores can be higher than the beast's (`more`), and worn weapons keep their rows.
    if (form) {
      const beastMod = (k) => abilityMod(form.beast.scores[k]);
      attacks.splice(0, shift && shift.gear ? 0 : attacks.length, ...form.attacks.map((a) => {
        if (a.toHit === null) return { ...a };
        const ability = a.toHit === beastMod('str') + form.pb ? 'str' : a.toHit === beastMod('dex') + form.pb ? 'dex' : a.melee ? 'str' : 'dex';
        const more = mods[ability] - beastMod(ability);
        const boost = boosts(a.id, ability === 'str', a.melee);
        const own = imbued(NO_BONUS, boost.notes);
        return { ...a, toHit: a.toHit + more + own.toHit, effects: attackEffects(ability, a.melee), critFrom: a.damage.length ? boost.critFrom : [],
          damage: a.damage.map((p, i) => (i ? p : { ...p, bonus: p.bonus + more + boost.damage + own.damage, ...boost.part })), note: [...boost.notes, a.note].filter(Boolean).join('. ') };
      }));
    }
    // The natural weapons of a pack feat's form: proficient, with the better of their abilities.
    ((shift && shift.attacks) || []).slice().reverse().forEach((a) => {
      const key = a.ability.reduce((best, k) => (mods[k] > mods[best] ? k : best));
      const boost = boosts(`form-${WASD.slug(a.name)}`, key === 'str', !a.ranged);
      const own = imbued(NO_BONUS, boost.notes);
      attacks.unshift({ id: `form-${WASD.slug(a.name)}`, name: a.name, toHit: mods[key] + pb + b('toHit') + boost.hit + own.toHit, effects: attackEffects(key, !a.ranged), critFrom: boost.critFrom, range: a.range || '',
        damage: [{ dice: a.dice, bonus: mods[key] + b('damage') + boost.damage + own.damage, type: a.type, ...boost.part }], note: [...boost.notes, a.note, shift.name].filter(Boolean).join('. ') });
    });

    // Spellcasting. Slot totals, cantrips known, spells known and the prepared count come from the
    // class tables (js/data/classes.js); the saved character only keeps which slots are used and
    // which spells it has. Paladins and Rangers start casting at 2nd level. With several classes the
    // slots are shared (js/data/multiclass.js), but each spell belongs to one class and uses its ability.
    let spellcasting = null;
    const usedMap = raw.combat.resourcesUsed || {};
    const spellSlug = WASD.slug;
    /**
     * Spells with a limited number of casts: Mystic Arcanum and some invocations (once per long rest),
     * Signature Spells (once per short or long rest without a slot). The use is counted with the other
     * resources (combat.resourcesUsed), so rests bring it back and the Combat card lists it.
     */
    const limitOf = (x) => {
      if (!x.arcanum && !x.once && !x.signature && !x.innate) return null;
      if (x.charges || (x.innate && x.atWill)) return null; // a feat's spell that spends a counter, or costs nothing
      const id = `spell-${spellSlug(x.name)}`;
      return { id, used: (usedMap[id] || 0) > 0, recharge: x.signature ? 'short' : 'long' };
    };
    // Racial cantrips (Tiefling: Thaumaturgy) are always known, even for classes that don't cast.
    const raceCantrips = uniq(fromRace('cantrips'));
    const savedCasting = !!raw.spellcasting && !raw.spellcasting.granted; // granted: only the concentration of a feat's spell
    if (savedCasting || casters.length || raceCantrips.length || choices.spells.length) {
      const sc = raw.spellcasting || {};
      const ability = casters.length ? casters[0].casting.ability : (sc.ability || raceAbility || 'cha');
      /** The save DC and attack bonus that go with a spellcasting ability. */
      const numbers = (key) => ({ abilityKey: key, saveDC: 8 + pb + mods[key] + b('spellDC'), attackBonus: pb + mods[key] + b('spellAttack') });

      // Slots. key: how the app finds a slot again, its level or 'pact' for a multiclass Warlock's pact slots.
      const saved = (n) => (sc.slots || []).find((x) => x.level === n) || {};
      const flexible = classes.some((c) => c.cd && c.cd.flexibleCasting);
      // Flexible Casting (Sorcerer): slots made from sorcery points, up to 5th level, gone after a long rest.
      const extraAt = (n) => (flexible && n <= 5 ? Math.max(0, Math.min(9, Math.floor(Number(saved(n).extra) || 0))) : 0);
      let slots;
      if (casters.length) {
        const table = WASD.slotsFor(classes);
        const shared = table.pact && !multi ? [table.pact] : table.slots;
        slots = (flexible ? [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => shared.find((t) => t.level === n) || { level: n, total: 0 }) : shared)
          .map((t) => ({ key: t.level, level: t.level, total: t.total + extraAt(t.level), extra: extraAt(t.level), pact: !!t.pact }))
          .filter((t) => t.total > 0)
          .map((t) => ({ ...t, used: Math.min(t.total, saved(t.level).used || 0) }));
        if (table.pact && multi) slots.push({ key: 'pact', level: table.pact.level, total: table.pact.total, extra: 0, pact: true, used: Math.max(0, Math.min(table.pact.total, Number((sc.pact || {}).used) || 0)) });
      } else {
        slots = (sc.slots || []).map((s) => ({ ...s, key: s.level }));
      }

      // The character's spells with their SRD details. The same spell can be there twice, once per class.
      const classOfSpell = (x) => (x.cls && classes.some((c) => c.name === x.cls) ? x.cls : main.name);
      const castingOf = (name) => { const c = classes.find((k) => k.name === name); return (c && c.casting) || null; };
      const within = (list, name, cls) => list.some((x) => x.name === name && x.cls === cls);
      // Subclass spells that are always prepared (Life Domain, Oath of Devotion, Circle of the Land)
      // are added and don't count against the limits. Only for a class that casts (a pack class may not).
      const always = [];
      const addAlways = (name, cls) => { if (!within(always, name, cls)) always.push({ name, cls }); };
      classes.filter((c) => c.casting).forEach((c) => {
        const table = (c.sub && c.sub.alwaysPrepared) || {};
        Object.keys(table).filter((l) => c.level >= Number(l)).forEach((l) => table[l].forEach((n) => addAlways(n, c.name)));
      });
      choices.landSpells.forEach((n) => addAlways(n, 'Druid'));
      const racial = raceCantrips.filter((n) => !always.some((x) => x.name === n));
      // Spells from choices (bonus cantrips, Magical Secrets, invocations, Pact of the Chain). cls '' = from the race.
      const granted = choices.spells.filter((g, k, all) => !within(always, g.name, g.cls) && !racial.includes(g.name) && all.findIndex((x) => x.name === g.name && x.cls === g.cls) === k);
      // A leveled spell from a feat stays apart from the class's own copy: that one uses slots.
      const own = (sc.spells || []).map((x) => ({ ...x, cls: classOfSpell(x) }))
        .filter((x) => !within(always, x.name, x.cls) && !racial.includes(x.name) && !within(granted, x.name, x.cls) && !within(granted.filter((g) => !g.innate), x.name, ''));
      const spells = own.map((x) => {
        const d = spellData(x.name);
        const lvl = d ? d.level : (x.level || 0);
        // Old Wizard saves have no "prepared" marks: treat every spell as prepared.
        const marked = !!(castingOf(x.cls) || {}).spellbook && own.some((y) => y.cls === x.cls && 'prepared' in y);
        return { name: x.name, level: lvl, prepared: lvl === 0 || !marked || !!x.prepared, always: false, data: d, cls: x.cls };
      }).concat(always.map((x) => { const d = spellData(x.name); return { name: x.name, level: d ? d.level : 1, prepared: true, always: true, data: d, cls: x.cls }; }))
        .concat(racial.map((n) => ({ name: n, level: 0, prepared: true, always: true, source: (raceSub && (raceSub.cantrips || []).includes(n) ? raceSub.spellSource : raceDef.spellSource) || split.race, data: spellData(n), cls: '', uses: raceAbility })))
        .concat(granted.map((g) => {
          const d = spellData(g.name);
          return { name: g.name, level: d ? d.level : 0, prepared: true, always: true, source: g.source, atWill: !!g.atWill, once: !!g.once, ritual: !!g.ritual, counted: !!g.counted, arcanum: !!g.arcanum, innate: !!g.innate, withSlots: !!g.withSlots, ...(g.charges ? { charges: g.charges } : {}), data: d, cls: g.cls, uses: g.ability };
        }))
        // Spell Mastery and Signature Spells mark spells already in the spellbook.
        .map((x) => {
          const m = (choices.marks || {})[x.name];
          if (!m || m.cls !== x.cls) return x;
          return m.mark === 'signature' ? { ...x, prepared: true, signature: true, source: m.source } : { ...x, mastery: true, source: m.source };
        })
        // Each spell has the numbers of its class's ability, or its race's (a High Elf's cantrip uses Intelligence).
        .map(({ uses, ...x }) => ({
          ...x,
          key: x.innate ? `${spellSlug(x.name)}-feat` : multi && x.cls ? `${spellSlug(x.name)}-${spellSlug(x.cls)}` : spellSlug(x.name),
          ...numbers(uses || (castingOf(x.cls) || {}).ability || ability),
          limit: limitOf(x),
        }))
        .sort((x, y) => x.level - y.level || x.name.localeCompare(y.name));

      /** How many spells are chosen, from a list. */
      const counts = (list) => ({
        cantripsChosen: list.filter((x) => !x.always && x.level === 0).length,
        // Magical Secrets spells count as bard spells known (Additional Magical Secrets don't).
        spellsChosen: list.filter((x) => (!x.always || x.counted) && x.level > 0).length,
        countedGranted: list.filter((x) => x.counted && x.level > 0).length,
        // Signature Spells (Wizard 20) are always prepared and don't count.
        preparedCount: list.filter((x) => !x.always && !x.signature && x.level > 0 && x.prepared).length,
      });
      /** What one class can cast, worked out as if it were the only class. */
      const castingIn = (c) => {
        const t = c.casting;
        const i = Math.min(c.level, WASD.CLASS_MAX_LEVEL || 20) - 1;
        return {
          ability: abilityName(t.ability),
          ...numbers(t.ability),
          ...counts(spells.filter((x) => x.cls === c.name)),
          maxSpellLevel: maxSpellOf(c),
          type: t.type,                              // 'full' | 'half' | 'pact', and for content packs 'halfUp' | 'third'
          kind: t.spellbook ? 'spellbook' : t.known ? 'known' : 'prepared', // how it gets spells (js/play/spell-picker.js)
          cantripsKnown: t.cantrips ? t.cantrips[i] : null,
          spellsKnown: t.known ? t.known[i] : null,  // Bard, Ranger, Sorcerer, Warlock
          preparedMax: t.prepared                    // Cleric, Druid, Paladin, Wizard
            ? Math.max(1, mods[t.ability] + (t.prepared === 'halfLevel' ? Math.floor(c.level / 2) : c.level)) : null,
          spellbook: !!t.spellbook,
          ritual: !!t.ritual,                        // a pack class that casts its ritual spells as rituals
          // The classes whose spells it chooses from; a pack subclass can add whole lists (a Sorcerer that can choose Cleric spells).
          lists: [...new Set([c.name, ...(t.lists || []), ...((c.sub && c.sub.spellLists) || [])])],
          extraSpells: [...((c.sub && c.sub.spellList) || []), ...c.opts.flatMap((o) => o.spellList || []), ...(t.spells || [])], // more spells on its list (subclass, optional feature, pack class)
        };
      };
      spellcasting = {
        classCasts: casters.length > 0 || savedCasting, // false: only racial or feat spells (a Tiefling Fighter), so there is nothing to choose
        // The first casting class's numbers: the only one's, for most characters.
        ...(casters.length ? castingIn(casters[0]) : {
          ability: abilityName(ability), ...numbers(ability), ...counts(spells),
          maxSpellLevel: slots.reduce((m, x) => (x.total > 0 ? Math.max(m, x.level) : m), 0),
          type: null, cantripsKnown: null, spellsKnown: null, preparedMax: null, spellbook: false,
        }),
        classes: casters.map((c) => ({ name: c.name, level: c.level, ...castingIn(c) })), // one entry per casting class
        attackEffects: rollEffects(sources, 'attack', ability),
        slots,
        spells,
        // Agonizing Blast: + Charisma modifier to each eldritch blast beam's damage.
        spellBonus: choices.agonizing ? { 'Eldritch Blast': { bonus: mods.cha, from: 'Agonizing Blast' } } : {},
        concentrating: sc.concentrating || null,  // name of the spell being concentrated on
      };
    }

    // Limited-use features (Rage, Ki points, Second Wind, Breath Weapon...): from the class,
    // subclass and race data, with the maximum at this level and the uses left.
    // A class's features count its own level; racial ones the character level.
    const resDefs = [
      ...classes.flatMap((c) => [...((c.cd && c.cd.resources) || []), ...((c.sub && c.sub.resources) || [])].filter((d) => !isReplaced(d.name, c.replaced)).map((d) => ({ d, lv: c.level, cd: c.cd }))),
      ...classes.flatMap((c) => c.opts.flatMap((o) => o.resources || []).map((d) => ({ d, lv: c.level, cd: c.cd }))),
      ...fromRace('resources').map((d) => ({ d, lv: level, cd: null })),
      ...featOnce.flatMap((x) => x.resources || []).map((d) => ({ d, lv: level, cd: null })),
      // A pack option you chose (an invocation that works once per rest).
      ...(choices.resources || []).map((d) => ({ d, lv: level, cd: null })),
      // An item's charges, while you can use it.
      ...items.filter((i) => i.charges && (i.kind === 'gear' ? !i.attunement || isAttuned(i) : isActive(i)))
        .map((i) => ({ d: { id: `item-${i.id}`, name: i.name, uses: num(i.charges.max), pool: i.charges.max > 1, unit: i.charges.max > 1 ? 'charges' : '', recharge: i.charges.recharge, item: true }, lv: level, cd: null })),
    ];
    // A feat's uses with addsTo join that counter from another source when there is one (a die from a feat joins a
    // subclass's Superiority Dice); otherwise they are a counter of their own.
    const joinCounters = (list) => list.filter((x) => {
      const to = x.addsTo && list.find((y) => y !== x && !y.addsTo && !y.unlimited && y.name.toLowerCase() === x.addsTo.toLowerCase());
      if (!to) return true;
      to.max += x.max;
      to.used = Math.min(to.max, to.savedUsed);
      to.left = to.max - to.used;
      // A die of another size is named (a d6 from a fighting style joining a Battle Master's d8s).
      to.note = `${to.note ? `${to.note} ` : ''}Includes ${x.max} from ${x.name}${x.die && x.die !== to.die ? ` (${x.max === 1 ? `a ${x.die}` : `${x.die}s`})` : ''}.`;
      return false;
    }).map(({ addsTo, savedUsed, die, ...x }) => x);
    const resources = joinCounters(resDefs.filter((x) => x.lv >= (x.d.from || 1)).map(({ d, lv, cd }) => {
      let max;
      // A null in a table means unlimited (Rage at Barbarian 20, Wild Shape at Druid 20).
      if (d.table && d.table[Math.min(lv, d.table.length) - 1] === null) {
        return { id: d.id, name: d.name, max: 0, used: 0, left: 0, unlimited: true, pool: false, unit: '', recharge: 'long', note: d.note || '' };
      }
      if (d.table) max = d.table[Math.min(lv, d.table.length) - 1] || 0;
      else if (d.perLevel) max = d.perLevel * lv;
      else if (d.levelPool) max = lv;
      else if (d.ability) max = (d.times || 1) * Math.max(d.min || 1, mods[d.ability] + (d.plus || 0)); // times: 2 is twice it (at least 2)
      else if (d.prof) max = d.prof === 2 ? pb * 2 : pb;
      else max = d.uses || 1;
      const used = Math.max(0, Math.min(max, usedMap[d.id] || 0));
      // Its die: from a table column (pack), the class table (SRD), or a fixed one (a pack feat's or option's d6).
      const die = d.dieTable ? d.dieTable[lv - 1] || '' : d.dieFrom && cd && cd.track[d.dieFrom] ? cd.track[d.dieFrom][lv - 1] : typeof d.die === 'string' && /^d\d+$/.test(d.die) ? d.die : '';
      // 'none' (some items): it doesn't come back with a rest.
      const recharge = d.recharge === 'none' ? 'none' : d.recharge === 'short' || (d.shortFrom && lv >= d.shortFrom) ? 'short' : 'long';
      return { id: d.id, name: d.name, max, used, left: max - used, pool: !!d.pool, unit: d.unit || '', recharge, item: !!d.item, addsTo: d.addsTo || '', savedUsed: usedMap[d.id] || 0,
        // A short rest gives back this many (a pack's shortRegain is a number, from the counter's own level).
        shortRegain: typeof d.shortRegain === 'number' ? d.shortRegain : d.shortRegain && lv >= d.shortRegain.level ? d.shortRegain.amount : 0,
        ...(d.shortIfEmpty ? { shortIfEmpty: true } : {}), ...(typeof d.longRestTo === 'number' ? { longRestTo: d.longRestTo } : {}),
        // Once spent, used again by spending a spell slot ({ slot: lowest level }) or a use of another counter ({ counter: name }).
        ...(d.again ? { again: d.again } : {}),
        die,
        note: [die ? `Your die: ${die}.` : d.note || '', typeof d.longRestTo === 'number' ? `A long rest sets it to ${d.longRestTo}${d.shortIfEmpty ? `; a short rest with none left gives ${d.shortRegain}` : ''}.` : ''].filter(Boolean).join(' ') };
    }).filter((x) => x.max > 0 || x.unlimited)
      // Channel Divinity from two classes (Cleric and Paladin) is one pool: the uses don't add up, the higher count is yours.
      .filter((x, i, all) => !all.some((y, k) => y.id === x.id && (y.max > x.max || (y.max === x.max && k < i)))))
      .concat(((spellcasting || {}).spells || []).filter((x) => x.limit).map((x) => ({
        id: x.limit.id, name: `${x.name} (${x.source})`, max: 1, used: x.limit.used ? 1 : 0, left: x.limit.used ? 0 : 1,
        pool: false, unit: '', recharge: x.limit.recharge, spell: true,
        note: x.once ? 'Cast it from the Spellcasting card (uses a spell slot).' : 'Cast it from the Spellcasting card (no spell slot).',
      })));
    // Spells that spend a feat's counter: which counter that is now (it can have joined another one) and what is left in it.
    ((spellcasting || {}).spells || []).filter((x) => x.charges).forEach((x) => {
      const { joins, ...c } = x.charges;
      const r = resources.find((y) => y.id === c.id) || resources.find((y) => joins && y.name.toLowerCase() === joins.toLowerCase());
      x.charges = { ...c, ...(r ? { id: r.id, name: r.name, used: r.used, left: r.left } : { used: 0, left: 0 }) };
    });
    // Class speed bonuses: Barbarian Fast Movement (no heavy armor), Monk Unarmored Movement (no armor, no shield).
    const classSpeed = classes.reduce((sum, c) => {
      const sb = c.cd && c.cd.speedBonus;
      const applies = sb && ((sb.needs === 'noArmor' && !armorItem && !shieldOn) || (sb.needs === 'noHeavyArmor' && !heavyArmor));
      return sum + (applies ? sb.values[Math.min(c.level, sb.values.length) - 1] || 0 : 0);
    }, 0);
    // The player's own conditions: feet less, halved or zero, after the free rules' (each says so in the note).
    const customSpeed = (sp) => customConditions.filter((c) => !c.missing).reduce((out, c) => c.fx.speeds.reduce((o, v) => {
      if (v === 'zero') return { speed: 0, note: [o.note, `${c.name}: speed 0`].filter(Boolean).join('; ') };
      if (v === 'half') return { speed: Math.floor(o.speed / 2), note: [o.note, `${c.name}: speed halved`].filter(Boolean).join('; ') };
      return { speed: Math.max(0, o.speed - v), note: [o.note, `${c.name}: ${v} feet less`].filter(Boolean).join('; ') };
    }, out), sp);
    const walk = !form ? raw.combat.speed + b('speed') + classSpeed + armorSpeed + load.speed : form.speeds.walk ? form.speeds.walk + b('speed') + classSpeed : 0;
    const speed = customSpeed(speedRule(walk, conditions, exhaustion));
    // Other speeds (climb, swim, fly) from a pack race, feat, subclass, kind or optional feature: the highest of each kind.
    // 'walk': equal to your walking speed (as it is now). Conditions and exhaustion change them like walking.
    const shiftSpeeds = shift && shift.speeds ? [{ list: shift.speeds, lv: 20, from: shift.name }] : [];
    const speedSources = form ? [{ list: form.speeds.other, lv: 20, from: '' }, ...shiftSpeeds] : [
      ...shiftSpeeds,
      ...raceParts.map((p) => ({ list: p.speeds, lv: level, from: p === raceSub ? split.subrace : split.race })),
      ...featDefs.map((d) => ({ list: d.speeds, lv: 20, from: d.name })),
      ...classes.flatMap((c) => [c.sub, ...c.opts].filter(Boolean).map((src) => ({ list: src.pack ? src.speeds : null, lv: c.level, from: src.name }))),
    ];
    const otherSpeeds = [...SPEED_KINDS, ...(form ? ['burrow'] : [])].map((kind) => {
      const all = speedSources.flatMap((x) => (x.list || []).filter((y) => y.kind === kind && x.lv >= (y.level || 1)).map((y) => ({ ...y, from: x.from })));
      if (!all.length) return null;
      const feetOf = (y) => (y.feet === 'walk' ? speed.speed : customSpeed(speedRule(y.feet, conditions, exhaustion)).speed);
      const best = all.reduce((a, y) => (feetOf(y) > feetOf(a) ? y : a));
      return { kind, name: kind[0].toUpperCase() + kind.slice(1), feet: feetOf(best), note: [best.note, best.from].filter(Boolean).join('. ') };
    }).filter(Boolean);
    // Hit Dice, one pool per die size: paladin 5 / fighter 5 is 10d10, paladin 5 / cleric 5 is 5d10 + 5d8.
    const hitDicePools = [];
    classes.forEach((c) => {
      // A later class from a pack that is off: the die it was saved with (js/data/multiclass.js).
      const die = c.first ? raw.combat.hitDie : (c.cd && c.cd.hitDie) || c.hitDie || raw.combat.hitDie;
      const pool = hitDicePools.find((p) => p.die === die);
      if (pool) pool.max += c.level; else hitDicePools.push({ die, max: c.level });
    });
    hitDicePools.forEach((p) => {
      const spent = p.die === raw.combat.hitDie ? raw.combat.hitDiceUsed : (raw.combat.hitDiceOther || {})[p.die];
      p.used = Math.max(0, Math.min(p.max, Number(spent) || 0));
      p.left = p.max - p.used;
    });
    const ds = raw.combat.deathSaves || {};

    // Class table numbers at this level (e.g. Rages 3, Ki points 5), and the subclass's critical range.
    // A pack subclass can have a table of its own (superiority dice): its rows carry the subclass name (sub).
    const classTrack = classes.flatMap((c) => [[(c.cd && c.cd.track) || {}, ''], [(c.sub && c.sub.track) || {}, c.sub ? c.subclass : ''], ...c.opts.map((o) => [o.track || {}, o.name])]
      .flatMap(([t, sub]) => Object.keys(t).map((label) => ({ label, value: t[label][c.level - 1], cls: c.name, ...(sub ? { sub } : {}) })))).filter((t) => t.value !== undefined);
    // Champion: 19-20 from 3rd level (Improved Critical), 18-20 from 15th (Superior Critical).
    const critOn = classes.flatMap((c) => [].concat((c.sub && c.sub.critOn) || []).filter((x) => started(c, x))).reduce((m, x) => Math.min(m, x.roll), 20);

    // Features are saved with the character. A pack subclass's are read from the pack instead, so a correction
    // there shows up here; the saved copy is what is left when the pack is off or not on this device.
    let features = raw.features;
    // A class from a pack: its features were saved as "Lanternwarden 3"; the pack's are shown while it is on.
    classes.filter((c) => c.cd && c.cd.pack).forEach(({ cd, name, level: lv }) => {
      const live = Object.keys(cd.features).map(Number).filter((l) => l <= lv).sort((x, y) => x - y)
        .flatMap((l) => cd.features[l].map((x) => ({ ...x, source: `${name} ${l}`, pack: cd.pack })));
      const at = features.findIndex((x) => WASD.fromSubclass(x, name));
      const rest = features.filter((x) => !WASD.fromSubclass(x, name));
      features = at < 0 ? rest.concat(live) : [...rest.slice(0, at), ...live, ...rest.slice(at)];
    });
    classes.filter((c) => c.sub && c.sub.pack).forEach(({ sub, level: lv }) => {
      const live = Object.keys(sub.features).map(Number).filter((l) => l <= lv).sort((x, y) => x - y)
        .flatMap((l) => sub.features[l].map((x) => ({ ...x, source: `${sub.name} ${l}`, pack: sub.pack })));
      const at = features.findIndex((x) => WASD.fromSubclass(x, sub.name));
      const rest = features.filter((x) => !WASD.fromSubclass(x, sub.name));
      features = at < 0 ? rest.concat(live) : [...rest.slice(0, at), ...live, ...rest.slice(at)];
    });
    // Optional class features: the features they replace are hidden, and theirs are shown (from the pack, while it is on).
    classes.filter((c) => c.opts.length).forEach((c) => {
      const mine = (x) => typeof x.source === 'string' && (WASD.fromSubclass(x, c.name) || WASD.fromSubclass(x, c.subclass));
      features = features.filter((x) => !(mine(x) && isReplaced(x.name, c.replaced)));
      c.opts.forEach((o) => {
        const parts = { [o.level]: [{ name: o.name, summary: o.summary }], ...Object.fromEntries(Object.keys(o.features || {}).map((l) => [l, o.features[l]])) };
        if (o.features && o.features[o.level]) parts[o.level] = [{ name: o.name, summary: o.summary }, ...o.features[o.level]];
        Object.keys(parts).map(Number).filter((l) => l <= c.level).sort((x, y) => x - y)
          .forEach((l) => parts[l].forEach((x) => features.push({ ...x, source: `${c.name} ${l}`, optional: true, pack: o.pack })));
      });
    });
    // The same for a race or subrace from a pack: its traits were saved with its name as their source.
    raceParts.filter((p) => p.pack).forEach((p) => {
      const name = p === raceSub ? split.subrace : split.race;
      const live = p.features.map((x) => ({ ...x, source: name, pack: p.pack }));
      const at = features.findIndex((x) => x.source === name);
      const rest = features.filter((x) => x.source !== name);
      features = at < 0 ? rest.concat(live) : [...rest.slice(0, at), ...live, ...rest.slice(at)];
    });

    // Companions from a pack subclass or optional feature: a small stat block whose numbers grow with you (your
    // proficiency bonus, your level in that class, an ability modifier, your spell attack). Of two or more, the chosen
    // one. raw.combat.companions keeps the damage each has taken: { id: { lost } }.
    const companions = [];
    const compState = raw.combat.companions || {};
    classes.forEach((c) => [c.sub, ...c.opts].filter((src) => src && (src.companions || []).length).forEach((src) => {
      // A subclass's companion goes with its feature when an optional feature replaces it (not an option's own).
      let list = src.companions.filter((m) => c.level >= (m.level || 1) && !(src === c.sub && isReplaced(m.feature || m.name, c.replaced)));
      if (src.companions.length > 1) {
        const key = src === c.sub ? `${WASD.packs.subGroupKey(c.name, src.name)}-companion` : `${WASD.packs.optionGroupKey(c.name, src.name)}-companion`;
        const pick = [].concat((raw.choices || {})[key] || [])[0];
        list = list.filter((m) => WASD.slug(m.name) === pick);
      }
      list.forEach((m) => {
        const id = `comp-${WASD.slug(c.name)}-${WASD.slug(m.name)}`;
        const own = (k) => Math.floor((((m.scores || {})[k] || 10) - 10) / 2);
        const hpRule = m.hp || {};
        const grows = (hpRule.perLevel || 0) * c.level + (hpRule.ability ? mods[hpRule.ability] : 0);
        const max = Math.max(1, hpRule.higher ? Math.max(hpRule.base || 0, grows) : (hpRule.base || 0) + grows);
        const lost = Math.max(0, Math.min(max, Math.floor(Number((compState[id] || {}).lost) || 0)));
        const spellKey = c.casting && c.casting.ability;
        companions.push({
          id, name: m.name, kind: m.kind || '', source: `${src.name} (${c.name} ${c.level})`, cls: c.name,
          ac: (m.ac || 10) + (m.acProf ? pb : 0) + Object.keys(m.acAt || {}).filter((l) => c.level >= Number(l)).reduce((n, l) => Math.max(n, m.acAt[l]), 0),
          hp: { current: max - lost, max }, speed: m.speed || '',
          scores: ABILITIES.map((a) => a.key).filter((k) => m.scores && k in m.scores).map((k) => ({ key: k, score: m.scores[k], mod: own(k) })),
          saves: (m.saves || []).map((k) => ({ key: k, mod: own(k) + pb })),
          skills: [...(m.skills || []).map((n) => [n, 1]), ...(m.expertSkills || []).map((n) => [n, 2])]
            .map(([n, times]) => { const sk = SKILLS.find((x) => x.name === n); return { name: n, mod: (sk ? own(sk.ability) : 0) + pb * times }; }),
          traits: m.traits || [],
          attacks: (m.attacks || []).map((a) => ({
            id: `${id}-${WASD.slug(a.name)}`, name: `${a.name} (${m.name})`, companion: true, effects: null, range: a.range || '',
            toHit: a.hit === 'spell' ? (spellKey ? pb + mods[spellKey] + b('spellAttack') : null) : typeof a.hit === 'number' ? a.hit + (a.hitProf ? pb : 0) : own(a.hit) + pb,
            damage: [{ dice: a.dice, bonus: (a.bonus || 0) + (a.damageProf ? pb : 0), type: a.type }],
            note: [a.hit === 'spell' ? (spellKey ? 'Uses your spell attack' : `Uses your spell attack: you need ${c.name} spellcasting`) : '', a.note].filter(Boolean).join('. '),
          })),
        });
      });
    }));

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
    resetSpells: () => { spellIndex = null; },
  };
})(window.WASD);
