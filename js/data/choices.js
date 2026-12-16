/*
 * choices.js: class, subclass and race CHOICES (2014 rules, checked against the SRD 5.1 text).
 * Summaries are short paraphrases.
 *
 * A class, subclass, race or subrace grants picks in a group with
 *   choices: [{ group: 'invocations', level: 2, count: 2 }, { group: 'invocations', level: 5, count: 1 }]
 * The counts of every grant at or below the character's level add up. Picks are saved in
 * raw.choices[group] (an array of option ids, skill names or spell names).
 *
 * Group types:
 *   option     pick from `options` (some have a level, a known cantrip or a Pact Boon as prerequisite)
 *   skill      any skill you aren't proficient in becomes proficient (College of Lore); `list` limits the skills,
 *              `expertise` gives expertise in them too (a pack subclass's)
 *   expertise  a skill you are proficient in gets double proficiency (Rogue 6, Bard 3 and 10)
 *   language   a language you don't know yet (race extra language, background languages)
 *   tool       a tool proficiency from a list (Bard instruments, Monk, Dwarf artisan's tools)
 *   weapon     proficiency with an SRD weapon you aren't proficient with yet (a pack feat's); picks are weapon ids
 *   spell      a spell or cantrip from a class list (or any list) that you always know
 *              (exactLevel: one spell level only; fromKnown: pick from spells you already have,
 *              e.g. the Wizard's Spell Mastery, which marks them instead of adding new ones)
 * A pick belongs to the class that grants it: its level, its spells and its spellcasting ability count.
 *
 * What the app applies: skills and expertise, spells (always known; at-will invocations cast
 * without a slot), Circle of the Land spells (always prepared), Agonizing Blast (+Charisma to
 * eldritch blast damage) and Beguiling Influence (Deception, Persuasion). The rest is listed
 * on the Features card as a reminder.
 */
