// Lentera Lagoon — a complete dawn fishing game in one canvas.
// Loop: aim with the mouse, hold to charge the cast, watch the bobber, strike on
// the bite, then reel against a tension meter while the fish runs and dives.
// Sell the catch, buy better tackle and bait, fill the logbook, beat the quests
// before the day ends. Keyboard + mouse, offline, no assets.
import { SPECIES, BAITS, TACKLE, QUESTS, pickSpecies, rollWeight, fishPrice } from './species.js';
import { LagoonAudio } from './audio.js';
import { W, H, WATER_Y, seededRandom, roundRect, panel, drawSky, drawWater, drawDock, drawFish, drawFisher, drawText } from './art.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const rand = SHOT ? seededRandom(Number(params.get('seed') || 7)) : Math.random;
const audio = new LagoonAudio();

const FISHER = { x: 128, y: 228 };
const DAY_SECONDS = 210;

const state = {
  mode: 'title', // title | aim | charging | cast | wait | bite | fight | caught | escaped | shop | log | end
  t: 0,
  dayLeft: DAY_SECONDS,
  day01: 0.04,
  coins: 35,
  earned: 0,
  caught: [],
  combo: 0,
  bestCombo: 0,
  heaviest: 0,
  questsDone: new Set(),
  tackle: { rod: 0, line: 0, lantern: 0, basket: 0 },
  baitIndex: 0,
  baitOwned: [true, false, false, false],
  message: '',
  messageT: 0,
  toast: '',
  toastT: 0,
  // cast / lure
  aimAngle: -0.72,
  charge: 0,
  chargeDir: 1,
  lure: { x: 0, y: 0, vx: 0, vy: 0 },
  depth01: 0.4,
  waitT: 0,
  biteAt: 0,
  nibbles: 0,
  hooked: null, // {species, kg, price, stamina, dist, tension, runT, dir}
  lastCatch: null,
  perfect: false,
  particles: [],
  ripples: [],
  ambient: [],
  shopCursor: 0,
  paused: false,
  wind: 0.2,
  casts: 0,
  strikes: 0,
  perfects: 0,
};

for (let i = 0; i < 14; i++) {
  const sp = SPECIES[Math.floor(rand() * 7)];
  state.ambient.push({
    species: sp,
    x: 280 + rand() * 940,
    y: WATER_Y + 34 + rand() * 165,
    dir: rand() < 0.5 ? -1 : 1,
    speed: 9 + rand() * 22,
    size: 34 + rand() * 44,
    phase: rand() * 9,
  });
}

function say(text, seconds = 2.6) { state.message = text; state.messageT = seconds; }
function toast(text) { state.toast = text; state.toastT = 3.2; }

function spawnParticles(x, y, n, colors, speed = 130, gravity = 300, life = 0.8) {
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2;
    const v = (0.3 + rand() * 0.7) * speed;
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.45,
      life: life * (0.6 + rand() * 0.7), age: 0,
      color: colors[Math.floor(rand() * colors.length)],
      size: 1.6 + rand() * 3.2, gravity,
    });
  }
}
function ripple(x, y, big = false) {
  state.ripples.push({ x, y, r: big ? 8 : 4, age: 0, life: big ? 1.5 : 1.0, big });
}

function resetDay() {
  state.dayLeft = DAY_SECONDS + state.tackle.basket * 18;
  state.day01 = 0.04;
  state.earned = 0;
  state.caught = [];
  state.combo = 0;
  state.bestCombo = 0;
  state.heaviest = 0;
  state.questsDone = new Set();
  state.casts = 0; state.strikes = 0; state.perfects = 0;
  state.hooked = null;
  state.mode = 'aim';
  say('Aim with the mouse. Hold SPACE or mouse to charge, release to cast!', 4);
}

function questMetric(q) {
  if (q.metric === 'caught') return state.caught.length;
  if (q.metric === 'heaviest') return state.heaviest;
  if (q.metric === 'species') return new Set(state.caught.map((c) => c.species.id)).size;
  if (q.metric === 'earned') return state.earned;
  return 0;
}
function checkQuests() {
  for (const q of QUESTS) {
    if (!state.questsDone.has(q.id) && questMetric(q) >= q.goal) {
      state.questsDone.add(q.id);
      state.coins += q.reward;
      toast(`Quest complete: ${q.text}  +${q.reward} coins`);
      audio.quest();
      spawnParticles(640, 90, 26, ['#ffd23f', '#fff3c4', '#7fe0c3'], 170, 160, 1.1);
    }
  }
}

