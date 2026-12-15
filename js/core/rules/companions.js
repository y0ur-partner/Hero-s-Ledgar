/*
 * companions.js: part of the sheet (js/core/rules.js): the companions on the Combat card, from content packs.
 *   companionsOf({ raw, classes, mods, pb, b })   mods: the ability modifiers; pb: the proficiency bonus;
 *                                                 b(stat): the bonus from items, feats and so on
 */
(function (WASD) {
  'use strict';

  const { ABILITIES, SKILLS, isReplaced } = WASD.rulesParts;

  // Companions from a pack subclass or optional feature: a small stat block whose numbers grow with you (your
  // proficiency bonus, your level in that class, an ability modifier, your spell attack). Of two or more, the chosen
  // one. raw.combat.companions keeps the damage each has taken: { id: { lost } }.
  function companionsOf({ raw, classes, mods, pb, b }) {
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
    return companions;
  }

  Object.assign(WASD.rulesParts, { companionsOf });
})(window.WASD);
