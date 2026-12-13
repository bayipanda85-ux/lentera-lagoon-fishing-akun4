// Lentera Lagoon — all art is drawn with canvas paths at runtime (no image files).
// Dawn palette: indigo sky, apricot sun, teal lagoon, warm lantern light.
export const W = 1280;
export const H = 480;
export const WATER_Y = 252;

export function seededRandom(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function panel(ctx, x, y, w, h, fill = 'rgba(16,32,52,0.88)') {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 5;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,214,150,0.55)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

export function drawSky(ctx, t, day01) {
  const sky = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  const dawn = 1 - Math.abs(day01 - 0.25) * 1.6;
  sky.addColorStop(0, day01 > 0.72 ? '#3b3a6b' : '#2b4a7a');
  sky.addColorStop(0.55, day01 > 0.72 ? '#8a5a7d' : '#7fb0c9');
  sky.addColorStop(1, `rgba(255,${170 + Math.round(dawn * 40)},110,1)`);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, WATER_Y);

  // stars fade as the day opens
  const rand = seededRandom(77);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 70; i++) {
    const x = rand() * W, y = rand() * 130, r = rand() * 1.5 + 0.4;
    ctx.globalAlpha = Math.max(0, 0.85 - day01 * 2.2) * (0.5 + 0.5 * Math.sin(t * 2 + i));
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // sun climbs, then sinks toward the far hills
  const sunX = 180 + day01 * 880;
  const sunY = WATER_Y - 26 - Math.sin(Math.min(1, day01) * Math.PI) * 128;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
  glow.addColorStop(0, 'rgba(255,224,150,0.95)');
  glow.addColorStop(0.25, 'rgba(255,180,100,0.45)');
  glow.addColorStop(1, 'rgba(255,160,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath(); ctx.arc(sunX, sunY, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd27a';
  ctx.beginPath(); ctx.arc(sunX, sunY, 24, 0, Math.PI * 2); ctx.fill();

  // clouds drifting
  ctx.fillStyle = 'rgba(255,240,225,0.75)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + t * (6 + i * 2)) % (W + 260)) - 130;
    const cy = 34 + (i % 3) * 34;
    cloud(ctx, cx, cy, 0.8 + (i % 3) * 0.35);
  }

  // layered hills + lighthouse silhouette
  hillLayer(ctx, '#4a6b8a', 196, 26, 3.1);
  hillLayer(ctx, '#33526e', 222, 20, 7.7);
  drawLighthouse(ctx, 1136, WATER_Y, t);
  // birds
  ctx.strokeStyle = 'rgba(30,45,70,0.8)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const bx = ((t * 22 + i * 190) % (W + 120)) - 60;
    const by = 62 + Math.sin(t * 1.7 + i * 2) * 9 + i * 7;
    const flap = Math.sin(t * 9 + i * 1.7) * 4;
    ctx.beginPath();
    ctx.moveTo(bx - 9, by + flap); ctx.quadraticCurveTo(bx - 3, by - 3, bx, by);
    ctx.quadraticCurveTo(bx + 3, by - 3, bx + 9, by + flap);
    ctx.stroke();
  }
}

function cloud(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s * 0.62);
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.arc(34, 6, 26, 0, Math.PI * 2);
  ctx.arc(-36, 8, 24, 0, Math.PI * 2);
  ctx.arc(4, 12, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function hillLayer(ctx, color, baseY, amp, phase) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= W; x += 16) {
    const y = baseY - Math.abs(Math.sin(x * 0.004 + phase)) * amp - Math.sin(x * 0.011 + phase * 2) * 7;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, WATER_Y);
  ctx.closePath();
  ctx.fill();
  // pine silhouettes
  ctx.fillStyle = color;
  const rand = seededRandom(Math.round(phase * 100));
  for (let i = 0; i < 26; i++) {
    const x = rand() * W;
    const y = baseY - Math.abs(Math.sin(x * 0.004 + phase)) * amp - Math.sin(x * 0.011 + phase * 2) * 7;
    pine(ctx, x, y + 3, 9 + rand() * 13);
  }
}

function pine(ctx, x, y, h) {
  ctx.beginPath();
  ctx.moveTo(x, y - h);
  ctx.lineTo(x - h * 0.32, y);
  ctx.lineTo(x + h * 0.32, y);
  ctx.closePath();
  ctx.fill();
}

