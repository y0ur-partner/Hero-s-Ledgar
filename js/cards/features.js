/*
 * FEATURES CARD: three scrolling tabs.
 *   Features   Fighting Style picker, Choices (js/play/class-choices.js), class table numbers
 *              (e.g. Rages 3), then class, subclass and race features
 *   Feats      feats taken, Add a feat and Remove (js/play/feats.js)
 *   Backstory  background, personality traits and backstory
 * OWNER: Person C
 */
/*
 * Fighting Style picker (Fighter, Paladin, Ranger): a select and a Set button for each style the
 * character can have (two for a level 10 Champion, one per class that has them). Saved in
 * raw.choices.fightingStyles, and for a class taken later in raw.choices.fightingStylesOf[class].
 */
(function () {
  const picks = WASD.fightingStylePicks = {}; // select value per slot until Set is pressed (kept across redraws)
  document.addEventListener('wasd:character-replaced', () => { Object.keys(picks).forEach((k) => delete picks[k]); });
  WASD.inputs['fighting-style-pick'] = (el) => { picks[el.dataset.slot] = el.value; };
  WASD.actions['fighting-style-set'] = (btn) => {
    const slot = Number(btn.dataset.slot);
    const fs = WASD.character.fightingStyle;
    const mine = fs && fs.slots[slot];
    const el = document.getElementById(`fighting-style-${slot}`);
    const name = el ? el.value : picks[slot];
    if (!mine) return;
    if (!name || !mine.options.includes(name)) { WASD.announce('Choose a Fighting Style first.'); if (el) el.focus(); return; }
    if (fs.slots.some((x, i) => x.chosen === name && i !== slot)) { WASD.announce(`You already have ${name}. Choose a different style.`); if (el) el.focus(); return; }
    WASD.updateCharacter((raw) => {
      raw.choices = raw.choices || {};
      const list = fs.slots.filter((x) => x.cls === mine.cls).map((x) => x.chosen);
      list[mine.index] = name;
      if (mine.first) raw.choices.fightingStyles = list.filter(Boolean);
      else raw.choices.fightingStylesOf = { ...(raw.choices.fightingStylesOf || {}), [mine.cls]: list.filter(Boolean) };
    });
    delete picks[slot];
    const info = WASD.FIGHTING_STYLES[name];
    const c = WASD.character.combat;
    const effect = name === 'Defense' ? ` AC is now ${c.armorClass}.` : name === 'Archery' ? ' Ranged weapon attacks get +2 to hit.' : info.applied ? ' Added to your attacks on the Combat card.' : ' Remember to use it at the table.';

    WASD.announce(`Fighting Style: ${name}.${effect}`);
  };
})();

/*
 * Features open and close (players found every feature's full text a wall of text). Each is a native disclosure
 * (details and summary): its name and tags show, the text opens with a click, Enter or Space. Which ones are open is
 * kept across redraws (the card is drawn again after every change) by the summary's id, and cleared for another
 * character. Show all text and Hide all text open or close every one.
 */
(function () {
  const open = new Set();
  document.addEventListener('wasd:character-replaced', () => open.clear());
  // toggle doesn't bubble: listen while it goes down.
  document.addEventListener('toggle', (e) => {
    const d = e.target;
    if (!d.classList || !d.classList.contains('feature')) return;
    if (d.open) open.add(d.dataset.feature); else open.delete(d.dataset.feature);
  }, true);
  /** A stable id for each feature (its source and name; a number when the same one comes twice). */
  const featureIds = (features) => {
    const seen = {};
    return features.map((f) => {
      const base = `feature-${WASD.slug(f.source)}-${WASD.slug(f.name)}`;
      seen[base] = (seen[base] || 0) + 1;
      return seen[base] > 1 ? `${base}-${seen[base]}` : base;
    });
  };
  const setAll = (on) => {
    const all = [...document.querySelectorAll('details.feature')];
    all.forEach((d) => { d.open = on; if (on) open.add(d.dataset.feature); else open.delete(d.dataset.feature); });
    return all.length;
  };
  WASD.actions['features-open-all'] = () => { const n = setAll(true); WASD.announce(`All ${n} ${n === 1 ? 'feature' : 'features'} open, with their text.`); };
  WASD.actions['features-close-all'] = () => { setAll(false); WASD.announce('All features closed: only their names show. Open one to read it.'); };
  WASD.featureList = { ids: featureIds, isOpen: (id) => open.has(id) };
})();

