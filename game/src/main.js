// Tide & Tackle — a complete fishing game: charge a cast, read the bite,
// fight the fish on a tension line, sell the catch, buy better gear, fill
// the 24-species journal across 6 spots, and chase 12 quest medals.
// Keyboard and mouse; every fish, wave and coin is drawn in code.

import { SPECIES, RARITY, SPOTS, GEAR, QUESTS, WEATHER, DAY_START, DAY_END, fmt, clockLabel } from './data.js';
import { panel, text, bar, drawFish, drawSky, drawWater, drawDockAndAngler, drawBoat, splash, coinIcon, medalIcon } from './art.js';
import { ensureAudio, sfx } from './audio.js';

const W = 1280, H = 720, HORIZON = 332;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
let seed = Number(params.get('seed') || 1234567);
function rand() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
function randRange(a, b) { return a + rand() * (b - a); }

// ---------------------------------------------------------------- state
const S = {
  screen: 'fish',           // fish | shop | journal | quests
  phase: 'ready',           // ready charging flying waiting bite reeling caught escaped
  t: 0,
  coins: 120, catches: 0, kilos: 0, combo: 0, bestCombo: 0, perfects: 0,
  rare: 0, epic: 0, legendary: 0,
  day: 1, minutes: DAY_START + 90, weather: 0,
  spot: 0, unlocked: new Set([0]), owned: new Set(['rod1', 'line1', 'lure1', 'reel1']),
  journal: new Map(),       // species index -> { count, best }
  log: [],                  // newest first { species, kg, coins }
  claimed: new Set(),
  power: 0, powerDir: 1, holding: false,
  bobber: { x: 0, y: 0, vx: 0, vy: 0 },
  castDist: 0, biteIn: 0, biteWindow: 0, nibble: 0,
  fight: null,              // { species, kg, dist, maxDist, stamina, tension, surge, surgeIn }
  banner: null,             // { species, kg, coins, until, perfect }
  message: '', messageUntil: 0,
  toasts: [],
  particles: [],
  ambient: [],
  clicks: [],
  daySummary: null,
};

for (let i = 0; i < 9; i++) {
  S.ambient.push({
    x: randRange(360, 1240), y: randRange(HORIZON + 90, H - 70),
    len: randRange(46, 110), dir: rand() < 0.5 ? -1 : 1,
    speed: randRange(14, 34), species: SPECIES[Math.floor(rand() * 10)],
    phase: randRange(0, 9),
  });
}

function gearMult(stat) {
  let best = 1;
  for (const g of GEAR) if (g.stat === stat && S.owned.has(g.id)) best = Math.max(best, g.mult);
  return best;
}
function equipped(stat) {
  let best = null;
  for (const g of GEAR) if (g.stat === stat && S.owned.has(g.id) && (!best || g.mult > best.mult)) best = g;
  return best;
}
function say(msg, secs = 2.4) { S.message = msg; S.messageUntil = S.t + secs; }
function toast(msg) { S.toasts.push({ msg, until: S.t + 3.4 }); }

function save() {
  try {
    localStorage.setItem('tide-and-tackle', JSON.stringify({
      coins: S.coins, catches: S.catches, kilos: S.kilos, day: S.day,
      bestCombo: S.bestCombo, perfects: S.perfects, rare: S.rare, epic: S.epic,
      legendary: S.legendary, spot: S.spot, unlocked: [...S.unlocked],
      owned: [...S.owned], claimed: [...S.claimed],
      journal: [...S.journal.entries()], log: S.log.slice(0, 14),
    }));
  } catch { /* private mode: play unsaved */ }
}
function load() {
  try {
    const raw = localStorage.getItem('tide-and-tackle');
    if (!raw) return;
    const d = JSON.parse(raw);
    Object.assign(S, {
      coins: d.coins, catches: d.catches, kilos: d.kilos, day: d.day,
      bestCombo: d.bestCombo, perfects: d.perfects, rare: d.rare,
      epic: d.epic, legendary: d.legendary, spot: d.spot, log: d.log || [],
    });
    S.unlocked = new Set(d.unlocked); S.owned = new Set(d.owned);
    S.claimed = new Set(d.claimed); S.journal = new Map(d.journal);
  } catch { /* fresh start */ }
}

// ------------------------------------------------------------ catch roller
function rollSpecies() {
  const spot = SPOTS[S.spot];
  const depth = Math.min(1, S.castDist / 70);           // far casts reach rarer water
  const luck = gearMult('luck') * spot.bonus * WEATHER[S.weather].luck * (0.75 + depth * 0.9);
  const pool = SPECIES.map((sp, i) => ({ sp, i })).filter(({ sp }) => sp.spots.includes(S.spot));
  let total = 0;
  const weights = pool.map(({ sp }) => {
    const w = RARITY[sp.rarity].weight * Math.pow(luck, sp.rarity * 0.85);
    total += w;
    return w;
  });
  let roll = rand() * total;
  for (let k = 0; k < pool.length; k++) {
    roll -= weights[k];
    if (roll <= 0) return pool[k].i;
  }
  return pool[0].i;
}

