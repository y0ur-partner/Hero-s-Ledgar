/*
 * backgrounds.js: backgrounds, feats, languages and tools from the SRD 5.1 (2014 rules).
 * The SRD has one background (Acolyte) and one feat (Grappler). Feature summaries are short
 * paraphrases; the Acolyte's suggested characteristics are the SRD's own tables (CC BY 4.0).
 *
 *   WASD.LANGUAGES   { standard: [...], exotic: [...] }
 *   WASD.TOOLS       { artisan, instruments, gaming, other, vehicles }
 *   WASD.backgrounds { Acolyte: { skills, choices, feature, equipment, gold, characteristics } }
 *   WASD.FEATS       { Grappler: { prerequisite: { str: 13 }, summary } }
 * Content packs (js/packs/packs.js) add their own to WASD.backgrounds and WASD.FEATS while they are on (those have `pack`).
 * Look one up with WASD.backgroundData(name) and WASD.featData(name): null when there is none.
 *
 * What a feat needs (whyNotFeat checks it; Grappler has only a score):
 *   prerequisite: { str: 13 }, prerequisiteAny: true      these scores (all of them, or one of them with prerequisiteAny)
 *   prerequisiteCasts: true, prerequisiteArmor: 'heavy'  can cast at least one spell; proficiency with that armor
 *   prerequisiteRace: ['Elf', 'Half-Elf']               (a pack feat) one of these races or subraces
 *   prerequisiteSize: 'small'                             (a pack feat) or a Small race
 *   prerequisiteLevel: 8, prerequisiteFeats: ['Moon Sense']   (a pack feat) this character level; all of these feats
 *   pair: 'Moon'                                          (a pack feat) two feats of this group, or one and +1 to a score, for one
 *                                                         Ability Score Improvement (js/actions/level-up.js)
 *   prerequisiteText                                      anything else, shown but not checked
 *   repeatable: true                                      can be taken more than once
 * What a feat can do besides its text (rules.js applies it; Grappler has none of these):
 *   raise: { from: ['str', 'dex'], by: 1, save: true }   raises one of these scores, to 20 at most (and gives that saving throw)
 *   modifiers: [{ stat, value }]                          the same bonuses as items (STAT_LABELS in rules.js)
 *   armorProf, weaponProf, skills, tools, languages, saves: [names]
 *   resources: [{ id, name, uses | ability | prof, recharge }]
 *   spells: [names], spellAbility: 'int', spellSlots: true
 *   choices: [{ group: 'featSkills', level: 1, count: 3 }]   picks (js/data/choices.js)
 * A background: skills, tools, languages and choices.
 *
 * Races and classes say which languages and tools they give in js/data/classes.js
 * (languages, tools) and which ones the player picks (choices, see js/data/choices.js).
 */
WASD.LANGUAGES = {
  standard: ['Common', 'Dwarvish', 'Elvish', 'Giant', 'Gnomish', 'Goblin', 'Halfling', 'Orc'],
  exotic: ['Abyssal', 'Celestial', 'Deep Speech', 'Draconic', 'Infernal', 'Primordial', 'Sylvan', 'Undercommon'],
};

WASD.TOOLS = {
  artisan: ['Alchemist’s supplies', 'Brewer’s supplies', 'Calligrapher’s supplies', 'Carpenter’s tools', 'Cartographer’s tools',
    'Cobbler’s tools', 'Cook’s utensils', 'Glassblower’s tools', 'Jeweler’s tools', 'Leatherworker’s tools', 'Mason’s tools',
    'Painter’s supplies', 'Potter’s tools', 'Smith’s tools', 'Tinker’s tools', 'Weaver’s tools', 'Woodcarver’s tools'],
  instruments: ['Bagpipes', 'Drum', 'Dulcimer', 'Flute', 'Lute', 'Lyre', 'Horn', 'Pan flute', 'Shawm', 'Viol'],
  gaming: ['Dice set', 'Playing card set'],
  other: ['Disguise kit', 'Forgery kit', 'Herbalism kit', 'Navigator’s tools', 'Poisoner’s kit', 'Thieves’ tools'],
  // Vehicle proficiency counts as a tool proficiency in the 2014 rules (a background or feat can give it).
  vehicles: ['Vehicles (land)', 'Vehicles (water)'],
};

