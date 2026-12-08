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
  const STAT_LABELS = {
    toHit: 'to hit', damage: 'damage', ac: 'AC', speed: 'Speed', save: 'saving throws',
    str: 'Strength', dex: 'Dexterity', con: 'Constitution',
    int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma',
  };

  const abilityMod = (score) => Math.floor((score - 10) / 2);
  const proficiencyBonus = (level) => Math.ceil(level / 4) + 1;
  const abilityName = (key) => (ABILITIES.find((a) => a.key === key) || {}).name || key;

  /** "1d6" + 3 -> "1d6+3"; "1d6" + 0 -> "1d6"; "1d6" + -1 -> "1d6-1" */
  const withMod = (dice, mod) => (mod === 0 ? dice : `${dice}${WASD.signed(mod)}`);

  /** "+1 to hit", "+5 Speed", "+3 Strength" */
  const formatModifier = (m) => `${WASD.signed(m.value)} ${STAT_LABELS[m.stat] || m.stat}`;

  /** One damage part { dice:'1d6', bonus:3, type:'piercing' } -> "1d6+3 piercing" */
  const formatPart = (p) => `${withMod(p.dice, p.bonus)} ${p.type}`;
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

  /** Dragonborn breath weapon dice by level (2d6, 3d6 at 6th, 4d6 at 11th, 5d6 at 16th). */
  const breathDice = (level) => `${level >= 16 ? 5 : level >= 11 ? 4 : level >= 6 ? 3 : 2}d6`;

  /** SRD spell data by name (js/data/spells.js), built once. */
  let spellIndex = null;
  const spellData = (name) => {
    if (!spellIndex) spellIndex = new Map((WASD.spells || []).map((x) => [x.name, x]));
    return spellIndex.get(name) || null;
  };

  function derive(raw) {
    const level = raw.identity.level;
    const pb = proficiencyBonus(level);
    const items = raw.equipment.items;
    const equipped = items.filter((i) => i.equipped);

    // Sum the modifiers of EQUIPPED items only, by stat.
    const bonus = {};
    equipped.forEach((i) => (i.modifiers || []).forEach((m) => {
      bonus[m.stat] = (bonus[m.stat] || 0) + m.value;
    }));
    const b = (stat) => bonus[stat] || 0;

    // The character's class and (if taken) subclass data, for class rules below.
    const cd = WASD.classData && WASD.classData[raw.identity.className];
    const sub = cd && cd.subclass && raw.identity.subclass === cd.subclass.name ? cd.subclass : null;
    // Race and subrace are separate; old saves had the subrace in `race` ("High Elf").
    const split = WASD.splitRace ? WASD.splitRace(raw.identity.race, raw.identity.subrace) : { race: raw.identity.race, subrace: raw.identity.subrace || '' };
    const raceDef = WASD.raceData && WASD.raceData[split.race];
    const raceSub = raceDef && (raceDef.subraces || []).find((x) => x.name === split.subrace);
    // Weapon and armor proficiencies (SRD 5.1): class, subclass (Life Domain: heavy armor), race and subrace.
    const weaponProfs = [...((cd && cd.weaponProf) || []), ...((raceDef && raceDef.weaponProf) || []), ...((raceSub && raceSub.weaponProf) || [])];
    const armorProfs = [...((cd && cd.armorProf) || []), ...((sub && sub.armorProf) || [])];
    const knowsWeapon = (w) => !cd || !cd.weaponProf || weaponProfs.includes(w.cat) || weaponProfs.includes(w.id);
    const knowsArmor = (cat) => !cd || !cd.armorProf || armorProfs.includes(cat);
    // Half proficiency on checks you aren't proficient in: Jack of All Trades (Bard 2, rounded down)
    // and Remarkable Athlete (Champion 7, rounded up, Strength/Dexterity/Constitution only).
    const halfRules = [cd && cd.halfProf, sub && sub.halfProf].filter((h) => h && level >= h.level);
    const half = (ability) => Math.max(0, ...halfRules.filter((h) => !h.abilities || h.abilities.includes(ability))
      .map((h) => (h.roundUp ? Math.ceil(pb / 2) : Math.floor(pb / 2))));

    const scores = {};
    const mods = {};
    // Barbarian 20, Primal Champion: Strength and Constitution +4, maximum 24.
    const capstone = cd && cd.scoreBonus && level >= cd.scoreBonus.level ? cd.scoreBonus : null;
    ABILITIES.forEach((a) => {
      let base = raw.abilityScores[a.key];
      if (capstone && capstone.scores[a.key]) base = Math.min(capstone.max, base + capstone.scores[a.key]);
      scores[a.key] = base + b(a.key);
      mods[a.key] = abilityMod(scores[a.key]);
    });

    // Save proficiencies: the class's two, plus Diamond Soul (Monk 14: all) or Slippery Mind (Rogue 15: Wisdom).
    const saveProfs = (raw.proficiencies.saves || []).slice();
    ((cd && cd.saveProfAt) || []).filter((x) => level >= x.level).forEach((x) => {
      (x.all ? ABILITIES.map((a) => a.key) : [x.ability]).forEach((k) => { if (!saveProfs.includes(k)) saveProfs.push(k); });
    });
    // Paladin Aura of Protection (6th level): add Charisma modifier (at least +1) to your saving throws.
    const aura = cd && cd.saveAura && level >= cd.saveAura.level ? Math.max(cd.saveAura.min, mods[cd.saveAura.ability]) : 0;
    const abilities = ABILITIES.map((a) => {
      const saveProficient = saveProfs.includes(a.key);
      return {
        key: a.key,
        name: a.name,
        score: scores[a.key],
        mod: mods[a.key],
        check: mods[a.key] + half(a.key), // ability check bonus (modifier + any half proficiency)
        // 'save' item bonuses (e.g. Ring of Protection) apply to every saving throw.
        save: mods[a.key] + (saveProficient ? pb : 0) + b('save') + aura,
        saveProficient,
      };
    });

    // Class, subclass and race choices (js/data/choices.js): Expertise, Lore skills, invocations,
    // Pact Boon, Metamagic, favored enemy and terrain, land, bonus cantrips, Magical Secrets...
    const ctEarly = cd && cd.casting;
    const maxSpell = ctEarly && level >= ctEarly.from && WASD.slotTotals
      ? WASD.slotTotals(raw.identity.className, level).reduce((m, t) => (t.total > 0 ? Math.max(m, t.level) : m), 0) : 0;
    // Background (the SRD has one, Acolyte): skills, a feature and language choices. Any other
    // background is free text and adds nothing by itself.
    const bgDef = WASD.backgrounds && WASD.backgrounds[raw.identity.background] ? WASD.backgrounds[raw.identity.background] : null;
    // Languages and tools that need no choice: race, subrace, class, background.
    const uniq = (xs) => xs.filter((x, i) => x && xs.indexOf(x) === i);
    const fixedLanguages = uniq([...((raceDef && raceDef.languages) || []), ...((raceSub && raceSub.languages) || []), ...((cd && cd.languages) || [])]);
    const fixedTools = uniq([...((raceDef && raceDef.tools) || []), ...((raceSub && raceSub.tools) || []), ...((cd && cd.tools) || [])]);
    const choices = WASD.resolveChoices
      ? WASD.resolveChoices(raw, { level, cd, sub, raceDef, raceSub, bgDef, maxSpell, languages: fixedLanguages, tools: fixedTools })
      : { groups: [], skills: {}, spells: [], marks: {}, languages: [], tools: [], agonizing: false, landSpells: [] };
    // Saved skills, then what choices add (a choice never lowers expertise to proficient).
    const skillProfs = { ...(raw.proficiencies.skills || {}) };
    ((bgDef && bgDef.skills) || []).forEach((n) => { if (!skillProfs[n]) skillProfs[n] = 'proficient'; });
    Object.keys(choices.skills).forEach((n) => {
      if (choices.skills[n] === 'expertise' || !skillProfs[n]) skillProfs[n] = choices.skills[n];
    });
    const skills = SKILLS.map((s) => {
      const proficiency = skillProfs[s.name] || 'none';
      return { name: s.name, ability: s.ability, proficiency, bonus: mods[s.ability] + pb * PROF_MULT[proficiency] + (proficiency === 'none' ? half(s.ability) : 0),
        // Reliable Talent (Rogue 11): a d20 roll of 9 or lower counts as 10 on proficient checks.
        minRoll: cd && cd.reliableTalent && level >= cd.reliableTalent && proficiency !== 'none' ? 10 : 0,
        // Heavy and some medium armor: disadvantage on Stealth (filled in below, once armor is known).
        disadvantage: '' };
    });
    const perception = skills.find((s) => s.name === 'Perception');
    const stealthSkill = skills.find((s) => s.name === 'Stealth');

    // Fighting Style (Fighter 1, Paladin 2, Ranger 2; Champion 10 gets a second). Only names the
    // class can choose count, so a hand-edited file can't add anything else.
    const fsDef = cd && cd.fightingStyle;
    const fsAllowed = fsDef && level >= fsDef.from ? 1 + (sub && sub.extraFightingStyle && level >= sub.extraFightingStyle ? 1 : 0) : 0;
    const fsChosen = [];
    (((raw.choices || {}).fightingStyles) || []).forEach((n) => {
      if (fsChosen.length < fsAllowed && fsDef.options.includes(n) && !fsChosen.includes(n)) fsChosen.push(n);
    });
    const hasStyle = (n) => fsChosen.includes(n);

    // Armor Class: the equipped armor's base + Dex (capped for medium armor), or 10 + Dex unarmored.
    const armorItem = equipped.find((i) => i.armor);
    const shieldOn = equipped.some((i) => i.kind === 'shield'); // its +2 AC is an item modifier
    let armorClass;
    if (armorItem) {
      const a = armorItem.armor;
      const dex = a.maxDex == null ? mods.dex : Math.min(mods.dex, a.maxDex);
      armorClass = a.base + (a.addDex === false ? 0 : dex);
      if (hasStyle('Defense')) armorClass += 1; // Defense: +1 AC while wearing armor
    } else {
      // Unarmored: 10 + Dex, or a class/subclass rule such as Unarmored Defense
      // (Barbarian 10 + Dex + Con, Monk 10 + Dex + Wis) or Draconic Resilience (13 + Dex).
      // A Monk's Unarmored Defense doesn't work with a shield (Barbarian's does).
      const un = (cd && cd.unarmoredNoShield && shieldOn) || !raw.combat.unarmored ? { base: 10, add: ['dex'] } : raw.combat.unarmored;
      armorClass = un.base + un.add.reduce((sum, k) => sum + mods[k], 0);
    }
    armorClass += b('ac');

    // Armor rules from the SRD table: Strength requirement (speed -10 ft), Stealth disadvantage,
    // and what happens without proficiency. Shown as notes on the Combat card.
    const armorInfo = armorItem && WASD.armorData ? WASD.armorData(armorItem.srd, armorItem.id, armorItem.name) : null;
    const armorNotes = [];
    let armorSpeed = 0;
    // Optional rule: weight. 'capacity' shows carrying capacity (Strength x 15); 'variant' is the SRD's
    // Variant: Encumbrance (over 5 x Strength: speed -10; over 10 x Strength: speed -20 and disadvantage
    // on Strength, Dexterity and Constitution checks, attacks and saves; it replaces armor's Strength column).
    const loadMode = (raw.options && raw.options.encumbrance) || 'off';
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
      if (raceDef && raceDef.heavyArmorNoSlow) armorNotes.push(`${armorItem.name} needs Strength ${armorInfo.str}, but heavy armor doesn’t slow you (${split.race}).`);
      else { armorSpeed = -10; armorNotes.push(`${armorItem.name} needs Strength ${armorInfo.str}: speed −10 feet (included).`); }
    }
    const stealthDisadvantage = armorInfo && armorInfo.stealth ? armorItem.name : '';
    stealthSkill.disadvantage = stealthDisadvantage;
    if (stealthDisadvantage) armorNotes.push(`${armorItem.name}: disadvantage on Stealth checks.`);
    const lacks = [];
    if (armorInfo && !knowsArmor(armorInfo.cat)) lacks.push(`${armorInfo.cat} armor`);
    if (shieldOn && !knowsArmor('shield')) lacks.push('shields');
    if (lacks.length) armorNotes.push(`Not proficient with ${lacks.join(' or ')}: disadvantage on ability checks, saving throws and attack rolls that use Strength or Dexterity, and you can’t cast spells.`);

    // Conditions, exhaustion, a heavy load and armor you aren't proficient with change your d20 rolls.
    const conditions = (raw.combat.conditions || []).filter((id) => CONDITIONS.some((c) => c.id === id));
    const exhaustion = Math.max(0, Math.min(6, raw.combat.exhaustion || 0));
    // Powers that are switched on (js/powers.js): rage, reckless attack, sacred weapon.
    const on = raw.combat.active || {};
    const heavyArmor = !!armorItem && armorItem.armor.addDex === false;
    const raging = !!(on.rage && cd && cd.rageFrom && level >= cd.rageFrom);
    const rageHelps = raging && !heavyArmor; // no benefits in heavy armor
    const reckless = !!(on.reckless && cd && cd.recklessFrom && level >= cd.recklessFrom);
    const sacred = on.sacred && sub && sub.sacredWeapon && level >= sub.sacredWeapon ? on.sacred : null; // the weapon's attack id
    const mindless = raging && sub && sub.mindlessRage && level >= sub.mindlessRage;
    const rageDamage = rageHelps ? Number(((cd.track || {})['Rage damage'] || [])[level - 1]) || 0 : 0;
    const active = [];
    if (raging) {
      active.push({ id: 'rage', name: on.frenzy ? 'Raging (frenzy)' : 'Raging', text: `${rageHelps
        ? `+${rageDamage} damage with Strength melee weapon attacks, advantage on Strength checks and saves (both added for you), and resistance to bludgeoning, piercing and slashing damage (halve it yourself)`
        : 'no benefits while you wear heavy armor'}. No spells or concentration.${mindless ? ' You can’t be charmed or frightened.' : ''}${on.frenzy ? ' One melee weapon attack as a bonus action each turn after the first.' : ''}` });
    }
    if (reckless) active.push({ id: 'reckless', name: 'Reckless Attack', text: 'advantage on your Strength melee weapon attacks this turn; attacks against you have advantage until your next turn.' });
    const sources = rollSources(mindless ? conditions.filter((c) => c !== 'frightened') : conditions, exhaustion, loadMode === 'variant' && (loadState === 'heavy' || loadState === 'over'),
      lacks.length ? `Not proficient with ${lacks.join(' or ')}` : '');
    if (rageHelps) sources.push({ name: 'Rage', check: 'adv', saveAdv: ['str'], abilities: ['str'], text: 'advantage on Strength checks and Strength saves' });
    if (reckless) sources.push({ name: 'Reckless Attack', attack: 'adv', abilities: ['str'], melee: true, text: 'advantage on Strength melee weapon attacks' });
    // Indomitable Might (Barbarian 18): a Strength check total is at least the Strength score.
    const minStr = cd && cd.indomitableMight && level >= cd.indomitableMight ? scores.str : 0;
    abilities.forEach((a) => { if (a.key === 'str') a.minTotal = minStr; });
    skills.forEach((s) => { if (s.ability === 'str') s.minTotal = minStr; });
    // Extra weapon dice on a melee critical hit: Brutal Critical (Barbarian), Savage Attacks (Half-Orc).
    const atStep = (steps) => steps.reduce((n, [l, v]) => (level >= l ? v : n), 0);
    const critDice = [cd && cd.critDice, raceDef && raceDef.critDice].filter(Boolean)
      .map((x) => ({ name: x.name, dice: atStep(x.steps) })).filter((x) => x.dice > 0);
    const critExtra = critDice.reduce((n, x) => n + x.dice, 0);
    /** Rage damage, Sacred Weapon and extra critical dice for one weapon attack. */
    const boosts = (id, strength, melee) => {
      const holy = sacred === id ? Math.max(1, mods.cha) : 0;
      const rage = melee && strength ? rageDamage : 0;
      return { hit: holy, damage: rage, part: melee && critExtra ? { critExtra } : {}, critFrom: melee ? critDice : [],
        notes: [rage && `Rage +${rage} damage`, holy && `Sacred Weapon +${holy} to hit`].filter(Boolean) };
    };
    abilities.forEach((a) => { a.checkEffects = rollEffects(sources, 'check', a.key); a.saveEffects = rollEffects(sources, 'save', a.key); });
    skills.forEach((s) => { s.effects = rollEffects(sources, 'check', s.ability); });

    // Weapons: properties from the SRD table (js/data/equipment.js) when the weapon is known.
    const weaponOf = (x) => (WASD.weaponData ? WASD.weaponData(x.srd || x.weapon, x.itemId || x.id, x.name) : null);
    const equippedWeapons = equipped.filter((i) => i.kind === 'weapon');
    const lightMelee = equippedWeapons.map(weaponOf).filter((w) => w && w.kind === 'melee' && w.props.includes('light'));
    const twoWeapons = lightMelee.length >= 2; // Two-weapon fighting: a bonus-action attack with the other light weapon
    /** Finesse uses the better of Strength and Dexterity. */
    const usedAbility = (ability) => (ability === 'finesse' ? (mods.dex > mods.str ? 'dex' : 'str') : ability);
    const attackEffects = (ability, melee) => rollEffects(sources, 'attack', usedAbility(ability), melee);
    function weaponRows(a, w) {
      const finesse = w.props.includes('finesse');
      const mod = finesse ? Math.max(mods.str, mods.dex) : w.kind === 'ranged' ? mods.dex : mods.str;
      const ability = finesse ? 'finesse' : w.kind === 'ranged' ? 'dex' : 'str';
      const effects = attackEffects(ability, w.kind === 'melee');
      const boost = boosts(a.id, usedAbility(ability) === 'str', w.kind === 'melee');
      // Small creatures have disadvantage with heavy weapons, whatever else is going on.
      const always = w.props.includes('heavy') && raceDef && raceDef.small ? 'a heavy weapon (Small creature)' : '';
      const prof = a.proficient !== false && knowsWeapon(w);
      const melee = w.kind === 'melee';
      const twoHanded = w.props.includes('two-handed');
      const notes = [WASD.weaponPropsText(w)];
      if (!prof) notes.push('Not proficient: no proficiency bonus to hit');
      if (w.props.includes('heavy') && raceDef && raceDef.small) notes.push('Heavy: disadvantage on attack rolls for a Small creature');
      if (twoHanded && shieldOn) notes.push('Needs two hands: unequip the shield to use it');
      if (w.special) notes.push(w.special);
      if (a.note) notes.push(a.note);
      const archery = !melee && hasStyle('Archery');
      const dueling = melee && !twoHanded && hasStyle('Dueling') && equippedWeapons.length <= 1;
      const gwf = melee && hasStyle('Great Weapon Fighting');
      const range = !melee ? `${w.range} ft` : w.props.includes('thrown') ? `reach 5 ft or thrown ${w.range} ft` : w.props.includes('reach') ? 'reach 10 ft' : undefined;
      const toHit = mod + (prof ? pb : 0) + b('toHit') + (archery ? 2 : 0) + boost.hit;
      const rest = a.damage.slice(1).map((p) => ({ dice: p.dice, bonus: 0, type: p.type }));
      const first = a.damage[0] || { dice: w.dice, type: w.type };
      // Paladin 11, Improved Divine Smite: every melee weapon hit deals an extra 1d8 radiant.
      const smite = melee && cd && cd.meleeDamage && level >= cd.meleeDamage.level ? cd.meleeDamage : null;
      if (smite) rest.push({ dice: smite.dice, bonus: 0, type: smite.type });
      if (smite) notes.push(`${smite.name}: +${smite.dice} ${smite.type}`);
      const style = [archery && 'Archery +2 to hit', dueling && 'Dueling +2 damage', gwf && twoHanded && 'Great Weapon Fighting: rerolls 1s and 2s', ...boost.notes].filter(Boolean);
      const rows = [{
        id: a.id, name: a.name, toHit, effects, disadvantage: always, ranged: !melee, range, critFrom: boost.critFrom,
        damage: [{ dice: first.dice, bonus: mod + b('damage') + (dueling ? 2 : 0) + boost.damage, type: first.type, ...boost.part, ...(gwf && twoHanded ? { rerollLow: true } : {}) }, ...rest],
        note: [...style, ...notes].join('. '),
      }];
      // Versatile: a second row for the two-handed damage (not while holding a shield).
      if (melee && w.versatile && !shieldOn) {
        rows.push({
          id: `${a.id}-2h`, name: `${a.name} (two hands)`, toHit, effects, disadvantage: always, range, critFrom: boost.critFrom,
          damage: [{ dice: w.versatile, bonus: mod + b('damage') + boost.damage, type: first.type, ...boost.part, ...(gwf ? { rerollLow: true } : {}) }, ...rest],
          note: [gwf && 'Great Weapon Fighting: rerolls 1s and 2s', ...boost.notes, `Versatile: ${w.versatile} with both hands`].filter(Boolean).join('. '),
        });
      }
      // Two-weapon fighting: the bonus-action attack adds no ability modifier to damage (unless it is
      // negative), except with the Two-Weapon Fighting style.
      if (melee && twoWeapons && w.props.includes('light')) {
        const twf = hasStyle('Two-Weapon Fighting');
        rows.push({
          id: `${a.id}-off`, name: `${a.name} (off-hand, bonus action)`, toHit, effects, disadvantage: always, range, critFrom: boost.critFrom,
          damage: [{ dice: first.dice, bonus: (twf ? mod : Math.min(0, mod)) + b('damage') + boost.damage, type: first.type, ...boost.part }, ...rest],
          note: (boost.notes.length ? `${boost.notes.join('. ')}. ` : '') + (twf ? 'Two-Weapon Fighting: ability modifier added to damage' : 'After attacking with another light weapon. No ability modifier to damage unless it is negative'),
        });
      }
      return rows;
    }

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
          // Monk unarmed strike: Martial Arts die by level, better of Str or Dex.
          const mod = Math.max(mods.str, mods.dex);
          const die = level >= 17 ? 'd10' : level >= 11 ? 'd8' : level >= 5 ? 'd6' : 'd4';
          return {
            id: a.id, name: a.name, toHit: mod + pb + b('toHit'), effects: attackEffects('finesse', true), note: 'Martial Arts',
            damage: [{ dice: `1${die}`, bonus: mod, type: 'bludgeoning' }],
          };
        }
        if (a.special === 'sneakAttack') {
          return {
            id: a.id, name: a.name, toHit: null, range: a.range, note: a.note,
            damage: [{ dice: `${Math.ceil(level / 2)}d6`, bonus: 0, type: 'same type as the weapon' }],
          };
        }
        const w = !a.special && a.damage && weaponOf(a);
        if (w) return weaponRows(a, w);
        // Not an SRD weapon: finesse uses the better of Str and Dex.
        const mod = a.ability === 'finesse' ? Math.max(mods.str, mods.dex) : mods[a.ability];
        const boost = boosts(a.id, usedAbility(a.ability) === 'str', !a.range);
        return {
          id: a.id,
          name: a.name,
          effects: attackEffects(a.ability, !a.range),
          critFrom: boost.critFrom,
          // Archery: +2 to hit with ranged weapons (attacks with a range are bows and crossbows).
          toHit: mod + (a.proficient === false ? 0 : pb) + b('toHit') + (a.range && hasStyle('Archery') ? 2 : 0) + boost.hit,
          // The ability modifier and item damage bonus go on the FIRST part only.
          damage: a.damage.map((p, i) => ({ dice: p.dice, bonus: i === 0 ? mod + b('damage') + boost.damage : 0, type: p.type, ...(i === 0 ? boost.part : {}) })),
          range: a.range,
          note: [...boost.notes, a.note].filter(Boolean).join('. '),
        };
      });
    if (sacred && equippedWeapons.length) {
      const held = attacks.find((a) => a.id === sacred);
      if (held) active.push({ id: 'sacred', name: 'Sacred Weapon', text: `${held.name}: +${Math.max(1, mods.cha)} to hit (added for you), counts as magical, sheds bright light.` });
    }
    // Extra damage you can add to one weapon hit per turn, rolled on its own like Sneak Attack.
    if (equippedWeapons.length) {
      const strike = sub && sub.strike ? atStep(sub.strike.steps) : 0;
      if (strike) attacks.push({ id: 'divine-strike', name: sub.strike.name, toHit: null, note: 'once on each of your turns, when a weapon attack hits', damage: [{ dice: `${strike}${sub.strike.die}`, bonus: 0, type: sub.strike.type }] });
      if (((choices.picked || {}).huntersPrey || []).includes('colossus-slayer')) {
        attacks.push({ id: 'colossus-slayer', name: 'Colossus Slayer', toHit: null, note: 'once per turn, when a weapon hits a creature below its hit point maximum', damage: [{ dice: '1d8', bonus: 0, type: 'same type as the weapon' }] });
      }
    }

    // Spellcasting. Slot totals, cantrips known, spells known and the prepared count come from
    // the class table at this level (js/data/classes.js); the saved character only keeps which
    // slots are used and which spells it has. Paladins and Rangers start casting at 2nd level.
    let spellcasting = null;
    const usedMap = raw.combat.resourcesUsed || {};
    /**
     * Spells with a limited number of casts: Mystic Arcanum and some invocations (once per long rest),
     * Signature Spells (once per short or long rest without a slot). The use is counted with the other
     * resources (combat.resourcesUsed), so rests bring it back and the Combat card lists it.
     */
    const limitOf = (x) => {
      if (!x.arcanum && !x.once && !x.signature) return null;
      const id = `spell-${x.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
      return { id, used: (usedMap[id] || 0) > 0, recharge: x.signature ? 'short' : 'long' };
    };
    const ct = cd && cd.casting;
    const castsNow = !!ct && level >= ct.from;
    // Racial cantrips (Tiefling: Thaumaturgy) are always known, even for classes that don't cast.
    const raceCantrips = (raceDef && raceDef.cantrips) || [];
    if (raw.spellcasting || castsNow || raceCantrips.length || choices.spells.length) {
      const sc = raw.spellcasting || {};
      const classCasts = castsNow || !!raw.spellcasting;
      const ability = castsNow ? ct.ability
        : (sc.ability || (raceSub && raceSub.spellAbility) || (raceDef && raceDef.spellAbility) || 'cha');
      const mod = mods[ability];
      const usedAt = (n) => ((sc.slots || []).find((x) => x.level === n) || {}).used || 0;
      // Flexible Casting (Sorcerer): slots made from sorcery points, up to 5th level, gone after a long rest.
      const extraAt = (n) => (cd.flexibleCasting && n <= 5 ? Math.max(0, Math.min(9, Math.floor(Number(((sc.slots || []).find((x) => x.level === n) || {}).extra) || 0))) : 0);
      const totalsWithExtra = (list) => {
        const all = cd.flexibleCasting ? [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => list.find((t) => t.level === n) || { level: n, total: 0 }) : list;
        return all.map((t) => ({ ...t, extra: extraAt(t.level), total: t.total + extraAt(t.level) })).filter((t) => t.total > 0);
      };
      const totals = castsNow ? WASD.slotTotals(raw.identity.className, level) : null;
      const slots = totals
        ? totalsWithExtra(totals).map((t) => ({ level: t.level, total: t.total, extra: t.extra, used: Math.min(t.total, usedAt(t.level)), pact: !!t.pact }))
        : (sc.slots || []);
      const i = Math.min(level, WASD.CLASS_MAX_LEVEL || 20) - 1;
      // The character's spells with their SRD details. Subclass spells that are always prepared
      // (Life Domain, Oath of Devotion) are added and don't count against the limits.
      const always = [];
      if (sub && sub.alwaysPrepared) Object.keys(sub.alwaysPrepared).forEach((l) => { if (level >= Number(l)) always.push(...sub.alwaysPrepared[l]); });
      choices.landSpells.forEach((n) => { if (!always.includes(n)) always.push(n); }); // Circle of the Land
      const racial = raceCantrips.filter((n) => !always.includes(n));
      // Spells from choices (bonus cantrips, Magical Secrets, invocations, Pact of the Chain).
      const granted = choices.spells.filter((g, k, all) => !always.includes(g.name) && !racial.includes(g.name) && all.findIndex((x) => x.name === g.name) === k);
      const grantedNames = granted.map((g) => g.name);
      const own = (sc.spells || []).filter((x) => !always.includes(x.name) && !racial.includes(x.name) && !grantedNames.includes(x.name));
      // Old Wizard saves have no "prepared" marks: treat every spell as prepared.
      const marks = own.some((x) => 'prepared' in x);
      const prepares = !!(ct && ct.spellbook);
      const spells = own.map((x) => {
        const d = spellData(x.name);
        const lvl = d ? d.level : (x.level || 0);
        return { name: x.name, level: lvl, prepared: lvl === 0 || !prepares || !marks || !!x.prepared, always: false, data: d };
      }).concat(always.map((n) => { const d = spellData(n); return { name: n, level: d ? d.level : 1, prepared: true, always: true, data: d }; }))
        .concat(racial.map((n) => ({ name: n, level: 0, prepared: true, always: true, source: raceDef.spellSource || split.race, data: spellData(n) })))
        .concat(granted.map((g) => {
          const d = spellData(g.name);
          return { name: g.name, level: d ? d.level : 0, prepared: true, always: true, source: g.source, atWill: !!g.atWill, once: !!g.once, ritual: !!g.ritual, counted: !!g.counted, arcanum: !!g.arcanum, data: d };
        }))
        // Spell Mastery and Signature Spells mark spells already in the spellbook.
        .map((x) => {
          const m = (choices.marks || {})[x.name];
          if (!m) return x;
          return m.mark === 'signature' ? { ...x, prepared: true, signature: true, source: m.source } : { ...x, mastery: true, source: m.source };
        })
        .map((x) => ({ ...x, limit: limitOf(x) }))
        .sort((x, y) => x.level - y.level || x.name.localeCompare(y.name));
      spellcasting = {
        classCasts,  // false: only racial spells (a Tiefling Fighter), so there is nothing to choose
        ability: abilityName(ability),
        abilityKey: ability,
        saveDC: 8 + pb + mod,
        attackBonus: pb + mod,
        attackEffects: rollEffects(sources, 'attack', ability),
        slots,
        spells,
        cantripsChosen: spells.filter((x) => !x.always && x.level === 0).length,
        // Magical Secrets spells count as bard spells known (Additional Magical Secrets don't).
        spellsChosen: spells.filter((x) => (!x.always || x.counted) && x.level > 0).length,
        countedGranted: spells.filter((x) => x.counted && x.level > 0).length,
        // Agonizing Blast: + Charisma modifier to each eldritch blast beam's damage.
        spellBonus: choices.agonizing ? { 'Eldritch Blast': { bonus: mods.cha, from: 'Agonizing Blast' } } : {},
        // Signature Spells (Wizard 20) are always prepared and don't count.
        preparedCount: spells.filter((x) => !x.always && !x.signature && x.level > 0 && x.prepared).length,
        maxSpellLevel: slots.reduce((m, x) => (x.total - (x.extra || 0) > 0 ? Math.max(m, x.level) : m), 0),
        type: ct ? ct.type : null,                                    // 'full' | 'half' | 'pact'
        cantripsKnown: ct && ct.cantrips ? ct.cantrips[i] : null,
        spellsKnown: ct && ct.known ? ct.known[i] : null,             // Bard, Ranger, Sorcerer, Warlock
        preparedMax: ct && ct.prepared                                // Cleric, Druid, Paladin, Wizard
          ? Math.max(1, mod + (ct.prepared === 'halfLevel' ? Math.floor(level / 2) : level)) : null,
        spellbook: !!(ct && ct.spellbook),
        maxSlotLevel: maxSpell,
        concentrating: sc.concentrating || null,  // name of the spell being concentrated on
      };
    }

    // Limited-use features (Rage, Ki points, Second Wind, Breath Weapon...): from the class,
    // subclass and race data, with the maximum at this level and the uses left.
    const resDefs = [...((cd && cd.resources) || []), ...((sub && sub.resources) || []), ...((raceDef && raceDef.resources) || [])];
    const resources = resDefs.filter((d) => level >= (d.from || 1)).map((d) => {
      let max;
      // A null in a table means unlimited (Rage at Barbarian 20, Wild Shape at Druid 20).
      if (d.table && d.table[Math.min(level, d.table.length) - 1] === null) {
        return { id: d.id, name: d.name, max: 0, used: 0, left: 0, unlimited: true, pool: false, unit: '', recharge: 'long', note: d.note || '' };
      }
      if (d.table) max = d.table[Math.min(level, d.table.length) - 1] || 0;
      else if (d.perLevel) max = d.perLevel * level;
      else if (d.levelPool) max = level;
      else if (d.ability) max = Math.max(d.min || 1, mods[d.ability] + (d.plus || 0));
      else max = d.uses || 1;
      const used = Math.max(0, Math.min(max, usedMap[d.id] || 0));
      const recharge = d.recharge === 'short' || (d.shortFrom && level >= d.shortFrom) ? 'short' : 'long';
      return { id: d.id, name: d.name, max, used, left: max - used, pool: !!d.pool, unit: d.unit || '', recharge,
        shortRegain: d.shortRegain && level >= d.shortRegain.level ? d.shortRegain.amount : 0,
        note: d.dieFrom && cd.track[d.dieFrom] ? `Your die: ${cd.track[d.dieFrom][level - 1]}.` : d.note || '' };
    }).filter((x) => x.max > 0 || x.unlimited)
      .concat(((spellcasting || {}).spells || []).filter((x) => x.limit).map((x) => ({
        id: x.limit.id, name: `${x.name} (${x.source})`, max: 1, used: x.limit.used ? 1 : 0, left: x.limit.used ? 0 : 1,
        pool: false, unit: '', recharge: x.limit.recharge, spell: true,
        note: x.once ? 'Cast it from the Spellcasting card (uses a spell slot).' : 'Cast it from the Spellcasting card (no spell slot).',
      })));
    // Class speed bonuses: Barbarian Fast Movement (no heavy armor), Monk Unarmored Movement (no armor, no shield).
    const sb = cd && cd.speedBonus;
    let classSpeed = 0;
    if (sb) {
      if ((sb.needs === 'noArmor' && !armorItem && !shieldOn) || (sb.needs === 'noHeavyArmor' && !heavyArmor)) {
        classSpeed = sb.values[Math.min(level, sb.values.length) - 1] || 0;
      }
    }
    const speed = speedRule(raw.combat.speed + b('speed') + classSpeed + armorSpeed + load.speed, conditions, exhaustion);
    const hitDiceUsed = Math.max(0, Math.min(level, raw.combat.hitDiceUsed || 0));
    const ds = raw.combat.deathSaves || {};

    // Class table numbers at this level (e.g. Rages 3, Ki points 5), and the subclass's critical range.
    const classTrack = cd && cd.track
      ? Object.keys(cd.track).map((label) => ({ label, value: cd.track[label][level - 1] })).filter((t) => t.value !== undefined)
      : [];
    // Champion: 19-20 from 3rd level (Improved Critical), 18-20 from 15th (Superior Critical).
    const critSteps = sub && sub.critOn ? [].concat(sub.critOn) : [];
    const critOn = critSteps.filter((x) => level >= x.level).reduce((m, x) => Math.min(m, x.roll), 20);

    return {
      identity: { ...raw.identity, race: split.race, subrace: split.subrace, raceLabel: split.subrace || split.race },
      proficiencyBonus: pb,
      classTrack, // [{ label, value }]; value null = not yet
      supremeHealing: !!(sub && sub.maxHealDice && level >= sub.maxHealDice), // Life Domain 17
      combat: {
        armorClass,
        armorNotes,          // Strength requirement, Stealth disadvantage, missing proficiency
        stealthDisadvantage, // name of the armor that gives it, or ''
        armorName: shieldOn ? (armorItem ? `${armorItem.name} and shield` : 'Shield') : (armorItem ? armorItem.name : 'No armor'),
        hp: { ...raw.combat.hp },
        initiative: mods.dex + half('dex'), // initiative is a Dexterity check
        // Feral Instinct (Barbarian 7): advantage on initiative.
        initiativeEffects: (() => { const e = rollEffects(sources, 'check', 'dex'); return cd && cd.feralInstinct && level >= cd.feralInstinct ? { ...e, adv: [...e.adv, 'Feral Instinct'] } : e; })(),
        deathSaveEffects: rollEffects(sources, 'save', 'death'),
        rollSources: sources, // what changes your d20 rolls now: [{ name, text, ... }]
        speed: speed.speed,
        speedNote: speed.note,
        hitDice: `${level}d${raw.combat.hitDie}`,
        hitDie: raw.combat.hitDie,
        hitDiceLeft: level - hitDiceUsed,
        deathSaves: { successes: ds.successes || 0, failures: ds.failures || 0 },
        conditions,
        exhaustion,
        active,      // powers switched on: [{ id, name, text }]
        raging,
        critOn, // a d20 roll to hit of this or higher is a critical hit
        inspiration: !!raw.combat.inspiration, // the DM's Inspiration (you have it or you don't)
        resources, // [{ id, name, max, used, left, pool, unit, recharge: 'short'|'long', note }]
        attacks,
      },
      abilities,
      skills,
      passivePerception: 10 + perception.bonus,
      spellcasting,
      equipment: {
        items,
        load,   // optional weight rule (see the Armor Class section)
        coins: raw.equipment.coins,
        bonus, // totals from equipped items, e.g. { ac: 1, speed: 5 }
        weaponNames: equipped.filter((i) => i.kind === 'weapon').map((i) => i.name),
      },
      // The background's feature is listed with the class and race features.
      features: bgDef ? [...raw.features, { ...bgDef.feature, source: `${raw.identity.background} background` }] : raw.features,
      languages: uniq([...fixedLanguages, ...choices.languages]),
      tools: uniq([...fixedTools, ...choices.tools]),
      // { allowed, options, chosen: [{ name, summary, applied }] } or null for classes without one (yet).
      // [{ id, name, type, allowed, picks: [{ id, name, summary }], left, options, summary }]
      choices: choices.groups,
      fightingStyle: fsAllowed ? {
        allowed: fsAllowed,
        options: fsDef.options,
        chosen: fsChosen.map((n) => ({ name: n, summary: WASD.FIGHTING_STYLES[n].summary, applied: !!WASD.FIGHTING_STYLES[n].applied })),
      } : null,
      feats: raw.feats || [],
      traits: raw.traits,
      backstory: raw.backstory,
    };
  }

  WASD.rules = {
    ABILITIES,
    CONDITIONS,
    EXHAUSTION,
    SKILLS,
    STAT_LABELS,
    abilityMod,
    proficiencyBonus,
    abilityName,
    formatModifier,
    formatPart,
    formatDamage,
    derive,
    spellData,
  };
})(window.WASD);
