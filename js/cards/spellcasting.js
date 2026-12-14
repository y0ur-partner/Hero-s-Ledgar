/*
 * SPELLCASTING CARD: save DC, spell attack, spell slots (use and regain), spells.
 * OWNER: Person C
 * Change spells opens the spell picker (js/play/spell-picker.js); Cast is in js/play/spell-cast.js.
 * A long rest (Combat card) restores every slot; a short rest restores pact slots.
 */
(function () {
  /**
   * The saved "used" count of a slot, created when it first appears. key: the slot's level, or 'pact'
   * for the Pact Magic slots of a character with several classes (kept apart from the shared ones).
   */
  function rawSlot(raw, level) {
    if (!raw.spellcasting) raw.spellcasting = { ability: WASD.character.spellcasting.abilityKey, slots: [], spells: [] };
    if (level === 'pact') {
      raw.spellcasting.pact = raw.spellcasting.pact || { used: 0 };
      return raw.spellcasting.pact;
    }
    raw.spellcasting.slots = raw.spellcasting.slots || [];
    let slot = raw.spellcasting.slots.find((x) => x.level === level);
    if (!slot) { slot = { level, total: 0, used: 0 }; raw.spellcasting.slots.push(slot); }
    return slot;
  }
  /** The slot as the sheet shows it: total from the class table, used from the saved count. */
  const shown = (key) => ((WASD.character.spellcasting || {}).slots || []).find((x) => x.key === key);
  /** "level 3 spell slot" or "level 3 pact slot" (only worth saying when there are both kinds). */
  const slotName = (s) => `level ${s.level} ${s.key === 'pact' ? 'pact' : 'spell'} slot`;

  /** delta +1 uses a slot, -1 regains one. Never below 0 or above the total. */
  function changeSlot(key, delta) {
    const slot = shown(key);
    if (!slot) return;
    const restore = slot.pact ? 'A short or long rest restores them.' : 'A long rest restores them.';
    if (delta > 0 && slot.used >= slot.total) { WASD.announce(`No ${slotName(slot)}s left. ${restore}`); return; }
    if (delta < 0 && slot.used <= 0) { WASD.announce(`All ${slotName(slot)}s are already available.`); return; }
    WASD.updateCharacter((raw) => { rawSlot(raw, key).used = slot.used + delta; });
    const after = shown(key);
    WASD.announce(`${delta > 0 ? 'Used' : 'Regained'} a ${slotName(slot)}. ${after.total - after.used} of ${after.total} left.`);
  }
  WASD.spellSlots = { rawSlot, shown, slotName };

  // "Change spells": the same picker as New character, in the step-by-step dialog. One button per class that casts.
  WASD.actions['change-spells'] = (el) => {
    const P = WASD.spellPicker;
    const { cls } = el.dataset;
    const getRules = () => P.rulesFor(WASD.character, 'manage', 0, cls);
    const r = getRules();
    if (!r) return;
    const ch = WASD.character;
    const several = ch.identity.classes.length > 1;
    WASD.wizard.open({
      title: `Change ${several ? `${cls.toLowerCase()} ` : ''}spells: ${ch.identity.name}`,
      finishLabel: 'Save spells',
      opener: el,
      initial: P.currentPicks(ch, cls),
      steps: P.steps(getRules),
      onFinish({ fields }) {
        WASD.updateCharacter((raw) => P.apply(raw, fields, r.kind, r.abilityKey, cls));
        const sc = WASD.character.spellcasting.classes.find((x) => x.name === cls);
        const what = { known: `${sc.spellsChosen} known`, prepared: `${sc.spellsChosen} prepared`, spellbook: `${sc.spellsChosen} in your spellbook, ${sc.preparedCount} prepared` }[r.kind];
        WASD.announce(`${several ? `${cls} spells` : 'Spells'} saved: ${sc.cantripsChosen} cantrips, ${what}.`);
      },
      onCancel() { WASD.announce('Spells not changed.'); },
    });
  };
  // Take back a once-per-rest cast. The Regain button goes away, so focus moves to the spell's Cast button.
  WASD.actions['spell-regain'] = (el) => {
    const { spell } = el.dataset;
    WASD.actions['res-regain'](el);
    const cast = document.getElementById(`cast-${spell}`);
    if (cast) cast.focus();
  };
  const keyOf = (el) => (el.dataset.level === 'pact' ? 'pact' : Number(el.dataset.level));
  WASD.actions['slot-use'] = (el) => changeSlot(keyOf(el), 1);
  WASD.actions['slot-regain'] = (el) => changeSlot(keyOf(el), -1);
})();

