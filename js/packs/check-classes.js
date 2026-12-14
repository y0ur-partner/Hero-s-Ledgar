/*
 * check-classes.js: checking a content pack's classes, subclasses and optional class features.
 */
(function (WASD) {
  'use strict';

  const { MAX, SRD_STYLES, ARMOR, WEAPONS, ABILITIES, SKILLS, SUBCLASS_PICKS, WEAPON_PROPS, OPTION_PICKS, HIT_DICE, DEFAULT_ASI, same, classOf, fail,
    isObject, listOf, text, nameOf, int, oneOf, diceOf, attacksOf, powersOf, companionsOf, subBonusesOf, extraDamageOf, speedsOf, byLevel, known,
    namesOf, artificeOf, usesList, modifiersOf, picksOf, listPicksOf, filled, numbersByLevel, cleanCasting } = WASD.packParts;

  function cleanSubclass(s, label) {
    if (!isObject(s)) fail(`${label || 'A subclass'} can’t be read.`);
    const name = nameOf(s.name, label ? `${label}: the name` : 'The name');
    const className = nameOf(s.class, `${name}: the class`);
    // An SRD class is checked here. Any other name can be a pack class: when no pack that is on has it,
    // the subclass isn't used and the Content packs page says why (classMissing).
    const cls = classOf(className);
    const from = cls ? cls.subclass.level : 1;
    const out = {
      class: className, name,
      blurb: text(s.blurb, `${name}: the description`, 300, true),
      features: byLevel(s.features, from, `${name}: features`, (x, where) => {
        if (!isObject(x)) fail(`${where}: a feature can’t be read.`);
        const n = nameOf(x.name, `${where}: a feature name`);
        return { name: n, summary: text(x.summary, `${name}: the text of ${n}`, MAX.text) };
      }),
    };
    const armor = known(s.armorProf, ARMOR, `${name}: armor`);
    const weapons = known(s.weaponProf, [...WEAPONS, ...WASD.WEAPONS.map((w) => w.id)], `${name}: weapons`); // categories or weapon ids
    if (armor.length) out.armorProf = armor;
    if (weapons.length) out.weaponProf = weapons;
    // A saving throw it gives from a level; with `instead`, a character that already has it chooses one of those.
    if (s.save !== undefined && s.save !== null) {
      if (!isObject(s.save)) fail(`${name}: the saving throw can’t be read.`);
      const ability = oneOf(s.save.ability, ABILITIES, `${name}: the saving throw`);
      const instead = known(s.save.instead, ABILITIES, `${name}: a saving throw to choose instead`).filter((k) => k !== ability);
      out.save = { ability, level: int(s.save.level === undefined ? from : s.save.level, from, 20, `${name}: the level for the saving throw`), ...(instead.length ? { instead } : {}) };
    }
    if (s.critOn) out.critOn = { level: int(s.critOn.level, from, 20, `${name}: the critical hit level`), roll: int(s.critOn.roll, 18, 19, `${name}: the critical hit roll`) };
    Object.assign(out, artificeOf(s, name, from));
    const columns = columnsOf(s.columns, name, 'subclass table');
    if (columns.length) out.columns = columns;
    const resources = usesList(s.resources, name, (r, n) => ({ from: int(r.from, from, 20, `${n}: the level`) }), columns);
    if (resources.length) out.resources = resources;
    const attacks = attacksOf(s.attacks, name, from, columns);
    if (attacks.length) out.attacks = attacks;
    const powers = powersOf(s.powers, name, from);
    if (powers.length) out.powers = powers;
    // What a druid's subclass changes about Wild Shape (js/play/wild-shape.js).
    if (s.wildShape !== undefined && s.wildShape !== null) {
      if (!isObject(s.wildShape)) fail(`${name}: what it changes about Wild Shape can’t be read.`);
      if (!same(className, 'Druid')) fail(`${name}: only a Druid subclass can change Wild Shape.`);
      const w = s.wildShape;
      const rules = filled({
        cr: w.cr === undefined || w.cr === null ? {} : numbersByLevel(w.cr, `${name}: the highest challenge by level`, 1, 8), bonusAction: !!w.bonusAction,
        heal: w.heal ? diceOf(w.heal, `${name}: the dice a spell slot heals`) : '', elementals: w.elementals ? int(w.elementals, from, 20, `${name}: the level for elementals`) : null,
      });
      if (Object.keys(rules).length) out.wildShape = rules;
    }
    const companions = companionsOf(s.companions, name, from);
    if (companions.length) out.companions = companions;
    const extraDamage = extraDamageOf(s.extraDamage, name, from, columns);
    if (extraDamage.length) out.extraDamage = extraDamage;
    const modifiers = subBonusesOf(s.modifiers, name, from);
    if (modifiers.length) out.modifiers = modifiers;
    const speeds = speedsOf(s.speeds, name, from);
    if (speeds.length) out.speeds = speeds;
    // A kind the player picks (a patron's element, a storm's place): each brings its own features and spells.
    if (s.kinds !== undefined && s.kinds !== null) {
      if (!isObject(s.kinds)) fail(`${name}: the kinds can’t be read.`);
      const title = nameOf(s.kinds.title, `${name}: what the kinds are called`);
      const kLevel = int(s.kinds.level === undefined ? from : s.kinds.level, from, 20, `${name}: the level the kind is chosen at`);
      const options = listOf(s.kinds.options, `${name}: the kinds`, 8).map((k) => {
        if (!isObject(k)) fail(`${name}: a kind can’t be read.`);
        const kn = nameOf(k.name, `${name}: the name of a kind`);
        return filled({
          name: kn, summary: text(k.summary, `${kn}: what it is`, MAX.line, true),
          features: byLevel(k.features, kLevel, `${kn}: features`, (x, where) => {
            if (!isObject(x)) fail(`${where}: a feature can’t be read.`);
            const fn = nameOf(x.name, `${where}: a feature name`);
            return { name: fn, summary: text(x.summary, `${kn}: the text of ${fn}`, MAX.text) };
          }),
          alwaysPrepared: byLevel(k.alwaysPrepared, kLevel, `${kn}: always prepared spells`, (x, where) => nameOf(x, `${where}: a spell name`)),
          spellList: namesOf(k.spellList, `${kn}: a spell`, 40),
          speeds: speedsOf(k.speeds, kn, kLevel),
        });
      });
      if (options.length < 2) fail(`${name}: add at least two kinds to choose from.`);
      if (options.some((k, i) => options.findIndex((x) => same(x.name, k.name)) !== i)) fail(`${name}: two kinds have the same name.`);
      if (options.some((k) => k.alwaysPrepared || k.spellList) && cls && !cls.casting && !s.casting) fail(`${name}: ${className}s don’t cast spells, so leave out the kinds’ spells.`);
      out.kinds = { title, level: kLevel, options };
    }
    // Spellcasting of its own, for a class that doesn't cast (a pack class is checked when packs are read: rebuild).
    if (s.casting) {
      if (cls && cls.casting) fail(`${name}: ${className}s already cast spells. Leave out the spellcasting, and add spells to the class’s list instead.`);
      out.casting = cleanCasting(s.casting, name, from);
    }
    const always = byLevel(s.alwaysPrepared, from, `${name}: always prepared spells`, (x, where) => nameOf(x, `${where}: a spell name`));
    const extra = listOf(s.spellList, `${name}: extra spells`, 100).map((x) => nameOf(x, `${name}: a spell name`));
    // Whole class spell lists added to the class's (any class name: a pack class's list works once its pack is on).
    const classLists = namesOf(s.spellLists, `${name}: a class spell list`, 6).filter((n) => !same(n, className));
    if ((Object.keys(always).length || extra.length || classLists.length) && cls && !cls.casting && !out.casting) fail(`${name}: ${className}s don’t cast spells, so leave out the spell lists, or give the subclass spellcasting.`);
    if (Object.keys(always).length) out.alwaysPrepared = always;
    if (extra.length) out.spellList = extra;
    if (classLists.length) out.spellLists = classLists;
    const lists = listPicksOf(s.listPicks, name, from);
    if (lists.length) out.listPicks = lists;
    // Skills, tools and languages it gives, and those the player picks, at the level the subclass comes.
    const skills = known(s.skills, SKILLS, `${name}: skills`);
    const tools = namesOf(s.tools, `${name}: a tool`);
    const languages = namesOf(s.languages, `${name}: a language`);
    if (skills.length) out.skills = skills;
    if (tools.length) out.tools = tools;
    if (languages.length) out.languages = languages;
    const pick = picksOf(s.pick, SUBCLASS_PICKS, name);
    if (Object.keys(pick).length) out.pick = pick;
    if (pick.skills) {
      const only = known(s.skillsFrom, SKILLS, `${name}: the skills to choose from`);
      if (only.length && pick.skills > only.length) fail(`${name}: there are only ${only.length} skills to choose ${pick.skills} from.`);
      if (only.length) out.skillsFrom = only;
      if (s.skillExpertise) out.skillExpertise = true;
    }
    if (pick.tools && s.toolKind) out.toolKind = oneOf(s.toolKind, Object.keys(WASD.TOOLS), `${name}: the kind of tools to choose from`);
    // One skill or one language for each pick (the skills from skillsFrom, if given).
    if (pick.skillOrLanguage && !pick.skills) {
      const only = known(s.skillsFrom, SKILLS, `${name}: the skills to choose from`);
      if (only.length) out.skillsFrom = only;
    }
    // Weapons: any weapon, even one the class is proficient with already; optionally without some properties.
    if (pick.weapons && s.weaponFilter !== undefined && s.weaponFilter !== null) {
      if (!isObject(s.weaponFilter)) fail(`${name}: the weapons to choose from can’t be read.`);
      const without = known(s.weaponFilter.without, WEAPON_PROPS, `${name}: a weapon property to leave out`);
      const also = known(s.weaponFilter.also, WASD.WEAPONS.map((w) => w.id), `${name}: a weapon to allow`);
      if (without.length || also.length) out.weaponFilter = filled({ without, also });
    }
    // More picks at later class levels: { weapons: { 6: 1, 11: 1 } } (added to the same choice).
    if (s.pickLater !== undefined && s.pickLater !== null) {
      if (!isObject(s.pickLater)) fail(`${name}: the later picks can’t be read.`);
      const later = {};
      Object.keys(s.pickLater).forEach((k) => {
        if (!(k in SUBCLASS_PICKS)) fail(`${name}: “${String(k).slice(0, 20)}” can’t be picked later.`);
        if (!pick[k]) fail(`${name}: later picks of ${k} need a first pick at level ${from}.`);
        const counts = numbersByLevel(s.pickLater[k], `${name}: later picks of ${k}`, 1, 10);
        Object.keys(counts).forEach((l) => { if (Number(l) <= from) fail(`${name}: later picks of ${k} come after level ${from}.`); });
        if (Object.keys(counts).length) later[k] = counts;
      });
      if (Object.keys(later).length) out.pickLater = later;
    }
    if (pick.cantrips) {
      // A class that doesn't cast: the cantrips need an ability of their own (cantripAbility), like a race's.
      if (s.cantripAbility) out.cantripAbility = oneOf(s.cantripAbility, ABILITIES, `${name}: the spellcasting ability for the cantrips`);
      else if (cls && !cls.casting && !out.casting) fail(`${name}: ${className}s don’t cast spells, so give the cantrips a spellcasting ability, or give the subclass spellcasting.`);
      // Any class name: a pack class's list works once its pack is on.
      if (s.cantripClass) out.cantripClass = nameOf(s.cantripClass, `${name}: the class list for cantrips`);
      // Or only these cantrips (from any list).
      const only = namesOf(s.cantripsFrom, `${name}: a cantrip to choose from`, 20);
      if (only.length && only.length < pick.cantrips) fail(`${name}: there are only ${only.length} cantrips to choose ${pick.cantrips} from.`);
      if (only.length) out.cantripsFrom = only;
      if (cls && !cls.casting && !out.casting && !only.length && !out.cantripClass) fail(`${name}: ${className}s have no spell list, so name the cantrips to choose from (cantripsFrom) or a class list (cantripClass).`);
    }
    return out;
  }

  /**
   * An optional class feature (OPTION above): a player turns it on for their character, on top of the class's own
   * features. It can replace some of them. Everything but the text is optional.
   */
  function cleanClassOption(s, label) {
    if (!isObject(s)) fail(`${label || 'An optional class feature'} can’t be read.`);
    const name = nameOf(s.name, label ? `${label}: the name` : 'The name');
    const className = nameOf(s.class, `${name}: the class`);
    const cls = classOf(className); // null: a pack class (checked when packs are read: rebuild)
    const level = int(s.level === undefined ? 1 : s.level, 1, 20, `${name}: the class level`);
    const out = { class: className, name, level, summary: text(s.summary, `${name}: what it does`, MAX.text) };
    const replaces = namesOf(s.replaces, `${name}: a feature it replaces`, 5);
    if (replaces.length) out.replaces = replaces;
    // Only for characters with this subclass (an option for a subclass's feature).
    if (s.subclass) out.subclass = nameOf(s.subclass, `${name}: the subclass`);
    const features = byLevel(s.features, level, `${name}: later parts`, (x, where) => {
      if (!isObject(x)) fail(`${where}: a part can’t be read.`);
      const n = nameOf(x.name, `${where}: the name of a part`);
      return { name: n, summary: text(x.summary, `${name}: the text of ${n}`, MAX.text) };
    });
    if (Object.keys(features).length) out.features = features;
    // A table of its own, like a subclass's: uses can count from a column (once at 2nd level, twice at 6th).
    const columns = columnsOf(s.columns, name, 'feature’s table');
    if (columns.length) out.columns = columns;
    const resources = usesList(s.resources, name, (r, n) => ({ from: int(r.from === undefined ? level : r.from, level, 20, `${n}: the level`) }), columns);
    if (resources.length) out.resources = resources;
    const attacks = attacksOf(s.attacks, name, level, columns);
    if (attacks.length) out.attacks = attacks;
    const powers = powersOf(s.powers, name, level);
    if (powers.length) out.powers = powers;
    const companions = companionsOf(s.companions, name, level);
    if (companions.length) out.companions = companions;
    const extraDamage = extraDamageOf(s.extraDamage, name, level, columns);
    if (extraDamage.length) out.extraDamage = extraDamage;
    const speeds = speedsOf(s.speeds, name, level);
    if (speeds.length) out.speeds = speeds;
    const extra = namesOf(s.spellList, `${name}: a spell for the class’s list`, 100);
    const spellsAt = byLevel(s.spellsAt, level, `${name}: spells it gives`, (x, where) => nameOf(x, `${where}: a spell name`));
    if ((extra.length || Object.keys(spellsAt).length) && cls && !cls.casting) fail(`${name}: ${className}s don’t cast spells, so leave out the spells.`);
    if (extra.length) out.spellList = extra;
    if (Object.keys(spellsAt).length) out.spellsAt = spellsAt;
    // Picks: how many at which class level ({ 3: 1, 10: 1 }); a number alone is at the feature's level.
    const pick = {};
    if (s.pick !== undefined && s.pick !== null) {
      if (!isObject(s.pick)) fail(`${name}: the picks can’t be read.`);
      Object.keys(OPTION_PICKS).filter((k) => s.pick[k]).forEach((k) => {
        const v = s.pick[k];
        const counts = isObject(v) ? numbersByLevel(v, `${name}: the ${k} to pick`, 0, 10) : { [level]: int(v, 1, 10, `${name}: the number of ${k} to pick`) };
        Object.keys(counts).forEach((l) => { if (Number(l) < level) fail(`${name}: the ${k} to pick at level ${l}: the level is ${level} or higher.`); if (!counts[l]) delete counts[l]; });
        if (Object.keys(counts).length) pick[k] = counts;
      });
    }
    if (Object.keys(pick).length) out.pick = pick;
    if (pick.skills) {
      if (s.classSkills) out.classSkills = true;
      else {
        const only = known(s.skillsFrom, SKILLS, `${name}: the skills to choose from`);
        if (only.length) out.skillsFrom = only;
      }
    }
    const mods = listOf(s.modifiers, `${name}: bonuses`, 20).map((m) => ({ ...modifiersOf([m], name)[0], level: int(isObject(m) && m.level !== undefined ? m.level : level, level, 20, `${name}: the level of a bonus`) }));
    if (mods.length) out.modifiers = mods;
    return out;
  }

  /** The class table: [{ label, values: { 1: 'd4', 5: 'd6' } }]. A value lasts until the next one. */
  function columnsOf(v, name, what = 'class table') {
    const list = listOf(v, `${name}: the ${what}`, 8).map((c) => {
      if (!isObject(c)) fail(`${name}: a column of the ${what} can’t be read.`);
      const label = nameOf(c.label, `${name}: the name of a column`);
      if (!isObject(c.values)) fail(`${name}: the ${label} column needs values by level.`);
      const values = {};
      Object.keys(c.values).forEach((k) => {
        if (!/^\d+$/.test(k) || Number(k) < 1 || Number(k) > 20) fail(`${name}: ${label}: “${k}” isn’t a level from 1 to 20.`);
        const x = c.values[k];
        values[Number(k)] = text(typeof x === 'number' && Number.isInteger(x) ? String(x) : x, `${name}: ${label} at level ${k}`, 12);
        if (/[,;]/.test(values[Number(k)])) fail(`${name}: ${label} at level ${k}: leave out commas.`);
      });
      if (!Object.keys(values).length) fail(`${name}: the ${label} column needs at least one value.`);
      return { label, values };
    });
    const twice = list.find((c, i) => list.findIndex((x) => same(x.label, c.label)) !== i);
    if (twice) fail(`${name}: two columns are called ${twice.label}.`);
    return list;
  }

  function cleanClass(s, label) {
    if (!isObject(s)) fail(`${label || 'A class'} can’t be read.`);
    const name = nameOf(s.name, label ? `${label}: the name` : 'The name');
    if (name in Object.prototype) fail(`${name}: choose another name.`);
    const weaponIds = WASD.WEAPONS.map((w) => w.id);
    const saves = known(s.saves, ABILITIES, `${name}: saving throws`);
    if (!saves.length) fail(`${name}: choose at least one saving throw.`);
    if (!isObject(s.skills)) fail(`${name}: choose how many skills the class gives.`);
    const skills = s.skills;
    const skillFrom = known(skills.from, SKILLS, `${name}: class skills`);
    const skillCount = int(skills.count, 1, 8, `${name}: how many skills`);
    if (skillFrom.length && skillCount > skillFrom.length) fail(`${name}: there are only ${skillFrom.length} skills to choose ${skillCount} from.`);
    if (!isObject(s.start)) fail(`${name}: choose a starting weapon.`);
    const start = { weapon: oneOf(s.start.weapon, weaponIds, `${name}: the starting weapon`) };
    if (s.start.armor) start.armor = oneOf(s.start.armor, WASD.ARMOR.filter((a) => a.cat !== 'shield').map((a) => a.id), `${name}: the starting armor`);
    const asi = s.asi === undefined ? DEFAULT_ASI.slice() : listOf(s.asi, `${name}: Ability Score Improvement levels`, 20)
      .map((x) => int(x, 1, 20, `${name}: an Ability Score Improvement level`)).filter((x, i, all) => all.indexOf(x) === i).sort((a, b) => a - b);
    let subclass = null;
    if (s.subclass) {
      if (!isObject(s.subclass)) fail(`${name}: the subclass can’t be read.`);
      subclass = { level: int(s.subclass.level, 1, 20, `${name}: the subclass level`), title: nameOf(s.subclass.title, `${name}: what its subclasses are called`) };
    }
    let fightingStyle = null;
    if (s.fightingStyle) {
      if (!isObject(s.fightingStyle)) fail(`${name}: the fighting style can’t be read.`);
      const options = known(s.fightingStyle.options, Object.keys(SRD_STYLES), `${name}: fighting styles`);
      if (!options.length) fail(`${name}: choose the fighting styles it can pick from.`);
      fightingStyle = { from: int(s.fightingStyle.from, 1, 20, `${name}: the fighting style level`), options };
    }
    const columns = columnsOf(s.columns, name);
    const mc = s.multiclass === undefined ? {} : s.multiclass;
    if (!isObject(mc)) fail(`${name}: the multiclassing rules can’t be read.`);
    const needs = listOf(mc.needs, `${name}: multiclassing prerequisites`, 6).map((g) => known(g, ABILITIES, `${name}: a multiclassing prerequisite`)).filter((g) => g.length);
    const out = filled({
      name, blurb: text(s.blurb, `${name}: the description`, 300, true),
      hitDie: oneOf(s.hitDie, HIT_DICE, `${name}: the hit die`), saves,
      primary: known(s.primary, ABILITIES, `${name}: the most important abilities`),
      armorProf: known(s.armorProf, ARMOR, `${name}: armor`), weaponProf: known(s.weaponProf, [...WEAPONS, ...weaponIds], `${name}: weapons`),
      tools: namesOf(s.tools, `${name}: a tool`), skills: { count: skillCount, ...(skillFrom.length ? { from: skillFrom } : {}) },
      start, subclass, fightingStyle,
      features: byLevel(s.features, 1, `${name}: features`, (x, where) => {
        if (!isObject(x)) fail(`${where}: a feature can’t be read.`);
        const n = nameOf(x.name, `${where}: a feature name`);
        return { name: n, summary: text(x.summary, `${name}: the text of ${n}`, MAX.text) };
      }),
      columns, resources: usesList(s.resources, name, (r, n) => (r.from ? { from: int(r.from, 1, 20, `${n}: the level`) } : {}), columns),
      listPicks: listPicksOf(s.listPicks, name, 1),
      casting: s.casting ? cleanCasting(s.casting, name, 1) : null,
      ...artificeOf(s, name, 1),
      ...classRulesOf(s, name, columns),
      multiclass: filled({
        needs, armorProf: known(mc.armorProf, ARMOR, `${name}: multiclassing armor`), weaponProf: known(mc.weaponProf, [...WEAPONS, ...weaponIds], `${name}: multiclassing weapons`),
        tools: namesOf(mc.tools, `${name}: a multiclassing tool`), skills: mc.skills ? int(mc.skills, 1, 4, `${name}: multiclassing skills`) : 0,
      }),
    });
    out.asi = asi; // kept when empty: no Ability Score Improvements (left out of a file, it means the usual levels)
    return out;
  }

  /**
   * The free rules' class rules a pack class can have too (CLASS RULES in docs/content-pack-format.md), applied the same way
   * in js/core/rules.js: an AC without armor (Unarmored Defense), speed by level (Unarmored Movement, from a column), a bonus
   * to the character's saves from a level (Aura of Protection) and attack rows (a martial art's unarmed strike).
   */
  function classRulesOf(s, name, columns) {
    const out = {};
    if (s.unarmored !== undefined && s.unarmored !== null) {
      if (!isObject(s.unarmored)) fail(`${name}: the AC without armor can’t be read.`);
      out.unarmored = filled({ base: int(s.unarmored.base, 10, 20, `${name}: the AC without armor`), add: known(s.unarmored.add, ABILITIES, `${name}: the abilities added to the AC without armor`), noShield: !!s.unarmored.noShield });
    }
    if (s.speedBonus !== undefined && s.speedBonus !== null) {
      if (!isObject(s.speedBonus)) fail(`${name}: the speed bonus can’t be read.`);
      const col = (columns || []).find((c) => same(c.label, s.speedBonus.column));
      if (!col) fail(`${name}: the speed bonus needs a column of the class table with the feet by level.`);
      if (Object.values(col.values).some((v) => !/^\+?\d+/.test(String(v).replace(/^—$/, '0')))) fail(`${name}: the ${col.label} column should be feet, like 10 or +10 ft.`);
      out.speedBonus = { column: col.label, needs: oneOf(s.speedBonus.needs || 'noArmor', ['noArmor', 'noHeavyArmor'], `${name}: when the speed bonus counts (noArmor or noHeavyArmor)`),
        name: nameOf(s.speedBonus.name || col.label, `${name}: the speed bonus’s name`) };
    }
    if (s.saveAura !== undefined && s.saveAura !== null) {
      if (!isObject(s.saveAura)) fail(`${name}: the bonus to saves can’t be read.`);
      out.saveAura = { level: int(s.saveAura.level, 1, 20, `${name}: the level of the bonus to saves`), ability: oneOf(s.saveAura.ability, ABILITIES, `${name}: the ability of the bonus to saves`), min: int(s.saveAura.min === undefined ? 1 : s.saveAura.min, 0, 5, `${name}: the least bonus to saves`) };
    }
    const attacks = attacksOf(s.attacks, name, 1, columns);
    if (attacks.length) out.attacks = attacks;
    return out;
  }

  Object.assign(WASD.packParts, { cleanSubclass, cleanClassOption, cleanClass });
})(window.WASD);
