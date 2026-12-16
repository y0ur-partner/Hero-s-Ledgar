// Choices suite: class, subclass and race choices (2014 rules, SRD 5.1): Eldritch Invocations with
// prerequisites, Pact Boon and Book of Shadows cantrips, Expertise, College of Lore skills, Circle of the
// Land spells, bonus cantrips, Magical Secrets, Metamagic, Ranger favored enemy and terrain, the High Elf
// cantrip; the Features card section and dialog, the Level Up step and New character. Numbers by hand.
const out = [];
const log = (...a) => out.push(a.join(' '));
const ok = (cond, msg) => log(cond ? 'PASS' : 'FAIL', msg);
window.addEventListener('error', (e) => log('JSERROR', e.message, e.filename + ':' + e.lineno));
const $ = (s) => document.querySelector(s);
const tick = (ms) => new Promise((r) => setTimeout(r, ms || 80));
const click = async (sel) => { const el = $(sel); if (!el) { log('FAIL missing', sel); return; } el.click(); await tick(); };
const status = () => $('#status').textContent;
const heading = () => $('#wizard-heading').textContent.replace(/^Step \d+ of \d+(?: to \d+)?: /, '');
const body = () => $('#wizard-body').textContent.replace(/\s+/g, ' ');
const pickSel = async (sel, v) => { const el = $(sel); el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); await tick(); };
const forceSeq = async (seq, fn) => {
  const real = WASD.dice.roll; let i = 0;
  WASD.dice.roll = (count) => Array.from({ length: count }, () => seq[i++ % seq.length]);
  try { await fn(); } finally { WASD.dice.roll = real; }
};
const make = (className, race, extra) => {
  const f = { charName: 'Test', className, race, ...(extra || {}) };
  Object.entries(WASD.classData[className].suggested).forEach(([k, v]) => { f['score-' + k] = String(v); });
  return WASD.newCharacter.build(f);
};
const at = (raw, level, subclass, choices) => {
  raw.identity.level = level;
  if (subclass) raw.identity.subclass = subclass;
  raw.choices = choices || {};
  return WASD.rules.derive(raw);
};
const group = (ch, id) => (ch.choices || []).find((g) => g.id === id);
const skill = (ch, n) => ch.skills.find((s) => s.name === n);
const spell = (ch, n) => ch.spellcasting && ch.spellcasting.spells.find((s) => s.name === n);
/** Level Up through the dialog with average HP; `onChoices` answers the Class choices step. */
async function levelUp(onChoices) {
  await click('#level-up-btn'); await click('#hp-method-average');
  for (let guard = 0; guard < 10 && $('#wizard-dialog').open; guard++) {
    if (heading() === 'Class choices' && onChoices) { const stop = await onChoices(); if (stop) return; }
    if (heading() === 'Ability Score Improvement') { await click('#asi-plus2'); await pickSel('#asiA', 'cha'); }
    await click('#wizard-next'); await tick(60);
  }
}

