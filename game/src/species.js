// Lentera Lagoon species table: eleven invented lagoon fish, three depth zones.
export const ZONES = [
  { id: 'shallows', name: 'Shallows', hint: 'fast bites, small fish', minX: 350, maxX: 610 },
  { id: 'reef', name: 'Lantern Reef', hint: 'coral fish, fair fights', minX: 610, maxX: 905 },
  { id: 'deep', name: 'Deep Channel', hint: 'slow bites, monsters', minX: 905, maxX: 1210 },
];
export const SPECIES = [
  { id:'ember', name:'Ember Sardine', zone:'shallows', weight:30, kg:[0.2,0.9], price:14, power:0.35, speed:1.2,
    body:'#f28c4b', belly:'#ffd9a0', accent:'#c2410c', pattern:'stripes', note:'Glows like a coal when it turns in dawn light.' },
  { id:'paperfin', name:'Paperfin Minnow', zone:'shallows', weight:26, kg:[0.15,0.7], price:16, power:0.3, speed:1.5,
    body:'#f6e7c8', belly:'#fffaf0', accent:'#d97706', pattern:'spots', note:'Fins thin as festival paper; folds flat to escape.' },
  { id:'ribbon', name:'Teal Ribbonfish', zone:'shallows', weight:18, kg:[0.6,2.0], price:20, power:0.55, speed:1.35,
    body:'#2dd4bf', belly:'#ccfbf1', accent:'#0f766e', pattern:'band', note:'Swims in loops, tying itself into loose knots.' },
  { id:'coral', name:'Coral Lanternfish', zone:'reef', weight:24, kg:[0.8,2.6], price:26, power:0.7, speed:1.0,
    body:'#fb7185', belly:'#ffe4e6', accent:'#be123c', pattern:'spots', note:'Carries a rosy light under its chin at dusk.' },
  { id:'moray', name:'Indigo Ribbon Moray', zone:'reef', weight:16, kg:[1.5,4.2], price:30, power:0.95, speed:0.9,
    body:'#6366f1', belly:'#c7d2fe', accent:'#312e81', pattern:'band', note:'Lives in old lantern frames sunk on the reef.' },
  { id:'copper', name:'Copper Sailback', zone:'reef', weight:13, kg:[2.0,5.4], price:34, power:1.1, speed:1.05,
    body:'#d97706', belly:'#fde68a', accent:'#92400e', pattern:'sail', note:'Raises a copper sail to ride the lagoon current.' },
  { id:'moon', name:'Moonspotted Grouper', zone:'deep', weight:20, kg:[2.5,7.5], price:36, power:1.25, speed:0.8,
    body:'#64748b', belly:'#e2e8f0', accent:'#facc15', pattern:'spots', note:'Pale moons along its flank wax with its age.' },
  { id:'velvet', name:'Velvet Paddlefish', zone:'deep', weight:13, kg:[3.5,9.5], price:42, power:1.45, speed:0.85,
    body:'#7c3aed', belly:'#ddd6fe', accent:'#4c1d95', pattern:'stripes', note:'Sweeps a velvet paddle through plankton clouds.' },
  { id:'prism', name:'Prism Sailfish', zone:'deep', weight:6, kg:[5,13], price:58, power:1.8, speed:1.5,
    body:'#38bdf8', belly:'#e0f2fe', accent:'#f472b6', pattern:'sail', note:'Its sail splits sunlight into a travelling rainbow.' },
  { id:'leviathan', name:'Lantern Leviathan', zone:'deep', weight:0.7, kg:[14,26], price:160, power:2.6, speed:1.1,
    body:'#134e4a', belly:'#99f6e4', accent:'#f59e0b', pattern:'sail', note:'A living lantern reef. It only rises when the frenzy bells ring.' },
  { id:'golden', name:'Golden Sailfin', zone:'deep', weight:2.2, kg:[7,18], price:95, power:2.2, speed:1.25,
    body:'#f59e0b', belly:'#fef3c7', accent:'#b45309', pattern:'sail', note:'The lagoon legend. One perfect dusk in a hundred.' },
];
export const BAITS = [
  { name:'Dock Crumb', price:0, bite:1, rare:1, blurb:'free, honest, shallow' },
  { name:'Pink Shrimp', price:18, bite:1.35, rare:1.3, blurb:'reef fish love it' },
  { name:'Glow Grub', price:34, bite:1.2, rare:2.1, blurb:'calls the deep up' },
  { name:'Festival Feast', price:70, bite:1.7, rare:3.2, blurb:'a banquet on a hook' },
];
export const QUESTS = [
  { id:'five', name:'First Basket', goal:5, reward:40, unit:'fish landed' },
  { id:'monster', name:'Monster of the Channel', goal:6, reward:90, unit:'kg single fish' },
  { id:'variety', name:'Lagoon Naturalist', goal:5, reward:80, unit:'species logged' },
  { id:'rich', name:'Lantern Fund', goal:250, reward:120, unit:'coins earned' },
];
export function zoneForX(x) {
  if (x < ZONES[1].minX) return ZONES[0];
  if (x < ZONES[2].minX) return ZONES[1];
  return ZONES[2];
}
export function pickSpecies(zoneId, rng, rareBoost) {
  const pool = SPECIES.filter((s) => s.zone === zoneId || (zoneId === 'reef' && s.id === 'ribbon') || (zoneId === 'deep' && s.id === 'copper'));
  let total = 0;
  const weights = pool.map((s) => {
    const w = s.weight * (s.price > 40 ? rareBoost : 1);
    total += w; return w;
  });
  let roll = rng() * total;
  for (let i = 0; i < pool.length; i++) { roll -= weights[i]; if (roll <= 0) return pool[i]; }
  return pool[pool.length - 1];
}
export function rarityOf(sp) {
  if (sp.id === 'leviathan' || sp.id === 'golden') return { label: 'LEGENDARY', color: '#f59e0b' };
  if (sp.price >= 50) return { label: 'EPIC', color: '#c084fc' };
  if (sp.price >= 30) return { label: 'RARE', color: '#38bdf8' };
  return { label: 'COMMON', color: '#cbd5e1' };
}
