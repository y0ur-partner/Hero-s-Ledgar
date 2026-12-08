/*
 * SPELLCASTING CARD: save DC, spell attack, spell slots (use and regain), spells.
 * OWNER: Person C
 * Change spells opens the spell picker (js/spell-picker.js); Cast is in js/spell-cast.js.
 * A long rest (Combat card) restores every slot; a short rest restores pact slots.
 */
(function () {
  /** The saved "used" count for a slot level, created when a new slot level first appears. */
  function rawSlot(raw, level) {
    if (!raw.spellcasting) raw.spellcasting = { ability: WASD.character.spellcasting.abilityKey, slots: [], spells: [] };
    raw.spellcasting.slots = raw.spellcasting.slots || [];
    let slot = raw.spellcasting.slots.find((x) => x.level === level);
    if (!slot) { slot = { level, total: 0, used: 0 }; raw.spellcasting.slots.push(slot); }
    return slot;
  }
  /** The slot as the sheet shows it: total from the class table, used from the saved count. */
  const shown = (level) => ((WASD.character.spellcasting || {}).slots || []).find((x) => x.level === level);

  /** delta +1 uses a slot, -1 regains one. Never below 0 or above the total. */
  function changeSlot(level, delta) {
    const slot = shown(level);
    if (!slot) return;
    const restore = slot.pact ? 'A short or long rest restores them.' : 'A long rest restores them.';
    if (delta > 0 && slot.used >= slot.total) { WASD.announce(`No level ${level} spell slots left. ${restore}`); return; }
    if (delta < 0 && slot.used <= 0) { WASD.announce(`All level ${level} spell slots are already available.`); return; }
    WASD.updateCharacter((raw) => { const r = rawSlot(raw, level); r.used = slot.used + delta; });
    const after = shown(level);
    WASD.announce(`${delta > 0 ? 'Used' : 'Regained'} a level ${level} spell slot. ${after.total - after.used} of ${after.total} left.`);
  }
  WASD.spellSlots = { rawSlot, shown };

  // "Change spells": the same picker as New character, in the step-by-step dialog.
  WASD.actions['change-spells'] = (el) => {
    const P = WASD.spellPicker;
    const getRules = () => P.rulesFor(WASD.character, 'manage');
    const r = getRules();
    if (!r) return;
    const ch = WASD.character;
    WASD.wizard.open({
      title: `Change spells: ${ch.identity.name}`,
      finishLabel: 'Save spells',
      opener: el,
      initial: P.currentPicks(ch),
      steps: P.steps(getRules),
      onFinish({ fields }) {
        WASD.updateCharacter((raw) => P.apply(raw, fields, r.kind, WASD.classData[raw.identity.className].casting.ability));
        const sc = WASD.character.spellcasting;
        const what = { known: `${sc.spellsChosen} known`, prepared: `${sc.spellsChosen} prepared`, spellbook: `${sc.spellsChosen} in your spellbook, ${sc.preparedCount} prepared` }[r.kind];
        WASD.announce(`Spells saved: ${sc.cantripsChosen} cantrips, ${what}.`);
      },
      onCancel() { WASD.announce('Spells not changed.'); },
    });
  };
  // Take back a once-per-rest cast. The Regain button goes away, so focus moves to the spell's Cast button.
  WASD.actions['spell-regain'] = (el) => {
    const id = el.dataset.res;
    WASD.actions['res-regain'](el);
    const cast = document.getElementById(id.replace(/^spell-/, 'cast-'));
    if (cast) cast.focus();
  };
  WASD.actions['slot-use'] = (el) => changeSlot(Number(el.dataset.level), 1);
  WASD.actions['slot-regain'] = (el) => changeSlot(Number(el.dataset.level), -1);
})();

