// Monkey test: random keyboard-user actions, invariants checked after every step.
// ?seed=N&steps=M   &finish=1 pushes dialogs to their last step   &multi=1 plays characters with several classes
// &packs=1 starts with a content pack (a class, a subclass for every class, two spells, a feat, a background, two items,
// a race, subraces and an option list), gives the characters some of it, and visits its page more often
const out = [];
const errors = [];
window.print = () => {}; // the real one opens the print window
window.addEventListener('error', (e) => errors.push(e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno));
const tick = (ms) => new Promise((r) => setTimeout(r, ms));
const params = new URLSearchParams(location.search);
let seed = Number(params.get('seed') || 1);
const STEPS = Number(params.get('steps') || 800);
const rand = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const VALUES = ['', '0', '1', '1', '5', '8', '30', '999', '1000', '-3', 'abc', '2.5', ' 7 '];

// Content inside a closed <details> still reports a size in Chrome, but a user can't reach it.
const visible = (el) => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length) && !el.closest('[hidden]') && !el.closest('dialog:not([open])')
  && !(el.tagName !== 'SUMMARY' && el.closest('details') && !el.closest('details').open);
function candidates() {
  const dlg = document.querySelector('dialog[open]');
  const scope = dlg || document;
  // Export would save a real file on every click, and a file picker can't be driven here (import is tested in extra.js).
  return [...scope.querySelectorAll('button, a[href^="#/"], input, select, textarea, summary')].filter((el) => visible(el) && !(dlg === null && el.closest('dialog'))
    && !['export-character', 'char-export', 'export-all', 'pack-export'].includes(el.dataset.action || el.id) && el.type !== 'file');
}

