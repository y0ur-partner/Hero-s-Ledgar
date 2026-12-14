/*
 * items.js: weapons, armor, magic items and other gear: what they are, and putting them on a character.
 *   WASD.items.give(raw, def, qty)    put an item on a raw character (with a weapon's attack)
 *   WASD.items.take(raw, id)          take it off, with its attack and spent charges
 *   WASD.items.describe(def)          what it does, in sentences
 *   WASD.items.changes(before, all)   what equipping, attuning or editing changed, in words
 *
 * An item is described by a "def", the shape of `items` in a content pack (js/packs/packs.js): based on an SRD weapon or
 * armor (base) or with its own numbers (stats), plus bonuses, extra damage, attunement, charges and text.
 * A character gets its own copy, so it keeps working without the pack. rules.js counts the bonuses while the
 * item is equipped (and attuned, if it needs that). The dialogs are in js/play/item-dialogs.js.
 */
(function (WASD) {
  'use strict';

  const { cap } = WASD.words;
  const K = WASD.packs;
  const { bonusText } = WASD.formParts;

  // ---------- What an item is ----------

  const statsOf = (def) => def.stats || (def.kind === 'weapon' ? WASD.weaponData(def.base) : def.kind === 'armor' ? WASD.armorData(def.base) : null);
  const weaponText = (w) => `${w.dice} ${w.type}. ${cap(w.cat)} ${w.kind} weapon.${w.props.length ? ` ${WASD.weaponPropsText(w)}.` : ''}${w.special ? ` ${w.special}` : ''}`;
  const armorText = (a) => `${a.cat === 'shield' ? '+2 AC while you hold it' : a.cat === 'heavy' ? `AC ${a.base}` : a.maxDex === 2 ? `AC ${a.base} + Dex modifier (max 2)` : `AC ${a.base} + Dex modifier`}.${a.str ? ` Needs Strength ${a.str}, or your speed drops by 10 feet.` : ''}${a.stealth ? ' Disadvantage on Stealth checks.' : ''}`;
  const CHARGES = { long: 'back at dawn or after a long rest', short: 'back after a short or long rest', none: 'they don’t come back by themselves' };
  /** What makes it special: ['+1 to hit', '+2d6 fire damage', 'needs attunement'...]. */
  const magicText = (def) => [
    ...bonusText(def.modifiers), ...(def.extra || []).map((d) => `+${d.dice} ${d.type} damage`),
    def.attunement ? 'needs attunement' : '', def.charges ? `${def.charges.max} ${def.charges.max === 1 ? 'charge' : 'charges'} (${CHARGES[def.charges.recharge]})` : '',
  ].filter(Boolean);
  /** The weapons or armors an item can be (bases: ids or 'any'; armor without shields). */
  const basesOf = (def) => {
    const table = def.kind === 'weapon' ? WASD.WEAPONS : WASD.ARMOR.filter((a) => a.cat !== 'shield');
    return def.bases === 'any' ? table : table.filter((x) => (def.bases || []).includes(x.id));
  };
  function describe(def) {
    if (def.bases) {
      const what = def.kind === 'weapon' ? 'weapon' : 'armor';
      const magic = magicText(def);
      return `${def.bases === 'any' ? `Any ${what}` : `${cap(what)}: ${WASD.listNames(basesOf(def).map((x) => x.name), 'or')}`}, chosen when you add it.${magic.length ? ` ${cap(magic.join(', '))}.` : ''}`;
    }
    const s = statsOf(def);
    const base = !s ? (def.kind === 'shield' ? 'Shield. +2 AC while you hold it.' : def.kind === 'accessory' ? 'Worn or held.' : def.consumable ? 'Gear that is used up.' : 'Gear.')
      : `${def.base && !K.same(s.name, def.name) ? `${s.name}. ` : ''}${def.kind === 'weapon' ? weaponText(s) : `${cap(s.cat)} armor. ${armorText(s)}`}`;
    const magic = magicText(def);
    return `${base}${magic.length ? ` ${cap(magic.join(', '))}.` : ''}`;
  }
  /** "Kira is proficient." for a weapon, armor or shield. */
  function profText(kind, s) {
    const ch = WASD.character;
    const { weaponProfs, armorProfs } = ch.equipment; // null: unknown class, everything counts
    if (kind === 'weapon') return !weaponProfs || weaponProfs.includes(s.cat) || weaponProfs.includes(s.id) ? `${ch.identity.name} is proficient.` : `${ch.identity.name} is not proficient (no proficiency bonus to hit).`;
    return !armorProfs || armorProfs.includes(s.cat) ? `${ch.identity.name} is proficient.` : `${ch.identity.name} is not proficient: disadvantage on Strength and Dexterity rolls, and no spellcasting while wearing it.`;
  }

  // ---------- On a character ----------

  const SHIELD = { stat: 'ac', value: 2 };
  const slugId = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item';
  function uniqueId(raw, base) {
    const taken = (id) => raw.equipment.items.some((i) => i.id === id) || raw.combat.attacks.some((a) => a.id === id);
    let id = base; let n = 2;
    while (taken(id)) id = `${base}-${n++}`;
    return id;
  }
  /** Everything about a raw item that comes from its def, except its kind and what it is based on. */
  function applyDef(raw, item, def) {
    const set = (k, v) => { if (v === undefined || v === null || v === false || v === '') delete item[k]; else item[k] = v; };
    const had = !!item.attunement; // an item from before attunement was tracked counts as attuned
    item.name = def.name;
    if (item.kind !== 'gear') item.modifiers = [...(item.kind === 'shield' ? [{ ...SHIELD }] : []), ...(def.modifiers || [])];
    ['extra', 'attunement', 'charges', 'text', 'weight', 'stats'].forEach((k) => set(k, def[k]));
    if (!def.attunement) delete item.attuned; else if (item.attuned === undefined) item.attuned = had;
    if (!def.charges && raw.combat.resourcesUsed) delete raw.combat.resourcesUsed[`item-${item.id}`];
    const s = statsOf(def);
    if (item.kind === 'armor' && s) item.armor = s.cat === 'heavy' ? { base: s.base, addDex: false } : { base: s.base, maxDex: s.maxDex };
    const attack = item.kind === 'weapon' && raw.combat.attacks.find((a) => a.itemId === item.id);
    if (attack) {
      attack.name = def.name;
      if (def.stats) {
        attack.ability = s.props.includes('finesse') ? 'finesse' : s.kind === 'ranged' ? 'dex' : 'str';
        attack.damage = [{ dice: s.dice, type: s.type }];
        if (s.kind === 'ranged') attack.range = `${s.range} ft`; else delete attack.range;
      }
    }
    return item;
  }
  /** Add an item to a raw character, not equipped. A weapon brings its attack. Returns the item. */
  function give(raw, packDef, qty) {
    const def = JSON.parse(JSON.stringify(packDef));
    const s = statsOf(def);
    const srd = def.base || (def.kind === 'shield' ? 'shield' : '');
    const plain = srd && K.same(def.name, (WASD.weaponData(srd) || WASD.armorData(srd)).name);
    const id = uniqueId(raw, plain ? srd : slugId(def.name));
    const item = { id, ...(srd ? { srd } : {}), name: def.name, kind: def.kind, qty: qty || 1, ...(def.kind === 'gear' ? {} : { equipped: false }) };
    if (def.consumable) item.consumable = true;
    raw.equipment.items.push(item);
    if (def.kind === 'weapon') {
      raw.combat.attacks.push({ id, itemId: id, ...(srd ? { srd } : {}), name: def.name,
        ability: s.props.includes('finesse') ? 'finesse' : s.kind === 'ranged' ? 'dex' : 'str',
        damage: [{ dice: s.dice, type: s.type }], ...(s.kind === 'ranged' ? { range: `${s.range} ft` } : {}) });
    }
    return applyDef(raw, item, def);
  }
  /** Take an item off a raw character, with its attack and spent charges. */
  function take(raw, id) {
    raw.equipment.items = raw.equipment.items.filter((i) => i.id !== id);
    raw.combat.attacks = raw.combat.attacks.filter((a) => a.itemId !== id);
    if (raw.combat.resourcesUsed) delete raw.combat.resourcesUsed[`item-${id}`];
  }
  /** A character's item as a def, for the Edit dialog. */
  function defOf(item) {
    const found = item.stats ? null : item.kind === 'weapon' ? WASD.weaponData(item.srd, item.id, item.name) : item.kind === 'armor' ? WASD.armorData(item.srd, item.id, item.name) : null;
    let mods = item.modifiers || [];
    if (item.kind === 'shield') { const at = mods.findIndex((m) => m.stat === 'ac' && m.value >= 2); mods = at < 0 ? mods : [...mods.slice(0, at), ...(mods[at].value > 2 ? [{ stat: 'ac', value: mods[at].value - 2 }] : []), ...mods.slice(at + 1)]; }
    return { ...item, base: found ? found.id : undefined, modifiers: mods };
  }

  /** What equipping, attuning or editing changed, in words. all: say Armor Class and speed even when they are the same. */
  function changes(before, all) {
    const a = before.combat;
    const b = WASD.character.combat;
    const list = [(all || a.armorClass !== b.armorClass) && `Armor Class ${b.armorClass}`, (all || a.speed !== b.speed) && `Speed ${b.speed} feet`, a.hp.max !== b.hp.max && `Max HP ${b.hp.max}`,
      ...WASD.character.abilities.filter((x, i) => x.score !== before.abilities[i].score).map((x) => `${x.name} ${x.score}`)].filter(Boolean);
    return list.length ? ` ${list.join(', ')}.` : '';
  }

  WASD.items = { give, take, describe, magicText, changes, applyDef, defOf, basesOf, profText, weaponText, armorText, CHARGES };
})(window.WASD);
