/*
 * hub.js: the Hub screen. Renders every card in the player's chosen order,
 * handles collapse/expand, "Edit layout" (move up / move down, all cards full width, reset)
 * and "Full width" (an open card can take the whole row, e.g. Combat in two columns).
 * OWNER: Person A
 *
 * Card order is DOM order, so what sighted players see is exactly what screen
 * readers read. Never reorder cards with CSS `order` or grid placement.
 */
(function (WASD) {
  'use strict';

  // Default order = how often players use each card during live play.
  const DEFAULT_ORDER = ['combat', 'abilities', 'skills', 'spellcasting', 'equipment', 'features', 'identity'];
  const STORAGE_KEY = 'wasd.cardOrder.v1';
  const WIDE_KEY = 'wasd.cardWide.v1';
  const OPEN_KEY = 'wasd.cardOpen.v1'; // which cards are open, remembered between visits

  const listEl = document.getElementById('card-list');
  const editBtn = document.getElementById('edit-layout');
  const wideAllBtn = document.getElementById('wide-all');
  const resetBtn = document.getElementById('reset-layout');

  let order = loadOrder();
  let editing = false;
  // Every card starts closed (players asked for this); the summary lines still show the main numbers.
  const expanded = loadOpen(); // ids of cards that are currently open (saved per browser)

  function loadOpen() {
    try {
      const saved = JSON.parse(localStorage.getItem(OPEN_KEY));
      if (Array.isArray(saved)) return new Set(saved.filter((id) => DEFAULT_ORDER.includes(id)));
    } catch (e) { /* storage blocked or bad JSON: all closed */ }
    return new Set();
  }
  function saveOpen() {
    try { localStorage.setItem(OPEN_KEY, JSON.stringify([...expanded])); } catch (e) { /* ignore */ }
  }
  const wide = loadWide(); // ids of cards shown full width

  function loadWide() {
    try {
      const saved = JSON.parse(localStorage.getItem(WIDE_KEY));
      if (Array.isArray(saved)) return new Set(saved.filter((id) => DEFAULT_ORDER.includes(id)));
    } catch (e) { /* storage blocked or bad JSON: none wide */ }
    return new Set();
  }
  function saveWide() {
    try { localStorage.setItem(WIDE_KEY, JSON.stringify([...wide])); } catch (e) { /* ignore */ }
  }

  function loadOrder() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      const valid = Array.isArray(saved) &&
        saved.length === DEFAULT_ORDER.length &&
        DEFAULT_ORDER.every((id) => saved.includes(id));
      if (valid) return saved;
    } catch (e) { /* storage blocked or bad JSON: use the default */ }
    return DEFAULT_ORDER.slice();
  }

  function saveOrder() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(order)); } catch (e) { /* ignore */ }
  }

  /** Markup for one card "shell". The body comes from the card module's render(). */
  function cardHTML(id, index) {
    const card = WASD.getCard(id);
    if (!card) return ''; // card file not loaded yet: skip it
    const { esc } = WASD;
    const ch = WASD.character;
    const isOpen = expanded.has(id);
    const isFirst = index === 0;
    const isLast = index === order.length - 1;
    const title = esc(card.title);
    const isWide = wide.has(id);

    return `
      <li class="card${isWide ? ' card--wide' : ''}" data-card-id="${id}">
        <section aria-labelledby="card-${id}-title">
          <h2 class="card__heading">
            <button type="button" class="card__toggle" id="card-${id}-toggle"
                    aria-expanded="${isOpen}" aria-controls="card-${id}-body">
              <span class="card__icon" aria-hidden="true">${WASD.icon(card.icon || 'star')}</span>
              <span class="card__text">
                <span class="card__title" id="card-${id}-title">${title}</span>
                <span class="card__summary">${esc(card.summary(ch))}</span>
              </span>
            </button>
          </h2>
          <div class="card__tools"${editing ? '' : ' hidden'}>
            <button type="button" class="btn btn--small" id="move-up-${id}" data-move="up" data-card-id="${id}"
                    aria-label="Move ${title} up" aria-disabled="${isFirst}"><span aria-hidden="true">↑</span> Up</button>
            <button type="button" class="btn btn--small" id="move-down-${id}" data-move="down" data-card-id="${id}"
                    aria-label="Move ${title} down" aria-disabled="${isLast}"><span aria-hidden="true">↓</span> Down</button>
          </div>
          <div class="card__body" id="card-${id}-body"${isOpen ? '' : ' hidden'}>
            ${card.render(ch, { view: 'hub', sub: 'h3' })}
            <p class="card__open"><a href="#/card/${id}">Open ${title} page</a>
              <button type="button" class="btn btn--small" id="wide-${id}" data-wide="${id}" aria-pressed="${isWide}"
                      aria-label="Full width: ${title}">Full width</button></p>
          </div>
        </section>
      </li>`;
  }

  const startEl = document.getElementById('start-screen');
  const actionsEl = document.getElementById('hub-actions');
  const eyebrowEl = document.getElementById('hub-eyebrow');
  const titleMainEl = document.getElementById('hub-title-main');

  /** The cards, or the start screen when there is no character yet. */
  function render() {
    const has = WASD.hasCharacter();
    actionsEl.hidden = !has;
    startEl.hidden = has;
    eyebrowEl.innerHTML = has ? 'Character overview<span class="visually-hidden">:</span>' : 'Welcome to<span class="visually-hidden"> </span>';
    titleMainEl.textContent = has ? 'Ready for the next move' : "Hero's Ledger";
    if (!has) {
      listEl.innerHTML = '';
      startEl.innerHTML = WASD.characters.startScreen();
      return;
    }
    startEl.innerHTML = '';
    listEl.innerHTML = order.map(cardHTML).join('');
    wideAllBtn.setAttribute('aria-pressed', String(allWide()));
  }

  function toggle(id) {
    const btn = document.getElementById(`card-${id}-toggle`);
    const body = document.getElementById(`card-${id}-body`);
    const open = btn.getAttribute('aria-expanded') !== 'true';
    btn.setAttribute('aria-expanded', String(open));
    body.hidden = !open;
    if (open) expanded.add(id); else expanded.delete(id);
    saveOpen();
  }

  function move(id, direction) {
    const from = order.indexOf(id);
    const to = direction === 'up' ? from - 1 : from + 1;
    if (from < 0 || to < 0 || to >= order.length) return;

    [order[from], order[to]] = [order[to], order[from]];
    saveOrder();
    render();
    // Keep focus on the same button so keyboard users can keep pressing it.
    document.getElementById(`move-${direction}-${id}`).focus();
    WASD.announce(`${WASD.getCard(id).title} moved to position ${to + 1} of ${order.length}.`);
  }

  /** Show an open card across the whole row (or back to one column). */
  function toggleWide(id) {
    if (wide.has(id)) wide.delete(id); else wide.add(id);
    saveWide();
    render();
    document.getElementById(`wide-${id}`).focus();
    WASD.announce(`${WASD.getCard(id).title} card ${wide.has(id) ? 'is now full width' : 'is back to normal width'}.`);
  }

  const allWide = () => DEFAULT_ORDER.every((id) => wide.has(id));

  /** Every card full width at once, or (when they all are already) every card back to normal. */
  function toggleWideAll() {
    if (allWide()) wide.clear(); else DEFAULT_ORDER.forEach((id) => wide.add(id));
    saveWide();
    render(); // the button itself is outside the list, so it keeps focus
    WASD.announce(allWide() ? 'All cards are now full width.' : 'All cards are back to normal width.');
  }

  function setEditing(on) {
    editing = on;
    editBtn.setAttribute('aria-pressed', String(on));
    wideAllBtn.hidden = !on;
    resetBtn.hidden = !on;
    listEl.querySelectorAll('.card__tools').forEach((el) => { el.hidden = !on; });
  }

  // One listener for the whole list (event delegation), since cards are re-rendered.
  listEl.addEventListener('click', (event) => {
    const toggleBtn = event.target.closest('.card__toggle');
    if (toggleBtn) {
      toggle(toggleBtn.closest('.card').dataset.cardId);
      return;
    }
    const wideBtn = event.target.closest('[data-wide]');
    if (wideBtn) {
      toggleWide(wideBtn.dataset.wide);
      return;
    }
    const moveBtn = event.target.closest('[data-move]');
    if (moveBtn && moveBtn.getAttribute('aria-disabled') !== 'true') {
      move(moveBtn.dataset.cardId, moveBtn.dataset.move);
    }
  });

  editBtn.addEventListener('click', () => {
    setEditing(!editing);
    WASD.announce(editing
      ? 'Edit layout on. Each card now has Up and Down buttons. All cards full width and Reset order are next to Edit layout.'
      : 'Edit layout off.');
  });

  wideAllBtn.addEventListener('click', toggleWideAll);

  /** Back to the default order with every card closed and normal width (used by Reset order). */
  function resetOrder() {
    order = DEFAULT_ORDER.slice();
    expanded.clear();
    saveOpen();
    wide.clear();
    saveWide();
    saveOrder();
    render();
  }

  resetBtn.addEventListener('click', () => {
    resetOrder();
    WASD.announce('Layout reset: cards in the default order, all closed, normal width.');
  });


  WASD.hub = {
    render,
    resetOrder,
    getOrder: () => order.slice(),
    focusCard(id) {
      const el = document.getElementById(`card-${id}-toggle`);
      if (el) el.focus();
    },
  };
})(window.WASD);