/** Made-up content for ?packs=1. */
function addPack() {
  const spell = (name, more) => ({ name, level: 1, school: 'evocation', classes: Object.keys(WASD.classData), castingTime: '1 action', range: 'Self', components: 'V', duration: '1 hour', text: ['x'], ...more });
  WASD.packs.change((p) => {
    p.push({ id: `m${p.length}${Math.floor(rand() * 1e9)}`, name: `Monkey ${p.length + 1}`, on: true,
      classes: [{ name: 'Chaos Knight', hitDie: 10, saves: ['con', 'cha'], primary: ['cha', 'str'], armorProf: ['light', 'shield'], weaponProf: ['simple', 'longsword'], tools: ['Dice set'],
        skills: { count: 2, from: ['Arcana', 'Athletics', 'Insight'] }, start: { weapon: 'longsword', armor: 'leather' }, asi: [4, 8, 12, 16, 19], subclass: { level: 3, title: 'Chaos Order' },
        fightingStyle: { from: 2, options: ['Defense', 'Dueling'] }, features: { 1: [{ name: 'Chaos Sense', summary: 'x' }], 2: [{ name: 'Chaos Style', summary: 'x' }], 5: [{ name: 'Chaos Step', summary: 'x' }] },
        columns: [{ label: 'Chaos die', values: { 1: 'd4', 5: 'd6', 11: 'd8' } }, { label: 'Surges', values: { 1: 1, 6: 2, 13: 3 } }],
        resources: [{ name: 'Surge', column: 'Surges', recharge: 'short' }, { name: 'Ripple', from: 2, ability: 'cha', recharge: 'long' }],
        listPicks: [{ list: 'Chaos Tricks', count: 1, level: 1 }, { list: 'Chaos Tricks', count: 1, level: 6 }], multiclass: { armorProf: ['light'], weaponProf: ['simple'], skills: 1 } }],
      subclasses: [...Object.keys(WASD.classData), 'Chaos Knight'].filter((c, i, all) => all.indexOf(c) === i).map((c) => {
        const l = ((WASD.classData[c] || {}).subclass || { level: 3 }).level;
        return { class: c, name: `${c} of Chaos`, features: { [l]: [{ name: 'Chaos', summary: 'x' }], 20: [{ name: 'More chaos', summary: 'x' }] }, armorProf: ['heavy'], critOn: { level: l, roll: 18 }, ...(c === 'Druid' ? { wildShape: { cr: { 2: 2 }, bonusAction: true, heal: '1d8', elementals: 2 }, powers: [{ name: 'Chaos Light', text: 'x', spends: 'Wild Shape', group: 'g', freeSwitch: 2 }, { name: 'Chaos Dark', text: 'x', spends: 'Wild Shape', group: 'g', freeSwitch: 2, tempPerLevel: 2 }] } : {}),
          resources: [{ name: 'Chaos', from: l, prof: true, recharge: 'short' }, { name: 'Charm', from: l, ability: 'cha', recharge: 'long' }],
          listPicks: [{ list: 'Chaos Tricks', count: 2, level: l }, { list: 'Chaos Tricks', count: 1, level: Math.min(20, l + 4) }],
          ...((WASD.classData[c] || {}).casting ? { alwaysPrepared: { [l]: ['Chaos Bolt of Tests', 'Bless'] }, spellList: ['Fireball', 'Chaos Bolt of Tests'] } : {}) };
      }),
      spells: [spell('Chaos Bolt of Tests', { roll: { attack: 'ranged', damage: [{ dice: '1d8', type: 'fire' }], upcast: '1d8' } }), spell('Chaos Spark of Tests', { level: 0, roll: { save: 'dex', damage: [{ dice: '1d4', type: 'acid' }], cantripScale: true } })],
      lists: [{ name: 'Chaos Tricks', blurb: 'x', options: [{ name: 'Feint', summary: 'x' }, { name: 'Trip' }, { name: 'Spin', summary: 'x' }] }],
      feats: [{ name: 'Feat of Chaos', summary: 'x', forms: [{ name: 'Chaos Form', ac: 15, modifiers: [{ stat: 'str', set: 20 }, { stat: 'con', set: 19 }], speeds: [{ kind: 'fly', feet: 30 }], attacks: [{ name: 'Claw', ability: ['str', 'dex'], dice: '1d8', type: 'slashing' }], noSpells: true, regain: 5, exhaustion: 1 }, { name: 'Chaos Wolf', beast: 'Wolf' }], listPicks: [{ list: 'Chaos Tricks', count: 1 }, { list: 'Fighting Style', count: 1 }, { list: 'Metamagic', count: 1 }], raise: { from: ['con', 'str'], by: 1, save: true }, modifiers: [{ stat: 'hpPerLevel', value: 2 }, { stat: 'initiative', value: 5 }], skills: ['Arcana'], pick: { skills: 1, cantrips: 1 },
        resources: [{ name: 'Chaos feat', uses: 2, recharge: 'long' }], spells: ['Bless'], spellAbility: 'cha', spellSlots: true }],
      backgrounds: [{ name: 'Chaotic', skills: ['Insight'], pick: { languages: 1, artisan: 1 }, feature: { name: 'Known', summary: 'x' }, equipment: ['Dice'], gold: 5 }],
      items: [{ name: 'Belt of Chaos', kind: 'accessory', attunement: true, modifiers: [{ stat: 'con', set: 19 }, { stat: 'ac', value: 1 }], charges: { max: 3, recharge: 'long' } },
        { name: 'Chaos Blade', kind: 'weapon', base: 'longsword', attunement: true, modifiers: [{ stat: 'toHit', value: 1 }, { stat: 'damage', value: 1 }, { stat: 'hp', value: -5 }], extra: [{ dice: '1d6', type: 'fire' }] }],
      races: [{ name: 'Chaosling', size: 'small', speed: 25, bonuses: { cha: 2 }, abilityPicks: { count: 2, by: 1, others: true }, skills: ['Arcana'], languages: ['Common'], pick: { skills: 1, languages: 1, tools: 1, cantrips: 1 },
        armorProf: ['light'], weaponProf: ['longbow'], unarmored: { base: 13, dex: true }, modifiers: [{ stat: 'hpPerLevel', value: 1 }, { stat: 'speed', value: 5 }], features: [{ name: 'Chaotic', summary: 'x' }],
        resources: [{ name: 'Chaos burst', from: 3, prof: true, recharge: 'short' }], cantrips: ['Chaos Spark of Tests'], spellsAt: { 3: ['Chaos Bolt of Tests', 'Bless'] }, spellAbility: 'cha',
        listPicks: [{ list: 'Chaos Tricks', count: 1, level: 1 }, { list: 'Chaos Tricks', count: 1, level: 5 }] }],
      subraces: [{ race: 'Chaosling', name: 'Deep Chaosling', bonuses: { con: 1 }, speed: 30, heavyArmorNoSlow: true, features: [{ name: 'Deep', summary: 'x' }] },
        { race: 'Elf', name: 'Chaos Elf', bonuses: { cha: 1 }, pick: { cantrips: 1 }, cantripClass: 'Sorcerer', spellAbility: 'cha', features: [{ name: 'Wild', summary: 'x' }] }] });
  });
}

