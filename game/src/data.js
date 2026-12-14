// Tide & Tackle — the game's catalogue: 24 fish species, 6 fishing spots,
// 16 pieces of gear, 12 quests and the weather table. Every number the
// economy and the catch roller use lives here so the rules stay readable.

// rarity: 0 common, 1 uncommon, 2 rare, 3 epic, 4 legendary
// spots: indexes into SPOTS where the species swims; kg: [min, max] weight;
// fight: 0..1 how hard it pulls; hue/shape drive the code-drawn art.
export const SPECIES = [
  { name: 'Sardine',        rarity: 0, kg: [0.1, 0.4],   coins: 6,    fight: 0.08, hue: 205, shape: 'slim',  spots: [0, 1, 2, 3, 4, 5] },
  { name: 'Mackerel',       rarity: 0, kg: [0.3, 0.9],   coins: 11,   fight: 0.16, hue: 190, shape: 'slim',  spots: [0, 1, 3, 5] },
  { name: 'Perch',          rarity: 0, kg: [0.4, 1.4],   coins: 14,   fight: 0.18, hue: 95,  shape: 'round', spots: [0, 2] },
  { name: 'Sea Bream',      rarity: 0, kg: [0.5, 1.8],   coins: 18,   fight: 0.22, hue: 35,  shape: 'round', spots: [0, 1, 4] },
  { name: 'Rainbow Trout',  rarity: 1, kg: [0.6, 2.6],   coins: 34,   fight: 0.34, hue: 320, shape: 'slim',  spots: [2] },
  { name: 'Red Mullet',     rarity: 1, kg: [0.4, 1.2],   coins: 38,   fight: 0.26, hue: 8,   shape: 'round', spots: [1, 4] },
  { name: 'Grey Mullet',    rarity: 1, kg: [0.8, 3.0],   coins: 42,   fight: 0.38, hue: 150, shape: 'slim',  spots: [0, 3] },
  { name: 'Bass',           rarity: 1, kg: [0.9, 4.2],   coins: 55,   fight: 0.46, hue: 130, shape: 'round', spots: [0, 1, 3] },
  { name: 'Pike',           rarity: 1, kg: [1.2, 6.5],   coins: 64,   fight: 0.52, hue: 80,  shape: 'long',  spots: [2] },
  { name: 'Coral Grouper',  rarity: 2, kg: [1.5, 7.0],   coins: 110,  fight: 0.55, hue: 18,  shape: 'round', spots: [4] },
  { name: 'Bluefin Tuna',   rarity: 2, kg: [4.0, 28.0],  coins: 180,  fight: 0.72, hue: 215, shape: 'slim',  spots: [3, 5] },
  { name: 'Golden Koi',     rarity: 2, kg: [0.8, 3.4],   coins: 210,  fight: 0.40, hue: 45,  shape: 'round', spots: [2] },
  { name: 'Swordfish',      rarity: 2, kg: [6.0, 42.0],  coins: 240,  fight: 0.78, hue: 235, shape: 'long',  spots: [5] },
  { name: 'Lantern Angler', rarity: 2, kg: [0.7, 2.8],   coins: 260,  fight: 0.48, hue: 265, shape: 'round', spots: [5] },
  { name: 'Crimson Snapper',rarity: 2, kg: [1.0, 5.5],   coins: 150,  fight: 0.58, hue: 350, shape: 'round', spots: [4, 1] },
  { name: 'Mahi-Mahi',      rarity: 3, kg: [3.0, 18.0],  coins: 340,  fight: 0.74, hue: 55,  shape: 'slim',  spots: [3, 4] },
  { name: 'Giant Trevally', rarity: 3, kg: [5.0, 32.0],  coins: 420,  fight: 0.82, hue: 175, shape: 'round', spots: [4, 5] },
  { name: 'Opah',           rarity: 3, kg: [8.0, 45.0],  coins: 520,  fight: 0.76, hue: 25,  shape: 'round', spots: [5] },
  { name: 'Silver Sturgeon',rarity: 3, kg: [6.0, 38.0],  coins: 560,  fight: 0.80, hue: 220, shape: 'long',  spots: [2, 3] },
  { name: 'Ember Eel',      rarity: 3, kg: [1.2, 6.0],   coins: 480,  fight: 0.66, hue: 15,  shape: 'long',  spots: [5, 1] },
  { name: 'Moonlit Marlin', rarity: 4, kg: [25.0, 120.0],coins: 1500, fight: 0.95, hue: 255, shape: 'long',  spots: [5] },
  { name: 'Aurora Salmon',  rarity: 4, kg: [4.0, 16.0],  coins: 1250, fight: 0.84, hue: 160, shape: 'slim',  spots: [2, 3] },
  { name: 'King of Tides',  rarity: 4, kg: [18.0, 90.0], coins: 2200, fight: 0.98, hue: 48,  shape: 'round', spots: [3, 4, 5] },
  { name: 'Glass Leviathan',rarity: 4, kg: [40.0, 200.0],coins: 3000, fight: 1.00, hue: 195, shape: 'long',  spots: [5] },
];