(async () => {
  try {
    WASD.resetCharacter(); WASD.hub.resetOrder(); await tick();

    // ---------- Data ----------
    const inv = WASD.CHOICE_GROUPS.invocations.options;
    ok(inv.length === 32 && inv.every((o) => !o.spell || WASD.spells.some((s) => s.name === o.spell)), `all 32 SRD invocations, every granted spell is in the spell list (${inv.length})`);
    ok(Object.values(WASD.LAND_SPELLS).every((t) => [3, 5, 7, 9].every((l) => t[l].length === 2 && t[l].every((n) => WASD.spells.some((s) => s.name === n)))), 'Circle of the Land: 7 lands, 2 spells at 3rd/5th/7th/9th, all in the spell list');
    ok(WASD.CHOICE_GROUPS.favoredTerrain.options.length === 7 && !WASD.CHOICE_GROUPS.favoredTerrain.options.some((o) => o.id === 'underdark'), 'SRD terrains: 7, no Underdark');

    // ---------- Warlock through Level Up (Human: Cha 16, +3) ----------
    WASD.addCharacter(make('Warlock', 'Human')); await tick();
    ok(!group(WASD.character, 'invocations'), 'Warlock 1: no invocations yet');
    await click('#level-up-btn'); await click('#hp-method-average');
    for (let i = 0; i < 4 && heading() !== 'Class choices'; i++) await click('#wizard-next');
    ok(heading() === 'Class choices' && /Eldritch Invocations: choose 2/.test(body()), 'Level 2: a Class choices step for 2 invocations');
    // The locked ones start folded under "Not available yet (N)"; opening it shows them, and it stays open after a pick.
    const fold = document.querySelector('details.choice-locked');
    ok(fold && !fold.open && /Not available yet \(\d+\)/.test(fold.querySelector('summary').textContent) && !$('#choice-invocations-thirsting-blade').checkVisibility(), 'locked options start folded: ' + (fold && fold.querySelector('summary').textContent));
    fold.querySelector('summary').click(); await tick();
    ok(document.querySelector('details.choice-locked').open && $('#choice-invocations-thirsting-blade').checkVisibility(), 'opening shows them');
    await click('#choice-invocations-agonizing-blast'); await click('#choice-invocations-agonizing-blast');
    ok(document.querySelector('details.choice-locked').open, 'still open after picking (the dialog redraws)');
    const dlg = $('#wizard-dialog'); const inner = dlg.querySelector('.modal__inner') || dlg;
    ok(inner.scrollWidth <= inner.clientWidth + 1 && dlg.scrollWidth <= dlg.clientWidth + 1, 'no sideways scrolling in the dialog: ' + inner.scrollWidth + '/' + inner.clientWidth);
    ok($('#choice-invocations-thirsting-blade').disabled && /Locked: needs warlock level 5/.test($('label[for="choice-invocations-thirsting-blade"]').textContent)
      && $('#choice-invocations-book-of-ancient-secrets').disabled && /Locked: needs Pact of the Tome/.test(body()) && !$('#choice-invocations-agonizing-blast').disabled,
      'prerequisites: Thirsting Blade needs level 5, Book of Ancient Secrets needs the Tome; Agonizing Blast open (knows eldritch blast)');
    // Locked options come last, under "Not available yet", dimmed and with the reason read with the box.
    const head = [...document.querySelectorAll('.choice-locked-head')].find((h) => /Not available yet/.test(h.textContent));
    const tb = $('#choice-invocations-thirsting-blade').closest('.choice');
    const ab = $('#choice-invocations-agonizing-blast').closest('.choice');
    ok(head && tb.classList.contains('choice--locked') && !ab.classList.contains('choice--locked')
      && (ab.compareDocumentPosition(head) & Node.DOCUMENT_POSITION_FOLLOWING) && (head.compareDocumentPosition(tb) & Node.DOCUMENT_POSITION_FOLLOWING)
      && /choice-invocations-thirsting-blade-why/.test($('#choice-invocations-thirsting-blade').getAttribute('aria-describedby')), 'locked ones come after the others, labelled and described: ' + (head && head.textContent));
    await click('#wizard-next');
    ok(/Choose 2 for Eldritch Invocations \(0 chosen\)/.test($('#wizard-error').textContent) && document.activeElement && document.activeElement.dataset.group === 'invocations', 'must choose both: ' + $('#wizard-error').textContent);
    $('#choice-invocations-agonizing-blast').focus(); await click('#choice-invocations-agonizing-blast');
    await click('#choice-invocations-armor-of-shadows');
    await click('#choice-invocations-devils-sight');
    ok(!$('#choice-invocations-devils-sight').checked && /You can choose 2/.test($('#wizard-live').textContent) && /2 of 2 chosen/.test(body()), 'never more than 2; told');
    await click('#wizard-next');
    for (let i = 0; i < 4 && heading() !== 'Review'; i++) await click('#wizard-next');
    ok(/Choices\s*Eldritch Invocations: Agonizing Blast, Armor of Shadows/.test(body()), 'review lists the choices');
    await click('#wizard-next'); await tick(150);
    let ch = WASD.character;
    ok(WASD.raw.choices.invocations.join() === 'agonizing-blast,armor-of-shadows' && ch.identity.level === 2, 'saved after Confirm');
    ok(spell(ch, 'Mage Armor') && spell(ch, 'Mage Armor').atWill && spell(ch, 'Mage Armor').source === 'Armor of Shadows', 'Armor of Shadows adds Mage Armor, at will');

    location.hash = '#/card/spellcasting'; await tick(150);
    ok(/At will, no slot/.test($('#view-card').textContent), 'Mage Armor tagged "At will, no slot"');
    const slotsBefore = JSON.stringify(ch.spellcasting.slots);
    await click('#cast-mage-armor');
    ok(/^Cast Mage Armor at will\./.test(status()) && JSON.stringify(WASD.character.spellcasting.slots) === slotsBefore, 'cast at will: no slot used: ' + status());
    // Eldritch Blast: attack 15 + 5 = 20; damage 1d10 + Charisma 3.
    await forceSeq([15], () => click('#cast-eldritch-blast'));
    ok(/Agonizing Blast: \+3 damage on each hit \(included\)/.test($('#view-card').textContent) && /1d10 force: rolled \d+, \+3 = \d+/.test($('#view-card').textContent), 'Agonizing Blast: 1d10 + 3: ' + status());

    // Level 3: Pact Boon (radios) unlocks the Book of Shadows cantrips in the same step.
    await levelUp(async () => {
      ok(/Pact Boon: choose 1/.test(body()) && $('#one-pactBoon-tome') && !/Book of Shadows cantrips/.test(body()), 'Level 3: Pact Boon radios');
      $('#one-pactBoon-tome').focus(); await click('#one-pactBoon-tome'); await tick(100);
      ok(/Book of Shadows cantrips: choose 3/.test(body()) && document.activeElement.id === 'one-pactBoon-tome', 'Tome: three cantrips from any class appear, focus kept');
      ok(!$('#choice-tomeCantrips-eldritch-blast'), 'cantrips already known are left out');
      for (const n of ['guidance', 'light', 'sacred-flame']) await click('#choice-tomeCantrips-' + n);
      return false;
    });
    ch = WASD.character;
    ok(ch.identity.level === 3 && WASD.raw.choices.pactBoon.join() === 'tome' && ['Guidance', 'Light', 'Sacred Flame'].every((n) => spell(ch, n) && spell(ch, n).source === 'Pact of the Tome')
      && ch.spellcasting.cantripsChosen === 2, 'Pact of the Tome: 3 cantrips, not counted (still 2 of 2 chosen)');

    // Features card: section and the Choose dialog.
    location.hash = '#/card/features'; await tick(150);
    const text = $('#view-card').textContent.replace(/\s+/g, ' ');
    ok(/Choices/.test(text) && /Pact Boon 1 of 1 chosen/.test(text) && /Eldritch Invocations 2 of 2 chosen/.test(text) && /Book of Shadows cantrips 3 of 3 chosen/.test(text), 'Features card lists each choice with a text status');
    $('#choose-invocations').focus(); await click('#choose-invocations');
    ok($('#wizard-dialog').open && heading() === 'Eldritch Invocations' && $('#choice-invocations-agonizing-blast').checked && !$('#choice-invocations-book-of-ancient-secrets').disabled, 'dialog: current picks checked; the Tome now allows Book of Ancient Secrets');
    await click('#choice-invocations-armor-of-shadows'); await click('#choice-invocations-devils-sight');
    await click('#wizard-next'); await tick(150);
    ok(/^Eldritch Invocations: Agonizing Blast, Devil’s Sight\. 2 of 2 chosen\.$/.test(status()) && document.activeElement.id === 'choose-invocations', 'saved and announced, focus back: ' + status());
    ok(!spell(WASD.character, 'Mage Armor'), 'Mage Armor goes with Armor of Shadows');
    await click('#choose-pactBoon'); await click('#one-pactBoon-blade'); await click('#wizard-next'); await tick(150);
    ok(!group(WASD.character, 'tomeCantrips') && !spell(WASD.character, 'Guidance') && WASD.raw.choices.tomeCantrips.length === 3, 'switching to the Blade: Tome cantrips stop counting (kept in the save)');

    // ---------- Derive-only checks ----------
    // Beguiling Influence; prerequisites are checked (Thirsting Blade at level 2 is ignored).
    ch = at(make('Warlock', 'Human'), 2, '', { invocations: ['beguiling-influence', 'thirsting-blade'] });
    ok(skill(ch, 'Persuasion').bonus === 5 && skill(ch, 'Deception').proficiency === 'proficient' && group(ch, 'invocations').picks.length === 1, 'Beguiling Influence: Persuasion +5 (Cha 3 + 2); Thirsting Blade ignored at level 2');
    // Bard 3, College of Lore (Human: Cha 16, Int 11). Lore skills, then Expertise.
    ch = at(make('Bard', 'Human'), 3, 'College of Lore', { loreSkills: ['Arcana', 'History', 'Nature', 'Medicine'], expertise: ['Arcana', 'Persuasion', 'Stealth'] });
    ok(group(ch, 'loreSkills').picks.length === 3 && skill(ch, 'History').bonus === 2 && skill(ch, 'Medicine').proficiency === 'none', 'Lore: 3 skills (a 4th is ignored); History +2');
    ok(skill(ch, 'Arcana').bonus === 4 && skill(ch, 'Persuasion').bonus === 7 && skill(ch, 'Stealth').proficiency === 'none', 'Expertise: Arcana 0 + 4 = +4, Persuasion 3 + 4 = +7; Stealth (not proficient) ignored');
    // Kira (Rogue) at 6: Expertise in Perception (Wis +1, proficiency +3): 1 + 6 = +7.
    const kira = JSON.parse(JSON.stringify(WASD.sampleCharacter));
    ch = at(kira, 6, null, { expertise: ['Perception'] });
    ok(skill(ch, 'Perception').bonus === 7 && group(ch, 'expertise').left === 1, 'Rogue 6: Perception +7, 1 left to choose');
    // Circle of the Land, forest. Druid 5: 4 circle spells, always prepared and not counted; bonus cantrip.
    ch = at(make('Druid', 'Human'), 5, 'Circle of the Land', { landCircle: ['forest'], druidCantrip: ['Shillelagh', 'Fire Bolt'] });
    ok(['Barkskin', 'Spider Climb', 'Call Lightning', 'Plant Growth'].every((n) => spell(ch, n) && spell(ch, n).always) && !spell(ch, 'Divination')
      && ch.spellcasting.preparedCount === ch.spellcasting.spells.filter((x) => !x.always && x.level > 0 && x.prepared).length, 'Forest at druid 5: Barkskin, Spider Climb, Call Lightning, Plant Growth (not Divination yet)');
    ok(spell(ch, 'Shillelagh') && spell(ch, 'Shillelagh').source === 'Bonus Cantrip' && !spell(ch, 'Fire Bolt'), 'Bonus Cantrip: a druid cantrip only');
    // High Elf: one wizard cantrip, with Intelligence even for a Fighter.
    ch = at(make('Fighter', 'Elf'), 1, '', { highElfCantrip: ['Fire Bolt'] });
    ok(spell(ch, 'Fire Bolt') && spell(ch, 'Fire Bolt').source === 'High Elf' && ch.spellcasting.ability === 'Intelligence' && !ch.spellcasting.classCasts, 'High Elf Fighter: Fire Bolt with Intelligence');
    ok(at(make('Fighter', 'Elf'), 1, '', { highElfCantrip: ['Cure Wounds'] }).spellcasting === null, 'a non-wizard spell is ignored');
    // Magical Secrets (Bard 10): count against spells known (14), so Change spells allows 12.
    ch = at(make('Bard', 'Human'), 10, 'College of Lore', { magicalSecrets: ['Fireball', 'Counterspell'] });
    ok(spell(ch, 'Fireball').counted && ch.spellcasting.countedGranted === 2 && ch.spellcasting.spellsKnown === 14 && WASD.spellPicker.rulesFor(ch, 'manage').spellMax === 12, 'Magical Secrets: Fireball, Counterspell count; 12 left for bard spells');
    // Metamagic: 2 at 3rd level, 3 at 10th.
    ch = at(make('Sorcerer', 'Human'), 3, null, { metamagic: ['quickened', 'twinned', 'subtle'] });
    ok(group(ch, 'metamagic').allowed === 2 && group(ch, 'metamagic').picks.map((p) => p.name).join() === 'Quickened Spell,Twinned Spell', 'Metamagic: 2 at 3rd level');
    ok(group(at(make('Sorcerer', 'Human'), 10, null, {}), 'metamagic').allowed === 3, 'Metamagic: 3 at 10th level');

    // ---------- New character: Ranger favored enemy and terrain, High Elf cantrip (optional) ----------
    location.hash = '#/'; await tick(150);
    await click('#new-character');
    const nm = $('#char-name-input'); nm.value = 'Ash'; nm.dispatchEvent(new Event('input', { bubbles: true }));
    await click('#wizard-next'); await click('#className-Ranger'); await click('#wizard-next');
    await click('#race-Elf');
    ok($('#one-highElfCantrip') && $('label[for="one-highElfCantrip"]').textContent === 'High Elf cantrip' && /choose it later/i.test(body()), 'Race step: High Elf cantrip, labelled, optional');
    await pickSel('#one-highElfCantrip', 'Minor Illusion');
    await click('#wizard-next');
    ok(heading() === 'Skills' && $('#one-favoredEnemy') && $('#one-favoredTerrain') && $('label[for="one-favoredEnemy"]').textContent === 'Favored Enemy', 'Skills step: favored enemy and terrain dropdowns');
    ok([...$('#one-favoredTerrain').options].length === 8, 'terrain: Choose later + 7 SRD terrains');
    await pickSel('#one-favoredEnemy', 'dragons'); await pickSel('#one-favoredTerrain', 'forest');
    await click('#classSkills-Athletics'); // the Elf already has Perception, so the Ranger picks a third skill
    await click('#wizard-next'); await click('#suggest-scores'); await click('#wizard-next');
    for (let i = 0; i < 4 && heading() !== 'Review'; i++) await click('#wizard-next');
    await click('#wizard-next'); await tick(200);
    ch = WASD.character;
    ok(ch.identity.name === 'Ash' && WASD.raw.choices.favoredEnemy.join() === 'dragons' && WASD.raw.choices.favoredTerrain.join() === 'forest' && spell(ch, 'Minor Illusion') && spell(ch, 'Minor Illusion').source === 'High Elf',
      'created with Dragons, Forest and Minor Illusion');
    // At 6th level a second favored enemy: the first one stays checked in the list.
    WASD.updateCharacter((r) => { r.identity.level = 6; });
    location.hash = '#/card/features'; await tick(150);
    ok(/Favored Enemy 1 left to choose/.test($('#view-card').textContent.replace(/\s+/g, ' ')) && /still open/.test($('#view-card').textContent), 'Ranger 6: 1 left to choose, a callout says choices are open');
    await click('#choose-favoredEnemy');
    ok($('#choice-favoredEnemy-dragons') && $('#choice-favoredEnemy-dragons').checked && /1 of 2 chosen/.test(body()), 'the first pick is kept when the choice grows to 2');
    await click('#choice-favoredEnemy-undead'); await click('#wizard-next'); await tick(150);
    ok(WASD.raw.choices.favoredEnemy.join() === 'dragons,undead', 'two favored enemies saved');
    await click('#choose-favoredEnemy'); await click('#wizard-cancel'); await tick(120);
    ok(/Favored Enemy not changed/.test(status()), 'Cancel changes nothing');

    // ---------- Languages, tools and the Acolyte background (SRD 5.1) ----------
    ok(WASD.LANGUAGES.standard.length === 8 && WASD.LANGUAGES.exotic.length === 8 && WASD.TOOLS.artisan.length === 17 && WASD.TOOLS.instruments.length === 10, 'SRD lists: 8 standard and 8 exotic languages, 17 artisan’s tools, 10 instruments');
    ch = at(make('Fighter', 'Human'), 1, '', {});
    ok(ch.languages.join() === 'Common' && group(ch, 'extraLanguage').left === 1 && ch.tools.length === 0, 'Human Fighter: Common, one extra language to choose, no tools');
    ch = at(make('Fighter', 'Human'), 1, '', { extraLanguage: ['Common'] });
    ok(group(ch, 'extraLanguage').picks.length === 0 && group(ch, 'extraLanguage').options.find((o) => o.id === 'Common').why === 'Already known', 'a language you know can’t be picked again');
    ch = at(make('Fighter', 'Human'), 1, '', { extraLanguage: ['Draconic'] });
    ok(ch.languages.join() === 'Common,Draconic', 'Human with Draconic: Common, Draconic');
    ch = at(make('Rogue', 'Dwarf'), 1, '', { dwarfTools: ['Smith’s tools'] });
    ok(ch.languages.join() === 'Common,Dwarvish,Thieves’ cant' && ch.tools.join() === 'Thieves’ tools,Smith’s tools', 'Hill Dwarf Rogue: Common, Dwarvish, Thieves’ cant; thieves’ tools and smith’s tools');
    ch = at(make('Druid', 'Gnome'), 1, '', {});
    ok(ch.languages.join() === 'Common,Gnomish,Druidic' && ch.tools.join() === 'Tinker’s tools,Herbalism kit', 'Rock Gnome Druid: Druidic; tinker’s tools and an herbalism kit');
    ok(group(at(make('Bard', 'Human'), 1, '', {}), 'bardInstruments').allowed === 3 && group(at(make('Monk', 'Human'), 1, '', {}), 'monkTool').options.length === 27, 'Bard: 3 instruments; Monk: one of 17 artisan’s tools or 10 instruments');
    // Acolyte: Insight and Religion, Shelter of the Faithful, two languages of your choice.
    const aco = make('Fighter', 'Human'); aco.identity.background = 'Acolyte';
    ch = at(aco, 1, '', { backgroundLanguages: ['Celestial', 'Elvish'] });
    ok(skill(ch, 'Insight').proficiency === 'proficient' && skill(ch, 'Religion').proficiency === 'proficient'
      && ch.features.some((x) => x.name === 'Shelter of the Faithful' && x.source === 'Acolyte background') && ch.languages.join() === 'Common,Celestial,Elvish',
      'Acolyte: Insight, Religion, Shelter of the Faithful, two languages');

    // New character: an Acolyte Cleric. The Cleric's usual Insight and Religion come from the background, so two others.
    location.hash = '#/'; await tick(150);
    await click('#new-character');
    const nm2 = $('#char-name-input'); nm2.value = 'Sera'; nm2.dispatchEvent(new Event('input', { bubbles: true }));
    await click('#wizard-next'); await click('#className-Cleric'); await click('#wizard-next');
    await click('#race-Human');
    ok($('#one-extraLanguage') && $('label[for="one-extraLanguage"]').textContent === 'Extra language', 'Human: the extra language on the Race step');
    await pickSel('#one-extraLanguage', 'Halfling');
    await click('#wizard-next');
    ok($('#background') && $('label[for="background"]').textContent === 'Background' && /2 of 2 chosen/.test(body()), 'Skills step: a labelled Background list; the Cleric’s usual 2 picks');
    $('#background').focus(); await pickSel('#background', 'Acolyte');
    ok(!$('#classSkills-Insight') && !$('#classSkills-Religion') && /background gives Insight and Religion/.test(body()) && /0 of 2 chosen/.test(body()) && document.activeElement.id === 'background',
      'Acolyte: Insight and Religion left out of the Cleric list, picks start again, focus kept');
    await click('#classSkills-History'); await click('#classSkills-Medicine');
    await click('#wizard-next'); await click('#suggest-scores'); await click('#wizard-next');
    for (let i = 0; i < 5 && heading() !== 'Review'; i++) await click('#wizard-next');
    await click('#wizard-next'); await tick(200);
    ch = WASD.character;
    ok(ch.identity.name === 'Sera' && ch.identity.background === 'Acolyte' && ['Insight', 'Religion', 'History', 'Medicine'].every((n) => skill(ch, n).proficiency !== 'none')
      && ch.languages.join() === 'Common,Halfling' && group(ch, 'backgroundLanguages').left === 2, 'created: Acolyte skills + History, Medicine; Common, Halfling; 2 background languages left');
    ok(['Holy symbol', 'Prayer book', 'Vestments', 'Common clothes'].every((n) => WASD.raw.equipment.items.some((i) => i.name === n))
      && WASD.raw.equipment.items.some((i) => i.name === 'Sticks of incense' && i.qty === 5 && i.consumable) && WASD.raw.equipment.coins.gp === 25, 'Acolyte gear and 15 gp (10 + 15 = 25)');
    location.hash = '#/card/identity'; await tick(150);
    ok(/Languages\s*Common, Halfling/.test($('#view-card').textContent) && /Tool proficiencies\s*None/.test($('#view-card').textContent), 'Identity card: languages and tools in words');
    // Edit details: roll traits from the Acolyte tables (dice 1, 2, 3, 4, 5).
    await click('#edit-details');
    await forceSeq([1, 2, 3, 4, 5], () => click('#roll-traits'));
    ok($('#detail-personality').value.startsWith('I idolize a particular hero of my faith') && /I can find common ground/.test($('#detail-personality').value)
      && $('#detail-ideal').value.startsWith('Change.') && $('#detail-bond').value.startsWith('Everything I do is for the common people') && $('#detail-flaw').value.startsWith('I am suspicious of strangers'),
      'traits rolled from the SRD tables');
    const bgIn = $('#detail-background'); bgIn.value = 'Sailor'; bgIn.dispatchEvent(new Event('input', { bubbles: true }));
    await click('#roll-traits');
    ok(/one from the list first, such as Acolyte/.test($('#wizard-live').textContent), 'a background typed as text: told it has no tables');
    await click('#wizard-cancel'); await tick(120);
    // A Bard picks three instruments on the Skills step (several picks: checkboxes).
    await click('#new-character');
    const nm3 = $('#char-name-input'); nm3.value = 'Lute'; nm3.dispatchEvent(new Event('input', { bubbles: true }));
    await click('#wizard-next'); await click('#className-Bard'); await click('#wizard-next'); await click('#race-Elf'); await click('#wizard-next');
    for (const n of ['Lute', 'Flute', 'Drum']) await click('#choice-bardInstruments-' + n);
    ok(/3 of 3 chosen/.test(body()) && $('#choice-bardInstruments-Lute').checked, 'Bard instruments: 3 of 3 chosen on the Skills step');
    await click('#wizard-cancel'); await tick(120);

    // ---------- The same skill or tool from two sources: choose another (SRD 5.1, Backgrounds). Made-up backgrounds. ----------
    const K = WASD.packs; const J = (x) => JSON.parse(JSON.stringify(x));
    const bgOf = (name, skills, tools) => ({ name, skills, tools, feature: { name: 'Known face', summary: 'People help you.' } });
    const checked = K.check(JSON.stringify({ format: 'heros-ledger-pack', version: 1, name: 'Overlaps', backgrounds: [bgOf('Burglar', ['Deception', 'Stealth'], ['Thieves’ tools']), bgOf('Lookout', ['Athletics', 'Perception'], ['Navigator’s tools']), bgOf('Quiet Life', ['History', 'Nature'], [])] }));
    ok(!checked.error, 'the made-up backgrounds pass the checks: ' + checked.error);
    K.change((p) => { p.length = 0; p.push({ on: true, ...J(checked.pack) }); }); await tick(100);
    const NONE = { classSkills: [], expertise: [] };
    let sh = WASD.rules.derive(make('Rogue', 'Human', { background: 'Burglar', ...NONE }));
    let g = group(sh, 'replaceTools');
    ok(g && g.allowed === 1 && g.left === 1 && /^Rogue and your Burglar background both give Thieves’ tools, so you choose another tool instead\.$/.test(g.def.summary) && !group(sh, 'replaceSkills'), 'Rogue + Burglar: one more tool to choose: ' + (g && g.def.summary));
    ok(g.options.find((o) => o.id === 'Thieves’ tools').why && !g.options.find((o) => o.id === 'Lute').why, 'any tool but the one you have');
    sh = WASD.rules.derive(make('Rogue', 'Human', { background: 'Burglar', ...NONE, 'one-replaceTools': 'Lute' }));
    ok(sh.tools.join() === 'Thieves’ tools,Lute' && group(sh, 'replaceTools').left === 0, 'the tool chosen is on the sheet: ' + sh.tools.join());
    sh = WASD.rules.derive(make('Fighter', 'Human', { background: 'Burglar', ...NONE }));
    ok(!group(sh, 'replaceTools') && !group(sh, 'replaceSkills'), 'nothing twice: nothing to choose');
    sh = WASD.rules.derive(make('Fighter', 'Elf', { background: 'Lookout', ...NONE }));
    g = group(sh, 'replaceSkills');
    ok(g && g.left === 1 && /both give Perception, so you choose another skill instead/.test(g.def.summary) && g.options.find((o) => o.id === 'Athletics').why && !g.options.find((o) => o.id === 'Arcana').why, 'Elf + Lookout: any other skill: ' + (g && g.def.summary));
    sh = WASD.rules.derive(make('Fighter', 'Elf', { background: 'Lookout', ...NONE, 'one-replaceSkills': 'Arcana' }));
    ok(skill(sh, 'Arcana').proficiency === 'proficient' && skill(sh, 'Perception').proficiency === 'proficient' && skill(sh, 'Athletics').proficiency === 'proficient' && group(sh, 'replaceSkills').left === 0, 'it counts, and nothing is lost');
    sh = WASD.rules.derive(make('Rogue', 'Elf', { background: 'Lookout', classSkills: ['Stealth'], expertise: ['Stealth', 'Arcana'], 'one-replaceSkills': 'Arcana' }));
    ok(skill(sh, 'Arcana').proficiency === 'expertise' && group(sh, 'replaceSkills').picks.length === 1, 'a Rogue can have Expertise in the replacement');
    // A background set later, when its skill was there already: offered, but not asked for.
    const later = make('Fighter', 'Human', { classSkills: ['Athletics', 'History'], expertise: [] });
    WASD.setBackground(later, 'Quiet Life');
    sh = WASD.rules.derive(later); g = group(sh, 'replaceSkills');
    ok(g && g.allowed === 1 && g.left === 0 && /You already had History .*Leave this open if you already have/.test(g.def.summary), 'a background set later: optional: ' + (g && g.def.summary));
    later.choices = { replaceSkills: ['Arcana'] };
    ok(skill(WASD.rules.derive(later), 'Arcana').proficiency === 'proficient', 'and it can be chosen');
    WASD.setBackground(later, 'Not chosen yet');
    ok(skill(WASD.rules.derive(later), 'Arcana').proficiency === 'none' && later.choices.replaceSkills[0] === 'Arcana', 'without the overlap the pick stops counting, but is kept');
    // Change skills doesn't save the background's skills as your own (that would look like an overlap).
    WASD.addCharacter(make('Fighter', 'Human', { background: 'Quiet Life', classSkills: ['Athletics', 'Survival'], expertise: [] })); location.hash = '#/card/skills'; await tick(150);
    await click('#change-skills'); await pickSel('#edit-skill-arcana', 'proficient'); await click('#wizard-next'); await tick(120);
    ok(Object.keys(WASD.raw.proficiencies.skills).sort().join() === 'Arcana,Athletics,Survival' && skill(WASD.character, 'History').proficiency === 'proficient' && !group(WASD.character, 'replaceSkills'), 'Change skills adds no overlap: ' + Object.keys(WASD.raw.proficiencies.skills).join());
    // The Features card asks for it, for characters made before this.
    WASD.addCharacter(make('Rogue', 'Elf', { background: 'Burglar', classSkills: ['Acrobatics', 'Insight', 'Investigation', 'Athletics'], expertise: [] })); location.hash = '#/card/features'; await tick(150);
    ok(/both give Thieves’ tools/.test($('#card-view-body').textContent) && $('#choose-replaceTools').textContent.trim() === 'Choose Replacement tool', 'an existing character: on the Features card');
    await click('#choose-replaceTools'); await click('#one-replaceTools-Lute'); await click('#wizard-next'); await tick(120);
    ok(/^Replacement tool: Lute\. 1 of 1 chosen\./.test(status()) && WASD.character.tools.includes('Lute') && document.activeElement.id === 'choose-replaceTools', 'chosen there: ' + status());
    // New character: asked on the Skills step, as soon as the background is chosen.
    location.hash = '#/'; await tick(120); await click('#new-character');
    const nm4 = $('#char-name-input'); nm4.value = 'Swap'; nm4.dispatchEvent(new Event('input', { bubbles: true }));
    await click('#wizard-next'); await click('#className-Rogue'); await click('#wizard-next'); await click('#race-Elf'); await click('#wizard-next');
    ok(!$('#one-replaceTools') && !$('#one-replaceSkills'), 'no background yet: nothing to replace');
    await pickSel('#background', 'Burglar');
    ok($('#one-replaceTools') && !$('#one-replaceSkills') && /both give Thieves’ tools/.test($('#one-replaceTools-hint').textContent), 'Burglar: a tool to replace');
    await pickSel('#background', 'Lookout');
    ok(!$('#one-replaceTools') && $('#one-replaceSkills') && $('label[for="one-replaceSkills"]').textContent === 'Replacement skill', 'Lookout: a skill to replace');
    await pickSel('#one-replaceSkills', 'Insight');
    ok(!$('#classSkills-Insight') && $('#expertise-Insight') && $('#one-replaceSkills').value === 'Insight', 'the replacement leaves the class list, and can get Expertise');
    for (let i = 0; i < 12 && $('#wizard-dialog').open; i++) {
      if (heading() === 'Skills') for (const n of ['Acrobatics', 'Investigation', 'Deception', 'Stealth', 'Persuasion']) { const b = $('#classSkills-' + n); if (b && !b.checked && document.querySelectorAll('[data-pick="classSkills"]:checked').length < 4) await click('#classSkills-' + n); }
      if ($('#use-suggested')) await click('#use-suggested');
      const sg = [...document.querySelectorAll('#wizard-body button')].find((b) => /^Use suggested scores/.test(b.textContent.trim())); if (sg) { sg.click(); await tick(); }
      for (const n of ['Stealth', 'Acrobatics']) { const b = $('#expertise-' + n); if (b && !b.checked && document.querySelectorAll('[data-pick="expertise"]:checked').length < 2) await click('#expertise-' + n); }
      await click('#wizard-next');
    }
    await tick(150);
    ok(!$('#wizard-dialog').open && WASD.raw.identity.name === 'Swap' && WASD.character.skills.filter((s) => s.proficiency !== 'none').length === 7 && group(WASD.character, 'replaceSkills').left === 0, 'made: 1 race + 1 other background + 1 replacement + 4 class skills = 7: ' + WASD.character.skills.filter((s) => s.proficiency !== 'none').map((s) => s.name).join());
    if ($('#wizard-dialog').open) { log('INFO ' + heading() + ' ' + $('#wizard-error').textContent); await click('#wizard-cancel'); }
    K.change((p) => { p.length = 0; }); await tick(100);
    WASD.resetCharacter(); WASD.hub.resetOrder(); location.hash = '#/'; await tick(150);
  } catch (e) { log('EXCEPTION', e.stack); }
  const pre = document.createElement('pre'); pre.id = 'test-out'; pre.textContent = out.join('\n'); document.body.appendChild(pre);
})();