/** A random character with two or three classes, damaged and with some slots to spend, for ?multi=1. */
function addMix() {
  const names = Object.keys(WASD.classData);
  const f = { charName: 'Mix', className: pick([...names, 'Druid', 'Druid', 'Druid']), race: 'Human' }; // more Druids, for Wild Shape
  // With packs, sometimes a pack race or a pack subrace of the SRD's Elf.
  if (params.get('packs') && WASD.raceDef('Chaosling')) Object.assign(f, pick([{}, { race: 'Chaosling', subrace: pick(['', 'Deep Chaosling']), racePick1: 'str', racePick2: 'dex', raceSkill1: 'Stealth' }, { race: 'Elf', subrace: 'Chaos Elf' }]));
  Object.keys(WASD.classData[f.className].suggested).forEach((k) => { f['score-' + k] = '14'; });
  const raw = WASD.newCharacter.build(f);
  const mine = [f.className, pick(names.filter((n) => n !== f.className)), pick(names)];
  mine.slice(1).forEach((c) => WASD.gainLevel(raw, c));
  for (let i = Math.floor(rand() * 12); i > 0; i--) WASD.gainLevel(raw, pick(mine));
  raw.combat.hp = { max: 40, current: 20, temp: 0 };
  if (params.get('packs')) {
    if (rand() < 0.6) { WASD.addFeat(raw, 'Feat of Chaos', 'Feat', 'con'); raw.combat.form = pick([undefined, { feat: 'Feat of Chaos', name: 'Chaos Form' }, { feat: 'Feat of Chaos', name: 'Chaos Wolf' }]); if (!raw.combat.form) delete raw.combat.form; }
    if (rand() < 0.6) WASD.setBackground(raw, 'Chaotic');
    WASD.packs.items().forEach((x) => { const i = WASD.items.give(raw, x); i.equipped = true; i.attuned = rand() < 0.5; });
  }
  WASD.addCharacter(raw);
  return WASD.character.identity.classLabel;
}

const log = [];
const seen = { forms: new Set(), packForms: 0, maxLevel: 0, names: new Set(), classes: new Set(), multi: new Set(), levelUps: 0, resets: 0, lastLevel: 4 };
document.addEventListener('wasd:character-replaced', () => { seen.resets++; });
const failures = {};
function fail(kind, detail) {
  if (failures[kind]) { failures[kind].count++; return; }
  failures[kind] = { count: 1, detail, steps: log.slice(-6) };
}
const describe = (el) => (el.id ? '#' + el.id : el.tagName.toLowerCase() + (el.className ? '.' + String(el.className).split(' ')[0] : '')) + (el.textContent ? ' "' + el.textContent.trim().slice(0, 25) + '"' : '');

