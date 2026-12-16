/*
 * changelog.js: "What's new", shown on the Help page (#/help). Newest first.
 * Add an entry whenever a change reaches the site. Write for players, not developers.
 */
WASD.changelog = [
  {
    date: '2026-12-15',
    title: 'Fixed: the same proficiency from two sources',
    items: [
      'When your race, starting class and background give you the same tool, or your race and background the same skill, you now choose another one, as the rules say. Before, the second one was lost.',
      'New character asks for it on the Skills step. For a character you already have, look for Replacement tool or Replacement skill under Choices on the Features card.',
      'If you set your background later and already had one of its skills, the Features card offers another skill. You can leave that open if you already replaced it yourself.',
    ],
  },
  {
    date: '2026-12-15',
    title: 'Add or spend any amount of gold and items',
    items: [
      'On the Equipment card, under Currency, choose a coin, type how many, and press Add or Spend. No more pressing + once for every gold piece.',
      'Under Consumables you can do the same with anything you have several of, like arrows or potions: press Add or Use.',
      'You can’t spend more than you have: the app says how many you have and changes nothing.',
    ],
  },
  {
    date: '2026-12-15',
    title: 'Fixed: errors in the dice roller are read out',
    items: [
      'If the number of dice or the modifier isn’t allowed, screen readers now say what is wrong, and only the field with the problem is marked. Before, the message was shown but not read out.',
    ],
  },
  {
    date: '2026-12-13',
    title: 'Fixed: the Monk’s unarmed strike and monk weapons',
    items: [
      'Martial Arts now works with monk weapons too: shortswords, and simple melee weapons that aren’t two-handed or heavy. They use Dexterity when it is better than Strength, and the Martial Arts die when it is higher than the weapon’s own. The row’s note says what changed.',
      'Martial Arts now stops in armor or with a shield, as the rules say. The unarmed strike then uses Strength and deals 1 + Strength, and the row on the Combat card says why. Take the armor or shield off and Martial Arts is back.',
      'A Monk’s unarmed strike now gets damage bonuses from items, as weapons already did. For a Barbarian and Monk it also gets Rage damage when it uses Strength, and the extra critical hit dice of Brutal Critical. A Half-Orc Monk gets the extra die of Savage Attacks.',
    ],
  },
  {
    date: '2026-12-13',
    title: 'A history of all your rolls, and feat powers in content packs',
    items: [
      'The Roll button now opens a roll history too: every roll on every card, newest first, with the time. Before, checks, saves, death saves and hit dice were not kept.',
      'It keeps the last 100 rolls, also after you close the page. Press Clear roll history to empty it. Opening another character starts a new one.',
      'A feat in a content pack can have powers to switch on and off on the Combat card, as subclasses already could.',
      'A power can give advantage on attack rolls, ability checks and saving throws, or make your weapons, unarmed strikes and natural weapons (the claws of a form or a beast) better. A magic weapon keeps its own bonus when that is higher. A power can also stay on through rests.',
    ],
  },
  {
    date: '2026-12-12',
    title: 'Wild Shape on the Combat card, and forms in content packs',
    items: [
      'Druids have a Wild Shape box near the top of the Combat card. The last four beasts you became have a button each, so you can change again with one press.',
      'Druid subclasses in a content pack can now change Wild Shape: stronger beasts, a bonus action, healing with spell slots, and turning into an air, earth, fire or water elemental for two uses. The four elementals are in the Library too.',
      'In a content pack, several powers can spend the same limited use, like Wild Shape, and each has its own button. Powers can also exclude each other, give temporary hit points, or show an attack only while they are on.',
      'A feat in a content pack can let a character change shape. The Combat card gets a button for each form and one for your normal form, and the sheet changes while you are in it: ability scores, Armor Class, speeds and natural weapons. A form can also be a beast from the free rules; your hit points stay your own.',
      'Forms can stop spellcasting, give hit points back at the start of your turn, or leave you with exhaustion. Undo takes a change of form back.',
      'A feat in a content pack can need a character level or other feats, and the app checks them. A pack can also let you take two feats of a group, or one and +1 to an ability score, for one Ability Score Improvement. Level Up then asks for both.',
      'You make forms in the feat form, in a new step called Forms. They are listed in the Library and on the printed sheet too.',
      'A background in a content pack can let the player choose its skills, from a list or from all of them.',
      'Fixed: in New character, Expertise in a skill from your background was lost. Characters made before this may need it added with Change skills on the Skills card.',
    ],
  },
  {
    date: '2026-12-12',
    title: 'Notes, printing, Wild Shape, favorites and a picture',
    items: [
      'Notes: a page for what happened in each session, quests, people and places. Open it with the Notes button on the hub, or press 8 in the Quick Page. You can search, show one kind only, and mark a quest as done. Notes are saved with the character, and Export puts them in the file.',
      'Print or save as PDF: a black-on-white sheet, one page for most characters, with boxes to tick for spell slots and limited uses. Add the text of every feature, your backstory or your notes, or choose large print. The button is on the hub and on the Identity card.',
      'Wild Shape: druids choose a beast on the Combat card, from every beast in the free rules. The sheet then shows the beast’s hit points, Armor Class, speed and attacks, and keeps your own mind and proficiencies. Damage past its last hit point carries over to you, and you turn back.',
      'Favorites: press the star next to an attack or a spell and it comes first. It comes first on the printed sheet too.',
      'A picture of your character: add one on the Identity card. It is made smaller and stays in your browser. You can describe it for people who use a screen reader.',
      'The Library now has the beasts too.',
      'Fixed: a character name that is one very long word no longer makes pages scroll sideways on a phone.',
      'The Content packs page no longer says that spell slots of your own classes aren’t counted. They are.',
    ],
  },
  {
    date: '2026-12-11',
    title: 'The Library, and importing several packs at once',
    items: [
      'New: the Library, a page to look up and read everything in the app: classes, subclasses, races, backgrounds, feats, spells, items, conditions and option lists, from the free rules and from your content packs that are on. Open it with the Library button next to Characters.',
      'Type a name to find it. The search also looks inside: “Evasion” finds the Rogue and the Monk. You can show one kind only, or one pack only.',
      'Items, feats and conditions have a button there to add them to your character.',
      'On the Content packs page you can now choose several pack files at once. The page lists what happened to each file. If you already have some of the packs, it asks once before replacing them.',
    ],
  },
  {
    date: '2026-12-11',
    title: 'Feat spells that spend charges',
    items: [
      'In a content pack, a feat’s spells can spend the feat’s own charges instead of working once per long rest. The Spellcasting card says what each costs, casting takes it off the counter, and if the feat allows higher levels, Cast asks which one. Spells that cost nothing can be cast at will.',
      'These costs are set in the pack’s file. If you edit such a feat in the app, it keeps them.',
    ],
  },
  {
    date: '2026-12-11',
    title: 'Campaign settings',
    items: [
      'For a campaign in its own world, a content pack can have a setting: press Add a setting in the pack on the Content packs page.',
      'It can choose which of the free rules’ classes and races New character and Level Up offer (your packs’ own are always offered), give a class its own spell list, and give a class more weapons by name, including your pack’s own weapons.',
      'It can also use the setting’s own words: Creations, Tricks and Creativity instead of Spells, Cantrips and Spellcasting. The free rules’ spell descriptions stay as they are.',
      'In a pack, a limited use can now show a fixed die (like healing dice that are d6s) even when its class or subclass has its own table.',
    ],
  },
  {
    date: '2026-12-11',
    title: 'Your own conditions',
    items: [
      'Add your own conditions to a content pack with “Add a condition” on the Content packs page, like Bleeding or a curse from your campaign. They can’t have the name of one in the free rules.',
      'A condition can give advantage or disadvantage on attack rolls, ability checks or saving throws, make saves fail, slow you (feet less, halved or 0) and change numbers like Armor Class. The app applies these while you have it.',
      'It can have levels like exhaustion, each adding its effects; a countdown in rounds, minutes or hours, with a button for each one that passes; and it can end by itself after a short or long rest.',
      'On the Combat card, choose it under Add a condition (From your packs). It is shown with its level, the time left and what it does.',
    ],
  },
  {
    date: '2026-12-11',
    title: 'Spell filters',
    items: [
      'When you choose spells (New character, Level Up, Change spells), dropdowns next to “Find a spell by name” narrow the list: spell level, school, casting time, what it does (damage, healing, an attack roll or a saving throw), concentration, rituals, where it comes from (the free rules or one of your packs), and chosen or not.',
      'The list says how many spells are shown, and Clear filters brings them all back.',
      'On a wide screen the spells are in two columns, so you scroll less.',
    ],
  },
  {
    date: '2026-12-11',
    title: 'Clearer choices you can’t take yet',
    items: [
      'A choice with a long description, like Homunculus Servant, shows its first lines and Read all for the rest, so long ones don’t push the others far down.',
      'Step counts are honest: while a choice could still add steps (like a class that casts spells), the heading says so, for example “Step 1 of 6 to 9”. It becomes exact once you choose.',
      'On a wide screen, Level Up, New character and other step-by-step dialogs are wider, and choices like invocations and infusions are shown in two columns, so you scroll less.',
      'The options you can’t take yet are folded under “Not available yet (48)”. Open it to see them; it stays open while you choose.',
      'When you choose invocations, infusions, maneuvers or other options, the ones you can’t take yet come last, under “Not available yet”. Each says why with a lock, such as “Locked: needs artificer level 14”, and is dimmed. The ones you can take come first.',
    ],
  },
  {
    date: '2026-12-11',
    title: 'Content packs inside character files',
    items: [
      'When you export a character who uses content from your packs, the app asks whether to put those parts in the file. Only what the character uses goes in: their class, subclass, race, feats, background, optional features, the option lists and the spells they need, not your whole packs.',
      'Importing such a file adds those parts on the Content packs page: a pack you don’t have is added, and a pack you have only gets what it is missing. So a shared character works on another device or for another player.',
      'Export all characters asks the same question once.',
    ],
  },
  {
    date: '2026-12-11',
    title: 'A tidier Content packs page',
    items: [
      'A long option list shows its first few options, with Show all for the rest in a box that scrolls on its own.',
      'Import a pack is now near the top of the Content packs page, under the Add buttons.',
      'With two or more packs, each one is folded: you see its name, whether it is on, what it holds and its buttons. Press its name to show everything in it, or use Show all in full and Fold all.',
    ],
  },
  {
    date: '2026-12-11',
    title: 'Four more rules for content packs',
    items: [
      'A pack counter can be reset to a number by a long rest instead of filling up, and a short rest can give one back only when none are left. Use Regain when you gain one in play.',
      'A subclass of a class that doesn’t cast can give cantrips with a spellcasting ability of their own.',
      'A pack feat can give Eldritch Invocations. One with a prerequisite can be chosen only by a warlock who meets it. A feat can also need the Spellcasting or Pact Magic feature.',
      'A pack feat can need a race or any Small race.',
    ],
  },
  {
    date: '2026-12-11',
    title: 'Weapon picks, other speeds and more for content packs',
    items: [
      'A subclass in your content pack can let you choose weapons (one you already know counts too, and the list can leave some out), a skill or a language, and more picks at later levels.',
      'Climbing, swimming and flying speeds from a pack race, subrace, feat, subclass or optional feature are shown under Speed on the Combat card.',
      'Extra damage can let you choose its damage type once, on the Features card or in Level Up.',
      'A pack magic item can be any of several weapons or armors. You pick which one when you add it to your character.',
      'A pack can turn on an optional rule on the Content packs page: moving your race’s ability score increases to other ability scores in New character.',
    ],
  },
  {
    date: '2026-12-11',
    title: 'Bonuses and extra damage for your own subclasses',
    items: [
      'A subclass in your content pack can now add bonuses for you, such as your Charisma modifier to initiative or +10 speed from 9th level. A bonus can count only in heavy armor, in light armor, or without armor.',
      'A subclass or optional class feature can add extra damage to the Combat card, such as 1d6 plus half your level, or your proficiency bonus. It has its own Roll damage button and says when it applies.',
      'A companion can have more Armor Class from a level, and skills with twice your proficiency bonus.',
    ],
  },
  {
    date: '2026-12-10',
    title: 'Companions, attacks and more for your own subclasses',
    items: [
      'A subclass or optional class feature in your content pack can give a companion: a creature that fights beside you. The Combat card shows its Armor Class, hit points, speed, ability scores, traits and attacks, with its own Damage and Heal buttons and Roll to hit and Roll damage buttons. Its numbers grow as you level up, and a long rest brings it back to full.',
      'If there are several companions to choose from, you choose one on the Features card or in Level Up. An optional class feature can be only for one subclass, and can replace a subclass feature and its companion.',
      'A subclass can also give a saving throw (or a choice of another if you already have it), weapons by name, whole spell lists of other classes, cantrips from a short list, and a choice of kinds (such as an element), each with its own features and spells.',
      'Subclasses and optional features can add attacks to the Combat card, and powers you switch on and off there. While a power is on, its bonuses (such as to Armor Class or speed) are added for you, and armor that stops it is named.',
      'A counter can show its die (such as d6) and give back some uses after a short rest. When counters join (such as Superiority Dice from two places), the Combat card says when their dice differ.',
      'A feat can need a race, such as Elf or Half-Elf, and its spells can come from a class in your content pack.',
    ],
  },
  {
    date: '2026-12-10',
    title: 'Options that teach more',
    items: [
      'An option your content pack adds to Fighting Style, Eldritch Invocations, Metamagic or Pact Boons can teach cantrips from a class’s spell list. They count as spells of the class that chose the option, with its spellcasting ability.',
      'It can also let you choose from an option list, such as one maneuver.',
      'An option’s uses can now be your proficiency bonus (or twice it), and they can be added to another counter you have, such as Superiority Dice.',
      'This works for a fighting style you chose for your class too: its new choices are listed with the others on the Features card.',
    ],
  },
  {
    date: '2026-12-10',
    title: 'Optional class features',
    items: [
      'Your content pack can have optional class features: extra features for a class that each player turns on or not, with their DM. Add them on the Content packs page with “Add an optional class feature”.',
      'A character turns them on under “Optional class features” on the Features card, or in Level Up when a new one opens. Turning one off brings back what it replaced.',
      'One can replace class features, such as Favored Enemy. Those are then hidden, with their choices, counters and extra damage.',
      'It can have parts at higher levels, uses on the Combat card, bonuses such as speed, picks of skills, expertise, languages or tools, more spells for the class’s list, and spells you always know and can cast once per long rest without a spell slot.',
      'An option list can now also add to Metamagic, Pact Boons, Fighting Styles (for the classes you choose) or another pack’s list, such as more maneuvers.',
    ],
  },
  {
    date: '2026-12-10',
    title: 'Your own eldritch invocations',
    items: [
      'An option list in your content pack can add its options to the Warlock’s Eldritch Invocations. A warlock then chooses them with the others in Level Up, New character or with Choose on the Features card.',
      'Such an option can need a level, a Pact Boon, a spell you know, or one of a few things (a spell, a feature or another invocation). Until then it is shown with what it needs but can’t be chosen.',
      'It can give a spell to cast at will, or once per long rest with or without a spell slot, and it can have uses that come back after a short or long rest, counted on the Combat card. Any option list option can have uses now.',
    ],
  },
  {
    date: '2026-12-10',
    title: 'Magic item rules for classes',
    items: [
      'A class or subclass in your content pack can let you attune to more magic items as you level up, such as 4 at 10th level. The Equipment card counts to the new number.',
      'A class or subclass can give +1 to every saving throw for each magic item you are attuned to, from a level you choose.',
      'A class or subclass can let you use another ability, such as Intelligence, for attack and damage rolls with magic weapons. The Combat card uses it when it is higher and says so. A weapon counts as magic when it has bonuses, extra damage, attunement, charges or a description.',
      'A limited use can count twice an ability modifier (at least 2).',
      'An option in an option list can need a level. Before that level it is shown but can’t be chosen.',
    ],
  },
  {
    date: '2026-12-10',
    title: 'More kinds of limited uses',
    items: [
      'A limited use in your content pack can now count twice your proficiency bonus.',
      'A limited use can say how to use it again once it is spent: by spending a spell slot of a certain level or higher, or one use of another counter. The Combat card then has a Use again button. It spends your lowest spell slot that is high enough, or one use of the other counter, and tells you what is left.',
    ],
  },
  {
    date: '2026-12-10',
    title: 'Unarmed strikes',
    items: [
      'Every character now has an Unarmed strike row on the Combat card: a punch, kick or head-butt. It uses Strength and your proficiency bonus to hit and deals 1 + Strength bludgeoning damage, with no dice to roll. Rage adds its damage. Monks keep their Martial Arts row instead.',
    ],
  },
  {
    date: '2026-12-10',
    title: 'Weapon feats',
    items: [
      'A feat in your content pack can let you choose weapons to become proficient with. Weapons you already know can’t be chosen.',
      'A feat can make your unarmed strikes deal a die (such as 1d4) plus Strength, instead of 1 plus Strength. You then get an Unarmed strike row on the Combat card. A Monk keeps the Martial Arts row.',
      'A feat can trade accuracy for damage, such as −5 to hit for +10 damage, with heavy melee weapons or with ranged weapons. Each weapon you are proficient with that qualifies gets a second row on the Combat card with those numbers, so you roll whichever you want.',
    ],
  },
  {
    date: '2026-12-10',
    title: 'Attack cantrips and medium armor feats',
    items: [
      'A feat in your content pack can say that its cantrips must need an attack roll. Only those cantrips are offered.',
      'A feat can now improve medium armor: add up to +3 Dexterity to your Armor Class instead of +2, and no disadvantage on Stealth checks. Your Armor Class and Stealth on the sheet include it.',
      'If a choice has nothing left to pick from, New character and Level Up no longer hold you up on it.',
    ],
  },
  {
    date: '2026-12-10',
    title: 'Subclasses can give skills, tools and languages',
    items: [
      'A subclass in your content pack can now give skills, tools and languages, or let you choose them, for example two skills from a short list, a language, or one kind of artisan’s tools. Chosen skills can also get expertise (double proficiency bonus).',
      'A subclass of a spellcasting class can let you choose cantrips, from its own class’s list or another class’s. They use your class’s spellcasting ability and don’t count against your cantrips known.',
      'You choose them when you take the subclass, in New character or Level Up, or later on the Features card. They are on the “Rules the app applies” step of the subclass form (cantrips on the Spells step).',
    ],
  },
  {
    date: '2026-12-09',
    title: 'Feats from your race, and more feat rules',
    items: [
      'A race or subrace in your content pack can now give a feat at 1st level. New character then asks for it after your ability scores, so its prerequisites are checked, and asks for anything the feat lets you choose. You can also leave it and add it later.',
      'A feat can let you pick skills or tools in any mix, such as three skills, or two skills and a tool.',
      'A feat’s limited uses can join a counter you already have from somewhere else. For example, a feat’s extra die can be added to your Superiority Dice, instead of getting a counter of its own.',
      'Vehicles (land) and Vehicles (water) are now in the tool lists, for feats and races that let you pick any tool.',
    ],
  },
  {
    date: '2026-12-09',
    title: 'Content pack feats follow more of their rules',
    items: [
      'A feat in your content pack can now say which class’s spell list its cantrips and spells come from, for example a feat that teaches wizard magic. Only spells from that list are offered, and each feat uses its own spellcasting ability, even if you have two such feats.',
      'Feats can now need the ability to cast at least one spell, proficiency with light, medium or heavy armor, or one of two ability scores (for example Intelligence or Wisdom 13). The feat list says why you can’t take one yet.',
      'A feat can be marked “Can be taken more than once”. Each time you take it, it can give you another pick from an option list, such as a different damage type.',
      'Spells you already picked for a feat are kept, as long as they are on its list.',
    ],
  },
  {
    date: '2026-12-09',
    title: 'Small wording fix',
    items: [
      'Spells with an Intelligence save now say "Targets make an Intelligence saving throw" (it said "a Intelligence"). Divine Smite with an 8th-level slot says "an" too.',
    ],
  },
  {
    date: '2026-12-09',
    title: 'Features open and close',
    items: [
      'On the Features card, each feature now shows just its name and where it comes from. Open one to read what it does: click it, or press Enter or Space.',
      'Show all text opens every feature at once, and Hide all text closes them again. The ones you open stay open while you use the sheet.',
    ],
  },
  {
    date: '2026-12-09',
    title: 'Look back at your last ten rolls',
    items: [
      'On the Combat card, Earlier rolls lists the rolls before your last one, newest first: up to nine more, so you can check the last ten in a fight. Each shows what you rolled, the total and the dice.',
      'The list scrolls in its own box. With a keyboard, press Tab to reach it, then the arrow keys to scroll. The rolls are kept until you reload the page or change character.',
    ],
  },
  {
    date: '2026-12-09',
    title: 'Ammunition counts down as you attack',
    items: [
      'A bow, crossbow or sling now uses up its ammunition: each Roll to hit takes one from your arrows, bolts or sling bullets, and says how many are left. With none left, it tells you instead of rolling, because you need ammunition to attack.',
      'Add your ammunition as an item that is used up (for example Arrows, 20). The app finds it by its name, or choose it under the attack on the Combat card. Choose Not counted to keep track yourself.',
      'After a battle, press Recover to get back half of what you used, as the rules allow.',
    ],
  },
  {
    date: '2026-12-09',
    title: 'Your subclass at the top of the page',
    items: [
      'The Level box at the top of the page now shows each class with its subclass, like “Barbarian 3: Path of the Berserker”, one line per class, with your total level under them.',
      'On the Features card, a content pack subclass’s table has a heading of its own, with the subclass and class level, so its numbers no longer look like part of the next class’s table.',
    ],
  },
  {
    date: '2026-12-09',
    title: 'Subclasses with their own table',
    items: [
      'A subclass in a content pack can have its own table, like a class: numbers or dice that change with your level, such as superiority dice. It shows on the Features card and in Level Up.',
      'A subclass’s limited uses can count from its table, so a counter grows by itself, for example 4 dice at 3rd level and 5 at 7th.',
      'A counter can show its die from the table too, like “Your die: d10.”',
      'Write Unlimited in a class or subclass table, and uses counted from it have no limit from that level.',
    ],
  },
  {
    date: '2026-12-09',
    title: 'Spellcasting for your own classes',
    items: [
      'A class in a content pack can now cast spells. Choose the kind of caster (full, half, a third, or Pact Magic like a Warlock), the spellcasting ability, the level it starts at, and whether it prepares spells or knows a set number.',
      'Type the numbers that change by level, like cantrips known, as a short list: 1: 2, 10: 3.',
      'Choose its spell list: one or more classes’ lists, plus single spells you check. Spells in your packs made for the class are on its list too.',
      'The form shows the spell slots the class gets at each level, so you can check them against your book.',
      'A subclass can bring spellcasting to a class that doesn’t cast, like a fighter or rogue who learns spells.',
      'Spell slots add up the usual way when you multiclass. Pact slots stay apart, unless the class’s book says to add its levels to a Warlock’s: choose that under “With another Pact Magic class”, and the Warlock’s table gives your pact slots.',
    ],
  },
  {
    date: '2026-12-09',
    title: 'Your own classes',
    items: [
      'Content packs can hold whole classes, from a book you own or your own homebrew. Choose one in New character, or as another class in Level Up.',
      'A class has its hit die, saving throws, proficiencies, skills, starting gear and features by level. The app also handles its Ability Score Improvement levels, subclass level, fighting style, limited uses and choices from an option list.',
      'Add columns to the class table, like a die that grows with your level. Limited uses can count from a column, so they grow by themselves.',
      'Add subclasses for your class with Add a subclass. If your character passed the subclass level before the pack had one, press Choose subclass on the Identity card.',    ],
  },
  {
    date: '2026-12-08',
    title: 'Your own races, subraces and lists of options',
    items: [
      'Content packs can hold races. Choose yours in New character, like the races in the free rules. A race can raise ability scores (or let you choose which), set your speed and size, and give skills, languages, tools, armor and weapon proficiencies, traits and natural armor.',
      'A race can give limited uses that grow with your level, cantrips, spells you can cast once per long rest, and choices like a skill, a language or a cantrip from a class’s list.',
      'Add a subrace to your own race, or a new subrace to a race in the free rules, such as another kind of elf.',
      'Option lists hold choices your subclass, feat or race lets you pick, such as a set of combat tricks. Pick them in Level Up, in New character, or with Choose on the Features card.',
      'A feat can also give you Metamagic or a fighting style. A fighting style you already have can’t be picked twice.',
    ],
  },
  {
    date: '2026-12-08',
    title: 'Magic items, and your own feats, backgrounds and items',
    items: [
      'Add an item can now make magic items: a +1 sword, a ring that raises Armor Class, a belt that sets Strength to 19, extra damage dice, charges, and your own description.',
      'Weapons and armor that aren’t in the free rules can be added with their own numbers.',
      'Every item has an Edit button. Rename it, add a bonus or change how many you have.',
      'Magic items that need attunement have an Attune button. You can be attuned to three at once, and the bonus counts only while the item is equipped and attuned.',
      'The Content packs page is easier to find: press Content packs on the Characters page or in Help.',
      'Content packs can hold feats, backgrounds and items too. Choose your feats in Level Up, or press Add a feat on the Features card if your DM gives you one.',
      'Your hit point maximum follows your feats and items: it goes up when an item raises your Constitution, and back down when you take the item off.',
      'Fixed: a magic weapon’s bonus used to count for all your weapons. Now it counts only for that weapon.',
      'Fixed: pressing Undo after a Level Up put your hit point maximum back to the old level’s.',
    ],
  },
  {
    date: '2026-12-08',
    title: 'Add your own subclasses and spells',
    items: [
      'New Content packs page (linked from Characters and Help): type in subclasses and spells from a book you own, or your own homebrew. They are saved in your browser only.',
      'Features show up at the right level. The app can also apply proficiencies, critical hits on 19 or 18, limited uses, always prepared spells and extra spells to choose from.',
      'Your spells can be chosen and cast like the others, with their attack, save, damage and healing rolls.',
      'Level Up asks which subclass you want when you have more than one. Already past that level? Use Change subclass on the Identity card.',
      'Export a pack to a file to keep a copy or move it to another device, and turn packs on and off.',
      'Fixed: Warlocks of the Fiend can now choose their patron’s extra spells, such as burning hands and fireball.',
    ],
  },
  {
    date: '2026-12-08',
    title: 'Your initiative stays on screen, and Halflings get lucky',
    items: [
      'After you roll initiative, the total stays next to the button on the Combat card, even if you attack, take damage or reload the page. It also shows on the closed card, and at the top if you chose Initiative as a header stat.',
      'A short or long rest clears it, or press Clear. Rolling again replaces it.',
      'Rolling real dice? Press “Enter a roll” under Initiative and type the number on the die. Your bonus is added for you.',
      'Halfling Lucky: a 1 on an attack, check or save is rerolled for you, and the result says so. Dice you roll with the Roll button are left alone.',
      'Weapons show their range once, and the rest reminder only mentions spell slots you have.',
    ],
  },
  {
    date: '2026-12-08',
    title: 'Multiclassing',
    items: [
      'Level Up can now put a level into another class. Press “Choose another class” on the first step. You see what each class would give you, and why a class isn’t open to you yet (for example “Rogue needs Dexterity 13”).',
      'With two or more classes, Level Up asks which class gains the level.',
      'Spellcasting has a section for each class with its own ability, save DC, attack bonus and spells. Your classes share their spell slots, and a Warlock’s pact slots are listed beside them.',
      'Hit dice are counted by size, with a button for each. A long rest gives back the largest dice first.',
      'Class powers, features and uses go by the level in their own class. Your proficiency bonus and cantrip damage go by your total level.',
      'Level Up shows where the average hit points come from: a d6 averages 3.5, and the rules round it up to 4.',
      'Characters with one class work as before, and your saved characters don’t change.',
      'Fixed: a High Elf’s extra cantrip now uses Intelligence, whatever your class.',
      'Fixed: in rare cases, closing a dialog lost your place on the keyboard.',
    ],
  },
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
