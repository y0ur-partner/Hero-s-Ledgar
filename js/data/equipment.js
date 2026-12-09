/*
 * equipment.js: the SRD 5.1 weapon and armor tables (2014 rules), for "Add an item" on the
 * Equipment card and for the weapon and armor rules in rules.js.
 * Numbers are from the SRD tables; special rules are short paraphrases.
 *
 * WEAPONS: { id, name, cat: 'simple' | 'martial', kind: 'melee' | 'ranged', dice, type,
 *            props: [...], range (thrown or ammunition, in feet), versatile (two-handed dice), special }
 *   props: ammunition, finesse, heavy, light, loading, reach, special, thrown, two-handed, versatile
 *   weight: pounds (SRD tables), used only when a character tracks weight (optional encumbrance)
 * ARMOR:   { id, name, cat: 'light' | 'medium' | 'heavy' | 'shield', base, maxDex (null = all of it,
 *            0 = none), str (Strength needed), stealth (true = disadvantage on Stealth) }
 *
 * Left out: the blowgun (1 piercing, no die) and the net (no damage). Add them as Other items.
 */
WASD.WEAPONS = [
  // Simple melee
  { id: 'club', name: 'Club', cat: 'simple', kind: 'melee', dice: '1d4', type: 'bludgeoning', props: ['light'], weight: 2 },
  { id: 'dagger', name: 'Dagger', cat: 'simple', kind: 'melee', dice: '1d4', type: 'piercing', props: ['finesse', 'light', 'thrown'], range: '20/60', weight: 1 },
  { id: 'greatclub', name: 'Greatclub', cat: 'simple', kind: 'melee', dice: '1d8', type: 'bludgeoning', props: ['two-handed'], weight: 10 },
  { id: 'handaxe', name: 'Handaxe', cat: 'simple', kind: 'melee', dice: '1d6', type: 'slashing', props: ['light', 'thrown'], range: '20/60', weight: 2 },
  { id: 'javelin', name: 'Javelin', cat: 'simple', kind: 'melee', dice: '1d6', type: 'piercing', props: ['thrown'], range: '30/120', weight: 2 },
  { id: 'light-hammer', name: 'Light hammer', cat: 'simple', kind: 'melee', dice: '1d4', type: 'bludgeoning', props: ['light', 'thrown'], range: '20/60', weight: 2 },
  { id: 'mace', name: 'Mace', cat: 'simple', kind: 'melee', dice: '1d6', type: 'bludgeoning', props: [], weight: 4 },
  { id: 'quarterstaff', name: 'Quarterstaff', cat: 'simple', kind: 'melee', dice: '1d6', type: 'bludgeoning', props: ['versatile'], versatile: '1d8', weight: 4 },
  { id: 'sickle', name: 'Sickle', cat: 'simple', kind: 'melee', dice: '1d4', type: 'slashing', props: ['light'], weight: 2 },
  { id: 'spear', name: 'Spear', cat: 'simple', kind: 'melee', dice: '1d6', type: 'piercing', props: ['thrown', 'versatile'], range: '20/60', versatile: '1d8', weight: 3 },
  // Simple ranged
  { id: 'light-crossbow', name: 'Light crossbow', cat: 'simple', kind: 'ranged', dice: '1d8', type: 'piercing', props: ['ammunition', 'loading', 'two-handed'], range: '80/320', weight: 5 },
  { id: 'dart', name: 'Dart', cat: 'simple', kind: 'ranged', dice: '1d4', type: 'piercing', props: ['finesse', 'thrown'], range: '20/60', weight: 0.25 },
  { id: 'shortbow', name: 'Shortbow', cat: 'simple', kind: 'ranged', dice: '1d6', type: 'piercing', props: ['ammunition', 'two-handed'], range: '80/320', weight: 2 },
  { id: 'sling', name: 'Sling', cat: 'simple', kind: 'ranged', dice: '1d4', type: 'bludgeoning', props: ['ammunition'], range: '30/120', weight: 0 },
  // Martial melee
  { id: 'battleaxe', name: 'Battleaxe', cat: 'martial', kind: 'melee', dice: '1d8', type: 'slashing', props: ['versatile'], versatile: '1d10', weight: 4 },
  { id: 'flail', name: 'Flail', cat: 'martial', kind: 'melee', dice: '1d8', type: 'bludgeoning', props: [], weight: 2 },
  { id: 'glaive', name: 'Glaive', cat: 'martial', kind: 'melee', dice: '1d10', type: 'slashing', props: ['heavy', 'reach', 'two-handed'], weight: 6 },
  { id: 'greataxe', name: 'Greataxe', cat: 'martial', kind: 'melee', dice: '1d12', type: 'slashing', props: ['heavy', 'two-handed'], weight: 7 },
  { id: 'greatsword', name: 'Greatsword', cat: 'martial', kind: 'melee', dice: '2d6', type: 'slashing', props: ['heavy', 'two-handed'], weight: 6 },
  { id: 'halberd', name: 'Halberd', cat: 'martial', kind: 'melee', dice: '1d10', type: 'slashing', props: ['heavy', 'reach', 'two-handed'], weight: 6 },
  { id: 'lance', name: 'Lance', cat: 'martial', kind: 'melee', dice: '1d12', type: 'piercing', props: ['reach', 'special'],
    special: 'Disadvantage when you attack a target within 5 feet of you. Needs two hands when you aren’t mounted.', weight: 6 },
  { id: 'longsword', name: 'Longsword', cat: 'martial', kind: 'melee', dice: '1d8', type: 'slashing', props: ['versatile'], versatile: '1d10', weight: 3 },
  { id: 'maul', name: 'Maul', cat: 'martial', kind: 'melee', dice: '2d6', type: 'bludgeoning', props: ['heavy', 'two-handed'], weight: 10 },
  { id: 'morningstar', name: 'Morningstar', cat: 'martial', kind: 'melee', dice: '1d8', type: 'piercing', props: [], weight: 4 },
  { id: 'pike', name: 'Pike', cat: 'martial', kind: 'melee', dice: '1d10', type: 'piercing', props: ['heavy', 'reach', 'two-handed'], weight: 18 },
  { id: 'rapier', name: 'Rapier', cat: 'martial', kind: 'melee', dice: '1d8', type: 'piercing', props: ['finesse'], weight: 2 },
  { id: 'scimitar', name: 'Scimitar', cat: 'martial', kind: 'melee', dice: '1d6', type: 'slashing', props: ['finesse', 'light'], weight: 3 },
  { id: 'shortsword', name: 'Shortsword', cat: 'martial', kind: 'melee', dice: '1d6', type: 'piercing', props: ['finesse', 'light'], weight: 2 },
  { id: 'trident', name: 'Trident', cat: 'martial', kind: 'melee', dice: '1d6', type: 'piercing', props: ['thrown', 'versatile'], range: '20/60', versatile: '1d8', weight: 4 },
  { id: 'war-pick', name: 'War pick', cat: 'martial', kind: 'melee', dice: '1d8', type: 'piercing', props: [], weight: 2 },
  { id: 'warhammer', name: 'Warhammer', cat: 'martial', kind: 'melee', dice: '1d8', type: 'bludgeoning', props: ['versatile'], versatile: '1d10', weight: 2 },
  { id: 'whip', name: 'Whip', cat: 'martial', kind: 'melee', dice: '1d4', type: 'slashing', props: ['finesse', 'reach'], weight: 3 },
  // Martial ranged
  { id: 'hand-crossbow', name: 'Hand crossbow', cat: 'martial', kind: 'ranged', dice: '1d6', type: 'piercing', props: ['ammunition', 'light', 'loading'], range: '30/120', weight: 3 },
  { id: 'heavy-crossbow', name: 'Heavy crossbow', cat: 'martial', kind: 'ranged', dice: '1d10', type: 'piercing', props: ['ammunition', 'heavy', 'loading', 'two-handed'], range: '100/400', weight: 18 },
  { id: 'longbow', name: 'Longbow', cat: 'martial', kind: 'ranged', dice: '1d8', type: 'piercing', props: ['ammunition', 'heavy', 'two-handed'], range: '150/600', weight: 2 },
];