WASD.registerCard({
  id: 'spellcasting',
  title: 'Spellcasting',
  icon: 'star',

  summary(ch) {
    const s = ch.spellcasting;
    if (!s) return 'No spells for this character';
    if (s.classes.length > 1) return s.classes.map((c) => `${c.name} DC ${c.saveDC}, attack ${WASD.signed(c.attackBonus)}`).join(' · ');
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
    const sub3 = h === 'h2' ? 'h3' : 'h4'; // one level below "Spells"
    const sub4 = h === 'h2' ? 'h4' : 'h5';
    const several = s.classes.length > 1;

    // One spell. Tags are words, never color alone.
    const row = (sp, r) => {
      const tags = [];
      if (sp.always) tags.push(sp.source ? `${sp.source}, always known` : 'Always prepared');
      if (sp.atWill) tags.push('At will, no slot');
      if (sp.charges) {
        const c = sp.charges;
        const most = c.perLevel && sp.level ? c.cost + c.perLevel * Math.max(0, c.to - sp.level) : c.cost;
        tags.push(`Costs ${c.cost}${most > c.cost ? ` to ${most}` : ''} from ${c.name}${sp.withSlots ? ', or a slot' : ''}`);
      } else if (sp.arcanum || (sp.innate && !sp.atWill)) tags.push(sp.withSlots ? 'Once per long rest without a slot' : 'Once per long rest, no slot');
      if (sp.mastery) tags.push('Spell Mastery: no slot at its level');
      if (sp.signature) tags.push('Signature Spell: always prepared');
      if (sp.once) tags.push('Once per long rest, uses a slot');
      else if (r && r.kind !== 'known' && sp.level > 0) tags.push(sp.prepared ? 'Prepared' : 'Not prepared');
      // A racial cantrip can use another ability than your class (a High Elf's uses Intelligence).
      if (!sp.cls && sp.abilityKey !== s.abilityKey && sp.data && sp.data.roll) tags.push(`Uses ${WASD.rules.abilityName(sp.abilityKey)}: DC ${sp.saveDC}, attack ${signed(sp.attackBonus)}`);
      // One cast per rest, already used: say so, with a way to take it back.
      const usedUp = sp.limit && sp.limit.used;
      const slotsToo = sp.signature || sp.withSlots; // it can also be cast with a slot
      if (usedUp) tags.push(slotsToo ? 'Free cast used' : 'Used');
      if (sp.data && sp.data.concentration) tags.push('Concentration');
      if (sp.data && sp.data.ritual) tags.push('Ritual');
      const canCast = sp.data && WASD.spellCast.castable(sp);
      // "Cast Cure Wounds (Cleric)": the same spell can be listed under two classes.
      const full = several && sp.cls ? `${sp.name} (${sp.cls})` : sp.name;
      const castBtn = sp.data && (sp.prepared || sp.level === 0 || canCast) ? `
            <button type="button" class="btn btn--small" id="cast-${sp.key}" data-action="cast-spell" data-spell="${sp.key}"
                    aria-label="Cast ${esc(full)}"${canCast ? '' : ` aria-disabled="true" title="${esc(WASD.spellCast.whyNot(sp))}"`}>Cast</button>` : '';
      const star = WASD.favorites.button('spells', sp.name, full, `spell-${sp.key}`);
      const regainBtn = usedUp ? `
            <button type="button" class="btn btn--small" id="regain-${sp.limit.id}" data-action="spell-regain" data-res="${sp.limit.id}" data-spell="${sp.key}" aria-label="Regain ${esc(full)}">Regain</button>` : '';
      return `
        <li class="spell-row">
          <div class="spell-row__head">
            <p class="spell-row__name"><strong>${esc(sp.name)}</strong>${tags.map((t) => ` <span class="tag${t === 'Prepared' || /^Always prepared|always known$/.test(t) ? ' tag--on' : ''}">${esc(t)}</span>`).join('')}</p><span class="item-row__buttons">${castBtn}${regainBtn}${star}</span>
          </div>
          ${usedUp ? `<p class="hint">${slotsToo ? 'Cast it with a spell slot, or without one again after' : 'Comes back after'} ${WASD.spellCast.restText(sp)}.</p>` : ''}
          ${sp.data ? `<p class="muted">${esc(P.facts(sp.data))}</p>${P.details(sp.data)}` : '<p class="hint">The app has no details for this spell. If it is from a content pack, turn the pack on or import it on the <a href="#/content">Content packs page</a>.</p>'}
        </li>`;
    };
    /** A list of spells grouped by level, with headings of level `tag`. */
    const byLevel = (list, r, tag) => {
      const groups = {};
      list.filter((sp) => !WASD.favorites.has('spells', sp.name)).forEach((sp) => { (groups[sp.level] = groups[sp.level] || []).push(sp); });
      return Object.keys(groups).sort().map((lvl) => `
      <${tag} class="spell-group">${P.LEVEL_NAME[lvl]}</${tag}>
      <ul class="spell-list">${groups[lvl].map((sp) => row(sp, r)).join('')}</ul>`).join('');
    };
    /** How many of a class's spells are chosen against its table, and its Change spells button. */
    const chooser = (c) => {
      const r = P.rulesFor(ch, 'manage', 0, c.name);
      const parts = [];
      if (c.cantripsKnown) parts.push(`Cantrips ${c.cantripsChosen} of ${c.cantripsKnown}`);
      if (r.kind === 'known') parts.push(`Spells known ${c.spellsChosen} of ${c.spellsKnown}`);
      if (r.kind === 'prepared') parts.push(`Prepared ${c.spellsChosen} of ${c.preparedMax}`);
      if (r.kind === 'spellbook') parts.push(`Spellbook ${c.spellsChosen} spells`, `Prepared ${c.preparedCount} of ${c.preparedMax}`);
      const alwaysPrep = s.spells.filter((x) => x.always && !x.source && x.cls === c.name).length;
      if (alwaysPrep) parts.push(`${alwaysPrep} always prepared`);
      const id = several ? `change-spells-${WASD.slug(c.name)}` : 'change-spells';
      return `<p class="hint">${esc(parts.join(' · '))}</p>
        <div class="button-row"><button type="button" class="btn btn--small" id="${id}" data-action="change-spells" data-cls="${esc(c.name)}" aria-haspopup="dialog">Change ${several ? `${esc(c.name.toLowerCase())} ` : ''}spells</button></div>`;
    };
    const none = '<p class="muted">No spells chosen yet. Press Change spells to choose them.</p>';
    let spells;
    if (several) {
      // Each class has its own section: its ability, save DC and attack bonus, then its spells.
      const rest = s.spells.filter((sp) => !s.classes.some((c) => c.name === sp.cls));
      spells = s.classes.map((c) => `
        <${sub3}>${esc(c.name)} spells</${sub3}>
        <p>${esc(c.ability)} · Spell save DC <strong>${c.saveDC}</strong> · Spell attack <strong>${signed(c.attackBonus)}</strong></p>
        ${chooser(c)}
        ${byLevel(s.spells.filter((sp) => sp.cls === c.name), P.rulesFor(ch, 'manage', 0, c.name), sub4) || none}`).join('')
        + (rest.length ? `<${sub3}>Other spells</${sub3}>${byLevel(rest, null, sub4)}` : '');
    } else {
      const only = s.classes[0];
      spells = (only ? chooser(only) : '') + (byLevel(s.spells, only ? P.rulesFor(ch, 'manage') : null, sub3) || none);
    }
    const fx = s.attackEffects;
    const attackNote = [fx.adv.length && `advantage from ${WASD.listNames(fx.adv)}`, fx.dis.length && `disadvantage from ${WASD.listNames(fx.dis)}`].filter(Boolean).join(', ');
    // Each slot level: a count in words, plus Use and Regain buttons (aria-disabled when they can't act).
    const slots = (s.slots || []).map((sl) => {
      const left = sl.total - sl.used;
      return `
      <li class="item-row">
        <span>Level ${sl.level}${sl.key === 'pact' ? ' pact' : ''}: <strong>${left} of ${sl.total}</strong> slots left
          <span class="pips" aria-hidden="true">${Array.from({ length: sl.total }, (_, i) => (i < left ? '●' : '○')).join(' ')}</span></span>
        <span class="item-row__buttons">
          <button type="button" class="btn btn--small" id="slot-use-${sl.key}" data-action="slot-use" data-level="${sl.key}"
                  aria-label="Use a ${WASD.spellSlots.slotName(sl)}"${left ? '' : ' aria-disabled="true"'}>Use a slot</button>
          <button type="button" class="btn btn--small" id="slot-regain-${sl.key}" data-action="slot-regain" data-level="${sl.key}"
                  aria-label="Regain a ${WASD.spellSlots.slotName(sl)}"${sl.used ? '' : ' aria-disabled="true"'}>Regain</button>
        </span>
      </li>`;
    }).join('');

    // Starred spells first, whatever their level or class; they are left out of the lists below.
    const starred = s.spells.filter((sp) => WASD.favorites.has('spells', sp.name));
    const rulesOf = (sp) => { const c = several ? s.classes.find((x) => x.name === sp.cls) : s.classes[0]; return c ? P.rulesFor(ch, 'manage', 0, c.name) : null; };
    const favorites = starred.length ? `
      <${sub3} class="spell-group">Favorites</${sub3}>
      <ul class="spell-list">${starred.map((sp) => row(sp, rulesOf(sp))).join('')}</ul>` : '';
    const inForm = ch.combat.wildshape && !ch.combat.wildshape.canCast ? '<p class="callout">You can’t cast spells in Wild Shape. You keep concentrating on a spell you already cast.</p>'
      : ch.combat.form && ch.combat.form.noSpells ? `<p class="callout">You can’t cast spells in ${esc(ch.combat.form.name)}. You keep concentrating on a spell you already cast.</p>` : '';

    // Two blocks: numbers, slots and the last roll, then the spells. Side by side in a wide card in Compact mode.
    return `
      <div class="spell-layout"><div class="spell-cols">
      <div class="spell-side">
      ${several ? '' : `<dl class="stat-list">
        <div class="stat"><dt>Spell save DC</dt><dd>${s.saveDC}</dd></div>
        <div class="stat"><dt>Spell attack</dt><dd>${signed(s.attackBonus)}</dd></div>
        <div class="stat"><dt>Ability</dt><dd>${esc(s.ability)}</dd></div>
      </dl>`}
      ${attackNote ? `<p class="hint">Spell attacks: ${esc(attackNote)} (applied when you cast).</p>` : ''}
      ${slots ? `<${h}>Spell slots</${h}>${several ? '<p class="hint">Any slot can cast the spells of any of your classes.</p>' : ''}<ul class="item-list">${slots}</ul>` : ''}
      ${inForm}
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
      ${favorites}
      ${spells}
      </div>
      </div></div>`;
  },
});