WASD.registerCard({
  id: 'spellcasting',
  title: 'Spellcasting',
  icon: 'star',

  summary(ch) {
    const s = ch.spellcasting;
    if (!s) return 'No spells for this character';
    return `Save DC ${s.saveDC} · Spell attack ${WASD.signed(s.attackBonus)}`;
  },

  render(ch, ctx) {
    const s = ch.spellcasting;
    if (!s) {
      return '<p>This character has no spellcasting. Classes and subclasses that cast spells will show their spells here.</p>';
    }

    const { esc, signed } = WASD;
    const h = ctx.sub;

    const P = WASD.spellPicker;
    const r = P.rulesFor(ch, 'manage');
    const sub3 = h === 'h2' ? 'h3' : 'h4'; // one level below "Spells"
    // Spells grouped by level. Tags are words, never color alone.
    const groups = {};
    (s.spells || []).forEach((sp) => { (groups[sp.level] = groups[sp.level] || []).push(sp); });
    const spells = Object.keys(groups).sort().map((lvl) => `
      <${sub3} class="spell-group">${P.LEVEL_NAME[lvl]}</${sub3}>
      <ul class="spell-list">${groups[lvl].map((sp) => {
        const tags = [];
        if (sp.always) tags.push(sp.source ? `${sp.source}, always known` : 'Always prepared');
        if (sp.atWill) tags.push('At will, no slot');
        if (sp.arcanum) tags.push('Once per long rest, no slot');
        if (sp.mastery) tags.push('Spell Mastery: no slot at its level');
        if (sp.signature) tags.push('Signature Spell: always prepared');
        if (sp.once) tags.push('Once per long rest, uses a slot');
        else if (r && r.kind !== 'known' && sp.level > 0) tags.push(sp.prepared ? 'Prepared' : 'Not prepared');
        // One cast per rest, already used: say so, with a way to take it back.
        const usedUp = sp.limit && sp.limit.used;
        if (usedUp) tags.push(sp.signature ? 'Free cast used' : 'Used');
        if (sp.data && sp.data.concentration) tags.push('Concentration');
        if (sp.data && sp.data.ritual) tags.push('Ritual');
        const canCast = sp.data && WASD.spellCast.castable(sp);
        const castBtn = sp.data && (sp.prepared || sp.level === 0 || canCast) ? `
            <button type="button" class="btn btn--small" id="cast-${sp.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}" data-action="cast-spell" data-spell="${esc(sp.name)}"
                    aria-label="Cast ${esc(sp.name)}"${canCast ? '' : ` aria-disabled="true" title="${esc(WASD.spellCast.whyNot(sp))}"`}>Cast</button>` : '';
        const regainBtn = usedUp ? `
            <button type="button" class="btn btn--small" id="regain-${sp.limit.id}" data-action="spell-regain" data-res="${sp.limit.id}" aria-label="Regain ${esc(sp.name)}">Regain</button>` : '';
        return `
        <li class="spell-row">
          <div class="spell-row__head">
            <p class="spell-row__name"><strong>${esc(sp.name)}</strong>${tags.map((t) => ` <span class="tag${t === 'Prepared' || /^Always prepared|always known$/.test(t) ? ' tag--on' : ''}">${esc(t)}</span>`).join('')}</p>${regainBtn ? `<span class="item-row__buttons">${castBtn}${regainBtn}</span>` : castBtn}
          </div>
          ${usedUp ? `<p class="hint">${sp.signature ? 'Cast it with a spell slot, or without one again after' : 'Comes back after'} ${WASD.spellCast.restText(sp)}.</p>` : ''}
          ${sp.data ? `<p class="muted">${esc(P.facts(sp.data))}</p>${P.details(sp.data)}` : ''}
        </li>`;
      }).join('')}</ul>`).join('');
    // How many are chosen against the class table's limits.
    let counts = '';
    if (r) {
      const parts = [];
      if (s.cantripsKnown) parts.push(`Cantrips ${s.cantripsChosen} of ${s.cantripsKnown}`);
      if (r.kind === 'known') parts.push(`Spells known ${s.spellsChosen} of ${s.spellsKnown}`);
      if (r.kind === 'prepared') parts.push(`Prepared ${s.spellsChosen} of ${s.preparedMax}`);
      if (r.kind === 'spellbook') parts.push(`Spellbook ${s.spellsChosen} spells`, `Prepared ${s.preparedCount} of ${s.preparedMax}`);
      const alwaysPrep = s.spells.filter((x) => x.always && !x.source).length;
      if (alwaysPrep) parts.push(`${alwaysPrep} always prepared`);
      counts = `<p class="hint">${esc(parts.join(' · '))}</p>`;
    }
    const change = r ? `<div class="button-row"><button type="button" class="btn btn--small" id="change-spells" data-action="change-spells" aria-haspopup="dialog">Change spells</button></div>` : '';
    const fx = s.attackEffects;
    const attackNote = [fx.adv.length && `advantage from ${WASD.listNames(fx.adv)}`, fx.dis.length && `disadvantage from ${WASD.listNames(fx.dis)}`].filter(Boolean).join(', ');
    // Each slot level: a count in words, plus Use and Regain buttons (aria-disabled when they can't act).
    const slots = (s.slots || []).map((sl) => {
      const left = sl.total - sl.used;
      return `
      <li class="item-row">
        <span>Level ${sl.level}: <strong>${left} of ${sl.total}</strong> slots left
          <span class="pips" aria-hidden="true">${Array.from({ length: sl.total }, (_, i) => (i < left ? '●' : '○')).join(' ')}</span></span>
        <span class="item-row__buttons">
          <button type="button" class="btn btn--small" id="slot-use-${sl.level}" data-action="slot-use" data-level="${sl.level}"
                  aria-label="Use a level ${sl.level} spell slot"${left ? '' : ' aria-disabled="true"'}>Use a slot</button>
          <button type="button" class="btn btn--small" id="slot-regain-${sl.level}" data-action="slot-regain" data-level="${sl.level}"
                  aria-label="Regain a level ${sl.level} spell slot"${sl.used ? '' : ' aria-disabled="true"'}>Regain</button>
        </span>
      </li>`;
    }).join('');

    // Two blocks: numbers, slots and the last roll, then the spells. Side by side in a wide card in Compact mode.
    return `
      <div class="spell-layout"><div class="spell-cols">
      <div class="spell-side">
      <dl class="stat-list">
        <div class="stat"><dt>Spell save DC</dt><dd>${s.saveDC}</dd></div>
        <div class="stat"><dt>Spell attack</dt><dd>${signed(s.attackBonus)}</dd></div>
        <div class="stat"><dt>Ability</dt><dd>${esc(s.ability)}</dd></div>
      </dl>
      ${attackNote ? `<p class="hint">Spell attacks: ${esc(attackNote)} (applied when you cast).</p>` : ''}
      ${slots ? `<${h}>Spell slots</${h}><ul class="item-list">${slots}</ul>` : ''}
      ${WASD.concentrationHTML('end-conc-spells')}
      ${WASD.lastRoll ? `
        <${h}>Last roll</${h}>
        <div class="roll-result">
          <p class="roll-result__title">${esc(WASD.lastRoll.title)}</p>
          <ul class="plain-list">${WASD.lastRoll.lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
          ${WASD.lastRoll.total ? `<p class="roll-result__total">${esc(WASD.lastRoll.total)}</p>` : ''}
        </div>` : ''}
      </div>
      <div class="spell-main">
      <${h}>Spells</${h}>
      ${counts}
      ${change}
      ${spells || '<p class="muted">No spells chosen yet. Press Change spells to choose them.</p>'}
      </div>
      </div></div>`;
  },
});