WASD.ARMOR = [
  { id: 'padded', name: 'Padded armor', cat: 'light', base: 11, maxDex: null, stealth: true, weight: 8 },
  { id: 'leather', name: 'Leather armor', cat: 'light', base: 11, maxDex: null, weight: 10 },
  { id: 'studded-leather', name: 'Studded leather', cat: 'light', base: 12, maxDex: null, weight: 13 },
  { id: 'hide', name: 'Hide armor', cat: 'medium', base: 12, maxDex: 2, weight: 12 },
  { id: 'chain-shirt', name: 'Chain shirt', cat: 'medium', base: 13, maxDex: 2, weight: 20 },
  { id: 'scale-mail', name: 'Scale mail', cat: 'medium', base: 14, maxDex: 2, stealth: true, weight: 45 },
  { id: 'breastplate', name: 'Breastplate', cat: 'medium', base: 14, maxDex: 2, weight: 20 },
  { id: 'half-plate', name: 'Half plate', cat: 'medium', base: 15, maxDex: 2, stealth: true, weight: 40 },
  { id: 'ring-mail', name: 'Ring mail', cat: 'heavy', base: 14, maxDex: 0, stealth: true, weight: 40 },
  { id: 'chain-mail', name: 'Chain mail', cat: 'heavy', base: 16, maxDex: 0, str: 13, stealth: true, weight: 55 },
  { id: 'splint', name: 'Splint armor', cat: 'heavy', base: 17, maxDex: 0, str: 15, stealth: true, weight: 60 },
  { id: 'plate', name: 'Plate armor', cat: 'heavy', base: 18, maxDex: 0, str: 15, stealth: true, weight: 65 },
  { id: 'shield', name: 'Shield', cat: 'shield', base: 2, weight: 6 },
];