// ---------- gameplay transitions ----------
function startCharge() {
  if (state.mode !== 'aim') return;
  state.mode = 'charging';
  state.charge = 0;
  state.chargeDir = 1;
}
function releaseCast() {
  if (state.mode !== 'charging') return;
  const power = 340 + state.charge * (560 + state.tackle.rod * 55);
  const tip = rodTip();
  state.lure.x = tip.x; state.lure.y = tip.y;
  state.lure.vx = Math.cos(state.aimAngle) * power + state.wind * 26;
  state.lure.vy = Math.sin(state.aimAngle) * power;
  state.mode = 'cast';
  state.casts++;
  audio.cast();
}
function landLure() {
  const x = Math.max(280, Math.min(1230, state.lure.x));
  state.lure.x = x;
  state.lure.y = WATER_Y + 3;
  // farther casts reach deeper water; the deep shelf sits past x=880
  state.depth01 = Math.max(0.12, Math.min(1, (x - 280) / 950));
  state.mode = 'wait';
  state.waitT = 0;
  state.nibbles = 0;
  const bait = BAITS[state.baitIndex];
  const base = 2.2 + rand() * 4.6;
  state.biteAt = base / (bait.lure * (1 + state.tackle.lantern * 0.07));
  ripple(x, WATER_Y + 4, true);
  spawnParticles(x, WATER_Y, 16, ['#dff6ff', '#a8dcf0', '#ffffff'], 120, 340, 0.6);
  audio.plip();
  say(x > 900 ? 'Deep water… something big lives down there.' : x > 620 ? 'A good cast. Watch the bobber.' : 'Shallow cast. Small fish, quick bites.', 2.2);
}
function triggerBite() {
  state.mode = 'bite';
  state.waitT = 0;
  const bait = BAITS[state.baitIndex];
  const rareBoost = bait.rare * (1 + state.tackle.lantern * 0.22);
  const species = pickSpecies(rand, state.depth01, rareBoost);
  const kg = rollWeight(rand, species);
  state.hooked = {
    species, kg,
    stamina: 42 + kg * 13 * species.fight,
    maxStamina: 42 + kg * 13 * species.fight,
    dist: Math.max(120, state.lure.x - FISHER.x - 60),
    tension: 0.25, runT: 0, dir: 1, x: state.lure.x, y: WATER_Y + 26 + state.depth01 * 120,
    surge: 0,
  };
  ripple(state.lure.x, WATER_Y + 4, true);
  spawnParticles(state.lure.x, WATER_Y, 12, ['#ffffff', '#ffe9a8'], 110, 320, 0.5);
  audio.bite();
}
function strike() {
  if (state.mode === 'wait') {
    state.combo = 0;
    say('Too soon — you scared it off. Wait for the !', 2.2);
    audio.deny();
    state.mode = 'aim';
    return;
  }
  if (state.mode !== 'bite') return;
  state.strikes++;
  const reaction = state.waitT;
  state.perfect = reaction < 0.32;
  if (state.perfect) {
    state.perfects++;
    state.hooked.stamina *= 0.82;
    toast('PERFECT HOOK! The fish is stunned.');
    spawnParticles(state.lure.x, WATER_Y - 16, 20, ['#ffd23f', '#fff7d6'], 150, 200, 0.8);
  }
  state.mode = 'fight';
  audio.hook();
  say('Fish on! HOLD to reel, release when tension runs red. A/D to lean.', 3);
}
function landFish() {
  const h = state.hooked;
  const price = fishPrice(h.species, h.kg, state.combo);
  const record = { species: h.species, kg: h.kg, price, perfect: state.perfect };
  state.caught.push(record);
  state.coins += price;
  state.earned += price;
  state.heaviest = Math.max(state.heaviest, h.kg);
  state.combo++;
  state.bestCombo = Math.max(state.bestCombo, state.combo);
  state.lastCatch = record;
  state.mode = 'caught';
  state.waitT = 0;
  audio.setReeling(false);
  audio.fanfare(h.species.rarity < 0.25);
  audio.coin();
  spawnParticles(360, 210, 34, ['#ffd23f', '#7fe0c3', '#ff9d76', '#bfe6f5'], 210, 260, 1.1);
  ripple(300, WATER_Y + 4, true);
  checkQuests();
  const best = Number(localStorage.getItem('lentera-best') || 0);
  if (state.earned > best) localStorage.setItem('lentera-best', String(state.earned));
}
function loseFish(reason) {
  state.combo = 0;
  state.mode = 'escaped';
  state.waitT = 0;
  state.lastCatch = null;
  audio.setReeling(false);
  if (reason === 'snap') { audio.snap(); say('SNAP! The line gave out. Ease off in the red, or buy braided line.', 3); }
  else { audio.deny(); say('It shook the hook and vanished into the mist.', 2.6); }
  state.hooked = null;
}

// ---------- input ----------
const keys = new Set();
let mouse = { x: 900, y: 160, down: false };
addEventListener('keydown', (e) => {
  audio.ensure();
  if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys.add(e.code);
  handlePress(e.code);
});
addEventListener('keyup', (e) => {
  keys.delete(e.code);
  if (e.code === 'Space') releaseCast();
});
canvas.addEventListener('mousemove', (e) => {
  const r = canvas.getBoundingClientRect();
  mouse.x = (e.clientX - r.left) * (W / r.width);
  mouse.y = (e.clientY - r.top) * (H / r.height);
});
canvas.addEventListener('mousedown', (e) => {
  audio.ensure();
  mouse.down = true;
  const r = canvas.getBoundingClientRect();
  mouse.x = (e.clientX - r.left) * (W / r.width);
  mouse.y = (e.clientY - r.top) * (H / r.height);
  if (state.mode === 'shop') { shopClick(mouse.x, mouse.y); return; }
  pressAction();
});
addEventListener('mouseup', () => { mouse.down = false; releaseCast(); });

