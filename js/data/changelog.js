/*
 * changelog.js: "What's new", shown on the Help page (#/help). Newest first.
 * Add an entry whenever a change reaches the site. Write for players, not developers.
 */
WASD.changelog = [
  {
    date: '2026-12-08',
    title: 'Full width for every card at once',
    items: [
      'Edit layout has a new button, “All cards full width”. Press it again to put every card back to normal width.',
      'Every card, Combat included, now starts closed, and Reset order closes them all. The cards you open stay open when you leave and come back.',
      'Fixed: in guided practice, the list of steps stays open when you finish a step.',
    ],
  },
  {
    date: '2026-12-08',
    title: 'Class powers as buttons, Compact mode, and a new default theme',
    items: [
      'High contrast is now the default theme. If you already chose a theme, you keep it. Parchment is in Settings with the other colored themes.',
      'The Dark theme uses white instead of red for its buttons and highlights.',
      'Brutal Critical (Barbarian 9, 13 and 17) and the Half-Orc’s Savage Attacks: a critical hit with a melee weapon now rolls the extra weapon dice for you.',
      'Rage: Start rage adds your rage damage and gives advantage on Strength checks and saves until you end it, rest or drop to 0 hit points. Frenzy, Reckless Attack and Relentless Rage have buttons too.',
      'Healing powers roll and heal you: Second Wind, Wholeness of Body, Survivor, and Lay on Hands on yourself.',
      'New “Class powers” list on the Combat card, with the cost and save DC of each: Divine Smite, Sacred Weapon, Channel Divinity, ki powers, Cutting Words, Metamagic and more.',
      'Get spell slots back with Arcane Recovery and Natural Recovery, and turn sorcery points into spell slots or slots into points.',
      'After a check or save, Indomitable, Diamond Soul, Dark One’s Own Luck, Peerless Skill and Stroke of Luck appear under “Last roll” when you can use them.',
      'Compact mode (Settings): information closer together on every card. Spells, items, features, skills and powers sit side by side when there is room. On a wide screen, Combat has three columns, and your spell slots and last roll stay beside your spells. Text stays the same size.',
    ],
  },
  {
    date: '2026-12-08',
    title: 'Conditions change your rolls',
    items: [
      'Conditions, exhaustion, a heavy load (encumbrance variant) and armor you aren’t trained in now change your d20 rolls for you: attacks, checks, saves, initiative, spell attacks and death saves. The result says why, for example “disadvantage, from Poisoned”.',
      'Stunned, paralyzed, petrified or unconscious: Strength and Dexterity saves fail without a roll.',
      'The “Next d20 roll” box lists what is applied. Tick “Ignore these for the next roll” when it shouldn’t count, such as when you can’t see what frightened you.',
      'Small characters roll with disadvantage when they attack with a heavy weapon.',
      'Spells you can cast once per rest (Mystic Arcanum, Signature Spells, invocations like Thief of Five Fates) are marked Used after you cast them, and come back with the right rest. Regain takes back a mistake.',
      'Fixed: a Barbarian reaching level 20 now gets the extra hit points from Primal Champion’s Constitution. If yours is already level 20, go back to level 19 in Level history (Identity card) and level up again.',
    ],
  },
  {
    date: '2026-11-30',
    title: 'Languages, tools and the Acolyte',
    items: [
      'Your languages and tool proficiencies are on the Identity card: from your race, class and background, plus the ones you choose (a Human’s extra language, a Bard’s three instruments, a Dwarf’s artisan’s tools...).',
      'Choose the Acolyte background (the one in the free rules) when you make a character: Insight and Religion, two languages, its feature and its starting gear.',
      'Edit details can roll personality traits, an ideal, a bond and a flaw from the Acolyte’s tables. You can also type any background of your own.',
      'Carrying weight (optional, off by default): on the Equipment card, track carrying capacity or the encumbrance variant. SRD weapons and armor know their weight; type the weight of anything else. Encumbrance lowers your speed for you.',
      'Inspiration on the Combat card: set it when your DM gives it, and spend it for advantage on your next roll. You can also show it in the header (Settings).',
      'Feats (optional rule): at an Ability Score Improvement, Level Up lets you take a feat instead. The free rules have one, Grappler (Strength 13).',
    ],
  },
  {
    date: '2026-11-30',
    title: 'Spells of 6th to 9th level',
    items: [
      'All 82 spells of 6th to 9th level from the free rules, with their full text, so every spell in the SRD is now in the app.',
      'Casting rolls their attacks, saves, damage and healing where the spell has them, with notes for multi-step spells like Storm of Vengeance or Prismatic Spray.',
      'Mystic Arcanum spells cast without a spell slot, and Supreme Healing makes every healing die count as its highest number.',
    ],
  },
  {
    date: '2026-11-30',
    title: 'Levels 11 to 20',
    items: [
      'Every class now levels up to 20: class features, subclass features, Ability Score Improvements, class table values and spell slots up to 9th level.',
      'Capstones that change your numbers are added for you: Primal Champion (+4 Strength and Constitution), Diamond Soul (every save), Slippery Mind (Wisdom saves), Superior Critical (18 to 20), Improved Divine Smite (+1d8 radiant), Reliable Talent and Supreme Healing.',
      'Unlimited Rage (Barbarian 20) and Wild Shape (Druid 20) say so on the Combat card.',
      'New choices: more invocations, Mystic Arcanum, the Hunter’s Multiattack and Superior Hunter’s Defense, Spell Mastery and Signature Spells.',
    ],
  },
  {
    date: '2026-11-26',
    title: 'Guided practice',
    items: [
      'Practice with a sample hero: seven real tasks (open the Combat page, take damage, heal, roll to hit and damage, a saving throw with advantage, level up), each checked off when you do it.',
      'A guide panel says what to do and why. “Show me” jumps to the right control, and you can skip any step.',
      'Nothing from practice is saved: your own characters stay exactly as they were. Start it from Help or the start screen.',
      'Tables have a bar between columns, so Check and Save (and the other tables) are easier to tell apart.',
      'Feature descriptions for new characters no longer say spells “come in an update”: they point to the Spellcasting card.',
    ],
  },
  {
    date: '2026-11-26',
    title: 'Class choices',
    items: [
      'A new Choices section on the Features card shows every choice your class, subclass and race give you, what you picked, and how many are left. Press Choose to pick or change.',
      'Level Up asks for new choices when a level gives them: Eldritch Invocations, Pact Boon, Expertise, Metamagic, College of Lore skills, favored enemy and terrain, Hunter options, your Circle of the Land, and more.',
      'Choices count: Expertise and Lore skills raise your skill bonuses, Agonizing Blast adds Charisma to eldritch blast, at-will invocations cast without a slot, and Circle of the Land spells are always prepared.',
      'New spells you choose: the High Elf cantrip, the Circle of the Land bonus cantrip, Book of Shadows cantrips (Pact of the Tome) and Magical Secrets.',
      'New character asks for a Ranger’s favored enemy and terrain and a High Elf’s cantrip (or choose them later).',
    ],
  },
  {
    date: '2026-11-26',
    title: 'Weapons and armor from the rules',
    items: [
      'Add an item on the Equipment card: any weapon or armor from the free rules, a shield, or any other item (gear, or things you use up like arrows). Remove takes an item off (it asks first).',
      'Weapons follow their properties: finesse, thrown and reach ranges, versatile weapons get a second “two hands” line, and light weapons get an off-hand attack when you hold two.',
      'Proficiency comes from your class and race (Elves and Dwarves have weapon training). Without it, no proficiency bonus to hit, and the Combat card says so.',
      'Armor: heavy armor without the Strength slows you by 10 feet (not Dwarves), Stealth rolls with disadvantage in noisy armor, and armor you aren’t trained in is flagged.',
      'Fighting Styles now also apply Dueling (+2 damage), Great Weapon Fighting (rerolls 1s and 2s) and Two-Weapon Fighting.',
    ],
  },
  {
    date: '2026-11-26',
    title: 'Advantage, Fighting Style, shields, choosing skills',
    items: [
      'Roll with advantage or disadvantage: pick it under "Next d20 roll" on the Combat, Abilities or Skills card. Two d20s are rolled, both are shown, and it goes back to Normal after one roll.',
      'Press Initiative on the Combat card to roll it.',
      'Fighters, Paladins and Rangers choose their Fighting Style on the Features card. Archery (+2 to hit with bows and crossbows) and Defense (+1 AC in armor) are added for you; the others are shown as a reminder. A level 10 Champion gets a second one.',
      'Add a shield on the Equipment card (+2 AC while equipped). A Monk loses Unarmored Defense and Unarmored Movement while holding one.',
      'Tieflings know the Thaumaturgy cantrip (Infernal Legacy), even if their class casts no spells.',
      'Choose your class skills in New character (the class’s usual picks are checked for you). Rogues also pick their two Expertise skills.',
      'Change skills on the Skills card: set any skill to Not proficient, Proficient or Expertise, for example your background’s skills.',
      'Cards you open or close stay that way, so Combat no longer has to open first.',
    ],
  },
  {
    date: '2026-11-26',
    title: 'Resources, tidier conditions, offline use',
    items: [
      'Resources on the Combat card: Rage, Bardic Inspiration, Channel Divinity, Wild Shape, Second Wind, Action Surge, Ki points, Lay on Hands, Sorcery points, Breath Weapon and more, with uses left. Short and long rests refill the right ones.',
      'Conditions take less room: active ones are listed with Remove, add one from a list, and the full list is under "Show all conditions".',
      'Edit your character’s name, background, alignment, experience, traits and backstory (Identity card).',
      'Works offline after one visit, and can be added to a tablet or phone home screen (see Help).',
    ],
  },
  {
    date: '2026-11-25',
    title: 'Spellcasting',
    items: [
      'Every spell in the free rules from cantrips to 5th level, with its full text (press "About" on any spell).',
      'Spell slots for every caster, by level. Paladins and Rangers start casting at 2nd level. Warlock pact slots come back with the new Short rest button.',
      'Choose cantrips and spells in New character and Level Up, and change them any time with Change spells. Domain and oath spells are always prepared.',
      'Cast: spends the slot (pick a higher one if you like), rolls the spell attack or shows your save DC, and rolls damage or healing. Cantrips get stronger at levels 5, 11 and 17.',
      'Rituals cast without a slot. Concentration is tracked: a new concentration spell ends the old one, and taking damage tells you the save to keep it.',
    ],
  },
  {
    date: '2026-11-25',
    title: 'All 12 classes, up to level 10',
    items: [
      'Every class in the free rules (SRD): Barbarian, Bard, Cleric, Druid, Fighter, Monk, Paladin, Ranger, Rogue, Sorcerer, Warlock and Wizard, with features up to level 10.',
      'Each class gets its subclass at the right level (for example Champion at Fighter 3). The free rules have one per class, so it is chosen for you.',
      'Level Up now includes Ability Score Improvements: +2 to one ability or +1 to two, never above 20. A higher Constitution raises hit points for every level.',
      'Class table numbers (Rages, Ki points, Sorcery points, Lay on Hands and more) show on the Features card and in Level Up.',
      'Applied for you: Unarmored Defense, Fast Movement, Unarmored Movement, Martial Arts, Jack of All Trades, Remarkable Athlete, Aura of Protection, Draconic Resilience and the Champion\u2019s critical hits on 19 or 20.',
      'Choices like Fighting Style, Expertise and Eldritch Invocations are listed as reminders for now. Choosing spells comes next.',
    ],
  },
  {
    date: '2026-11-25',
    title: 'New Parchment look, Volcanic theme, click to roll',
    items: [
      'Parchment, the default theme, now has a white page, cream cards, light brown bars and brown ink.',
      'The red look is now its own theme: Volcanic (Settings).',
      '"Back to hub" is now a clear outlined button.',
      'Press any ability modifier, saving throw or skill bonus to roll a d20 with it.',
      'New character: get ability scores from the standard array, by rolling 4d6 (drop the lowest) or 3d6, or by typing your own. Rolling can reroll 1s.',
    ],
  },
  {
    date: '2026-11-25',
    title: 'Your own characters, a tutorial and level history',
    items: [
      'The app now starts empty: create your first character, or import one. The example character Kira has been removed.',
      'A short tutorial opens on your first visit. Reopen it any time from Help (the ? button at the top).',
      'Characters page: keep several characters, switch between them, export, import and delete them.',
      'Level history: every Level Up saves the level before it. Restore an earlier level from the Identity card; the level you leave is kept, so you can switch back.',
      'Export a character with its level history, or export all characters as one backup file.',
      'This "What’s new" list.',
    ],
  },
  {
    date: '2026-11-25',
    title: 'At the table: undo, death saves, rests, conditions',
    items: [
      'Undo for hit point changes.',
      'Death saving throws at 0 HP, including instant death from massive damage.',
      'Short rests (spend hit dice) and long rests.',
      'Spend and regain spell slots on the Spellcasting card.',
      'Conditions and exhaustion, with a reminder of what each one does. Speed changes are applied for you.',
      'Every race in the free rules (SRD 5.1): Dragonborn, Dwarf, Elf, Gnome, Half-Elf, Half-Orc, Halfling, Human, Tiefling. Race and subrace are chosen separately.',
      'Dragonborn breath weapon on the Combat card.',
      '"Full width" for an open card on the hub; the Combat card then uses two columns.',
    ],
  },
  {
    date: '2026-11-23',
    title: 'Hero’s Ledger',
    items: [
      'The app is now called Hero’s Ledger.',
      'Choose which three stats the top of the screen shows (Settings).',
      'Equipment buttons read "Equip" or "✓ Equipped".',
      'Damage rolls are read out like attack rolls: the dice, the bonus, then the total.',
      'Fixed: the arrow count was read out one off.',
    ],
  },
  {
    date: '2026-11-21',
    title: 'Checked against the 2014 rules',
    items: [
      'Rules data checked against the System Reference Document 5.1.',
      'Critical hits roll the damage dice twice (a natural 20 turns this on).',
      'Wizards and clerics start with three cantrips; clerics get the Life Domain.',
      'Ring of Protection gives +1 to AC and every saving throw.',
    ],
  },
  {
    date: '2026-11-20',
    title: 'First version',
    items: [
      'Character sheet as cards you can open, close and reorder: Combat, Abilities & Saves, Skills, Spellcasting, Equipment, Features & Backstory, Identity.',
      'Level Up step by step, and a guided New character build.',
      'Dice roller, Quick Page, five color themes and Large text.',
      'Works with a keyboard and screen readers; every change is read out.',
    ],
  },
];