(function () {
  const inv = (id, name, summary, extra) => ({ id, name, summary, ...(extra || {}) });
  const INVOCATIONS = [
    inv('agonizing-blast', 'Agonizing Blast', 'When you cast eldritch blast, add your Charisma modifier to the damage it deals on a hit (added for you).', { needsSpell: 'Eldritch Blast' }),
    inv('armor-of-shadows', 'Armor of Shadows', 'Cast mage armor on yourself at will, without a spell slot or material components.', { spell: 'Mage Armor', atWill: true }),
    inv('ascendant-step', 'Ascendant Step', 'Cast levitate on yourself at will, without a spell slot or material components.', { level: 9, spell: 'Levitate', atWill: true }),
    inv('beast-speech', 'Beast Speech', 'Cast speak with animals at will, without a spell slot.', { spell: 'Speak with Animals', atWill: true }),
    inv('beguiling-influence', 'Beguiling Influence', 'Proficiency in the Deception and Persuasion skills (added for you).', { skills: ['Deception', 'Persuasion'] }),
    inv('bewitching-whispers', 'Bewitching Whispers', 'Cast compulsion once using a warlock spell slot; again after a long rest.', { level: 7, spell: 'Compulsion', once: true }),
    inv('book-of-ancient-secrets', 'Book of Ancient Secrets', 'Inscribe rituals in your Book of Shadows: two 1st-level ritual spells from any class, cast only as rituals, and add more as you find them. (Write the rituals in your notes for now.)', { pact: 'tome' }),
    inv('devils-sight', 'Devil’s Sight', 'See normally in darkness, both magical and nonmagical, to 120 feet.'),
    inv('dreadful-word', 'Dreadful Word', 'Cast confusion once using a warlock spell slot; again after a long rest.', { level: 7, spell: 'Confusion', once: true }),
    inv('eldritch-sight', 'Eldritch Sight', 'Cast detect magic at will, without a spell slot.', { spell: 'Detect Magic', atWill: true }),
    inv('eldritch-spear', 'Eldritch Spear', 'Your eldritch blast has a range of 300 feet.', { needsSpell: 'Eldritch Blast' }),
    inv('eyes-of-the-rune-keeper', 'Eyes of the Rune Keeper', 'You can read all writing.'),
    inv('fiendish-vigor', 'Fiendish Vigor', 'Cast false life on yourself at will as a 1st-level spell, without a spell slot or material components.', { spell: 'False Life', atWill: true }),
    inv('gaze-of-two-minds', 'Gaze of Two Minds', 'Action: touch a willing humanoid and perceive through its senses until the end of your next turn (keep it up with your action). You are blinded and deafened to your own surroundings meanwhile.'),
    inv('mask-of-many-faces', 'Mask of Many Faces', 'Cast disguise self at will, without a spell slot.', { spell: 'Disguise Self', atWill: true }),
    inv('minions-of-chaos', 'Minions of Chaos', 'Cast conjure elemental once using a warlock spell slot; again after a long rest.', { level: 9, spell: 'Conjure Elemental', once: true }),
    inv('mire-the-mind', 'Mire the Mind', 'Cast slow once using a warlock spell slot; again after a long rest.', { level: 5, spell: 'Slow', once: true }),
    inv('misty-visions', 'Misty Visions', 'Cast silent image at will, without a spell slot or material components.', { spell: 'Silent Image', atWill: true }),
    inv('one-with-shadows', 'One with Shadows', 'In dim light or darkness, use your action to become invisible until you move or take an action or a reaction.', { level: 5 }),
    inv('otherworldly-leap', 'Otherworldly Leap', 'Cast jump on yourself at will, without a spell slot or material components.', { level: 9, spell: 'Jump', atWill: true }),
    inv('repelling-blast', 'Repelling Blast', 'When you hit a creature with eldritch blast, you can push it up to 10 feet away from you in a straight line.', { needsSpell: 'Eldritch Blast' }),
    inv('sculptor-of-flesh', 'Sculptor of Flesh', 'Cast polymorph once using a warlock spell slot; again after a long rest.', { level: 7, spell: 'Polymorph', once: true }),
    inv('sign-of-ill-omen', 'Sign of Ill Omen', 'Cast bestow curse once using a warlock spell slot; again after a long rest.', { level: 5, spell: 'Bestow Curse', once: true }),
    inv('thief-of-five-fates', 'Thief of Five Fates', 'Cast bane once using a warlock spell slot; again after a long rest.', { spell: 'Bane', once: true }),
    inv('thirsting-blade', 'Thirsting Blade', 'Attack with your pact weapon twice, instead of once, when you take the Attack action.', { level: 5, pact: 'blade' }),
    inv('voice-of-the-chain-master', 'Voice of the Chain Master', 'Talk telepathically with your familiar, perceive through its senses, and speak through it in your own voice (same plane).', { pact: 'chain' }),
    inv('whispers-of-the-grave', 'Whispers of the Grave', 'Cast speak with dead at will, without a spell slot.', { level: 9, spell: 'Speak with Dead', atWill: true }),
    inv('lifedrinker', 'Lifedrinker', 'When you hit a creature with your pact weapon, it takes extra necrotic damage equal to your Charisma modifier (minimum 1).', { level: 12, pact: 'blade' }),
    inv('chains-of-carceri', 'Chains of Carceri', 'Cast hold monster at will on a celestial, fiend or elemental, without a spell slot or material components. Not on the same creature again until a long rest.', { level: 15, pact: 'chain', spell: 'Hold Monster', atWill: true }),
    inv('master-of-myriad-forms', 'Master of Myriad Forms', 'Cast alter self at will, without a spell slot.', { level: 15, spell: 'Alter Self', atWill: true }),
    inv('visions-of-distant-realms', 'Visions of Distant Realms', 'Cast arcane eye at will, without a spell slot.', { level: 15, spell: 'Arcane Eye', atWill: true }),
    inv('witch-sight', 'Witch Sight', 'See the true form of any shapechanger or creature hidden by illusion or transmutation magic within 30 feet, in line of sight.', { level: 15 }),
  ];

  const opt = (id, name, summary, extra) => ({ id, name, summary, ...(extra || {}) });
  WASD.CHOICE_GROUPS = {
    pactBoon: {
      name: 'Pact Boon', type: 'option',
      options: [
        opt('chain', 'Pact of the Chain', 'You learn find familiar and can cast it as a ritual. Your familiar can be an imp, pseudodragon, quasit or sprite, and can attack with its reaction when you give up one of your attacks.', { spell: 'Find Familiar', ritual: true }),
        opt('blade', 'Pact of the Blade', 'Action: create a pact weapon in your hand (any melee weapon form). You are proficient with it, and it counts as magical. You can also bond with a magic weapon by a 1-hour ritual.'),
        opt('tome', 'Pact of the Tome', 'A Book of Shadows: choose three cantrips from any class’s list. While you have the book you cast them at will, and they don’t count against your cantrips known.'),
      ],
    },
    invocations: { name: 'Eldritch Invocations', type: 'option', options: INVOCATIONS },
    // A fighting style from a feat, race or pack subclass ("Fighting Style" list in js/packs/packs.js). One a class already has can't be picked.
    extraFightingStyle: {
      name: 'Fighting Style (extra)', type: 'option', taken: 'fightingStyles',
      options: Object.keys(WASD.FIGHTING_STYLES).map((n) => opt(WASD.slug(n), n, WASD.FIGHTING_STYLES[n].summary)),
    },
    tomeCantrips: { name: 'Book of Shadows cantrips', type: 'spell', anyClass: true, maxLevel: 0, requires: { group: 'pactBoon', pick: 'tome' }, source: 'Pact of the Tome' },
    loreSkills: { name: 'Bonus Proficiencies (College of Lore)', type: 'skill' },
    // One skill for a class taken later (js/data/multiclass.js). `from`: that class's skill list, or any skill.
    bardSkill: { name: 'Skill (Bard)', type: 'skill', from: 'Bard', summary: 'Proficiency in one skill of your choice, for becoming a bard.' },
    rangerSkill: { name: 'Skill (Ranger)', type: 'skill', from: 'Ranger', summary: 'Proficiency in one skill from the ranger’s list, for becoming a ranger.' },
    rogueSkill: { name: 'Skill (Rogue)', type: 'skill', from: 'Rogue', summary: 'Proficiency in one skill from the rogue’s list, for becoming a rogue.' },
    expertise: { name: 'Expertise', type: 'expertise' },
    metamagic: {
      name: 'Metamagic', type: 'option',
      options: [
        opt('careful', 'Careful Spell', '1 sorcery point: when a spell forces saves, up to your Charisma modifier creatures (minimum 1) automatically succeed.'),
        opt('distant', 'Distant Spell', '1 sorcery point: double a spell’s range (5 feet or more), or make a touch spell’s range 30 feet.'),
        opt('empowered', 'Empowered Spell', '1 sorcery point: reroll up to your Charisma modifier damage dice (minimum 1) and use the new rolls. Can be combined with another option.'),
        opt('extended', 'Extended Spell', '1 sorcery point: double a duration of 1 minute or longer, up to 24 hours.'),
        opt('heightened', 'Heightened Spell', '3 sorcery points: one target has disadvantage on its first save against the spell.'),
        opt('quickened', 'Quickened Spell', '2 sorcery points: a spell with a casting time of 1 action takes a bonus action instead.'),
        opt('subtle', 'Subtle Spell', '1 sorcery point: cast without somatic or verbal components.'),
        opt('twinned', 'Twinned Spell', 'Sorcery points equal to the spell’s level (1 for a cantrip): a spell that can target only one creature (not self) targets a second one.'),
      ],
    },
    favoredEnemy: {
      name: 'Favored Enemy', type: 'option',
      summary: 'Advantage on Wisdom (Survival) checks to track them and on Intelligence checks to recall information about them. You also learn one language they speak.',
      options: ['Aberrations', 'Beasts', 'Celestials', 'Constructs', 'Dragons', 'Elementals', 'Fey', 'Fiends', 'Giants', 'Monstrosities', 'Oozes', 'Plants', 'Undead']
        .map((n) => opt(n.toLowerCase(), n, ''))
        .concat([opt('humanoids', 'Two humanoid races', 'Two races of humanoid, such as gnolls and orcs. Write which ones in your notes.')]),
    },
    favoredTerrain: {
      name: 'Favored terrain (Natural Explorer)', type: 'option',
      summary: 'Double proficiency bonus on Intelligence and Wisdom checks about it with a skill you’re proficient in; while traveling there your group isn’t slowed by difficult terrain or lost, you stay alert, forage twice as much and learn more when tracking.',
      options: ['Arctic', 'Coast', 'Desert', 'Forest', 'Grassland', 'Mountain', 'Swamp'].map((n) => opt(n.toLowerCase(), n, '')),
    },
    huntersPrey: {
      name: 'Hunter’s Prey', type: 'option',
      options: [
        opt('colossus-slayer', 'Colossus Slayer', 'Once per turn, a weapon hit deals 1d8 extra damage to a creature below its hit point maximum.'),
        opt('giant-killer', 'Giant Killer', 'Reaction: when a Large or larger creature within 5 feet hits or misses you, attack it right after (if you can see it).'),
        opt('horde-breaker', 'Horde Breaker', 'Once on each of your turns, after a weapon attack, attack a different creature within 5 feet of the first target with the same weapon.'),
      ],
    },
    defensiveTactics: {
      name: 'Defensive Tactics', type: 'option',
      options: [
        opt('escape-the-horde', 'Escape the Horde', 'Opportunity attacks against you have disadvantage.'),
        opt('multiattack-defense', 'Multiattack Defense', 'When a creature hits you, you get +4 AC against its later attacks this turn.'),
        opt('steel-will', 'Steel Will', 'Advantage on saving throws against being frightened.'),
      ],
    },
    landCircle: {
      name: 'Land (Circle of the Land)', type: 'option',
      summary: 'Your circle spells: always prepared, not counted against the spells you prepare (added for you at 3rd, 5th, 7th and 9th level).',
      options: ['Arctic', 'Coast', 'Desert', 'Forest', 'Grassland', 'Mountain', 'Swamp'].map((n) => opt(n.toLowerCase(), n, '')),
    },
    extraLanguage: { name: 'Extra language', type: 'language', summary: 'Extra languages of your choice, from your race.' },
    backgroundLanguages: { name: 'Background languages', type: 'language', summary: 'Languages of your choice from your background.' },
    // Other backgrounds (content packs) can also let you pick tools. Feats: anything you like; the app can't check more than the kind.
    backgroundArtisan: { name: 'Artisan’s tools (background)', type: 'tool', pool: () => WASD.TOOLS.artisan, summary: 'Artisan’s tools of your choice from your background.' },
    backgroundInstruments: { name: 'Musical instruments (background)', type: 'tool', pool: () => WASD.TOOLS.instruments, summary: 'Musical instruments of your choice from your background.' },
    backgroundGaming: { name: 'Gaming sets (background)', type: 'tool', pool: () => WASD.TOOLS.gaming, summary: 'Gaming sets of your choice from your background.' },
    featSkills: { name: 'Skills (feat)', type: 'skill', summary: 'Proficiency in skills of your choice, from a feat.' },
    featSkillsOrTools: { name: 'Skills or tools (feat)', type: 'skillOrTool', summary: 'Proficiency in skills or tools of your choice, in any mix, from a feat.' },
    featExpertise: { name: 'Expertise (feat)', type: 'expertise' },
    featTools: { name: 'Tools (feat)', type: 'tool', pool: () => Object.values(WASD.TOOLS).flat(), summary: 'Tools of your choice, from a feat.' },
    featLanguages: { name: 'Languages (feat)', type: 'language', summary: 'Languages of your choice, from a feat.' },
    featWeapons: { name: 'Weapons (feat)', type: 'weapon', summary: 'Proficiency with weapons of your choice, from a feat.' },
    featCantrips: { name: 'Cantrips (feat)', type: 'spell', anyClass: true, maxLevel: 0, feat: true, source: 'Feat' },
    featSpells: { name: '1st-level spells (feat)', type: 'spell', anyClass: true, exactLevel: 1, feat: true, innate: true, source: 'Feat' },
    bardInstruments: { name: 'Musical instruments (Bard)', type: 'tool', pool: () => WASD.TOOLS.instruments, summary: 'Proficiency with musical instruments of your choice.' },
    monkTool: { name: 'Artisan’s tools or instrument (Monk)', type: 'tool', pool: () => WASD.TOOLS.artisan.concat(WASD.TOOLS.instruments), summary: 'Proficiency with one type of artisan’s tools or one musical instrument.' },
    raceTools: { name: 'Tools (race)', type: 'tool', pool: () => Object.values(WASD.TOOLS).flat(), summary: 'Tools of your choice, from your race.' },
    // The same tool or skill from two sources (your race, starting class or background): choose another (SRD 5.1, Backgrounds).
    // choicesOf (js/core/rules/choices.js) grants them when there is an overlap, and says in the summary what overlaps.
    replaceTools: { name: 'Replacement tool', type: 'tool', pool: () => Object.values(WASD.TOOLS).flat(), replacement: true },
    replaceSkills: { name: 'Replacement skill', type: 'skill', replacement: true },
    dwarfTools: { name: 'Artisan’s tools (Dwarf)', type: 'tool', pool: () => ['Smith’s tools', 'Brewer’s supplies', 'Mason’s tools'], summary: 'Tool Proficiency: smith’s tools, brewer’s supplies or mason’s tools.' },
    huntersMultiattack: {
      name: 'Multiattack (Hunter)', type: 'option',
      options: [
        opt('volley', 'Volley', 'Action: a ranged attack against any number of creatures within 10 feet of a point in range, with ammunition and a separate attack roll for each.'),
        opt('whirlwind', 'Whirlwind Attack', 'Action: a melee attack against any number of creatures within 5 feet of you, with a separate attack roll for each.'),
      ],
    },
    superiorDefense: {
      name: 'Superior Hunter’s Defense', type: 'option',
      options: [
        opt('evasion', 'Evasion', 'When an effect lets you make a Dexterity save for half damage, take no damage on a success and half on a failure.'),
        opt('stand-against-the-tide', 'Stand Against the Tide', 'When a hostile creature misses you with a melee attack, use your reaction to make it repeat the attack against another creature of your choice.'),
        opt('uncanny-dodge', 'Uncanny Dodge', 'When an attacker you can see hits you, use your reaction to halve the damage.'),
      ],
    },
    arcanum6: { name: 'Mystic Arcanum (6th level)', type: 'spell', className: 'Warlock', exactLevel: 6, arcanum: true, source: 'Mystic Arcanum' },
    arcanum7: { name: 'Mystic Arcanum (7th level)', type: 'spell', className: 'Warlock', exactLevel: 7, arcanum: true, source: 'Mystic Arcanum' },
    arcanum8: { name: 'Mystic Arcanum (8th level)', type: 'spell', className: 'Warlock', exactLevel: 8, arcanum: true, source: 'Mystic Arcanum' },
    arcanum9: { name: 'Mystic Arcanum (9th level)', type: 'spell', className: 'Warlock', exactLevel: 9, arcanum: true, source: 'Mystic Arcanum' },
    spellMastery1: { name: 'Spell Mastery (1st level)', type: 'spell', className: 'Wizard', exactLevel: 1, fromKnown: true, mark: 'mastery', source: 'Spell Mastery' },
    spellMastery2: { name: 'Spell Mastery (2nd level)', type: 'spell', className: 'Wizard', exactLevel: 2, fromKnown: true, mark: 'mastery', source: 'Spell Mastery' },
    signatureSpells: { name: 'Signature Spells', type: 'spell', className: 'Wizard', exactLevel: 3, fromKnown: true, mark: 'signature', source: 'Signature Spells' },
    druidCantrip: { name: 'Bonus Cantrip (Circle of the Land)', type: 'spell', className: 'Druid', maxLevel: 0, source: 'Bonus Cantrip' },
    highElfCantrip: { name: 'High Elf cantrip', type: 'spell', className: 'Wizard', maxLevel: 0, source: 'High Elf', ability: 'int' },
    // A race or subrace from a content pack: the class list, ability and name come from the race (groupDefs in js/core/rules.js).
    raceCantrips: { name: 'Cantrips (race)', type: 'spell', anyClass: true, maxLevel: 0, source: 'Race' },
    magicalSecrets: { name: 'Magical Secrets', type: 'spell', anyClass: true, upToSlots: true, counted: true, source: 'Magical Secrets' },
    loreSecrets: { name: 'Additional Magical Secrets', type: 'spell', anyClass: true, upToSlots: true, source: 'Additional Magical Secrets' },
  };
  // Order matters: a Pact Boon unlocks invocations and Tome cantrips; Lore skills and Beguiling
  // Influence come before Expertise so they can be picked for it.
  WASD.CHOICE_ORDER = ['extraLanguage', 'backgroundLanguages', 'featLanguages', 'backgroundArtisan', 'backgroundInstruments', 'backgroundGaming', 'bardInstruments', 'monkTool', 'dwarfTools', 'raceTools', 'featTools', 'featWeapons',
    'pactBoon', 'invocations', 'tomeCantrips', 'loreSkills', 'bardSkill', 'rangerSkill', 'rogueSkill', 'featSkills', 'featSkillsOrTools', 'replaceTools', 'replaceSkills', 'expertise', 'featExpertise', 'metamagic', 'favoredEnemy', 'favoredTerrain',
    'extraFightingStyle', 'huntersPrey', 'defensiveTactics', 'huntersMultiattack', 'superiorDefense', 'landCircle', 'druidCantrip', 'highElfCantrip', 'raceCantrips',
    'featCantrips', 'featSpells', 'magicalSecrets', 'loreSecrets', 'arcanum6', 'arcanum7', 'arcanum8', 'arcanum9', 'spellMastery1', 'spellMastery2', 'signatureSpells'];

  /* Circle of the Land spells by druid level (SRD 5.1). */
  WASD.LAND_SPELLS = {
    arctic: { 3: ['Hold Person', 'Spike Growth'], 5: ['Sleet Storm', 'Slow'], 7: ['Freedom of Movement', 'Ice Storm'], 9: ['Commune with Nature', 'Cone of Cold'] },
    coast: { 3: ['Mirror Image', 'Misty Step'], 5: ['Water Breathing', 'Water Walk'], 7: ['Control Water', 'Freedom of Movement'], 9: ['Conjure Elemental', 'Scrying'] },
    desert: { 3: ['Blur', 'Silence'], 5: ['Create Food and Water', 'Protection from Energy'], 7: ['Blight', 'Hallucinatory Terrain'], 9: ['Insect Plague', 'Wall of Stone'] },
    forest: { 3: ['Barkskin', 'Spider Climb'], 5: ['Call Lightning', 'Plant Growth'], 7: ['Divination', 'Freedom of Movement'], 9: ['Commune with Nature', 'Tree Stride'] },
    grassland: { 3: ['Invisibility', 'Pass without Trace'], 5: ['Daylight', 'Haste'], 7: ['Divination', 'Freedom of Movement'], 9: ['Dream', 'Insect Plague'] },
    mountain: { 3: ['Spider Climb', 'Spike Growth'], 5: ['Lightning Bolt', 'Meld into Stone'], 7: ['Stone Shape', 'Stoneskin'], 9: ['Passwall', 'Wall of Stone'] },
    swamp: { 3: ['Acid Arrow', 'Darkness'], 5: ['Water Walk', 'Stinking Cloud'], 7: ['Freedom of Movement', 'Locate Creature'], 9: ['Insect Plague', 'Scrying'] },
  };

  /** Features whose picks are choice groups: an optional class feature that replaces one takes them away (Favored Foe). */
  WASD.FEATURE_GROUPS = { 'Favored Enemy': ['favoredEnemy'], 'Natural Explorer': ['favoredTerrain'] };

  const SKILL_NAMES = () => WASD.rules.SKILLS.map((s) => s.name);
  /** A Pact Boon's name from its id; a pack's that isn't on is named from its id ("pact-of-the-star": "Pact of the star"). */
  const pactName = (id) => (WASD.CHOICE_GROUPS.pactBoon.options.find((p) => p.id === id) || { name: `${id.charAt(0).toUpperCase()}${id.slice(1).replace(/-/g, ' ')}` }).name;

  /** Can this spell be picked for a spell group? (maxSpell = highest slot level, for Magical Secrets) */
  function spellFits(def, s, maxSpell) {
    if (!s) return false;
    if (def.only && !def.only.includes(s.name)) return false; // only these spells (a pack subclass's short list of cantrips)
    if (def.className && !def.only && !s.classes.includes(def.className)) return false;
    if (def.maxLevel != null && s.level > def.maxLevel) return false;
    if (def.exactLevel != null && s.level !== def.exactLevel) return false;
    if (def.upToSlots && s.level > maxSpell) return false;
    if (def.attackOnly && !(s.roll && s.roll.attack)) return false; // only spells that need an attack roll (a pack feat's)
    return true;
  }

  /**
   * Work out every choice this character has at its level, from the raw save.
   *   ctx: { level, classes: [{ name, level, first, cd, sub }], raceDef, raceSub, maxSpellOf(class),
   *          given: [the background's and feats' data], givenSkills: [names], featCaster: { spellAbility, spellSlots } (for the
   *          shared featCantrips and featSpells groups; a pack feat's own group has its ability and withSlots),
   *          groupDefs: { group id: fields that replace the group's own },
 *          replace: { replaceTools: n, replaceSkills: n } (proficiencies two sources give, to choose another for),
   *          styleOwners: [{ name, owner }] (each class's own fighting style: a pack style can give picks and a counter),
   *          savesBefore: [ability keys] (the saving throws before a pack subclass's own, for its whenProficient group) }
   * -> { groups: [{ id, name, type, allowed, picks: [{ id, name, summary }], left, options,
   *                 cls (the class it comes from, '' = race or background), maxSpell (that class's highest spell level) }],
   *      skills: { name: 'proficient' | 'expertise' }   (added on top of the saved skills),
   *      spells: [{ name, source, atWill, once, innate, ritual, counted }], agonizing: bool, landSpells: [],
 *      resources: [{ id, name, uses, recharge }] (a pack option's counter) }
   * Picks that no longer fit (prerequisite gone, unknown name) are ignored, never deleted.
   */
  WASD.resolveChoices = function (raw, ctx) {
    const { level, classes, raceDef, raceSub } = ctx;
    const fixedLangs = ctx.languages || [];
    const fixedTools = ctx.tools || [];
    const weaponProfs = ctx.weaponProfs || null; // null: an unknown class, every weapon counts
    const saved = raw.choices || {};
    /** What a class grants. A class taken later swaps its starting proficiency picks for the multiclass ones. */
    // An optional class feature that replaces one of these features takes its picks away too.
    const ofClass = (c) => {
      const gone = Object.keys(WASD.FEATURE_GROUPS).filter((n) => WASD.isReplaced && WASD.isReplaced(n, c.replaced)).flatMap((n) => WASD.FEATURE_GROUPS[n]);
      const own = [...((c.cd && c.cd.choices) || []), ...((c.sub && c.sub.choices) || []), ...(c.opts || []).flatMap((o) => o.choices || [])].filter((g) => !gone.includes(g.group));
      const later = (!c.first && WASD.MULTICLASS[c.name]) || {};
      return [...own.filter((g) => !(later.skipChoices || []).includes(g.group)), ...(later.choices || [])].filter((g) => c.level >= g.level);
    };
    const allowedOf = {};
    const ownerOf = {}; // group -> the class that grants it (none for race and background)
    const grant = (g, owner) => { allowedOf[g.group] = (allowedOf[g.group] || 0) + g.count; if (owner && !ownerOf[g.group]) ownerOf[g.group] = owner; };
    classes.forEach((c) => ofClass(c).forEach((g) => grant(g, c)));
    Object.keys(ctx.replace || {}).forEach((id) => { if (ctx.replace[id]) grant({ group: id, count: ctx.replace[id] }, null); });
    [...((raceDef && raceDef.choices) || []), ...((raceSub && raceSub.choices) || []), ...(ctx.given || []).flatMap((d) => d.choices || [])]
      .filter((g) => level >= g.level).forEach((g) => grant(g, null));

    const savedSpells = (raw.spellcasting && raw.spellcasting.spells) || [];
    const anyKnown = savedSpells.map((s) => s.name);
    // Saved spells without a class belong to the first one (js/data/multiclass.js).
    const knownIn = (c) => savedSpells.filter((s) => (s.cls || classes[0].name) === c.name).map((s) => s.name);
    const baseSkills = { ...Object.fromEntries((ctx.givenSkills || []).map((n) => [n, 'proficient'])), ...((raw.proficiencies && raw.proficiencies.skills) || {}) };
    const out = { groups: [], skills: {}, spells: [], marks: {}, languages: [], tools: [], weapons: [], agonizing: false, landSpells: [], picked: {}, resources: [] };
    const proficient = (n) => !!(baseSkills[n] || out.skills[n]);
    // Class and subclass features you have, for a pack option that needs one of them (needsAny: "hex or a warlock feature that curses").
    const featureNames = classes.flatMap((c) => [c.cd, c.sub].filter((d) => d && d.features)
      .flatMap((d) => Object.keys(d.features).filter((l) => Number(l) <= c.level).flatMap((l) => d.features[l].map((x) => WASD.slug(x.name))))
      .concat((c.opts || []).map((o) => WASD.slug(o.name))));
    const pickedNames = () => out.groups.filter((g) => g.type === 'option').flatMap((g) => g.picks.map((p) => WASD.slug(p.name)));
    const isCantrip = (n) => { const s = WASD.spells.find((x) => x.name === n); return !s || s.level === 0; };
    /** What a pack option gives once chosen: picks it lets the class choose next (grants), a counter. */
    const optionGives = (o, gid, owner) => {
      (o.grants || []).forEach((g) => grant({ group: g.group, count: g.count }, owner));
      // A pack option's uses (Cloak of Flies style: once per short rest) are a counter on the Combat card.
      if (o.uses || o.prof) out.resources.push({ id: `choice-${gid}-${o.id}`, name: o.name, ...(o.uses ? { uses: o.uses } : { prof: o.prof }), recharge: o.recharge, ...(o.joins ? { addsTo: o.joins } : {}), ...(o.die ? { die: o.die } : {}) });
    };
    // A class's own fighting style from a pack (saved with the class, not in a choice group) gives the same.
    (ctx.styleOwners || []).forEach(({ name, owner }) => {
      const o = ((WASD.CHOICE_GROUPS.extraFightingStyle || {}).options || []).find((x) => x.name === name);
      if (o) optionGives(o, 'extraFightingStyle', owner);
    });

    WASD.CHOICE_ORDER.forEach((id) => {
      const allowed = allowedOf[id] || 0;
      // ctx.groupDefs fills in what depends on the character (a pack race's cantrip list and ability).
      const def = WASD.CHOICE_GROUPS[id] && { ...WASD.CHOICE_GROUPS[id], ...((ctx.groupDefs || {})[id] || {}) };
      // A group that offers another group's options (a feat's Eldritch Invocations).
      if (def && def.fromGroup) def.options = ((WASD.CHOICE_GROUPS[def.fromGroup] || {}).options || []);
      if (!allowed || !def) return;
      if (def.requires && !(out.picked[def.requires.group] || []).includes(def.requires.pick)) return;
      // A saving throw to choose instead: only when the character already has the one the subclass gives.
      if (def.whenProficient && !(ctx.savesBefore || []).includes(def.whenProficient)) return;
      // A feat's invocations are checked as the warlock's (level, spells, Pact Boon), if the character is one.
      const owner = def.adept ? classes.find((c) => c.name === 'Warlock') || null : ownerOf[id] || null;
      const ownLevel = owner ? owner.level : level;
      const known = owner ? knownIn(owner) : anyKnown;
      const maxSpell = owner ? ctx.maxSpellOf(owner) : 0;
      const already = (n) => out.groups.some((g) => g.type === 'spell' && g.picks.some((p) => p.name === n));
      let options;
      if (def.type === 'option') {
        // needsAny: a spell you know, a feature you have, or an option you chose (in this group too: you can learn
        // an invocation at the same time as the one it needs).
        const mine = Array.isArray(saved[id]) ? saved[id] : [];
        const hasAny = (o) => o.needsAny.some((n) => known.some((k) => k.toLowerCase() === n.toLowerCase())
          || featureNames.includes(WASD.slug(n)) || pickedNames().includes(WASD.slug(n)) || (mine.includes(WASD.slug(n)) && WASD.slug(n) !== o.id));
        options = def.options.map((o) => {
          let why = '';
          if (def.adept && !owner && (o.level || o.needsSpell || o.pact || o.needsAny)) why = 'Has a prerequisite: only a warlock who meets it';
          else if (o.level && ownLevel < o.level) why = `Needs ${owner ? owner.name.toLowerCase() : 'character'} level ${o.level}`;
          else if (o.subclass && !(owner && WASD.slug(owner.subclass || '') === WASD.slug(o.subclass))) why = `Needs ${o.subclass}`;
          else if (o.needsSpell && !known.includes(o.needsSpell)) why = `Needs the ${o.needsSpell.toLowerCase()} ${isCantrip(o.needsSpell) ? 'cantrip' : 'spell'}`;
          else if (o.pact && !(out.picked.pactBoon || []).includes(o.pact)) why = `Needs ${pactName(o.pact)}`;
          else if (o.needsAny && !hasAny(o)) why = `Needs ${WASD.listNames(o.needsAny, 'or')}`;
          else if (def.taken && (ctx[def.taken] || []).includes(o.name)) why = 'Already known';
          else if (def.fromGroup && (out.picked[def.fromGroup] || []).includes(o.id)) why = 'Already chosen';
          return { id: o.id, name: o.name, summary: o.summary || '', why };
        });
      } else if (def.type === 'language') {
        // Any language you don't already know (from your race, class or another pick).
        options = [...WASD.LANGUAGES.standard, ...WASD.LANGUAGES.exotic].map((n) => ({ id: n, name: n, summary: WASD.LANGUAGES.exotic.includes(n) ? 'Exotic language' : '',
          why: fixedLangs.includes(n) || out.languages.includes(n) ? 'Already known' : '' }));
      } else if (def.type === 'tool') {
        options = def.pool().map((n) => ({ id: n, name: n, summary: '', why: fixedTools.includes(n) || out.tools.includes(n) ? 'Already proficient' : '' }));
      } else if (def.type === 'weapon') {
        const known = (w) => !weaponProfs || weaponProfs.includes(w.cat) || weaponProfs.includes(w.id) || out.weapons.includes(w.id);
        // def.filter: { without: [properties], also: [weapon ids] } (a pack subclass's, like weapons it trains with).
        // def.allowKnown: a weapon you are already proficient with can be chosen (it becomes one of the subclass's weapons).
        const f = def.filter;
        const fits = (w) => !f || (f.also || []).includes(w.id) || !(f.without || []).some((p) => (w.props || []).includes(p));
        const mine = Array.isArray(saved[id]) ? saved[id] : [];
        options = WASD.WEAPONS.filter(fits).map((w) => ({ id: w.id, name: w.name, summary: `${w.cat === 'simple' ? 'Simple' : 'Martial'} ${w.kind} weapon${def.allowKnown && known(w) && !mine.includes(w.id) ? ', already proficient' : ''}`,
          why: def.allowKnown ? '' : known(w) ? 'Already proficient' : '' }));
      } else if (def.type === 'skillOrLanguage') {
        // A skill (from def.list, or any) or a language: either counts as one pick.
        options = [
          ...(def.list || SKILL_NAMES()).map((n) => ({ id: n, name: n, summary: 'Skill', why: baseSkills[n] || out.skills[n] ? 'Already proficient' : '' })),
          ...[...WASD.LANGUAGES.standard, ...WASD.LANGUAGES.exotic].map((n) => ({ id: n, name: n, summary: 'Language', why: fixedLangs.includes(n) || out.languages.includes(n) ? 'Already known' : '' })),
        ];
      } else if (def.type === 'skill') {
        // def.list: only these skills (a pack subclass's). def.expertise: they get expertise too, so one you are
        // already proficient in can be chosen (Knowledge Domain style); one with expertise can't.
        const list = def.list || (def.from && WASD.classData[def.from].skillChoice.from) || SKILL_NAMES();
        // A background's pick that was given expertise when the character was made (Rogue) is still the background's.
        const mine = (def.ofBackground || def.replacement) && Array.isArray(saved[id]) ? saved[id] : [];
        const why = def.expertise
          ? (n) => (baseSkills[n] === 'expertise' || out.skills[n] === 'expertise' ? 'Already has expertise' : '')
          : (n) => (out.skills[n] || (baseSkills[n] && !(baseSkills[n] === 'expertise' && mine.includes(n))) ? 'Already proficient' : '');
        options = list.map((n) => ({ id: n, name: n, summary: '', why: why(n) }));
      } else if (def.type === 'skillOrTool') {
        // Any mix of skills and tools (ids are their names, which never match).
        options = [
          ...SKILL_NAMES().map((n) => ({ id: n, name: n, summary: 'Skill', why: baseSkills[n] || out.skills[n] ? 'Already proficient' : '' })),
          ...Object.values(WASD.TOOLS).flat().map((n) => ({ id: n, name: n, summary: 'Tool', why: fixedTools.includes(n) || out.tools.includes(n) ? 'Already proficient' : '' })),
        ];
      } else if (def.type === 'expertise') {
        options = SKILL_NAMES().map((n) => ({ id: n, name: n, summary: '', why: baseSkills[n] === 'expertise' || out.skills[n] === 'expertise' ? 'Already has expertise' : proficient(n) ? '' : 'Not proficient yet' }));
      } else {
        options = null; // spells: the dialog lists them from WASD.spells
      }
      const seen = new Set();
      // A pack feat's own group reads the shared one its picks were saved in before (def.legacy), until it has its own.
      const stored = Array.isArray(saved[id]) ? saved[id] : def.legacy && Array.isArray(saved[def.legacy]) ? saved[def.legacy] : [];
      const picks = stored.filter((v) => {
        if (typeof v !== 'string' || seen.has(v)) return false;
        seen.add(v);
        if (options) { const o = options.find((x) => x.id === v); return !!o && !o.why; }
        const s = WASD.spells.find((x) => x.name === v);
        if (def.fromKnown) return spellFits(def, s, maxSpell) && known.includes(v); // a spell you already have
        return spellFits(def, s, maxSpell) && !known.includes(v) && !already(v);
      }).slice(0, allowed);
      out.picked[id] = picks;
      const named = picks.map((v) => {
        if (options) { const o = options.find((x) => x.id === v); return { id: v, name: o.name, summary: o.summary }; }
        return { id: v, name: v, summary: '' };
      });
      // An optional group (optional class features to turn on) is never left open; def.skippable picks may stay open.
      out.groups.push({ id, name: def.name, type: def.type, summary: def.summary || '', allowed, picks: named, left: def.optional ? 0 : Math.max(0, allowed - picks.length - (def.skippable || 0)), skippable: def.skippable || 0, optional: !!def.optional, options, def, cls: owner ? owner.name : '', maxSpell });

      // Effects
      if (def.type === 'skill') picks.forEach((n) => { out.skills[n] = def.expertise ? 'expertise' : 'proficient'; });
      if (def.type === 'language') out.languages.push(...picks);
      if (def.type === 'tool') out.tools.push(...picks);
      if (def.type === 'weapon') out.weapons.push(...picks);
      if (def.type === 'skillOrTool') picks.forEach((n) => { if (SKILL_NAMES().includes(n)) out.skills[n] = 'proficient'; else out.tools.push(n); });
      if (def.type === 'skillOrLanguage') picks.forEach((n) => { if (SKILL_NAMES().includes(n)) out.skills[n] = 'proficient'; else out.languages.push(n); });
      if (def.type === 'expertise') picks.forEach((n) => { out.skills[n] = 'expertise'; });
      if (def.type === 'spell' && def.fromKnown) picks.forEach((n) => { out.marks[n] = { mark: def.mark, source: def.source, cls: owner.name }; });
      else if (def.type === 'spell') picks.forEach((n) => out.spells.push({ name: n, source: def.source, counted: !!def.counted, ability: def.ability || (def.feat && ctx.featCaster.spellAbility), arcanum: !!def.arcanum,
        innate: !!def.innate, withSlots: !!def.innate && ('withSlots' in def ? !!def.withSlots : !!(ctx.featCaster && ctx.featCaster.spellSlots)), cls: owner ? owner.name : '' }));
      if (def.type === 'option') {
        picks.forEach((v) => {
          const o = def.options.find((x) => x.id === v);
          if (o.skills) o.skills.forEach((n) => { if (!baseSkills[n]) out.skills[n] = 'proficient'; });
          if (o.spell) out.spells.push({ name: o.spell, source: o.name, atWill: !!o.atWill, once: !!o.once, ritual: !!o.ritual, innate: !!o.innate, withSlots: false, cls: owner ? owner.name : '' });
          optionGives(o, id, owner);
          if (o.id === 'agonizing-blast') out.agonizing = true;
        });
      }
      if (id === 'landCircle' && picks[0]) {
        const table = WASD.LAND_SPELLS[picks[0]];
        [3, 5, 7, 9].filter((l) => ownLevel >= l).forEach((l) => out.landSpells.push(...table[l]));
      }
    });
    return out;
  };
  WASD.spellFitsChoice = spellFits;
})();
