/*
 * EQUIPMENT CARD: three tabs.
 *   Items                  what you carry, with an Equipped button on armor, shields, weapons and
 *                          accessories, Attuned on magic items that need it, Edit and Remove on every
 *                          item, and "Add an item" (the dialogs are in js/play/item-dialogs.js)
 *   Modifiers              what equipped items add (+1 AC, +5 Speed, +3 Strength ...)
 *   Currency & consumables coins, and things you use up (arrows, potions): one at a time with the buttons
 *                          in each row, or any amount at once with the form under each list
 * OWNER: Person C
 *
 * Equipping changes the character through WASD.updateCharacter(), and rules.js
 * recalculates AC, attacks, speed, hit points and ability scores from the items in use: equipped, and
 * attuned if they need it.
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
    const before = WASD.character;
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
    const item = findItem(WASD.raw, id);
    const asleep = nowEquipped && item.attunement && !WASD.rules.isAttuned(item) ? ' Its magic needs attunement: press Attune.' : '';
    WASD.announce(`${itemName} ${nowEquipped ? 'equipped' : 'unequipped'}.${swapped}${WASD.items.changes(before, true)}${asleep}`);
  };
  // Attunement (SRD 5.1): takes a short rest, and no more than three items at once (more with a pack class rule).
  WASD.actions['attune-toggle'] = (el) => {
    const before = WASD.character;
    const item = findItem(WASD.raw, el.dataset.item);
    const on = !WASD.rules.isAttuned(item);
    const max = before.equipment.maxAttuned;
    if (on && before.equipment.attuned >= max) { WASD.announce(`You can be attuned to ${max} items at most. End another attunement first.`); return; }
    WASD.updateCharacter((raw) => { findItem(raw, item.id).attuned = on; });
    const rest = on && item.kind !== 'gear' && !item.equipped ? ' Press Equip to use it.' : '';
    WASD.announce(`${on ? 'Attuned to' : 'No longer attuned to'} ${item.name}.${WASD.items.changes(before)}${rest} ${WASD.character.equipment.attuned} of ${max} attuned.`);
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

  // ---------- Any amount at once: coins, and items you have several of ----------
  const MOST = { coin: 999999, item: 999 }; // the most you can have (an item's is the limit of its Edit dialog)
  const bulk = { coin: { pick: 'gp', amount: '', error: '' }, item: { pick: '', amount: '', error: '' } };
  document.addEventListener('wasd:character-replaced', () => {
    Object.assign(bulk.coin, { pick: 'gp', amount: '', error: '' });
    Object.assign(bulk.item, { pick: '', amount: '', error: '' });
  });
  const counted = (items) => items.filter((i) => i.consumable || i.qty > 1);
  WASD.inputs['bulk-pick'] = (el) => { bulk[el.dataset.kind].pick = el.value; };
  WASD.inputs['bulk-amount'] = (el) => { bulk[el.dataset.kind].amount = el.value; };
  WASD.actions['bulk-add'] = (el) => changeBy(el.dataset.kind, 1);
  WASD.actions['bulk-less'] = (el) => changeBy(el.dataset.kind, -1);
  function changeBy(kind, sign) {
    const ui = bulk[kind];
    const isCoin = kind === 'coin';
    const pick = document.getElementById(`${kind}-pick`).value;
    const item = isCoin ? null : findItem(WASD.raw, pick);
    const name = isCoin ? COINS.find((c) => c.key === pick).name : item.name;
    const has = Number(isCoin ? WASD.raw.equipment.coins[pick] : item.qty) || 0;
    const least = isCoin || item.consumable ? 0 : 1; // gear you don't use up leaves with Remove, not at 0
    const text = ui.amount.trim();
    const n = /^\d+$/.test(text) ? Number(text) : 0;
    const most = MOST[kind];
    if (n < 1 || n > most) ui.error = `Enter a whole number from 1 to ${most.toLocaleString('en-US')}.`;
    else if (has + sign * n > most) ui.error = `${name}: you have ${has}, and the most you can have is ${most.toLocaleString('en-US')}.`;
    else if (has - n < 0 && sign < 0) ui.error = `${name}: you only have ${has}.`;
    else if (has - n < least && sign < 0) ui.error = `${name}: you have ${has}. To take all of them off, press Remove on the Items tab.`;
    else ui.error = '';
    if (ui.error) {
      WASD.refresh();
      document.getElementById(`${kind}-amount`).focus();
      WASD.announce(ui.error);
      return;
    }
    ui.amount = ''; // so a second press doesn't count it twice
    ui.pick = pick;
    WASD.updateCharacter((raw) => {
      if (isCoin) raw.equipment.coins[pick] = has + sign * n;
      else findItem(raw, pick).qty = has + sign * n;
    });
    WASD.announce(`${name}: ${sign > 0 ? 'added' : isCoin ? 'spent' : 'used'} ${n}. ${has + sign * n} ${sign > 0 ? 'now' : 'left'}.`);
  }
  /** Choose what, type how many, then Add or Spend/Use. options: [value, label]. */
  function bulkForm(kind, title, pickLabel, options, lessLabel) {
    const ui = bulk[kind];
    const { esc } = WASD;
    const what = kind === 'coin' ? 'coins' : 'items';
    const pick = options.some(([v]) => v === ui.pick) ? ui.pick : options[0][0];
    return `
        <div class="bulk-form" role="group" aria-label="${title}">
          <div class="field"><label for="${kind}-pick">${pickLabel}</label>
            <select class="input" id="${kind}-pick" data-input="bulk-pick" data-kind="${kind}">${options.map(([v, label]) => `<option value="${esc(v)}"${v === pick ? ' selected' : ''}>${esc(label)}</option>`).join('')}</select></div>
          <div class="field"><label for="${kind}-amount">How many</label>
            <input class="input bulk-form__amount" type="number" inputmode="numeric" min="1" max="${MOST[kind]}" step="1" id="${kind}-amount" data-input="bulk-amount" data-kind="${kind}"
                   value="${esc(ui.amount)}"${ui.error ? ` aria-invalid="true" aria-describedby="${kind}-amount-error"` : ''}></div>
          <div class="bulk-form__buttons">
            <button type="button" class="btn" id="${kind}-bulk-add" data-action="bulk-add" data-kind="${kind}" aria-label="Add ${what}">Add</button>
            <button type="button" class="btn" id="${kind}-bulk-less" data-action="bulk-less" data-kind="${kind}" aria-label="${lessLabel} ${what}">${lessLabel}</button>
          </div>
        </div>
        ${ui.error ? `<p class="field-error" id="${kind}-amount-error">${WASD.icon('warning')} ${esc(ui.error)}</p>` : ''}`;
  }

  // Remove an item (and a weapon's attack). Asks first.
  WASD.actions['item-remove'] = async (btn) => {
    const id = btn.dataset.item;
    const item = findItem(WASD.raw, id);
    if (!item) return;
    const ok = await WASD.confirm({ title: `Remove ${item.name}?`, message: `${item.name}${item.qty > 1 ? ` (all ${item.qty})` : ''} will be taken off this character.${item.kind === 'weapon' ? ' Its attack goes too.' : ''}`, confirmLabel: 'Remove', opener: btn });
    if (!ok) return;
    const before = WASD.character;
    WASD.updateCharacter((raw) => WASD.items.take(raw, id));
    WASD.announce(`${item.name} removed.${WASD.items.changes(before)}`);
    const next = document.getElementById('item-new');
    if (next) next.focus();
  };

  const editBtn = (item) => `<button type="button" class="btn btn--small" id="edit-item-${item.id}" data-action="item-edit" data-item="${item.id}" aria-haspopup="dialog" aria-label="Edit ${WASD.esc(item.name)}">Edit</button>`;
  /** The player's own text about an item, in a native disclosure like the spells'. */
  const about = (item) => (item.text ? `<details class="spell-details item-about"><summary>About ${WASD.esc(item.name)}</summary><p class="pre-line">${WASD.esc(item.text)}</p></details>` : '');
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
    const details = [...(item.modifiers || []).map(WASD.rules.formatModifier), ...(item.extra || []).map((d) => `+${d.dice} ${d.type} damage`)];
    if (item.charges) details.push(`${item.charges.max} ${item.charges.max === 1 ? 'charge' : 'charges'}`);
    if (item.attunement) details.push('requires attunement');
    const note = details.length ? ` <span class="muted">${esc(details.join(', '))}</span>` : '';
    // Visible text says what you'll do ("Equip") or what is true ("Equipped", with a CSS check mark).
    // The screen-reader name stays the same and aria-pressed carries the state, as a toggle button should.
    const btn = EQUIPPABLE.includes(item.kind) ? `
      <button type="button" class="btn btn--small btn--toggle" id="equip-${item.id}" data-action="equip-toggle"
              data-item="${item.id}" aria-pressed="${!!item.equipped}" aria-label="Equipped: ${esc(item.name)}">
        ${item.equipped ? 'Equipped' : 'Equip'}</button>` : '';
    const attuned = WASD.rules.isAttuned(item);
    const attune = item.attunement ? `
      <button type="button" class="btn btn--small btn--toggle" id="attune-${item.id}" data-action="attune-toggle"
              data-item="${item.id}" aria-pressed="${attuned}" aria-label="Attuned: ${esc(item.name)}">
        ${attuned ? 'Attuned' : 'Attune'}</button>` : '';
    const qty = item.qty > 1 ? ` <span class="tag">×${item.qty}</span>` : '';
    const w = load && load.mode !== 'off' ? load.weightOf[item.id] : undefined;
    const weight = load && load.mode !== 'off' ? `
      <span class="item-weight"><label for="weight-${item.id}">Weight of one, lb<span class="visually-hidden">: ${esc(item.name)}</span></label>
        <input class="input input--narrow" type="number" inputmode="decimal" min="0" max="9999" step="0.25" id="weight-${item.id}"
               data-input="item-weight" data-item="${item.id}" value="${w === null || w === undefined ? '' : w}"></span>` : '';
    return `<li class="item-row"><span>${esc(item.name)}${qty}${note}</span>${weight}<span class="item-row__buttons">${btn}${attune}${editBtn(item)}${removeBtn(item)}</span>${about(item)}</li>`;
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
        <p class="hint">Only equipped items count toward your stats.${e.items.some((i) => i.attunement) ? ` Attuned to ${e.attuned} of ${e.maxAttuned} magic items.` : ''}</p>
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
      const totals = [...Object.keys(e.bonus).filter((k) => e.bonus[k] !== 0).map((k) => rules.formatModifier({ stat: k, value: e.bonus[k] })),
        ...Object.keys(e.setTo).map((k) => rules.formatModifier({ stat: k, set: e.setTo[k] }))];
      // A weapon's own bonus is already in its attack, and counts for no other weapon.
      const ownOnly = (i) => i.kind === 'weapon' && i.modifiers.some((m) => m.stat === 'toHit' || m.stat === 'damage');
      const state = (i) => (!i.equipped ? '<span class="tag">Not equipped</span>' : rules.isActive(i) ? '<span class="tag tag--on">Equipped</span>' : '<span class="tag">Equipped, not attuned</span>');
      const modRows = withMods.map((i) => `
        <tr>
          <th scope="row">${esc(i.name)}</th>
          <td>${i.modifiers.map((m) => esc(rules.formatModifier(m))).join(', ')}${ownOnly(i) ? ' <span class="muted">(to hit and damage: this weapon only)</span>' : ''}</td>
          <td>${state(i)}</td>
        </tr>`).join('');
      const modifiers = withMods.length ? `
        <table class="data-table data-table--items">
          <caption class="visually-hidden">Item modifiers</caption>
          <thead><tr><th scope="col">Item</th><th scope="col">Modifier</th><th scope="col">Status</th></tr></thead>
          <tbody>${modRows}</tbody>
        </table>
        <p><strong>Active now:</strong> ${totals.length ? esc(totals.join(', ')) : withMods.some((i) => rules.isActive(i) && ownOnly(i)) ? 'only on the weapons above' : 'none (nothing with modifiers is equipped)'}</p>`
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
            ${Math.floor(Number(i.spent) || 0) > 0 ? WASD.ammoRecoverButton(`recover-item-${i.id}`, { id: i.id, name: i.name, spent: Math.floor(Number(i.spent)) }) : ''}
            ${editBtn(i)}${removeBtn(i)}
          </span>${about(i)}
        </li>`).join('');
      const several = counted(e.items);
      const money = `
        <${h}>Currency</${h}>
        <ul class="coin-list">${coins}</ul>
        ${bulkForm('coin', 'Add or spend several coins', 'Coins', COINS.map((c) => [c.key, c.name]), 'Spend')}
        <${h}>Consumables</${h}>
        ${consumables ? `<ul class="item-list">${consumables}</ul>` : '<p>No consumables.</p>'}
        ${several.length ? bulkForm('item', 'Add or use several of an item', 'Item', several.map((i) => [i.id, i.name]), 'Use') : ''}`;

      return WASD.tabs.render('equip', 'Equipment sections', [
        { id: 'items', label: 'Items', html: items },
        { id: 'modifiers', label: 'Modifiers', html: modifiers },
        { id: 'money', label: 'Currency & consumables', html: money },
      ]);
    },
  });
})(window.WASD);