function pressAction() {
  if (state.mode === 'title') { resetDay(); return; }
  if (state.mode === 'end') { state.mode = 'title'; return; }
  if (state.mode === 'aim') startCharge();
  else if (state.mode === 'wait' || state.mode === 'bite') strike();
  else if (state.mode === 'caught' || state.mode === 'escaped') state.mode = 'aim';
}
function handlePress(code) {
  if (code === 'KeyM') { toast(audio.toggleMute() ? 'Sound off' : 'Sound on'); return; }
  if (code === 'KeyP' && !SHOT) { state.paused = !state.paused; return; }
  if (state.mode === 'shop' || state.mode === 'log') {
    if (code === 'Escape' || code === 'KeyB' || code === 'KeyL' || code === 'Tab') { state.mode = state.returnMode || 'aim'; return; }
    if (state.mode === 'shop') {
      if (code === 'ArrowDown' || code === 'KeyS') state.shopCursor = (state.shopCursor + 1) % 8;
      if (code === 'ArrowUp' || code === 'KeyW') state.shopCursor = (state.shopCursor + 7) % 8;
      if (code === 'Enter' || code === 'Space') shopBuy(state.shopCursor);
    }
    return;
  }
  if ((code === 'KeyB' || code === 'Tab') && ['aim', 'title'].includes(state.mode)) {
    state.returnMode = state.mode === 'title' ? 'title' : 'aim';
    state.mode = 'shop'; return;
  }
  if (code === 'KeyL' && ['aim', 'title'].includes(state.mode)) {
    state.returnMode = state.mode === 'title' ? 'title' : 'aim';
    state.mode = 'log'; return;
  }
  if (code === 'Space' || code === 'Enter') pressAction();
  if (code === 'Digit1') selectBait(0);
  if (code === 'Digit2') selectBait(1);
  if (code === 'Digit3') selectBait(2);
  if (code === 'Digit4') selectBait(3);
}
function selectBait(i) {
  if (state.baitOwned[i]) { state.baitIndex = i; toast(`Bait: ${BAITS[i].name}`); }
  else toast(`${BAITS[i].name} is in the shop (B) — ${BAITS[i].cost} coins`);
}

// shop rows: 0-3 tackle, 4-7 baits
function shopRows() {
  const rows = TACKLE.map((t) => {
    const lvl = state.tackle[t.id];
    return { label: `${t.name}  Lv ${lvl}${lvl >= t.max ? ' MAX' : ''}`, desc: t.desc, cost: lvl >= t.max ? null : Math.round(t.base * Math.pow(1.75, lvl)) };
  });
  for (const b of BAITS) {
    const owned = state.baitOwned[BAITS.indexOf(b)];
    rows.push({ label: `${b.name}${owned ? (BAITS.indexOf(b) === state.baitIndex ? '  (equipped)' : '  (owned)') : ''}`, desc: b.desc, cost: owned ? null : b.cost });
  }
  return rows;
}
function shopBuy(i) {
  const row = shopRows()[i];
  if (i >= 4 && state.baitOwned[i - 4]) { selectBait(i - 4); return; }
  if (row.cost === null) { audio.deny(); return; }
  if (state.coins < row.cost) { toast('Not enough coins — catch more fish!'); audio.deny(); return; }
  state.coins -= row.cost;
  if (i < 4) state.tackle[TACKLE[i].id]++;
  else { state.baitOwned[i - 4] = true; state.baitIndex = i - 4; }
  audio.buy();
  toast(`Bought ${row.label.split('  ')[0]}!`);
  spawnParticles(640, 150, 18, ['#ffd23f', '#fff3c4'], 150, 180, 0.9);
}
function shopClick(x, y) {
  for (let i = 0; i < 8; i++) {
    const ry = 118 + i * 40;
    if (x > 330 && x < 950 && y > ry - 17 && y < ry + 17) { state.shopCursor = i; shopBuy(i); return; }
  }
}

// ---------- update ----------
function rodTip() {
  const strain = state.mode === 'fight' && state.hooked ? state.hooked.tension : state.mode === 'charging' ? state.charge * 0.35 : 0.05;
  return drawFisherMeasure(state.aimAngle, strain);
}
function drawFisherMeasure(angle, strain) {
  const len = 118 + state.tackle.rod * 9;
  const a = angle + strain * 0.275;
  return { x: FISHER.x + 20 + Math.cos(a) * len, y: FISHER.y - 62 + Math.sin(a) * len };
}

