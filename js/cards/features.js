/*
 * FEATURES CARD: three scrolling tabs.
 *   Features   Fighting Style picker, Choices (js/class-choices.js), class table numbers
 *              (e.g. Rages 3), then class, subclass and race features
 *   Feats      feats taken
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

WASD.registerCard({
  id: 'features',
  title: 'Features & Backstory',
  icon: 'book',

  summary(ch) {
    const feats = ch.feats.length ? ` · ${ch.feats.length} feats` : '';
    return `${ch.features.length} features${feats} · ${ch.features.slice(0, 2).map((f) => f.name).join(', ')}…`;
  },

  render(ch, ctx) {
    const { esc } = WASD;
    const h = ctx.sub;
    const t = ch.traits;

    const li = (f) =>
      `<li><strong>${esc(f.name)}</strong> <span class="tag">${esc(f.source)}</span>${f.pack ? ` <span class="tag">From your pack ${esc(f.pack)}</span>` : ''}<br>${esc(f.summary)}</li>`;

    // Class table numbers at this level, e.g. "Rages 3", "Ki points 5". Not-yet values are left out.
    // Each class has its own table, at its own level.
    const tables = ch.identity.classes.map((c) => {
      const track = ch.classTrack.filter((x) => x.cls === c.name && x.value != null);
      return track.length ? `
      <${h}>${esc(c.name)} table, level ${c.level}</${h}>
      <dl class="pair-list">${track.map((x) => `<div><dt>${esc(x.label)}</dt><dd>${esc(String(x.value))}</dd></div>`).join('')}</dl>` : '';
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
    const features = `${WASD.packForms.missingNote(ch)}${styleHTML}${choicesHTML}${table}${before && !table ? `<${h}>Features</${h}>` : ''}<ul class="plain-list plain-list--spaced">${ch.features.map(li).join('')}</ul>`;

    const feats = ch.feats.length
      ? `<ul class="plain-list plain-list--spaced">${ch.feats.map(li).join('')}</ul>`
      : `<p>${esc(ch.identity.name)} has no feats yet.</p>`;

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

    return WASD.tabs.render('feat', 'Features sections', [
      { id: 'features', label: 'Features', html: features },
      { id: 'feats', label: 'Feats', html: feats },
      { id: 'backstory', label: 'Backstory', html: backstory },
    ]);
  },
});
