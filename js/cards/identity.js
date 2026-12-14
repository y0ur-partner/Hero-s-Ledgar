/*
 * IDENTITY CARD: name, race, subrace, class, level, background, the
 * character's picture (js/play/picture.js), Level history (restore an earlier level) and Export.
 * OWNER: Person C
 *
 * Every Level Up saves the level being left (WASD.saveSnapshot). Restoring a
 * level asks first; the level you leave is saved too, so you can switch back.
 * Import and the full character list are on the Characters page (js/pages/characters.js).
 */
(function (WASD) {
  'use strict';

  // ---------- Edit details: name, background, alignment, experience, traits, backstory ----------
  const TEXT_FIELDS = [
    { key: 'name', label: 'Name', max: 40, required: true },
    { key: 'background', label: 'Background', max: 60 },
    { key: 'alignment', label: 'Alignment', max: 40 },
  ];
  const TRAITS = [
    { key: 'personality', label: 'Personality traits' },
    { key: 'ideal', label: 'Ideals' },
    { key: 'bond', label: 'Bonds' },
    { key: 'flaw', label: 'Flaws' },
  ];
  const BAD = /[<>`]/; // the same rule as Import: these characters are never needed in a character
  /** A typed background as the app writes it ("acolyte" -> "Acolyte"), or the text itself. */
  const realBackground = (text) => { const t = String(text || '').trim(); return Object.keys(WASD.backgrounds).find((n) => WASD.packs.same(n, t)) || t; };
  WASD.actions['edit-details'] = (el) => {
    const raw = WASD.raw;
    const t = raw.traits || {};
    const initial = {
      name: raw.identity.name, background: raw.identity.background, alignment: raw.identity.alignment,
      experience: String(raw.identity.experience || 0), backstory: raw.backstory || '',
      personality: t.personality || '', ideal: t.ideal || '', bond: t.bond || '', flaw: t.flaw || '',
    };
    const input = (f, x) => `
      <div class="field">
        <label for="detail-${x.key}">${x.label}</label>
        <input class="input" type="text" id="detail-${x.key}" name="${x.key}" maxlength="${x.max}" autocomplete="off" value="${WASD.esc(f[x.key] || '')}"${x.key === 'background' ? ' list="background-list" aria-describedby="detail-background-hint"' : ''}>
        ${x.key === 'background' ? `<datalist id="background-list">${Object.keys(WASD.backgrounds).map((n) => `<option value="${WASD.esc(n)}"></option>`).join('')}</datalist>
        <p class="hint" id="detail-background-hint">${Object.keys(WASD.backgrounds).length > 1 ? 'The backgrounds in the list (Acolyte from the free rules, and the ones in your content packs) add their skills, languages, tools and feature.' : 'Acolyte (from the free rules) adds Insight, Religion, two languages and its feature. You can add others on the Content packs page.'} Any other background is your own text.</p>` : ''}
      </div>`;
    const area = (f, key, label, rows, max) => `
      <div class="field">
        <label for="detail-${key}">${label}</label>
        <textarea class="input" id="detail-${key}" name="${key}" rows="${rows}" maxlength="${max}">${WASD.esc(f[key] || '')}</textarea>
      </div>`;
    WASD.wizard.open({
      title: `Edit details: ${raw.identity.name}`,
      finishLabel: 'Save details',
      opener: el,
      initial,
      steps: [{
        title: 'Details',
        render: ({ fields: f }) => `
          ${TEXT_FIELDS.map((x) => input(f, x)).join('')}
          <div class="field field--narrow">
            <label for="detail-experience">Experience points</label>
            <input class="input" type="number" inputmode="numeric" min="0" max="355000" step="1" id="detail-experience" name="experience" value="${WASD.esc(f.experience)}">
          </div>
          <div class="button-row">
            <button type="button" class="btn btn--small" id="roll-traits" data-wiz-action="rollTraits">Roll traits from the background’s tables</button>
          </div>
          ${TRAITS.map((x) => area(f, x.key, x.label, 2, 500)).join('')}
          ${area(f, 'backstory', 'Backstory', 6, 4000)}
          <p class="hint">Level, class, race and ability scores change through Level Up and the rules, not here.</p>`,
        actions: {
          // Suggested characteristics (SRD): two personality traits, one ideal, one bond, one flaw.
          rollTraits(state) {
            const name = realBackground(state.fields.background);
            const bg = WASD.backgroundData(name);
            if (!bg) return 'Set the background to one from the list first, such as Acolyte: your own text has no tables.';
            const t = bg.characteristics || {}; // a background from a content pack can have some of them, or none
            if (!Object.keys(t).length) return `${name} has no tables for traits. You can add them on the Content packs page.`;
            const pick = (list) => list[WASD.dice.roll(1, list.length)[0] - 1];
            if (t.personality) {
              const a = pick(t.personality); let b = pick(t.personality);
              for (let i = 0; i < 10 && b === a; i++) b = pick(t.personality);
              state.fields.personality = b === a ? a : `${a} ${b}`;
            }
            ['ideal', 'bond', 'flaw'].filter((k) => t[k]).forEach((k) => { state.fields[k] = pick(t[k]); });
            return 'Traits rolled from the background’s tables. Read them below, change anything, then Save details.';
          },
        },
        validate({ fields: f }) {
          if (!String(f.name || '').trim()) return { message: 'Enter a name.', field: 'detail-name' };
          const xp = String(f.experience || '').trim();
          if (!/^\d+$/.test(xp) || Number(xp) > 355000) return { message: 'Experience must be a whole number from 0 to 355,000.', field: 'detail-experience' };
          const bad = ['name', 'background', 'alignment', 'personality', 'ideal', 'bond', 'flaw', 'backstory'].find((k) => BAD.test(f[k] || ''));
          if (bad) return { message: 'Please leave out the characters < > and `.', field: `detail-${bad}` };
          return null;
        },
      }],
      onFinish({ fields: f }) {
        WASD.updateCharacter((r) => {
          r.identity.name = String(f.name).trim();
          const background = realBackground(f.background) || 'Not chosen yet';
          // One whose pack is off stays marked as coming from a pack.
          if (background !== r.identity.background || WASD.backgroundData(background)) WASD.setBackground(r, background);
          r.identity.alignment = String(f.alignment || '').trim() || 'Not chosen yet';
          r.identity.experience = Number(f.experience);
          r.traits = { personality: f.personality || '', ideal: f.ideal || '', bond: f.bond || '', flaw: f.flaw || '' };
          r.backstory = f.backstory || '';
        });
        WASD.announce(`Details saved for ${WASD.raw.identity.name}.`);
      },
      onCancel() { WASD.announce('Details not changed.'); },
    });
  };

  WASD.actions['restore-level'] = async (el) => {
    const level = Number(el.dataset.level);
    const ch = WASD.character;
    const name = ch.identity.name;
    const now = ch.identity.level;
    const ok = await WASD.confirm({
      opener: el,
      title: `Restore ${name} to level ${level}?`,
      message: `${name}'s sheet goes back to how it was at level ${level}. The current level ${now} sheet is kept in Level history, so you can switch back.`,
      confirmLabel: `Restore level ${level}`,
    });
    if (!ok) { WASD.announce('Nothing changed.'); return; }
    WASD.restoreLevel(level);
    const after = WASD.character;
    WASD.announce(`${name} is level ${after.identity.level} again. HP ${after.combat.hp.current} of ${after.combat.hp.max}. Level ${now} is saved in Level history.`);
  };

  WASD.registerCard({
    id: 'identity',
    title: 'Identity',
    icon: 'user',

    summary(ch) {
      const id = ch.identity;
      // "High Elf Rogue 5", or "High Elf Rogue 3 / Wizard 2" with several classes.
      return `${id.raceLabel} ${id.classLabel}${id.classes.length > 1 ? '' : ` ${id.level}`} · ${id.background}`;
    },

    render(ch, ctx) {
      const { esc } = WASD;
      const id = ch.identity;
      const h = ctx.sub;
      const history = WASD.getHistory();
      const rows = history.map((s) => `
        <li class="item-row">
          <span>Level ${s.level}${s.savedAt ? ` <span class="muted">(saved ${esc(s.savedAt)})</span>` : ''}</span>
          <button type="button" class="btn btn--small" id="restore-level-${s.level}" data-action="restore-level" data-level="${s.level}"
                  aria-label="Restore ${esc(id.name)} to level ${s.level}" aria-haspopup="dialog">Restore</button>
        </li>`).join('');

      // "Bard (College of Tests, from your pack My pack)"; a class from a pack: "Lanternwarden (Oath of Embers), from your pack Lamp Pack".
      const subText = (c) => `${c.subclass ? ` (${c.subclass}${c.pack && c.pack !== c.classPack ? `, from your pack ${c.pack}` : ''})` : ''}${c.classPack ? `, from your pack ${c.classPack}` : ''}`;
      // Change subclass: when a content pack gives a choice, or the one the character has can't be found,
      // or a class from a pack got its first subclass after the character passed that level.
      const changeable = id.classes.filter((c) => WASD.classData[c.name] && WASD.classData[c.name].subclass && c.level >= WASD.classData[c.name].subclass.level
        && (c.missing || WASD.subclassesFor(c.name).length > 1 || (!c.subclass && WASD.subclassesFor(c.name).length > 0)));
      const changeSub = changeable.map((c) => `
          <button type="button" class="btn btn--small" id="change-subclass-${WASD.slug(c.name)}" data-action="change-subclass" data-cls="${esc(c.name)}" aria-haspopup="dialog">${c.subclass ? 'Change' : 'Choose'} ${id.classes.length > 1 ? `${esc(c.name.toLowerCase())} ` : ''}subclass</button>`).join('');

      return `
        ${WASD.packForms.missingNote(ch)}
        ${WASD.picture.cardHTML()}
        <dl class="pair-list">
          <div><dt>Name</dt><dd>${esc(id.name)}</dd></div>
          <div><dt>Race</dt><dd>${esc(id.race)}</dd></div>
          <div><dt>Subrace</dt><dd>${id.subrace ? esc(id.subrace) : 'None'}</dd></div>
          ${id.classes.length > 1
            ? `<div><dt>Classes</dt><dd>${id.classes.map((c) => esc(`${c.name} ${c.level}${subText(c)}`)).join('<br>')}</dd></div>
          <div><dt>Character level</dt><dd>${id.level}</dd></div>`
            : `<div><dt>Class</dt><dd>${esc(id.className + subText(id.classes[0]))}</dd></div>
          <div><dt>Level</dt><dd>${id.level}</dd></div>`}
          <div><dt>Background</dt><dd>${esc(id.background)}</dd></div>
          <div><dt>Languages</dt><dd>${ch.languages.length ? esc(ch.languages.join(', ')) : 'None'}</dd></div>
          <div><dt>Tool proficiencies</dt><dd>${ch.tools.length ? esc(ch.tools.join(', ')) : 'None'}</dd></div>
          <div><dt>Alignment</dt><dd>${esc(id.alignment)}</dd></div>
          <div><dt>Experience</dt><dd>${id.experience} XP</dd></div>
        </dl>
        <div class="button-row">
          <button type="button" class="btn btn--small" id="edit-details" data-action="edit-details" aria-haspopup="dialog">Edit details</button>${changeSub}
        </div>
        <${h}>Level history</${h}>
        ${history.length
          ? `<p class="hint">Each Level Up saves the level before it. Restore one to go back; the level you leave is kept.</p><ul class="item-list">${rows}</ul>`
          : '<p class="muted">No earlier levels saved yet. Each Level Up saves the level before it.</p>'}
        <${h}>Character file</${h}>
        <p class="hint" id="file-hint">Save this character, with its level history, notes and picture, as a file on your device. Import files on the <a href="#/characters">Characters page</a>.</p>
        <div class="button-row">
          <button type="button" class="btn btn--small" id="export-character" data-action="export-character" aria-describedby="file-hint">Export character</button>
          <a href="#/print" class="btn btn--small" id="identity-print">Print or save as PDF</a>
        </div>`;
    },
  });
})(window.WASD);