function update(dt) {
  state.t += dt;
  if (state.messageT > 0) state.messageT -= dt;
  if (state.toastT > 0) state.toastT -= dt;
  for (const p of state.particles) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.gravity * dt; }
  state.particles = state.particles.filter((p) => p.age < p.life);
  for (const r of state.ripples) { r.age += dt; r.r += dt * (r.big ? 46 : 30); }
  state.ripples = state.ripples.filter((r) => r.age < r.life);
  for (const f of state.ambient) {
    f.x += f.dir * f.speed * dt;
    f.y += Math.sin(state.t * 1.6 + f.phase) * 4 * dt;
    if (f.x > 1260) f.dir = -1;
    if (f.x < 250) f.dir = 1;
  }
  state.wind = Math.sin(state.t * 0.07) * 0.8;

  if (!['title', 'end', 'shop', 'log'].includes(state.mode) && !SHOT) {
    state.dayLeft -= dt;
    state.day01 = 1 - Math.max(0, state.dayLeft) / (DAY_SECONDS + state.tackle.basket * 18);
    if (state.dayLeft <= 0 && state.mode !== 'fight') {
      state.mode = 'end';
      audio.setReeling(false);
      audio.fanfare(state.earned >= 250);
      return;
    }
  }

  if (!SHOT && (state.mode === 'aim' || state.mode === 'charging')) {
    const tipBase = { x: FISHER.x + 20, y: FISHER.y - 62 };
    const target = Math.atan2(mouse.y - tipBase.y, Math.max(60, mouse.x - tipBase.x));
    state.aimAngle = Math.max(-1.25, Math.min(-0.12, target));
    if (keys.has('ArrowUp') || keys.has('KeyW')) state.aimAngle -= dt * 0.9;
    if (keys.has('ArrowDown') || keys.has('KeyS')) state.aimAngle += dt * 0.9;
    state.aimAngle = Math.max(-1.25, Math.min(-0.12, state.aimAngle));
  }
  if (state.mode === 'charging') {
    state.charge += state.chargeDir * dt * 1.15;
    if (state.charge >= 1) { state.charge = 1; state.chargeDir = -1; }
    if (state.charge <= 0) { state.charge = 0; state.chargeDir = 1; }
  }
  if (state.mode === 'cast') {
    state.lure.vy += 620 * dt;
    state.lure.vx += state.wind * 14 * dt;
    state.lure.x += state.lure.vx * dt;
    state.lure.y += state.lure.vy * dt;
    if (state.lure.y >= WATER_Y && state.lure.vy > 0) landLure();
  }
  if (state.mode === 'wait') {
    state.waitT += dt;
    // nibbles telegraph the bite
    const nibbleTimes = [0.45, 0.72, 0.9];
    if (state.nibbles < 3 && state.waitT > state.biteAt * nibbleTimes[state.nibbles]) {
      state.nibbles++;
      ripple(state.lure.x, WATER_Y + 4);
      audio.nibble();
    }
    if (state.waitT >= state.biteAt) triggerBite();
  }
  if (state.mode === 'bite') {
    state.waitT += dt;
    const window_ = 0.85 + state.tackle.lantern * 0.06;
    if (state.waitT > window_) loseFish('hook');
  }
  if (state.mode === 'fight' && state.hooked) updateFight(dt);
}

function updateFight(dt) {
  const h = state.hooked;
  const reeling = keys.has('Space') || mouse.down;
  const lean = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
  h.runT -= dt;
  if (h.runT <= 0) {
    h.runT = 0.9 + rand() * 1.5;
    h.dir = rand() < 0.5 ? -1 : 1;
    h.surge = rand() < 0.32 ? 1 : 0; // a surge spikes tension — release!
    if (h.surge) { say('It surges! Release the reel!', 1.1); ripple(h.x, WATER_Y + 4, true); }
  }
  const strength = h.species.fight * (0.55 + h.kg / h.species.maxKg * 0.7);
  const stamina01 = h.stamina / h.maxStamina;
  const pull = strength * (0.35 + stamina01 * 0.85) * (h.surge ? 1.9 : 1);
  const reelPower = (46 + state.tackle.rod * 9) * (lean === -h.dir ? 1.25 : lean === h.dir ? 0.75 : 1);
  if (reeling) {
    h.dist -= reelPower * dt;
    h.tension += dt * (0.34 + pull * 0.30);
    h.stamina -= dt * (5.5 + state.tackle.rod * 1.1) * (h.tension > 0.45 && h.tension < 0.85 ? 1.5 : 1);
  } else {
    h.dist += pull * 26 * dt;
    h.tension -= dt * 0.55;
    h.stamina -= dt * 1.1;
  }
  h.dist += h.dir * pull * 7 * dt;
  h.tension = Math.max(0.04, h.tension);
  const tensionLimit = 1 + state.tackle.line * 0.14;
  audio.setReeling(reeling, Math.min(1, h.tension));
  // fish position: distance from dock, depth by species, darting sideways
  h.x = FISHER.x + 90 + h.dist;
  h.y = WATER_Y + 30 + h.species.depth * 118 + Math.sin(state.t * 3.1) * 9 - (1 - stamina01) * 16;
  if (rand() < dt * 6) ripple(h.x, WATER_Y + 4, h.surge === 1);
  if (h.tension >= tensionLimit) { loseFish('snap'); return; }
  if (h.dist > 1020) { loseFish('hook'); return; }
  if (h.dist <= 26 || h.stamina <= 0) landFish();
}