WASD.registerCard({
  id: 'features',
  title: 'Features & Backstory',
  icon: 'book',

  summary(ch) {
    const feats = ch.feats.length ? ` · ${ch.feats.length} ${ch.feats.length === 1 ? 'feat' : 'feats'}` : '';
    return `${ch.features.length} features${feats} · ${ch.features.slice(0, 2).map((f) => f.name).join(', ')}…`;
  },

  render(ch, ctx) {
    const { esc } = WASD;
    const h = ctx.sub;
    const t = ch.traits;

    // Each feature opens and closes (see WASD.featureList above): the name and tags, then the text.
    const ids = WASD.featureList.ids(ch.features);
    const li = (f, i) => `<li><details class="feature" data-feature="${ids[i]}"${WASD.featureList.isOpen(ids[i]) ? ' open' : ''}>
      <summary id="${ids[i]}"><strong>${esc(f.name)}</strong> <span class="tag">${esc(f.source)}</span>${f.pack ? ` <span class="tag">From your pack ${esc(f.pack)}</span>` : ''}</summary>
      <p class="pre-line feature__text">${esc(f.summary)}</p></details></li>`;
    const allButtons = ch.features.length ? `
      <p class="hint" id="features-hint">Open a feature to read what it does.</p>
      <div class="button-row">
        <button type="button" class="btn btn--small" id="features-open-all" data-action="features-open-all" aria-describedby="features-hint">Show all text</button>
        <button type="button" class="btn btn--small" id="features-close-all" data-action="features-close-all">Hide all text</button>
      </div>` : '';

    // Class table numbers at this level, e.g. "Rages 3", "Ki points 5". Not-yet values are left out.
    // Each class has its own table, at its own level, and a pack subclass's table has a heading of its own
    // (so its numbers don't read as the next class's).
    const block = (title, rows) => (rows.length ? `
      <${h}>${esc(title)}</${h}>
      <dl class="pair-list">${rows.map((x) => `<div><dt>${esc(x.label)}</dt><dd>${esc(String(x.value))}</dd></div>`).join('')}</dl>` : '');
    const tables = ch.identity.classes.map((c) => {
      const track = ch.classTrack.filter((x) => x.cls === c.name && x.value != null);
      // sub: the subclass's table, or an optional class feature's.
      return block(`${c.name} table, level ${c.level}`, track.filter((x) => !x.sub))
        + [...new Set(track.filter((x) => x.sub).map((x) => x.sub))].map((s) => block(`${s} table, ${c.name} level ${c.level}`, track.filter((x) => x.sub === s))).join('');
    }).join('');
    const table = tables ? `${tables}
      <${h}>Features</${h}>` : '';
    const fs = ch.fightingStyle;
    let styleHTML = '';
    if (fs) {
      const several = fs.slots.some((x) => x.cls !== fs.slots[0].cls);
      const slots = fs.slots.map((slot, i) => {
        const shown = (WASD.fightingStylePicks || {})[i] != null ? WASD.fightingStylePicks[i] : slot.chosen;
        const label = (slot.index === 0 ? 'Fighting Style' : 'Second Fighting Style') + (several ? ` (${slot.cls})` : '');
        const opts = slot.options.map((n) => `<option value="${esc(n)}"${shown === n ? ' selected' : ''}>${esc(n)}</option>`).join('');
        return `
        <div class="field">
          <label for="fighting-style-${i}">${label}</label>
          <div class="condition-add">
            <select class="input" id="fighting-style-${i}" data-input="fighting-style-pick" data-slot="${i}"><option value="">Choose</option>${opts}</select>
            <button type="button" class="btn btn--small" id="fighting-style-set-${i}" data-action="fighting-style-set" data-slot="${i}">Set</button>
          </div>
        </div>`;
      }).join('');
      const chosen = fs.chosen.length
        ? `<ul class="plain-list plain-list--spaced">${fs.chosen.map((x) => `<li><strong>${esc(x.name)}</strong> <span class="tag${x.applied ? ' tag--on' : ''}">${x.applied ? 'Added to your numbers' : 'Reminder: apply it yourself'}</span><br>${esc(x.summary)}</li>`).join('')}</ul>`
        : '<p class="muted">No Fighting Style chosen yet.</p>';
      styleHTML = `<${h}>Fighting Style</${h}>${chosen}${slots}`;
    }
    const choicesHTML = WASD.choiceUI ? WASD.choiceUI.section(ch, h) : '';
    const before = styleHTML + choicesHTML;
    const features = `${styleHTML}${choicesHTML}${table}${before && !table ? `<${h}>Features</${h}>` : ''}${allButtons}<ul class="plain-list plain-list--spaced feature-list">${ch.features.map(li).join('')}</ul>`;

    const backstory = `
      <dl class="pair-list">
        <div><dt>Background</dt><dd>${esc(ch.identity.background)}</dd></div>
        <div><dt>Alignment</dt><dd>${esc(ch.identity.alignment)}</dd></div>
      </dl>
      <${h}>Traits</${h}>
      <dl class="pair-list">
        <div><dt>Personality</dt><dd>${esc(t.personality)}</dd></div>
        <div><dt>Ideal</dt><dd>${esc(t.ideal)}</dd></div>
        <div><dt>Bond</dt><dd>${esc(t.bond)}</dd></div>
        <div><dt>Flaw</dt><dd>${esc(t.flaw)}</dd></div>
      </dl>
      <${h}>Backstory</${h}>
      <p>${esc(ch.backstory)}</p>`;

    return WASD.packForms.missingNote(ch) + WASD.tabs.render('feat', 'Features sections', [
      { id: 'features', label: 'Features', html: features },
      { id: 'feats', label: 'Feats', html: WASD.featUI.section(ch) },
      { id: 'backstory', label: 'Backstory', html: backstory },
    ]);
  },
});