function checkInvariants(lastEl) {
  if (errors.length) { fail('js-error', errors.join(' | ')); errors.length = 0; }
  const r = WASD.raw;
  if (!r) {
    // No character (all deleted): the start screen shows, the header has no stats, nothing else is drawn.
    if (document.getElementById('start-screen').hidden && document.getElementById('view-card').hidden && document.getElementById('view-page').hidden) fail('no-start-screen', location.hash);
    if (!document.getElementById('header-stats').hidden) fail('header-stats-without-character', '');
    if (!document.getElementById('view-card').hidden) fail('card-page-without-character', location.hash);
    checkPage(lastEl);
    return;
  }
  if (r.identity.level > seen.lastLevel) seen.levelUps++;
  seen.lastLevel = r.identity.level;
  seen.maxLevel = Math.max(seen.maxLevel, r.identity.level); seen.names.add(r.identity.name); seen.classes.add(r.identity.race + ' ' + r.identity.className);
  const hp = { ...r.combat.hp, max: WASD.character.combat.hp.max }; // the sheet's maximum: feats and items count
  // In Wild Shape the sheet shows the beast's hit points; the character's own are beside them.
  const form = r.combat.wildshape;
  if (form) {
    const shown = WASD.character.combat.hp;
    if (!shown.own) fail('wild-shape-not-applied', JSON.stringify(form));
    else {
      hp.max = shown.own.max;
      if (shown.current !== form.hp || !(form.hp >= 1 && form.hp <= shown.max)) fail('wild-shape-hp', JSON.stringify(form) + ' of ' + shown.max);
      if (shown.own.current !== hp.current) fail('hp-current', 'own hit points in a form');
      seen.forms.add(form.beast);
    }
  }
  if (r.combat.form && form) fail('two-forms', JSON.stringify(r.combat.form));
  if (WASD.character.combat.form) seen.packForms++;
  if (!form && WASD.character.combat.hp.current !== hp.current) fail('hp-current', `${WASD.character.combat.hp.current} on the sheet, ${hp.current} saved`);
  if (r.equipment.items.filter(WASD.rules.isAttuned).length > 3) fail('attuned-range', '');
  if (!(hp.max >= 1 && hp.current >= 0 && hp.current <= hp.max && hp.temp >= 0)) fail('hp-bounds', JSON.stringify(hp));
  if (Object.values(r.equipment.coins).some((v) => v < 0)) fail('coins-negative', JSON.stringify(r.equipment.coins));
  if (r.equipment.items.some((i) => i.qty < 0)) fail('qty-negative', '');
  if (!(r.identity.level >= 1 && r.identity.level <= 20)) fail('level-range', r.identity.level);
  if (r.identity.classes) {
    seen.multi.add(WASD.character.identity.classLabel);
    const sum = r.identity.classes.reduce((n, c) => n + c.level, 0);
    if (r.identity.classes.length < 2 || sum !== r.identity.level || r.identity.classes[0].name !== r.identity.className || WASD.checkClasses(r.identity)) fail('class-list', JSON.stringify(r.identity.classes) + ' level ' + r.identity.level);
    if (WASD.character.combat.hitDicePools.reduce((n, p) => n + p.max, 0) !== r.identity.level) fail('hit-dice-pools', WASD.character.combat.hitDice);
  }
  if (r.equipment.items.filter((i) => i.armor && i.equipped).length > 1) fail('two-armors', '');
  const used = r.combat.hitDiceUsed || 0;
  if (!(used >= 0 && used <= r.identity.level)) fail('hit-dice-range', used + ' used at level ' + r.identity.level);
  const ds = r.combat.deathSaves || { successes: 0, failures: 0 };
  if (!(ds.successes >= 0 && ds.successes <= 3 && ds.failures >= 0 && ds.failures <= 3)) fail('death-saves-range', JSON.stringify(ds));
  if (hp.current > 0 && (ds.successes || ds.failures)) fail('death-saves-above-0-hp', JSON.stringify(ds) + ' at HP ' + hp.current);
  if (!((r.combat.exhaustion || 0) >= 0 && (r.combat.exhaustion || 0) <= 6)) fail('exhaustion-range', r.combat.exhaustion);
  // Slots used, against the total on the sheet (from the class tables; the saved `total` isn't read for casters).
  const slotMax = (key) => (((WASD.character.spellcasting || {}).slots || []).find((s) => s.key === key) || { total: 0 }).total;
  if (r.spellcasting && (r.spellcasting.slots || []).some((s) => s.used < 0 || s.used > slotMax(s.level))) fail('slots-range', JSON.stringify(r.spellcasting.slots) + ' ' + WASD.character.identity.classLabel);
  if (r.spellcasting && r.spellcasting.pact && !(r.spellcasting.pact.used >= 0 && r.spellcasting.pact.used <= slotMax('pact'))) fail('pact-range', JSON.stringify(r.spellcasting.pact));
  if (JSON.stringify(WASD.character) !== JSON.stringify(WASD.rules.derive(r))) fail('stale-sheet', 'WASD.character differs from derive(raw)');
  try {
    const roster = JSON.parse(localStorage.getItem('wasd.roster.v1'));
    const saved = roster.characters.find((x) => x.id === roster.active);
    // Guided practice is never saved, on purpose (the saved list must stay as it was).
    if (!WASD.inPractice() && (!saved || JSON.stringify(saved.raw) !== JSON.stringify(r))) fail('not-saved', 'saved list differs from the open character');
  } catch (e) { fail('not-saved', 'no saved list: ' + e.message); }
  const head = document.getElementById('header-stats').textContent.replace(/\s+/g, ' ');
  // The header shows whichever three stats the player chose in Settings; each must match the character right now.
  const want = WASD.settings.headerTiles(WASD.character).map((t) => `${[].concat(t.label).join('; ')} ${t.value}`).join('|');
  const got = [...document.querySelectorAll('#header-stats .header-stat')].map((x) => `${x.querySelector('dt').textContent} ${x.querySelector('dd').innerHTML}`).join('|');
  if (want !== got) fail('header-out-of-date', head);
  checkPage(lastEl);
}