WASD.backgrounds = {
  Acolyte: {
    blurb: 'You served in a temple of a god or pantheon, performing sacred rites.',
    skills: ['Insight', 'Religion'],
    choices: [{ group: 'backgroundLanguages', level: 1, count: 2 }], // Languages: two of your choice
    feature: {
      name: 'Shelter of the Faithful',
      summary: 'You and your companions can get free healing and care at a temple or shrine of your faith (you provide any material components). Those who share your religion support you, but only you, at a modest lifestyle. You may have a residence at a temple, and can ask its priests for help that isn’t hazardous while you are in good standing.',
    },
    equipment: ['Holy symbol', 'Prayer book', 'Vestments', 'Common clothes'],
    consumables: [{ name: 'Sticks of incense', qty: 5 }],
    gold: 15,
    // Suggested characteristics (SRD 5.1 text).
    characteristics: {
      personality: [
        'I idolize a particular hero of my faith, and constantly refer to that person’s deeds and example.',
        'I can find common ground between the fiercest enemies, empathizing with them and always working toward peace.',
        'I see omens in every event and action. The gods try to speak to us, we just need to listen',
        'Nothing can shake my optimistic attitude.',
        'I quote (or misquote) sacred texts and proverbs in almost every situation.',
        'I am tolerant (or intolerant) of other faiths and respect (or condemn) the worship of other gods.',
        'I’ve enjoyed fine food, drink, and high society among my temple’s elite. Rough living grates on me.',
        'I’ve spent so long in the temple that I have little practical experience dealing with people in the outside world.',
      ],
      ideal: [
        'Tradition. The ancient traditions of worship and sacrifice must be preserved and upheld. (Lawful)',
        'Charity. I always try to help those in need, no matter what the personal cost. (Good)',
        'Change. We must help bring about the changes the gods are constantly working in the world. (Chaotic)',
        'Power. I hope to one day rise to the top of my faith’s religious hierarchy. (Lawful)',
        'Faith. I trust that my deity will guide my actions. I have faith that if I work hard, things will go well. (Lawful)',
        'Aspiration. I seek to prove myself worthy of my god’s favor by matching my actions against his or her teachings. (Any)',
      ],
      bond: [
        'I would die to recover an ancient relic of my faith that was lost long ago.',
        'I will someday get revenge on the corrupt temple hierarchy who branded me a heretic.',
        'I owe my life to the priest who took me in when my parents died.',
        'Everything I do is for the common people.',
        'I will do anything to protect the temple where I served.',
        'I seek to preserve a sacred text that my enemies consider heretical and seek to destroy.',
      ],
      flaw: [
        'I judge others harshly, and myself even more severely.',
        'I put too much trust in those who wield power within my temple’s hierarchy.',
        'My piety sometimes leads me to blindly trust those that profess faith in my god.',
        'I am inflexible in my thinking.',
        'I am suspicious of strangers and expect the worst of them.',
        'Once I pick a goal, I become obsessed with it to the detriment of everything else in my life.',
      ],
    },
  },
};

WASD.FEATS = {
  Grappler: {
    name: 'Grappler',
    prerequisite: { str: 13 },
    prerequisiteText: 'Strength 13 or higher',
    summary: 'Advantage on attack rolls against a creature you are grappling. You can use your action to try to pin a creature you grapple: make another grapple check, and if you succeed, you and the creature are both restrained until the grapple ends.',
  },
};

