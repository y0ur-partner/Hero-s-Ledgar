/*
 * features.js: part of the sheet (js/core/rules.js): the class table numbers, the critical range, and the features shown.
 *   classTrackOf(classes)   [{ label, value, cls, sub? }]
 *   critRollOf(classes)     20, or lower
 *   featuresOf({ raw, classes, split, raceParts, raceSub })   [{ name, source, summary, pack?, optional? }]
 * classes, split, raceParts and raceSub are worked out at the start of deriveSheet.
 */
(function (WASD) {
  'use strict';

  const { started, isReplaced } = WASD.rulesParts;

  // Class table numbers at this level (e.g. Rages 3, Ki points 5).
  // A pack subclass can have a table of its own (superiority dice): its rows carry the subclass name (sub).
  function classTrackOf(classes) {
    return classes.flatMap((c) => [[(c.cd && c.cd.track) || {}, ''], [(c.sub && c.sub.track) || {}, c.sub ? c.subclass : ''], ...c.opts.map((o) => [o.track || {}, o.name])]
      .flatMap(([t, sub]) => Object.keys(t).map((label) => ({ label, value: t[label][c.level - 1], cls: c.name, ...(sub ? { sub } : {}) })))).filter((t) => t.value !== undefined);
  }

  // A d20 roll to hit of this or higher is a critical hit: 20, or the subclass's range.
  // Champion: 19-20 from 3rd level (Improved Critical), 18-20 from 15th (Superior Critical).
  function critRollOf(classes) {
    return classes.flatMap((c) => [].concat((c.sub && c.sub.critOn) || []).filter((x) => started(c, x))).reduce((m, x) => Math.min(m, x.roll), 20);
  }

  // Features are saved with the character. A pack subclass's are read from the pack instead, so a correction
  // there shows up here; the saved copy is what is left when the pack is off or not on this device.
  function featuresOf({ raw, classes, split, raceParts, raceSub }) {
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
    return features;
  }

  Object.assign(WASD.rulesParts, { classTrackOf, critRollOf, featuresOf });
})(window.WASD);
