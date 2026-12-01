/*
 * backgrounds.js: backgrounds, feats, languages and tools from the SRD 5.1 (2014 rules).
 * The SRD has one background (Acolyte) and one feat (Grappler). Feature summaries are short
 * paraphrases; the Acolyte's suggested characteristics are the SRD's own tables (CC BY 4.0).
 *
 *   WASD.LANGUAGES   { standard: [...], exotic: [...] }
 *   WASD.TOOLS       { artisan, instruments, gaming, other }
 *   WASD.backgrounds { Acolyte: { skills, choices, feature, equipment, gold, characteristics } }
 *   WASD.FEATS       { Grappler: { prerequisite: { str: 13 }, summary } }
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
    prerequisite: { str: 13 },
    prerequisiteText: 'Strength 13 or higher',
    summary: 'Advantage on attack rolls against a creature you are grappling. You can use your action to try to pin a creature you grapple: make another grapple check, and if you succeed, you and the creature are both restrained until the grapple ends.',
  },
};