function rollKg(sp) {
  const f = Math.pow(rand(), 1.6);                      // most fish modest, a few monsters
  return sp.kg[0] + (sp.kg[1] - sp.kg[0]) * f;
}

function catchValue(sp, kg) {
  const mid = (sp.kg[0] + sp.kg[1]) / 2;
  const sizeBonus = 0.55 + Math.min(2.2, kg / mid) * 0.55;
  const comboBonus = 1 + Math.min(S.combo, 20) * 0.05;
  return Math.max(2, Math.round(sp.coins * sizeBonus * comboBonus));
}

// ---------------------------------------------------------------- quests
function questProgress(q) {
  switch (q.kind) {
    case 'catches': return S.catches;
    case 'kilos': return Math.floor(S.kilos);
    case 'rare': return S.rare;
    case 'epic': return S.epic;
    case 'legendary': return S.legendary;
    case 'perfects': return S.perfects;
    case 'combo': return S.bestCombo;
    case 'species': return S.journal.size;
    default: return 0;
  }
}
function checkQuests() {
  QUESTS.forEach((q, i) => {
    if (!S.claimed.has(i) && questProgress(q) >= q.goal) {
      S.claimed.add(i);
      S.coins += q.reward;
      toast(`★ Quest complete: ${q.name}  +${fmt(q.reward)} coins`);
      sfx.quest();
    }
  });
}

// ---------------------------------------------------------------- actions
function startCharge() {
  if (S.screen !== 'fish') return;
  if (S.phase === 'ready') { S.phase = 'charging'; S.power = 0; S.powerDir = 1; }
  else if (S.phase === 'bite') hookFish();
  else if (S.phase === 'caught' || S.phase === 'escaped') { S.phase = 'ready'; S.banner = null; }
}

function releaseCast() {
  if (S.phase !== 'charging') return;
  const dist = (14 + S.power * 0.62) * gearMult('power');
  S.castDist = dist;
  const targetX = 470 + dist * 10.5;
  S.bobber = { x: 430, y: HORIZON - 150, vx: (targetX - 430) / 0.95, vy: -330 };
  S.phase = 'flying';
  sfx.cast();
}

function hookFish() {
  const frac = S.biteWindow / 0.95;
  const perfect = frac > 0.52;
  const idx = rollSpecies();
  const sp = SPECIES[idx];
  const kg = rollKg(sp);
  S.fight = {
    idx, species: sp, kg,
    dist: Math.max(10, S.castDist * 0.85), maxDist: Math.max(10, S.castDist * 0.85),
    stamina: 46 + sp.fight * 90 + kg * 0.55,
    tension: perfect ? 22 : 38,
    surge: 0, surgeIn: randRange(1.6, 3.2), perfect,
    leap: 0,
  };
  S.phase = 'reeling';
  if (perfect) { S.perfects++; say('PERFECT HOOK! The fish is stunned.', 1.8); sfx.perfect(); }
  else { say('Hooked! Hold to reel — ease off when tension spikes.', 2.2); sfx.hook(); }
  burst(S.bobber.x, HORIZON + 26, 22, '#ffffff');
}

function landFish() {
  const f = S.fight;
  const coins = catchValue(f.species, f.kg);
  S.coins += coins;
  S.catches++;
  S.kilos += f.kg;
  S.combo++;
  S.bestCombo = Math.max(S.bestCombo, S.combo);
  if (f.species.rarity >= 2) S.rare++;
  if (f.species.rarity >= 3) S.epic++;
  if (f.species.rarity >= 4) S.legendary++;
  const j = S.journal.get(f.idx) || { count: 0, best: 0 };
  const isNew = j.count === 0;
  j.count++; j.best = Math.max(j.best, f.kg);
  S.journal.set(f.idx, j);
  S.log.unshift({ idx: f.idx, kg: f.kg, coins });
  S.log = S.log.slice(0, 14);
  S.banner = { idx: f.idx, species: f.species, kg: f.kg, coins, perfect: f.perfect, isNew, until: S.t + 3.4 };
  S.phase = 'caught';
  S.fight = null;
  burst(640, 330, 42, f.species.rarity >= 3 ? '#ffd33d' : '#bfe9ff');
  sfx.caught(f.species.rarity);
  checkQuests();
  save();
}

function loseFish(reason) {
  S.combo = 0;
  S.phase = 'escaped';
  S.banner = null;
  S.fight = null;
  say(reason, 2.6);
  sfx.snap();
  save();
}

function burst(x, y, n, color) {
  for (let i = 0; i < n; i++) {
    S.particles.push({
      x, y, vx: randRange(-190, 190), vy: randRange(-260, -30),
      life: randRange(0.5, 1.1), color, r: randRange(2, 5),
    });
  }
}