// ---------- drawing ----------
function drawScene() {
  drawSky(ctx, state.t, state.day01);
  drawWater(ctx, state.t, state.day01);
  // ambient fish under the surface
  for (const f of state.ambient) {
    ctx.save();
    ctx.translate(f.x, f.y);
    drawFish(ctx, f.species, f.size, state.t, { flip: f.dir < 0, phase: f.phase, alpha: 0.5, wag: 0.2 });
    ctx.restore();
  }
  // depth shelf markers (subtle): shallow / reef / deep
  ctx.save();
  ctx.setLineDash([4, 7]);
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  for (const x of [620, 900]) { ctx.beginPath(); ctx.moveTo(x, WATER_Y + 8); ctx.lineTo(x, H - 14); ctx.stroke(); }
  ctx.setLineDash([]);
  drawText(ctx, 'shallows', 450, H - 16, 12, 'rgba(220,245,255,0.55)', 'center', 600);
  drawText(ctx, 'reef shelf', 760, H - 16, 12, 'rgba(220,245,255,0.55)', 'center', 600);
  drawText(ctx, 'deep water', 1065, H - 16, 12, 'rgba(220,245,255,0.55)', 'center', 600);
  ctx.restore();
  drawDock(ctx, state.t);
  for (const r of state.ripples) {
    ctx.strokeStyle = `rgba(230,250,255,${0.55 * (1 - r.age / r.life)})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.28, 0, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawLineAndLure(tip) {
  const inWater = ['wait', 'bite', 'fight'].includes(state.mode);
  let target = null;
  if (state.mode === 'cast') target = state.lure;
  else if (inWater && state.mode !== 'fight') target = { x: state.lure.x, y: WATER_Y + 3 + Math.sin(state.t * 3.2) * 2.4 - (state.mode === 'bite' ? 7 : state.nibbles * 1.6) };
  else if (state.mode === 'fight' && state.hooked) target = { x: state.hooked.x + 26, y: state.hooked.y - 6 };
  else if (['aim', 'charging', 'title'].includes(state.mode)) target = { x: tip.x + 4, y: tip.y + 16 + Math.sin(state.t * 2.4) * 3 };
  if (!target) return;
  const sag = state.mode === 'fight' ? 6 : 42;
  ctx.strokeStyle = state.mode === 'fight' && state.hooked && state.hooked.tension > 0.85 ? 'rgba(255,120,110,0.95)' : 'rgba(245,250,255,0.85)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + sag * 0.4, target.x, target.y);
  ctx.stroke();
  if (state.mode === 'fight' && state.hooked) {
    const h = state.hooked;
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.rotate(Math.sin(state.t * 5) * 0.14 * (h.surge ? 2 : 1));
    drawFish(ctx, h.species, 62 + h.kg * 7, state.t, { flip: h.dir < 0, wag: 0.34, wagSpeed: 13 });
    ctx.restore();
    if (h.surge) drawText(ctx, 'SURGE!', h.x, h.y - 52, 19, '#ff9d76', 'center', 900);
  }
  // bobber
  if (state.mode !== 'fight') {
    ctx.fillStyle = '#e4572e';
    ctx.beginPath(); ctx.arc(target.x, target.y, 6, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff7e8';
    ctx.beginPath(); ctx.arc(target.x, target.y, 6, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(target.x, target.y, 6, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath(); ctx.arc(target.x, target.y - 8, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  if (state.mode === 'bite') {
    const bounce = Math.abs(Math.sin(state.t * 14)) * 8;
    ctx.save();
    ctx.translate(state.lure.x, WATER_Y - 44 - bounce);
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath(); ctx.arc(0, 0, 19, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#b45f24'; ctx.lineWidth = 2.4; ctx.stroke();
    drawText(ctx, '!', 0, 1, 27, '#7a3a10', 'center', 900);
    ctx.restore();
    drawText(ctx, 'STRIKE!  (SPACE / click)', state.lure.x, WATER_Y - 82 - bounce, 17, '#ffe9a8', 'center', 900);
  }
}

function drawHUD() {
  // top-left: coins + catch count + combo
  panel(ctx, 14, 12, 296, 58, 'rgba(13,30,50,0.82)');
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath(); ctx.arc(40, 41, 13, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c9920e'; ctx.lineWidth = 2; ctx.stroke();
  drawText(ctx, 'c', 40, 42, 16, '#8a5f06', 'center', 900);
  drawText(ctx, `${state.coins}`, 62, 32, 22, '#ffe9a8');
  drawText(ctx, `caught ${state.caught.length} · earned ${state.earned}`, 62, 54, 13.5, '#bfe0f2', 'left', 600);
  if (state.combo >= 2) drawText(ctx, `COMBO x${state.combo}`, 300, 32, 16, '#7fe0c3', 'right', 900);
  // top-centre: day clock arc
  panel(ctx, 520, 12, 240, 58, 'rgba(13,30,50,0.82)');
  const mins = Math.max(0, Math.floor(state.dayLeft / 60));
  const secs = Math.max(0, Math.floor(state.dayLeft % 60));
  drawText(ctx, state.dayLeft > 60 ? '☀  Fishing day' : '🌇  Last light!', 640, 30, 15, '#ffe9a8', 'center', 800);
  drawText(ctx, `${mins}:${String(secs).padStart(2, '0')} left`, 640, 53, 19, '#fff7e8', 'center', 900);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, 545, 62, 190, 5, 2.5); ctx.fill();
  ctx.fillStyle = state.dayLeft > 45 ? '#ffd23f' : '#ff8a66';
  roundRect(ctx, 545, 62, 190 * Math.max(0, 1 - state.day01), 5, 2.5); ctx.fill();
  // top-right: bait + keys
  panel(ctx, 962, 12, 304, 58, 'rgba(13,30,50,0.82)');
  drawText(ctx, `Bait: ${BAITS[state.baitIndex].name}  (1-4)`, 978, 30, 15, '#ffe9a8', 'left', 800);
  drawText(ctx, 'B shop · L logbook · M sound · P pause', 978, 53, 13, '#bfe0f2', 'left', 600);
  // quest tracker, right side
  const nextQuest = QUESTS.find((q) => !state.questsDone.has(q.id));
  if (nextQuest && !['title', 'end'].includes(state.mode)) {
    panel(ctx, 962, 80, 304, 46, 'rgba(13,30,50,0.72)');
    const prog = Math.min(nextQuest.goal, Math.floor(questMetric(nextQuest) * 10) / 10);
    drawText(ctx, `★ ${nextQuest.text}`, 978, 96, 14.5, '#ffe9a8', 'left', 800);
    drawText(ctx, `${prog} / ${nextQuest.goal}   reward ${nextQuest.reward}c`, 978, 115, 12.5, '#bfe0f2', 'left', 600);
  }
  if (state.messageT > 0 && state.message) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, state.messageT);
    drawText(ctx, state.message, 640, state.mode==='fight'?362:452, 17, '#fff7e8', 'center', 800);
    ctx.restore();
  }
  if (state.toastT > 0 && state.toast) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, state.toastT);
    panel(ctx, 390, 84, 500, 40, 'rgba(90,58,16,0.92)');
    drawText(ctx, state.toast, 640, 104, 16.5, '#ffe9a8', 'center', 900);
    ctx.restore();
  }
}

function drawAimAndCharge(tip) {
  if (!SHOT && (state.mode === 'aim' || state.mode === 'charging')) {
    // dotted trajectory preview
    const power = 340 + (state.mode === 'charging' ? state.charge : 0.45) * (560 + state.tackle.rod * 55);
    let x = tip.x, y = tip.y;
    let vx = Math.cos(state.aimAngle) * power, vy = Math.sin(state.aimAngle) * power;
    ctx.fillStyle = 'rgba(255,247,232,0.75)';
    for (let i = 0; i < 46; i++) {
      vy += 620 * 0.045; x += vx * 0.045; y += vy * 0.045;
      if (y > WATER_Y) break;
      if (i % 2 === 0) { ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill(); }
    }
    if (y <= WATER_Y + 30) {
      ctx.strokeStyle = 'rgba(255,210,63,0.9)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(x, WATER_Y + 4, 15, 5, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }
  if (state.mode === 'charging') {
    panel(ctx, 470, 392, 340, 44, 'rgba(13,30,50,0.88)');
    drawText(ctx, 'CAST POWER', 640, 404, 13, '#bfe0f2', 'center', 800);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    roundRect(ctx, 492, 414, 296, 13, 6); ctx.fill();
    const grad = ctx.createLinearGradient(492, 0, 788, 0);
    grad.addColorStop(0, '#7fe0c3'); grad.addColorStop(0.65, '#ffd23f'); grad.addColorStop(1, '#ff8a66');
    ctx.fillStyle = grad;
    roundRect(ctx, 492, 414, 296 * state.charge, 13, 6); ctx.fill();
  }
}

function drawFightMeters() {
  if (state.mode !== 'fight' || !state.hooked) return;
  const h = state.hooked;
  panel(ctx, 380, 382, 520, 86, 'rgba(13,30,50,0.9)');
  drawText(ctx, `${h.species.name} · ${h.kg.toFixed(2)} kg`, 640, 400, 17, '#ffe9a8', 'center', 900);
  // tension bar with green sweet spot
  drawText(ctx, 'TENSION', 404, 424, 12, '#bfe0f2', 'left', 800);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  roundRect(ctx, 480, 416, 396, 15, 7); ctx.fill();
  ctx.fillStyle = 'rgba(127,224,195,0.5)';
  roundRect(ctx, 480 + 396 * 0.45, 416, 396 * 0.4, 15, 7); ctx.fill();
  const t01 = Math.min(1, h.tension / (1 + state.tackle.line * 0.14));
  ctx.fillStyle = t01 > 0.85 ? '#ff6b5e' : t01 > 0.62 ? '#ffb85c' : '#7fe0c3';
  roundRect(ctx, 480, 416, Math.max(10, 396 * t01), 15, 7); ctx.fill();
  // stamina + distance
  drawText(ctx, 'FISH', 404, 450, 12, '#bfe0f2', 'left', 800);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  roundRect(ctx, 480, 443, 240, 12, 6); ctx.fill();
  ctx.fillStyle = '#6ec6e8';
  roundRect(ctx, 480, 443, Math.max(6, 240 * Math.max(0, h.stamina / h.maxStamina)), 12, 6); ctx.fill();
  drawText(ctx, `${Math.max(0, Math.round(h.dist / 9))} m`, 850, 450, 15, '#fff7e8', 'center', 900);
}

function drawTitle() {
  ctx.fillStyle = 'rgba(10,24,44,0.42)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 330, 56, 620, 330, 'rgba(13,30,50,0.92)');
  drawText(ctx, '🏮  LENTERA LAGOON  🎣', 640, 104, 42, '#ffe9a8', 'center', 900);
  drawText(ctx, 'One dawn, one dock, ten fish worth bragging about.', 640, 140, 17, '#bfe0f2', 'center', 600);
  const lines = [
    '🖱  Aim with the mouse — hold SPACE / mouse to charge, release to cast',
    '🎯  Far casts reach deep water, where the rare fish live',
    '❗  Strike the instant the ! appears (fast = PERFECT HOOK)',
    '🎣  Hold to reel, ease off in the red, lean with A / D against its runs',
    '🪙  Sell catches, buy tackle & bait (B), fill the logbook (L)',
    '★  Finish quests before last light — 210 seconds of fishing day',
  ];
  lines.forEach((line, i) => drawText(ctx, line, 640, 182 + i * 27, 15.5, '#fff7e8', 'center', 600));
  const pulse = 0.75 + Math.sin(state.t * 4) * 0.25;
  ctx.save(); ctx.globalAlpha = pulse;
  drawText(ctx, 'Press SPACE or click to start fishing', 640, 358, 20, '#7fe0c3', 'center', 900);
  ctx.restore();
  const best = Number(localStorage.getItem('lentera-best') || 0);
  if (best > 0) drawText(ctx, `Best day so far: ${best} coins earned`, 640, 414, 14, '#ffd98a', 'center', 700);
}

function drawCaught() {
  const c = state.lastCatch;
  if (!c) return;
  ctx.fillStyle = 'rgba(10,24,44,0.38)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 400, 78, 480, 318, 'rgba(13,30,50,0.94)');
  drawText(ctx, c.perfect ? '✨ PERFECT CATCH! ✨' : '🎣  CAUGHT!', 640, 112, 26, '#7fe0c3', 'center', 900);
  // sunburst behind the fish
  ctx.save();
  ctx.translate(640, 196);
  ctx.fillStyle = 'rgba(255,210,63,0.16)';
  for (let i = 0; i < 12; i++) {
    ctx.save(); ctx.rotate((i / 12) * Math.PI * 2 + state.t * 0.25);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(128, -13); ctx.lineTo(128, 13); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  ctx.save();
  ctx.translate(640, 196);
  ctx.rotate(Math.sin(state.t * 6) * 0.08);
  drawFish(ctx, c.species, 190 + Math.min(70, c.kg * 9), state.t, { wag: 0.3, wagSpeed: 11 });
  ctx.restore();
  drawText(ctx, c.species.name, 640, 282, 27, '#ffe9a8', 'center', 900);
  drawText(ctx, `${c.kg.toFixed(2)} kg   ·   sold for ${c.price} coins${state.combo >= 2 ? `   ·   combo x${state.combo}` : ''}`, 640, 312, 16.5, '#fff7e8', 'center', 800);
  drawText(ctx, `“${c.species.note}”`, 640, 340, 14, '#bfe0f2', 'center', 600);
  drawText(ctx, `Catch #${state.caught.length} of the day · ${state.coins} coins in pocket`, 640, 364, 13.5, '#ffd98a', 'center', 700);
  drawText(ctx, 'SPACE / click to cast again', 640, 420, 15, '#7fe0c3', 'center', 800);
}

function drawShop() {
  ctx.fillStyle = 'rgba(10,24,44,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 310, 40, 660, 400, 'rgba(13,30,50,0.95)');
  drawText(ctx, '🛒  Dock Shop', 640, 70, 27, '#ffe9a8', 'center', 900);
  drawText(ctx, `${state.coins} coins · ↑↓ + ENTER, or click · B / ESC to close`, 640, 96, 13.5, '#bfe0f2', 'center', 600);
  const rows = shopRows();
  rows.forEach((row, i) => {
    const y = 118 + i * 40;
    if (i === state.shopCursor) {
      ctx.fillStyle = 'rgba(255,210,63,0.18)';
      roundRect(ctx, 332, y - 18, 616, 37, 10); ctx.fill();
      ctx.strokeStyle = 'rgba(255,210,63,0.7)'; ctx.lineWidth = 1.6; ctx.stroke();
    }
    drawText(ctx, row.label, 352, y - 6, 16, '#fff7e8', 'left', 800);
    drawText(ctx, row.desc, 352, y + 11, 12.5, '#9fc6dd', 'left', 600);
    if (row.cost !== null) drawText(ctx, `${row.cost}c`, 928, y, 17, state.coins >= row.cost ? '#ffd23f' : '#ff8a66', 'right', 900);
    else drawText(ctx, '—', 928, y, 16, '#7fe0c3', 'right', 900);
  });
}

function drawLog() {
  ctx.fillStyle = 'rgba(10,24,44,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 190, 36, 900, 408, 'rgba(13,30,50,0.95)');
  const found = new Set(state.caught.map((c) => c.species.id));
  drawText(ctx, `📖  Lagoon Logbook — ${found.size} / ${SPECIES.length} species`, 640, 66, 25, '#ffe9a8', 'center', 900);
  SPECIES.forEach((sp, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 235 + col * 450, y = 116 + row * 62;
    const mine = state.caught.filter((c) => c.species.id === sp.id);
    ctx.save();
    ctx.translate(x + 52, y);
    if (mine.length) drawFish(ctx, sp, 92, state.t, { phase: i });
    else {
      ctx.globalAlpha = 0.28;
      drawFish(ctx, { ...sp, body: '#5a6b7d', belly: '#5a6b7d', fin: '#46566a', pattern: 'plain' }, 92, state.t, { phase: i });
    }
    ctx.restore();
    drawText(ctx, mine.length ? sp.name : '???', x + 118, y - 12, 16, mine.length ? '#fff7e8' : '#7d93a8', 'left', 800);
    drawText(ctx, mine.length
      ? `x${mine.length} · best ${Math.max(...mine.map((m) => m.kg)).toFixed(2)} kg · ${sp.value}c base`
      : `lives ${sp.depth < 0.45 ? 'in the shallows' : sp.depth < 0.7 ? 'by the reef shelf' : 'in deep water'}`, x + 118, y + 10, 12.5, '#9fc6dd', 'left', 600);
  });
  drawText(ctx, 'L / ESC to close', 640, 426, 13.5, '#bfe0f2', 'center', 600);
}

function drawEnd() {
  ctx.fillStyle = 'rgba(16,20,48,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 350, 52, 580, 368, 'rgba(13,30,50,0.95)');
  drawText(ctx, '🌇  Last light — day complete!', 640, 92, 27, '#ffe9a8', 'center', 900);
  const species = new Set(state.caught.map((c) => c.species.id)).size;
  const lines = [
    ['Fish landed', `${state.caught.length}`],
    ['Coins earned', `${state.earned}c`],
    ['Heaviest fish', state.heaviest ? `${state.heaviest.toFixed(2)} kg` : '—'],
    ['Species found', `${species} / ${SPECIES.length}`],
    ['Perfect hooks', `${state.perfects} / ${state.strikes}`],
    ['Best combo', `x${state.bestCombo}`],
    ['Quests done', `${state.questsDone.size} / ${QUESTS.length}`],
  ];
  lines.forEach(([k, v], i) => {
    drawText(ctx, k, 470, 140 + i * 31, 16.5, '#bfe0f2', 'left', 600);
    drawText(ctx, v, 810, 140 + i * 31, 17.5, '#fff7e8', 'right', 900);
  });
  const grade = state.earned >= 420 ? 'S — Lagoon Legend!' : state.earned >= 300 ? 'A — Master of the dock' : state.earned >= 190 ? 'B — A fine day’s fishing' : state.earned >= 90 ? 'C — The lanterns approve' : 'D — The fish send their regards';
  drawText(ctx, grade, 640, 372, 21, '#7fe0c3', 'center', 900);
  drawText(ctx, 'SPACE / click for the title — tackle & coins carry over', 640, 402, 13.5, '#ffd98a', 'center', 700);
}

function draw() {
  drawScene();
  const strain = state.mode === 'fight' && state.hooked ? Math.min(1, state.hooked.tension) : state.mode === 'charging' ? state.charge * 0.35 : 0.05;
  const lean = state.mode === 'fight' ? ((keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0)) : 0;
  const tip = drawFisher(ctx, FISHER.x, FISHER.y, state.t, state.aimAngle, lean, strain, state.tackle.rod);
  if (!['shop', 'log', 'end'].includes(state.mode)) drawLineAndLure(tip);
  for (const p of state.particles) {
    ctx.save();
    ctx.globalAlpha = 1 - p.age / p.life;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  drawAimAndCharge(tip);
  drawFightMeters();
  if (state.mode !== 'title') drawHUD();
  if (state.mode === 'title') drawTitle();
  if (state.mode === 'caught') drawCaught();
  if (state.mode === 'shop') drawShop();
  if (state.mode === 'log') drawLog();
  if (state.mode === 'end') drawEnd();
  if (state.paused) {
    ctx.fillStyle = 'rgba(8,20,38,0.6)'; ctx.fillRect(0, 0, W, H);
    drawText(ctx, '⏸  Paused — P to resume', 640, 240, 30, '#ffe9a8', 'center', 900);
  }
}

// ---------- screenshot staging (deterministic scenes for the dossier) ----------
function stageShot(name) {
  state.t = 12.5;
  state.coins = 148;
  state.earned = 132;
  state.tackle = { rod: 2, line: 1, lantern: 1, basket: 0 };
  state.baitOwned = [true, true, false, false];
  state.baitIndex = 1;
  state.caught = [
    { species: SPECIES[1], kg: 0.92, price: 15, perfect: false },
    { species: SPECIES[4], kg: 2.31, price: 44, perfect: true },
    { species: SPECIES[3], kg: 3.05, price: 38, perfect: false },
    { species: SPECIES[7], kg: 2.4, price: 118, perfect: false },
  ];
  state.combo = 3; state.bestCombo = 3; state.heaviest = 3.05;
  state.dayLeft = 138; state.day01 = 0.34;
  if (name === 'cover') {
    state.mode = 'title';
    state.aimAngle = -0.78;
  } else if (name === 'fight') {
    state.mode = 'fight';
    state.aimAngle = -0.42;
    state.hooked = {
      species: SPECIES[9], kg: 4.62, stamina: 58, maxStamina: 96,
      dist: 520, tension: 0.68, runT: 9, dir: 1, x: FISHER.x + 90 + 520,
      y: WATER_Y + 92, surge: 0,
    };
    say('Golden Sailfin on the line! Hold to reel — ease off in the red.', 99);
  } else if (name === 'catch') {
    state.mode = 'caught';
    state.lastCatch = { species: SPECIES[7], kg: 2.4, price: 118, perfect: true };
  } else if (name === 'shop') {
    state.mode = 'shop';
    state.shopCursor = 2;
  }
  for (let i = 0; i < 8; i++) ripple(520 + i * 62, WATER_Y + 5 + (i % 3) * 7, i % 3 === 0);
  spawnParticles(760, WATER_Y - 8, 14, ['#dff6ff', '#ffffff'], 90, 300, 0.9);
}

if (SHOT) {
  stageShot(SHOT);
  // settle particles/ripples into a lively frozen frame
  for (let i = 0; i < 26; i++) update(1 / 60);
  state.mode = SHOT === 'cover' ? 'title' : SHOT === 'fight' ? 'fight' : SHOT === 'catch' ? 'caught' : 'shop';
  draw();
  window.__shotReady = true;
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!state.paused) update(dt);
    draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
