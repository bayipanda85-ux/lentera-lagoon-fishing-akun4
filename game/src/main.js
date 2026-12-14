// Lentera Lagoon — a dawn-to-dusk fishing day: cast by depth, strike the bite,
// fight tension in the sweet spot, sell the catch, upgrade the dock gear.
import { SPECIES, BAITS, QUESTS, ZONES, zoneForX, pickSpecies, rarityOf } from './species.js';
import { createAudio } from './audio.js';
import { W, H, SURFACE, roundRect, drawBackdrop, drawWater, drawDockAndFisher, drawFish, drawBobber, drawLine } from './art.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let seed = parseInt(params.get('seed') || '7', 10) || 7;
function rng() { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const rand = (a, b) => a + rng() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const audio = createAudio();
const DAY_SECONDS = 210;

const S = {
  mode: 'title', returnMode: 'aim', paused: false, t: 0, day: 0.06, timeLeft: DAY_SECONDS,
  coins: 40, earned: 0, caught: 0, combo: 0, bestKg: 0, mouseX: 760, mouseY: SURFACE,
  power: 0, chargeDir: 1, wind: 0.3, windTimer: 8,
  gear: { rod: 1, line: 1, lantern: 1, basket: 1 },
  bait: 0, baitCounts: [Infinity, 1, 0, 0],
  log: {}, questsDone: {}, message: '', messageT: 0,
  fly: null, bobberX: 760, waitT: 0, nibbleT: 0, biteT: 0, dip: 0, hooked: null,
  catchCard: null, shopRects: [], reelSoundT: 0, endGrade: '', frenzy: 0, frenzyNext: 38, shake: 0, slowmo: 0, jumpers: [], bestDay: Number(localStorage.getItem('lentera-best') || 0),
};
const ambient = [];
for (let i = 0; i < 10; i++) {
  const sp = SPECIES[Math.floor(rng() * SPECIES.length)];
  ambient.push({ sp, x: rand(380, 1220), y: rand(300, 432), dir: rng() < 0.5 ? -1 : 1, speed: rand(14, 34) * sp.speed, size: rand(46, 86), phase: rand(0, 6) });
}
let particles = [], floaters = [], ripples = [];
const keys = {};
let pointerDown = false;

function say(msg, dur = 2.6) { S.message = msg; S.messageT = dur; }
function floater(x, y, text, color = '#fef08a', size = 26) { floaters.push({ x, y, text, color, size, life: 1.6 }); }
function splash(x, y, n, color = '#e0f2fe') {
  for (let i = 0; i < n; i++) particles.push({ x, y, vx: rand(-70, 70), vy: rand(-190, -40), g: 420, life: rand(0.4, 0.9), r: rand(1.6, 4), color });
  ripples.push({ x, y: SURFACE + 4, r: 8, life: 1 });
}
function bubbles(x, y, n) {
  for (let i = 0; i < n; i++) particles.push({ x: x + rand(-16, 16), y: y + rand(-8, 8), vx: rand(-8, 8), vy: rand(-46, -22), g: -30, life: rand(0.7, 1.4), r: rand(1.5, 4.5), color: 'rgba(224,242,254,0.85)' });
}
function zoneDepth(zoneId) { return zoneId === 'shallows' ? 322 : zoneId === 'reef' ? 368 : 414; }
function predictedLanding() {
  return clamp(368 + S.power * (760 + S.gear.rod * 26) + S.wind * 46, 356, 1216);
}
function startDay() {
  S.mode = 'aim'; S.day = 0.06; S.timeLeft = DAY_SECONDS; S.coins = 40; S.earned = 0;
  S.caught = 0; S.combo = 0; S.bestKg = 0; S.gear = { rod: 1, line: 1, lantern: 1, basket: 1 };
  S.bait = 0; S.baitCounts = [Infinity, 1, 0, 0]; S.log = {}; S.questsDone = {};
  S.hooked = null; S.catchCard = null; S.paused = false;
  say('Aim with the mouse — hold to charge your cast!', 3.4);
}
function beginCharge() {
  if (S.mode !== 'aim') return;
  S.mode = 'charge'; S.power = 0; S.chargeDir = 1; audio.unlock();
}
function releaseCast() {
  if (S.mode !== 'charge') return;
  const targetX = predictedLanding();
  S.fly = { x: 374, y: 122, fromX: 374, fromY: 122, toX: targetX, t: 0, dur: 0.55 + S.power * 0.45 };
  S.mode = 'fly'; audio.cast();
}
function landBobber(x) {
  S.bobberX = x; S.mode = 'wait'; S.dip = 0;
  const zone = zoneForX(x);
  if (S.bait > 0) {
    if (S.baitCounts[S.bait] > 0) S.baitCounts[S.bait]--;
    if (S.baitCounts[S.bait] <= 0) { say(`${BAITS[S.bait].name} used up — back to Dock Crumb`, 2.4); S.bait = 0; }
  }
  const baitBoost = BAITS[S.bait].bite;
  const duskBoost = S.day > 0.72 ? 1 + S.gear.lantern * 0.14 : 1;
  const base = zone.id === 'shallows' ? rand(1.6, 3.4) : zone.id === 'reef' ? rand(2.6, 5) : rand(4, 7.5);
  S.waitT = base / (baitBoost * duskBoost * (S.frenzy > 0 ? 1.9 : 1));
  S.nibbleT = rand(0.7, 1.4);
  splash(x, SURFACE, 16); audio.plip();
  say(`${zone.name} — ${zone.hint}. Wait for the !`, 2.2);
}
function triggerBite() {
  S.mode = 'bite'; S.biteT = 0; S.dip = 10;
  const zone = zoneForX(S.bobberX);
  const rare = BAITS[S.bait].rare * (S.day > 0.72 ? 1 + S.gear.lantern * 0.35 : 1) * (S.frenzy > 0 ? 2.6 : 1);
  const sp = pickSpecies(zone.id, rng, rare);
  const kg = sp.kg[0] + Math.pow(rng(), 1.6) * (sp.kg[1] - sp.kg[0]);
  S.pending = { sp, kg };
  splash(S.bobberX, SURFACE, 22); audio.bite();
}
function strike() {
  if (S.mode === 'bite') {
    const perfect = S.biteT < 0.3;
    const { sp, kg } = S.pending;
    S.hooked = {
      sp, kg, x: S.bobberX, y: zoneDepth(sp.zone) - 18,
      size: clamp(74 + kg * 15, 84, 238), distance: clamp((S.bobberX - 330) / 9, 26, 96),
      stamina: perfect ? 68 : 100, tension: 42, danger: 0, surge: false, surgeWarn: 0,
      surgeT: rand(1.6, 3), runDir: rng() < 0.5 ? -1 : 1, stun: perfect ? 1.6 : 0, perfect,
    };
    S.mode = 'fight'; S.shake = perfect ? 7 : 3; S.slowmo = perfect ? 0.45 : 0; audio.hook(perfect); audio.splash(kg > 5);
    splash(S.bobberX, SURFACE, perfect ? 30 : 18, '#fef08a');
    floater(S.bobberX, SURFACE - 66, perfect ? 'PERFECT HOOK!' : 'HOOKED!', perfect ? '#fde047' : '#fff', perfect ? 34 : 28);
    say(perfect ? 'Perfect hook — it is stunned. Reel now!' : 'Hold to reel. Ease off in the red!', 2.6);
  } else if (S.mode === 'wait') {
    S.waitT += rand(1.4, 2.4); S.dip = 0; audio.plip();
    floater(S.bobberX, SURFACE - 52, 'too soon…', '#e2e8f0', 22);
    say('You struck at a nibble — the fish backed off.', 2);
  }
}
function landFish() {
  const h = S.hooked;
  S.combo++;
  const comboMult = 1 + Math.min(S.combo - 1, 8) * 0.1;
  const basketMult = 1 + (S.gear.basket - 1) * 0.12;
  const coins = Math.max(3, Math.round(h.kg * h.sp.price * comboMult * basketMult * (S.frenzy > 0 ? 1.5 : 1)));
  const isNew = !S.log[h.sp.id];
  S.log[h.sp.id] = { count: (S.log[h.sp.id]?.count || 0) + 1, best: Math.max(S.log[h.sp.id]?.best || 0, h.kg) };
  S.coins += coins; S.earned += coins; S.caught++; S.bestKg = Math.max(S.bestKg, h.kg);
  S.catchCard = { sp: h.sp, kg: h.kg, coins, combo: S.combo, perfect: h.perfect, isNew, rarity: rarityOf(h.sp), frenzy: S.frenzy > 0 };
  for (let i = 0; i < 46; i++) particles.push({ x: 640 + rand(-190, 190), y: 150 + rand(-30, 30), vx: rand(-90, 90), vy: rand(-160, -30), g: 300, life: rand(0.7, 1.5), r: rand(2, 5), color: ['#fde047','#fb7185','#38bdf8','#86efac'][i % 4] });
  S.hooked = null; S.mode = 'catch';
  audio.fanfare(h.kg > 5 || h.sp.price > 50); audio.coin(); audio.splash(true);
  splash(330, SURFACE, 34, '#fef08a');
  checkQuests();
}
function loseFish(reason) {
  S.hooked = null; S.pending = null; S.combo = 0; S.mode = 'aim';
  if (reason === 'snap') { S.shake = 10; audio.snap(); say('SNAP! The line gave way — ease off in the red.', 3); floater(560, 180, 'LINE SNAPPED!', '#fca5a5', 34); }
  else { audio.splash(false); say('It slipped the hook and ran for the deep…', 2.8); floater(700, 180, 'IT ESCAPED', '#e2e8f0', 30); }
}
function questProgress(q) {
  if (q.id === 'five') return S.caught;
  if (q.id === 'monster') return S.bestKg;
  if (q.id === 'variety') return Object.keys(S.log).length;
  return S.earned;
}
function checkQuests() {
  for (const q of QUESTS) {
    if (!S.questsDone[q.id] && questProgress(q) >= q.goal) {
      S.questsDone[q.id] = true; S.coins += q.reward; audio.quest();
      floater(640, 120, `QUEST: ${q.name}  +${q.reward} coins`, '#86efac', 28);
    }
  }
}
function endDay() {
  S.mode = 'end'; S.hooked = null;
  const score = S.earned + Object.keys(S.log).length * 45 + S.bestKg * 12;
  S.endGrade = score > 950 ? 'S — Lagoon Legend' : score > 650 ? 'A — Lantern Master' : score > 420 ? 'B — Reef Fisher' : score > 220 ? 'C — Dock Hand' : 'D — Still Learning';
  S.bestDay = Math.max(S.bestDay, Math.round(score)); try { localStorage.setItem('lentera-best', String(S.bestDay)); } catch {}
  audio.fanfare(score > 650);
}
const SHOP_ITEMS = [
  { key: 'rod', name: 'Bamboo Rod', desc: 'longer casts, faster reel', base: 55 },
  { key: 'line', name: 'Braided Line', desc: 'tension climbs slower', base: 50 },
  { key: 'lantern', name: 'Paper Lantern', desc: 'dusk bites + rare fish', base: 45 },
  { key: 'basket', name: 'Woven Basket', desc: '+12% sale price / level', base: 48 },
];
function shopPrice(item) { return Math.round(item.base * Math.pow(1.75, S.gear[item.key] - 1)); }
function buyShop(index) {
  if (index < 4) {
    const item = SHOP_ITEMS[index];
    if (S.gear[item.key] >= 5) { say('Already at max level.'); return; }
    const price = shopPrice(item);
    if (S.coins < price) { say(`Need ${price} coins for ${item.name}.`); audio.ui(); return; }
    S.coins -= price; S.gear[item.key]++; audio.buy();
    say(`${item.name} upgraded to Lv ${S.gear[item.key]}!`);
  } else {
    const bait = BAITS[index - 3];
    if (S.coins < bait.price) { say(`Need ${bait.price} coins for ${bait.name}.`); return; }
    S.coins -= bait.price; S.baitCounts[index - 3] += 3; S.bait = index - 3; audio.buy();
    say(`${bait.name} x3 bought and equipped (keys 1-4).`);
  }
}
function update(dt) {
  S.t += dt;
  if (S.messageT > 0) S.messageT -= dt;
  for (const f of ambient) {
    f.x += f.dir * f.speed * dt; f.y += Math.sin(S.t * 1.4 + f.phase) * 7 * dt;
    if (f.x > 1240) f.dir = -1; if (f.x < 360) f.dir = 1;
    f.y = clamp(f.y, 292, 440);
    if (rng() < dt * 0.12) bubbles(f.x + f.dir * f.size * 0.4, f.y - 6, 2);
  }
  particles = particles.filter((p) => { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; return p.life > 0; });
  floaters = floaters.filter((f) => { f.life -= dt; f.y -= 34 * dt; return f.life > 0; });
  ripples = ripples.filter((r) => { r.life -= dt * 0.8; r.r += 42 * dt; return r.life > 0; });
  if (S.paused || shot) return;
  const fishing = ['aim', 'charge', 'fly', 'wait', 'bite', 'fight', 'catch'].includes(S.mode);
  if (fishing) {
    S.timeLeft -= dt;
    S.day = clamp(0.06 + (1 - S.timeLeft / DAY_SECONDS) * 0.9, 0.06, 0.97);
    if (S.timeLeft <= 0) { endDay(); return; }
    if (S.frenzy > 0) { S.frenzy -= dt; if (rng() < dt * 7) splash(rand(420, 1180), SURFACE, 4, '#fde047'); }
    else { S.frenzyNext -= dt; if (S.frenzyNext <= 0 && S.timeLeft > 25) { S.frenzy = 14; S.frenzyNext = rand(42, 58); say('🔔 LANTERN FRENZY! Fast bites · rare fish · +50% coins!', 3.6); audio.quest(); } }
    if (rng() < dt * 0.22) S.jumpers.push({ x: rand(430, 1170), t: 0, sp: SPECIES[Math.floor(rng() * 8)], dir: rng() < 0.5 ? -1 : 1 });
    S.jumpers = S.jumpers.filter((j) => { j.t += dt * 1.5; return j.t < 1; });
    S.shake = Math.max(0, S.shake - dt * 26);
    S.windTimer -= dt;
    if (S.windTimer <= 0) { S.windTimer = rand(9, 16); S.wind = rand(-1, 1); if (Math.abs(S.wind) > 0.65) say(S.wind > 0 ? 'Wind picks up — casts drift right →' : 'Wind picks up — casts drift left ←', 2.2); }
  }
  if (S.mode === 'charge') {
    S.power += S.chargeDir * dt / 1.05;
    if (S.power >= 1) { S.power = 1; S.chargeDir = -1; }
    if (S.power <= 0) { S.power = 0; S.chargeDir = 1; }
  } else if (S.mode === 'fly' && S.fly) {
    S.fly.t += dt / S.fly.dur;
    const u = clamp(S.fly.t, 0, 1);
    S.fly.x = S.fly.fromX + (S.fly.toX - S.fly.fromX) * u;
    S.fly.y = S.fly.fromY + (SURFACE - S.fly.fromY) * u - Math.sin(u * Math.PI) * (120 + S.power * 90);
    if (u >= 1) { const x = S.fly.toX; S.fly = null; landBobber(x); }
  } else if (S.mode === 'wait') {
    S.waitT -= dt; S.nibbleT -= dt;
    S.dip = Math.max(0, S.dip - dt * 14);
    if (S.nibbleT <= 0 && S.waitT > 0.45) {
      S.nibbleT = rand(0.8, 1.7); S.dip = rand(3, 6); audio.nibble();
      ripples.push({ x: S.bobberX, y: SURFACE + 4, r: 7, life: 0.8 });
      floater(S.bobberX + 24, SURFACE - 38, 'nibble…', '#bae6fd', 18);
    }
    if (S.waitT <= 0) triggerBite();
  } else if (S.mode === 'bite') {
    S.biteT += dt; S.dip = 9 + Math.sin(S.t * 26) * 3;
    if (S.biteT > 0.85 + S.gear.lantern * 0.06) {
      S.pending = null; S.combo = 0; S.mode = 'aim'; S.dip = 0;
      say('Too slow — it took the bait and left.', 2.4); audio.plip();
    }
  } else if (S.mode === 'fight' && S.hooked) {
    updateFight(dt);
  }
}
function updateFight(dt) {
  const h = S.hooked;
  const reeling = pointerDown || keys[' '];
  const lean = (keys['d'] ? 1 : 0) - (keys['a'] ? 1 : 0);
  h.stun = Math.max(0, h.stun - dt);
  h.surgeT -= dt;
  if (h.surgeT <= 0 && !h.surge && h.stun <= 0) { h.surge = true; h.surgeWarn = 1.15; h.runDir = rng() < 0.5 ? -1 : 1; audio.creak(); }
  if (h.surge) { h.surgeWarn -= dt; if (h.surgeWarn <= 0) { h.surge = false; h.surgeT = rand(2.2, 4.2) / h.sp.speed; } }
  const sweet = h.tension >= 34 && h.tension <= 76;
  if (reeling) {
    const pull = (7.5 + S.gear.rod * 1.7) * (sweet ? 1.45 : 0.8) * (h.stun > 0 ? 1.5 : 1);
    h.distance -= pull * dt * (h.surge ? 0.35 : 1);
    h.tension += dt * (26 + h.sp.power * 15 - S.gear.line * 3.4) * (h.surge ? 1.55 : 1);
    if (sweet) h.stamina -= dt * (9 + S.gear.rod * 1.6);
    S.reelSoundT -= dt;
    if (S.reelSoundT <= 0) { S.reelSoundT = 0.09; audio.reelTick(); }
    if (rng() < dt * 5) bubbles(h.x, h.y - 14, 2);
  } else {
    h.tension -= dt * 34;
    if (h.stamina > 25 && h.stun <= 0) h.distance += dt * h.sp.power * 2.6;
    h.stamina = Math.min(100, h.stamina + dt * 2.2);
  }
  if (h.surge && h.stun <= 0) {
    h.distance += dt * h.sp.power * 5.2;
    h.x += h.runDir * dt * 46 * h.sp.speed;
    h.tension += dt * 13;
    if (rng() < dt * 8) splash(h.x, SURFACE, 3);
  }
  // lean against the run: correct lean bleeds tension, wrong lean adds it
  if (lean !== 0) h.tension += dt * (lean === -h.runDir ? -17 : 12);
  h.tension = clamp(h.tension, 0, 100);
  h.stamina = clamp(h.stamina, 0, 100);
  h.x = clamp(360 + h.distance * 8.6 + Math.sin(S.t * 2.2) * 14, 380, 1200);
  h.y = clamp(zoneDepth(h.sp.zone) - 26 + Math.sin(S.t * 3.1) * 13 - (100 - h.distance) * 0.35, 292, 428);
  if (h.tension > 88) { h.danger += dt * (0.75 + (h.tension - 88) / 22); if (rng() < dt * 6) audio.creak(); }
  else h.danger = Math.max(0, h.danger - dt * 0.8);
  if (h.danger >= 1) { loseFish('snap'); return; }
  if (h.distance <= 0) { landFish(); return; }
  if (h.distance >= 112) loseFish('escape');
}
// ---------- drawing ----------
function text(str, x, y, size, color = '#fff', align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(8,20,36,0.55)'; ctx.fillText(str, x + 2, y + 2);
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}
function panel(x, y, w, h, alpha = 0.88) {
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 5;
  roundRect(ctx, x, y, w, h, 16); ctx.fillStyle = `rgba(10,32,52,${alpha})`; ctx.fill();
  ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(253,224,171,0.75)'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
}
function bar(x, y, w, h, frac, color, bg = 'rgba(15,23,42,0.75)') {
  roundRect(ctx, x, y, w, h, h / 2); ctx.fillStyle = bg; ctx.fill();
  if (frac > 0) { roundRect(ctx, x + 2, y + 2, Math.max(h - 4, (w - 4) * clamp(frac, 0, 1)), h - 4, (h - 4) / 2); ctx.fillStyle = color; ctx.fill(); }
}
function drawHUD() {
  ctx.fillStyle = 'rgba(8,25,44,0.72)'; ctx.fillRect(0, 0, W, 46);
  text('LENTERA LAGOON', 18, 24, 19, '#fde68a');
  text(`● ${S.coins} coins`, 252, 24, 20, '#fde047');
  text(`Fish ${S.caught}`, 398, 24, 19);
  text(S.combo > 1 ? `COMBO x${S.combo}` : 'combo —', 492, 24, 19, S.combo > 1 ? '#fda4af' : '#cbd5e1');
  const baitName = BAITS[S.bait].name + (S.bait ? ` (${S.baitCounts[S.bait]})` : '');
  text(`Bait ${S.bait + 1}: ${baitName}`, 628, 24, 17, '#bae6fd');
  const mins = Math.max(0, Math.ceil(S.timeLeft));
  text(`${Math.floor(mins / 60)}:${String(mins % 60).padStart(2, '0')}`, 1012, 24, 21, S.timeLeft < 30 ? '#fca5a5' : '#fff', 'right');
  bar(1026, 16, 150, 15, S.timeLeft / DAY_SECONDS, S.day > 0.75 ? '#fb923c' : '#facc15');
  text(S.day < 0.3 ? 'dawn' : S.day < 0.68 ? 'midday' : 'dusk', 1186, 24, 16, '#fed7aa');
  if (Math.abs(S.wind) > 0.2) text(S.wind > 0 ? 'wind →' : '← wind', 902, 24, 16, '#e0f2fe', 'right');
  if (S.frenzy > 0 && !['title','shop','log','end'].includes(S.mode)) {
    panel(452, 52, 376, 34, 0.85); text(`🔔 LANTERN FRENZY ${Math.ceil(S.frenzy)}s · +50% coins`, W / 2, 69, 18, '#fde047', 'center', 900);
  }
  if (['aim','charge','wait'].includes(S.mode)) {
    panel(1022, 56, 244, 92, 0.72);
    text('GOAL by dusk', 1038, 74, 15, '#fde68a');
    const nextQ = QUESTS.find((q) => !S.questsDone[q.id]);
    text(nextQ ? `○ ${nextQ.name}` : '✓ all quests done!', 1038, 98, 15, '#e2e8f0', 'left', 600);
    text(`species ${Object.keys(S.log).length}/${SPECIES.length} · best ${S.bestKg.toFixed(1)}kg`, 1038, 122, 14, '#bae6fd', 'left', 600);
  }
  // contextual hint
  const hints = {
    title: '', aim: 'Mouse aim · HOLD click/Space to charge · B shop · L logbook · 1-4 bait',
    charge: 'Release to cast — land in the zone you want!',
    fly: '', wait: 'Watch the bobber… strike ONLY on the !  (click / Space)',
    bite: 'STRIKE NOW!', fight: 'HOLD to reel · ease off in the red · A/D lean against the run',
    catch: 'Click / Space to keep fishing', shop: 'Click to buy · B / Esc to close', log: 'L / Esc to close', end: 'R — fish another day',
  };
  if (hints[S.mode]) {
    ctx.fillStyle = 'rgba(8,25,44,0.62)'; ctx.fillRect(0, H - 34, W, 34);
    text(hints[S.mode], W / 2, H - 17, 18, '#e2e8f0', 'center', 600);
  }
  if (S.messageT > 0 && S.message) text(S.message, W / 2, 68, 22, '#fef9c3', 'center', 800);
}
function drawAimAndCast(tip) {
  if (S.mode === 'aim') {
    const zone = zoneForX(S.mouseX);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2; ctx.setLineDash([6, 7]);
    ctx.beginPath(); ctx.ellipse(S.mouseX, SURFACE + 4, 44, 11, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    text(`${zone.name}`, S.mouseX, SURFACE - 30, 19, '#fff', 'center', 800);
    text(zone.hint, S.mouseX, SURFACE - 10, 14, '#e0f2fe', 'center', 600);
  }
  if (S.mode === 'charge') {
    const land = predictedLanding();
    ctx.fillStyle = '#fef08a';
    for (let i = 1; i < 22; i++) {
      const u = i / 22;
      const x = tip.tipX + (land - tip.tipX) * u;
      const y = tip.tipY + (SURFACE - tip.tipY) * u - Math.sin(u * Math.PI) * (120 + S.power * 90);
      ctx.globalAlpha = 0.35 + u * 0.6; ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(land, SURFACE + 4, 30, 9, 0, 0, Math.PI * 2); ctx.stroke();
    text(zoneForX(land).name, land, SURFACE - 52, 20, '#fde047', 'center', 800);
    // power meter
    panel(18, 356, 252, 62, 0.8);
    text('CAST POWER', 34, 376, 16, '#fde68a');
    bar(34, 390, 220, 16, S.power, S.power > 0.85 ? '#f87171' : '#4ade80');
  }
  if (S.mode === 'fly' && S.fly) {
    drawLine(ctx, tip.tipX, tip.tipY, S.fly.x, S.fly.y, 26);
    drawBobber(ctx, S.fly.x, S.fly.y, S.t, 0);
  }
  if (S.mode === 'wait' || S.mode === 'bite') {
    drawLine(ctx, tip.tipX, tip.tipY, S.bobberX, SURFACE - 8 + S.dip, 34);
    const zone = zoneForX(S.bobberX);
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(S.bobberX, SURFACE + 6 + S.dip); ctx.lineTo(S.bobberX, zoneDepth(zone.id)); ctx.stroke();
    ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(S.bobberX, zoneDepth(zone.id), 5, 0, Math.PI * 2); ctx.fill();
    drawBobber(ctx, S.bobberX, SURFACE + Math.sin(S.t * 2.4) * 2, S.t, S.dip);
    if (S.mode === 'bite') {
      const pulse = 1 + Math.sin(S.t * 18) * 0.12;
      ctx.save(); ctx.translate(S.bobberX, SURFACE - 74); ctx.scale(pulse, pulse);
      ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.stroke();
      text('!', 0, 2, 46, '#fff', 'center', 900); ctx.restore();
      text('STRIKE!', S.bobberX, SURFACE - 122, 30, '#fde047', 'center', 900);
    }
  }
}
function drawFight(tip) {
  const h = S.hooked; if (!h) return;
  drawFish(ctx, h.sp, h.x, h.y, h.size, h.runDir > 0 ? 1 : -1, S.t, { hooked: true, angle: Math.sin(S.t * 5) * 0.1 });
  const mouthX = h.x + (h.runDir > 0 ? 1 : -1) * h.size * 0.48;
  const danger = h.tension > 88;
  drawLine(ctx, tip.tipX, tip.tipY, mouthX, h.y - 4, danger ? 2 : 14, danger ? '#fca5a5' : 'rgba(248,250,252,0.95)');
  if (h.surge) text('⚠ SURGE! Ease off!', W / 2, 104, 32, '#fca5a5', 'center', 900);
  else if (h.stun > 0) text('STUNNED — reel freely!', W / 2, 104, 28, '#86efac', 'center', 900);
  // tension meter with sweet spot
  const mx = 340, mw = 600, my = 366;
  panel(mx - 16, my - 34, mw + 32, 86, 0.82);
  text('LINE TENSION', mx, my - 16, 17, '#fde68a');
  text(h.tension > 88 ? 'RED = SNAP RISK!' : h.tension >= 34 && h.tension <= 76 ? 'SWEET SPOT — reel!' : h.tension < 20 ? 'too slack…' : '', mx + mw, my - 16, 17, danger ? '#fca5a5' : '#86efac', 'right', 800);
  roundRect(ctx, mx, my, mw, 22, 11); ctx.fillStyle = '#334155'; ctx.fill();
  ctx.fillStyle = '#2563eb'; ctx.fillRect(mx + mw * 0.12, my, mw * 0.22, 22);
  ctx.fillStyle = '#22c55e'; ctx.fillRect(mx + mw * 0.34, my, mw * 0.42, 22);
  ctx.fillStyle = '#f59e0b'; ctx.fillRect(mx + mw * 0.76, my, mw * 0.12, 22);
  ctx.fillStyle = '#dc2626'; ctx.fillRect(mx + mw * 0.88, my, mw * 0.12, 22);
  const nx = mx + mw * h.tension / 100;
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(nx, my - 7); ctx.lineTo(nx - 9, my - 20); ctx.lineTo(nx + 9, my - 20); ctx.closePath(); ctx.fill();
  ctx.fillRect(nx - 2.5, my - 4, 5, 30);
  if (h.danger > 0.02) bar(mx, my + 28, mw, 10, h.danger, '#ef4444');
  // stamina + distance
  text(`${h.sp.name} · ${h.kg.toFixed(1)} kg`, mx, my + 48, 17, '#fff');
  text('stamina', mx + 300, my + 48, 14, '#cbd5e1', 'right', 600);
  bar(mx + 308, my + 41, 130, 13, h.stamina / 100, '#38bdf8');
  text('distance', mx + 500, my + 48, 14, '#cbd5e1', 'right', 600);
  bar(mx + 508, my + 41, 92, 13, h.distance / 100, '#fbbf24');
  text(h.runDir > 0 ? 'running → lean A' : '← running · lean D', h.x, h.y - h.size * 0.42 - 18, 19, '#fef9c3', 'center', 800);
}
function drawTitle() {
  ctx.fillStyle = 'rgba(8,25,44,0.34)'; ctx.fillRect(0, 0, W, H);
  text('LENTERA LAGOON', W / 2, 104, 76, '#fef3c7', 'center', 900);
  text('One dock · eleven invented fish · frenzy bells · one fishing day', W / 2, 150, 23, '#e0f2fe', 'center', 700);
  panel(292, 182, 696, 226, 0.86);
  const lines = [
    ['🎣  AIM mouse · HOLD charge · release cast', 'far = deep monsters'],
    ['❗  Strike the instant the ! appears', 'fast = PERFECT HOOK'],
    ['🧵  HOLD reel in the green sweet spot', 'red snaps the line'],
    ['🛒  Sell fish · B shop · L logbook', '4 quests by dusk'],
    ['🔔  Lantern Frenzy: rare fish +50% coins', S.bestDay ? `best day score ${S.bestDay}` : 'find the Leviathan'],
  ];
  lines.forEach(([a, b], i) => {
    text(a, 330, 222 + i * 40, 20, '#fff');
    text(b, 952, 222 + i * 40, 16, '#fde68a', 'right', 600);
  });
  const pulse = 0.75 + Math.sin(S.t * 4) * 0.25;
  ctx.globalAlpha = pulse;
  text('▶  CLICK or press SPACE to start the day  (210 seconds)', W / 2, 424, 27, '#fde047', 'center', 900);
  ctx.globalAlpha = 1;
}
function drawCatch() {
  const c = S.catchCard; if (!c) return;
  ctx.fillStyle = 'rgba(8,25,44,0.42)'; ctx.fillRect(0, 0, W, H);
  panel(330, 62, 620, 356, 0.94);
  text(c.perfect ? '★ PERFECT CATCH! ★' : 'CAUGHT!', W / 2, 100, 38, c.perfect ? '#fde047' : '#fff', 'center', 900);
  if (c.rarity) text(`◆ ${c.rarity.label} ◆${c.frenzy ? '  · FRENZY +50%' : ''}`, W / 2, 132, 20, c.rarity.color, 'center', 900);
  if (c.isNew) text('NEW SPECIES for the logbook!', W / 2, 156, 18, '#86efac', 'center', 800);
  drawFish(ctx, c.sp, W / 2, 242, clamp(135 + c.kg * 8, 160, 228), 1, S.t, {});
  text(c.sp.name, W / 2, 320, 34, '#fef3c7', 'center', 900);
  text(`${c.kg.toFixed(2)} kg`, 470, 360, 27, '#bae6fd', 'center', 800);
  text(`+${c.coins} coins`, 640, 360, 29, '#fde047', 'center', 900);
  text(c.combo > 1 ? `COMBO x${c.combo}` : `fish #${S.caught}`, 812, 360, 24, '#fda4af', 'center', 800);
  text(`“${c.sp.note}”`, W / 2, 394, 17, '#cbd5e1', 'center', 600);
}
function drawShop() {
  ctx.fillStyle = 'rgba(8,25,44,0.5)'; ctx.fillRect(0, 0, W, H);
  panel(238, 58, 804, 374, 0.95);
  text('🛒 DOCK SHOP', 278, 92, 34, '#fef3c7');
  text(`● ${S.coins} coins`, 1002, 92, 26, '#fde047', 'right', 900);
  text('The clock pauses while you shop. Click a row to buy.', 278, 122, 17, '#cbd5e1', 'left', 600);
  S.shopRects = [];
  SHOP_ITEMS.forEach((item, i) => {
    const y = 142 + i * 52, price = shopPrice(item), maxed = S.gear[item.key] >= 5;
    S.shopRects.push({ x: 268, y, w: 744, h: 46, index: i });
    roundRect(ctx, 268, y, 744, 46, 10);
    ctx.fillStyle = S.mouseY > y && S.mouseY < y + 46 ? 'rgba(56,189,248,0.28)' : 'rgba(255,255,255,0.09)'; ctx.fill();
    text(`${item.name}  Lv ${S.gear[item.key]}${' ●'.repeat(S.gear[item.key])}${' ○'.repeat(5 - S.gear[item.key])}`, 288, y + 24, 21, '#fff');
    text(item.desc, 640, y + 24, 16, '#bae6fd', 'left', 600);
    text(maxed ? 'MAX' : `${price} coins`, 992, y + 24, 20, !maxed && S.coins >= price ? '#fde047' : '#94a3b8', 'right', 800);
  });
  text('BAIT (x3, auto-equip · keys 1-4 to switch)', 278, 364, 18, '#fde68a');
  BAITS.slice(1).forEach((bait, i) => {
    const x = 268 + i * 252, y = 382;
    S.shopRects.push({ x, y, w: 240, h: 40, index: i + 4 });
    roundRect(ctx, x, y, 240, 40, 10); ctx.fillStyle = 'rgba(255,255,255,0.09)'; ctx.fill();
    text(`${i + 2}. ${bait.name} ${bait.price}c`, x + 12, y + 21, 16, '#fff');
    text(`x${S.baitCounts[i + 1]}`, x + 228, y + 21, 16, '#bae6fd', 'right', 700);
  });
}
function drawLog() {
  ctx.fillStyle = 'rgba(8,25,44,0.52)'; ctx.fillRect(0, 0, W, H);
  panel(148, 52, 984, 386, 0.95);
  text(`📖 LOGBOOK — ${Object.keys(S.log).length} / ${SPECIES.length} species · ${S.caught} fish · best ${S.bestKg.toFixed(1)} kg`, 184, 86, 27, '#fef3c7');
  SPECIES.forEach((sp, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 184 + col * 484, y = 118 + row * 52;
    const entry = S.log[sp.id];
    roundRect(ctx, x, y, 464, 46, 10); ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fill();
    if (entry) {
      drawFish(ctx, sp, x + 58, y + 24, 82, 1, S.t, {});
      text(sp.name, x + 116, y + 16, 19, '#fff');
      text(`x${entry.count} · best ${entry.best.toFixed(2)} kg · ${sp.zone}`, x + 116, y + 36, 15, '#bae6fd', 'left', 600);
    } else {
      drawFish(ctx, { ...sp, body: '#334155', belly: '#475569', accent: '#1e293b' }, x + 58, y + 24, 82, 1, S.t, { alpha: 0.85 });
      text('??? undiscovered', x + 116, y + 16, 19, '#94a3b8');
      text(`lives in the ${sp.zone} — try ${sp.zone === 'deep' ? 'Glow Grub at dusk' : sp.zone === 'reef' ? 'Pink Shrimp' : 'a short cast'}`, x + 116, y + 36, 15, '#cbd5e1', 'left', 600);
    }
  });
  const qy = 392;
  text('QUESTS:', 184, qy, 18, '#fde68a');
  QUESTS.forEach((q, i) => {
    const done = S.questsDone[q.id];
    const prog = q.id === 'monster' ? questProgress(q).toFixed(1) : Math.floor(questProgress(q));
    text(`${done ? '✓' : '○'} ${q.name} ${prog}/${q.goal} (+${q.reward}c)`, 282 + (i % 2) * 420, qy + Math.floor(i / 2) * 26, 16, done ? '#86efac' : '#e2e8f0', 'left', 600);
  });
}
function drawEnd() {
  ctx.fillStyle = 'rgba(20,16,52,0.55)'; ctx.fillRect(0, 0, W, H);
  panel(340, 50, 600, 380, 0.94);
  text('🌅 LAST LIGHT', W / 2, 108, 42, '#fef3c7', 'center', 900);
  text(S.endGrade, W / 2, 154, 32, '#fde047', 'center', 900);
  const rows = [
    ['Fish landed', `${S.caught}`], ['Coins earned', `${S.earned}`],
    ['Species logged', `${Object.keys(S.log).length} / ${SPECIES.length}`], ['Best day score', `${S.bestDay}`], ['Biggest fish', `${S.bestKg.toFixed(2)} kg`],
    ['Quests done', `${Object.keys(S.questsDone).length} / 4`], ['Coins in pocket', `${S.coins}`],
  ];
  rows.forEach(([a, b], i) => {
    text(a, 430, 202 + i * 32, 21, '#cbd5e1');
    text(b, 850, 202 + i * 32, 23, '#fff', 'right', 800);
  });
  text('Press R to fish another day', W / 2, 388, 22, '#86efac', 'center', 800);
}
function draw() {
  ctx.save();
  if (S.shake > 0) ctx.translate(rand(-S.shake, S.shake), rand(-S.shake, S.shake) * 0.6);
  drawBackdrop(ctx, S.day, S.t);
  drawWater(ctx, S.day, S.t, S.wind);
  for (const f of ambient) drawFish(ctx, f.sp, f.x, f.y, f.size, f.dir, S.t + f.phase, { alpha: 0.88 });
  const bend = S.mode === 'fight' && S.hooked ? clamp(S.hooked.tension / 115, 0, 0.95)
    : S.mode === 'charge' ? -S.power * 0.35 : S.mode === 'bite' ? 0.4 : 0.12;
  const lean = (keys['d'] ? 1 : 0) - (keys['a'] ? 1 : 0);
  const tip = drawDockAndFisher(ctx, S.t, { bend, lean, lantern: S.gear.lantern, reeling: S.mode === 'fight' && (pointerDown || keys[' ']) });
  drawAimAndCast(tip);
  if (S.mode === 'fight') drawFight(tip);
  for (const r of ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${0.5 * r.life})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
  }
  for (const p of particles) {
    ctx.globalAlpha = clamp(p.life, 0, 1); ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawHUD();
  for (const f of floaters) text(f.text, f.x, f.y, f.size, f.color, 'center', 900);
  if (S.mode === 'title') drawTitle();
  if (S.mode === 'catch') drawCatch();
  if (S.mode === 'shop') drawShop();
  if (S.mode === 'log') drawLog();
  if (S.mode === 'end') drawEnd();
  for (const j of S.jumpers) {
    const jy = SURFACE - Math.sin(j.t * Math.PI) * 74;
    drawFish(ctx, j.sp, j.x + j.dir * j.t * 66, jy, 64, j.dir, S.t, { angle: j.dir * (j.t - 0.5) * 1.5 });
  }
  ctx.restore();
  if (S.paused) {
    ctx.fillStyle = 'rgba(8,25,44,0.55)'; ctx.fillRect(0, 0, W, H);
    text('⏸ PAUSED — press P to resume', W / 2, H / 2, 40, '#fff', 'center', 900);
  }
}
// ---------- input ----------
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
canvas.addEventListener('pointermove', (e) => { const p = canvasPos(e); S.mouseX = clamp(p.x, 356, 1216); S.mouseY = p.y; });
canvas.addEventListener('pointerdown', (e) => {
  const p = canvasPos(e); S.mouseX = clamp(p.x, 356, 1216); S.mouseY = p.y;
  audio.unlock(); pointerDown = true;
  if (S.paused) return;
  if (S.mode === 'title') { startDay(); return; }
  if (S.mode === 'end') { startDay(); return; }
  if (S.mode === 'catch') { S.mode = 'aim'; S.catchCard = null; return; }
  if (S.mode === 'shop') {
    const hit = S.shopRects.find((r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h);
    if (hit) buyShop(hit.index);
    return;
  }
  if (S.mode === 'log') return;
  if (S.mode === 'wait' || S.mode === 'bite') { strike(); return; }
  if (S.mode === 'aim') beginCharge();
});
window.addEventListener('pointerup', () => {
  if (pointerDown && S.mode === 'charge') releaseCast();
  pointerDown = false;
});
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if ([' ', 'arrowup', 'arrowdown'].includes(k)) e.preventDefault();
  if (keys[k]) return; keys[k] = true;
  audio.unlock();
  if (k === 'm') { say(audio.toggleMute() ? 'Sound off (M)' : 'Sound on (M)', 1.6); return; }
  if (k === 'p' && !['title', 'end'].includes(S.mode)) { S.paused = !S.paused; return; }
  if (S.paused) return;
  if (k === 'b' && ['aim', 'shop'].includes(S.mode)) { S.mode = S.mode === 'shop' ? 'aim' : 'shop'; audio.ui(); return; }
  if (k === 'l' && ['aim', 'log'].includes(S.mode)) { S.mode = S.mode === 'log' ? 'aim' : 'log'; audio.ui(); return; }
  if (k === 'escape' && ['shop', 'log'].includes(S.mode)) { S.mode = 'aim'; return; }
  if (['1', '2', '3', '4'].includes(k) && S.mode === 'aim') {
    const i = Number(k) - 1;
    if (i === 0 || S.baitCounts[i] > 0) { S.bait = i; say(`Bait: ${BAITS[i].name} — ${BAITS[i].blurb}`, 1.8); audio.ui(); }
    else say(`No ${BAITS[i].name} left — buy some in the shop (B).`, 2);
    return;
  }
  if (k === 'r' && S.mode === 'end') { startDay(); return; }
  if (k === ' ' || k === 'enter') {
    if (S.mode === 'title' || S.mode === 'end') startDay();
    else if (S.mode === 'catch') { S.mode = 'aim'; S.catchCard = null; }
    else if (S.mode === 'wait' || S.mode === 'bite') strike();
    else if (S.mode === 'aim' && k === ' ') beginCharge();
  }
});
window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase(); keys[k] = false;
  if (k === ' ' && S.mode === 'charge') releaseCast();
});
// ---------- screenshot staging ----------
function stageShot(name) {
  S.t = 4.2;
  if (name === 'cover') {
    S.mode = 'title'; S.day = 0.1; S.coins = 40;
    ambient[0] = { sp: SPECIES[8], x: 900, y: 330, dir: 1, speed: 0, size: 150, phase: 1 };
    ambient[1] = { sp: SPECIES[9], x: 1080, y: 400, dir: -1, speed: 0, size: 190, phase: 2 };
    S.jumpers = [{ x: 700, t: 0.45, sp: SPECIES[3], dir: 1 }, { x: 980, t: 0.6, sp: SPECIES[0], dir: -1 }];
  } else if (name === 'fight') {
    S.mode = 'fight'; S.day = 0.8; S.timeLeft = 62; S.coins = 186; S.caught = 7; S.combo = 3; S.bait = 2; S.baitCounts = [Infinity, 2, 3, 0];
    S.gear = { rod: 2, line: 2, lantern: 2, basket: 1 };
    S.frenzy = 11; S.hooked = { sp: SPECIES[8], kg: 8.4, x: 884, y: 332, size: 204, distance: 38, stamina: 46, tension: 68, danger: 0, surge: true, surgeWarn: 1, surgeT: 9, runDir: 1, stun: 0, perfect: true };
    say('Prism Sailfish on the line — hold the sweet spot!', 9);
  } else if (name === 'catch') {
    S.mode = 'catch'; S.day = 0.86; S.timeLeft = 48; S.coins = 342; S.caught = 9; S.combo = 4; S.bait = 2; S.baitCounts = [Infinity, 1, 2, 0];
    S.catchCard = { sp: SPECIES[9], kg: 19.4, coins: 412, combo: 4, perfect: true, isNew: true, rarity: rarityOf(SPECIES[9]), frenzy: true };
    S.log = { ember: { count: 3, best: 0.8 }, coral: { count: 2, best: 2.4 }, golden: { count: 1, best: 11.24 } };
  } else if (name === 'shop') {
    S.mode = 'shop'; S.day = 0.45; S.timeLeft = 118; S.coins = 214; S.caught = 6; S.combo = 2; S.earned = 196; S.bestKg = 4.8;
    S.gear = { rod: 2, line: 2, lantern: 1, basket: 1 };
    S.bait = 1; S.baitCounts = [Infinity, 4, 2, 0];
    S.log = { ember: { count: 2, best: 0.8 }, ribbon: { count: 1, best: 1.6 }, coral: { count: 2, best: 2.4 }, copper: { count: 1, best: 4.8 } };
  }
}
if (shot) stageShot(shot);
let last = performance.now(), shotReadySet = false;
function frame(now) {
  let dt = clamp((now - last) / 1000, 0, 0.05); last = now; if (S.slowmo > 0) { S.slowmo -= dt; dt *= 0.35; }
  update(dt); draw();
  if (shot && !shotReadySet) { shotReadySet = true; setTimeout(() => { window.__shotReady = true; }, 60); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