function buyGear(g) {
  if (S.owned.has(g.id)) { say(`${g.name} is already yours.`); return; }
  if (S.coins < g.price) { say(`Need ${fmt(g.price - S.coins)} more coins for ${g.name}.`); sfx.denied(); return; }
  S.coins -= g.price;
  S.owned.add(g.id);
  toast(`Bought ${g.name} — ${g.blurb}`);
  sfx.buy();
  save();
}

function travelTo(i) {
  if (!S.unlocked.has(i)) {
    if (S.coins < SPOTS[i].unlock) { say(`${SPOTS[i].name} unlocks for ${fmt(SPOTS[i].unlock)} coins.`); sfx.denied(); return; }
    S.coins -= SPOTS[i].unlock;
    S.unlocked.add(i);
    toast(`Unlocked ${SPOTS[i].name}!`);
    sfx.quest();
  }
  S.spot = i;
  S.phase = 'ready';
  S.fight = null;
  S.screen = 'fish';
  say(`${SPOTS[i].name} — ${SPOTS[i].note}`, 3);
  save();
}

// ---------------------------------------------------------------- update
function update(dt) {
  S.t += dt;
  S.minutes += dt * 2.1;
  if (S.minutes >= DAY_END) {
    S.daySummary = { day: S.day, until: S.t + 4 };
    S.day++;
    S.minutes = DAY_START;
    S.weather = Math.floor(rand() * WEATHER.length);
    S.combo = 0;
    toast(`Day ${S.day} — ${WEATHER[S.weather].name} skies over ${SPOTS[S.spot].name}`);
    save();
  }

  for (const a of S.ambient) {
    a.x += a.dir * a.speed * dt;
    if (a.x > W + 90) a.x = 340;
    if (a.x < 320) a.x = W + 60;
  }
  S.particles = S.particles.filter((p) => (p.life -= dt) > 0);
  for (const p of S.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; }
  S.toasts = S.toasts.filter((t) => t.until > S.t);

  if (S.screen !== 'fish') return;

  if (S.phase === 'charging') {
    S.power += S.powerDir * dt * 115;
    if (S.power >= 100) { S.power = 100; S.powerDir = -1; }
    if (S.power <= 0) { S.power = 0; S.powerDir = 1; }
  } else if (S.phase === 'flying') {
    const b = S.bobber;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.vy += 640 * dt;
    if (b.y >= HORIZON + 24 && b.vy > 0) {
      b.y = HORIZON + 24;
      S.phase = 'waiting';
      S.biteIn = randRange(1.2, 4.2) / WEATHER[S.weather].bite;
      S.nibble = randRange(0.5, 1.4);
      sfx.plip();
      burst(b.x, b.y, 10, '#dff4ff');
    }
  } else if (S.phase === 'waiting') {
    S.biteIn -= dt;
    S.nibble -= dt;
    if (S.nibble <= 0) { S.nibble = randRange(0.7, 1.8); burst(S.bobber.x, HORIZON + 24, 4, '#dff4ff'); }
    if (S.biteIn <= 0) {
      S.phase = 'bite';
      S.biteWindow = 0.95;
      sfx.bite();
      burst(S.bobber.x, HORIZON + 24, 18, '#ffffff');
    }
  } else if (S.phase === 'bite') {
    S.biteWindow -= dt;
    if (S.biteWindow <= 0) loseFish('Too slow — the fish spat the hook. Watch for the ring!');
  } else if (S.phase === 'reeling' && S.fight) {
    const f = S.fight;
    f.surgeIn -= dt;
    if (f.surgeIn <= 0 && f.surge <= 0) { f.surge = 1.15; f.surgeIn = randRange(2.2, 4.0); f.leap = 1; sfx.splash(); }
    if (f.surge > 0) f.surge -= dt;
    if (f.leap > 0) f.leap = Math.max(0, f.leap - dt * 1.4);

    const strength = gearMult('strength');
    if (S.holding) {
      const pull = (f.species.fight * 26 + (f.surge > 0 ? 34 : 0)) / strength;
      f.tension += (30 + pull) * dt;
      const reelRate = 6.4 * gearMult('reel') * (f.tension > 88 ? 0.35 : 1);
      f.dist -= reelRate * dt;
      if (f.tension >= 34 && f.tension <= 84) f.stamina -= dt * (9 + gearMult('reel') * 5);
      if (Math.random() < dt * 9) sfx.reel();
    } else {
      f.tension -= 46 * dt;
      f.dist += (f.surge > 0 ? 3.4 : 0.9) * dt * (0.4 + f.species.fight);
      f.stamina += dt * 1.6;
    }
    f.tension = Math.max(0, f.tension);
    f.dist = Math.min(f.maxDist + 14, f.dist);
    if (f.tension >= 100) { loseFish('SNAP! The line broke — release during surges, or buy a stronger line.'); return; }
    if (f.stamina <= 0) f.dist -= 16 * dt;
    if (f.dist <= 0) landFish();
  } else if ((S.phase === 'caught' || S.phase === 'escaped') && S.banner && S.t > S.banner.until) {
    S.phase = 'ready';
    S.banner = null;
  }
}

