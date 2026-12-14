/*
 * router.js: hash-based navigation between the Hub, one Card view and the
 * other pages.
 * OWNER: Person A
 *
 *   #/              -> Hub (all cards), or the start screen when there is no character
 *   #/card/combat   -> Card view for one card (needs a character)
 *   #/characters    -> Characters page (js/pages/characters.js)
 *   #/content       -> Content packs page: the player's own subclasses and spells (js/pages/pack-page.js)
 *   #/library       -> Library: look up everything in the free rules and the packs that are on (js/pages/library.js)
 *   #/notes         -> Notes: sessions, quests, people and places (js/pages/notes.js)
 *   #/print         -> the character as a paper sheet, to print or save as a PDF (js/pages/print.js)
 *   #/help          -> Help page: tutorial, keyboard keys, what's new (js/pages/help.js)
 *
 * Pages register themselves in WASD.pages[id] = { title, render() }.
 * Hash routing works without a server and gives the browser Back button for free.
 * Focus rule: after every navigation, focus moves to the new screen's <h1>,
 * so screen-reader users hear where they landed. Returning to the hub puts
 * focus back on the card they came from.
 */
(function (WASD) {
  'use strict';

  WASD.pages = WASD.pages || {};

  const hubView = document.getElementById('view-hub');
  const cardView = document.getElementById('view-card');
  const pageView = document.getElementById('view-page');
  const hubTitle = document.getElementById('hub-title');
  const cardTitle = document.getElementById('card-view-title');
  const cardBody = document.getElementById('card-view-body');
  const pageTitle = document.getElementById('page-view-title');
  const pageBody = document.getElementById('page-view-body');

  let lastCardId = null;
  let isFirstRender = true; // don't steal focus on initial page load

  /** { kind: 'card' | 'page' | 'hub', id } for the current address. */
  function route() {
    const card = /^#\/card\/([a-z-]+)$/.exec(location.hash);
    if (card && WASD.getCard(card[1]) && WASD.hasCharacter()) return { kind: 'card', id: card[1] };
    const page = /^#\/([a-z-]+)$/.exec(location.hash);
    if (page && WASD.pages[page[1]]) return { kind: 'page', id: page[1] };
    return { kind: 'hub' };
  }

  /** Only one view keeps its content, so the same control ids never exist twice. */
  function showOnly(view) {
    if (view !== 'card') cardBody.innerHTML = '';
    if (view !== 'page') pageBody.innerHTML = '';
    if (view !== 'hub') document.getElementById('card-list').innerHTML = '';
    hubView.hidden = view !== 'hub';
    cardView.hidden = view !== 'card';
    pageView.hidden = view !== 'page';
  }

  const titleEnd = () => (WASD.hasCharacter() ? `${WASD.character.identity.name} · Hero's Ledger` : "Hero's Ledger");
  /** Browser tab title for a route, e.g. "Combat · Kira · Hero's Ledger". */
  function setTitle(r) {
    if (r.kind === 'card') document.title = `${WASD.getCard(r.id).title} · ${titleEnd()}`;
    else if (r.kind === 'page') document.title = `${WASD.pages[r.id].title} · ${titleEnd()}`;
    else document.title = WASD.hasCharacter() ? titleEnd() : "Welcome · Hero's Ledger";
  }

  function show() {
    const r = route();
    if (r.kind === 'card') {
      const card = WASD.getCard(r.id);
      cardTitle.textContent = card.title;
      cardBody.innerHTML = card.render(WASD.character, { view: 'page', sub: 'h2' });
      showOnly('card');
      if (!isFirstRender) cardTitle.focus();
      lastCardId = card.id;
    } else if (r.kind === 'page') {
      const page = WASD.pages[r.id];
      pageTitle.textContent = page.title;
      pageBody.innerHTML = page.render();
      showOnly('page');
      if (!isFirstRender) pageTitle.focus();
    } else {
      WASD.hub.render();
      showOnly('hub');
      if (!isFirstRender) {
        if (lastCardId && WASD.hasCharacter() && document.getElementById(`card-${lastCardId}-toggle`)) WASD.hub.focusCard(lastCardId);
        else hubTitle.focus();
      }
    }
    setTitle(r);
    window.scrollTo(0, 0);
    isFirstRender = false;
  }

  function onHashChange() {
    // Ignore in-page anchors like the skip link (#main); only "#/..." are routes.
    if (location.hash && !location.hash.startsWith('#/')) return;
    show();
  }

  WASD.router = {
    start() {
      window.addEventListener('hashchange', onHashChange);
      show();
    },
    /** Navigate to a route. Re-renders even if we're already on it. */
    go(hash) {
      if (location.hash === hash) show();
      else location.hash = hash;
    },
    /**
     * Redraw the current screen after the character changes, WITHOUT moving
     * focus or scrolling. Focus goes back to the element with the same id, so
     * give every interactive control a stable id. If the current card page
     * can't be shown any more (the last character was deleted), the screen
     * changes and focus goes to its heading.
     */
    refresh() {
      const active = document.activeElement;
      const focusedId = WASD.lastActionId || (active && active.id) || '';
      const r = route();
      const shownKind = !cardView.hidden ? 'card' : !pageView.hidden ? 'page' : 'hub';
      if (r.kind !== shownKind) { isFirstRender = false; show(); return; }
      if (r.kind === 'card') cardBody.innerHTML = WASD.getCard(r.id).render(WASD.character, { view: 'page', sub: 'h2' });
      else if (r.kind === 'page') pageBody.innerHTML = WASD.pages[r.id].render();
      else WASD.hub.render();
      setTitle(r);
      if (focusedId) {
        const el = document.getElementById(focusedId);
        if (el) el.focus({ preventScroll: true });
        else ({ hub: hubTitle, card: cardTitle, page: pageTitle })[r.kind].focus({ preventScroll: true }); // the control is gone (e.g. a deleted row)
      }
    },
  };
})(window.WASD);
