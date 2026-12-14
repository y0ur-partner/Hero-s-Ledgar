/*
 * library.js: the Library page (#/library). Look up everything in the app, the free rules (SRD 5.1) and the content
 * packs that are on, with its full text: classes, subclasses, races, subraces, backgrounds, feats, spells, items,
 * conditions, option lists, optional class features and the beasts of Wild Shape.
 *
 * "Find by name" also looks at the names inside an entry (a class's features, a list's options) and says which one it
 * found. "Show" and "From" narrow it by kind and by where it comes from. An item, a feat or a condition has a button to
 * add it to the open character: the same dialogs as on the cards (js/play/items.js, js/play/feats.js) with the choice made, and
 * the Combat card's conditions (js/cards/combat.js).
 *
 * Nothing is copied here: the list is made again from the app's data each time the page is drawn. What a pack entry
 * does is described by the same functions as on the Content packs page.
 */
(function (WASD) {
  'use strict';

  const { esc, slug } = WASD;
  const K = WASD.packs;
  const PAGE = 30; // results shown at a time
  const SRD = 'Free rules';
  const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);
  const abilityName = (k) => WASD.rules.abilityName(k);

  /** The kinds, in the order of "Show". */
  const KINDS = [['classes', 'Classes', 'Class'], ['subclasses', 'Subclasses', 'Subclass'], ['classOptions', 'Optional class features', 'Optional class feature'],
    ['races', 'Races', 'Race'], ['subraces', 'Subraces', 'Subrace'], ['backgrounds', 'Backgrounds', 'Background'], ['feats', 'Feats', 'Feat'],
    ['spells', 'Spells', 'Spell'], ['items', 'Items', 'Item'], ['conditions', 'Conditions', 'Condition'], ['beasts', 'Beasts', 'Beast'], ['lists', 'Option lists', 'Option list']];
  const kindName = (k) => KINDS.find(([id]) => id === k)[1];

  // What the player chose. Kept while the app is open, so going to a card and back finds the same place.
  const ui = { query: '', kind: '', source: '', shown: PAGE, open: new Set() };

  // ---------- Parts of an entry's text ----------

  // The player's own text keeps its line breaks. data-keep-words: a campaign setting's words don't change rules text.
  const para = (text, lead) => (text || lead ? `<p class="pre-line">${lead ? `<strong>${esc(lead)}.</strong> ` : ''}${esc(text || '')}</p>` : '');
  const facts = (pairs) => {
    const rows = pairs.filter(([, v]) => v);
    return rows.length ? `<dl class="spell-facts">${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : '';
  };
  const applied = (list) => (list && list.length ? `<p><strong>The app adds:</strong> ${esc(list.join('; '))}.</p>` : '');
  const featureNames = (byLevel) => Object.values(byLevel || {}).flat().map((x) => x.name);
  /** Features by level: a heading for each level, then each feature. */
  const byLevel = (features) => Object.keys(features || {}).map(Number).sort((a, b) => a - b).filter((l) => features[l].length)
    .map((l) => `<h3>Level ${l}</h3>${features[l].map((x) => para(x.summary, x.name)).join('')}`).join('');
  const traits = (list) => (list || []).map((x) => para(x.summary, `${x.name}${x.level > 1 ? ` (level ${x.level})` : ''}`)).join('');
  const options = (list) => `<ul class="plain-list plain-list--spaced">${list.map((o) => `<li class="pre-line"><strong>${esc(o.name)}</strong>${o.level > 1 ? ` (level ${o.level})` : ''}${o.summary ? `: ${esc(o.summary)}` : ''}</li>`).join('')}</ul>`;
  const spellsAt = (map, unit) => Object.keys(map || {}).map((l) => `${unit} ${l}: ${map[l].join(', ')}`).join('; ');

  const WEAPON_WORDS = { simple: 'simple weapons', martial: 'martial weapons' };
  const ARMOR_WORDS = { light: 'light armor', medium: 'medium armor', heavy: 'heavy armor', shield: 'shields' };
  const weaponWords = (list) => (list || []).map((id) => WEAPON_WORDS[id] || (WASD.weaponData(id) || { name: id }).name.toLowerCase());
  const words = (list) => (list.length ? cap(WASD.listNames(list)) : 'None');

  // ---------- Every kind: its entries ----------

  /** { kind, name, about, source, inside, body, add }. body and add are functions: the text is only written for what is shown. */
  const entry = (kind, name, source, more) => ({ kind, name, source: source || SRD, about: '', inside: [], add: null, ...more });
  const packsOn = () => K.list().filter((p) => p.on);
  /** The entries of a kind in the packs that are on, without those the app doesn't use (the name is taken, or no such class or race). */
  const fromPacks = (kind, fn) => packsOn().flatMap((p) => (p[kind] || []).filter((s) => !K.clashOf(s)
    && !(kind === 'subraces' && K.raceMissing(s)) && !((kind === 'subclasses' || kind === 'classOptions') && K.classMissing(s))).map((s) => fn(s, p.name)));

  const subclassNames = (cls) => WASD.subclassesFor(cls).map((s) => s.name).join(', ');
  function classEntries() {
    const srd = Object.keys(WASD.classData).filter((c) => !WASD.classData[c].pack).map((name) => {
      const c = WASD.classData[name];
      return entry('classes', name, '', {
        about: `d${c.hitDie} hit die`, inside: featureNames(c.features),
        body: () => `${para(c.blurb)}${facts([['Hit die', `d${c.hitDie}`], ['Saving throws', c.saves.map(abilityName).join(', ')], ['Armor', words((c.armorProf || []).map((a) => ARMOR_WORDS[a] || a))],
          ['Weapons', words(weaponWords(c.weaponProf))], ['Tools', (c.tools || []).join(', ')], ['Skills', c.skillChoice ? `${c.skillChoice.count} from ${(c.skillChoice.from || WASD.rules.SKILLS.map((s) => s.name || s)).join(', ')}` : ''],
          ['Spellcasting', c.casting ? abilityName(c.casting.ability) : ''], ['Ability Score Improvements', (c.asi || []).length ? `Levels ${c.asi.join(', ')}` : ''],
          ['Subclasses', `${subclassNames(name) || 'None'}${c.subclass ? ` (${c.subclass.title}, level ${c.subclass.level})` : ''}`]])}${byLevel(c.features)}`,
      });
    });
    return [...srd, ...fromPacks('classes', (s, pack) => entry('classes', s.name, pack, {
      about: `d${s.hitDie} hit die`, inside: featureNames(s.features),
      body: () => `${para(s.blurb)}${facts([['Hit die', `d${s.hitDie}`], ['Saving throws', s.saves.map(abilityName).join(', ')], ['Subclasses', s.subclass ? `${subclassNames(s.name) || 'None yet'} (${s.subclass.title}, level ${s.subclass.level})` : '']])}
        ${byLevel(s.features)}${applied(WASD.classUI.applied(s))}`,
    }))];
  }

  function subclassEntries() {
    const kindsOf = (s) => (s.kinds ? `<h3>${esc(s.kinds.title)} (level ${s.kinds.level})</h3>${s.kinds.options.map((o) => `${para(o.summary, o.name)}${Object.keys(o.features || {}).map((l) => o.features[l].map((x) => para(x.summary, `${o.name}, level ${l}: ${x.name}`)).join('')).join('')}
      ${o.alwaysPrepared ? para(spellsAt(o.alwaysPrepared, 'level'), `${o.name}, spells always prepared`) : ''}${o.spellList ? para(o.spellList.join(', '), `${o.name}, more spells to choose from`) : ''}`).join('')}` : '');
    const body = (s, cls, pack) => `${para(s.blurb)}${facts([['Class', cls], ['Chosen at', s.level ? `Level ${s.level}` : ''], ['Always prepared', spellsAt(s.alwaysPrepared, 'level')], ['More spells to choose from', (s.spellList || []).join(', ')]])}
      ${byLevel(s.features)}${kindsOf(s)}${pack ? applied(WASD.packForms.appliedText(s)) : ''}`;
    const srd = Object.keys(WASD.classData).filter((c) => !WASD.classData[c].pack).map((c) => [c, WASD.classData[c].subclass]).filter(([, s]) => s && !s.none);
    return [
      ...srd.map(([c, s]) => entry('subclasses', s.name, '', { about: c, key: c, inside: featureNames(s.features), body: () => body(s, c, false) })),
      ...fromPacks('subclasses', (s, pack) => entry('subclasses', s.name, pack, { about: s.class, key: s.class,
        inside: [...featureNames(s.features), ...(s.kinds ? s.kinds.options.flatMap((o) => [o.name, ...featureNames(o.features)]) : [])], body: () => body(s, s.class, true) })),
    ];
  }

  const ancestry = (list) => (list ? `<h3>Dragon ancestors</h3>${options(list.map((a) => ({ name: a.name, summary: `${a.type} damage, breath weapon ${a.area} (${abilityName(a.save)} save)` })))}` : '');
  function raceEntries() {
    const of = (r) => ({ about: '', inside: (r.features || []).map((x) => x.name) });
    const basics = (r) => facts([['What it gives', WASD.raceUI.describe(r)], ['Languages', (r.languages || []).join(', ')], ['Subraces', (r.subraces || []).map((s) => s.name).join(', ')]]);
    const out = [];
    Object.keys(WASD.raceData).filter((n) => !WASD.raceData[n].pack).forEach((n) => {
      const r = WASD.raceData[n];
      out.push(entry('races', n, '', { ...of(r), body: () => `${para(r.blurb)}${basics(r)}${traits(r.features)}${ancestry(r.ancestry)}` }));
      (r.subraces || []).filter((s) => !s.pack).forEach((s) => out.push(entry('subraces', s.name, '', { ...of(s), about: n, key: n, body: () => `${para(s.blurb)}${facts([['Race', n]])}${basics(s)}${traits(s.features)}` })));
    });
    const pack = (kind) => fromPacks(kind, (s, p) => entry(kind, s.name, p, { ...of(s), ...(kind === 'subraces' ? { about: s.race, key: s.race } : {}),
      body: () => `${para(s.blurb)}${kind === 'subraces' ? facts([['Race', s.race]]) : ''}${basics(kind === 'races' ? { ...s, subraces: (WASD.raceData[s.name] || {}).subraces } : s)}${traits(s.features)}${applied(WASD.raceUI.applied(s))}` }));
    return [...out, ...pack('races'), ...pack('subraces')];
  }

  const classOptionEntries = () => fromPacks('classOptions', (s, pack) => entry('classOptions', s.name, pack, {
    about: `${s.class}, level ${s.level}`, key: s.class, inside: Object.values(s.features || {}).flat().map((x) => x.name).filter(Boolean),
    body: () => `${facts([['Class', s.class], ['From level', String(s.level)], ['Replaces', (s.replaces || []).join(', ')]])}${para(s.summary)}${Array.isArray(s.features) ? traits(s.features) : byLevel(s.features)}${applied(WASD.packForms.classOptionText(s))}`,
  }));

  const backgroundEntries = () => Object.keys(WASD.backgrounds).map((name) => {
    const b = WASD.backgrounds[name];
    return entry('backgrounds', name, b.pack, { inside: b.feature ? [b.feature.name] : [],
      body: () => `${para(b.blurb)}${para(WASD.featUI.backgroundText(b))}${b.feature ? para(b.feature.summary, b.feature.name) : ''}` });
  });

  const spellEntries = () => WASD.spells.map((s) => entry('spells', s.name, s.pack, {
    about: s.level ? `level ${s.level} ${s.school}` : `${s.school} cantrip`,
    body: () => `${facts([['Level and school', WASD.spellPicker.facts(s).split(' · ')[0]], ['Concentration', s.concentration ? 'Yes' : ''], ['Ritual', s.ritual ? 'Yes' : '']])}${WASD.spellPicker.text(s)}`,
  }));

  const beastEntries = () => [...WASD.BEASTS, ...WASD.ELEMENTALS].map((b) => entry('beasts', b.name, '', {
    about: `${b.size.toLowerCase()}${b.kind ? ` ${b.kind}` : ''}, challenge ${b.cr}`, inside: [...b.traits, ...b.actions].map((x) => x.name), body: () => WASD.wildShape.statBlock(b, 'h3'),
  }));

  // ---------- What can go on the character ----------

  /** Buttons say what they do and to whom; the entry's name is added for screen readers. */
  const button = (e, action, data, label, dialog) => `<div class="button-row"><button type="button" class="btn btn--small" id="${e.id}-add" data-action="${action}" ${data}${dialog ? ' aria-haspopup="dialog"' : ''}>${esc(label)}<span class="visually-hidden">: ${esc(e.name)}</span></button></div>`;
  const who = () => WASD.character.identity.name;

  function featEntries() {
    return Object.keys(WASD.FEATS).map((name) => {
      const d = WASD.FEATS[name];
      return entry('feats', name, d.pack, {
        body: () => `${facts([['Prerequisite', d.prerequisiteText || 'None']])}${para(d.summary)}${d.repeatable ? '<p>You can take it more than once.</p>' : ''}${d.pair ? para(`Two ${d.pair} feats, or one and +1 to an ability score, count as one Ability Score Improvement.`) : ''}${applied(WASD.featUI.applied(d))}`,
        add: (e) => { const why = WASD.whyNotFeat(WASD.character, name); return why ? `<p class="hint">${esc(`${who()} can’t take it now: ${why}.`)}</p>` : button(e, 'feat-add', `data-pick="${esc(name)}"`, `Add to ${who()}`, true); },
      });
    });
  }
  const ITEM_ABOUT = { weapon: 'weapon', armor: 'armor', shield: 'shield', accessory: 'worn or held', gear: 'gear' };
  function itemEntries() {
    const add = (data) => (e) => button(e, 'item-new', data, `Add to ${who()}`, true);
    const srd = (kind, list) => list.map((x) => entry('items', x.name, '', { about: ITEM_ABOUT[x.cat === 'shield' ? 'shield' : kind],
      body: () => para(WASD.items.describe(x.cat === 'shield' ? { kind: 'shield', name: x.name } : { kind, base: x.id, name: x.name })), add: add(`data-${kind}="${esc(x.id)}"`) }));
    return [...srd('weapon', WASD.WEAPONS), ...srd('armor', WASD.ARMOR), ...K.items().map((d) => entry('items', d.name, d.pack, { about: ITEM_ABOUT[d.kind] || '',
      body: () => `${para(WASD.items.describe(d))}${d.text ? para(d.text) : ''}${d.weight ? facts([['Weight', `${d.weight} lb.`]]) : ''}`, add: add(`data-pack-item="${esc(d.name)}"`) }))];
  }

  function conditionEntries() {
    const { CONDITIONS, EXHAUSTION } = WASD.rules;
    const add = (custom, id) => (e) => {
      const c = WASD.character.combat;
      const on = custom ? (c.customConditions || []).some((x) => K.same(x.name, id)) : (c.conditions || []).includes(id);
      return `${on ? `<p>${WASD.icon('check')} ${esc(who())} has it now.</p>` : ''}${button(e, 'library-condition', `data-${custom ? 'custom' : 'condition'}="${esc(id)}" data-on="${!on}"`, on ? `Remove from ${who()}` : `Add to ${who()}`)}`;
    };
    return [
      ...CONDITIONS.map((c) => entry('conditions', c.name, '', { body: () => para(c.summary), add: add(false, c.id) })),
      entry('conditions', 'Exhaustion', '', { about: '6 levels', body: () => `<p>Each level also has the effects of the levels below it. Change it on the Combat card, under Conditions.</p>${EXHAUSTION.map((x, l) => (l ? para(x, `Level ${l}`) : '')).join('')}` }),
      ...K.conditions().map((c) => entry('conditions', c.name, c.pack, { about: (c.levels || []).length ? `${c.levels.length + 1} levels` : '',
        body: () => `${para(c.summary)}${(c.levels || []).map((x, i) => para([x.summary, WASD.conditionForm.effectText(x).join(', ')].filter(Boolean).join(' '), `Level ${i + 2}`)).join('')}${facts([['The app applies', WASD.conditionForm.describe(c)]])}`, add: add(true, c.name) })),
    ];
  }

  /** The free rules' lists (invocations, metamagic...), without what packs added: that is in the pack's own list. */
  const SRD_LISTS = ['pactBoon', 'invocations', 'metamagic', 'favoredEnemy', 'favoredTerrain', 'huntersPrey', 'defensiveTactics', 'landCircle', 'huntersMultiattack', 'superiorDefense'];
  function listEntries() {
    const of = (name, list, pack, more) => entry('lists', name, pack, { about: `${list.length} options`, inside: list.map((o) => o.name), body: () => `${more || ''}${options(list)}` });
    const styles = Object.keys(WASD.FIGHTING_STYLES).filter((n) => !WASD.FIGHTING_STYLES[n].pack).map((n) => ({ name: n, summary: WASD.FIGHTING_STYLES[n].summary }));
    return [
      of('Fighting Style', styles, ''),
      ...SRD_LISTS.map((id) => WASD.CHOICE_GROUPS[id]).filter((g) => g && Array.isArray(g.options)).map((g) => of(g.name, g.options.filter((o) => !o.pack), '')),
      ...fromPacks('lists', (s, pack) => of(s.name, s.options, pack, `${para(s.blurb)}${s.addsTo ? `<p>Adds its options to ${esc(s.addsTo)}.</p>` : ''}`)),
    ];
  }

  // ---------- Finding ----------

  /** For comparing: no capitals, accents, apostrophes or punctuation. "Hunter’s Prey" -> "hunters prey". */
  const plain = (x) => String(x).normalize('NFD').replace(/[̀-ͯ’']/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  let index = [];
  function makeIndex() {
    const seen = new Map();
    index = [...classEntries(), ...subclassEntries(), ...classOptionEntries(), ...raceEntries(), ...backgroundEntries(), ...featEntries(), ...spellEntries(), ...itemEntries(), ...conditionEntries(), ...beastEntries(), ...listEntries()]
      .map((e) => {
        const base = `lib-${e.kind.toLowerCase()}-${e.key ? `${slug(e.key)}-` : ''}${slug(e.name)}`;
        const n = (seen.get(base) || 0) + 1; seen.set(base, n);
        return { ...e, id: n > 1 ? `${base}--${n}` : base, find: plain(e.name) };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }
  /** 0 the name starts with it, 1 a word in the name does, 2 the name has it, 3 something inside does; -1 no. */
  function rank(e, q) {
    if (!q || e.find.startsWith(q)) return 0;
    if (e.find.includes(` ${q}`)) return 1;
    if (e.find.includes(q)) return 2;
    e.has = e.inside.find((n) => plain(n).includes(q)) || '';
    return e.has ? 3 : -1;
  }
  function found() {
    const q = plain(ui.query);
    return index.filter((e) => (!ui.kind || e.kind === ui.kind) && (!ui.source || e.source === ui.source))
      .map((e) => { e.has = ''; return [rank(e, q), e]; }).filter(([r]) => r >= 0).sort((a, b) => a[0] - b[0]).map(([, e]) => e);
  }

  // ---------- The page ----------

  function row(e) {
    const about = [KINDS.find(([k]) => k === e.kind)[2], e.about, e.source, e.has ? `has ${e.has}` : ''].filter(Boolean).join(' · ');
    return `<li><details class="library-entry" id="${e.id}"${ui.open.has(e.id) ? ' open' : ''}>
      <summary id="${e.id}-name"><span><strong>${esc(e.name)}</strong> <span class="muted">${esc(about)}</span></span></summary>
      <div class="library-entry__body"><div data-keep-words>${e.body()}</div>${e.add && WASD.hasCharacter() ? e.add(e) : ''}</div>
    </details></li>`;
  }
  const countText = (n) => (n === 1 ? '1 found.' : `${n} found.${n > ui.shown ? ` Showing the first ${ui.shown}.` : ''}`);
  function results(list) {
    if (!list.length) {
      const off = K.list().filter((p) => !p.on).map((p) => p.name);
      return `<p>Nothing found${ui.query.trim() ? ` for “${esc(ui.query.trim())}”` : ''}${ui.kind ? ` in ${kindName(ui.kind)}` : ''}${ui.source ? ` from ${esc(ui.source)}` : ''}. Check the spelling, or press Clear filters.${off.length ? ` Packs that are off aren’t searched: ${esc(off.join(', '))}.` : ''}</p>`;
    }
    const more = Math.min(PAGE, list.length - ui.shown);
    return `<ul class="library-list">${list.slice(0, ui.shown).map(row).join('')}</ul>
      ${more > 0 ? `<div class="button-row"><button type="button" class="btn" id="library-more" data-action="library-more">Show ${more} more</button></div>` : ''}`;
  }

  let countTimer;
  /** The results again, in place: the field being typed in stays as it is. The count is read out once typing stops. */
  function update() {
    const box = document.getElementById('library-results');
    if (!box) return [];
    const list = found();
    box.innerHTML = results(list);
    clearTimeout(countTimer);
    countTimer = setTimeout(() => { const el = document.getElementById('library-count'); if (el) el.textContent = countText(list.length); }, 400);
    return list;
  }
  WASD.inputs['library-find'] = (el) => { ui.query = el.value; ui.shown = PAGE; update(); };
  WASD.inputs['library-kind'] = (el) => { ui.kind = el.value; ui.shown = PAGE; update(); };
  WASD.inputs['library-source'] = (el) => { ui.source = el.value; ui.shown = PAGE; update(); };
  WASD.actions['library-clear'] = () => {
    Object.assign(ui, { query: '', kind: '', source: '', shown: PAGE });
    ['library-find', 'library-kind', 'library-source'].forEach((id) => { document.getElementById(id).value = ''; });
    update();
    document.getElementById('library-find').focus();
  };
  WASD.actions['library-more'] = () => {
    const from = ui.shown;
    ui.shown += PAGE;
    const next = update()[from];
    if (next) document.getElementById(`${next.id}-name`).focus(); // the first new one
  };
  // The page is drawn again when the character changes: what was open stays open ("toggle" doesn't bubble, so capture it).
  document.addEventListener('toggle', (event) => {
    const el = event.target;
    if (!el.classList || !el.classList.contains('library-entry') || !el.isConnected) return;
    if (el.open) ui.open.add(el.id); else ui.open.delete(el.id);
  }, true);

  WASD.actions['library-condition'] = (el) => {
    const on = el.dataset.on === 'true';
    if (el.dataset.custom) WASD.combat.setCustom(el.dataset.custom, on); else WASD.combat.setCondition(el.dataset.condition, on);
  };

  const select = (id, label, value, opts) => `<div class="field spell-filter"><label for="${id}">${label}</label>
    <select class="input" id="${id}" data-input="${id}">${opts.map(([v, text]) => `<option value="${esc(v)}"${v === value ? ' selected' : ''}>${esc(text)}</option>`).join('')}</select></div>`;

  WASD.pages.library = {
    title: 'Library',
    render() {
      makeIndex();
      clearTimeout(countTimer);
      const kinds = KINDS.filter(([k]) => index.some((e) => e.kind === k));
      const sources = [...new Set(packsOn().map((p) => p.name))];
      if (!kinds.some(([k]) => k === ui.kind)) ui.kind = '';
      if (ui.source !== SRD && !sources.includes(ui.source)) ui.source = '';
      const list = found();
      return `
        <p>Everything in the app to read: the free rules (SRD 5.1) and your content packs that are on. ${WASD.hasCharacter()
    ? `Items, feats and conditions have a button to add them to ${esc(who())}. Spells, classes and races are chosen in Change spells, Level Up and New character.`
    : 'Once you have a character, you can add items, feats and conditions from here.'}</p>
        <div class="field">
          <label for="library-find">Find by name</label>
          <input class="input" type="search" id="library-find" data-input="library-find" autocomplete="off" maxlength="80" value="${esc(ui.query)}" aria-describedby="library-find-hint">
          <p class="hint" id="library-find-hint">Also finds the features of a class or race and the options of a list, like Evasion or Darkvision. Results change as you type.</p>
        </div>
        <div class="spell-filters">
          ${select('library-kind', 'Show', ui.kind, [['', 'Everything'], ...kinds.map(([k, many]) => [k, many])])}
          ${select('library-source', 'From', ui.source, [['', 'Everywhere'], [SRD, SRD], ...sources.map((n) => [n, n])])}
          <button type="button" class="btn btn--small spell-filters__clear" id="library-clear" data-action="library-clear">Clear filters</button>
        </div>
        <h2>Results</h2>
        <p class="hint" id="library-count" aria-live="polite">${countText(list.length)}</p>
        <div id="library-results">${results(list)}</div>
        <p><a href="#/content">Go to Content packs</a></p>`;
    },
  };
})(window.WASD);