// ---------------------------------------------------------------- drawing
function drawScene() {
  const spot = SPOTS[S.spot];
  const dayFrac = (S.minutes - DAY_START) / (DAY_END - DAY_START);
  drawSky(ctx, W, HORIZON, spot, S.t, dayFrac);
  drawWater(ctx, W, H, HORIZON, spot, S.t);
  drawBoat(ctx, 1052, HORIZON + 16, S.t, 0.82);
  drawBoat(ctx, 862, HORIZON + 4, S.t + 3, 0.5);

  // underwater silhouettes drifting past
  for (const a of S.ambient) {
    drawFish(ctx, a.x, a.y + Math.sin(S.t * 1.3 + a.phase) * 7, a.len, a.species, a.dir, S.t + a.phase, 0.34);
  }
  // bubbles
  ctx.fillStyle = 'rgba(220,245,255,0.5)';
  for (let i = 0; i < 26; i++) {
    const bx = 380 + ((i * 173) % 860);
    const by = H - ((S.t * (14 + (i % 5) * 5) + i * 61) % 330);
    ctx.beginPath();
    ctx.arc(bx + Math.sin(S.t * 2 + i) * 5, by, 2 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }

  const bend = S.phase === 'reeling' && S.fight ? Math.min(1, S.fight.tension / 100) : S.phase === 'bite' ? 0.45 : 0.08;
  const swing = S.phase === 'charging' ? -S.power / 130 : S.phase === 'flying' ? 0.55 : 0;
  const { tipX, tipY } = drawDockAndAngler(ctx, HORIZON, S.t, bend, swing);

  // line + bobber + the fish on the end of it
  let lineEnd = null;
  if (S.phase === 'flying' || S.phase === 'waiting' || S.phase === 'bite') {
    lineEnd = { x: S.bobber.x, y: S.bobber.y + (S.phase === 'bite' ? 12 : Math.sin(S.t * 3) * 3) };
  } else if (S.phase === 'reeling' && S.fight) {
    const f = S.fight;
    const fx = 452 + (f.dist / (f.maxDist + 14)) * 700;
    const leapY = f.leap > 0 ? Math.sin(f.leap * Math.PI) * 150 : 0;
    const fy = HORIZON + 92 - leapY + Math.sin(S.t * 5) * 6;
    lineEnd = { x: fx - 40, y: fy - 10 };
    if (f.leap > 0.15) splash(ctx, fx, HORIZON + 30, S.t, 1.5);
    const len = 120 + Math.min(230, f.kg * 4.2);
    drawFish(ctx, fx, fy, len, f.species, -1, S.t * 2.2, 1);
    text(ctx, `${f.species.name} · ${f.kg.toFixed(1)} kg`, fx, fy - len * 0.34 - 16, 21, RARITY[f.species.rarity].color, 'center', 900);
  }
  if (lineEnd) {
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    const sag = S.phase === 'reeling' ? 6 : 42;
    ctx.quadraticCurveTo((tipX + lineEnd.x) / 2, Math.max(tipY, lineEnd.y) + sag, lineEnd.x, lineEnd.y);
    ctx.strokeStyle = S.phase === 'reeling' && S.fight && S.fight.tension > 82 ? '#ff5a4e' : 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    if (S.phase !== 'reeling') {
      ctx.beginPath();
      ctx.arc(lineEnd.x, lineEnd.y, 8, 0, Math.PI * 2);
      ctx.fillStyle = '#ff5a4e';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(lineEnd.x, lineEnd.y - 5, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      if (S.phase === 'waiting' || S.phase === 'bite') splash(ctx, lineEnd.x, HORIZON + 26, S.t, S.phase === 'bite' ? 1.6 : 0.8);
    }
  }

  for (const p of S.particles) {
    ctx.globalAlpha = Math.min(1, p.life * 1.6);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawHud() {
  panel(ctx, 14, 12, 1252, 64, 16, 'rgba(6,28,46,0.86)');
  text(ctx, '🎣 TIDE & TACKLE', 34, 44, 27, '#ffe9a8', 'left', 900);
  coinIcon(ctx, 330, 44, 14);
  text(ctx, fmt(S.coins), 354, 44, 30, '#ffd33d', 'left', 900);
  text(ctx, `🐟 ${fmt(S.catches)} caught`, 505, 44, 22, '#ffffff');
  text(ctx, `⚖ ${fmt(S.kilos)} kg`, 685, 44, 22, '#cfe8ff');
  if (S.combo >= 2) text(ctx, `🔥 ×${S.combo}`, 800, 44, 25, '#ffb35c', 'left', 900);
  text(ctx, `Day ${S.day} · ${clockLabel(S.minutes)} · ${WEATHER[S.weather].icon} ${WEATHER[S.weather].name}`, 1250, 44, 22, '#cfe8ff', 'right');

  // tabs
  const tabs = [['fish', '🎣 Fish'], ['shop', '🛒 Shop'], ['journal', '📖 Journal'], ['quests', '★ Quests']];
  tabs.forEach(([id, label], i) => {
    const x = 884 + i * 96, y = 86, w = 90, h = 38;
    panel(ctx, x, y, w, h, 11, S.screen === id ? 'rgba(255,180,60,0.95)' : 'rgba(8,32,52,0.8)');
    text(ctx, label, x + w / 2, y + h / 2 + 1, 17, S.screen === id ? '#3a2400' : '#ffffff', 'center', 800);
    S.clicks.push({ x, y, w, h, fn: () => { S.screen = id; } });
  });

  // spot name + gear summary, top-left under the bar (fishing screen only)
  if (S.screen !== 'fish') return;
  panel(ctx, 14, 86, 330, 84, 13, 'rgba(8,32,52,0.72)');
  text(ctx, `📍 ${SPOTS[S.spot].name}`, 30, 108, 21, '#ffffff', 'left', 900);
  text(ctx, `${equipped('power').name} · ${equipped('strength').name}`, 30, 134, 15.5, '#bcd8ee');
  text(ctx, `${equipped('luck').name} · ${equipped('reel').name}   [M] map`, 30, 152, 15.5, '#bcd8ee');
}

function drawLogPanel(x, y, w, rows) {
  panel(ctx, x, y, w, 52 + rows * 37, 14, 'rgba(8,32,52,0.8)');
  text(ctx, "🧾 TODAY'S CATCH LOG", x + 16, y + 26, 18, '#ffe9a8', 'left', 900);
  if (S.log.length === 0) text(ctx, 'Nothing yet — cast your line!', x + 16, y + 62, 16, '#bcd8ee');
  S.log.slice(0, rows).forEach((entry, i) => {
    const sp = SPECIES[entry.idx];
    const ry = y + 58 + i * 37;
    drawFish(ctx, x + 40, ry, 52, sp, 1, S.t + i, 1);
    text(ctx, sp.name, x + 76, ry - 8, 16.5, RARITY[sp.rarity].color, 'left', 800);
    text(ctx, `${entry.kg.toFixed(1)} kg`, x + 76, ry + 11, 14, '#bcd8ee');
    coinIcon(ctx, x + w - 78, ry, 9);
    text(ctx, `+${fmt(entry.coins)}`, x + w - 62, ry, 17, '#ffd33d', 'left', 900);
  });
}

function drawPhaseUi() {
  const cx = 640;
  if (S.phase === 'ready') {
    panel(ctx, cx - 300, H - 92, 600, 66, 16, 'rgba(6,28,46,0.85)');
    text(ctx, 'HOLD  SPACE  or  MOUSE  to charge your cast', cx, H - 66, 23, '#ffffff', 'center', 900);
    text(ctx, 'Farther casts reach rarer fish · [1-4] screens · [M] travel map', cx, H - 40, 16, '#bcd8ee', 'center');
  } else if (S.phase === 'charging') {
    panel(ctx, cx - 320, H - 104, 640, 80, 16, 'rgba(6,28,46,0.88)');
    text(ctx, `CAST POWER  ${Math.round(S.power)}%`, cx, H - 82, 24, '#ffe9a8', 'center', 900);
    bar(ctx, cx - 290, H - 62, 580, 22, S.power / 100, S.power > 82 ? '#ff5a4e' : S.power > 55 ? '#ffb35c' : '#57d977');
    text(ctx, 'release in the gold for deep water!', cx, H - 34, 15, '#bcd8ee', 'center');
  } else if (S.phase === 'waiting') {
    panel(ctx, cx - 260, H - 84, 520, 58, 16, 'rgba(6,28,46,0.8)');
    text(ctx, '…waiting for a bite…  watch the bobber', cx, H - 55, 21, '#cfe8ff', 'center', 800);
  } else if (S.phase === 'bite') {
    const frac = S.biteWindow / 0.95;
    ctx.beginPath();
    ctx.arc(S.bobber.x, HORIZON + 24, 26 + frac * 66, 0, Math.PI * 2);
    ctx.strokeStyle = frac > 0.52 ? '#ffd33d' : '#ff5a4e';
    ctx.lineWidth = 6;
    ctx.stroke();
    panel(ctx, cx - 280, H - 108, 560, 84, 16, 'rgba(120,30,20,0.9)');
    text(ctx, '‼ BITE!  PRESS SPACE / CLICK  NOW ‼', cx, H - 80, 28, '#ffffff', 'center', 900);
    bar(ctx, cx - 250, H - 54, 500, 16, frac, frac > 0.52 ? '#ffd33d' : '#ff5a4e');
    text(ctx, 'gold zone = PERFECT HOOK', cx, H - 32, 15, '#ffe9a8', 'center');
  } else if (S.phase === 'reeling' && S.fight) {
    const f = S.fight;
    panel(ctx, cx - 350, H - 118, 700, 96, 16, 'rgba(6,28,46,0.9)');
    text(ctx, f.surge > 0 ? '🌊 SURGE! RELEASE THE LINE!' : S.holding ? 'REELING…' : 'HOLD to reel · keep tension in the green', cx, H - 96, 23, f.surge > 0 ? '#ff8a7a' : '#ffffff', 'center', 900);
    text(ctx, 'TENSION', cx - 320, H - 66, 15, '#bcd8ee', 'left', 900);
    bar(ctx, cx - 228, H - 75, 400, 18, f.tension / 100, f.tension > 82 ? '#ff5a4e' : f.tension >= 34 ? '#57d977' : '#58a6ff');
    text(ctx, `${Math.round(f.tension)}%`, cx + 186, H - 66, 19, '#ffffff', 'left', 900);
    text(ctx, 'DISTANCE', cx - 320, H - 40, 15, '#bcd8ee', 'left', 900);
    bar(ctx, cx - 228, H - 49, 400, 18, 1 - f.dist / (f.maxDist + 14), '#ffd33d');
    text(ctx, `${Math.max(0, f.dist).toFixed(0)} m`, cx + 186, H - 40, 19, '#ffd33d', 'left', 900);
  }

  if (S.phase === 'caught' && S.banner) {
    const b = S.banner;
    panel(ctx, 250, 140, 640, 348, 22, 'rgba(6,28,46,0.9)');
    text(ctx, b.isNew ? '✦ NEW SPECIES! ✦' : '🎉 CAUGHT!', 570, 176, 34, '#ffd33d', 'center', 900);
    drawFish(ctx, 596, 302, 378, b.species, 1, S.t * 1.6, 1);
    text(ctx, b.species.name, 570, 412, 40, RARITY[b.species.rarity].color, 'center', 900);
    text(ctx, `${RARITY[b.species.rarity].label} · ${b.kg.toFixed(1)} kg${b.perfect ? ' · PERFECT HOOK' : ''}`, 570, 446, 21, '#ffffff', 'center', 800);
    coinIcon(ctx, 500, 472, 13);
    text(ctx, `+${fmt(b.coins)} coins   🔥 combo ×${S.combo}`, 522, 472, 24, '#ffd33d', 'left', 900);
  }

  if (S.message && S.t < S.messageUntil) {
    panel(ctx, cx - 380, 132, 760, 44, 13, 'rgba(6,28,46,0.85)');
    text(ctx, S.message, cx, 155, 19, '#ffffff', 'center', 800);
  }
  S.toasts.forEach((t, i) => {
    panel(ctx, 14, H - 64 - i * 48, 520, 42, 12, 'rgba(20,70,40,0.92)');
    text(ctx, t.msg, 30, H - 42 - i * 48, 17.5, '#d8ffd8', 'left', 800);
  });
  if (S.daySummary && S.t < S.daySummary.until) {
    panel(ctx, cx - 320, 250, 640, 150, 20, 'rgba(6,28,46,0.92)');
    text(ctx, `🌅 Day ${S.daySummary.day} complete`, cx, 292, 32, '#ffe9a8', 'center', 900);
    text(ctx, `${fmt(S.catches)} fish · ${fmt(S.kilos)} kg · ${fmt(S.coins)} coins in the purse`, cx, 336, 21, '#ffffff', 'center');
    text(ctx, `Tomorrow: ${WEATHER[S.weather].icon} ${WEATHER[S.weather].name}`, cx, 368, 19, '#bcd8ee', 'center');
  }
}

function drawShop() {
  ctx.fillStyle = 'rgba(4,18,32,0.55)';
  ctx.fillRect(0, 76, W, H - 76);
  panel(ctx, 40, 132, 1200, 556, 20, 'rgba(7,30,50,0.94)');
  text(ctx, '🛒 TACKLE SHOP — 16 upgrades, 4 families', 70, 164, 30, '#ffe9a8', 'left', 900);
  coinIcon(ctx, 1046, 164, 14);
  text(ctx, fmt(S.coins), 1070, 164, 30, '#ffd33d', 'left', 900);
  const families = ['Rod', 'Line', 'Lure', 'Reel'];
  const icons = { Rod: '🎣', Line: '🧵', Lure: '✨', Reel: '⚙' };
  families.forEach((fam, col) => {
    const x = 66 + col * 296;
    text(ctx, `${icons[fam]} ${fam.toUpperCase()}S`, x + 132, 202, 20, '#8fd8ff', 'center', 900);
    GEAR.filter((g) => g.family === fam).forEach((g, row) => {
      const y = 222 + row * 112, w = 268, h = 100;
      const owned = S.owned.has(g.id);
      const isEquipped = equipped(g.stat).id === g.id;
      panel(ctx, x, y, w, h, 14, isEquipped ? 'rgba(24,84,52,0.95)' : owned ? 'rgba(24,54,84,0.95)' : 'rgba(16,42,68,0.95)');
      text(ctx, g.name, x + 16, y + 26, 20, '#ffffff', 'left', 900);
      text(ctx, g.blurb, x + 16, y + 52, 15, '#bcd8ee');
      if (isEquipped) text(ctx, '✓ EQUIPPED', x + 16, y + 82, 17, '#7ee787', 'left', 900);
      else if (owned) text(ctx, '✓ owned', x + 16, y + 82, 16, '#8fd8ff', 'left', 800);
      else {
        coinIcon(ctx, x + 28, y + 82, 10);
        text(ctx, fmt(g.price), x + 46, y + 82, 19, S.coins >= g.price ? '#ffd33d' : '#ff8a7a', 'left', 900);
        text(ctx, 'BUY ▸', x + w - 16, y + 82, 17, '#ffe9a8', 'right', 900);
      }
      S.clicks.push({ x, y, w, h, fn: () => buyGear(g) });
    });
  });
}

function drawJournal() {
  ctx.fillStyle = 'rgba(4,18,32,0.55)';
  ctx.fillRect(0, 76, W, H - 76);
  panel(ctx, 40, 132, 876, 556, 20, 'rgba(7,30,50,0.94)');
  text(ctx, `📖 SPECIES JOURNAL — ${S.journal.size} / 24 recorded`, 66, 164, 29, '#ffe9a8', 'left', 900);
  SPECIES.forEach((sp, i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const x = 62 + col * 212, y = 186 + row * 81, w = 198, h = 72;
    const j = S.journal.get(i);
    panel(ctx, x, y, w, h, 12, j ? 'rgba(16,48,76,0.95)' : 'rgba(10,26,42,0.9)');
    drawFish(ctx, x + 42, y + 32, 68, sp, 1, S.t + i, j ? 1 : 0.16);
    text(ctx, j ? sp.name : '???', x + 80, y + 20, 14, j ? RARITY[sp.rarity].color : '#5a748c', 'left', 900);
    text(ctx, j ? `×${j.count} · best ${j.best.toFixed(1)}kg` : RARITY[sp.rarity].label, x + 80, y + 41, 13, '#bcd8ee');
    text(ctx, `${sp.kg[0]}–${sp.kg[1]} kg`, x + 80, y + 59, 12, '#7d9db8');
  });
  // travel map column
  panel(ctx, 932, 132, 308, 556, 20, 'rgba(7,30,50,0.94)');
  text(ctx, '🗺 6 FISHING SPOTS', 956, 164, 24, '#ffe9a8', 'left', 900);
  SPOTS.forEach((spot, i) => {
    const y = 186 + i * 81, x = 950, w = 272, h = 72;
    const here = S.spot === i, open = S.unlocked.has(i);
    panel(ctx, x, y, w, h, 12, here ? 'rgba(24,84,52,0.95)' : 'rgba(16,42,68,0.95)');
    const g = ctx.createLinearGradient(x, y, x + w, y);
    g.addColorStop(0, spot.water[0]); g.addColorStop(1, spot.water[1]);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.roundRect(x + 10, y + 10, 54, 56, 9); ctx.fill();
    text(ctx, open ? '🐟' : '🔒', x + 37, y + 39, 24, '#ffffff', 'center');
    text(ctx, spot.name, x + 76, y + 24, 18, '#ffffff', 'left', 900);
    text(ctx, here ? '● you are here' : open ? `rarity ×${spot.bonus} · travel ▸` : `unlock ${fmt(spot.unlock)} coins`, x + 76, y + 50, 14.5, here ? '#7ee787' : '#bcd8ee');
    S.clicks.push({ x, y, w, h, fn: () => travelTo(i) });
  });
}

function drawQuests() {
  ctx.fillStyle = 'rgba(4,18,32,0.55)';
  ctx.fillRect(0, 76, W, H - 76);
  panel(ctx, 40, 132, 820, 556, 20, 'rgba(7,30,50,0.94)');
  const done = S.claimed.size;
  text(ctx, `★ QUESTS & MEDALS — ${done} / 12 complete`, 66, 164, 29, '#ffe9a8', 'left', 900);
  QUESTS.forEach((q, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 62 + col * 398, y = 186 + row * 81, w = 384, h = 72;
    const prog = Math.min(questProgress(q), q.goal);
    const complete = S.claimed.has(i);
    panel(ctx, x, y, w, h, 12, complete ? 'rgba(24,84,52,0.95)' : 'rgba(16,42,68,0.95)');
    medalIcon(ctx, x + 36, y + 34, 17, complete);
    text(ctx, q.name, x + 68, y + 20, 18, '#ffffff', 'left', 900);
    text(ctx, q.blurb, x + 68, y + 42, 14, '#bcd8ee');
    bar(ctx, x + 68, y + 58, 190, 11, prog / q.goal, complete ? '#7ee787' : '#ffd33d');
    text(ctx, `${fmt(prog)}/${fmt(q.goal)}`, x + 268, y + 63, 14.5, '#ffffff', 'left', 800);
    coinIcon(ctx, x + w - 66, y + 24, 9);
    text(ctx, fmt(q.reward), x + w - 50, y + 24, 16, '#ffd33d', 'left', 900);
  });
  drawLogPanel(876, 132, 364, 12);
}

function draw() {
  S.clicks = [];
  drawScene();
  if (S.screen === 'fish') {
    drawLogPanel(928, 176, 338, 6);
    drawPhaseUi();
  } else if (S.screen === 'shop') drawShop();
  else if (S.screen === 'journal') drawJournal();
  else if (S.screen === 'quests') drawQuests();
  drawHud();
  if (S.screen !== 'fish' && S.message && S.t < S.messageUntil) {
    panel(ctx, 260, H - 58, 760, 44, 13, 'rgba(6,28,46,0.92)');
    text(ctx, S.message, 640, H - 35, 19, '#ffffff', 'center', 800);
  }
  S.toasts.forEach((t, i) => {
    if (S.screen === 'fish') return;
    panel(ctx, 14, H - 64 - i * 48, 540, 42, 12, 'rgba(20,70,40,0.95)');
    text(ctx, t.msg, 30, H - 42 - i * 48, 17.5, '#d8ffd8', 'left', 800);
  });
}

// ---------------------------------------------------------------- input
function press() {
  ensureAudio();
  if (S.screen === 'fish') { S.holding = true; startCharge(); }
}
function release() {
  S.holding = false;
  releaseCast();
}
canvas.addEventListener('pointerdown', (e) => {
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) * (W / r.width);
  const y = (e.clientY - r.top) * (H / r.height);
  for (const c of [...S.clicks].reverse()) {
    if (x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h) { ensureAudio(); c.fn(); return; }
  }
  press();
});
window.addEventListener('pointerup', release);
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  ensureAudio();
  if (e.code === 'Space') { e.preventDefault(); press(); }
  else if (e.key === '1') S.screen = 'fish';
  else if (e.key === '2') S.screen = 'shop';
  else if (e.key === '3' || e.key === 'm' || e.key === 'M') S.screen = 'journal';
  else if (e.key === '4') S.screen = 'quests';
  else if (e.key === 'Escape') S.screen = 'fish';
  else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    const dir = e.key === 'ArrowRight' ? 1 : -1;
    travelTo((S.spot + dir + SPOTS.length) % SPOTS.length);
  }
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') release();
});