/** Checks that hold with or without a character. */
function checkPage(lastEl) {
  if (WASD.packs.list().length && JSON.stringify(JSON.parse(localStorage.getItem('wasd.packs.v1')).packs) !== JSON.stringify(WASD.packs.list())) fail('packs-not-saved', '');
  const ids = {};
  document.querySelectorAll('[id]').forEach((el) => { ids[el.id] = (ids[el.id] || 0) + 1; });
  const dup = Object.keys(ids).filter((k) => ids[k] > 1);
  if (dup.length) fail('duplicate-ids', dup.join(','));
  const dlg = document.querySelector('dialog[open]');
  const a = document.activeElement;
  if (dlg && !dlg.contains(a)) fail('focus-outside-open-dialog', a && describe(a));
  if (!dlg && (!a || a === document.body)) {
    const again = lastEl && lastEl.id ? document.getElementById(lastEl.id) : null;
    const det = again && again.closest('details');
    fail('focus-lost-to-body', 'after ' + (lastEl ? describe(lastEl) : '?') + (lastEl && lastEl.id ? ` (now ${again ? 'present' : 'gone'}${det ? `, in details open=${det.open}` : ''}${again && again.closest('[hidden]') ? ', in hidden' : ''})` : ''));
  }
  const d = document.documentElement;
  if (d.scrollWidth > d.clientWidth + 1) fail('horizontal-scroll', d.scrollWidth + '>' + d.clientWidth);
  if (document.querySelectorAll('dialog[open]').length > 1) fail('two-dialogs-open', '');
}