export const RARITY = [
  { label: 'Common',    color: '#b8c7d9', weight: 100 },
  { label: 'Uncommon',  color: '#7ee787', weight: 46 },
  { label: 'Rare',      color: '#58a6ff', weight: 17 },
  { label: 'Epic',      color: '#d2a8ff', weight: 6 },
  { label: 'LEGENDARY', color: '#ffd33d', weight: 1.6 },
];

// Six spots, each with its own sky/water palette, unlock price and a
// rarity bonus: later water is deeper, darker and richer.
export const SPOTS = [
  { name: 'Sunny Pier',      unlock: 0,    bonus: 1.0, sky: ['#ffd9a0', '#ff9e7d', '#7ec8e3'], water: ['#2e9db8', '#14607e'], hill: '#5b7f6e', note: 'Calm water, friendly fish' },
  { name: 'Coral Cove',      unlock: 350,  bonus: 1.35, sky: ['#ffe9b8', '#ffb27d', '#8fd8d2'], water: ['#25b8a8', '#0d6e74'], hill: '#4e8a72', note: 'Snapper over bright coral' },
  { name: 'Mistral Lake',    unlock: 800,  bonus: 1.7, sky: ['#cfd8ff', '#f2c6de', '#a8c8ec'], water: ['#3a7ca5', '#1c4468'], hill: '#4a6284', note: 'Trout, pike and golden koi' },
  { name: 'Stormbreak Bay',  unlock: 1800, bonus: 2.2, sky: ['#f7c59f', '#e8836b', '#5d7fa8'], water: ['#27618c', '#103a5c'], hill: '#3d5468', note: 'Tuna run with the swell' },
  { name: 'Ember Reef',      unlock: 3600, bonus: 2.9, sky: ['#ffd2a1', '#ff8f6b', '#6b8fc4'], water: ['#1d7f96', '#0a4a63'], hill: '#54486e', note: 'Grouper guard the warm reef' },
  { name: 'Abyssal Trench',  unlock: 7000, bonus: 4.0, sky: ['#8d7fc4', '#4a4a8a', '#1d2a52'], water: ['#144a75', '#061f3d'], hill: '#232c52', note: 'Legends rise after dark' },
];

