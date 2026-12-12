/*
 * favorites.js: the star on attacks (Combat card) and spells (Spellcasting card). Starred ones come first.
 *
 * Saved with the character: raw.favorites = { attacks: [ids], spells: [names] }. An id or name that is gone (an item
 * sold, a spell changed) does nothing, and works again if it comes back.
 */
(function (WASD) {
  'use strict';

  const list = (raw, kind) => { const l = raw && raw.favorites && raw.favorites[kind]; return Array.isArray(l) ? l.filter((x) => typeof x === 'string') : []; };
  const has = (kind, id) => list(WASD.raw, kind).includes(id);
  /** Favorites first, otherwise in the same order. idOf: an entry's id. */
  const sort = (kind, entries, idOf) => [...entries.filter((x) => has(kind, idOf(x))), ...entries.filter((x) => !has(kind, idOf(x)))];
  /** A star button. The name is the same on and off: "pressed" says which, and the star is filled. key: for a stable element id. */
  const button = (kind, id, name, key) => `<button type="button" class="btn btn--small btn--star" id="fav-${WASD.esc(key)}" data-action="favorite" data-kind="${kind}" data-fav="${WASD.esc(id)}" data-name="${WASD.esc(name)}"
              aria-pressed="${has(kind, id)}" aria-label="Favorite: ${WASD.esc(name)}" title="Favorite: show it first">${WASD.icon('star')}</button>`;

  WASD.actions.favorite = (el) => {
    const { kind, fav, name } = el.dataset;
    const on = !has(kind, fav);
    WASD.updateCharacter((raw) => {
      raw.favorites = { ...(raw.favorites || {}), [kind]: [...list(raw, kind).filter((x) => x !== fav), ...(on ? [fav] : [])] };
    });
    WASD.announce(on ? `${name} is a favorite now: it comes first in the list of ${kind}.` : `${name} is no longer a favorite.`);
  };

  WASD.favorites = { has, sort, button };
})(window.WASD);
