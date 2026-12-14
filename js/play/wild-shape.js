/*
 * wild-shape.js: the Druid's Wild Shape (SRD 5.1), and reading the beasts in js/data/beasts.js.
 *
 * Use on the Wild Shape counter opens a dialog to choose a beast: the ones the druid level allows, or every beast in the
 * free rules when the DM or a subclass allows more. Taking a form spends a use and saves
 *   raw.combat.wildshape = { beast: 'Wolf', hp: 11 }
 * A druid subclass from a content pack can change the rules (its `wildShape`, js/packs/packs.js): a higher challenge, a bonus
 * action, spell slots that heal the form, and the elementals (js/data/elementals.js) for two uses.
 * raw.combat.beasts: the last forms taken, as buttons on the Combat card.
 *
 * js/core/rules.js then works the sheet out with the beast's numbers: Strength, Dexterity, Constitution, AC, hit points,
 * speeds, senses and attacks. Intelligence, Wisdom, Charisma, proficiencies and class features stay.
 *
 * The form has its own hit points. Damage past its last one carries over to the character, who is then back in normal
 * form (js/cards/combat.js changeHp). Falling unconscious or a long rest ends it too. The character's own hit points
 * wait in raw.combat.hp.
 */
(function (WASD) {
  'use strict';

  const { esc, signed, slug } = WASD;
  const num = (text) => Number(String(text).replace('−', '-'));
  const crNumber = (cr) => (cr.includes('/') ? 1 / Number(cr.split('/')[1]) : Number(cr));
  const ABILITY = { str: 'Str', dex: 'Dex', con: 'Con', int: 'Int', wis: 'Wis', cha: 'Cha' };

  // ---------- Reading a stat block ----------

  /** "40 ft., climb 30 ft." -> { walk: 40, other: [{ kind: 'climb', feet: 30 }] } */
  function speedsOf(text) {
    const out = { walk: 0, other: [] };
    text.split(', ').forEach((part) => {
      const m = /^(?:([a-z]+) )?(\d+) ft\.(?: \(hover\))?$/.exec(part);
      if (!m) return;
      if (m[1]) out.other.push({ kind: m[1], feet: Number(m[2]) }); else out.walk = Number(m[2]);
    });
    return out;
  }

  /** "1d8 + 4" -> { dice: '1d8', bonus: 4 } */
  const diceOf = (text) => { const m = /^(\d+d\d+)(?: ([+−]) (\d+))?$/.exec(text); return { dice: m[1], bonus: m[3] ? num(`${m[2]}${m[3]}`) : 0 }; };

  /**
   * The attacks of a beast, as the Combat card rolls them. What the text adds with a saving throw (poison) or after a
   * charge is a row of its own without a roll to hit, like Sneak Attack. Multiattack and other actions stay text.
   */
  function attacksOf(b) {
    const rows = [];
    b.actions.forEach((a) => {
      const m = /^(Melee|Ranged) Weapon Attack: ([+−]\d+) to hit, (.+?)\. Hit: (.+)$/.exec(a.text);
      if (!m) return;
      const damage = [];
      let rest = m[4];
      for (;;) {
        const d = /^(?: plus )?(?:\d+ \((\d+d\d+(?: [+−] \d+)?)\)|(\d+)) ([a-z]+) damage/.exec(rest);
        if (!d) break;
        damage.push(d[1] ? { ...diceOf(d[1]), type: d[3] } : { dice: '', bonus: Number(d[2]), type: d[3] });
        rest = rest.slice(d[0].length);
      }
      rest = rest.replace(/^[,.]?\s*(?:and )?/, '');
      const name = a.name.replace(/ \(.*\)$/, '');
      const id = `beast-${slug(name)}`;
      rows.push({ id, name: a.name, toHit: num(m[2]), melee: m[1] === 'Melee', range: m[3], note: rest.replace(/\.$/, ''), damage });
      const save = /DC (\d+) (\w+) saving throw(?:, taking| or take) \d+ \((\d+d\d+)\) ([a-z]+) damage( on a failed save, or half as much)?/.exec(a.text);
      if (save) {
        rows.push({ id: `${id}-${save[4]}`, name: `${name}: ${save[4]}`, toHit: null, noCrit: true, effects: null, range: '',
          note: `After a hit: DC ${save[1]} ${save[2]} save, ${save[5] ? 'half damage' : 'no damage'} on a success`, damage: [{ dice: save[3], bonus: 0, type: save[4] }] });
      }
    });
    b.traits.forEach((t) => {
      const m = /takes an extra \d+ \((\d+d\d+)\)(?: ([a-z]+))? damage/.exec(t.text);
      if (m) rows.push({ id: `beast-${slug(t.name)}`, name: t.name, toHit: null, effects: null, range: '', note: 'Extra damage. See the trait for when', damage: [{ dice: m[1], bonus: 0, type: m[2] || 'same type as the attack' }] });
    });
    return rows;
  }

  let byName = null;
  const beast = (name) => {
    if (!byName) byName = new Map([...WASD.BEASTS, ...WASD.ELEMENTALS].map((b) => [b.name, b]));
    return byName.get(name) || null;
  };

  /** What js/core/rules.js needs of a beast: its stat block, speeds, attacks and proficiency bonus. Also for a pack feat's form (js/play/transform.js). */
  const numbersOf = (b) => ({ beast: b, speeds: speedsOf(b.speed), attacks: attacksOf(b), pb: crNumber(b.cr) >= 5 ? 3 : 2 });

  const druidLevel = (raw) => (WASD.classesOf(raw).find((c) => c.name === 'Druid') || { level: 0 }).level;

  /**
   * The form a saved character is in, or null: { name, beast, hp, speeds, attacks, pb (the beast's proficiency bonus),
   * hours, canCast (Beast Spells, Druid 18) }.
   */
  function formOf(raw) {
    const w = raw.combat && raw.combat.wildshape;
    const b = w && typeof w.beast === 'string' ? beast(w.beast) : null;
    const level = b ? druidLevel(raw) : 0;
    if (!b || level < 2) return null;
    const hp = Number.isInteger(w.hp) && w.hp > 0 ? Math.min(b.hp, w.hp) : b.hp;
    return { name: b.name, hp, ...numbersOf(b), hours: Math.floor(level / 2), canCast: level >= 18 };
  }

  /** What the druid's subclass changes: { cr (the highest challenge now), bonusAction, heal, elementals (true: from now) }. */
  function rulesOf(raw) {
    const c = WASD.classesOf(raw).find((x) => x.name === 'Druid');
    const w = (c && (WASD.subclassOf('Druid', c.subclass) || {}).wildShape) || {};
    return { cr: Math.max(0, ...Object.keys(w.cr || {}).filter((l) => c.level >= Number(l)).map((l) => w.cr[l])), bonusAction: !!w.bonusAction, heal: w.heal || '', elementals: !!w.elementals && c.level >= w.elementals };
  }
  /**
   * The Beast Shapes table: challenge 1/4 without swimming or flying, 1/2 without flying from 4th level, 1 from 8th.
   * cr: the subclass's highest challenge, if it has one; the limits on swimming and flying stay.
   */
  function allowed(b, level, cr) {
    const kinds = speedsOf(b.speed).other.map((x) => x.kind);
    const most = Math.max(cr || 0, level >= 8 ? 1 : level >= 4 ? 0.5 : 0.25);
    return crNumber(b.cr) <= most && (level >= 8 || !kinds.includes('fly')) && (level >= 4 || !kinds.includes('swim'));
  }
  const limitText = (level, cr) => `challenge ${cr || (level >= 8 ? '1' : level >= 4 ? '1/2' : '1/4')} or lower${level >= 8 ? '' : level >= 4 ? ', no flying speed' : ', no flying or swimming speed'}`;
  const hoursText = (level) => { const n = Math.floor(level / 2); return `${n} ${n === 1 ? 'hour' : 'hours'}`; };

  // ---------- Showing a stat block ----------

  const scoresText = (b) => Object.keys(b.scores).map((k) => `${ABILITY[k]} ${b.scores[k]} (${signed(WASD.rules.abilityMod(b.scores[k]))})`).join(', ');
  const skillsText = (b) => Object.keys(b.skills).map((n) => `${n} ${signed(b.skills[n])}`).join(', ');
  const defenses = (b) => [['Damage Vulnerabilities', b.vulnerable], ['Damage Resistances', b.resist], ['Damage Immunities', b.immune], ['Condition Immunities', b.immuneTo]];
  const factRows = (pairs) => `<dl class="spell-facts">${pairs.filter(([, v]) => v).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
  const texts = (list) => list.map((x) => `<p><strong>${esc(x.name)}.</strong> ${esc(x.text)}</p>`).join('');
  /** The whole stat block, word for word (the Library and the dialog). tag: the heading of "Actions". */
  function statBlock(b, tag) {
    return `<div data-keep-words>
      <p class="muted">${esc(`${b.size} ${b.kind || 'beast'}, ${b.alignment || 'unaligned'}. Challenge ${b.cr}`)}</p>
      ${factRows([['Armor Class', `${b.ac}${b.armor ? ` (${b.armor})` : ''}`], ['Hit Points', `${b.hp} (${b.hitDice})`], ['Speed', b.speed], ['Skills', skillsText(b)], ...defenses(b), ['Senses', b.senses], ['Languages', b.languages === '—' ? '' : b.languages]])}
      <p><strong>Abilities:</strong> ${esc(scoresText(b))}</p>
      ${texts(b.traits)}
      ${b.actions.length ? `<${tag}>Actions</${tag}>${texts(b.actions)}` : ''}
      ${b.about ? `<p>${esc(b.about)}</p>` : ''}
    </div>`;
  }

  // ---------- Taking a form ----------

  const aOr = (name) => `${/^[AEIOU]/.test(name) ? 'an' : 'a'} ${name.toLowerCase()}`;
  let lastBeast = ''; // chosen first in the dialog next time
  document.addEventListener('wasd:character-replaced', () => { lastBeast = ''; });

  const CRS = ['0', '1/8', '1/4', '1/2', '1', '2', '3', '4', '5', '6', '7', '8'];
  function choose(el, level) {
    const rules = rulesOf(WASD.raw);
    const extra = rules.elementals ? WASD.ELEMENTALS : [];
    const beasts = (f) => WASD.BEASTS.filter((b) => f.beastPool === 'all' || allowed(b, level, rules.cr));
    const pool = (f) => [...beasts(f), ...extra];
    const picked = (f) => { const list = pool(f); return list.find((b) => b.name === f.beastName) || null; };
    const brief = (b) => `${b.name}: AC ${b.ac}, ${b.hp} hit points, speed ${b.speed} ${attacksOf(b).filter((a) => a.toHit !== null).map((a) => `${a.name} ${signed(a.toHit)}`).join(', ')}`;
    WASD.wizard.open({
      title: 'Wild Shape',
      finishLabel: 'Take this form',
      opener: el,
      initial: { beastName: allowedName(lastBeast, level, rules), beastPool: 'level' },
      steps: [{
        title: 'Choose a beast',
        rerenderOnChange: (field) => {
          if (field.id === 'beast-name') { const b = beast(field.value); if (b) WASD.wizard.say(brief(b)); }
          return true;
        },
        render: ({ fields: f }) => {
          const list = pool(f);
          const b = picked(f);
          const groups = CRS.map((cr) => [cr, list.filter((x) => x.cr === cr && !x.kind)]).filter(([, l]) => l.length);
          return `
            <p>Choose a beast your character has seen before. It is ${rules.bonusAction ? 'a bonus action' : 'an action'}, and the form lasts up to ${hoursText(level)}.</p>
            <div class="field">
              <label for="beast-name">Beast</label>
              <select class="input" id="beast-name" name="beastName" aria-describedby="beast-name-hint">
                <option value="">Choose a beast</option>
                ${groups.map(([cr, l]) => `<optgroup label="Challenge ${cr}">${l.map((x) => `<option value="${esc(x.name)}"${b && b.name === x.name ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</optgroup>`).join('')}
                ${extra.length ? `<optgroup label="Elementals (2 uses of Wild Shape)">${extra.map((x) => `<option value="${esc(x.name)}"${b === x ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</optgroup>` : ''}
              </select>
              <p class="hint" id="beast-name-hint">${beasts(f).length} beasts${extra.length ? ' and 4 elementals' : ''} from the free rules${f.beastPool === 'all' ? '' : `: ${limitText(level, rules.cr)} (Druid ${level})`}. Its numbers are shown below once you choose.</p>
            </div>
            <div class="field">
              <label for="beast-pool">Beasts in the list</label>
              <select class="input" id="beast-pool" name="beastPool">
                <option value="level"${f.beastPool === 'all' ? '' : ' selected'}>The ones your druid level allows</option>
                <option value="all"${f.beastPool === 'all' ? ' selected' : ''}>Every beast (if your DM or subclass allows more)</option>
              </select>
            </div>
            ${b ? `<h3>${esc(b.name)}</h3>${statBlock(b, 'h4')}` : ''}`;
        },
        validate: ({ fields: f }) => (!picked(f) ? { message: 'Choose a beast.', field: 'beast-name' } : lacking(picked(f)) ? { message: lacking(picked(f)), field: 'beast-name' } : null),
      }],
      onFinish: ({ fields: f }) => { start(f.beastName); toForm(); },
      onCancel() { WASD.announce('Wild Shape cancelled. Nothing was spent.'); },
    });
  }
  const allowedName = (name, level, rules) => { const b = beast(name); return b && (b.kind ? rules.elementals : allowed(b, level, rules.cr)) ? name : ''; };

  const costOf = (b) => (b.kind === 'elemental' ? 2 : 1);
  /** Why there aren't enough uses for a form, or ''. */
  const lacking = (b) => { const r = resource(); return r && !r.unlimited && r.left < costOf(b) ? `${b.name} takes ${costOf(b)} ${costOf(b) === 1 ? 'use' : 'uses'} of Wild Shape: ${r.left} of ${r.max} left.` : ''; };
  const resource = () => WASD.character.combat.resources.find((r) => r.id === 'wildshape');
  /** When the button that was pressed is gone, the focus goes to Turn back. */
  function toForm() {
    const a = document.activeElement;
    const back = document.getElementById('wild-back');
    if (back && (!a || a === document.body || a.tagName === 'H1')) back.focus();
  }
  /** The last forms taken, newest first. */
  const recent = (raw) => (Array.isArray(raw.combat.beasts) ? raw.combat.beasts : []).filter((n, i, all) => typeof n === 'string' && beast(n) && all.indexOf(n) === i).slice(0, 4);
  function start(name) {
    const b = beast(name);
    const r = resource();
    if (!b || !r || WASD.character.combat.wildshape) return;
    if (lacking(b)) { WASD.announce(lacking(b)); return; }
    lastBeast = name;
    WASD.combat.remember(`Wild Shape (${name})`).uses = r.used;
    WASD.updateCharacter((raw) => {
      if (!r.unlimited) WASD.combat.setUsed(raw, 'wildshape', r.used + costOf(b));
      raw.combat.wildshape = { beast: name, hp: b.hp };
      raw.combat.beasts = [name, ...recent(raw).filter((x) => x !== name)].slice(0, 4);
      delete raw.combat.form; // a feat's form (js/play/transform.js) and Wild Shape don't go together
    });
    const c = WASD.character.combat;
    const left = resource();
    WASD.announce(`${WASD.character.identity.name} takes the form of ${aOr(name)}. AC ${c.armorClass}, HP ${c.hp.current} of ${c.hp.max}, speed ${c.speed} feet. The attacks are the beast’s now.${left.unlimited ? '' : ` Wild Shape: ${left.left} of ${left.max} left.`}`);
  }

  /** Back to normal form, with the hit points from before. why: said first ("The wolf form ends: unconscious."). */
  function end(why) {
    const form = WASD.character.combat.wildshape;
    if (!form) return;
    WASD.combat.remember(`turning back from ${form.name}`);
    WASD.updateCharacter((raw) => { delete raw.combat.wildshape; });
    const { hp } = WASD.character.combat;
    WASD.announce(`${why ? `${why} ` : ''}${WASD.character.identity.name} is back in normal form. HP ${hp.current} of ${hp.max}.`);
    // The Turn back button in the form's own box is gone.
    if (document.activeElement === document.body || !document.activeElement || /^H1$/.test(document.activeElement.tagName)) {
      const next = document.getElementById('wild-choose') || document.getElementById('res-use-wildshape');
      if (next) next.focus();
    }
  }
  WASD.actions['wild-back'] = () => end();
  WASD.actions['wild-choose'] = (el) => choose(el, druidLevel(WASD.raw));
  WASD.actions['wild-take'] = (el) => {
    start(el.dataset.beast);
    toForm();
  };
  /** A subclass's healing: a spell slot for hit points of the form, so many dice for each level of the slot. */
  WASD.actions['wild-heal'] = (el) => {
    const { heal } = rulesOf(WASD.raw);
    const slot = slotsLeft(WASD.character).find((s) => String(s.key) === el.dataset.slot);
    const { hp, wildshape } = WASD.character.combat;
    if (!heal || !slot || !wildshape) return;
    if (hp.current >= hp.max) { WASD.announce(`The form is at full hit points: ${hp.current} of ${hp.max}. Nothing was spent.`); return; }
    const [count, sides] = heal.split('d').map(Number);
    const rolls = WASD.dice.roll(count * slot.level, sides);
    const total = rolls.reduce((a, n) => a + n, 0);
    const got = WASD.combat.healSelf(total, 'the spell slot in Wild Shape');
    WASD.updateCharacter((raw) => { WASD.spellSlots.rawSlot(raw, slot.key).used = slot.used + 1; });
    const now = WASD.character.combat.hp;
    WASD.combat.showRoll({ title: 'Wild Shape: a spell slot for hit points', lines: [`${count * slot.level}d${sides}: rolled ${rolls.join(', ')}`], total: `${total} hit points`, note: `Spent a level ${slot.level} slot: ${slot.total - slot.used - 1} of ${slot.total} left.` },
      `Regained ${got} hit points. HP ${now.current} of ${now.max}. Level ${slot.level} slots: ${slot.total - slot.used - 1} of ${slot.total} left.`);
    toForm();
  };
  const slotsLeft = (ch) => ((ch.spellcasting && ch.spellcasting.slots) || []).filter((s) => s.total > s.used);

  /** On the Combat card of a druid in normal form: the last beasts as buttons, and the dialog. */
  function readyHTML(ch, h) {
    const level = druidLevel(WASD.raw);
    const r = ch.combat.resources.find((x) => x.id === 'wildshape');
    if (ch.combat.wildshape || level < 2 || !r) return '';
    const rules = rulesOf(WASD.raw);
    const none = !r.unlimited && !r.left;
    const last = recent(WASD.raw).map(beast).filter((b) => !b.kind || rules.elementals);
    return `
      <section class="callout wild-form" aria-labelledby="wild-form-title">
        <${h} id="wild-form-title">Wild Shape: normal form</${h}>
        <div class="button-row" role="group" aria-label="Wild Shape">
          <button type="button" class="btn btn--small" id="wild-choose" data-action="wild-choose" aria-haspopup="dialog"${none ? ' aria-disabled="true"' : ''}>Choose a beast</button>
          ${last.map((b) => `<button type="button" class="btn btn--small" id="wild-take-${slug(b.name)}" data-action="wild-take" data-beast="${esc(b.name)}"${lacking(b) ? ' aria-disabled="true"' : ''}>${esc(b.name)}${costOf(b) > 1 ? ' (2 uses)' : ''}</button>`).join('')}
        </div>
        <p class="hint">${esc(`${r.unlimited ? 'Unlimited uses' : `${r.left} of ${r.max} uses left`}. ${rules.bonusAction ? 'Bonus action' : 'Action'}: a beast of ${limitText(level, rules.cr)}${rules.elementals ? ', or an elemental for 2 uses' : ''}, for up to ${hoursText(level)}.`)}</p>
      </section>`;
  }

  /** On the Combat card: the form, what it can do besides its attacks, and the way back. */
  function formHTML(ch, h) {
    const form = ch.combat.wildshape;
    if (!form) return readyHTML(ch, h);
    const b = form.beast;
    const { heal } = rulesOf(WASD.raw);
    const slots = heal ? slotsLeft(ch) : [];
    const hard = defenses(b).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}.`).join(' ');
    const { own } = ch.combat.hp;
    const lower = esc(b.name.toLowerCase());
    const more = [...b.traits, ...b.actions.filter((a) => !/Weapon Attack:/.test(a.text))];
    return `
      <section class="callout wild-form" aria-labelledby="wild-form-title">
        <${h} id="wild-form-title">Wild Shape: ${esc(b.name)}</${h}>
        <p>The numbers on the sheet are the ${lower}’s now, with your own Intelligence, Wisdom and Charisma, proficiencies and class features.
          Your own hit points: <strong>${own.current} of ${own.max}</strong>. Damage past the form’s last hit point carries over to them.</p>
        <p class="muted">${esc(`${b.size}. Senses: ${b.senses}. Lasts up to ${form.hours} ${form.hours === 1 ? 'hour' : 'hours'}.${hard ? ` ${hard}` : ''}`)}</p>
        ${more.length ? `<ul class="plain-list companion__traits" data-keep-words>${more.map((t) => `<li><strong>${esc(t.name)}.</strong> ${esc(t.text)}</li>`).join('')}</ul>` : ''}
        <p class="hint">${form.canCast ? 'Beast Spells: you can cast druid spells that need no material components.' : 'You can’t cast spells, but you keep concentrating on one you already cast.'}
          Your equipment merges into the form and does nothing; if your DM lets you wear something, add it yourself.</p>
        ${heal ? `<p id="wild-heal-hint">Bonus action: spend a spell slot to regain ${heal} hit points for each level of the slot.${slots.length ? '' : ' No spell slots left.'}</p>
        ${slots.length ? `<div class="button-row" role="group" aria-labelledby="wild-heal-hint">${slots.map((s) => { const [n, d] = heal.split('d').map(Number); return `<button type="button" class="btn btn--small" id="wild-heal-${s.key}" data-action="wild-heal" data-slot="${s.key}">Level ${s.level}${s.pact ? ' pact' : ''} slot: ${n * s.level}d${d}</button>`; }).join('')}</div>` : ''}` : ''}
        <div class="button-row"><button type="button" class="btn btn--small" id="wild-back" data-action="wild-back">Turn back<span class="visually-hidden"> to normal form</span></button></div>
      </section>`;
  }

  WASD.wildShape = { rulesOf, beast, numbersOf, formOf, allowed, limitText, hoursText, attacksOf, speedsOf, statBlock, choose, start, end, formHTML };
})(window.WASD);