(function (WASD) {
  const own = (list, name) => (typeof name === 'string' && Object.prototype.hasOwnProperty.call(list, name) ? list[name] : null);
  WASD.featData = (name) => own(WASD.FEATS, name);
  WASD.backgroundData = (name) => own(WASD.backgrounds, name);

  const orList = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} or ${xs[xs.length - 1]}`);
  const ordinal = (n) => `${n}${n > 3 && n < 21 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;
  /** A feat's prerequisites in words: 'Intelligence or Wisdom 13 or higher; The ability to cast at least one spell'. */
  WASD.featPrerequisiteText = function (def) {
    const pre = def.prerequisite || {};
    const keys = Object.keys(pre);
    const name = (k) => WASD.rules.abilityName(k);
    let scores = keys.map((k) => `${name(k)} ${pre[k]} or higher`);
    if (def.prerequisiteAny && keys.length > 1) {
      scores = [keys.every((k) => pre[k] === pre[keys[0]]) ? `${orList(keys.map(name))} ${pre[keys[0]]} or higher` : orList(keys.map((k) => `${name(k)} ${pre[k]}`)) + ' or higher'];
    }
    const races = [...(def.prerequisiteRace || []), ...(def.prerequisiteSize === 'small' ? ['a Small race'] : [])];
    return [def.prerequisiteLevel ? `${ordinal(def.prerequisiteLevel)} level` : '', ...(def.prerequisiteFeats || []), ...scores, races.length ? orList(races) : '', def.prerequisiteCasts ? 'The ability to cast at least one spell' : '', def.prerequisiteClassCasting ? 'The Spellcasting or Pact Magic feature' : '', def.prerequisiteArmor ? `Proficiency with ${def.prerequisiteArmor} armor` : '', def.prerequisiteText]
      .filter(Boolean).join('; ');
  };
  /** Can this character (from rules.derive) cast at least one spell? A class that casts at its level, or any spell it has. */
  const canCast = (ch) => !!ch.spellcasting && ((ch.spellcasting.classes || []).length > 0 || (ch.spellcasting.spells || []).length > 0);
  /** Why a character can't take a feat now ('' = it can). Scores, spellcasting and armor are checked; prerequisiteText is only shown.
   * level: the character level to check (Level Up: the new one); also: feats taken at the same moment, which count already.
   */
  WASD.whyNotFeat = function (ch, name, { level = ((ch.identity || {}).level || 0), also = [] } = {}) {
    const def = WASD.featData(name);
    if (!def) return 'not in the app';
    const has = [...ch.feats.map((x) => x.name), ...also];
    if (!def.repeatable && has.includes(name)) return 'already taken';
    if (def.prerequisiteLevel && level < def.prerequisiteLevel) return `needs character level ${def.prerequisiteLevel}`;
    const lacks = (def.prerequisiteFeats || []).filter((n) => !has.some((x) => x.toLowerCase() === n.toLowerCase()));
    if (lacks.length) return `needs ${WASD.listNames(lacks)}`;
    const pre = def.prerequisite || {};
    const keys = Object.keys(pre);
    const low = keys.filter((k) => ch.abilities.find((a) => a.key === k).score < pre[k]);
    if (def.prerequisiteAny && keys.length > 1 ? low.length === keys.length : low.length) {
      return `needs ${def.prerequisiteAny ? orList(keys.map((k) => `${WASD.rules.abilityName(k)} ${pre[k]}`)) : `${WASD.rules.abilityName(low[0])} ${pre[low[0]]}`}`;
    }
    // A race or subrace it needs (Elf counts for a High Elf: the race is Elf).
    const same = (a, b) => String(a || '').toLowerCase() === String(b || '').toLowerCase();
    // Or a Small race (prerequisiteSize: 'small'): the SRD's Halfling and Gnome, or a pack race of that size.
    const races = def.prerequisiteRace || [];
    const small = def.prerequisiteSize === 'small';
    const isSmall = () => { const r = ch.identity && WASD.raceDef(ch.identity.race); return !!(r && r.small); };
    if ((races.length || small) && ch.identity && !races.some((n) => same(n, ch.identity.race) || same(n, ch.identity.subrace)) && !(small && isSmall())) {
      return `needs ${orList([...races, ...(small ? ['a Small race'] : [])])}`;
    }
    if (def.prerequisiteCasts && !canCast(ch)) return 'needs the ability to cast a spell';
    if (def.prerequisiteClassCasting && !(ch.spellcasting && (ch.spellcasting.classes || []).length)) return 'needs the Spellcasting or Pact Magic feature';
    const armor = ch.equipment && ch.equipment.armorProfs; // null: a class the app doesn't know, so it can't tell
    if (def.prerequisiteArmor && armor && !armor.includes(def.prerequisiteArmor)) return `needs ${def.prerequisiteArmor} armor proficiency`;
    return '';
  };
  /** Give a raw character a feat (in place). ability: the score to raise, when the feat lets you choose. */
  WASD.addFeat = function (raw, name, source, ability) {
    const def = WASD.featData(name);
    if (!def) return raw;
    raw.feats = (raw.feats || []).concat({ name, source, summary: def.summary, ...(def.raise && def.raise.from.length > 1 && ability ? { ability } : {}), ...(def.pack ? { pack: true } : {}) });
    return raw;
  };
  /** Set the background (in place) and remember whether it is from a content pack. */
  WASD.setBackground = function (raw, name) {
    const def = WASD.backgroundData(name);
    raw.identity.background = name;
    if (def && def.pack) raw.identity.backgroundPack = true; else delete raw.identity.backgroundPack;
    return raw;
  };
})(window.WASD);
