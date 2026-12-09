// Runs before the app, after tests/fixtures/kira.js (see tests/run.sh). Plants saved data for the saved-data suite.
// Every variant starts from empty storage (the fixture's Kira is removed) with the tutorial marked as seen.
localStorage.clear();
localStorage.setItem('wasd.tutorialSeen.v1', '1');
const q = location.search;
// The device's dark setting: on for ?badroster, off for the rest, whatever this computer uses.
window.matchMedia = (query) => ({ matches: q.includes('badroster') && /color-scheme: dark/.test(query), media: query, addEventListener() {}, removeEventListener() {} });
if (q.includes('old=1')) {
  // A character saved by the very first data-model draft (armor under combat, equipment as plain strings).
  localStorage.setItem('wasd.character.v1', JSON.stringify({
    identity: { name: 'Kira', race: 'Human', className: 'Rogue', subclass: 'Thief', level: 4, background: 'Criminal', alignment: 'Chaotic Good', experience: 2700 },
    abilityScores: { str: 10, dex: 16, con: 14, int: 12, wis: 12, cha: 14 },
    proficiencies: { saves: ['dex', 'int'], skills: { Stealth: 'expertise' } },
    combat: {
      armor: { name: 'Studded leather', base: 12, maxDex: null }, shield: false,
      hp: { current: 20, max: 31, temp: 0 }, hitDie: 8, speed: 30,
      attacks: [{ name: 'Shortsword', ability: 'finesse', damageDice: '1d6', damageType: 'piercing' }],
    },
    spellcasting: null,
    equipment: { armor: 'Studded leather', weapons: ['Shortsword'], items: ['Crowbar'], coins: { cp: 0, sp: 0, gp: 5, pp: 0 } },
    features: [], traits: { personality: '', ideal: '', bond: '', flaw: '' }, backstory: '',
  }));
} else if (q.includes('v2=1')) {
  // One character saved by the version before the Characters list (2026-11-23): must move into the list.
  const k = JSON.parse(JSON.stringify(window.KIRA));
  k.combat.hp.current = 12;
  localStorage.setItem('wasd.character.v2', JSON.stringify(k));
} else if (q.includes('badjson=1')) {
  localStorage.setItem('wasd.roster.v1', '{not json');
  localStorage.setItem('wasd.settings.v1', '{"theme":"neon"}');
  localStorage.setItem('wasd.cardOrder.v1', '["combat","combat"]');
} else if (q.includes('badroster=1')) {
  // One good character, one broken one, and an active id that doesn't exist.
  localStorage.setItem('wasd.roster.v1', JSON.stringify({
    active: 'gone',
    characters: [{ id: 'broken', raw: { schema: 2, identity: {} }, history: [] }, { id: 'newer', raw: { ...window.KIRA, schema: 99 }, history: [] }, { id: 'kira', raw: window.KIRA, history: [{ level: 3, raw: { nope: 1 } }] }],
  }));
}