(async () => {
  try {
    localStorage.clear(); WASD.resetCharacter(); WASD.hub.resetOrder(); location.hash = '#/'; await tick(100);
    if (params.get('packs')) addPack();
    document.getElementById('hub-title').focus();
    for (let step = 0; step < STEPS; step++) {
      const roll = rand();
      const dlg = document.querySelector('dialog[open]');
      let el = null;
      if (!WASD.hasCharacter() && !dlg && roll < 0.05) {
        // Everything was deleted: now and then bring a character back (like importing one) so play continues.
        log.push(step + ': add Kira');
        WASD.resetCharacter(); await tick(25); checkInvariants(null); continue;
      }
      if (params.get('packs') && !dlg && !WASD.packs.list().length) { document.getElementById('level-up-btn').focus(); log.push(step + ': add a pack'); addPack(); await tick(25); continue; }
      if (params.get('multi') && !dlg && WASD.hasCharacter() && !WASD.inPractice() && roll < (WASD.raw.identity.classes ? 0.01 : 0.3)) {
        document.getElementById('level-up-btn').focus(); // the cards are about to be replaced from outside
        log.push(step + ': add ' + addMix()); await tick(25); checkInvariants(null); continue;
      }
      if (dlg && dlg.id === 'wizard-dialog' && params.get('finish') && roll < 0.35) {
        // "finish" mode: push wizards forward so level-ups and new characters actually happen
        el = document.getElementById('wizard-next'); el.focus();
        const sug = document.getElementById('suggest-scores');
        if (sug && rand() < 0.7) { sug.click(); await tick(20); el.focus(); }
        log.push(step + ': Next');
        el.click();
      } else if (dlg && roll < 0.06) {
        log.push(step + ': Escape');
        dlg.dispatchEvent(new Event('cancel', { cancelable: true }));
      } else if (!dlg && roll < 0.04) {
        const route = pick(['#/', '#/card/combat', '#/card/equipment', '#/card/features', '#/card/skills', '#/card/abilities', '#/card/spellcasting', '#/card/identity', '#/characters', '#/help', '#/content', '#/notes', '#/print', ...(params.get('packs') ? ['#/content', '#/content', '#/card/identity'] : [])]);
        log.push(step + ': go ' + route);
        location.hash = route;
      } else {
        const list = candidates();
        if (!list.length) { fail('no-controls', dlg ? dlg.id : 'page'); continue; }
        el = pick(list);
        el.focus();
        if (el.tagName === 'INPUT' && (el.type === 'number' || el.type === 'text') || el.tagName === 'TEXTAREA') {
          const v = pick(VALUES);
          log.push(`${step}: type "${v}" in ${describe(el)}`);
          el.value = v;
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        } else if (el.tagName === 'SELECT') {
          el.selectedIndex = Math.floor(rand() * el.options.length);
          log.push(`${step}: select "${el.value}" in ${describe(el)}`);
          el.dispatchEvent(new Event('change', { bubbles: true }));
        } else if (el.getAttribute('role') === 'tab' && rand() < 0.5) {
          const key = pick(['ArrowRight', 'ArrowLeft', 'Home', 'End']);
          log.push(`${step}: ${key} on ${describe(el)}`);
          el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
        } else if (el.closest('#quick-page') && rand() < 0.4) {
          const key = String(1 + Math.floor(rand() * 8));
          log.push(`${step}: key ${key} in Quick Page`);
          el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
        } else {
          log.push(`${step}: click ${describe(el)}`);
          el.click();
        }
      }
      await tick(25);
      checkInvariants(el);
    }
  } catch (e) { out.push('EXCEPTION ' + e.stack); }
  out.push(`INFO seed ${params.get('seed')}: ${STEPS} steps | multiclass ${seen.multi.size} | level-ups ${seen.levelUps}, max level ${seen.maxLevel} | beast forms ${seen.forms.size} | steps in a feat’s form ${seen.packForms} | characters replaced ${seen.resets} | builds seen: ${[...seen.classes].join(', ')}`);
  const kinds = Object.keys(failures);
  out.push(kinds.length ? `INFO ${kinds.length} kinds of failure:` : 'PASS no rule broken in any step');
  kinds.forEach((k) => out.push(`FAIL ${k} (x${failures[k].count}): ${failures[k].detail}\n   leading steps:\n     ${failures[k].steps.join('\n     ')}`));
  const pre = document.createElement('pre'); pre.id = 'test-out'; pre.textContent = out.join('\n'); document.body.appendChild(pre);
})();
