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
const heading = () => $('#wizard-heading').textContent.replace(/^Step \d+ of \d+: /, '');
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
    ok(inv.length === 27 && inv.every((o) => !o.spell || WASD.spells.some((s) => s.name === o.spell)), `27 SRD invocations to level 10, every granted spell is in the spell list (${inv.length})`);
    ok(Object.values(WASD.LAND_SPELLS).every((t) => [3, 5, 7, 9].every((l) => t[l].length === 2 && t[l].every((n) => WASD.spells.some((s) => s.name === n)))), 'Circle of the Land: 7 lands, 2 spells at 3rd/5th/7th/9th, all in the spell list');
    ok(WASD.CHOICE_GROUPS.favoredTerrain.options.length === 7 && !WASD.CHOICE_GROUPS.favoredTerrain.options.some((o) => o.id === 'underdark'), 'SRD terrains: 7, no Underdark');

    // ---------- Warlock through Level Up (Human: Cha 16, +3) ----------
    WASD.addCharacter(make('Warlock', 'Human')); await tick();
    ok(!group(WASD.character, 'invocations'), 'Warlock 1: no invocations yet');
    await click('#level-up-btn'); await click('#hp-method-average');
    for (let i = 0; i < 4 && heading() !== 'Class choices'; i++) await click('#wizard-next');
    ok(heading() === 'Class choices' && /Eldritch Invocations: choose 2/.test(body()), 'Level 2: a Class choices step for 2 invocations');
    ok($('#choice-invocations-thirsting-blade').disabled && /Needs warlock level 5/.test($('label[for="choice-invocations-thirsting-blade"]').textContent)
      && $('#choice-invocations-book-of-ancient-secrets').disabled && /Needs Pact of the Tome/.test(body()) && !$('#choice-invocations-agonizing-blast').disabled,
      'prerequisites: Thirsting Blade needs level 5, Book of Ancient Secrets needs the Tome; Agonizing Blast open (knows eldritch blast)');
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
    WASD.resetCharacter(); WASD.hub.resetOrder(); location.hash = '#/'; await tick(150);
  } catch (e) { log('EXCEPTION', e.stack); }
  const pre = document.createElement('pre'); pre.id = 'test-out'; pre.textContent = out.join('\n'); document.body.appendChild(pre);
})();