// ---------------------------------------------------------------- demo shots
// ?shot=hero|shop|journal|quests seeds a rich mid-game state so screenshots
// are real renders of this code at its most complete.
function seedDemo(shot) {
  S.coins = 12480; S.catches = 137; S.kilos = 486; S.combo = 8; S.bestCombo = 11;
  S.perfects = 14; S.rare = 21; S.epic = 6; S.legendary = 2;
  S.day = 9; S.minutes = 17 * 60 + 40; S.weather = 3; S.spot = 4;
  S.unlocked = new Set([0, 1, 2, 3, 4]);
  S.owned = new Set(['rod1', 'rod2', 'rod3', 'line1', 'line2', 'line3', 'lure1', 'lure2', 'lure3', 'reel1', 'reel2', 'reel3']);
  S.claimed = new Set([0, 1, 2, 3, 5, 6, 7, 8, 9, 10]);
  const counts = [31, 24, 18, 15, 9, 7, 6, 8, 4, 3, 2, 1, 0, 1, 4, 1, 1, 0, 1, 0, 0, 1, 1, 0];
  counts.forEach((c, i) => {
    if (c > 0) S.journal.set(i, { count: c, best: SPECIES[i].kg[0] + (SPECIES[i].kg[1] - SPECIES[i].kg[0]) * 0.72 });
  });
  S.log = [
    { idx: 22, kg: 64.2, coins: 2890 },
    { idx: 15, kg: 11.8, coins: 412 },
    { idx: 14, kg: 4.6, coins: 196 },
    { idx: 9, kg: 5.9, coins: 158 },
    { idx: 7, kg: 3.8, coins: 74 },
    { idx: 3, kg: 1.6, coins: 26 },
  ];
  S.t = 12.5;
  if (shot === 'hero') {
    S.screen = 'fish';
    S.phase = 'caught';
    S.banner = { idx: 22, species: SPECIES[22], kg: 64.2, coins: 2890, perfect: true, isNew: false, until: 1e9 };
    burst(570, 300, 30, '#ffd33d');
  } else if (shot === 'shop') S.screen = 'shop';
  else if (shot === 'journal') S.screen = 'journal';
  else if (shot === 'quests') S.screen = 'quests';
}

if (SHOT) seedDemo(SHOT);
else load();

// ---------------------------------------------------------------- loop
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!SHOT) update(dt);
  else S.t += dt * 0.25;   // gentle motion, seeded state stays put for the camera
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
