/*
 * conditions.js: part of the sheet (js/core/rules.js): the player's own conditions, from content packs, with their level, the time
 * left and what they do (fx). The free rules' conditions are in js/core/rules/shared.js.
 *   customConditionsOf(raw)
 */
(function (WASD) {
  'use strict';

  function customConditionsOf(raw) {
    // The player's own conditions (content packs), with their level and time left: raw.combat.customConditions
    // [{ name, level, left }]. addLaterBonuses (bonuses.js) adds their bonuses; their rolls are in
    // js/core/rules.js and their speed in speeds.js. One whose pack is off does nothing.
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
    return customConditions;
  }

  Object.assign(WASD.rulesParts, { customConditionsOf });
})(window.WASD);
