// Lentera Lagoon — the lagoon's fish, baits, tackle and day quests.
// Every name here is invented for this game; values drive the shop and logbook.
export const SPECIES = [
  { id:'sardine', name:'Ember Sardine',  hue:28,  body:'#f2a65a', belly:'#ffe3b3', fin:'#c96f2e', pattern:'stripe',
    minKg:0.1, maxKg:0.6, value:6,   depth:0.25, fight:0.35, rarity:1.0, note:'Flashes like a struck match under the dock.' },
  { id:'perch',   name:'Lantern Perch',  hue:46,  body:'#f6c453', belly:'#fff3c4', fin:'#d98e2b', pattern:'bars',
    minKg:0.3, maxKg:1.4, value:11,  depth:0.4,  fight:0.5,  rarity:0.9, note:'Its belly glows when the mist comes in.' },
  { id:'mullet',  name:'Mist Mullet',    hue:200, body:'#7fb3c8', belly:'#e8f4f8', fin:'#4a7d94', pattern:'plain',
    minKg:0.4, maxKg:2.0, value:14,  depth:0.35, fight:0.65, rarity:0.85, note:'Leaps twice, always twice, at first light.' },
  { id:'catfish', name:'Coconut Catfish',hue:150, body:'#5f8f6e', belly:'#d9ecd2', fin:'#3d6349', pattern:'spots',
    minKg:0.8, maxKg:4.5, value:24,  depth:0.85, fight:0.9,  rarity:0.62, note:'Whiskers long enough to braid. Do not.' },
  { id:'snapper', name:'Coral Snapper',  hue:8,   body:'#e4572e', belly:'#ffd9c2', fin:'#a83a1c', pattern:'stripe',
    minKg:0.7, maxKg:3.8, value:30,  depth:0.6,  fight:1.05, rarity:0.55, note:'Bites hardest where the reef shelf drops.' },
  { id:'eel',     name:'Ribbon Eel',     hue:265, body:'#7c5cbf', belly:'#e2d6ff', fin:'#523a8a', pattern:'ribbon',
    minKg:0.5, maxKg:2.6, value:38,  depth:0.75, fight:1.2,  rarity:0.42, note:'Ties itself in knots to escape. Sometimes works.' },
  { id:'trevally',name:'Storm Trevally', hue:215, body:'#4a6fa5', belly:'#dbe7f5', fin:'#2e4a73', pattern:'plain',
    minKg:1.2, maxKg:6.5, value:52,  depth:0.5,  fight:1.45, rarity:0.34, note:'Arrives with the wind and leaves with your line.' },
  { id:'koi',     name:'Dawn Koi',       hue:18,  body:'#f7f3ea', belly:'#ffffff', fin:'#e4572e', pattern:'koi',
    minKg:1.0, maxKg:5.0, value:85,  depth:0.45, fight:1.1,  rarity:0.2,  note:'Said to grant one small, reasonable wish.' },
  { id:'grouper', name:'Old Grouper',    hue:95,  body:'#6b7f4e', belly:'#e6ecd4', fin:'#47563a', pattern:'spots',
    minKg:2.5, maxKg:11,  value:110, depth:0.92, fight:1.7,  rarity:0.16, note:'Older than the dock. Acts like it.' },
  { id:'sailfin', name:'Golden Sailfin', hue:44,  body:'#ffd23f', belly:'#fff7d6', fin:'#e09f1f', pattern:'sail',
    minKg:1.5, maxKg:7.5, value:180, depth:0.55, fight:1.9,  rarity:0.07, note:'The lagoon legend. The shopkeeper pays double.' },
];

export const BAITS = [
  { id:'crumb',  name:'Rice Crumb',    cost:0,  lure:1.0,  rare:1.0,  desc:'Free. The sardines approve.' },
  { id:'shrimp', name:'Pink Shrimp',   cost:18, lure:1.35, rare:1.25, desc:'Bites come faster, fish come bigger.' },
  { id:'glow',   name:'Glow Grub',     cost:42, lure:1.6,  rare:1.8,  desc:'Shines in deep water. Rare fish notice.' },
  { id:'feast',  name:'Festival Feast',cost:90, lure:2.0,  rare:2.6,  desc:'A tiny banquet on a hook.' },
];

export const TACKLE = [
  { id:'rod',     name:'Bamboo Rod',     max:5, base:25, desc:'+cast power, +reel speed' },
  { id:'line',    name:'Braided Line',   max:5, base:22, desc:'+tension limit before it snaps' },
  { id:'lantern', name:'Paper Lantern',  max:5, base:20, desc:'+luck: rarer fish, calmer bites' },
  { id:'basket',  name:'Woven Basket',   max:5, base:16, desc:'+day length, +combo value' },
];

export const QUESTS = [
  { id:'q1', text:'Land 5 fish',            goal:5,  reward:30, metric:'caught' },
  { id:'q2', text:'Catch 6 kg in one fish', goal:6,  reward:60, metric:'heaviest' },
  { id:'q3', text:'Find 5 different species',goal:5, reward:80, metric:'species' },
  { id:'q4', text:'Earn 250 coins in a day',goal:250,reward:70, metric:'earned' },
];

export function pickSpecies(rand, depth01, rareBoost) {
  let total = 0;
  const weights = SPECIES.map((s) => {
    const depthFit = Math.max(0.12, 1 - Math.abs(s.depth - depth01) * 1.5);
    const w = s.rarity * depthFit * (s.rarity < 0.45 ? rareBoost : 1);
    total += w;
    return w;
  });
  let roll = rand() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

export function rollWeight(rand, species) {
  const t = Math.pow(rand(), 1.6);
  return +(species.minKg + (species.maxKg - species.minKg) * t).toFixed(2);
}

export function fishPrice(species, kg, combo) {
  const sizeBonus = 1 + (kg / species.maxKg) * 0.9;
  return Math.max(1, Math.round(species.value * sizeBonus * (1 + combo * 0.08)));
}
