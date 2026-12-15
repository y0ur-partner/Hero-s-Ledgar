/*
 * skills.js: part of the sheet (js/core/rules.js): the skills, with their proficiency and bonus.
 *   skillsOf({ raw, givenSkills, choices, form, mods, pb, half, b, classWith })
 *   givenSkills: from the background, feats and subclasses; form: the beast whose numbers count.
 */
(function (WASD) {
  'use strict';

  const { SKILLS } = WASD.rulesParts;

  /** Proficiency multiplier per level of skill training. */
  const PROF_MULT = { none: 0, proficient: 1, expertise: 2 };

  function skillsOf({ raw, givenSkills, choices, form, mods, pb, half, b, classWith }) {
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
        // Heavy and some medium armor: disadvantage on Stealth (filled in by js/core/rules.js, once armor is known).
        disadvantage: '' };
    });
    return skills;
  }

  Object.assign(WASD.rulesParts, { skillsOf });
})(window.WASD);