WASD.WEAPON_PROPS = {
  ammunition: 'Ammunition', finesse: 'Finesse', heavy: 'Heavy', light: 'Light', loading: 'Loading', reach: 'Reach',
  special: 'Special', thrown: 'Thrown', 'two-handed': 'Two-handed', versatile: 'Versatile',
};

(function () {
  const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z]/g, '');
  // Older saves and start gear use a few other ids or names ("studded", "Crossbow, light").
  const ALIAS = { studded: 'studded-leather', studdedleather: 'studded-leather', crossbowlight: 'light-crossbow', crossbowhand: 'hand-crossbow', crossbowheavy: 'heavy-crossbow' };
  function find(list, ...keys) {
    for (const k of keys) {
      if (!k) continue;
      const n = norm(k);
      const hit = list.find((x) => x.id === k || norm(x.id) === n || norm(x.name) === n || x.id === ALIAS[n]);
      if (hit) return hit;
    }
    return null;
  }
  /** The SRD weapon for an item or attack (by srd id, item id or name), or null. */
  WASD.weaponData = (...keys) => find(WASD.WEAPONS, ...keys);
  /** The SRD armor (or shield) for an item, or null. */
  WASD.armorData = (...keys) => find(WASD.ARMOR, ...keys);
  /** "Finesse, light, thrown (20/60 ft)" */
  /** A weapon's properties in words. noRange: for an attack, which already says its range. */
  WASD.weaponPropsText = (w, noRange) => w.props.map((p) => {
    if (!noRange && (p === 'thrown' || p === 'ammunition')) return `${WASD.WEAPON_PROPS[p]} (${w.range} ft)`;
    if (p === 'versatile') return `Versatile (${w.versatile})`;
    return WASD.WEAPON_PROPS[p];
  }).join(', ').replace(/^./, (c) => c.toUpperCase()).replace(/, ([A-Z])/g, (m, c) => `, ${c.toLowerCase()}`);
})();
