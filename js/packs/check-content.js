/*
 * check-content.js: checking a content pack's spells, feats, backgrounds, items, races, subraces, conditions and
 * option lists.
 */
(function (WASD) {
  'use strict';

  const { MAX, SRD_LISTS, ADDABLE_LISTS, PACTS, CASTS, SCHOOLS, DAMAGE, ARMOR, WEAPONS, ABILITIES, DIE_SIZES, SKILLS, STATS, ITEM_KINDS, FEAT_PICKS,
    BACKGROUND_PICKS, RACE_PICKS, own, same, fail, isObject, listOf, text, nameOf, int, oneOf, diceOf, powersOf, speedsOf, byLevel, known, namesOf,
    usesList, modifiersOf, picksOf, listPicksOf, filled } = WASD.packParts;

  function cleanRoll(r, name) {
    if (r === undefined || r === null) return null;
    if (!isObject(r)) fail(`${name}: the rolls can’t be read.`);
    const out = {};
    const bonus = (x) => (x.bonus ? { bonus: int(x.bonus, 1, 200, `${name}: the bonus`) } : {});
    if (r.attack) out.attack = oneOf(r.attack, ['melee', 'ranged'], `${name}: the attack`);
    if (r.save) out.save = oneOf(r.save, ABILITIES, `${name}: the saving throw`);
    const damage = listOf(r.damage, `${name}: damage`, 5).map((p) => {
      if (!isObject(p)) fail(`${name}: the damage can’t be read.`);
      return { dice: diceOf(p.dice, `${name}: the damage dice`), type: oneOf(p.type, DAMAGE, `${name}: the damage type`), ...bonus(p), ...(p.addMod ? { addMod: true } : {}) };
    });
    if (damage.length) out.damage = damage;
    if (r.heal) out.heal = { dice: diceOf(r.heal.dice, `${name}: the healing dice`), ...bonus(r.heal), ...(r.heal.addMod ? { addMod: true } : {}) };
    if (r.upcast) {
      out.upcast = diceOf(r.upcast, `${name}: the extra dice for a higher slot`);
      const base = damage[0] || out.heal;
      if (!base) fail(`${name}: extra dice for a higher slot need damage or healing dice.`);
      // The cast code adds dice to the first roll, so they have to be the same size.
      [damage[0], out.heal].filter(Boolean).forEach((x) => { if (x.dice.split('d')[1] !== out.upcast.split('d')[1]) fail(`${name}: the extra dice for a higher slot have to be d${x.dice.split('d')[1]}s, like the spell’s own dice.`); });
      if (r.upcastEvery) out.upcastEvery = int(r.upcastEvery, 1, 4, `${name}: slot levels for each extra die`);
    }
    if (r.cantripScale) out.cantripScale = true;
    if (r.note) out.note = text(r.note, `${name}: the roll note`, 500);
    return Object.keys(out).length ? out : null;
  }

  function cleanSpell(s, label) {
    if (!isObject(s)) fail(`${label || 'A spell'} can’t be read.`);
    const name = nameOf(s.name, label ? `${label}: the name` : 'The name');
    // A class the app doesn't know is kept as text: nobody can pick the spell for it, and nothing breaks.
    const classes = listOf(s.classes, `${name}: classes`, 30).map((x) => nameOf(x, `${name}: a class name`));
    if (!classes.length) fail(`${name}: choose at least one class.`);
    const paragraphs = (typeof s.text === 'string' ? s.text.split(/\n\s*\n/) : listOf(s.text, `${name}: the text`, 60)).map((p) => text(p, `${name}: the text`, MAX.text));
    if (!paragraphs.length) fail(`${name}: the text is missing.`);
    const roll = cleanRoll(s.roll, name);
    const higher = text(s.higher, `${name}: At Higher Levels`, 2000, true);
    return {
      name, level: int(s.level, 0, 9, `${name}: the spell level`), school: oneOf(s.school, SCHOOLS, `${name}: the school`), ritual: !!s.ritual,
      castingTime: text(s.castingTime, `${name}: the casting time`, MAX.line), range: text(s.range, `${name}: the range`, MAX.line),
      components: text(s.components, `${name}: the components`, 400), duration: text(s.duration, `${name}: the duration`, MAX.line),
      concentration: !!s.concentration, classes, text: paragraphs, ...(higher ? { higher } : {}), ...(roll ? { roll } : {}),
    };
  }

  /** A feat's medium armor rule: { maxDex: 3 } (Dexterity added to AC, instead of 2), { stealth: true } (no disadvantage). */
  function mediumArmorOf(v, name) {
    if (v === undefined || v === null || v === false) return null;
    if (!isObject(v)) fail(`${name}: the medium armor rule can’t be read.`);
    const out = {};
    if (v.maxDex !== undefined && v.maxDex !== null && v.maxDex !== '') out.maxDex = int(v.maxDex, 3, 5, `${name}: the Dexterity added to AC in medium armor`);
    if (v.stealth) out.stealth = true;
    return Object.keys(out).length ? out : null;
  }
  /** A feat's trade of to hit for damage: { weapons: 'heavy' (melee attacks with heavy weapons) | 'ranged', hit: -5, damage: 10 }. */
  function powerAttackOf(v, name) {
    if (!isObject(v)) fail(`${name}: the trade of to hit for damage can’t be read.`);
    return {
      weapons: oneOf(v.weapons, ['heavy', 'ranged'], `${name}: the weapons for the trade of to hit for damage`),
      hit: int(v.hit, -10, -1, `${name}: the to hit penalty`), damage: int(v.damage, 1, 20, `${name}: the damage bonus`),
    };
  }
  /**
   * What a feat's spells cost: [{ spell, counter, cost, perLevel, to }]. The spell and the counter are the feat's own.
   * cost 0: at will. perLevel: that many more for each level above the spell's own, up to level `to`.
   */
  function spellCostsOf(v, name, spells, resources) {
    const list = listOf(v, `${name}: what its spells cost`, 20).map((x) => {
      if (!isObject(x)) fail(`${name}: what a spell costs can’t be read.`);
      const said = nameOf(x.spell, `${name}: the spell that has a cost`);
      const spell = spells.find((n) => same(n, said));
      if (!spell) fail(`${name}: ${said} has a cost, but the feat doesn’t give that spell.`);
      const cost = int(x.cost, 0, 99, `${name}: what ${spell} costs`);
      if (!cost) return { spell, cost };
      const counter = resources.find((r) => same(r.name, x.counter || ''));
      if (!counter) fail(`${name}: ${spell} needs the name of the limited use it spends, one this feat has.`);
      return { spell, counter: counter.name, cost, ...(x.perLevel ? { perLevel: int(x.perLevel, 1, 20, `${name}: what each higher level of ${spell} costs`), to: int(x.to, 1, 9, `${name}: the highest level ${spell} can be cast at`) } : {}) };
    });
    if (list.some((x, i) => list.findIndex((y) => y.spell === x.spell) !== i)) fail(`${name}: a spell has two costs.`);
    return list;
  }

  /** Forms a feat lets you change into (js/play/transform.js). */
  function formsOf(v, name) {
    const list = listOf(v, `${name}: forms`, 10).map((x) => {
      if (!isObject(x)) fail(`${name}: a form can’t be read.`);
      const n = nameOf(x.name, `${name}: the name of a form`);
      const beast = x.beast ? WASD.BEASTS.find((b) => same(b.name, x.beast)) : null;
      if (x.beast && !beast) fail(`${n}: there is no beast called “${String(x.beast).slice(0, 40)}” in the free rules.`);
      const attacks = listOf(x.attacks, `${n}: natural weapons`, 6).map((a) => {
        if (!isObject(a)) fail(`${n}: a natural weapon can’t be read.`);
        const w = nameOf(a.name, `${n}: the name of a natural weapon`);
        const ability = known(a.ability ? [].concat(a.ability) : [], ABILITIES, `${w}: the ability`);
        if (!ability.length) fail(`${w}: choose the ability it uses.`);
        return filled({ name: w, ability, dice: diceOf(a.dice, `${w}: the damage dice`), type: oneOf(a.type, DAMAGE, `${w}: the damage type`), ranged: !!a.ranged, range: text(a.range, `${w}: the range`, 40, true), note: text(a.note, `${w}: the note`, 200, true) });
      });
      if (attacks.some((a, i) => attacks.findIndex((y) => same(y.name, a.name)) !== i)) fail(`${n}: two natural weapons have the same name.`);
      return filled({
        name: n, text: text(x.text, `${n}: the text`, MAX.text, true), beast: beast ? beast.name : '', modifiers: modifiersOf(x.modifiers, n), ac: x.ac ? int(x.ac, 1, 30, `${n}: the Armor Class`) : null,
        speeds: speedsOf(x.speeds, n, null), attacks, noSpells: !!x.noSpells, regain: x.regain ? int(x.regain, 1, 50, `${n}: the hit points it gives back`) : null, exhaustion: x.exhaustion ? int(x.exhaustion, 1, 5, `${n}: the levels of exhaustion`) : null,
      });
    });
    const twice = list.find((x, i) => list.findIndex((y) => same(y.name, x.name)) !== i);
    if (twice) fail(`${name}: two forms are called ${twice.name}.`);
    return list;
  }
  function cleanFeat(s, label) {
    if (!isObject(s)) fail(`${label || 'A feat'} can’t be read.`);
    const name = nameOf(s.name, label ? `${label}: the name` : 'The name');
    const needs = {};
    if (s.prerequisite !== undefined && !isObject(s.prerequisite)) fail(`${name}: the prerequisite can’t be read.`);
    Object.keys(s.prerequisite || {}).forEach((k) => { needs[oneOf(k, ABILITIES, `${name}: the prerequisite`)] = int(s.prerequisite[k], 1, 30, `${name}: the prerequisite`); });
    let raise = null;
    if (s.raise) {
      const from = known(s.raise.from, ABILITIES, `${name}: the ability score`);
      if (!from.length) fail(`${name}: choose which ability score goes up.`);
      raise = { from, by: int(s.raise.by, 1, 2, `${name}: the ability score increase`), ...(s.raise.save ? { save: true } : {}) };
    }
    const spells = namesOf(s.spells, `${name}: a spell name`);
    const pick = picksOf(s.pick, FEAT_PICKS, name);
    const casts = spells.length || pick.cantrips || pick.spells;
    // addsTo: the name of a counter from another source (a subclass's Superiority Dice) these uses join, when the character has it.
    const resources = usesList(s.resources, name, (r, n) => (r.addsTo ? { addsTo: nameOf(r.addsTo, `${n}: the counter it adds to`) } : {}));
    return filled({
      name, summary: text(s.summary, `${name}: the text`, MAX.text), prerequisite: needs, prerequisiteAny: !!s.prerequisiteAny && Object.keys(needs).length > 1,
      prerequisiteCasts: !!s.prerequisiteCasts, prerequisiteClassCasting: !!s.prerequisiteClassCasting, prerequisiteArmor: s.prerequisiteArmor ? oneOf(s.prerequisiteArmor, ['light', 'medium', 'heavy'], `${name}: the armor it needs`) : '',
      prerequisiteRace: namesOf(s.prerequisiteRace, `${name}: a race it needs`, 6),             // a race or subrace name, any one
      prerequisiteSize: s.prerequisiteSize ? oneOf(s.prerequisiteSize, ['small'], `${name}: the size it needs`) : '',   // or a Small race
      prerequisiteLevel: s.prerequisiteLevel ? int(s.prerequisiteLevel, 1, 20, `${name}: the level it needs`) : null, prerequisiteFeats: namesOf(s.prerequisiteFeats, `${name}: a feat it needs`, 6),
      pair: s.pair ? nameOf(s.pair, `${name}: the group it can be paired in`) : '',
      prerequisiteText: text(s.prerequisiteText, `${name}: the prerequisite`, MAX.line, true), repeatable: !!s.repeatable,
      raise, modifiers: modifiersOf(s.modifiers, name), speeds: speedsOf(s.speeds, name, null), armorProf: known(s.armorProf, ARMOR, `${name}: armor`), weaponProf: known(s.weaponProf, WEAPONS, `${name}: weapons`),
      skills: known(s.skills, SKILLS, `${name}: skills`), saves: known(s.saves, ABILITIES, `${name}: saving throws`),
      tools: namesOf(s.tools, `${name}: a tool`), languages: namesOf(s.languages, `${name}: a language`), pick,
      resources,
      mediumArmor: mediumArmorOf(s.mediumArmor, name),
      unarmedDie: s.unarmedDie ? oneOf(s.unarmedDie, ['d4', 'd6', 'd8', 'd10'], `${name}: the unarmed strike die`) : '', unarmedDex: !!s.unarmedDie && !!s.unarmedDex, forms: formsOf(s.forms, name),
      powerAttack: s.powerAttack ? powerAttackOf(s.powerAttack, name) : null,
      spells, spellAbility: casts ? oneOf(s.spellAbility, ABILITIES, `${name}: the spellcasting ability`) : '', spellSlots: !!casts && !!s.spellSlots,
      spellCosts: spellCostsOf(s.spellCosts, name, spells, resources),
      powers: powersOf(s.powers, name, 1).map(({ level, ...p }) => p),
      // Any class name: a pack class's list works once its pack is on (the Content packs page says when it isn't).
      spellClass: (pick.cantrips || pick.spells) && s.spellClass ? nameOf(s.spellClass, `${name}: the class list for the spells`) : '',
      cantripsAttack: !!pick.cantrips && !!s.cantripsAttack,
      listPicks: listPicksOf(s.listPicks, name, null),
    });
  }

  function cleanBackground(s, label) {
    if (!isObject(s)) fail(`${label || 'A background'} can’t be read.`);
    const name = nameOf(s.name, label ? `${label}: the name` : 'The name');
    if (s.feature && !isObject(s.feature)) fail(`${name}: the feature can’t be read.`);
    const tables = {};
    ['personality', 'ideal', 'bond', 'flaw'].forEach((k) => {
      const list = listOf((isObject(s.characteristics) ? s.characteristics : {})[k], `${name}: the ${k} table`, 20).map((x) => text(x, `${name}: the ${k} table`, 500));
      if (list.length) tables[k] = list;
    });
    const pick = picksOf(s.pick, BACKGROUND_PICKS, name);
    const skills = known(s.skills, SKILLS, `${name}: skills`);
    const skillsFrom = pick.skills ? known(s.skillsFrom, SKILLS, `${name}: the skills to choose from`) : [];
    if (skillsFrom.length && skillsFrom.filter((n) => !skills.includes(n)).length < pick.skills) fail(`${name}: give at least ${pick.skills} ${pick.skills === 1 ? 'skill' : 'skills'} to choose from.`);
    return filled({
      name, blurb: text(s.blurb, `${name}: the description`, 300, true), skills,
      tools: namesOf(s.tools, `${name}: a tool`), languages: namesOf(s.languages, `${name}: a language`), pick, skillsFrom,
      feature: s.feature ? { name: nameOf(s.feature.name, `${name}: the feature’s name`), summary: text(s.feature.summary, `${name}: the feature’s text`, MAX.text) } : null,
      equipment: namesOf(s.equipment, `${name}: an item`, 40),
      consumables: listOf(s.consumables, `${name}: items`, 40).map((x) => {
        if (!isObject(x)) fail(`${name}: an item can’t be read.`);
        return { name: nameOf(x.name, `${name}: an item`), qty: int(x.qty, 1, 999, `${name}: how many`) };
      }),
      gold: s.gold ? int(s.gold, 0, 10000, `${name}: the gold`) : 0, characteristics: tables,
    });
  }

  function cleanWeapon(w, name) {
    if (!isObject(w)) fail(`${name}: the weapon’s numbers can’t be read.`);
    const props = known(w.props, Object.keys(WASD.WEAPON_PROPS).filter((p) => p !== 'special'), `${name}: the properties`);
    const far = w.kind === 'ranged' || props.includes('thrown');
    if (far && !/^\d{1,4}(\/\d{1,4})?$/.test(w.range || '')) fail(`${name}: the range should look like 20/60.`);
    return {
      cat: oneOf(w.cat, WEAPONS, `${name}: the category`), kind: oneOf(w.kind, ['melee', 'ranged'], `${name}: melee or ranged`),
      dice: diceOf(w.dice, `${name}: the damage dice`), type: oneOf(w.type, DAMAGE, `${name}: the damage type`), props,
      ...(far ? { range: w.range } : {}), ...(props.includes('versatile') ? { versatile: diceOf(w.versatile, `${name}: the two-handed damage`) } : {}),
    };
  }
  function cleanArmor(a, name) {
    if (!isObject(a)) fail(`${name}: the armor’s numbers can’t be read.`);
    const cat = oneOf(a.cat, ['light', 'medium', 'heavy'], `${name}: the kind of armor`);
    return { cat, base: int(a.base, 10, 25, `${name}: the Armor Class`), maxDex: { light: null, medium: 2, heavy: 0 }[cat], ...(a.str ? { str: int(a.str, 1, 30, `${name}: the Strength needed`) } : {}), ...(a.stealth ? { stealth: true } : {}) };
  }
  function cleanItem(s, label) {
    if (!isObject(s)) fail(`${label || 'An item'} can’t be read.`);
    const name = nameOf(s.name, label ? `${label}: the name` : 'The name');
    const kind = oneOf(s.kind, ITEM_KINDS, `${name}: the kind of item`);
    const table = kind === 'weapon' ? WASD.WEAPONS : kind === 'armor' ? WASD.ARMOR.filter((a) => a.cat !== 'shield') : null;
    const out = { name, kind };
    if (table && s.stats) out.stats = (kind === 'weapon' ? cleanWeapon : cleanArmor)(s.stats, name);
    else if (table && s.bases !== undefined && s.bases !== null) {
      // Any of these (or 'any'): the player picks one when the item is added to a character (js/play/item-dialogs.js).
      out.bases = s.bases === 'any' ? 'any' : known(s.bases, table.map((x) => x.id), `${name}: a ${kind} it can be`);
      if (out.bases !== 'any' && out.bases.length < 2) fail(`${name}: give two or more ${kind === 'weapon' ? 'weapons' : 'kinds of armor'} it can be, or any.`);
    } else if (table) out.base = oneOf(s.base, table.map((x) => x.id), `${name}: the ${kind} it is based on`);
    const { weight } = s;
    if (weight !== undefined && !(Number.isFinite(weight) && weight >= 0 && weight <= 9999)) fail(`${name}: the weight should be a number from 0 to 9999.`);
    if (s.charges && !isObject(s.charges)) fail(`${name}: the charges can’t be read.`);
    Object.assign(out, filled({
      text: text(s.text, `${name}: the description`, MAX.text, true),
      modifiers: kind === 'gear' ? [] : modifiersOf(s.modifiers, name), // only what you equip can change your numbers
      extra: kind === 'weapon' ? listOf(s.extra, `${name}: extra damage`, 3).map((d) => {
        if (!isObject(d)) fail(`${name}: the extra damage can’t be read.`);
        return { dice: diceOf(d.dice, `${name}: the extra damage`), type: oneOf(d.type, DAMAGE, `${name}: the extra damage type`) };
      }) : [],
      attunement: !!s.attunement, consumable: kind === 'gear' && !!s.consumable,
      charges: s.charges ? { max: int(s.charges.max, 1, 99, `${name}: the charges`), recharge: oneOf(s.charges.recharge, ['long', 'short', 'none'], `${name}: when charges come back`) } : null,
    }));
    if (weight !== undefined) out.weight = weight;
    return out;
  }

  /** What a race and a subrace can both have. */
  function racePart(s, name) {
    if (s.bonuses !== undefined && !isObject(s.bonuses)) fail(`${name}: the ability score increases can’t be read.`);
    const bonuses = {};
    Object.keys(s.bonuses || {}).forEach((k) => {
      const v = int(s.bonuses[oneOf(k, ABILITIES, `${name}: an ability score increase`)], -4, 4, `${name}: the ${WASD.rules.abilityName(k)} increase`);
      if (v) bonuses[k] = v;
    });
    const modifiers = modifiersOf(s.modifiers, name);
    const score = modifiers.find((m) => ABILITIES.includes(m.stat));
    if (score) fail(`${name}: put the ${WASD.rules.abilityName(score.stat)} change in the ability score increases, not in the bonuses.`);
    if (s.unarmored && !isObject(s.unarmored)) fail(`${name}: the natural armor can’t be read.`);
    const features = listOf(s.features, `${name}: traits`, 30).map((x) => {
      if (!isObject(x)) fail(`${name}: a trait can’t be read.`);
      const n = nameOf(x.name, `${name}: a trait name`);
      return { name: n, summary: text(x.summary, `${name}: the text of ${n}`, MAX.text) };
    });
    const pick = picksOf(s.pick, RACE_PICKS, name);
    const cantrips = namesOf(s.cantrips, `${name}: a cantrip`, 10);
    const spellsAt = byLevel(s.spellsAt, 1, `${name}: spells`, (x, where) => nameOf(x, `${where}: a spell name`), 'character level');
    const casts = cantrips.length || Object.keys(spellsAt).length || pick.cantrips;
    return {
      blurb: text(s.blurb, `${name}: the description`, 300, true), bonuses, modifiers,
      skills: known(s.skills, SKILLS, `${name}: skills`), languages: namesOf(s.languages, `${name}: a language`), tools: namesOf(s.tools, `${name}: a tool`),
      armorProf: known(s.armorProf, ARMOR, `${name}: armor`), weaponProf: known(s.weaponProf, [...WEAPONS, ...WASD.WEAPONS.map((w) => w.id)], `${name}: weapons`),
      pick, cantripClass: pick.cantrips && s.cantripClass ? oneOf(s.cantripClass, Object.keys(WASD.classData), `${name}: the class list for cantrips`) : '',
      heavyArmorNoSlow: !!s.heavyArmorNoSlow, feat: !!s.feat,
      unarmored: s.unarmored ? { base: int(s.unarmored.base, 10, 20, `${name}: the natural armor’s Armor Class`), dex: !!s.unarmored.dex } : null,
      features, resources: usesList(s.resources, name, (r, n) => (r.from ? { from: int(r.from, 1, 20, `${n}: the level`) } : {})),
      // One ability, or two or three for the player to choose from (a choice group, raceAbility-<race>).
      cantrips, spellsAt, spellAbility: !casts ? '' : Array.isArray(s.spellAbility) ? (() => { const l = known(s.spellAbility, ABILITIES, `${name}: a spellcasting ability to choose from`); if (l.length < 2) fail(`${name}: give two or three spellcasting abilities to choose from, or one.`); return l; })()
        : oneOf(s.spellAbility, ABILITIES, `${name}: the spellcasting ability`),
      listPicks: listPicksOf(s.listPicks, name, 1),
      speeds: speedsOf(s.speeds, name, 1),
      // The skills to pick from (none: any), on the Race step of New character.
      skillsFrom: pick.skills ? known(s.skillsFrom, SKILLS, `${name}: the skills to choose from`) : [],
    };
  }
  function cleanRace(s, label) {
    if (!isObject(s)) fail(`${label || 'A race'} can’t be read.`);
    const name = nameOf(s.name, label ? `${label}: the name` : 'The name');
    const part = racePart(s, name);
    let picks = null;
    if (s.abilityPicks) {
      if (!isObject(s.abilityPicks)) fail(`${name}: the ability scores the player chooses can’t be read.`);
      // spread: +2 to one score and +1 to another, or +1 to three (the player chooses which way).
      if (s.abilityPicks.spread) picks = { spread: true };
      else picks = { count: int(s.abilityPicks.count, 1, 6, `${name}: how many ability scores the player chooses`), by: int(s.abilityPicks.by, 1, 2, `${name}: how much they go up`), ...(s.abilityPicks.others ? { others: true } : {}) };
      if (picks.others && picks.count && picks.count > 6 - Object.keys(part.bonuses).length) fail(`${name}: there aren’t ${picks.count} other ability scores to choose.`);
    }
    return filled({ name, size: s.size === undefined || s.size === 'medium' ? '' : oneOf(s.size, ['medium', 'small'], `${name}: the size`), speed: int(s.speed, 5, 120, `${name}: the speed`), abilityPicks: picks, ...part });
  }
  function cleanSubrace(s, label) {
    if (!isObject(s)) fail(`${label || 'A subrace'} can’t be read.`);
    const name = nameOf(s.name, label ? `${label}: the name` : 'The name');
    const race = nameOf(s.race, `${name}: the race`);
    const part = racePart(s, name);
    return filled({ race, name, speed: s.speed ? int(s.speed, 5, 120, `${name}: the speed`) : undefined, ...part });
  }

  // ---------- Conditions: the player's own, next to the free rules' (CONDITION in docs/content-pack-format.md) ----------

  const ROLL_EFFECT = ['adv', 'dis'];
  /** What a condition (or one level of it) does: rolls, speed and bonuses. */
  function conditionEffects(x, name) {
    const out = {};
    if (x.attack) out.attack = oneOf(x.attack, ROLL_EFFECT, `${name}: attack rolls (adv or dis)`);
    if (x.check) out.check = oneOf(x.check, ROLL_EFFECT, `${name}: ability checks (adv or dis)`);
    ['saveAdv', 'saveDis', 'saveFail'].forEach((k) => {
      const list = known(x[k], ABILITIES, `${name}: saving throws`);
      if (list.length) out[k] = list;
    });
    if (x.speed !== undefined && x.speed !== null && x.speed !== '') {
      out.speed = x.speed === 'zero' || x.speed === 'half' ? x.speed : int(x.speed, 5, 120, `${name}: feet less speed (or zero or half)`);
    }
    const modifiers = listOf(x.modifiers, `${name}: bonuses`, 6).map((m) => {
      if (!isObject(m)) fail(`${name}: a bonus can’t be read.`);
      const stat = oneOf(m.stat, STATS.filter((k) => !ABILITIES.includes(k)), `${name}: a bonus`);
      const most = stat === 'speed' || stat === 'hp' ? 200 : 20;
      const value = int(m.value, -most, most, `${name}: ${WASD.rules.STAT_LABELS[stat]}`);
      if (!value) fail(`${name}: ${WASD.rules.STAT_LABELS[stat]} should be more or less than 0.`);
      return { stat, value };
    });
    if (modifiers.length) out.modifiers = modifiers;
    return out;
  }
  function cleanCondition(s, label) {
    if (!isObject(s)) fail(`${label || 'A condition'} can’t be read.`);
    const name = nameOf(s.name, label ? `${label}: the name` : 'The name');
    if ((WASD.rules.CONDITIONS || []).some((c) => same(c.name, name)) || same(name, 'Exhaustion')) fail(`${name}: the free rules already have this condition. Choose another name.`);
    const out = { name, summary: text(s.summary, `${name}: what it does`, MAX.text), ...conditionEffects(s, name) };
    // Levels after the first, like exhaustion: each adds its effects to the ones before (level 2 is the first in the list).
    const levels = listOf(s.levels, `${name}: levels`, 9).map((x, i) => {
      if (!isObject(x)) fail(`${name}: level ${i + 2} can’t be read.`);
      return filled({ summary: text(x.summary, `${name}: what level ${i + 2} does`, MAX.line, true), ...conditionEffects(x, `${name} level ${i + 2}`) });
    });
    if (levels.length) out.levels = levels;
    if (s.duration !== undefined && s.duration !== null) {
      if (!isObject(s.duration)) fail(`${name}: how long it lasts can’t be read.`);
      out.duration = { amount: int(s.duration.amount, 1, 600, `${name}: how long it lasts`), unit: oneOf(s.duration.unit, ['rounds', 'minutes', 'hours'], `${name}: rounds, minutes or hours`) };
    }
    if (s.ends) out.ends = oneOf(s.ends, ['short', 'long'], `${name}: the rest that ends it (short or long)`);
    return out;
  }

  function cleanList(s, label) {
    if (!isObject(s)) fail(`${label || 'An option list'} can’t be read.`);
    const name = nameOf(s.name, label ? `${label}: the name` : 'The name');
    if (Object.keys(SRD_LISTS).some((n) => same(n, name)) || Object.keys(ADDABLE_LISTS).some((n) => same(n, name))) fail(`${name}: the free rules already have this list. Choose from it in a subclass, feat or race instead.`);
    // The free rules' class picks (ADDABLE_LISTS), or another pack's list by its name.
    const addsTo = s.addsTo ? Object.keys(ADDABLE_LISTS).find((n) => same(n, s.addsTo)) || nameOf(s.addsTo, `${name}: the list it adds to`) : '';
    if (addsTo && same(addsTo, name)) fail(`${name}: a list can’t add to itself.`);
    const options = listOf(s.options, `${name}: the options`, MAX.options).map((o) => {
      if (!isObject(o)) fail(`${name}: an option can’t be read.`);
      const n = nameOf(o.name, `${name}: an option’s name`);
      const out = { name: n, ...(o.summary ? { summary: text(o.summary, `${name}: the text of ${n}`, MAX.text) } : {}), ...(o.level ? { level: int(o.level, 1, 20, `${n}: the level it needs`) } : {}) };
      // What a class pick can need and give (a Warlock's invocations): only for a list that adds to one.
      if (addsTo) {
        // chain, blade, tome, or the name of a Pact Boon a pack adds.
        if (o.pact) out.pact = PACTS.includes(o.pact) ? o.pact : nameOf(o.pact, `${n}: the Pact Boon it needs`);
        if (o.needsSpell) out.needsSpell = nameOf(o.needsSpell, `${n}: the spell it needs`);
        const any = namesOf(o.needsAny, `${n}: what it needs one of`, 5);
        if (any.length) out.needsAny = any;
        if (o.spell) {
          out.spell = nameOf(o.spell, `${n}: the spell it gives`);
          out.cast = oneOf(o.cast, CASTS, `${n}: how the spell is cast`);
        }
      }
      // A fighting style: the classes that can choose it (none: every class with a Fighting Style).
      if (addsTo === 'Fighting Style') {
        const classes = namesOf(o.classes, `${n}: a class that can choose it`, 12);
        if (classes.length) out.classes = classes;
      }
      // What a free-rules class pick can let you choose next: cantrips from a class's list (they count as spells of the
      // class that chose the option), and options from a list (a fighting style that teaches a maneuver).
      if (ADDABLE_LISTS[addsTo]) {
        if (o.cantrips !== undefined) {
          if (!isObject(o.cantrips)) fail(`${n}: the cantrips can’t be read.`);
          out.cantrips = { count: int(o.cantrips.count, 1, 4, `${n}: how many cantrips`), from: nameOf(o.cantrips.from, `${n}: the class list the cantrips come from`) };
        }
        const lists = listPicksOf(o.listPicks, n, null);
        if (lists.length) out.listPicks = lists;
      }
      // A counter: a number of uses, or the proficiency bonus (prof: 2 is twice it). joins: it adds to that counter
      // from another source when the character has one (a superiority die joins Superiority Dice).
      if (o.uses && o.prof) fail(`${n}: give the uses or the proficiency bonus, not both.`);
      if (o.uses || o.prof) {
        if (o.uses) out.uses = int(o.uses, 1, 20, `${n}: the uses`);
        else out.prof = o.prof === 2 ? 2 : oneOf(o.prof, [true], `${n}: the uses (true: the proficiency bonus, 2: twice it)`);
        out.recharge = oneOf(o.recharge, ['short', 'long'], `${n}: when the uses come back`);
        if (o.joins) out.joins = nameOf(o.joins, `${n}: the counter its uses join`);
        if (o.die) out.die = oneOf(o.die, DIE_SIZES, `${n}: the die`);
      } else if (o.joins || o.die) fail(`${n}: a ${o.joins ? 'counter to join' : 'die'} needs uses.`);
      return out;
    });
    if (!options.length) fail(`${name}: add at least one option.`);
    const twice = options.find((o, i) => options.findIndex((x) => same(x.name, o.name)) !== i);
    if (twice) fail(`${name}: ${twice.name} is in the list twice.`);
    return filled({ name, blurb: text(s.blurb, `${name}: the description`, 300, true), addsTo, options });
  }

  Object.assign(WASD.packParts, { cleanSpell, cleanFeat, cleanBackground, cleanItem, cleanRace, cleanSubrace, cleanCondition, cleanList });
})(window.WASD);