// 16 upgrades in 4 families. stat multiplies the named rule.
export const GEAR = [
  { id: 'rod1', family: 'Rod',  name: 'Bamboo Rod',      price: 0,    stat: 'power',    mult: 1.00, blurb: 'Grandpa swore by it' },
  { id: 'rod2', family: 'Rod',  name: 'Carbon Rod',      price: 300,  stat: 'power',    mult: 1.25, blurb: '+25% cast distance' },
  { id: 'rod3', family: 'Rod',  name: 'Titan Rod',       price: 1400, stat: 'power',    mult: 1.55, blurb: '+55% cast distance' },
  { id: 'rod4', family: 'Rod',  name: 'Aurora Rod',      price: 5200, stat: 'power',    mult: 2.00, blurb: 'Double cast distance' },
  { id: 'line1', family: 'Line', name: 'Cotton Line',    price: 0,    stat: 'strength', mult: 1.00, blurb: 'Snaps if you bully it' },
  { id: 'line2', family: 'Line', name: 'Braided Line',   price: 260,  stat: 'strength', mult: 1.35, blurb: '+35% line strength' },
  { id: 'line3', family: 'Line', name: 'Steel Leader',   price: 1200, stat: 'strength', mult: 1.80, blurb: '+80% line strength' },
  { id: 'line4', family: 'Line', name: 'Dragon Silk',    price: 4600, stat: 'strength', mult: 2.60, blurb: 'Holds a leviathan' },
  { id: 'lure1', family: 'Lure', name: 'Bread Crumb',    price: 0,    stat: 'luck',     mult: 1.00, blurb: 'The ducks approve' },
  { id: 'lure2', family: 'Lure', name: 'Shiny Spoon',    price: 320,  stat: 'luck',     mult: 1.45, blurb: '+45% rare-fish luck' },
  { id: 'lure3', family: 'Lure', name: 'Glow Jig',       price: 1500, stat: 'luck',     mult: 2.10, blurb: 'Double rare-fish luck' },
  { id: 'lure4', family: 'Lure', name: 'Moon Pearl',     price: 5800, stat: 'luck',     mult: 3.20, blurb: 'Legends notice you' },
  { id: 'reel1', family: 'Reel', name: 'Wooden Reel',    price: 0,    stat: 'reel',     mult: 1.00, blurb: 'Creaks, but reels' },
  { id: 'reel2', family: 'Reel', name: 'Brass Reel',     price: 280,  stat: 'reel',     mult: 1.30, blurb: '+30% reel speed' },
  { id: 'reel3', family: 'Reel', name: 'Turbo Reel',     price: 1300, stat: 'reel',     mult: 1.70, blurb: '+70% reel speed' },
  { id: 'reel4', family: 'Reel', name: 'Storm Reel',     price: 5000, stat: 'reel',     mult: 2.30, blurb: 'Outruns a marlin' },
];

// 12 quests; kind keys into the counters the game tracks.
export const QUESTS = [
  { name: 'First Splash',     kind: 'catches',  goal: 1,    reward: 25,   blurb: 'Catch your first fish' },
  { name: 'Pier Regular',     kind: 'catches',  goal: 25,   reward: 150,  blurb: 'Catch 25 fish' },
  { name: 'Century Angler',   kind: 'catches',  goal: 100,  reward: 600,  blurb: 'Catch 100 fish' },
  { name: 'Heavy Hands',      kind: 'kilos',    goal: 50,   reward: 200,  blurb: 'Land 50 kg of fish' },
  { name: 'Ton of Tides',     kind: 'kilos',    goal: 500,  reward: 1200, blurb: 'Land 500 kg of fish' },
  { name: 'Blue Ribbon',      kind: 'rare',     goal: 5,    reward: 300,  blurb: 'Catch 5 rare-or-better fish' },
  { name: 'Purple Haze',      kind: 'epic',     goal: 3,    reward: 800,  blurb: 'Catch 3 epic-or-better fish' },
  { name: 'Living Legend',    kind: 'legendary',goal: 1,    reward: 2500, blurb: 'Catch a LEGENDARY fish' },
  { name: 'Perfect Hook',     kind: 'perfects', goal: 10,   reward: 350,  blurb: 'Hook 10 fish in the gold zone' },
  { name: 'Hot Streak',       kind: 'combo',    goal: 8,    reward: 400,  blurb: 'Reach an 8-catch combo' },
  { name: 'Species Scholar',  kind: 'species',  goal: 15,   reward: 900,  blurb: 'Record 15 species in the journal' },
  { name: 'Full Atlas',       kind: 'species',  goal: 24,   reward: 4000, blurb: 'Record all 24 species' },
];

export const WEATHER = [
  { name: 'Sunny',  icon: '☀', luck: 1.0, bite: 1.0 },
  { name: 'Breezy', icon: '≋', luck: 1.15, bite: 1.1 },
  { name: 'Rainy',  icon: '☂', luck: 1.35, bite: 1.25 },
  { name: 'Golden Hour', icon: '✦', luck: 1.6, bite: 1.15 },
  { name: 'Stormy', icon: 'ϟ', luck: 1.9, bite: 0.85 },
];

// The day runs 06:00 -> 20:00; the clock ticks while you fish.
export const DAY_START = 6 * 60;
export const DAY_END = 20 * 60;

export function fmt(n) {
  return Math.round(n).toLocaleString('en-US');
}

export function clockLabel(minutes) {
  const h = Math.floor(minutes / 60);
  const m = Math.floor(minutes % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
