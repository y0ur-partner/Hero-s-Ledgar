// Audit suite: axe-core (WCAG 2.2 AA + best practice) and custom checks on every screen, tab, dialog and wizard step, in all 6 themes.
// Accessibility audit: runs axe-core + custom checks on every screen, tab, dialog and wizard step, in every theme.
const out = [];
const log = (...a) => out.push(a.join(' '));
window.addEventListener('error', (e) => log('JSERROR', e.message, e.filename + ':' + e.lineno));
const $ = (s) => document.querySelector(s);
const tick = (ms) => new Promise((r) => setTimeout(r, ms || 60));
const click = async (sel) => { const el = $(sel); if (el) { el.click(); await tick(); } else log('MISSING', sel); };
const found = {}; // key -> {impact, help, states:Set, targets:Set}
let runs = 0;
window.print = () => {}; // the real one opens the print window

function custom(state) {
  const issues = [];
  // duplicate ids
  const ids = {};
  document.querySelectorAll('[id]').forEach((el) => { ids[el.id] = (ids[el.id] || 0) + 1; });
  Object.keys(ids).filter((k) => ids[k] > 1).forEach((k) => issues.push(['dup-id', k]));
  // heading levels must not skip (within the open dialog if any, else the page)
  const scope = document.querySelector('dialog[open]') || document.body;
  let last = scope === document.body ? 0 : 1;
  scope.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach((h) => {
    if (h.closest('[hidden]') || h.offsetParent === null) return;
    const lvl = Number(h.tagName[1]);
    if (last && lvl > last + 1) issues.push(['heading-skip', `${h.tagName} "${h.textContent.trim().slice(0, 30)}" after h${last}`]);
    last = lvl;
  });
  // page must not scroll sideways
  const d = document.documentElement;
  if (d.scrollWidth > d.clientWidth + 1) issues.push(['h-scroll', `${d.scrollWidth} > ${d.clientWidth}`]);
  // focus must be inside an open modal dialog
  const dlg = document.querySelector('dialog[open]');
  if (dlg && !dlg.contains(document.activeElement)) issues.push(['focus-outside-dialog', document.activeElement && (document.activeElement.id || document.activeElement.tagName)]);
  issues.forEach(([rule, target]) => {
    const key = 'custom:' + rule + ' ' + target;
    found[key] = found[key] || { impact: 'custom', help: rule, states: new Set(), targets: new Set([target]) };
    found[key].states.add(state);
  });
}

/**
 * axe doesn't scroll, so at scroll position 0 a control can sit half under the sticky bottom bar and be
 * reported as too small. That is a false positive (focusing it scrolls it clear: docs/ACCESSIBILITY.md fix 3),
 * so it is skipped only when the bar overlaps it AND the control itself is at least 24 px tall.
 */
function underStickyBar(selector) {
  const el = document.querySelector(selector);
  const bar = document.querySelector('.zone-action');
  if (!el || !bar) return false;
  const r = el.getBoundingClientRect();
  const b = bar.getBoundingClientRect();
  return r.height >= 24 && r.width >= 24 && r.bottom > b.top && r.top < b.bottom;
}

async function audit(state) {
  runs++;
  custom(state);
  const res = await axe.run(document, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] },
    resultTypes: ['violations'],
  });
  res.violations.forEach((v) => {
    v.nodes.forEach((n) => {
      const target = n.target.join(' ');
      if (v.id === 'target-size' && underStickyBar(target)) return; // documented false positive, see docs/ACCESSIBILITY.md
      const key = v.id + ' | ' + target;
      found[key] = found[key] || { impact: v.impact, help: v.help, states: new Set(), targets: new Set(), detail: (n.any[0] || n.all[0] || n.none[0] || {}).message };
      found[key].states.add(state);
    });
  });
}

