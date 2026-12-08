/*
 * EQUIPMENT CARD: three tabs.
 *   Items                  what you carry, with an Equipped button on armor, shields, weapons and
 *                          accessories, Remove on every item, and "Add an item" (an SRD weapon or
 *                          armor from js/data/equipment.js, a shield, or any other item)
 *   Modifiers              what equipped items add (+1 AC, +5 Speed, +3 Strength ...)
 *   Currency & consumables coins, and things you use up (arrows, potions)
 * OWNER: Person C
 *
 * Equipping changes the character through WASD.updateCharacter(), and rules.js
 * recalculates AC, attacks, speed and ability scores from the EQUIPPED items.
 */
(function (WASD) {
  'use strict';

  const EQUIPPABLE = ['armor', 'shield', 'weapon', 'accessory'];
  const COINS = [
    { key: 'pp', name: 'Platinum' },
    { key: 'gp', name: 'Gold' },
    { key: 'sp', name: 'Silver' },
    { key: 'cp', name: 'Copper' },
  ];

  const findItem = (raw, id) => raw.equipment.items.find((i) => i.id === id);

  WASD.actions['equip-toggle'] = (el) => {
    const id = el.dataset.item;
    let nowEquipped;
    let swapped = '';
    let itemName = '';
    WASD.updateCharacter((raw) => {
      const item = findItem(raw, id);
      itemName = item.name;
      item.equipped = !item.equipped;
      nowEquipped = item.equipped;
      // You can only wear one suit of armor at a time.
      if (item.equipped && item.armor) {
        raw.equipment.items.forEach((o) => {
          if (o !== item && o.armor && o.equipped) { o.equipped = false; swapped = ` ${o.name} unequipped.`; }
        });
      }
    });
    const c = WASD.character.combat;
    WASD.announce(`${itemName} ${nowEquipped ? 'equipped' : 'unequipped'}.${swapped} Armor Class ${c.armorClass}, Speed ${c.speed} feet.`);
  };

  WASD.actions['coin-minus'] = (el) => changeCoin(el.dataset.coin, -1);
  WASD.actions['coin-plus'] = (el) => changeCoin(el.dataset.coin, 1);
  function changeCoin(key, delta) {
    const coin = COINS.find((c) => c.key === key);
    if (WASD.raw.equipment.coins[key] + delta < 0) {
      WASD.announce(`No ${coin.name.toLowerCase()} left to remove.`);
      return;
    }
    WASD.updateCharacter((raw) => { raw.equipment.coins[key] += delta; });
    WASD.announce(`${coin.name} ${WASD.raw.equipment.coins[key]}.`);
  }

  // Announce the count read AFTER the change: the item object can be the one
  // updateCharacter just changed, so "qty - 1" here would count twice.
  WASD.actions['item-use'] = (el) => {
    const id = el.dataset.item;
    const item = findItem(WASD.raw, id);
    if (item.qty <= 0) { WASD.announce(`No ${item.name} left.`); return; }
    WASD.updateCharacter((raw) => { findItem(raw, id).qty -= 1; });
    WASD.announce(`${item.name}: used one. ${findItem(WASD.raw, id).qty} left.`);
  };
  // A shield (2014 rules, SRD 5.1): +2 AC while you wield it, on top of armor. Added unequipped.
  WASD.actions['shield-add'] = () => {
    if (WASD.raw.equipment.items.some((i) => i.kind === 'shield')) return;
    WASD.updateCharacter((raw) => {
      raw.equipment.items.push({ id: 'shield', name: 'Shield', kind: 'shield', qty: 1, equipped: false, modifiers: [{ stat: 'ac', value: 2 }] });
    });
    WASD.announce('Shield added to your items. Press Equip to wield it for +2 AC.');
    const btn = document.getElementById('equip-shield');
    if (btn) btn.focus(); // the Add button is gone now
  };
  WASD.actions['item-add'] = (el) => {
    const id = el.dataset.item;
    WASD.updateCharacter((raw) => { findItem(raw, id).qty += 1; });
    const item = findItem(WASD.raw, id);
    WASD.announce(`${item.name}: added one. ${item.qty} now.`);
  };

  /*
   * Add an item: an SRD weapon (adds its attack too), an SRD armor or shield, or any other item.
   * Added unequipped; press Equip to use it.
   */
  const slugId = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item';
  function uniqueId(raw, base) {
    const taken = (id) => raw.equipment.items.some((i) => i.id === id) || raw.combat.attacks.some((a) => a.id === id);
    let id = base; let n = 2;
    while (taken(id)) id = `${base}-${n++}`;
    return id;
  }
  const weaponOptions = (current) => [['simple', 'melee', 'Simple melee'], ['simple', 'ranged', 'Simple ranged'], ['martial', 'melee', 'Martial melee'], ['martial', 'ranged', 'Martial ranged']]
    .map(([cat, kind, label]) => `<optgroup label="${label}">${WASD.WEAPONS.filter((w) => w.cat === cat && w.kind === kind)
      .map((w) => `<option value="${w.id}"${current === w.id ? ' selected' : ''}>${WASD.esc(w.name)}</option>`).join('')}</optgroup>`).join('');
  const armorOptions = (current) => [['light', 'Light armor'], ['medium', 'Medium armor'], ['heavy', 'Heavy armor'], ['shield', 'Shield']]
    .map(([cat, label]) => `<optgroup label="${label}">${WASD.ARMOR.filter((a) => a.cat === cat)
      .map((a) => `<option value="${a.id}"${current === a.id ? ' selected' : ''}>${WASD.esc(a.name)}</option>`).join('')}</optgroup>`).join('');

  /** What the chosen weapon or armor does, in words, and whether this character is proficient. */
  function itemFacts(kind, id) {
    const ch = WASD.character;
    const cls = WASD.classData[ch.identity.className] || {};
    if (kind === 'weapon') {
      const w = WASD.weaponData(id);
      if (!w) return '';
      const profs = [...(cls.weaponProf || [])];
      const race = WASD.raceData[ch.identity.race];
      if (race && race.weaponProf) profs.push(...race.weaponProf);
      const sub = race && race.subraces.find((x) => x.name === ch.identity.subrace);
      if (sub && sub.weaponProf) profs.push(...sub.weaponProf);
      const prof = !cls.weaponProf || profs.includes(w.cat) || profs.includes(w.id);
      return `${w.dice} ${w.type}. ${w.cat === 'simple' ? 'Simple' : 'Martial'} ${w.kind} weapon.${w.props.length ? ` ${WASD.weaponPropsText(w)}.` : ''}${w.special ? ` ${w.special}` : ''} ${prof ? `${ch.identity.name} is proficient.` : `${ch.identity.name} is not proficient (no proficiency bonus to hit).`}`;
    }
    const a = WASD.armorData(id);
    if (!a) return '';
    const sub = WASD.classData[ch.identity.className] && WASD.classData[ch.identity.className].subclass;
    const profs = [...(cls.armorProf || []), ...(sub && sub.name === ch.identity.subclass && sub.armorProf ? sub.armorProf : [])];
    const prof = !cls.armorProf || profs.includes(a.cat);
    const ac = a.cat === 'shield' ? '+2 AC while you hold it' : a.cat === 'heavy' ? `AC ${a.base}` : a.maxDex === 2 ? `AC ${a.base} + Dex modifier (max 2)` : `AC ${a.base} + Dex modifier`;
    return `${ac}.${a.str ? ` Needs Strength ${a.str}, or your speed drops by 10 feet.` : ''}${a.stealth ? ' Disadvantage on Stealth checks.' : ''} ${prof ? `${ch.identity.name} is proficient.` : `${ch.identity.name} is not proficient: disadvantage on Strength and Dexterity rolls, and no spellcasting while wearing it.`}`;
  }

  WASD.actions['item-new'] = (btn) => {
    WASD.wizard.open({
      title: 'Add an item',
      finishLabel: 'Add item',
      opener: btn,
      initial: { itemKind: 'weapon', weaponId: '', armorId: '', gearName: '', gearQty: '1', gearUse: 'gear' },
      steps: [{
        title: 'Choose the item',
        rerenderOnChange: true,
        render({ fields: f }) {
          const radio = (v, label) => `<div class="choice choice--inline"><input type="radio" name="itemKind" id="itemKind-${v}" value="${v}"${f.itemKind === v ? ' checked' : ''}><label for="itemKind-${v}">${label}</label></div>`;
          let body = '';
          if (f.itemKind === 'weapon') {
            body = `<div class="field"><label for="weaponId">Weapon</label>
              <select class="input" id="weaponId" name="weaponId" aria-describedby="item-facts"><option value="">Choose</option>${weaponOptions(f.weaponId)}</select></div>
              <p class="hint" id="item-facts">${WASD.esc(f.weaponId ? itemFacts('weapon', f.weaponId) : 'Weapons from the free rules (SRD). Its attack appears on the Combat card while it is equipped.')}</p>`;
          } else if (f.itemKind === 'armor') {
            body = `<div class="field"><label for="armorId">Armor or shield</label>
              <select class="input" id="armorId" name="armorId" aria-describedby="item-facts"><option value="">Choose</option>${armorOptions(f.armorId)}</select></div>
              <p class="hint" id="item-facts">${WASD.esc(f.armorId ? itemFacts('armor', f.armorId) : 'Armor from the free rules (SRD). Only one suit of armor can be equipped at a time.')}</p>`;
          } else {
            body = `<div class="field"><label for="gearName">Item name</label>
              <input class="input" type="text" id="gearName" name="gearName" maxlength="40" autocomplete="off" value="${WASD.esc(f.gearName)}"></div>
              <div class="field"><label for="gearQty">How many</label>
              <input class="input" type="number" id="gearQty" name="gearQty" min="1" max="999" step="1" inputmode="numeric" value="${WASD.esc(f.gearQty)}"></div>
              <fieldset class="choices"><legend>Is it used up?</legend>
                <div class="choice choice--inline"><input type="radio" name="gearUse" id="gearUse-gear" value="gear"${f.gearUse !== 'consumable' ? ' checked' : ''}><label for="gearUse-gear">No, it is gear (rope, a lantern)</label></div>
                <div class="choice choice--inline"><input type="radio" name="gearUse" id="gearUse-consumable" value="consumable"${f.gearUse === 'consumable' ? ' checked' : ''}><label for="gearUse-consumable">Yes, it is used up (arrows, potions)</label></div>
              </fieldset>`;
          }
          return `<fieldset class="choices"><legend>Kind of item</legend>${radio('weapon', 'Weapon')}${radio('armor', 'Armor or shield')}${radio('gear', 'Other item')}</fieldset>${body}`;
        },
        validate({ fields: f }) {
          if (f.itemKind === 'weapon' && !WASD.weaponData(f.weaponId)) return { message: 'Choose a weapon.', field: 'weaponId' };
          if (f.itemKind === 'armor' && !WASD.armorData(f.armorId)) return { message: 'Choose armor or a shield.', field: 'armorId' };
          if (f.itemKind === 'gear') {
            const name = String(f.gearName || '').trim();
            if (!name) return { message: 'Enter the item’s name.', field: 'gearName' };
            if (/[<>`]/.test(name)) return { message: 'Leave out the characters < > and ` in the name.', field: 'gearName' };
            const q = Number(f.gearQty);
            if (!Number.isInteger(q) || q < 1 || q > 999) return { message: 'Enter how many, a whole number from 1 to 999.', field: 'gearQty' };
          }
          return null;
        },
      }],
      onFinish({ fields: f }) {
        let name = '';
        WASD.updateCharacter((raw) => {
          if (f.itemKind === 'weapon') {
            const w = WASD.weaponData(f.weaponId);
            const id = uniqueId(raw, w.id);
            name = w.name;
            raw.equipment.items.push({ id, srd: w.id, name: w.name, kind: 'weapon', qty: 1, equipped: false, modifiers: [] });
            raw.combat.attacks.push({ id, itemId: id, srd: w.id, name: w.name,
              ability: w.props.includes('finesse') ? 'finesse' : w.kind === 'ranged' ? 'dex' : 'str',
              damage: [{ dice: w.dice, type: w.type }], ...(w.kind === 'ranged' ? { range: `${w.range} ft` } : {}) });
          } else if (f.itemKind === 'armor') {
            const a = WASD.armorData(f.armorId);
            const id = uniqueId(raw, a.id);
            name = a.name;
            if (a.cat === 'shield') raw.equipment.items.push({ id, srd: a.id, name: a.name, kind: 'shield', qty: 1, equipped: false, modifiers: [{ stat: 'ac', value: 2 }] });
            else raw.equipment.items.push({ id, srd: a.id, name: a.name, kind: 'armor', qty: 1, equipped: false,
              armor: a.cat === 'heavy' ? { base: a.base, addDex: false } : { base: a.base, maxDex: a.maxDex }, modifiers: [] });
          } else {
            name = String(f.gearName).trim();
            const item = { id: uniqueId(raw, slugId(name)), name, kind: 'gear', qty: Number(f.gearQty) };
            if (f.gearUse === 'consumable') item.consumable = true;
            raw.equipment.items.push(item);
          }
        });
        const where = f.itemKind === 'gear' ? (f.gearUse === 'consumable' ? ' It is on the Currency & consumables tab.' : '') : ' Press Equip to use it.';
        WASD.announce(`${name} added to your items.${where}`);
      },
    });
  };

  // Remove an item (and a weapon's attack). Asks first.
  WASD.actions['item-remove'] = async (btn) => {
    const id = btn.dataset.item;
    const item = findItem(WASD.raw, id);
    if (!item) return;
    const ok = await WASD.confirm({ title: `Remove ${item.name}?`, message: `${item.name}${item.qty > 1 ? ` (all ${item.qty})` : ''} will be taken off this character.${item.kind === 'weapon' ? ' Its attack goes too.' : ''}`, confirmLabel: 'Remove', opener: btn });
    if (!ok) return;
    WASD.updateCharacter((raw) => {
      raw.equipment.items = raw.equipment.items.filter((i) => i.id !== id);
      raw.combat.attacks = raw.combat.attacks.filter((a) => a.itemId !== id);
    });
    const c = WASD.character.combat;
    WASD.announce(`${item.name} removed.${item.equipped && (item.armor || item.kind === 'shield') ? ` Armor Class ${c.armorClass}.` : ''}`);
    const next = document.getElementById('item-new');
    if (next) next.focus();
  };

  const removeBtn = (item) => `<button type="button" class="btn btn--small" id="remove-${item.id}" data-action="item-remove" data-item="${item.id}" aria-haspopup="dialog" aria-label="Remove ${WASD.esc(item.name)}">Remove</button>`;

  // ---------- Optional rule: carrying weight (SRD 5.1 Lifting and Carrying, Variant: Encumbrance) ----------
  let load = null; // the sheet's load, set when the card is drawn
  const LOAD_MODES = [['off', 'Off'], ['capacity', 'Carrying capacity'], ['variant', 'Variant: encumbrance']];
  const lb = (n) => `${Math.round(n * 100) / 100} lb`;
  const LOAD_STATE = {
    none: 'Not encumbered.',
    encumbered: 'Encumbered: speed −10 feet (included in your speed).',
    heavy: 'Heavily encumbered: speed −20 feet (included), and disadvantage on ability checks, attack rolls and saving throws that use Strength, Dexterity or Constitution.',
    over: 'Over your carrying capacity: you can only push, drag or lift this much, at a speed of 5 feet.',
  };
  WASD.inputs['load-mode'] = (el) => {
    WASD.updateCharacter((raw) => { raw.options = { ...(raw.options || {}), encumbrance: el.value }; });
    const l = WASD.character.equipment.load;
    WASD.announce(el.value === 'off' ? 'Weight tracking off.'
      : `Weight tracking on (${LOAD_MODES.find((m) => m[0] === el.value)[1].toLowerCase()}). Carrying ${lb(l.weight)} of ${lb(l.capacity)}.`);
  };
  // Weight of one item, typed by the player (for gear the SRD tables in the app don't cover).
  WASD.inputs['item-weight'] = (el) => {
    const v = String(el.value).trim();
    const n = Number(v);
    if (v !== '' && (!Number.isFinite(n) || n < 0 || n > 9999)) return; // wait for a usable number
    WASD.updateCharacter((raw) => {
      const item = findItem(raw, el.dataset.item);
      if (v === '') delete item.weight; else item.weight = n;
    });
  };
  function loadSection(h, ch) {
    const l = ch.equipment.load;
    const sel = `<div class="field">
        <label for="load-mode">Track weight (optional rule)</label>
        <select class="input" id="load-mode" data-input="load-mode" aria-describedby="load-hint">
          ${LOAD_MODES.map(([v, t]) => `<option value="${v}"${l.mode === v ? ' selected' : ''}>${t}</option>`).join('')}
        </select>
        <p class="hint" id="load-hint">Off by default. Carrying capacity is Strength × 15 lb; the encumbrance variant also slows you as you carry more.</p>
      </div>`;
    if (l.mode === 'off') return `<${h}>Carrying weight</${h}>${sel}`;
    const str = ch.abilities.find((a) => a.key === 'str').score;
    return `<${h}>Carrying weight</${h}>${sel}
      <p><strong>Carrying ${lb(l.weight)}</strong> of ${lb(l.capacity)} (Strength ${str} × 15). Push, drag or lift up to ${lb(l.pushDrag)}.</p>
      ${l.mode === 'variant' ? `<p class="hint">Encumbered above ${lb(l.encumberedAt)}; heavily encumbered above ${lb(l.heavyAt)}.</p>` : ''}
      <p class="load-state"><strong>Now:</strong> ${WASD.esc(l.state === 'none' ? (l.mode === 'capacity' ? 'Within your carrying capacity.' : LOAD_STATE.none) : LOAD_STATE[l.state])}</p>
      ${l.unweighed.length ? `<p class="hint">No weight yet for ${WASD.esc(l.unweighed.join(', '))}. Type it next to the item (from your book or your GM). Coins count 50 to the pound.</p>` : '<p class="hint">Coins count 50 to the pound.</p>'}`;
  }

  function itemRow(item) {
    const { esc } = WASD;
    const details = (item.modifiers || []).map(WASD.rules.formatModifier);
    if (item.attunement) details.push('requires attunement');
    const note = details.length ? ` <span class="muted">${esc(details.join(', '))}</span>` : '';
    // Visible text says what you'll do ("Equip") or what is true ("Equipped", with a CSS check mark).
    // The screen-reader name stays the same and aria-pressed carries the state, as a toggle button should.
    const btn = EQUIPPABLE.includes(item.kind) ? `
      <button type="button" class="btn btn--small btn--toggle" id="equip-${item.id}" data-action="equip-toggle"
              data-item="${item.id}" aria-pressed="${!!item.equipped}" aria-label="Equipped: ${esc(item.name)}">
        ${item.equipped ? 'Equipped' : 'Equip'}</button>` : '';
    const qty = item.qty > 1 ? ` <span class="tag">×${item.qty}</span>` : '';
    const w = load && load.mode !== 'off' ? load.weightOf[item.id] : undefined;
    const weight = load && load.mode !== 'off' ? `
      <span class="item-weight"><label for="weight-${item.id}">Weight of one, lb<span class="visually-hidden">: ${esc(item.name)}</span></label>
        <input class="input input--narrow" type="number" inputmode="decimal" min="0" max="9999" step="0.25" id="weight-${item.id}"
               data-input="item-weight" data-item="${item.id}" value="${w === null || w === undefined ? '' : w}"></span>` : '';
    return `<li class="item-row"><span>${esc(item.name)}${qty}${note}</span>${weight}<span class="item-row__buttons">${btn}${removeBtn(item)}</span></li>`;
  }

  WASD.registerCard({
    id: 'equipment',
    title: 'Equipment',
    icon: 'package',

    summary(ch) {
      const e = ch.equipment;
      const weapons = e.weaponNames.length ? e.weaponNames.join(', ') : 'No weapons equipped';
      return `${ch.combat.armorName} · ${weapons} · ${ch.equipment.coins.gp} gp`;
    },

    render(ch, ctx) {
      const { esc, rules } = WASD;
      const h = ctx.sub;
      const e = ch.equipment;

      // ----- Items tab -----
      // Each group is one block, so Compact mode can put them side by side. extra: a button under the list.
      const group = (title, list, extra) => (list.length || extra
        ? `<div>${list.length ? `<${h}>${title}</${h}><ul class="item-list">${list.map(itemRow).join('')}</ul>` : ''}${extra || ''}</div>` : '');
      const addShield = e.items.some((i) => i.kind === 'shield') ? '' : '<div class="button-row"><button type="button" class="btn btn--small" id="shield-add" data-action="shield-add">Add a shield (+2 AC)</button></div>';
      const gear = e.items.filter((i) => !EQUIPPABLE.includes(i.kind) && !i.consumable);
      load = ch.equipment.load;
      const items = `
        <p class="hint">Only equipped items count toward your stats.</p>
        <div class="button-row"><button type="button" class="btn btn--small" id="item-new" data-action="item-new" aria-haspopup="dialog">Add an item</button></div>
        <div class="item-groups">
        ${group('Armor', e.items.filter((i) => i.kind === 'armor'), addShield)}
        ${group('Shield', e.items.filter((i) => i.kind === 'shield'))}
        ${group('Weapons', e.items.filter((i) => i.kind === 'weapon'))}
        ${group('Accessories', e.items.filter((i) => i.kind === 'accessory'))}
        ${group('Gear', gear)}
        </div>
        ${loadSection(h, ch)}`;

      // ----- Modifiers tab -----
      const withMods = e.items.filter((i) => (i.modifiers || []).length);
      const totals = Object.keys(e.bonus).filter((k) => e.bonus[k] !== 0)
        .map((k) => rules.formatModifier({ stat: k, value: e.bonus[k] }));
      const modRows = withMods.map((i) => `
        <tr>
          <th scope="row">${esc(i.name)}</th>
          <td>${i.modifiers.map((m) => esc(rules.formatModifier(m))).join(', ')}</td>
          <td>${i.equipped ? '<span class="tag tag--on">Equipped</span>' : '<span class="tag">Not equipped</span>'}</td>
        </tr>`).join('');
      const modifiers = withMods.length ? `
        <table class="data-table">
          <caption class="visually-hidden">Item modifiers</caption>
          <thead><tr><th scope="col">Item</th><th scope="col">Modifier</th><th scope="col">Status</th></tr></thead>
          <tbody>${modRows}</tbody>
        </table>
        <p><strong>Active now:</strong> ${totals.length ? esc(totals.join(', ')) : 'none (nothing with modifiers is equipped)'}</p>`
        : '<p>No items have modifiers yet.</p>';

      // ----- Currency & consumables tab -----
      const coins = COINS.map((c) => `
        <li class="coin">
          <span class="coin__name">${c.name}</span>
          <span class="coin__count">${e.coins[c.key]}</span>
          <span class="coin__buttons">
            <button type="button" class="btn btn--icon btn--small" id="coin-minus-${c.key}" data-action="coin-minus" data-coin="${c.key}" aria-label="Remove 1 ${c.name.toLowerCase()}">${WASD.icon('minus')}</button>
            <button type="button" class="btn btn--icon btn--small" id="coin-plus-${c.key}" data-action="coin-plus" data-coin="${c.key}" aria-label="Add 1 ${c.name.toLowerCase()}">${WASD.icon('plus')}</button>
          </span>
        </li>`).join('');
      const consumables = e.items.filter((i) => i.consumable).map((i) => `
        <li class="item-row">
          <span>${esc(i.name)} <span class="tag">×${i.qty}</span></span>
          ${load && load.mode !== 'off' ? `<span class="item-weight"><label for="weight-${i.id}">Weight of one, lb<span class="visually-hidden">: ${esc(i.name)}</span></label>
            <input class="input input--narrow" type="number" inputmode="decimal" min="0" max="9999" step="0.25" id="weight-${i.id}" data-input="item-weight" data-item="${i.id}" value="${load.weightOf[i.id] === null ? '' : load.weightOf[i.id]}"></span>` : ''}
          <span class="item-row__buttons">
            <button type="button" class="btn btn--small" id="use-${i.id}" data-action="item-use" data-item="${i.id}" aria-label="Use one ${esc(i.name)}">Use one</button>
            <button type="button" class="btn btn--small" id="add-${i.id}" data-action="item-add" data-item="${i.id}" aria-label="Add one ${esc(i.name)}">Add one</button>
            ${removeBtn(i)}
          </span>
        </li>`).join('');
      const money = `
        <${h}>Currency</${h}>
        <ul class="coin-list">${coins}</ul>
        <${h}>Consumables</${h}>
        ${consumables ? `<ul class="item-list">${consumables}</ul>` : '<p>No consumables.</p>'}`;

      return WASD.tabs.render('equip', 'Equipment sections', [
        { id: 'items', label: 'Items', html: items },
        { id: 'modifiers', label: 'Modifiers', html: modifiers },
        { id: 'money', label: 'Currency & consumables', html: money },
      ]);
    },
  });
})(window.WASD);
