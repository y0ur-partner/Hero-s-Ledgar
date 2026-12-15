/*
 * attacks.js: part of the sheet (js/core/rules.js): the rows of the Combat card's attacks. Weapons (finesse, versatile,
 * two-weapon fighting, ammunition, fighting styles, Martial Arts), unarmed strikes, the breath weapon, Sneak Attack, a pack
 * class's attack rows and extra damage, and Wild Shape's and a feat's form's attacks.
 *   attacksOf({ raw, classes, level, mods, pb, b, items, equipped, featOnce, raceDef, choices, form, shift, packPowers,
 *     sources, active, sacred, rageDamage, armorKind, shieldOn, classLevel, classWith, hasStyle, knowsWeapon, ownBonus, powerOn })
 *   sources: what changes d20 rolls now; active: what is going on (Sacred Weapon is added to it); sacred: the attack id
 *   Sacred Weapon is on; form: Wild Shape's beast; shift: a feat's form; the rest are the sheet's own questions
 *   (classLevel(name), classWith(key), hasStyle(name), knowsWeapon(w, name), ownBonus(itemId), powerOn(c, name)).
 */
(function (WASD) {
  'use strict';

  const { ABILITIES, abilityMod, isReplaced, started, rollEffects } = WASD.rulesParts;

  /** Which consumable a weapon with the ammunition property fires, by name (SRD 5.1 Adventuring Gear: arrows, blowgun
   *  needles, crossbow bolts, sling bullets). Crossbow before bow. */
  const AMMO_WORDS = [[/crossbow/, /bolt/], [/blowgun/, /needle/], [/sling/, /bullet/], [/bow/, /arrow/]];

  /** Dragonborn breath weapon dice by level (2d6, 3d6 at 6th, 4d6 at 11th, 5d6 at 16th). */
  const breathDice = (level) => `${level >= 16 ? 5 : level >= 11 ? 4 : level >= 6 ? 3 : 2}d6`;

  function attacksOf({ raw, classes, level, mods, pb, b, items, equipped, featOnce, raceDef, choices, form, shift, packPowers,
    sources, active, sacred, rageDamage, armorKind, shieldOn, classLevel, classWith, hasStyle, knowsWeapon, ownBonus, powerOn }) {
    // Extra weapon dice on a melee critical hit: Brutal Critical (Barbarian), Savage Attacks (Half-Orc).
    const atStep = (steps, lv) => steps.reduce((n, [l, v]) => (lv >= l ? v : n), 0);
    const critDice = [...classes.map((c) => ({ rule: c.cd && c.cd.critDice, lv: c.level })), { rule: raceDef && raceDef.critDice, lv: level }].filter((x) => x.rule)
      .map((x) => ({ name: x.rule.name, dice: atStep(x.rule.steps, x.lv) })).filter((x) => x.dice > 0);
    const critExtra = critDice.reduce((n, x) => n + x.dice, 0);
    /** Rage damage, Sacred Weapon and extra critical dice for one weapon attack. */
    const boosts = (id, strength, melee) => {
      const holy = sacred === id ? Math.max(1, mods.cha) : 0;
      const rage = melee && strength ? rageDamage : 0;
      return { hit: holy, damage: rage, part: melee && critExtra ? { critExtra } : {}, critFrom: melee ? critDice : [],
        notes: [rage && `Rage +${rage} damage`, holy && `Sacred Weapon +${holy} to hit`].filter(Boolean) };
    };
    // A power that makes your weapons, natural weapons (a form's, a beast's) and unarmed strikes better (weapon): not on top of a magic weapon's own bonus, the
    // higher of the two counts.
    const imbue = packPowers.filter((q) => q.on && !q.blocked.length && q.weapon).sort((x, y) => y.weapon - x.weapon)[0];
    const imbued = (own, notes) => {
      if (!imbue || imbue.weapon <= Math.max(own.toHit, own.damage)) return own;
      notes.push(`${imbue.name} +${imbue.weapon} to hit and damage`);
      return { ...own, toHit: imbue.weapon, damage: imbue.weapon };
    };
    const NO_BONUS = { toHit: 0, damage: 0, extra: [] };

    // Weapons: properties from the SRD table (js/data/equipment.js) when the weapon is known.
    const improvedSmite = (classWith('meleeDamage') || { cd: {} }).cd.meleeDamage || null;
    const weaponOf = (x) => {
      const item = x.kind === 'weapon' ? x : items.find((i) => i.id === x.itemId);
      if (item && item.stats) return { id: item.id, ...item.stats };
      return WASD.weaponData ? WASD.weaponData(x.srd || x.weapon, x.itemId || x.id, x.name) : null;
    };
    const equippedWeapons = equipped.filter((i) => i.kind === 'weapon');
    const lightMelee = equippedWeapons.map(weaponOf).filter((w) => w && w.kind === 'melee' && w.props.includes('light'));
    const twoWeapons = lightMelee.length >= 2; // Two-weapon fighting: a bonus-action attack with the other light weapon
    /** Finesse uses the better of Strength and Dexterity. */
    const usedAbility = (ability) => (ability === 'finesse' ? (mods.dex > mods.str ? 'dex' : 'str') : ability);
    const attackEffects = (ability, melee) => rollEffects(sources, 'attack', usedAbility(ability), melee);
    /**
     * Ammunition (SRD 5.1): each attack with the weapon uses one piece, and you need some to attack. It is counted from a
     * consumable item: the one the player chose for this attack (a.ammo: an item id, or 'none' for not counted), or
     * else one named for the weapon (arrows for a bow, bolts for a crossbow). null: nothing to count it from.
     * -> { id ('' = not counted), name, qty, spent (used since the last recovery), options: every consumable }
     */
    const stock = items.filter((i) => i.consumable);
    function ammoOf(a, w) {
      if (!w.props.includes('ammunition') || !stock.length) return null;
      const named = `${w.id || ''} ${w.name || ''} ${a.name}`.toLowerCase();
      const word = (AMMO_WORDS.find(([weapon]) => weapon.test(named)) || [])[1];
      const pick = a.ammo === 'none' ? null : stock.find((i) => i.id === a.ammo) || (word && stock.find((i) => word.test(i.name.toLowerCase())));
      const count = (i) => Math.max(0, Number(i.qty) || 0);
      return { id: pick ? pick.id : '', name: pick ? pick.name : '', qty: pick ? count(pick) : 0, spent: pick ? Math.max(0, Math.floor(Number(pick.spent) || 0)) : 0,
        options: stock.map((i) => ({ id: i.id, name: i.name, qty: count(i) })) };
    }
    // Feats that trade to hit for damage: [{ weapons: 'heavy' | 'ranged', hit: -5, damage: 10, from: feat name }].
    const powerRules = featOnce.filter((d) => d.powerAttack).map((d) => ({ ...d.powerAttack, from: d.name }));
    // A pack class or subclass rule (magicWeapons: { ability, level }): that ability for attacks and damage with magic weapons,
    // when it is better. A weapon item is magic when it has bonuses, extra damage, attunement, charges or a description.
    const magicRule = classes.map((c) => [c.cd && c.cd.magicWeapons, c.sub && c.sub.magicWeapons].find((r) => started(c, r))).filter(Boolean)
      .sort((x, y) => mods[y.ability] - mods[x.ability])[0];
    const isMagic = (itemId) => {
      const i = items.find((x) => x.id === itemId);
      return !!i && ((i.modifiers || []).length > 0 || (i.extra || []).length > 0 || !!i.attunement || !!i.charges || !!i.text);
    };
    /** { mod, ability } with a magic weapon's ability rule, when it beats the usual one. */
    const magicAbility = (itemId, mod, ability) => (magicRule && isMagic(itemId) && mods[magicRule.ability] > mod ? { mod: mods[magicRule.ability], ability: magicRule.ability } : { mod, ability });
    const abilityWord = (k) => ABILITIES.find((x) => x.key === k).name;
    /** The Monk's Martial Arts die, by monk level. */
    const martialDie = (lv) => (lv >= 17 ? 'd10' : lv >= 11 ? 'd8' : lv >= 5 ? 'd6' : 'd4');

    // Martial Arts only works without armor and without a shield.
    const noMartialArts = [armorKind !== 'none' && 'in armor', shieldOn && 'with a shield'].filter(Boolean).join(' or ');

    // Monk weapons: shortswords, and simple melee weapons without the two-handed or heavy property.
    const monkWeapon = (w) => w.kind === 'melee' && (w.id === 'shortsword' || (w.cat === 'simple' && !w.props.includes('two-handed') && !w.props.includes('heavy')));
    const average = (dice) => { const [, n, faces] = /^(\d+)d(\d+)$/.exec(dice) || []; return n ? (n * (Number(faces) + 1)) / 2 : Infinity; };
    function weaponRows(a, w) {
      // Martial Arts with a monk weapon: Dexterity if it is better (like finesse), and the Martial Arts die when it is
      // higher than the weapon's own.
      const monk = !noMartialArts && monkWeapon(w) ? classLevel('Monk') : 0;
      const monkDice = (dice) => (monk && average(`1${martialDie(monk)}`) > average(dice) ? `1${martialDie(monk)}` : dice);
      const finesse = w.props.includes('finesse') || monk > 0;
      const usual = finesse ? 'finesse' : w.kind === 'ranged' ? 'dex' : 'str';
      const { mod, ability } = magicAbility(a.itemId, finesse ? Math.max(mods.str, mods.dex) : w.kind === 'ranged' ? mods.dex : mods.str, usual);
      const effects = attackEffects(ability, w.kind === 'melee');
      const boost = boosts(a.id, usedAbility(ability) === 'str', w.kind === 'melee');
      // Small creatures have disadvantage with heavy weapons, whatever else is going on.
      const always = w.props.includes('heavy') && raceDef && raceDef.small ? 'a heavy weapon (Small creature)' : '';
      const prof = a.proficient !== false && knowsWeapon(w, a.name);
      const melee = w.kind === 'melee';
      const twoHanded = w.props.includes('two-handed');
      const notes = [WASD.weaponPropsText(w, true)];
      if (!prof) notes.push('Not proficient: no proficiency bonus to hit');
      if (w.props.includes('heavy') && raceDef && raceDef.small) notes.push('Heavy: disadvantage on attack rolls for a Small creature');
      if (twoHanded && shieldOn) notes.push('Needs two hands: unequip the shield to use it');
      if (w.special) notes.push(w.special);
      if (ability !== usual) notes.push(`Magic weapon: ${abilityWord(ability)} for attacks and damage`);
      if (a.note) notes.push(a.note);
      const archery = !melee && hasStyle('Archery');
      const dueling = melee && !twoHanded && hasStyle('Dueling') && equippedWeapons.length <= 1;
      const gwf = melee && hasStyle('Great Weapon Fighting');
      const range = !melee ? `${w.range} ft` : w.props.includes('thrown') ? `reach 5 ft or thrown ${w.range} ft` : w.props.includes('reach') ? 'reach 10 ft' : undefined;
      const own = imbued(ownBonus(a.itemId), boost.notes);
      const toHit = mod + (prof ? pb : 0) + b('toHit') + own.toHit + (archery ? 2 : 0) + boost.hit;
      const extraDamage = b('damage') + own.damage + boost.damage;
      const rest = [...a.damage.slice(1), ...own.extra].map((p) => ({ dice: p.dice, bonus: 0, type: p.type }));
      const normal = a.damage[0] || { dice: w.dice, type: w.type };
      const first = { ...normal, dice: monkDice(normal.dice) };
      /** What Martial Arts changes in a row with these weapon dice, for its note. */
      const monkNote = (dice) => {
        const says = [ability === 'finesse' && !w.props.includes('finesse') && mods.dex > mods.str && 'Dexterity', monkDice(dice) !== dice && `${monkDice(dice)} instead of ${dice}`].filter(Boolean);
        return says.length ? `Martial Arts: ${says.join(', ')}` : '';
      };
      // Paladin 11, Improved Divine Smite: every melee weapon hit deals an extra 1d8 radiant.
      const smite = melee ? improvedSmite : null;
      if (smite) rest.push({ dice: smite.dice, bonus: 0, type: smite.type });
      if (smite) notes.push(`${smite.name}: +${smite.dice} ${smite.type}`);
      const style = [archery && 'Archery +2 to hit', dueling && 'Dueling +2 damage', gwf && twoHanded && 'Great Weapon Fighting: rerolls 1s and 2s', monkNote(normal.dice), ...boost.notes].filter(Boolean);
      const rows = [{
        id: a.id, name: a.name, toHit, effects, disadvantage: always, ranged: !melee, range, critFrom: boost.critFrom,
        damage: [{ dice: first.dice, bonus: mod + (dueling ? 2 : 0) + extraDamage, type: first.type, ...boost.part, ...(gwf && twoHanded ? { rerollLow: true } : {}) }, ...rest],
        note: [...style, ...notes].join('. '),
        ...(ammoOf(a, w) ? { ammo: ammoOf(a, w) } : {}),
      }];
      // A pack feat's trade of to hit for damage (heavy melee weapons, or ranged weapons, you are proficient with):
      // a second row with the numbers changed, like the two-handed one.
      powerRules.filter((p) => prof && (p.weapons === 'heavy' ? melee && w.props.includes('heavy') : !melee)).slice(0, 1).forEach((p) => {
        const main = rows[0];
        rows.push({
          ...main, id: `${a.id}-power`, name: `${a.name} (−${-p.hit}/+${p.damage})`, toHit: main.toHit + p.hit,
          damage: [{ ...main.damage[0], bonus: main.damage[0].bonus + p.damage }, ...main.damage.slice(1)],
          note: [`${p.from}: −${-p.hit} to hit, +${p.damage} damage`, ...main.note.split('. ').filter((x) => x && !/^Not proficient/.test(x))].join('. '),
        });
      });
      // Versatile: a second row for the two-handed damage (not while holding a shield).
      if (melee && w.versatile && !shieldOn) {
        rows.push({
          id: `${a.id}-2h`, name: `${a.name} (two hands)`, toHit, effects, disadvantage: always, range, critFrom: boost.critFrom,
          damage: [{ dice: monkDice(w.versatile), bonus: mod + extraDamage, type: first.type, ...boost.part, ...(gwf ? { rerollLow: true } : {}) }, ...rest],
          note: [gwf && 'Great Weapon Fighting: rerolls 1s and 2s', monkNote(w.versatile), ...boost.notes, `Versatile: ${w.versatile} with both hands`].filter(Boolean).join('. '),
        });
      }
      // Two-weapon fighting: the bonus-action attack adds no ability modifier to damage (unless it is
      // negative), except with the Two-Weapon Fighting style.
      if (melee && twoWeapons && w.props.includes('light')) {
        const twf = hasStyle('Two-Weapon Fighting');
        rows.push({
          id: `${a.id}-off`, name: `${a.name} (off-hand, bonus action)`, toHit, effects, disadvantage: always, range, critFrom: boost.critFrom,
          damage: [{ dice: first.dice, bonus: (twf ? mod : Math.min(0, mod)) + extraDamage, type: first.type, ...boost.part }, ...rest],
          note: [monkNote(normal.dice), ...boost.notes].filter(Boolean).map((x) => `${x}. `).join('') + (twf ? 'Two-Weapon Fighting: ability modifier added to damage' : 'After attacking with another light weapon. No ability modifier to damage unless it is negative'),
        });
      }
      return rows;
    }

    // Unarmed strike (SRD 5.1, Combat): everyone is proficient with it; 1 + Strength bludgeoning, a melee weapon attack
    // (Rage adds to it). A pack feat can give a die instead of the 1. A Monk has the Martial Arts row in its place, and
    // gets this one in armor or with a shield (why: what is in the way).
    const unarmedFeat = featOnce.filter((d) => d.unarmedDie).sort((x, y) => Number(y.unarmedDie.slice(1)) - Number(x.unarmedDie.slice(1)))[0];
    const plainUnarmed = (id, name, why) => {
      const boost = boosts(id, true, true);
      // A feat can let you use Dexterity too, in light or no armor (unarmedDex).
      const key = unarmedFeat && unarmedFeat.unarmedDex && mods.dex > mods.str && ['none', 'light'].includes(armorKind) ? 'dex' : 'str';
      const own = imbued(NO_BONUS, boost.notes);
      const bonus = mods[key] + b('damage') + boost.damage + own.damage;
      return {
        id, name, toHit: mods[key] + pb + b('toHit') + boost.hit + own.toHit, effects: attackEffects(key, true), critFrom: unarmedFeat ? boost.critFrom : [],
        damage: [unarmedFeat ? { dice: `1${unarmedFeat.unarmedDie}`, bonus, type: 'bludgeoning', ...boost.part } : { dice: '', bonus: 1 + bonus, type: 'bludgeoning' }],
        note: [why && `No Martial Arts ${why}`, unarmedFeat ? `${unarmedFeat.name}: 1${unarmedFeat.unarmedDie} instead of 1` : 'A punch, kick or head-butt: 1 + Strength, no dice', ...boost.notes].filter(Boolean).join('. '),
      };
    };
    // An attack tied to a weapon item only shows while that item is equipped.
    const attacks = raw.combat.attacks
      .filter((a) => !a.itemId || equipped.some((i) => i.id === a.itemId))
      .flatMap((a) => {
        if (a.special === 'breath') {
          const saveName = a.save === 'con' ? 'Constitution' : 'Dexterity';
          return {
            id: a.id, name: a.name, toHit: null, noCrit: true, range: a.area,
            note: `DC ${8 + mods.con + pb} ${saveName} save, half damage on a success. Once per short or long rest`,
            damage: [{ dice: breathDice(level), bonus: 0, type: a.type }],
          };
        }
        if (a.special === 'martialArts') {
          if (noMartialArts) return plainUnarmed(a.id, a.name, noMartialArts);
          // Monk unarmed strike: Martial Arts die by monk level, better of Str or Dex. A melee weapon attack like any
          // other unarmed strike: damage bonuses count, and Rage's when it uses Strength.
          const key = usedAbility('finesse');
          const boost = boosts(a.id, key === 'str', true);
          const own = imbued(NO_BONUS, boost.notes);
          return {
            id: a.id, name: a.name, toHit: mods[key] + pb + b('toHit') + own.toHit + boost.hit, effects: attackEffects(key, true), critFrom: boost.critFrom,
            damage: [{ dice: `1${martialDie(classLevel('Monk') || level)}`, bonus: mods[key] + b('damage') + boost.damage + own.damage, type: 'bludgeoning', ...boost.part }],
            note: ['Martial Arts', ...boost.notes].join('. '),
          };
        }
        if (a.special === 'sneakAttack') {
          return {
            id: a.id, name: a.name, toHit: null, range: a.range, note: a.note,
            damage: [{ dice: `${Math.ceil((classLevel('Rogue') || level) / 2)}d6`, bonus: 0, type: 'same type as the weapon' }],
          };
        }
        const w = !a.special && a.damage && weaponOf(a);
        if (w) return weaponRows(a, w);
        // Not an SRD weapon: finesse uses the better of Str and Dex.
        const { mod, ability } = magicAbility(a.itemId, a.ability === 'finesse' ? Math.max(mods.str, mods.dex) : mods[a.ability], a.ability);
        const boost = boosts(a.id, usedAbility(ability) === 'str', !a.range);
        const own = a.itemId ? imbued(ownBonus(a.itemId), boost.notes) : NO_BONUS;
        return {
          id: a.id,
          name: a.name,
          effects: attackEffects(ability, !a.range),
          critFrom: boost.critFrom,
          // Archery: +2 to hit with ranged weapons (attacks with a range are bows and crossbows).
          toHit: mod + (a.proficient === false ? 0 : pb) + b('toHit') + own.toHit + (a.range && hasStyle('Archery') ? 2 : 0) + boost.hit,
          // The ability modifier and item damage bonus go on the FIRST part only.
          damage: [...a.damage, ...own.extra].map((p, i) => ({ dice: p.dice, bonus: i === 0 ? mod + b('damage') + own.damage + boost.damage : 0, type: p.type, ...(i === 0 ? boost.part : {}) })),
          range: a.range,
          note: [...boost.notes, ability !== a.ability ? `Magic weapon: ${abilityWord(ability)} for attacks and damage` : '', a.note].filter(Boolean).join('. '),
        };
      });
    if (!raw.combat.attacks.some((a) => a.special === 'martialArts')) attacks.push(plainUnarmed('unarmed', 'Unarmed strike'));
    // Attack rows from a pack subclass or optional class feature (an energy bolt, a blade of the mind), from their level:
    // proficient, the better of its abilities, to hit like a weapon or a spell. Its die can come from a column of its
    // table or the class's, or be the Monk's Martial Arts die.
    classes.forEach((c) => [c.cd && c.cd.pack ? c.cd : null, c.sub, ...c.opts].filter((src) => src && src.attacks).forEach((src) => src.attacks
      .filter((a) => c.level >= (a.level || 1) && !isReplaced(a.name, c.replaced) && powerOn(c, a.power)).forEach((a) => {
        const keys = [].concat(a.ability || []).filter((k) => k in mods);
        if (!keys.length) return;
        const mod = Math.max(...keys.map((k) => mods[k]));
        const key = keys.find((k) => mods[k] === mod);
        const col = a.die && ((src.track || {})[a.die] || ((c.cd && c.cd.track) || {})[a.die]);
        const face = !a.die ? '' : col ? String(col[c.level - 1] || '') : /^martial arts$/i.test(a.die) ? martialDie(c.level) : '';
        const dice = a.dice || (face ? (/^\d/.test(face) ? face : `${a.count || 1}${face.startsWith('d') ? face : `d${face}`}`) : '');
        if (!dice) return;
        // An attack row that says it is an unarmed strike counts as one.
        const notes = [];
        const own = !a.spell && /\bunarmed strike/i.test(`${a.name} ${a.note || ''}`) ? imbued(NO_BONUS, notes) : NO_BONUS;
        attacks.push({
          id: `pack-${WASD.slug(c.name)}-${WASD.slug(a.name)}`, name: a.name, toHit: pb + mod + (a.spell ? b('spellAttack') : b('toHit')) + own.toHit,
          effects: attackEffects(key, !a.range), range: a.range,
          damage: [{ dice, bonus: a.noMod ? 0 : mod + (a.spell ? 0 : b('damage')) + own.damage, type: a.type }, ...(a.extra ? [{ dice: a.extra.dice, bonus: 0, type: a.extra.type }] : [])],
          note: [a.spell ? 'A spell attack' : '', ...notes, a.note, src.name].filter(Boolean).join('. '),
        });
      })));
    // Extra damage from a pack subclass or optional feature, added to a hit (a row like Divine Strike's).
    classes.forEach((c) => [c.sub, ...c.opts].filter((src) => src && src.extraDamage).forEach((src) => src.extraDamage
      .filter((x) => c.level >= (x.level || 1) && !(src === c.sub && isReplaced(x.name, c.replaced)) && powerOn(c, x.power)).forEach((x) => {
        const col = x.die && ((src.track || {})[x.die] || ((c.cd && c.cd.track) || {})[x.die]);
        const face = col ? String(col[c.level - 1] || '') : '';
        const dice = x.dice || (face ? (/^\d/.test(face) ? face : `${x.count || 1}${face.startsWith('d') ? face : `d${face}`}`) : '');
        const bonus = typeof x.bonus === 'number' ? x.bonus : x.bonus === 'prof' ? pb : x.bonus === 'level' ? c.level : x.bonus === 'halfLevel' ? Math.floor(c.level / 2) : x.bonus ? mods[x.bonus] : 0;
        if (!dice && !bonus) return;
        // A type the player chooses: saved in the choice group <subclass or option key>-type-<name>.
        let type = x.type === 'weapon' ? 'same type as the weapon' : x.type;
        let ask = '';
        if (x.types) {
          const key = `${src === c.sub ? WASD.packs.subGroupKey(c.name, src.name) : WASD.packs.optionGroupKey(c.name, src.name)}-type-${WASD.slug(x.name)}`;
          const picked = [].concat((raw.choices || {})[key] || [])[0];
          type = x.types.includes(picked) ? picked : x.types.join(' or ');
          if (!x.types.includes(picked)) ask = 'Choose its damage type on the Features card';
        }
        attacks.push({ id: `extra-${WASD.slug(c.name)}-${WASD.slug(x.name)}`, name: x.name, toHit: null, note: [x.note, ask, src.name].filter(Boolean).join('. '),
          damage: [{ dice, bonus, type }] });
      })));
    if (sacred && equippedWeapons.length) {
      const held = attacks.find((a) => a.id === sacred);
      if (held) active.push({ id: 'sacred', name: 'Sacred Weapon', text: `${held.name}: +${Math.max(1, mods.cha)} to hit (added for you), counts as magical, sheds bright light.` });
    }
    // Extra damage you can add to one weapon hit per turn, rolled on its own like Sneak Attack.
    if (equippedWeapons.length) {
      classes.filter((c) => c.sub && c.sub.strike && !isReplaced(c.sub.strike.name, c.replaced)).forEach((c) => {
        const rule = c.sub.strike;
        const n = atStep(rule.steps, c.level);
        if (n) attacks.push({ id: 'divine-strike', name: rule.name, toHit: null, note: 'once on each of your turns, when a weapon attack hits', damage: [{ dice: `${n}${rule.die}`, bonus: 0, type: rule.type }] });
      });
      if (((choices.picked || {}).huntersPrey || []).includes('colossus-slayer')) {
        attacks.push({ id: 'colossus-slayer', name: 'Colossus Slayer', toHit: null, note: 'once per turn, when a weapon hits a creature below its hit point maximum', damage: [{ dice: '1d8', bonus: 0, type: 'same type as the weapon' }] });
      }
    }

    // Wild Shape: the beast's attacks instead of yours, with its own to hit and damage. Conditions, rage and extra
    // critical dice still count. Rows without a roll to hit are extra dice (poison, a charge).
    // In a pack feat's form the scores can be higher than the beast's (`more`), and worn weapons keep their rows.
    if (form) {
      const beastMod = (k) => abilityMod(form.beast.scores[k]);
      attacks.splice(0, shift && shift.gear ? 0 : attacks.length, ...form.attacks.map((a) => {
        if (a.toHit === null) return { ...a };
        const ability = a.toHit === beastMod('str') + form.pb ? 'str' : a.toHit === beastMod('dex') + form.pb ? 'dex' : a.melee ? 'str' : 'dex';
        const more = mods[ability] - beastMod(ability);
        const boost = boosts(a.id, ability === 'str', a.melee);
        const own = imbued(NO_BONUS, boost.notes);
        return { ...a, toHit: a.toHit + more + own.toHit, effects: attackEffects(ability, a.melee), critFrom: a.damage.length ? boost.critFrom : [],
          damage: a.damage.map((p, i) => (i ? p : { ...p, bonus: p.bonus + more + boost.damage + own.damage, ...boost.part })), note: [...boost.notes, a.note].filter(Boolean).join('. ') };
      }));
    }
    // The natural weapons of a pack feat's form: proficient, with the better of their abilities.
    ((shift && shift.attacks) || []).slice().reverse().forEach((a) => {
      const key = a.ability.reduce((best, k) => (mods[k] > mods[best] ? k : best));
      const boost = boosts(`form-${WASD.slug(a.name)}`, key === 'str', !a.ranged);
      const own = imbued(NO_BONUS, boost.notes);
      attacks.unshift({ id: `form-${WASD.slug(a.name)}`, name: a.name, toHit: mods[key] + pb + b('toHit') + boost.hit + own.toHit, effects: attackEffects(key, !a.ranged), critFrom: boost.critFrom, range: a.range || '',
        damage: [{ dice: a.dice, bonus: mods[key] + b('damage') + boost.damage + own.damage, type: a.type, ...boost.part }], note: [...boost.notes, a.note, shift.name].filter(Boolean).join('. ') });
    });
    return attacks;
  }

  Object.assign(WASD.rulesParts, { attacksOf });
})(window.WASD);