const THEMES = ['parchment', 'volcanic', 'dark', 'contrast', 'forest', 'arcane'];
(async () => {
  try {
    if (location.search.includes('large')) document.documentElement.setAttribute('data-text', 'large');
    for (const theme of THEMES) {
      document.documentElement.setAttribute('data-theme', theme);
      WASD.resetCharacter(); WASD.hub.resetOrder(); location.hash = '#/'; await tick(150);
      const S = (s) => `${theme}:${s}`;
      // Hub with every card open
      for (const t of document.querySelectorAll('.card__toggle[aria-expanded=false]')) { t.click(); }
      await tick(); await audit(S('hub-all-open'));
      await click('#edit-layout'); await audit(S('hub-edit-layout'));
      await click('#wide-all'); await audit(S('hub-all-full-width')); await click('#wide-all'); await click('#edit-layout');
      // Combat states
      location.hash = '#/card/combat'; await tick(150);
      await audit(S('combat'));
      await click('#initiative-enter'); await click('#wizard-next'); await audit(S('initiative-enter-error')); await click('#wizard-cancel'); await tick(120);
      WASD.updateCharacter((r) => { r.combat.hp.current = 10; r.combat.hp.temp = 3; r.combat.initiativeRoll = { roll: 18, total: 21 }; }); await tick();
      await audit(S('combat-bloodied'));
      WASD.updateCharacter((r) => { r.combat.hp.current = 0; }); await tick();
      await click('#roll-dmg-shortsword');
      const amt = $('#hp-amount'); amt.value = 'x'; amt.dispatchEvent(new Event('input', { bubbles: true }));
      await click('#hp-heal');
      await audit(S('combat-down-error-lastroll'));
      for (let i = 0; i < 9; i++) await click(i % 2 ? '#roll-dmg-shortsword' : '#roll-hit-shortsword');
      await audit(S('combat-earlier-rolls'));
      // Death saves in progress, conditions and exhaustion active, Undo available
      await click('#death-failure'); await click('#cond-poisoned'); await click('#cond-prone');
      const ex = $('#exhaustion'); ex.value = '2'; ex.dispatchEvent(new Event('input', { bubbles: true })); await tick();
      await audit(S('combat-death-saves-conditions'));
      // Hub with Combat full width (two columns)
      WASD.resetCharacter(); WASD.hub.resetOrder(); location.hash = '#/'; await tick(150); await audit(S('hub-all-closed'));
      await click('#card-combat-toggle'); await click('#wide-combat');
      await audit(S('hub-combat-full-width'));
      WASD.hub.resetOrder(); await click('#card-combat-toggle');
      // Spell slots on a caster, and an import error on Identity
      WASD.setCharacter(WASD.newCharacter.build({ charName: 'Mira', className: 'Wizard', race: 'Elf', 'score-str': '8', 'score-dex': '13', 'score-con': '14', 'score-int': '15', 'score-wis': '12', 'score-cha': '10' }));
      location.hash = '#/card/spellcasting'; await tick(150); await click('#slot-use-1'); await audit(S('spell-slots-used'));
      WASD.resetCharacter(); await tick();
      // Every other card page and tab
      for (const id of ['abilities', 'skills', 'spellcasting', 'identity']) { location.hash = '#/card/' + id; await tick(120); await audit(S(id)); }
      location.hash = '#/card/skills'; await tick(120); await click('#skills-filter'); await audit(S('skills-filtered'));
      for (const card of ['equipment', 'features']) {
        location.hash = '#/card/' + card; await tick(120);
        const n = document.querySelectorAll('[role=tab]').length;
        for (let i = 0; i < n; i++) { document.querySelectorAll('[role=tab]')[i].click(); await tick(); await audit(S(`${card}-tab${i + 1}`)); }
      }
      // Features with their text open (closed is the Features tab above)
      document.querySelectorAll('[role=tab]')[0].click(); await tick(); await click('#features-open-all'); await audit(S('features-all-open')); await click('#features-close-all');
      // Add an item (weapon with facts, error, armor, other item) and Remove
      location.hash = '#/card/equipment'; await tick(120);
      document.querySelectorAll('[role=tab]')[0].click(); await tick();
      await click('#item-new'); await click('#wizard-next'); await audit(S('add-item-error'));
      const wsel = $('#weaponId'); wsel.value = 'longsword'; wsel.dispatchEvent(new Event('change', { bubbles: true })); await tick(); await audit(S('add-item-weapon'));
      await click('#itemKind-armor'); const asel = $('#armorId'); asel.value = 'plate'; asel.dispatchEvent(new Event('change', { bubbles: true })); await tick(); await audit(S('add-item-armor'));
      await click('#itemKind-gear'); await audit(S('add-item-gear'));
      // A magic item, armor and a weapon with their own numbers, and the card with Attune, Edit and "About"
      const put = async (sel, v) => { const el = $(sel); el.value = v; ['input', 'change'].forEach((t) => el.dispatchEvent(new Event(t, { bubbles: true }))); await tick(30); };
      await click('#itemKind-armor'); await put('#armorId', 'own'); await click('#wizard-next'); await click('#wizard-next'); await audit(S('add-item-own-armor-error'));
      await click('#wizard-back'); await click('#itemKind-weapon'); await put('#weaponId', 'own'); await click('#wizard-next'); await click('#w-prop-thrown'); await click('#w-prop-versatile'); await audit(S('add-item-own-weapon'));
      await put('#w-dice', '1d8'); await put('#w-range', '20/60'); await put('#w-versatile', '1d10'); await click('#wizard-next');
      await put('#itemName', 'Audit Axe'); await put('#plus', '1'); await click('#bonus-add'); await click('#bonus-add'); await put('#bonus2-stat', 'set-str'); await put('#bonus2-value', ''); await click('#attunement'); await put('#itemText', 'It audits.');
      await click('#wizard-next'); await audit(S('add-item-magic-error')); await put('#bonus2-value', '19'); await put('#chargesMax', '3'); await click('#wizard-next');
      await click('#equip-audit-axe'); await audit(S('equipment-not-attuned')); await click('#attune-audit-axe'); $('.item-about').open = true; await audit(S('equipment-attuned'));
      [...document.querySelectorAll('[role=tab]')].find((t) => /Modifiers/.test(t.textContent)).click(); await tick(); await audit(S('equipment-modifiers-magic')); document.querySelectorAll('[role=tab]')[0].click(); await tick();
      await click('#edit-item-audit-axe'); await click('#wizard-next'); await audit(S('edit-item')); await click('#wizard-cancel'); await tick(120);
      WASD.updateCharacter((r) => WASD.items.take(r, 'audit-axe')); await tick();
      await click('#remove-shortsword'); await audit(S('remove-item-confirm')); await click('#confirm-no'); await tick(120);
      // Optional weight tracking: the load summary and a weight field on every item
      WASD.updateCharacter((r) => { r.options = { encumbrance: 'variant' }; }); await tick();
      document.querySelectorAll('[role=tab]')[0].click(); await tick(); await audit(S('equipment-weights'));
      WASD.updateCharacter((r) => { r.options = { encumbrance: 'off' }; }); await tick();
      // Ammunition: the choice under a bow's attack, and Recover on both cards
      WASD.updateCharacter((r) => {
        r.equipment.items.push({ id: 'audit-bow', srd: 'longbow', name: 'Longbow', kind: 'weapon', qty: 1, equipped: true, modifiers: [] }, { id: 'audit-arrows', name: 'Arrows', kind: 'gear', qty: 17, consumable: true, spent: 3 });
        r.combat.attacks.push({ id: 'audit-bow', itemId: 'audit-bow', srd: 'longbow', name: 'Longbow', ability: 'dex', damage: [{ dice: '1d8', type: 'piercing' }], range: '150/600 ft' });
      }); await tick();
      location.hash = '#/card/combat'; await tick(150); await audit(S('combat-ammunition'));
      location.hash = '#/card/equipment'; await tick(150); await click('#equip-tab-money'); await audit(S('equipment-ammo-recover'));
      await click('#coin-bulk-add'); await click('#item-bulk-add'); await audit(S('equipment-amount-errors'));
      WASD.updateCharacter((r) => { WASD.items.take(r, 'audit-bow'); WASD.items.take(r, 'audit-arrows'); }); await tick();
      document.querySelectorAll('[role=tab]')[0].click(); await tick();
      // Class choices: the Level Up step, the Features card section and its dialog (a Warlock)
      {
        const f = { charName: 'Vel', className: 'Warlock', race: 'Human' };
        Object.entries(WASD.classData.Warlock.suggested).forEach(([k, v]) => { f['score-' + k] = String(v); });
        WASD.addCharacter(WASD.newCharacter.build(f)); await tick();
        await click('#level-up-btn'); await click('#hp-method-average');
        for (let i = 0; i < 4 && !/Class choices/.test($('#wizard-heading').textContent); i++) await click('#wizard-next');
        await audit(S('levelup-class-choices'));
        await click('#wizard-next'); await audit(S('levelup-class-choices-error'));
        await click('#wizard-cancel'); await tick(120);
        WASD.updateCharacter((r) => { r.identity.level = 3; r.choices = { invocations: ['agonizing-blast'], pactBoon: ['tome'] }; });
        location.hash = '#/card/features'; await tick(150); await audit(S('features-choices'));
        await click('#choose-invocations'); await audit(S('choice-dialog-options'));
        await click('#wizard-cancel'); await tick(120);
        await click('#choose-tomeCantrips'); await audit(S('choice-dialog-spells'));
        await click('#wizard-cancel'); await tick(120);
        WASD.resetCharacter(); await tick();
        location.hash = '#/card/equipment'; await tick(120);
      }
      // Guided practice: the panel on the hub and on a card page, and when finished
      WASD.practice.start(); await tick(300); await audit(S('practice-hub'));
      location.hash = '#/card/combat'; await tick(250); await audit(S('practice-card'));
      for (let i = 0; i < 7 && $('#practice-skip'); i++) await click('#practice-skip');
      $('.practice-panel__list').open = true; await tick(); await audit(S('practice-finished'));
      await click('#practice-end'); await tick(250);
      location.hash = '#/card/equipment'; await tick(120);
      location.hash = '#/'; await tick(150);
      // Dialogs
      $('#open-quick-page').focus(); await click('#open-quick-page'); await audit(S('quick-page'));
      $('#quick-page').dispatchEvent(new Event('cancel', { cancelable: true })); await tick();
      await click('#roll-btn'); await click('[data-sides="20"]'); await tick(100); await audit(S('roll-dialog'));
      $('#roll-count').value = '0'; await click('[data-sides="6"]'); await audit(S('roll-dialog-error'));
      $('#roll-count').value = '1'; await click('#close-roll');
      await click('#settings-btn'); await audit(S('settings')); await click('#close-settings');
      // Characters page, delete confirm, Help page with What's new
      location.hash = '#/characters'; await tick(150); await audit(S('characters'));
      await click('[data-action="char-delete"]'); await audit(S('confirm-delete')); await click('#confirm-no');
      location.hash = '#/help'; await tick(150); await audit(S('help'));
      // Library: the first page, entries of several kinds open, nothing found
      location.hash = '#/library'; await tick(150); await audit(S('library'));
      for (const q of ['dagger', 'grappler', 'poisoned', 'fire', 'rogue', 'elf']) { await put('#library-find', q); document.querySelectorAll('.library-entry').forEach((d) => { d.open = true; }); await tick(); await audit(S(`library-${q}`)); }
      await put('#library-find', 'zzzz'); await tick(500); await audit(S('library-none')); await click('#library-clear');
      // Notes: empty, the dialog with an error, notes open and done, nothing found, the delete question
      location.hash = '#/notes'; await tick(150); await audit(S('notes-empty'));
      await click('#note-new'); await click('#wizard-next'); await audit(S('note-dialog-error'));
      await put('#note-title', 'Session 1'); await put('#note-text', 'We met Orla.'); await click('#wizard-next');
      WASD.updateNotes((l) => [...l, { id: 'q1', kind: 'quest', title: 'Find the lamp', text: 'Soon.', done: true }, { id: 'p1', kind: 'person', title: 'Orla', text: '' }]); WASD.refresh(); await tick();
      document.querySelectorAll('.note').forEach((d) => { d.open = true; }); await tick(); await audit(S('notes'));
      await put('#note-find', 'zzzz'); await tick(500); await audit(S('notes-none')); await put('#note-find', ''); await tick(500);
      document.querySelector('[data-action="note-delete"]').click(); await tick(); await audit(S('note-delete')); await click('#confirm-no');
      // The picture: its dialog (empty with an error, and with a picture), the Identity card and the list of characters
      location.hash = '#/card/identity'; await tick(150); await click('#picture-edit'); await click('#wizard-next'); await audit(S('picture-dialog-error')); await click('#wizard-cancel');
      { const cv = document.createElement('canvas'); cv.width = 40; cv.height = 50; cv.getContext('2d').fillRect(0, 0, 40, 50); WASD.setPicture({ data: cv.toDataURL('image/jpeg'), alt: 'A rogue in a gray cloak' }); WASD.refresh(); await tick(); }
      await audit(S('identity-picture')); await click('#picture-edit'); await audit(S('picture-dialog')); await click('#wizard-cancel');
      location.hash = '#/characters'; await tick(150); await audit(S('characters-picture'));
      // Print: the short sheet, then with everything on it and large print
      location.hash = '#/print'; await tick(150); await audit(S('print'));
      for (const o of ['text', 'story', 'notes', 'large']) await click(`#print-${o}`);
      await audit(S('print-everything')); await click('#print-now'); await click('#print-large');
      WASD.setPicture(null); WASD.updateNotes(() => []); await tick();
      // Favorites: a starred attack
      location.hash = '#/card/combat'; await tick(150); await click('[data-action="favorite"]'); await audit(S('combat-favorite')); await click('[data-action="favorite"]');
      // Content packs: empty, the forms with every step and an error, a pack with entries and warnings, choosing a subclass
      const keep = WASD.getCharacterData();
      location.hash = '#/content'; await tick(150); await audit(S('packs-empty'));
      await click('#pack-new-subclass'); await click('#wizard-next'); await audit(S('pack-subclass-1-error'));
      await put('#className', 'Cleric'); await put('#entryName', 'Domain of Audits'); await click('#wizard-next'); await audit(S('pack-subclass-features'));
      await put('#feature1-name', 'Scan'); await put('#feature1-text', 'You scan.'); await click('#wizard-next'); await click('#col-add'); await put('#col1-label', 'Scan dice'); await put('#col1-values', '1: 2, 6: 3'); await click('#col-add'); await put('#col2-label', 'Scan die'); await put('#col2-values', '1: d6, 6: d8'); await audit(S('pack-subclass-table')); await click('#wizard-next'); await click('#uses-add'); await put('#uses1-count', 'column:Scan dice'); await put('#uses1-die', 'Scan die'); await put('#uses1-name', 'Scan'); await put('#crit', '19');
      await click('#cmp-add'); await put('#cmp1-name', 'Audit Hound'); await put('#cmp1-ac', '12'); await put('#cmp1-hpBase', '5'); await put('#cmp1-speed', '30 ft.'); await put('#cmp1-a1name', 'Bite'); await put('#cmp1-a1dice', '1d6'); await put('#cmp1-t1name', 'Keen'); await put('#cmp1-t1text', 'It notices.');
      await audit(S('pack-subclass-rules'));
      await click('#wizard-next'); await audit(S('pack-subclass-kinds')); await click('#wizard-next'); await audit(S('pack-subclass-spells')); await click('#wizard-next'); await audit(S('pack-subclass-review')); await click('#wizard-next');
      // A subclass that brings spellcasting to a class that doesn't cast.
      await click('#pack-new-subclass'); await put('#className', 'Rogue'); await put('#entryName', 'Audit Trickster'); await click('#wizard-next');
      await put('#feature1-name', 'Trick'); await put('#feature1-text', 'You trick.'); await click('#wizard-next'); await click('#wizard-next'); await click('#wizard-next'); await click('#wizard-next');
      await put('#castType', 'third'); await click('#castList-wizard'); await audit(S('pack-subclass-casting')); await put('#castAbility', 'int'); await click('#wizard-next'); await click('#wizard-next');
      await audit(S('pack-subclass-casting-review')); await click('#wizard-cancel');
      await click('#pack-new-spell'); await audit(S('pack-spell-1')); await put('#entryName', 'Audit Ray'); await click('#for-cleric'); await click('#wizard-next'); await put('#range', 'Self'); await put('#spellText', 'A ray.'); await audit(S('pack-spell-2'));
      await click('#wizard-next'); await audit(S('pack-spell-3')); await click('#wizard-next'); await audit(S('pack-spell-review')); await click('#wizard-next');
      await click('#pack-new-feat'); await put('#needsAbility', 'str'); await click('#wizard-next'); await audit(S('pack-feat-1-error')); await put('#entryName', 'Auditor'); await put('#featText', 'You audit.'); await click('#wizard-next');
      await put('#raiseBy', '1'); await click('#raise-str'); await click('#raise-dex'); await click('#bonus-add'); await audit(S('pack-feat-bonuses')); await click('#wizard-next'); await put('#pick-skills', '2'); await audit(S('pack-feat-proficiencies')); await click('#wizard-next');
      await click('#uses-add'); await put('#uses1-name', 'Scan'); await put('#featSpells', 'Bless'); await put('#spellAbility', 'wis'); await audit(S('pack-feat-uses')); await click('#wizard-next'); await click('#form-add'); await click('#wizard-next'); await audit(S('pack-feat-forms-error')); await click('#form1-remove'); await click('#wizard-next'); await audit(S('pack-feat-review')); await click('#wizard-next');
      await click('#pack-new-background'); await audit(S('pack-background-1')); await put('#pick-skills', '1'); await audit(S('pack-background-skills')); await put('#pick-skills', '0'); await put('#entryName', 'Inspector'); await click('#prof-skill-insight'); await click('#wizard-next'); await put('#featureText', 'x'); await click('#wizard-next'); await audit(S('pack-background-2-error'));
      await put('#featureName', 'Badge'); await click('#wizard-next'); await audit(S('pack-background-3')); await click('#wizard-next'); await audit(S('pack-background-review')); await click('#wizard-next');
      await click('#pack-new-item'); await put('#weaponId', 'dagger'); await put('#entryName', 'Sharp Pen'); await audit(S('pack-item-1')); await click('#wizard-next'); await audit(S('pack-item-2')); await click('#wizard-next'); await audit(S('pack-item-review')); await click('#wizard-next');
      // Races and subraces: every step of both forms, then the Race step of New character with them.
      await click('#pack-new-race'); await click('#wizard-next'); await audit(S('pack-race-1-error')); await put('#entryName', 'Auditfolk'); await put('#size', 'small'); await click('#wizard-next');
      await put('#inc-wis', '2'); await put('#pickAbilities', '2'); await click('#pickOthers'); await audit(S('pack-race-scores')); await click('#wizard-next');
      await click('#prof-skill-insight'); await put('#languageNames', 'Common'); await put('#weaponNames', 'Laser'); await click('#wizard-next'); await audit(S('pack-race-proficiencies-error')); await put('#weaponNames', 'Spear'); await click('#wizard-next');
      await click('#trait-add'); await put('#trait1-name', 'Keen'); await put('#trait1-text', 'You notice.'); await audit(S('pack-race-traits')); await click('#wizard-next');
      await put('#armorBase', '13'); await click('#armorDex'); await click('#bonus-add'); await click('#uses-add'); await put('#uses1-name', 'Check'); await click('#lp-add'); await audit(S('pack-race-rules')); await click('#wizard-next');
      await put('#pick-cantrips', '1'); await click('#spellAt-add'); await put('#spellAt1-names', 'Bless'); await click('#wizard-next'); await audit(S('pack-race-spells-error')); await put('#spellAbility', 'wis'); await click('#wizard-next');
      await audit(S('pack-race-review')); await click('#wizard-next');
      await click('#pack-new-subrace'); await click('#wizard-next'); await audit(S('pack-subrace-1-error')); await put('#raceName', 'Auditfolk'); await put('#entryName', 'Deep Auditfolk'); await click('#wizard-next'); await audit(S('pack-subrace-scores'));
      for (let i = 0; i < 5; i++) await click('#wizard-next');
      await audit(S('pack-subrace-review')); await click('#wizard-next');
      await click('#pack-new-option-list'); await audit(S('pack-list-1')); await put('#entryName', 'Audit Tricks'); await click('#wizard-next'); await click('#wizard-next'); await audit(S('pack-list-options-error'));
      await put('#opt1-name', 'Feint'); await click('#opt-add'); await put('#opt2-name', 'Trip'); await put('#opt2-text', 'Down they go.'); await click('#wizard-next'); await audit(S('pack-list-review')); await click('#wizard-next');
      await click('#pack-new-option-list'); await put('#entryName', 'Audit Styles'); await put('#addsTo', 'Fighting Style'); await click('#wizard-next'); await click('#opt1-cls-fighter'); await audit(S('pack-list-styles')); await click('#wizard-cancel');
      // A condition of the player's own: its rules and levels steps, then saved (used on the Combat card below).
      await click('#pack-new-condition'); await put('#entryName', 'Audit Daze'); await put('#condText', 'You are dazed.'); await click('#wizard-next');
      await put('#attack', 'dis'); await click('#saveDis-wis'); await put('#speed', 'half'); await audit(S('pack-condition-rules')); await click('#wizard-next');
      await click('#lvl-add'); await put('#lvl1-text', 'More dazed.'); await audit(S('pack-condition-levels')); await click('#wizard-next');
      await put('#durAmount', '3'); await click('#wizard-next'); await click('#wizard-next');
      // A campaign setting: its dialog's first two steps.
      document.querySelector('[data-action="pack-setting"]').click(); await tick(); await audit(S('pack-setting-classes'));
      await click('#wizard-next'); await audit(S('pack-setting-spells')); await click('#wizard-cancel');
      // Optional class features: every step of the form, with an error.
      await click('#pack-new-optional-class-feature'); await put('#className', 'Ranger'); await put('#entryName', 'Audit Sense'); await click('#wizard-next'); await audit(S('pack-option-1-error'));
      await put('#optText', 'You sense audits.'); await put('#replaces', 'Favored Enemy'); await click('#wizard-next');
      await click('#part-add'); await put('#part1-name', 'Deeper'); await put('#part1-text', 'More.'); await audit(S('pack-option-parts')); await click('#wizard-next');
      await click('#uses-add'); await put('#uses1-name', 'Sense'); await click('#bonus-add'); await click('#pick-add'); await audit(S('pack-option-rules')); await click('#wizard-next');
      await click('#known-add'); await put('#known1-names', 'Bless'); await audit(S('pack-option-spells')); await click('#wizard-next'); await audit(S('pack-option-review')); await click('#wizard-next');
      // Classes: every step of the form, then the Class step of New character with it.
      await click('#pack-new-class'); await click('#wizard-next'); await audit(S('pack-class-1-error')); await put('#entryName', 'Auditor Knight'); await click('#csave-wis'); await put('#primary1', 'wis'); await click('#wizard-next');
      await click('#prof-armor-light'); await click('#cskill-insight'); await click('#cskill-history'); await audit(S('pack-class-proficiencies')); await click('#wizard-next');
      await audit(S('pack-class-gear')); await click('#wizard-next');
      await click('#wizard-next'); await audit(S('pack-class-features-error')); await click('#feature-add'); await put('#feature1-name', 'Ledger'); await put('#feature1-text', 'You count.'); await put('#subTitle', 'Audit Order'); await click('#wizard-next');
      await click('#col-add'); await put('#col1-label', 'Checks'); await put('#col1-values', '1 2'); await click('#wizard-next'); await audit(S('pack-class-table-error')); await put('#col1-values', '1: 2, 5: 3'); await click('#wizard-next');
      await put('#fsFrom', '2'); await click('#fs-defense'); await click('#uses-add'); await put('#uses1-name', 'Recount'); await put('#uses1-count', 'column:Checks'); await click('#lp-add'); await audit(S('pack-class-rules')); await click('#wizard-next');
      // Spellcasting: a full caster's slot table, an error, a pact caster's fields, then the spell list with a list checked
      // (focus in the filter, as for a player typing there: the filter hides the spell ticked before it).
      await audit(S('pack-class-casting-none')); await put('#castType', 'full'); await audit(S('pack-class-casting-full')); await click('#wizard-next'); await audit(S('pack-class-casting-error'));
      await put('#castAbility', 'wis'); await put('#castType', 'pact'); await put('#castPrepare', 'known'); await put('#castKnown', '1: 2'); await put('#castPactSlots', '1: 1'); await put('#castPactLevel', '1: 1, 3: 2'); await click('#castRitual');
      await audit(S('pack-class-casting-pact')); await click('#wizard-next');
      await click('#castList-cleric'); await click('#castSpells-magic-missile'); await put('#castSpellsFilter', 'fire'); $('#castSpellsFilter').focus(); await audit(S('pack-class-spell-list')); await click('#wizard-next');
      await put('#mcNeed1', 'wis'); await put('#mcNeed2', 'int'); await click('#mc-armor-light'); await audit(S('pack-class-multiclass')); await click('#wizard-next');
      await audit(S('pack-class-review')); await click('#wizard-next');
      location.hash = '#/'; await tick(150); await click('#new-character'); await put('#char-name-input', 'Aud'); await click('#wizard-next'); await click('#className-Fighter'); await click('#wizard-next');
      await click('#race-Auditfolk'); await audit(S('new-character-pack-race')); await click('#wizard-cancel');
      await click('#new-character'); await put('#char-name-input', 'Aud'); await click('#wizard-next'); await click('#className-Auditor-Knight'); await audit(S('new-character-pack-class')); await click('#wizard-cancel');
      location.hash = '#/content'; await tick(150);
      WASD.packs.change((p) => { p.push({ id: 'two', name: 'Second', on: true, spells: [], subclasses: [{ ...p[0].subclasses[0], spellList: ['Nowhere'] }], subraces: [{ race: 'Nobody', name: 'Lost' }] }, { id: 'off', name: 'Third', on: false, spells: [], subclasses: [] }); });
      await tick(); await audit(S('packs-list'));
      { const dt = new DataTransfer(); ['{"a":1}', JSON.stringify({ format: 'heros-ledger-pack', version: 1, id: 'aud', name: 'Audited', spells: [{ ...WASD.spells[0], name: 'Audit Word', pack: undefined }] })].forEach((t, i) => dt.items.add(new File([t], `f${i}.json`)));
        $('#pack-import').files = dt.files; $('#pack-import').dispatchEvent(new Event('input', { bubbles: true })); for (let i = 0; i < 300 && !$('#pack-import-result'); i++) await tick(100); await audit(S('packs-import-result')); WASD.packs.change((p) => { const at = p.findIndex((x) => x.id === 'aud'); if (at >= 0) p.splice(at, 1); }); await tick(); }
      await click('#pack-rename-two'); await audit(S('pack-rename')); await click('#wizard-cancel'); await click('#pack-delete-two'); await audit(S('pack-delete')); await click('#confirm-no');
      const priest = { charName: 'Audit', className: 'Cleric', race: 'Auditfolk', subrace: 'Deep Auditfolk', racePick1: 'str', racePick2: 'dex', subclassPick: 'Domain of Audits' }; Object.entries(WASD.classData.Cleric.suggested).forEach(([k, v]) => { priest['score-' + k] = String(v); });
      const auditId = WASD.addCharacter(WASD.newCharacter.build(priest));
      location.hash = '#/card/identity'; await tick(150); await click('#change-subclass-cleric'); await audit(S('change-subclass')); await click('#wizard-cancel');
      location.hash = '#/card/features'; await tick(150); [...document.querySelectorAll('[role=tab]')].find((t) => /Feats/.test(t.textContent)).click(); await tick(); await audit(S('feats-none'));
      await click('#feat-add'); await put('#featName', 'Auditor'); await click('#wizard-next'); await audit(S('add-feat-error')); await put('#featAbility', 'str'); await click('#wizard-next'); await click('#wizard-next'); await audit(S('add-feat-choices')); await click('#wizard-cancel');
      WASD.updateCharacter((r) => { WASD.addFeat(r, 'Auditor', 'Feat', 'str'); WASD.setBackground(r, 'Inspector'); }); await tick(); await audit(S('feats-tab')); await click('#feat-remove-0'); await audit(S('feat-remove')); await click('#confirm-no');
      location.hash = '#/card/equipment'; await tick(150); await click('#item-new'); await click('#itemKind-pack'); await put('#packItem', 'Sharp Pen'); await audit(S('add-item-from-pack')); await click('#wizard-cancel');
      // The companion from Domain of Audits on the Combat card, with an amount that isn't a number.
      location.hash = '#/card/combat'; await tick(150);
      await put('#condition-pick', 'pack:Audit Daze'); await click('#condition-add'); await audit(S('combat-companion'));
      const compAmount = document.querySelector('[id^="comp-amount-"]'); if (compAmount) { compAmount.value = 'x'; compAmount.dispatchEvent(new Event('input', { bubbles: true })); }
      await click('[id^="comp-damage-"]'); await audit(S('combat-companion-error'));
      location.hash = '#/card/identity'; await tick(150);
      WASD.packs.change((p) => { p.length = 0; }); await tick(); await audit(S('identity-missing-pack'));
      location.hash = '#/card/features'; await tick(150); await audit(S('features-missing-pack'));
      WASD.deleteCharacter(auditId); WASD.switchCharacter((WASD.listCharacters().find((c) => c.name === keep.raw.identity.name) || {}).id); await tick();
      // Identity with Level history, and the restore confirm
      WASD.saveSnapshot(); WASD.updateCharacter((r) => { r.identity.level = 5; });
      location.hash = '#/card/identity'; await tick(150); await audit(S('identity-history'));
      await click('#edit-details'); await audit(S('edit-details')); await click('#wizard-cancel');
      await click('#restore-level-4'); await audit(S('confirm-restore')); await click('#confirm-no');
      location.hash = '#/'; await tick(150);
      // No character: start screen, then every tutorial step
      WASD.listCharacters().forEach((c) => WASD.deleteCharacter(c.id)); await tick(150);
      await audit(S('start-screen'));
      await click('#start-tour');
      for (let i = 1; i <= 6; i++) { await audit(S('tutorial-' + i)); if (i < 6) await click('#wizard-next'); }
      await click('#wizard-cancel');
      WASD.resetCharacter(); WASD.hub.resetOrder(); location.hash = '#/'; await tick(150);
      // Level Up wizard, every step (+ error state)
      WASD.resetCharacter(); await tick();
      await click('#level-up-btn'); await click('#wizard-next'); await audit(S('levelup-1-error'));
      await click('#hp-method-roll'); await audit(S('levelup-1-roll'));
      await click('#hp-method-manual'); await audit(S('levelup-1-manual'));
      await click('#hp-method-average');
      for (let i = 2; i <= 4; i++) { await click('#wizard-next'); await audit(S('levelup-' + i)); }
      await click('#wizard-cancel');
      // Ability Score Improvement step (Fighter 3 -> 4), and a Features card with a class table (Barbarian)
      const mk = (cls) => { const f = { charName: 'Audit', className: cls, race: 'Human' }; Object.entries(WASD.classData[cls].suggested).forEach(([k, v]) => { f['score-' + k] = String(v); }); return WASD.newCharacter.build(f); };
      const fighter = mk('Fighter'); fighter.identity.level = 3; fighter.identity.subclass = 'Champion'; WASD.addCharacter(fighter); await tick();
      await click('#level-up-btn'); await click('#hp-method-average'); await click('#wizard-next'); await click('#asi-split');
      await audit(S('levelup-asi'));
      await click('#wizard-cancel');
      WASD.addCharacter(mk('Barbarian')); location.hash = '#/card/features'; await tick(150); await audit(S('features-class-table'));
      const monk = mk('Monk'); monk.identity.level = 5; monk.combat.conditions = ['prone', 'stunned']; monk.combat.exhaustion = 3; WASD.addCharacter(monk);
      location.hash = '#/card/combat'; await tick(150); $('#conditions-all').open = true; await tick(); await audit(S('combat-resources-conditions-open'));
      location.hash = '#/'; await tick(150);
      // Powers: a raging Barbarian, a Paladin's smite dialog, a Wizard's Arcane Recovery, Indomitable under the last roll
      const barb = mk('Barbarian'); barb.identity.level = 11; barb.identity.subclass = 'Path of the Berserker'; barb.combat.active = { rage: true, frenzy: true, reckless: true };
      WASD.addCharacter(barb); location.hash = '#/card/combat'; await tick(150); await audit(S('combat-raging'));
      // Several classes: the Class step of Level Up (choices, a dragon, reasons, error) and the cards that list classes
      const both = mk('Cleric'); both.abilityScores = { str: 10, dex: 12, con: 14, int: 14, wis: 16, cha: 14 };
      both.spellcasting.spells = [{ name: 'Sacred Flame', level: 0 }, { name: 'Detect Magic', level: 1 }];
      ['Cleric', 'Wizard', 'Wizard', 'Warlock', 'Warlock'].forEach((c) => WASD.gainLevel(both, c));
      both.spellcasting.spells.push({ name: 'Detect Magic', level: 1, prepared: true, cls: 'Wizard' }, { name: 'Eldritch Blast', level: 0, cls: 'Warlock' });
      both.combat.hitDiceOther = { 6: 2 };
      WASD.addCharacter(both);
      for (const c of ['spellcasting', 'combat', 'features', 'identity']) { location.hash = `#/card/${c}`; await tick(150); await audit(S(`multiclass-${c}`)); }
      await click('#level-up-btn'); await click('#wizard-next'); await audit(S('levelup-class-error'));
      await click('#level-class-sorcerer'); await audit(S('levelup-class-dragon')); await click('#wizard-cancel');
      const pal = mk('Paladin'); pal.identity.level = 5; pal.identity.subclass = 'Oath of Devotion'; pal.combat.hp.current = 1; WASD.addCharacter(pal); location.hash = '#/card/combat'; await tick(150); await audit(S('combat-paladin-powers'));
      await click('#power-divinesmite'); await audit(S('smite-dialog')); await click('#wizard-cancel');
      await click('#power-layself'); await audit(S('lay-on-hands-dialog')); await click('#wizard-cancel');
      const rec = mk('Wizard'); rec.identity.level = 5; rec.spellcasting.slots = [{ level: 1, total: 4, used: 2 }, { level: 2, total: 3, used: 1 }]; WASD.addCharacter(rec); location.hash = '#/card/combat'; await tick(150);
      await click('#res-use-arcanerecovery'); await click('#wizard-next'); await audit(S('arcane-recovery-error')); await click('#wizard-cancel');
      const ind = mk('Fighter'); ind.identity.level = 9; ind.identity.subclass = 'Champion'; WASD.addCharacter(ind); location.hash = '#/card/abilities'; await tick(150);
      await click('#save-wis'); await audit(S('abilities-after-roll'));
      // Compact mode: hub with every card open, and the busiest card pages
      document.documentElement.setAttribute('data-density', 'compact');
      location.hash = '#/'; await tick(150);
      for (const t of document.querySelectorAll('.card__toggle[aria-expanded=false]')) t.click();
      await tick(); await audit(S('compact-hub'));
      for (const c of ['combat', 'skills', 'equipment']) { location.hash = `#/card/${c}`; await tick(150); await audit(S(`compact-${c}`)); }
      WASD.addCharacter(rec); await tick();
      for (const c of ['spellcasting', 'features', 'identity', 'abilities']) { location.hash = `#/card/${c}`; await tick(150); await audit(S(`compact-${c}`)); }
      // This window is wide (1600 px), so the states above have the wide layouts. Here the two as on a laptop:
      for (const c of ['combat', 'spellcasting']) { location.hash = `#/card/${c}`; await tick(150); $('#card-view-body').style.width = '1200px'; await tick(); await audit(S(`compact-laptop-${c}`)); $('#card-view-body').style.width = ''; }
      location.hash = '#/characters'; await tick(150); await audit(S('compact-characters'));
      await click('#settings-btn'); await audit(S('compact-settings')); await click('#close-settings');
      document.documentElement.removeAttribute('data-density');
      // A once-per-long-rest spell already used (Used tag, Regain button), with a spell attack note
      const lock = mk('Warlock'); lock.identity.level = 11; lock.choices = { arcanum6: ['Circle of Death'] }; lock.combat.conditions = ['poisoned']; lock.combat.resourcesUsed = { 'spell-circle-of-death': 1 };
      WASD.addCharacter(lock); location.hash = '#/card/spellcasting'; await tick(150); await audit(S('spellcasting-once-used'));
      location.hash = '#/'; await tick(150);
      // Wild Shape: choosing a beast (every beast too), the form on the Combat card, the Spellcasting card that says why not
      const dru = mk('Druid'); dru.identity.level = 8; dru.identity.subclass = 'Circle of the Land'; WASD.addCharacter(dru); location.hash = '#/card/combat'; await tick(150);
      await click('#res-use-wildshape'); await audit(S('wild-shape-dialog')); await put('#beast-pool', 'all'); await put('#beast-name', 'Giant Scorpion'); await audit(S('wild-shape-dialog-all')); await click('#wizard-cancel');
      WASD.updateCharacter((r) => { r.combat.wildshape = { beast: 'Brown Bear', hp: 20 }; }); await tick(); await audit(S('combat-wild-shape'));
      location.hash = '#/card/spellcasting'; await tick(150); await audit(S('spellcasting-wild-shape'));
      // Level Up with feats taken two for one (made up)
      { const kept = JSON.parse(JSON.stringify(WASD.packs.list()));
        WASD.packs.change((p) => { p.length = 0; p.push({ id: 'audit-pair', name: 'P', on: true, feats: [{ name: 'Audit One', summary: 'x', pair: 'Audit' }, { name: 'Audit Two', summary: 'x', pair: 'Audit', prerequisiteFeats: ['Audit One'] }] }); });
        WASD.addCharacter(mk('Fighter')); WASD.updateCharacter((r) => { r.identity.level = 3; }); await tick();
        await click('#level-up-btn'); await click('#hp-method-average'); for (let i = 0; i < 4 && !$('#asi-feat'); i++) await click('#wizard-next');
        await click('#asi-feat'); await put('#featName', 'Audit One'); await click('#wizard-next'); await audit(S('levelup-pair-error')); await click('#pair-feat'); await audit(S('levelup-pair')); await click('#pair-score'); await audit(S('levelup-pair-score')); await click('#wizard-cancel');
        WASD.packs.change((p) => { p.length = 0; p.push(...kept); }); WASD.addCharacter(dru); }
      // A druid's circle from a pack (made up): the box with the last beasts, an elemental, healing with slots, powers that share the counter
      { const kept = JSON.parse(JSON.stringify(WASD.packs.list()));
        const pk = WASD.packs.check(JSON.stringify({ format: 'heros-ledger-pack', version: 1, id: 'audit-circle', name: 'Circle', subclasses: [{ class: 'Druid', name: 'Circle of Audits', features: {}, wildShape: { cr: { 2: 2 }, bonusAction: true, heal: '1d8', elementals: 2 },
          powers: [{ name: 'Audit Light', text: 'x', spends: 'Wild Shape', group: 'g' }, { name: 'Audit Dark', text: 'x', spends: 'Wild Shape', group: 'g', tempPerLevel: 4 }] }] })).pack;
        WASD.packs.change((p) => { p.length = 0; p.push({ ...pk, on: true }); });
        WASD.updateCharacter((r) => { r.identity.subclass = 'Circle of Audits'; delete r.combat.wildshape; r.combat.beasts = ['Brown Bear', 'Fire Elemental']; }); location.hash = '#/card/combat'; await tick(150); await audit(S('combat-wild-box'));
        await click('#power-pack-druid-audit-light'); await audit(S('combat-wild-power')); await click('#wild-choose'); await put('#beast-name', 'Air Elemental'); await audit(S('wild-shape-elemental')); await click('#wizard-cancel');
        await click('#wild-take-brown-bear'); await audit(S('combat-wild-heal'));
        location.hash = '#/content'; await tick(150); await click('[data-action="pack-edit"][data-kind="subclasses"]'); for (let i = 0; i < 8 && !$('#wildCr'); i++) await click('#wizard-next'); await audit(S('subclass-form-wild')); await click('#wizard-cancel');
        WASD.packs.change((p) => { p.length = 0; p.push(...kept); }); }
      // A pack feat's forms (made up): the buttons, a form with natural weapons and no spells, a beast's form, and the feat form's step
      { const kept = JSON.parse(JSON.stringify(WASD.packs.list()));
        const forms = [{ name: 'Moth Form', text: 'You have dusty wings.', ac: 15, modifiers: [{ stat: 'str', set: 19 }], speeds: [{ kind: 'fly', feet: 30 }], attacks: [{ name: 'Wing', ability: 'str', dice: '1d6', type: 'slashing' }], noSpells: true, regain: 4, exhaustion: 1 }, { name: 'Bear Form', beast: 'Brown Bear' }];
        const pk = WASD.packs.check(JSON.stringify({ format: 'heros-ledger-pack', version: 1, id: 'audit-forms', name: 'Forms', feats: [{ name: 'Moon Shape', summary: 'You change.', forms }] })).pack;
        WASD.packs.change((p) => { p.length = 0; p.push({ ...pk, on: true }); });
        const shifter = mk('Wizard'); WASD.addFeat(shifter, 'Moon Shape', 'Test'); WASD.addCharacter(shifter); location.hash = '#/card/combat'; await tick(150); await audit(S('combat-forms-normal'));
        await click('#form-take-1'); document.querySelectorAll('.wild-form details').forEach((d) => { d.open = true; }); await audit(S('combat-form-beast'));
        await click('#form-take-0'); document.querySelectorAll('.wild-form details').forEach((d) => { d.open = true; }); await audit(S('combat-form'));
        location.hash = '#/card/spellcasting'; await tick(150); await audit(S('spellcasting-form'));
        location.hash = '#/print'; await tick(200); await audit(S('print-forms'));
        location.hash = '#/content'; await tick(150); await click('[data-action="pack-edit"][data-kind="feats"]'); for (let i = 0; i < 4; i++) await click('#wizard-next'); await audit(S('feat-form-forms')); await click('#wizard-cancel');
        WASD.packs.change((p) => { p.length = 0; p.push(...kept); }); WASD.addCharacter(dru); WASD.updateCharacter((r) => { r.combat.wildshape = { beast: 'Brown Bear', hp: 20 }; }); location.hash = '#/card/spellcasting'; await tick(150); }
      await click('[data-action="favorite"]'); await audit(S('spellcasting-favorite'));
      location.hash = '#/'; await tick(150);
      // Spells: a Wizard's card (concentration, last roll), Change spells, and the Cast dialog
      const wiz = mk('Wizard'); wiz.identity.level = 3; WASD.addCharacter(wiz); location.hash = '#/card/spellcasting'; await tick(150);
      await click('#cast-detect-magic'); await click('#cast-fire-bolt');
      for (const d of document.querySelectorAll('#card-view-body details')) { d.open = true; break; }
      await audit(S('spellcasting-card'));
      await click('#cast-magic-missile'); await audit(S('cast-dialog')); await click('#wizard-cancel');
      await click('#change-spells'); await audit(S('change-spells-cantrips'));
      await click('#wizard-next'); await audit(S('change-spells-spellbook'));
      await click('#wizard-next'); await audit(S('change-spells-prepared')); await click('#wizard-cancel');
      location.hash = '#/'; await tick(150);
      WASD.resetCharacter(); await tick();
      // New character wizard, every step
      await click('#new-character'); await audit(S('build-1'));
      const nm = $('#char-name-input'); nm.value = 'Mira'; nm.dispatchEvent(new Event('input', { bubbles: true }));
      await click('#wizard-next'); await audit(S('build-2'));
      await click('#className-Sorcerer'); await audit(S('build-2-sorcerer-dragon'));
      await click('#className-Cleric'); await click('#wizard-next'); await audit(S('build-3'));
      await click('#race-Dragonborn'); await click('#wizard-next'); await audit(S('build-3-dragonborn-error'));
      await click('#race-Half-Elf'); await audit(S('build-3-half-elf-choices'));
      await click('#race-Dwarf'); await audit(S('build-3-dwarf-subrace'));
      await click('#wizard-next'); await audit(S('build-4-skills'));
      await click('#wizard-next'); await audit(S('build-4'));
      await click('#suggest-scores'); await audit(S('build-4-filled'));
      await click('#wizard-next'); await audit(S('build-5'));
      await click('#wizard-cancel');
    }
    document.documentElement.setAttribute('data-theme', 'parchment');
  } catch (e) { log('EXCEPTION', e.stack); }
  const keys = Object.keys(found).sort();
  log(`INFO ${runs} screen states scanned (every card, tab, dialog and wizard step x 6 themes)`);
  if (!keys.length) log(`PASS axe-core + custom checks: ${runs} screen states, 0 issues`);
  else log(`INFO ${runs} screen states checked, ${keys.length} issues:`);
  keys.forEach((k) => {
    const f = found[k];
    const st = [...f.states];
    log(`FAIL [${f.impact}] ${k}\n    ${f.help}${f.detail ? ' :: ' + f.detail : ''}\n    in ${st.length} states, e.g. ${st.slice(0, 4).join(', ')}`);
  });
  const pre = document.createElement('pre'); pre.id = 'test-out'; pre.textContent = out.join('\n'); document.body.appendChild(pre);
})();