function drawLighthouse(ctx, x, baseY, t) {
  ctx.fillStyle = '#22384f';
  ctx.fillRect(x - 34, baseY - 8, 78, 10);
  ctx.beginPath();
  ctx.moveTo(x - 11, baseY - 6); ctx.lineTo(x - 7, baseY - 74); ctx.lineTo(x + 9, baseY - 74); ctx.lineTo(x + 13, baseY - 6);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f4ead8';
  ctx.fillRect(x - 9.4, baseY - 56, 20, 9);
  ctx.fillRect(x - 8.2, baseY - 34, 20, 9);
  ctx.fillStyle = '#22384f';
  ctx.fillRect(x - 8, baseY - 86, 18, 13);
  ctx.beginPath(); ctx.moveTo(x - 11, baseY - 86); ctx.lineTo(x + 1, baseY - 98); ctx.lineTo(x + 13, baseY - 86); ctx.closePath(); ctx.fill();
  const beam = 0.16 + 0.1 * Math.sin(t * 0.9);
  const grad = ctx.createLinearGradient(x, baseY - 80, x - 300, baseY - 46);
  grad.addColorStop(0, `rgba(255,230,160,${beam + 0.22})`);
  grad.addColorStop(1, 'rgba(255,230,160,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x, baseY - 82); ctx.lineTo(x - 310, baseY - 96); ctx.lineTo(x - 310, baseY - 30);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(x + 1, baseY - 80, 4.5, 0, Math.PI * 2); ctx.fill();
}

export function drawWater(ctx, t, day01) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, day01 > 0.72 ? '#2c5f7c' : '#2e7d9b');
  grad.addColorStop(0.35, '#1d5f7d');
  grad.addColorStop(1, '#0d3550');
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

  // sun glitter path
  const sunX = 180 + day01 * 880;
  for (let i = 0; i < 90; i++) {
    const rand = seededRandom(i * 31 + Math.floor(t * 3));
    const y = WATER_Y + 6 + rand() * 120;
    const spread = 26 + (y - WATER_Y) * 0.9;
    const x = sunX + (rand() - 0.5) * spread * 2;
    ctx.strokeStyle = `rgba(255,214,140,${0.14 + rand() * 0.3})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 8 + rand() * 20, y); ctx.stroke();
  }
  // surface wave lines
  for (let row = 0; row < 7; row++) {
    const y = WATER_Y + 4 + row * 30;
    ctx.strokeStyle = `rgba(190,235,250,${0.20 - row * 0.02})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 14) {
      const yy = y + Math.sin(x * 0.02 + t * (1.4 + row * 0.22) + row * 2) * 2.2;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // underwater light rays + seaweed + reef rocks
  ctx.fillStyle = 'rgba(160,225,245,0.05)';
  for (let i = 0; i < 5; i++) {
    const x = 240 + i * 230 + Math.sin(t * 0.4 + i) * 14;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y); ctx.lineTo(x + 60, WATER_Y); ctx.lineTo(x + 150, H); ctx.lineTo(x + 30, H);
    ctx.closePath(); ctx.fill();
  }
  const rand = seededRandom(4242);
  for (let i = 0; i < 22; i++) {
    const x = 210 + rand() * 1020;
    const hgt = 26 + rand() * 58;
    ctx.strokeStyle = i % 3 ? 'rgba(46,140,110,0.75)' : 'rgba(90,180,140,0.7)';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(x, H);
    ctx.quadraticCurveTo(x + Math.sin(t * 1.3 + i) * 9, H - hgt * 0.6, x + Math.sin(t * 1.6 + i * 2) * 13, H - hgt);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(18,52,74,0.9)';
  for (let i = 0; i < 9; i++) {
    const x = 260 + i * 122 + (i % 3) * 24;
    ctx.beginPath();
    ctx.ellipse(x, H - 4, 54 + (i % 4) * 14, 20 + (i % 3) * 7, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  // rising bubbles
  ctx.strokeStyle = 'rgba(210,245,255,0.5)';
  for (let i = 0; i < 26; i++) {
    const bx = 230 + ((i * 173) % 1000);
    const by = H - ((t * (12 + (i % 5) * 5) + i * 47) % 200);
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(bx + Math.sin(t * 2 + i) * 3, by, 1.6 + (i % 3), 0, Math.PI * 2); ctx.stroke();
  }
}

export function drawDock(ctx, t) {
  // posts into the water
  ctx.fillStyle = '#5a3d26';
  for (const x of [38, 118, 196]) ctx.fillRect(x, 238, 13, 150);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (const x of [38, 118, 196]) ctx.fillRect(x, WATER_Y, 13, 130);
  // planks
  for (let i = 0; i < 7; i++) {
    const x = 8 + i * 33;
    ctx.fillStyle = i % 2 ? '#8a5a34' : '#9c683c';
    roundRect(ctx, x, 226, 31, 15, 3); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(x + 4, 232, 2.4, 2.4); ctx.fillRect(x + 24, 232, 2.4, 2.4);
  }
  ctx.fillStyle = '#6e4525';
  ctx.fillRect(4, 240, 232, 7);
  // lantern post with swinging paper lantern
  ctx.fillStyle = '#4c3520';
  ctx.fillRect(24, 128, 7, 102);
  ctx.fillRect(24, 126, 44, 6);
  const sway = Math.sin(t * 1.4) * 4;
  const lx = 64 + sway, ly = 152;
  ctx.strokeStyle = '#33241a'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(66, 132); ctx.lineTo(lx, ly - 14); ctx.stroke();
  const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 66);
  glow.addColorStop(0, 'rgba(255,196,96,0.75)');
  glow.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(lx - 70, ly - 70, 140, 140);
  ctx.fillStyle = '#ffb85c';
  ctx.beginPath(); ctx.ellipse(lx, ly, 15, 18, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(160,80,30,0.65)'; ctx.lineWidth = 1.2;
  for (const k of [-0.6, -0.3, 0, 0.3, 0.6]) {
    ctx.beginPath(); ctx.ellipse(lx, ly, Math.abs(15 * Math.cos(k * 1.4)) + 1, 18, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = '#7a4a22';
  ctx.fillRect(lx - 7, ly - 21, 14, 5);
  ctx.fillRect(lx - 7, ly + 16, 14, 5);
  // crate + bucket + coiled rope
  ctx.fillStyle = '#7d522c'; roundRect(ctx, 34, 198, 34, 28, 3); ctx.fill();
  ctx.strokeStyle = '#5a3a1e'; ctx.lineWidth = 2; ctx.strokeRect(38, 202, 26, 20);
  ctx.beginPath(); ctx.moveTo(38, 202); ctx.lineTo(64, 222); ctx.moveTo(64, 202); ctx.lineTo(38, 222); ctx.stroke();
  ctx.fillStyle = '#3f6d8e';
  ctx.beginPath(); ctx.moveTo(206, 204); ctx.lineTo(232, 204); ctx.lineTo(228, 228); ctx.lineTo(210, 228); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#bfe6f5'; ctx.beginPath(); ctx.ellipse(219, 205, 12, 3.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(168, 222, 17, 6, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(168, 219, 12, 4.4, 0, 0, Math.PI * 2); ctx.stroke();
}

// A fish drawn facing +x, centred on origin. size = body length in px.
export function drawFish(ctx, species, size, t, opts = {}) {
  const wag = Math.sin(t * (opts.wagSpeed || 7) + (opts.phase || 0)) * (opts.wag || 0.16);
  ctx.save();
  if (opts.flip) ctx.scale(-1, 1);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  const L = size, Hh = size * 0.42;
  // tail
  ctx.save();
  ctx.translate(-L * 0.42, 0);
  ctx.rotate(wag);
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-L * 0.30, -Hh * 0.72, -L * 0.36, -Hh * 0.86);
  ctx.quadraticCurveTo(-L * 0.22, 0, -L * 0.36, Hh * 0.86);
  ctx.quadraticCurveTo(-L * 0.30, Hh * 0.72, 0, 0);
  ctx.fill();
  ctx.restore();
  // dorsal / sail fin
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  if (species.pattern === 'sail') {
    ctx.moveTo(-L * 0.3, -Hh * 0.34);
    ctx.quadraticCurveTo(-L * 0.05, -Hh * 1.35, L * 0.22, -Hh * 0.42);
    ctx.quadraticCurveTo(0, -Hh * 0.6, -L * 0.3, -Hh * 0.34);
  } else {
    ctx.moveTo(-L * 0.26, -Hh * 0.4);
    ctx.quadraticCurveTo(0, -Hh * 0.95, L * 0.2, -Hh * 0.44);
    ctx.quadraticCurveTo(0, -Hh * 0.55, -L * 0.26, -Hh * 0.4);
  }
  ctx.fill();
  // body
  const bodyGrad = ctx.createLinearGradient(0, -Hh / 2, 0, Hh / 2);
  bodyGrad.addColorStop(0, species.body);
  bodyGrad.addColorStop(0.62, species.body);
  bodyGrad.addColorStop(1, species.belly);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-L * 0.46, 0);
  ctx.quadraticCurveTo(-L * 0.18, -Hh * 0.58, L * 0.18, -Hh * 0.46);
  ctx.quadraticCurveTo(L * 0.48, -Hh * 0.2, L * 0.5, 0);
  ctx.quadraticCurveTo(L * 0.48, Hh * 0.22, L * 0.16, Hh * 0.48);
  ctx.quadraticCurveTo(-L * 0.2, Hh * 0.58, -L * 0.46, 0);
  ctx.fill();
  // patterns, clipped to body
  ctx.save();
  ctx.clip();
  if (species.pattern === 'stripe' || species.pattern === 'bars') {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    const n = species.pattern === 'bars' ? 4 : 3;
    for (let i = 0; i < n; i++) {
      ctx.save();
      ctx.translate(-L * 0.28 + i * L * 0.17, 0);
      ctx.rotate(0.28);
      ctx.fillRect(-L * 0.035, -Hh * 0.6, L * 0.07, Hh * 1.2);
      ctx.restore();
    }
  } else if (species.pattern === 'spots') {
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    const rand = seededRandom(species.id.length * 977);
    for (let i = 0; i < 16; i++) {
      ctx.beginPath();
      ctx.arc(-L * 0.4 + rand() * L * 0.8, (rand() - 0.5) * Hh * 0.8, 1.6 + rand() * L * 0.03, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'koi') {
    ctx.fillStyle = '#e4572e';
    for (const [px, py, pr] of [[-0.24, -0.1, 0.17], [0.05, 0.14, 0.14], [0.3, -0.16, 0.11]]) {
      ctx.beginPath(); ctx.ellipse(px * L, py * Hh, pr * L, pr * Hh * 1.1, 0.4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (species.pattern === 'ribbon') {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = Math.max(1.4, L * 0.035);
    ctx.beginPath();
    for (let x = -L * 0.44; x <= L * 0.44; x += 4) {
      const y = Math.sin(x * 0.11 + t * 4) * Hh * 0.2;
      if (x === -L * 0.44) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // scale sheen
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.ellipse(L * 0.05, -Hh * 0.24, L * 0.34, Hh * 0.17, -0.12, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // pectoral fin
  ctx.save();
  ctx.translate(L * 0.12, Hh * 0.18);
  ctx.rotate(0.5 + Math.sin(t * 9 + (opts.phase || 0)) * 0.3);
  ctx.fillStyle = species.fin;
  ctx.beginPath(); ctx.ellipse(0, Hh * 0.16, L * 0.07, Hh * 0.3, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // gill + eye + mouth
  ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = Math.max(1, L * 0.02);
  ctx.beginPath(); ctx.arc(L * 0.26, 0, Hh * 0.42, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(L * 0.36, -Hh * 0.14, Math.max(2, L * 0.055), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#16222e';
  ctx.beginPath(); ctx.arc(L * 0.375, -Hh * 0.14, Math.max(1.2, L * 0.032), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.arc(L * 0.47, Hh * 0.08, L * 0.045, 0.4, 2.4); ctx.stroke();
  if (species.id === 'catfish') {
    ctx.strokeStyle = 'rgba(240,250,235,0.85)'; ctx.lineWidth = 1.6;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(L * 0.46, Hh * 0.1);
      ctx.quadraticCurveTo(L * 0.66, Hh * (0.1 + s * 0.28), L * 0.8, Hh * (0.02 + s * 0.5));
      ctx.stroke();
    }
  }
  ctx.restore();
}

// The fisher on the dock. rodAngle in radians (screen), lean -1..1, strain 0..1.
export function drawFisher(ctx, x, y, t, rodAngle, lean, strain, rodLevel) {
  ctx.save();
  ctx.translate(x, y);
  const bob = Math.sin(t * 2.1) * 1.1;
  ctx.translate(lean * 5, bob);
  // legs + boots
  ctx.strokeStyle = '#37455c'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(-7, -2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2, -34); ctx.lineTo(11, -2); ctx.stroke();
  ctx.fillStyle = '#26303f';
  roundRect(ctx, -14, -6, 14, 6, 2); ctx.fill();
  roundRect(ctx, 6, -6, 15, 6, 2); ctx.fill();
  // coat body leaning with the fight
  ctx.save();
  ctx.rotate(lean * 0.1 - strain * 0.06);
  const coat = ctx.createLinearGradient(0, -86, 0, -30);
  coat.addColorStop(0, '#e08a3c'); coat.addColorStop(1, '#b45f24');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-12, -32); ctx.quadraticCurveTo(-15, -66, -8, -82);
  ctx.lineTo(11, -82); ctx.quadraticCurveTo(16, -60, 13, -32);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a4a1e'; ctx.fillRect(-12, -44, 25, 5);
  ctx.fillStyle = '#ffd98a'; ctx.fillRect(-2, -44, 6, 5);
  // scarf
  ctx.fillStyle = '#2e7d9b';
  ctx.beginPath(); ctx.ellipse(2, -82, 11, 5.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-7, -80);
  ctx.quadraticCurveTo(-20 - Math.sin(t * 3) * 3, -68, -16 - Math.sin(t * 3.4) * 4, -54);
  ctx.lineTo(-7, -58); ctx.closePath(); ctx.fill();
  // head + straw hat
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(3, -94, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#33302a';
  ctx.beginPath(); ctx.arc(8, -95, 1.7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b07a52'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(7, -89, 3.6, 0.3, 2.2); ctx.stroke();
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath(); ctx.ellipse(2, -102, 21, 5, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(2, -105, 11.5, 7.5, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c94f38'; ctx.fillRect(-9, -106, 22, 3.4);
  ctx.restore();
  // arms to the rod grip
  const gripX = 20, gripY = -62;
  ctx.strokeStyle = '#c9712f'; ctx.lineWidth = 6.5;
  ctx.beginPath(); ctx.moveTo(8, -74); ctx.quadraticCurveTo(18, -70, gripX, gripY); ctx.stroke();
  ctx.strokeStyle = '#b45f24';
  ctx.beginPath(); ctx.moveTo(6, -68); ctx.quadraticCurveTo(14, -60, gripX - 4, gripY + 5); ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(gripX, gripY, 4.2, 0, Math.PI * 2); ctx.fill();
  // rod, bending under strain; better rods are longer and warmer-toned
  const rodLen = 118 + rodLevel * 9;
  const bend = strain * 0.5;
  const tipA = rodAngle + bend * 0.55;
  const midX = gripX + Math.cos(rodAngle + bend * 0.2) * rodLen * 0.55;
  const midY = gripY + Math.sin(rodAngle + bend * 0.2) * rodLen * 0.55;
  const tipX = gripX + Math.cos(tipA) * rodLen;
  const tipY = gripY + Math.sin(tipA) * rodLen;
  ctx.strokeStyle = rodLevel >= 3 ? '#7a4a8c' : '#8a5a34';
  ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(gripX - Math.cos(rodAngle) * 16, gripY - Math.sin(rodAngle) * 16);
  ctx.quadraticCurveTo(midX, midY, tipX, tipY); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,235,200,0.8)'; ctx.lineWidth = 1.4;
  for (const f of [0.35, 0.6, 0.85]) {
    const gx = gripX + Math.cos(rodAngle + bend * f * 0.5) * rodLen * f;
    const gy = gripY + Math.sin(rodAngle + bend * f * 0.5) * rodLen * f;
    ctx.beginPath(); ctx.arc(gx, gy + 3, 2.6, 0, Math.PI * 2); ctx.stroke();
  }
  // reel
  ctx.fillStyle = '#2c3e50';
  ctx.beginPath(); ctx.arc(gripX - 3, gripY + 8, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c9d6e2'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(gripX - 3, gripY + 8, 4, t * (2 + strain * 9), t * (2 + strain * 9) + 4.2); ctx.stroke();
  ctx.restore();
  // rod tip in world space (approx: ignore bob/lean for line anchor stability)
  const tipWorld = {
    x: x + lean * 5 + 20 + Math.cos(rodAngle + strain * 0.275) * (118 + rodLevel * 9),
    y: y - 62 + Math.sin(rodAngle + strain * 0.275) * (118 + rodLevel * 9),
  };
  return tipWorld;
}

export function drawText(ctx, text, x, y, size, color = '#fff7e8', align = 'left', weight = 700) {
  ctx.save();
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(8,24,40,0.65)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 1.5;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}
