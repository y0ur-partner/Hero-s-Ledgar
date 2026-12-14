/*
 * items.js: weapons, armor, magic items and other gear: what they are, and the dialogs to add and edit them.
 *   "Add an item" and "Edit" on the Equipment card   the item goes to (or is changed on) the character
 *   WASD.packForms.item({ opener, entry })           add one to a content pack, or edit `entry`
 *   WASD.items.give(raw, def, qty)                   put an item on a raw character (with a weapon's attack)
 *   WASD.items.describe(def)                         what it does, in sentences
 *
 * An item is described by a "def", the shape of `items` in a content pack (js/packs/packs.js): based on an SRD weapon or
 * armor (base) or with its own numbers (stats), plus bonuses, extra damage, attunement, charges and text.
 * A character gets its own copy, so it keeps working without the pack. rules.js counts the bonuses while the
 * item is equipped (and attuned, if it needs that).
 */
(function (WASD) {
  'use strict';

  const { esc, slug } = WASD;
  const K = WASD.packs;
  const F = WASD.packForms;
  const E = F.entry;
  const { val, whole, input, number, area, select, tick, group, onSelect, badText, rowActions, addBonuses, bonusRows, bonusesFrom, bonusError, bonusText } = WASD.formParts;
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const DICE = /^([1-9]\d?)d(4|6|8|10|12|20)$/i;
  const PROPS = Object.keys(WASD.WEAPON_PROPS).filter((p) => p !== 'special');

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

  // ---------- Form fields ----------

  const weaponOptions = (current) => [['simple', 'melee', 'Simple melee'], ['simple', 'ranged', 'Simple ranged'], ['martial', 'melee', 'Martial melee'], ['martial', 'ranged', 'Martial ranged']]
    .map(([cat, kind, label]) => `<optgroup label="${label}">${WASD.WEAPONS.filter((w) => w.cat === cat && w.kind === kind)
      .map((w) => `<option value="${w.id}"${current === w.id ? ' selected' : ''}>${esc(w.name)}</option>`).join('')}</optgroup>`).join('');
  const armorOptions = (current) => [['light', 'Light armor'], ['medium', 'Medium armor'], ['heavy', 'Heavy armor'], ['shield', 'Shield']]
    .map(([cat, label]) => `<optgroup label="${label}">${WASD.ARMOR.filter((a) => a.cat === cat)
      .map((a) => `<option value="${a.id}"${current === a.id ? ' selected' : ''}>${esc(a.name)}</option>`).join('')}</optgroup>`).join('');
  const ownOption = (current, label) => `<option value="own"${current === 'own' ? ' selected' : ''}>${label}</option>`;

  const isOwn = (f, kind) => f.itemKind === kind && f[`${kind}Id`] === 'own';
  const baseName = (f) => ((f.itemKind === 'weapon' ? WASD.weaponData(f.weaponId) : f.itemKind === 'armor' ? WASD.armorData(f.armorId) : null) || { name: '' }).name;
  const kindOf = (f) => (f.itemKind === 'armor' && f.armorId === 'shield' ? 'shield' : f.itemKind);
  const START = {
    itemKind: 'weapon', weaponId: '', armorId: '', gearName: '', gearQty: '1', gearUse: 'gear', packItem: '', itemMagic: false,
    'w-cat': 'martial', 'w-kind': 'melee', 'w-dice': '', 'w-type': 'slashing', 'w-range': '', 'w-versatile': '', 'a-cat': 'light', 'a-base': '', 'a-str': '', 'a-stealth': false,
    itemName: '', plus: '0', extraDice: '', extraType: 'fire', attunement: false, chargesMax: '', chargesRest: 'long', itemText: '', itemWeight: '',
  };
  /** A weapon's "+1" (to hit and damage) or armor's "+1" (AC) as one choice; any other bonus gets its own group. */
  function splitPlus(kind, mods) {
    const stats = kind === 'weapon' ? ['toHit', 'damage'] : kind === 'armor' || kind === 'shield' ? ['ac'] : [];
    const found = stats.map((s) => mods.find((m) => m.stat === s && m.value >= 1 && m.value <= 3));
    if (!stats.length || found.some((m) => !m || m.value !== found[0].value)) return ['0', mods];
    return [String(found[0].value), mods.filter((m) => !found.includes(m))];
  }
  function fieldsOf(def) {
    const [plus, rest] = splitPlus(def.kind, def.modifiers || []);
    const s = def.stats || {};
    const f = {
      ...START, itemKind: def.kind === 'shield' ? 'armor' : def.kind, weaponId: def.kind === 'weapon' ? (def.bases ? 'any' : def.base || 'own') : '', armorId: def.kind === 'shield' ? 'shield' : def.kind === 'armor' ? (def.bases ? 'any' : def.base || 'own') : '',
      ...(Array.isArray(def.bases) ? Object.fromEntries(def.bases.map((x) => [`anyBase-${x}`, true])) : {}),
      itemMagic: true, entryName: def.name, itemName: def.name, gearName: def.name, gearUse: def.consumable ? 'consumable' : 'gear', gearQty: String(def.qty || 1), plus,
      attunement: !!def.attunement, chargesMax: def.charges ? String(def.charges.max) : '', chargesRest: (def.charges || { recharge: 'long' }).recharge, itemText: def.text || '', itemWeight: def.weight === undefined ? '' : String(def.weight),
      extraDice: ((def.extra || [])[0] || { dice: '' }).dice, extraType: ((def.extra || [])[0] || { type: 'fire' }).type,
    };
    if (def.stats && def.kind === 'weapon') {
      Object.assign(f, { 'w-cat': s.cat, 'w-kind': s.kind, 'w-dice': s.dice, 'w-type': s.type, 'w-range': s.range || '', 'w-versatile': s.versatile || '' });
      s.props.forEach((p) => { f[`w-prop-${p}`] = true; });
    }
    if (def.stats && def.kind === 'armor') Object.assign(f, { 'a-cat': s.cat, 'a-base': String(s.base), 'a-str': s.str ? String(s.str) : '', 'a-stealth': !!s.stealth });
    addBonuses(f, rest);
    return f;
  }
  /** The answers as a def (checked by K.checkEntry before it is used). more: extra damage the form doesn't show. */
  function defFrom(f, name, more) {
    const kind = kindOf(f);
    const plus = Number(f.plus);
    const stats = kind === 'weapon' ? ['toHit', 'damage'] : ['ac'];
    const magic = f.itemMagic || kind === 'accessory' || f[`${kind}Id`] === 'own';
    const def = { name, kind };
    if (kind === 'weapon' && f.weaponId === 'any') def.bases = anyBases(f);
    else if (kind === 'weapon' && f.weaponId !== 'own') def.base = f.weaponId;
    if (kind === 'armor' && f.armorId === 'any') def.bases = anyBases(f);
    else if (kind === 'armor' && f.armorId !== 'own') def.base = f.armorId;
    if (isOwn(f, 'weapon')) def.stats = { cat: f['w-cat'], kind: f['w-kind'], dice: val(f, 'w-dice'), type: f['w-type'], props: PROPS.filter((p) => f[`w-prop-${p}`]), range: val(f, 'w-range'), versatile: val(f, 'w-versatile') };
    if (isOwn(f, 'armor')) def.stats = { cat: f['a-cat'], base: whole(f, 'a-base'), str: whole(f, 'a-str') || 0, stealth: !!f['a-stealth'] };
    if (kind === 'gear' && f.gearUse === 'consumable') def.consumable = true;
    if (!magic) return def;
    if (val(f, 'itemWeight')) def.weight = Number(val(f, 'itemWeight'));
    const usesPlus = plus && ['weapon', 'armor', 'shield'].includes(kind);
    return {
      ...def, modifiers: kind === 'gear' ? [] : [...(usesPlus ? stats.map((stat) => ({ stat, value: plus })) : []), ...bonusesFrom(f)],
      extra: kind === 'weapon' && val(f, 'extraDice') ? [{ dice: val(f, 'extraDice'), type: f.extraType }, ...(more || [])] : [],
      attunement: !!f.attunement, charges: whole(f, 'chargesMax') ? { max: whole(f, 'chargesMax'), recharge: f.chargesRest } : null, text: val(f, 'itemText'),
    };
  }

  // ---------- Steps ----------

  const weaponStep = {
    title: 'The weapon’s numbers',
    when: ({ fields: f }) => isOwn(f, 'weapon'),
    rerenderOnChange: onSelect,
    actions: { ...rowActions },
    render: ({ fields: f }) => `
      ${select(f, 'w-cat', 'Category', [['simple', 'Simple weapon'], ['martial', 'Martial weapon']], { narrow: true })}
      ${select(f, 'w-kind', 'Melee or ranged', [['melee', 'Melee'], ['ranged', 'Ranged']], { narrow: true })}
      ${input(f, 'w-dice', 'Damage dice', { max: 6, narrow: true, hint: 'For example 1d8.' })}
      ${select(f, 'w-type', 'Damage type', K.DAMAGE.map((x) => [x, cap(x)]), { narrow: true })}
      ${group('Properties', PROPS.map((p) => tick(f, `w-prop-${p}`, WASD.WEAPON_PROPS[p])).join(''))}
      ${f['w-kind'] === 'ranged' || f['w-prop-thrown'] ? input(f, 'w-range', 'Range, in feet', { max: 9, narrow: true, hint: 'Normal and long range, for example 20/60.' }) : ''}
      ${f['w-prop-versatile'] ? input(f, 'w-versatile', 'Damage dice with two hands', { max: 6, narrow: true }) : ''}`,
    validate({ fields: f }) {
      if (!DICE.test(val(f, 'w-dice'))) return { message: 'Write the damage dice like 1d8 (d4, d6, d8, d10, d12 or d20).', field: 'w-dice' };
      if ((f['w-kind'] === 'ranged' || f['w-prop-thrown']) && !/^\d{1,4}(\/\d{1,4})?$/.test(val(f, 'w-range'))) return { message: 'Write the range like 20/60.', field: 'w-range' };
      return f['w-prop-versatile'] && !DICE.test(val(f, 'w-versatile')) ? { message: 'Write the two-handed dice like 1d10.', field: 'w-versatile' } : null;
    },
  };
  const armorStep = {
    title: 'The armor’s numbers',
    when: ({ fields: f }) => isOwn(f, 'armor'),
    actions: { ...rowActions },
    render: ({ fields: f }) => `
      ${select(f, 'a-cat', 'Kind of armor', [['light', 'Light: adds your Dexterity modifier'], ['medium', 'Medium: adds Dexterity, 2 at most'], ['heavy', 'Heavy: no Dexterity']])}
      ${number(f, 'a-base', 'Armor Class', { min: 10, max: 25, hint: 'The number before Dexterity, for example 13.' })}
      ${number(f, 'a-str', 'Strength needed (optional)', { min: 1, max: 30 })}
      ${tick(f, 'a-stealth', 'Disadvantage on Stealth checks')}`,
    validate({ fields: f }) {
      const ac = whole(f, 'a-base');
      if (!(ac >= 10 && ac <= 25)) return { message: 'Enter the Armor Class, a whole number from 10 to 25.', field: 'a-base' };
      const str = whole(f, 'a-str');
      return val(f, 'a-str') && !(str >= 1 && str <= 30) ? { message: 'Enter a whole number from 1 to 30, or leave it empty.', field: 'a-str' } : null;
    },
  };
  const weightField = (f) => number(f, 'itemWeight', 'Weight in pounds (optional)', { max: 9999, step: 0.25, hint: 'Only used if you track weight.' });
  const weightError = (f) => { const w = Number(val(f, 'itemWeight')); return val(f, 'itemWeight') && !(w >= 0 && w <= 9999) ? { message: 'Enter a weight from 0 to 9999.', field: 'itemWeight' } : null; };
  /** Bonuses, attunement, charges and text. top: fields to show first (the name, how many). make: the def, for the last check. */
  const magicStep = ({ when, top = () => '', check = () => null, make }) => ({
    title: 'Name, bonuses and magic',
    when,
    rerenderOnChange: onSelect,
    actions: rowActions,
    render: ({ fields: f }) => {
      const kind = kindOf(f);
      return `
        ${top(f)}
        ${kind === 'weapon' ? select(f, 'plus', 'Magic bonus to hit and damage', [['0', 'None'], ['1', '+1'], ['2', '+2'], ['3', '+3']], { narrow: true }) : ''}
        ${kind === 'armor' || kind === 'shield' ? select(f, 'plus', 'Magic bonus to AC', [['0', 'None'], ['1', '+1'], ['2', '+2'], ['3', '+3']], { narrow: true, hint: kind === 'shield' ? 'On top of the +2 every shield gives.' : undefined }) : ''}
        ${kind === 'weapon' ? input(f, 'extraDice', 'Extra damage dice (optional)', { max: 6, narrow: true, hint: 'For example 2d6. Added to every hit with this weapon.' }) + select(f, 'extraType', 'Extra damage type', K.DAMAGE.map((x) => [x, cap(x)]), { narrow: true }) : ''}
        ${kind === 'gear' ? '<p class="hint">Gear can’t be equipped, so it has no bonuses. For a ring, cloak or wand with a bonus, choose “Worn or held item”.</p>' : `
        <h3>${kind === 'accessory' ? 'Bonuses' : 'Other bonuses'}</h3>
        <p class="hint">They count while the item is equipped.</p>
        ${bonusRows(f, { sets: true, weapon: kind === 'weapon' })}`}
        <h3>Magic</h3>
        ${tick(f, 'attunement', 'Needs attunement')}
        ${number(f, 'chargesMax', 'Charges or uses (optional)', { min: 1, max: 99, hint: 'They get a counter on the Combat card.' })}
        ${select(f, 'chargesRest', 'Charges come back', [['long', 'At dawn or after a long rest'], ['short', 'After a short or long rest'], ['none', 'I add them back myself']])}
        ${area(f, 'itemText', 'What it does (optional)', { rows: 4 })}
        ${weightField(f)}`;
    },
    validate({ fields: f }) {
      const e = check(f) || (kindOf(f) === 'gear' ? null : bonusError(f));
      if (e) return e;
      if (kindOf(f) === 'weapon' && val(f, 'extraDice') && !DICE.test(val(f, 'extraDice'))) return { message: 'Write the extra dice like 2d6.', field: 'extraDice' };
      const c = whole(f, 'chargesMax');
      if (val(f, 'chargesMax') && !(c >= 1 && c <= 99)) return { message: 'Enter a whole number from 1 to 99, or leave it empty.', field: 'chargesMax' };
      const last = weightError(f) || badText(f, ['itemText']);
      if (last) return last;
      const r = K.checkEntry('items', make(f));
      return r.error ? { message: r.error } : null;
    },
  });
  const nameCheck = (f, id) => {
    if (!slug(val(f, id))) return { message: 'Enter the item’s name.', field: id };
    return badText(f, [id]) ? { message: 'Leave out the characters < > and ` in the name.', field: id } : null;
  };
  const qtyField = (f) => `<div class="field"><label for="gearQty">How many</label>
    <input class="input" type="number" id="gearQty" name="gearQty" min="1" max="999" step="1" inputmode="numeric" value="${esc(f.gearQty)}"></div>`;
  const qtyError = (f) => { const q = whole(f, 'gearQty'); return q >= 1 && q <= 999 ? null : { message: 'Enter how many, a whole number from 1 to 999.', field: 'gearQty' }; };
  const useRadios = (f) => `<fieldset class="choices"><legend>Is it used up?</legend>
    <div class="choice choice--inline"><input type="radio" name="gearUse" id="gearUse-gear" value="gear"${f.gearUse !== 'consumable' ? ' checked' : ''}><label for="gearUse-gear">No, it is gear (rope, a lantern)</label></div>
    <div class="choice choice--inline"><input type="radio" name="gearUse" id="gearUse-consumable" value="consumable" aria-describedby="gearUse-hint"${f.gearUse === 'consumable' ? ' checked' : ''}><label for="gearUse-consumable">Yes, it is used up (arrows, potions)</label></div>
    <p class="hint" id="gearUse-hint">Ammunition is counted down as you attack: arrows for a bow, bolts for a crossbow, bullets for a sling. You can choose other ammunition under the attack on the Combat card.</p>
  </fieldset>`;
  /** The kind of item and the list for a weapon or armor. facts(kind, data): the text under the list. */
  /** In the pack form: the weapons or armors an "any" item can be, ticked (none ticked: any). */
  const anyFields = (f) => {
    const table = f.itemKind === 'weapon' ? WASD.WEAPONS : WASD.ARMOR.filter((a) => a.cat !== 'shield');
    return `<fieldset class="choices form-group"><legend>Which ${f.itemKind === 'weapon' ? 'weapons' : 'armor'} it can be</legend><p class="hint">Tick none for any. The player picks one when adding the item.</p>
      ${table.map((x) => tick(f, `anyBase-${x.id}`, x.name)).join('')}</fieldset>`;
  };
  const anyBases = (f) => {
    const table = f.itemKind === 'weapon' ? WASD.WEAPONS : WASD.ARMOR.filter((a) => a.cat !== 'shield');
    const ticked = table.filter((x) => f[`anyBase-${x.id}`]).map((x) => x.id);
    return ticked.length ? ticked : 'any';
  };
  function kindFields(f, { packs, facts, any }) {
    const radio = (v, label) => `<div class="choice choice--inline"><input type="radio" name="itemKind" id="itemKind-${v}" value="${v}"${f.itemKind === v ? ' checked' : ''}><label for="itemKind-${v}">${label}</label></div>`;
    const anyOption = (current, what) => (any ? `<option value="any"${current === 'any' ? ' selected' : ''}>Any of several ${what} (the player picks when adding it)</option>` : '');
    const list = { weapon: [WASD.weaponData(f.weaponId), 'Weapon', 'weaponId', weaponOptions(f.weaponId) + ownOption(f.weaponId, 'Another weapon (enter its numbers)') + anyOption(f.weaponId, 'weapons'), 'Weapons from the free rules (SRD). Its attack appears on the Combat card while it is equipped.'],
      armor: [WASD.armorData(f.armorId), 'Armor or shield', 'armorId', armorOptions(f.armorId) + ownOption(f.armorId, 'Other armor (enter its numbers)') + anyOption(f.armorId, 'armors'), 'Armor from the free rules (SRD). Only one suit of armor can be equipped at a time.'] }[f.itemKind];
    return `<fieldset class="choices"><legend>Kind of item</legend>${radio('weapon', 'Weapon')}${radio('armor', 'Armor or shield')}${radio('accessory', 'Worn or held item (ring, cloak, wand)')}${radio('gear', 'Other item')}${packs ? radio('pack', 'From your content packs') : ''}</fieldset>
      ${list ? `<div class="field"><label for="${list[2]}">${list[1]}</label>
        <select class="input" id="${list[2]}" name="${list[2]}" aria-describedby="item-facts"><option value="">Choose</option>${list[3]}</select></div>
        <p class="hint" id="item-facts">${esc(f[list[2]] === 'own' ? 'You enter its numbers on the next step.' : f[list[2]] === 'any' ? 'Its numbers come from the one the player picks.' : list[0] ? facts(f.itemKind, list[0]) : list[4])}</p>
        ${f[list[2]] === 'any' ? anyFields(f) : ''}` : ''}`;
  }
  const kindError = (f) => {
    if (f.itemKind === 'weapon' && !['own', 'any'].includes(f.weaponId) && !WASD.weaponData(f.weaponId)) return { message: 'Choose a weapon.', field: 'weaponId' };
    if (f.itemKind === 'armor' && !['own', 'any'].includes(f.armorId) && !WASD.armorData(f.armorId)) return { message: 'Choose armor or a shield.', field: 'armorId' };
    if (f[`${f.itemKind}Id`] === 'any' && Array.isArray(anyBases(f)) && anyBases(f).length === 1) return { message: 'Tick two or more, or none for any.', field: `anyBase-${anyBases(f)[0]}` };
    return null;
  };
  const baseFacts = (kind, s) => (kind === 'weapon' ? weaponText(s) : armorText(s));

  // ---------- Add an item, Edit (Equipment card) ----------

  /** A button in the Library (js/pages/library.js) says which item it is about: data-weapon, data-armor or data-pack-item. */
  const presetOf = ({ weapon, armor, packItem }) => (weapon ? { itemKind: 'weapon', weaponId: weapon } : armor ? { itemKind: 'armor', armorId: armor } : packItem ? { itemKind: 'pack', packItem } : {});
  WASD.actions['item-new'] = (btn) => {
    const named = (f) => ['accessory', 'gear'].includes(f.itemKind);
    /** Has the player asked for more than the plain item? */
    const special = (f) => f.itemKind !== 'pack' && (f.itemMagic || f.itemKind === 'accessory' || isOwn(f, 'weapon') || isOwn(f, 'armor'));
    const nameOf = (f) => (named(f) ? val(f, 'gearName') : special(f) ? val(f, 'itemName') || baseName(f) : baseName(f));
    const packItem = (f) => K.items().find((x) => x.name === f.packItem);
    WASD.wizard.open({
      title: 'Add an item',
      finishLabel: 'Add item',
      opener: btn,
      initial: { ...START, ...presetOf(btn.dataset) },
      steps: [
        {
          title: 'Choose the item',
          rerenderOnChange: (el) => onSelect(el),
          // Checking "magic" adds a step after this one.
          actions: { toggle: rowActions.toggle },
          render({ fields: f }) {
            const def = packItem(f);
            return `${kindFields(f, { packs: K.items().length > 0, facts: (kind, s) => `${baseFacts(kind, s)} ${profText(kind, s)}` })}
              ${named(f) ? `<div class="field"><label for="gearName">Item name</label>
                <input class="input" type="text" id="gearName" name="gearName" maxlength="${K.MAX.name}" autocomplete="off" value="${esc(f.gearName)}"></div>` : ''}
              ${f.itemKind === 'gear' ? qtyField(f) + useRadios(f) : ''}
              ${f.itemKind === 'pack' ? `<div class="field"><label for="packItem">Item</label>
                <select class="input" id="packItem" name="packItem" aria-describedby="item-facts"><option value="">Choose</option>${K.items().map((x) => `<option value="${esc(x.name)}"${f.packItem === x.name ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div>
                <p class="hint pre-line" id="item-facts">${esc(def ? `${describe(def)}${def.text ? `\n${def.text}` : ''} From your pack ${def.pack}.` : 'Items you added on the Content packs page.')}</p>
                ${def && def.bases ? `<div class="field"><label for="packBase">Which ${def.kind === 'weapon' ? 'weapon' : 'armor'} is it?</label>
                  <select class="input" id="packBase" name="packBase"><option value="">Choose</option>${basesOf(def).map((x) => `<option value="${x.id}"${f.packBase === x.id ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div>` : ''}` : ''}
              ${['weapon', 'armor'].includes(f.itemKind) && f[`${f.itemKind}Id`] !== 'own' ? tick(f, 'itemMagic', 'It is magic, or has its own name') : ''}
              ${f.itemKind === 'gear' ? tick(f, 'itemMagic', 'It has charges or a description') : ''}`;
          },
          validate({ fields: f }) {
            if (f.itemKind === 'pack') {
              const d = packItem(f);
              if (!d) return { message: 'Choose an item.', field: 'packItem' };
              return d.bases && !basesOf(d).some((x) => x.id === f.packBase) ? { message: `Choose which ${d.kind === 'weapon' ? 'weapon' : 'armor'} it is.`, field: 'packBase' } : null;
            }
            const e = kindError(f) || (named(f) && nameCheck(f, 'gearName')) || (f.itemKind === 'gear' && qtyError(f)) || null;
            // The name starts as the weapon's or armor's own.
            if (!e && special(f) && !named(f) && f.namedFor !== baseName(f)) { f.itemName = baseName(f); f.namedFor = baseName(f); }
            return e;
          },
        },
        weaponStep,
        armorStep,
        magicStep({
          when: ({ fields: f }) => special(f),
          top: (f) => (named(f) ? '' : input(f, 'itemName', 'Item name', { max: K.MAX.name })),
          check: (f) => (named(f) ? null : nameCheck(f, 'itemName')),
          make: (f) => defFrom(f, nameOf(f)),
        }),
      ],
      onFinish({ fields: f }) {
        let def = f.itemKind === 'pack' ? packItem(f) : K.checkEntry('items', defFrom(f, nameOf(f))).value;
        if (def.bases) { def = { ...def, base: f.packBase }; delete def.bases; } // the one the player picked
        WASD.updateCharacter((raw) => give(raw, def, f.itemKind === 'gear' ? whole(f, 'gearQty') : 1));
        const where = def.kind === 'gear' ? (def.consumable ? ' It is on the Currency & consumables tab.' : '') : ` Press Equip to use it${def.attunement ? ', and Attune for its magic' : ''}.`;
        WASD.announce(`${def.name} added to your items.${where}`);
      },
      onCancel() { WASD.announce('No item added.'); },
    });
  };

  WASD.actions['item-edit'] = (btn) => {
    const find = (raw) => raw.equipment.items.find((i) => i.id === btn.dataset.item);
    const item = find(WASD.raw);
    if (!item) return;
    const old = defOf(item);
    // What it is based on isn't changed here. An older custom item can have no base the app knows: any will do for the check.
    const known = old.stats || old.base ? old : { ...old, base: old.kind === 'weapon' ? 'club' : old.kind === 'armor' ? 'leather' : undefined };
    const counted = item.kind === 'gear' || item.qty > 1;
    const make = (f) => defFrom(f, val(f, 'itemName'), (old.extra || []).slice(1));
    WASD.wizard.open({
      title: `Edit ${item.name}`,
      finishLabel: 'Save item',
      opener: btn,
      initial: fieldsOf(known),
      steps: [weaponStep, armorStep, magicStep({
        top: (f) => input(f, 'itemName', 'Item name', { max: K.MAX.name }) + (counted ? qtyField(f) : ''),
        check: (f) => nameCheck(f, 'itemName') || (counted && !(item.consumable && val(f, 'gearQty') === '0') ? qtyError(f) : null),
        make,
      })],
      onFinish({ fields: f }) {
        const { value } = K.checkEntry('items', make(f));
        const before = WASD.character;
        WASD.updateCharacter((raw) => {
          const mine = find(raw);
          const armor = mine.armor;
          applyDef(raw, mine, value);
          // A character from before items could be renamed: remember which weapon or armor this is.
          if (old.base && !mine.srd) [mine, ...raw.combat.attacks.filter((a) => a.itemId === mine.id)].forEach((x) => { x.srd = old.base; });
          if (mine.kind === 'armor' && !value.stats) mine.armor = armor; // an older item can have numbers of its own
          if (counted) mine.qty = whole(f, 'gearQty');
        });
        WASD.announce(`${value.name} saved.${changes(before)}`);
      },
      onCancel() { WASD.announce(`${item.name} not changed.`); },
    });
  };

  /** What equipping, attuning or editing changed, in words. all: say Armor Class and speed even when they are the same. */
  function changes(before, all) {
    const a = before.combat;
    const b = WASD.character.combat;
    const list = [(all || a.armorClass !== b.armorClass) && `Armor Class ${b.armorClass}`, (all || a.speed !== b.speed) && `Speed ${b.speed} feet`, a.hp.max !== b.hp.max && `Max HP ${b.hp.max}`,
      ...WASD.character.abilities.filter((x, i) => x.score !== before.abilities[i].score).map((x) => `${x.name} ${x.score}`)].filter(Boolean);
    return list.length ? ` ${list.join(', ')}.` : '';
  }

  // ---------- Content pack form ----------

  F.item = ({ opener, entry }) => {
    const from = (f) => defFrom({ ...f, itemMagic: true }, val(f, 'entryName'), ((entry || {}).extra || []).slice(1));
    WASD.wizard.open({
      title: entry ? `Edit ${entry.name}` : 'Add an item to a pack',
      finishLabel: 'Save item',
      opener,
      initial: entry ? fieldsOf(entry) : { ...START, ...E.firstPack(), entryName: '' },
      steps: [
        {
          title: 'Name and kind',
          rerenderOnChange: onSelect,
          actions: { toggle: rowActions.toggle }, // the weapons or armors an "any" item can be
          render: ({ fields: f }) => `
            ${entry ? '<p>Characters that already have this item keep their own copy. Change those with Edit on the Equipment card.</p>' : E.packFields(f)}
            ${input(f, 'entryName', 'Item name', { max: K.MAX.name })}
            ${kindFields(f, { facts: baseFacts, any: true })}
            ${f.itemKind === 'gear' ? useRadios(f) : ''}`,
          validate: ({ fields: f }) => (!entry && E.packError(f)) || E.nameError(f, 'items', '', entry) || kindError(f),
        },
        weaponStep,
        armorStep,
        { ...magicStep({ make: from }), title: 'Bonuses and magic (optional)' },
        {
          title: 'Review',
          render({ fields: f }) {
            const { value, error } = K.checkEntry('items', from(f));
            return error ? `<p>${esc(error)}</p>` : `<p><strong>${esc(value.name)}</strong><br>${esc(describe(value))}</p>${value.text ? `<p class="pre-line">${esc(value.text)}</p>` : ''}
              <p class="hint">To use it, press Add an item on the Equipment card and choose “From your content packs”.</p>`;
          },
          validate({ fields: f }) { const r = K.checkEntry('items', from(f)); return r.error ? { message: r.error } : null; },
        },
      ],
      onFinish({ fields: f }) {
        const { value } = K.checkEntry('items', from(f));
        const pack = E.store('items', f, value, entry);
        WASD.announce(pack ? `${value.name} saved in ${pack}.` : F.SAVE_FAILED);
      },
      onCancel() { WASD.announce(entry ? `${entry.name} not changed.` : 'No item added.'); },
    });
  };

  WASD.items = { give, take, describe, magicText, changes };
})(window.WASD);
