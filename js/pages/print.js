/*
 * print.js: the Print page (#/print): the character as a paper sheet, to print or save as a PDF with the browser.
 *
 * The page shows the sheet as it will come out, black on white in every theme (css/print.css). What can change at the
 * table has boxes or a line to write on: hit points, spell slots, uses. The numbers are the character's normal ones:
 * conditions, exhaustion, powers that are on and Wild Shape are left out.
 */
(function (WASD) {
  'use strict';

  const { esc, signed } = WASD;
  const ORD = ['Cantrips', '1st level', '2nd level', '3rd level', '4th level', '5th level', '6th level', '7th level', '8th level', '9th level'];
  const ui = { text: false, story: false, notes: false, large: false };
  document.addEventListener('wasd:character-replaced', () => { Object.assign(ui, { text: false, story: false, notes: false }); });

  /** The sheet without what is going on right now. */
  function plainSheet() {
    const raw = JSON.parse(JSON.stringify(WASD.raw));
    const c = raw.combat;
    delete c.wildshape;
    delete c.form;
    Object.assign(c, { active: {}, conditions: [], customConditions: [], exhaustion: 0 });
    return WASD.rules.derive(raw);
  }

  const LINE = '<span class="sheet__line" aria-hidden="true"></span>';
  /** Empty boxes to tick off; the count is in words for screen readers. Many uses: the number and a line. */
  const boxes = (n) => (n > 0 && n <= 12 ? `<span class="sheet__boxes" aria-hidden="true">${'☐'.repeat(n)}</span><span class="visually-hidden">${n}</span>` : `<strong>${n}</strong> ${LINE}`);
  const note = (text) => `<span class="sheet__note">${text}</span>`;
  const section = (title, body, long) => (body ? `<section class="sheet__part${long ? ' sheet__part--long' : ''}"><h3>${esc(title)}</h3>${body}</section>` : '');
  const stat = (label, value, more) => `<div class="sheet__stat"><dt>${label}</dt><dd>${value}${more ? note(more) : ''}</dd></div>`;

  function numbers(ch) {
    const c = ch.combat;
    const speeds = (c.otherSpeeds || []).map((x) => `${x.name.toLowerCase()} ${x.feet} ft`).join(', ');
    const three = '<span class="sheet__boxes" aria-hidden="true">☐☐☐</span>';
    return `<dl class="sheet__stats">
      ${stat('Armor Class', c.armorClass, esc(c.armorName))}
      ${stat('Hit points', c.hp.max, `Now ${LINE}<br>Temp ${LINE}`)}
      ${stat('Initiative', signed(c.initiative))}
      ${stat('Speed', `${c.speed} ft`, esc(speeds))}
      ${stat('Proficiency', signed(ch.proficiencyBonus))}
      ${stat('Passive Perception', ch.passivePerception)}
      ${stat('Hit dice', esc(c.hitDice), `Used ${LINE}`)}
      ${stat('Death saves', note(`Success ${three}`), `Failure ${three}`)}
    </dl>`;
  }

  const abilities = (ch) => `<table class="sheet__table"><thead><tr><th scope="col">Ability</th><th scope="col">Score</th><th scope="col">Check</th><th scope="col">Save</th></tr></thead>
    <tbody>${ch.abilities.map((a) => `<tr><th scope="row">${a.name}</th><td>${a.score}</td><td>${signed(a.check)}</td><td>${signed(a.save)}${a.saveProficient ? ' <span class="sheet__mark">P</span>' : ''}</td></tr>`).join('')}</tbody></table>`;

  const skills = (ch) => `<ul class="sheet__skills">${ch.skills.map((s) => `<li><strong>${signed(s.bonus)}</strong> ${esc(s.name)}${s.proficiency === 'none' ? '' : ` <span class="sheet__mark">${s.proficiency === 'expertise' ? 'E' : 'P'}</span>`}</li>`).join('')}</ul>
    <p class="sheet__key">P: proficient${ch.skills.some((s) => s.proficiency === 'expertise') ? '. E: expertise, twice the proficiency bonus' : ''}.</p>`;

  function attacks(ch) {
    const rows = WASD.favorites.sort('attacks', ch.combat.attacks, (a) => a.id);
    return rows.length ? `<table class="sheet__table"><thead><tr><th scope="col">Attack</th><th scope="col">To hit</th><th scope="col">Damage</th><th scope="col">Range and notes</th></tr></thead>
      <tbody>${rows.map((a) => `<tr><th scope="row">${esc(a.name)}</th><td>${a.toHit === null ? '—' : signed(a.toHit)}</td><td>${esc(WASD.rules.formatDamage(a.damage))}</td><td>${esc([a.range, a.note].filter(Boolean).join('. '))}</td></tr>`).join('')}</tbody></table>` : '';
  }

  function resources(ch) {
    const back = (r) => (r.recharge === 'short' ? 'short or long rest' : r.recharge === 'none' ? 'not with a rest' : 'long rest');
    const rows = ch.combat.resources.filter((r) => !r.spell).map((r) => (r.unlimited ? `<strong>${esc(r.name)}</strong>: unlimited`
      : `<strong>${esc(r.name)}</strong> ${boxes(r.max)} ${note(`${back(r)}${r.die ? `, ${esc(r.die)}` : ''}`)}`));
    return rows.length ? `<ul>${rows.map((x) => `<li>${x}</li>`).join('')}</ul>` : '';
  }

  function spells(ch) {
    const s = ch.spellcasting;
    if (!s || !s.spells.length) return '';
    const line = (c) => `${esc(c.ability)}, save DC <strong>${c.saveDC}</strong>, attack <strong>${signed(c.attackBonus)}</strong>`;
    const head = s.classes.length ? s.classes.map((c) => `${s.classes.length > 1 ? `<strong>${esc(c.name)}</strong>: ` : ''}${line(c)}`).join('<br>') : line(s);
    const slots = (s.slots || []).filter((x) => x.total).map((x) => `<span class="sheet__slot">${ORD[x.level].replace(' level', '')}${x.pact ? ' (pact)' : ''} ${boxes(x.total)}</span>`).join(' ');
    const ready = s.spells.some((x) => x.level && !x.prepared); // only worth marking when some aren't
    const name = (sp) => {
      const marks = [sp.data && sp.data.concentration ? 'C' : '', sp.data && sp.data.ritual ? 'R' : ''].filter(Boolean).join(', ');
      return `${ready && sp.level && sp.prepared ? '✓\u00a0' : ''}${esc(sp.name)}${marks ? ` (${marks})` : ''}`;
    };
    const levels = [...new Set(s.spells.map((x) => x.level))].sort((a, b) => a - b);
    return `<p>${head}</p>${slots ? `<p><strong>Slots:</strong> ${slots}</p>` : ''}
      ${levels.map((l) => `<p><strong>${ORD[l]}:</strong> ${WASD.favorites.sort('spells', s.spells.filter((x) => x.level === l), (x) => x.name).map(name).join(', ')}</p>`).join('')}
      <p class="sheet__key">${ready ? '✓: prepared. ' : ''}C: concentration. R: ritual.</p>`;
  }

  function equipment(ch) {
    const { items, coins } = ch.equipment;
    const word = (i) => `${esc(i.name)}${i.qty > 1 || i.consumable ? ` (${Number(i.qty) || 0})` : ''}${i.equipped ? ` ${note('equipped')}` : ''}`;
    const money = [['pp', 'platinum'], ['gp', 'gold'], ['ep', 'electrum'], ['sp', 'silver'], ['cp', 'copper']].filter(([k]) => Number((coins || {})[k])).map(([k, w]) => `${Number(coins[k])} ${w}`).join(', ');
    return `${items.length ? `<p>${items.map(word).join(', ')}</p>` : ''}<p><strong>Coins:</strong> ${money || 'none'}</p>`;
  }

  function proficiencies(ch) {
    const known = (l, words) => (l || []).map((x) => words[x] || (WASD.weaponData(x) || { name: String(x).replace(/^name:/, '').replace(/-/g, ' ') }).name.toLowerCase());
    const armor = known(ch.equipment.armorProfs, { light: 'light armor', medium: 'medium armor', heavy: 'heavy armor', shield: 'shields' });
    const weapons = known(ch.equipment.weaponProfs, { simple: 'simple weapons', martial: 'martial weapons' });
    const row = (label, l) => (l.length ? `<p><strong>${label}:</strong> ${esc(l.join(', '))}</p>` : '');
    return row('Armor', armor) + row('Weapons', weapons) + row('Tools', ch.tools) + row('Languages', ch.languages);
  }

  function features(ch) {
    const all = [...ch.features, ...ch.feats.map((x) => ({ name: x.name, source: 'feat', summary: x.summary }))];
    if (!all.length) return '';
    if (ui.text) return `<div class="sheet__columns">${all.map((f) => `<p class="pre-line"><strong>${esc(f.name)}</strong> ${note(esc(f.source))}<br>${esc(f.summary)}</p>`).join('')}</div>`;
    return `<p>${all.map((f) => `${esc(f.name)} ${note(`(${esc(f.source)})`)}`).join(', ')}</p>`;
  }

  /** Forms a feat lets the character change into (js/play/transform.js), and what each one changes. */
  const forms = () => WASD.forms.list(WASD.raw).map((x) => `<p><strong>${esc(x.name)}</strong> ${note(esc(x.feat))} ${esc(WASD.forms.words(x).join('; '))}</p>`).join('');

  function story(ch) {
    const t = ch.traits || {};
    const p = (label, x) => (x ? `<p class="pre-line"><strong>${label}:</strong> ${esc(x)}</p>` : '');
    return p('Personality', t.personality) + p('Ideal', t.ideal) + p('Bond', t.bond) + p('Flaw', t.flaw) + p('Backstory', ch.backstory);
  }

  function notes() {
    const all = WASD.getNotes();
    const one = (n) => `<p class="pre-line"><strong>${esc(n.title)}</strong>${n.date ? ` ${note(esc(WASD.notes.dateText(n.date)))}` : ''}${n.done ? ` ${note('done')}` : ''}${n.text ? `<br>${esc(n.text)}` : ''}</p>`;
    return WASD.notes.KINDS.map((k) => [k, WASD.notes.sorted(k.id, all)]).filter(([, l]) => l.length).map(([k, l]) => `<h4>${k.many}</h4>${l.map(one).join('')}`).join('');
  }

  function sheet() {
    const ch = plainSheet();
    const id = ch.identity;
    const pic = WASD.getPicture();
    const several = id.classes.length > 1;
    const sub = id.classes.map((c) => c.subclass).filter(Boolean).join(', ');
    return `<article class="sheet${ui.large ? ' sheet--large' : ''}" id="sheet" aria-labelledby="sheet-name">
      <header class="sheet__head">
        ${pic ? WASD.picture.img(pic, 'sheet__picture') : ''}
        <div><h2 id="sheet-name">${esc(id.name)}</h2>
          <p>${esc([`${id.raceLabel} ${id.classLabel}${several ? `, level ${id.level}` : ` ${id.level}`}`, sub].filter(Boolean).join(' · '))}</p>
          <p>${esc([id.background, id.alignment, `${id.experience || 0} XP`].filter((x) => x && x !== 'Not chosen yet').join(' · '))}</p></div>
      </header>
      ${numbers(ch)}
      <div class="sheet__grid">
        ${section('Abilities and saves', abilities(ch))}
        ${section('Skills', skills(ch))}
      </div>
      ${section('Attacks', attacks(ch))}
      <div class="sheet__flow">
        ${section('Limited uses', resources(ch))}
        ${section('Forms', forms())}
        ${section('Spells', spells(ch))}
        ${section('Equipment', equipment(ch))}
        ${section('Proficiencies and languages', proficiencies(ch))}
        ${ui.text ? '' : section('Features', features(ch))}
      </div>
      ${ui.text ? section('Features', features(ch), true) : ''}
      ${ui.story ? section('Traits and backstory', story(ch), true) : ''}
      ${ui.notes ? section('Notes', notes(), true) : ''}
      <p class="sheet__foot">Hero’s Ledger. Dungeons &amp; Dragons 5th edition, 2014 rules.</p>
    </article>`;
  }

  WASD.inputs['print-option'] = (el) => {
    ui[el.dataset.option] = el.checked;
    WASD.refresh();
    WASD.announce(el.dataset.option === 'large' ? `Large print ${el.checked ? 'on' : 'off'}.` : `${el.dataset.name} ${el.checked ? 'added to' : 'left out of'} the sheet.`);
  };
  WASD.actions['print-now'] = () => { WASD.announce('Opening the print window.'); window.print(); };

  WASD.pages.print = {
    title: 'Print',
    render() {
      if (!WASD.hasCharacter()) return '<p>There is no character to print yet.</p><p><a href="#/">Create or import a character first</a></p>';
      const option = (key, label, name) => `<div class="choice choice--inline"><input type="checkbox" id="print-${key}" data-input="print-option" data-option="${key}" data-name="${name}"${ui[key] ? ' checked' : ''}><label for="print-${key}">${label}</label></div>`;
      const n = WASD.getNotes().length;
      return `
        <div class="print-options">
          <p id="print-hint">A sheet for the table, on paper or as a PDF. In the print window, choose “Save as PDF” as the printer to make a file. It shows the normal numbers, without conditions or powers that are on now.</p>
          <fieldset class="condition-grid"><legend>Also put on the sheet</legend>
            ${option('text', 'The text of every feature', 'Feature text')}
            ${option('story', 'Traits and backstory', 'Traits and backstory')}
            ${n ? option('notes', `Notes (${n})`, 'Notes') : ''}
            ${option('large', 'Large print', 'Large print')}
          </fieldset>
          <div class="button-row"><button type="button" class="btn btn--primary" id="print-now" data-action="print-now" aria-describedby="print-hint">Print or save as PDF</button></div>
        </div>
        ${sheet()}`;
    },
  };
})(window.WASD);
