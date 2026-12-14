/*
 * transform.js: forms a feat from a content pack lets a character change into (a half-beast shape, a tree shape).
 *
 * A pack feat's `forms` (js/packs/packs.js) say what changes: ability scores and bonuses, an Armor Class it can't be lower than,
 * speeds, natural weapons, no spells, and `beast`: a beast of the free rules whose statistics replace the character's.
 * The Combat card has a button for each form and one for the normal form. The choice is saved as
 *   raw.combat.form = { feat: 'Moon Shape', name: 'Moth Form', gear: true }     gear: equipment still works in a beast's form
 * and js/core/rules.js works the sheet out with it. Unlike Wild Shape (js/play/wild-shape.js) the character keeps their own hit
 * points, and dropping to 0 doesn't end the form. A form whose feat is gone, or whose pack is off, does nothing.
 *   WASD.forms.list(raw)       [{ feat, name, ...the form }]   every form the character's feats give
 *   WASD.forms.formOf(raw)     the one they are in, or null
 *   WASD.forms.html(ch, h)     the part of the Combat card
 *   WASD.forms.words(form)     what a form changes, in words (a list)
 */
(function (WASD) {
  'use strict';

  const { esc } = WASD;
  const { abilityName, abilityMod, formatModifier } = WASD.rules;

  function list(raw) {
    const names = [...new Set((raw.feats || []).map((x) => x && x.name))];
    return names.flatMap((n) => ((WASD.featData(n) || {}).forms || []).map((x) => ({ ...x, feat: n })));
  }
  function formOf(raw) {
    const f = raw.combat && raw.combat.form;
    if (!f || typeof f !== 'object') return null;
    const form = list(raw).find((x) => x.feat === f.feat && x.name === f.name);
    if (!form) return null;
    const data = form.beast ? WASD.wildShape.beast(form.beast) : null;
    return { ...form, data, gear: !data || f.gear === true };
  }

  // ---------- In words ----------

  const orList = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} or ${xs[xs.length - 1]}`);
  function words(form) {
    const scores = (form.modifiers || []).map((m) => `${formatModifier(m)}${m.set ? ' (unless already higher)' : ''}`);
    return [
      form.beast ? `the statistics of a ${form.beast.toLowerCase()} (with your own Intelligence, Wisdom, Charisma, proficiencies and hit points)` : '',
      ...scores,
      form.ac ? `Armor Class at least ${form.ac} (a shield adds to it)` : '',
      ...(form.speeds || []).map((x) => `${x.kind} ${x.feet === 'walk' ? 'equal to your walking speed' : `${x.feet} ft`}`),
      ...(form.attacks || []).map((a) => `${a.name} ${a.dice} ${a.type} (${orList(a.ability.map(abilityName))}${a.range ? `, ${a.range}` : ''})`),
      form.noSpells ? 'no spells' : '',
      form.regain ? `${form.regain} + your Constitution modifier hit points at the start of your turn, at half your hit points or less` : '',
      form.exhaustion ? `${form.exhaustion} ${form.exhaustion === 1 ? 'level' : 'levels'} of exhaustion when it ends` : '',
    ].filter(Boolean);
  }

  // ---------- Changing ----------

  const sameForm = (a, b) => !!a && !!b && a.feat === b.feat && a.name === b.name;
  /** Change into a form, or (null) back to the normal one. */
  function change(next) {
    const now = WASD.character.combat.form;
    const name = WASD.character.identity.name;
    if (WASD.character.combat.wildshape) { WASD.announce('You are in Wild Shape. Press Turn back first.'); return; }
    if (sameForm(now, next) || (!now && !next)) { WASD.announce(next ? `${name} is already in ${next.name}.` : `${name} is already in normal form.`); return; }
    const tired = (now && now.exhaustion) || 0;
    const { active, exhaustion } = WASD.raw.combat;
    const step = WASD.combat.remember(next ? `changing into ${next.name}` : `leaving ${now.name}`);
    if (tired) step.before = { active: { ...(active || {}) }, exhaustion: exhaustion || 0 };
    WASD.updateCharacter((raw) => {
      if (next) raw.combat.form = { feat: next.feat, name: next.name }; else delete raw.combat.form;
      if (tired) raw.combat.exhaustion = Math.min(6, (raw.combat.exhaustion || 0) + tired);
    });
    const c = WASD.character.combat;
    WASD.announce([
      next ? `${name} changes into ${next.name}.` : `${name} is back in normal form.`,
      tired ? `Leaving ${now.name} gives ${tired} ${tired === 1 ? 'level' : 'levels'} of exhaustion: now ${c.exhaustion}.` : '',
      `AC ${c.armorClass}, HP ${c.hp.current} of ${c.hp.max}, speed ${c.speed} feet.`,
      next && next.noSpells ? 'No spells in this form.' : '',
    ].filter(Boolean).join(' '));
  }
  WASD.actions['form-take'] = (el) => change(list(WASD.raw)[Number(el.dataset.form)] || null);
  WASD.actions['form-normal'] = () => change(null);
  WASD.inputs['form-gear'] = () => {
    const now = WASD.character.combat.form;
    if (!now || !now.data) return;
    WASD.updateCharacter((raw) => { raw.combat.form = { feat: now.feat, name: now.name, ...(now.gear ? {} : { gear: true }) }; });
    const c = WASD.character.combat;
    WASD.announce(`Equipment ${c.form.gear ? 'is worn and works' : 'merges into the form and does nothing'}. AC ${c.armorClass}.`);
  };

  /** Hit points back at the start of a turn (`regain` + the Constitution modifier), at half or less and not at 0. */
  const regainOf = (ch, form) => Math.max(1, form.regain + abilityMod(ch.abilities.find((a) => a.key === 'con').score));
  WASD.actions['form-regain'] = () => {
    const ch = WASD.character;
    const { form, hp } = ch.combat;
    if (!form || !form.regain) return;
    if (hp.current === 0) { WASD.announce(`At 0 hit points ${form.name} gives no hit points back.`); return; }
    if (hp.current > hp.max / 2) { WASD.announce(`Only at half the hit points or less: ${Math.floor(hp.max / 2)} of ${hp.max}. Now ${hp.current}.`); return; }
    const got = WASD.combat.healSelf(regainOf(ch, form), form.name);
    const after = WASD.character.combat.hp;
    WASD.announce(`${ch.identity.name} regains ${got} hit points. HP ${after.current} of ${after.max}.`);
  };

  // ---------- The Combat card ----------

  const paras = (text) => String(text || '').split('\n').filter((x) => x.trim()).map((x) => `<p>${esc(x)}</p>`).join('');
  function html(ch, h) {
    const all = list(WASD.raw);
    if (!all.length || ch.combat.wildshape) return '';
    const now = ch.combat.form;
    const b = now && now.data;
    const button = (id, action, label, on, more) => `<button type="button" class="btn btn--small btn--toggle" id="${id}" data-action="${action}"${more || ''} aria-pressed="${on}">${esc(label)}</button>`;
    // Two feats can have a form with the same name (a fruit's two stages): then the feat is named too.
    const label = (x) => (all.filter((y) => y.name === x.name).length > 1 ? `${x.name} (${x.feat})` : x.name);
    const more = b ? [...b.traits, ...b.actions.filter((a) => !/Weapon Attack:/.test(a.text))] : [];
    return `
      <section class="callout wild-form" aria-labelledby="forms-title">
        <${h} id="forms-title">Form: ${esc(now ? now.name : 'normal')}</${h}>
        <div class="button-row" role="group" aria-label="Change form">
          ${button('form-normal', 'form-normal', 'Normal form', !now)}
          ${all.map((x, i) => button(`form-take-${i}`, 'form-take', label(x), sameForm(now, x), ` data-form="${i}"`)).join('')}
        </div>
        ${now ? `
        <p>${esc(`On the sheet now: ${words(now).join('; ') || 'nothing else changes'}.`)}</p>
        ${now.regain ? `<div class="button-row"><button type="button" class="btn btn--small" id="form-regain" data-action="form-regain">Start of turn: regain ${regainOf(ch, now)} hit points</button></div>` : ''}
        ${b ? `<p class="muted">${esc(`${b.size}. Senses: ${b.senses}.`)}</p>
        ${more.length ? `<ul class="plain-list companion__traits" data-keep-words>${more.map((t) => `<li><strong>${esc(t.name)}.</strong> ${esc(t.text)}</li>`).join('')}</ul>` : ''}
        <div class="choice choice--inline"><input type="checkbox" id="form-gear" data-input="form-gear"${now.gear ? ' checked' : ''}><label for="form-gear">My equipment is worn and still works in this form (ask your DM)</label></div>` : ''}
        ${now.text ? `<details class="form-text"><summary>The text of ${esc(now.name)}</summary>${paras(now.text)}</details>` : ''}` : ''}
      </section>`;
  }

  WASD.forms = { list, formOf, words, html, change };
})(window.WASD);
