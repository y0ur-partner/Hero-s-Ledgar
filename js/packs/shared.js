/*
 * shared.js: what the content pack files share: the free rules' data as it was before any pack, the limits, the allowed
 * values and small helpers. Everything goes through WASD.packParts, which only the files in js/packs/ use; the rest of
 * the app uses WASD.packs (packs.js). They load in this order: shared, check-parts, check-classes, check-content,
 * check-pack, build, packs. What a pack file looks like: docs/content-pack-format.md.
 */
window.WASD.packParts = {};
(function (WASD) {
  'use strict';

  const KEY = 'wasd.packs.v1';
  const FORMAT = 'heros-ledger-pack';
  const VERSION = 1;
  const MAX = { packs: 50, classes: 50, subclasses: 200, classOptions: 300, spells: 1000, feats: 300, backgrounds: 200, items: 1000, races: 200, subraces: 300, lists: 100, conditions: 200, options: 100, name: 60, line: 200, text: 8000 };
  const SRD_CLASSES = WASD.classData;
  const SRD_MULTICLASS = WASD.MULTICLASS;
  const SRD_SPELLS = WASD.spells;
  const SRD_FEATS = WASD.FEATS;
  const SRD_BACKGROUNDS = WASD.backgrounds;
  const SRD_RACES = WASD.raceData;
  const SRD_STYLES = WASD.FIGHTING_STYLES;
  const SRD_GROUPS = WASD.CHOICE_GROUPS;
  const SRD_ORDER = WASD.CHOICE_ORDER;
  // The free rules' lists a subclass, feat or race can let you choose from, and their choice groups.
  const SRD_LISTS = { Metamagic: 'metamagic', 'Fighting Style': 'extraFightingStyle' };
  // The free rules' class picks a pack list can add options to (addsTo).
  // A list can also add to another pack's list (Maneuvers): addsTo is then that list's name.
  const ADDABLE_LISTS = { 'Eldritch Invocations': 'invocations', Metamagic: 'metamagic', 'Pact Boon': 'pactBoon', 'Fighting Style': 'extraFightingStyle' };
  const PACTS = ['chain', 'blade', 'tome'];
  const CASTS = ['atWill', 'once', 'free'];
  const SCHOOLS = ['abjuration', 'conjuration', 'divination', 'enchantment', 'evocation', 'illusion', 'necromancy', 'transmutation'];
  const DAMAGE = ['acid', 'bludgeoning', 'cold', 'fire', 'force', 'lightning', 'necrotic', 'piercing', 'poison', 'psychic', 'radiant', 'slashing', 'thunder'];
  const ARMOR = ['light', 'medium', 'heavy', 'shield'];
  const WEAPONS = ['simple', 'martial'];
  const ABILITIES = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
  const ABILITY_NAMES = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
  const DIE_SIZES = ['d4', 'd6', 'd8', 'd10', 'd12'];
  const SKILLS = WASD.rules.SKILLS.map((s) => s.name);
  const STATS = Object.keys(WASD.rules.STAT_LABELS);
  const ITEM_KINDS = ['weapon', 'armor', 'shield', 'accessory', 'gear'];
  // What a feat or background lets you pick, and the choice group (js/data/choices.js) that asks for it.
  const FEAT_PICKS = { skills: 'featSkills', skillsOrTools: 'featSkillsOrTools', expertise: 'featExpertise', tools: 'featTools', languages: 'featLanguages', weapons: 'featWeapons', cantrips: 'featCantrips', spells: 'featSpells', invocations: '' };
  const BACKGROUND_PICKS = { skills: '', languages: 'backgroundLanguages', artisan: 'backgroundArtisan', instruments: 'backgroundInstruments', gaming: 'backgroundGaming' };
  // (A background's skill picks get a choice group of their own: rebuild, id background-<name>-skills.)
  // A race's skill picks are chosen on the Race step of New character (skillPicks), like the Half-Elf's.
  const RACE_PICKS = { skills: '', languages: 'extraLanguage', tools: 'raceTools', cantrips: 'raceCantrips' };
  // A subclass's picks each get a choice group of their own (rebuild): ids sub-<class>--<subclass>-<kind>.
  const SUBCLASS_PICKS = { skills: 1, languages: 1, tools: 1, cantrips: 1, weapons: 1, skillOrLanguage: 1 };
  const WEAPON_PROPS = ['ammunition', 'finesse', 'heavy', 'light', 'loading', 'reach', 'special', 'thrown', 'two-handed', 'versatile'];
  // An optional class feature's picks: a choice group each (rebuild), ids opt-<class>--<feature>-<kind>.
  const OPTION_PICKS = { skills: 'skill', expertise: 'expertise', languages: 'language', tools: 'tool' };
  const HIT_DICE = [6, 8, 10, 12];
  const DEFAULT_ASI = [4, 8, 12, 16, 19];
  const CASTER_TYPES = ['full', 'half', 'halfUp', 'third', 'pact'];
  const PREPARE = ['known', 'level', 'halfLevel'];
  const PACT_SHARES = ['third', 'half', 'all']; // WASD.PACT_SHARE in js/data/multiclass.js
  const BAD = /[<>`]/; // the same rule as character import

  const clone = (o) => JSON.parse(JSON.stringify(o));
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  /** Two names are the same when their slugs are: "Dark One's" and "dark one’s". Any alphabet works. */
  const slug = WASD.slug;
  const same = (a, b) => slug(a) === slug(b);
  const newId = () => `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
  /** The SRD's class data, or null for any other name (a pack class, or one like "constructor"). */
  const classOf = (name) => (typeof name === 'string' && own(SRD_CLASSES, name) ? SRD_CLASSES[name] : null);

  Object.assign(WASD.packParts, { KEY, FORMAT, VERSION, MAX, SRD_CLASSES, SRD_MULTICLASS, SRD_SPELLS, SRD_FEATS, SRD_BACKGROUNDS, SRD_RACES,
    SRD_STYLES, SRD_GROUPS, SRD_ORDER, SRD_LISTS, ADDABLE_LISTS, PACTS, CASTS, SCHOOLS, DAMAGE, ARMOR, WEAPONS, ABILITIES, ABILITY_NAMES, DIE_SIZES,
    SKILLS, STATS, ITEM_KINDS, FEAT_PICKS, BACKGROUND_PICKS, RACE_PICKS, SUBCLASS_PICKS, WEAPON_PROPS, OPTION_PICKS, HIT_DICE, DEFAULT_ASI,
    CASTER_TYPES, PREPARE, PACT_SHARES, BAD, clone, own, slug, same, newId, classOf });
})(window.WASD);
