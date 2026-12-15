/*
 * abilities.js: part of the sheet (js/core/rules.js): ability scores, the hit point maximum, and saving throws. In this order:
 *   scoresOf({ raw, feats, classWith, b, setTo }) -> { scores, mods, bases, withCapstone }
 *   hitPointsOf({ raw, level, mods, b, withCapstone }) -> { hpExtra, hpMax }, with the character's own Constitution
 *   takeBeastScores({ form, shiftMods, isScore, scores, mods }): in a beast's form, changes scores and mods to the beast's
 *   saveProfsOf({ raw, classes, feats }) -> { saveProfs, savesBefore }; savesBefore: without what a pack subclass gives
 *   abilitiesOf({ classes, classWith, items, scores, bases, mods, pb, half, b, saveProfs }) -> the six abilities, with checks and saves
 */
(function (WASD) {
  'use strict';

  const { ABILITIES, abilityMod, num, isAttuned, started } = WASD.rulesParts;

  function scoresOf({ raw, feats, classWith, b, setTo }) {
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
    return { scores, mods, bases, withCapstone };
  }

  function hitPointsOf({ raw, level, mods, b, withCapstone }) {
    // Hit points: the saved maximum is what the levels gave. Feats and items come on top while they count:
    // flat, for each level, and 1 for each level when they raise the Constitution modifier.
    const hpExtra = (mods.con - abilityMod(withCapstone('con', raw.abilityScores.con))) * level + b('hp') + b('hpPerLevel') * level;
    const hpMax = Math.max(1, raw.combat.hp.max + hpExtra);
    return { hpExtra, hpMax };
  }

  function takeBeastScores({ form, shiftMods, isScore, scores, mods }) {
    // Wild Shape: the beast's Strength, Dexterity and Constitution, from here on. The hit points above are the character's own.
    if (form) ['str', 'dex', 'con'].forEach((k) => { scores[k] = form.beast.scores[k]; mods[k] = abilityMod(scores[k]); });
    if (form) shiftMods.filter(isScore).forEach((m) => { scores[m.stat] = m.set ? Math.max(scores[m.stat], num(m.set)) : scores[m.stat] + num(m.value); mods[m.stat] = abilityMod(scores[m.stat]); });
  }

  function saveProfsOf({ raw, classes, feats }) {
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
    return { saveProfs, savesBefore };
  }

  function abilitiesOf({ classes, classWith, items, scores, bases, mods, pb, half, b, saveProfs }) {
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
    return abilities;
  }

  Object.assign(WASD.rulesParts, { scoresOf, hitPointsOf, takeBeastScores, saveProfsOf, abilitiesOf });
})(window.WASD);
