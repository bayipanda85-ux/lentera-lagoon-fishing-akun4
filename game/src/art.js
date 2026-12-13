// Canvas art for Lentera Lagoon: dawn-to-dusk lagoon, dock, fisher, patterned fish.
export const W = 1280, H = 480, SURFACE = 262;
function lerp(a, b, t) { return a + (b - a) * t; }
function mix(c1, c2, t) {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const a = p(c1), b = p(c2);
  return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',')})`;
}
export function skyColors(day) {
  // day 0 dawn -> 0.5 noon -> 1 dusk
  if (day < 0.5) { const t = day * 2; return { top: mix('#2b3a67', '#3d8fd1', t), mid: mix('#e8836b', '#a8dcf0', t), low: mix('#ffd9a0', '#e8f7ff', t) }; }
  const t = (day - 0.5) * 2; return { top: mix('#3d8fd1', '#312e5e', t), mid: mix('#a8dcf0', '#c65d7b', t), low: mix('#e8f7ff', '#ffb36b', t) };
}
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
export function drawBackdrop(ctx, day, t) {
  const sky = skyColors(day);
  const g = ctx.createLinearGradient(0, 0, 0, SURFACE);
  g.addColorStop(0, sky.top); g.addColorStop(0.62, sky.mid); g.addColorStop(1, sky.low);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, SURFACE + 2);
  // sun arc
  const sx = lerp(170, 1110, day), sy = 215 - Math.sin(day * Math.PI) * 150;
  const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 120);
  glow.addColorStop(0, 'rgba(255,214,120,0.85)'); glow.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = glow; ctx.fillRect(sx - 130, sy - 130, 260, 260);
  ctx.fillStyle = day > 0.82 ? '#ff9a5c' : '#ffe9a8';
  ctx.beginPath(); ctx.arc(sx, sy, 30, 0, Math.PI * 2); ctx.fill();
  // clouds
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + t * (4 + i)) % 1420) - 80, cy = 34 + (i % 3) * 34;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 15, 0, 0, Math.PI * 2); ctx.ellipse(cx + 34, cy + 5, 38, 12, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 36, cy + 6, 34, 11, 0, 0, Math.PI * 2); ctx.fill();
  }
  // birds
  ctx.strokeStyle = 'rgba(30,41,59,0.65)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const bx = 260 + i * 170 + Math.sin(t * 0.4 + i) * 18, by = 58 + (i % 3) * 22 + Math.cos(t * 0.7 + i * 2) * 4;
    const flap = Math.sin(t * 6 + i * 1.7) * 5;
    ctx.beginPath(); ctx.moveTo(bx - 11, by + flap); ctx.quadraticCurveTo(bx - 3, by - 4, bx, by);
    ctx.quadraticCurveTo(bx + 3, by - 4, bx + 11, by + flap); ctx.stroke();
  }
  // hills, two layers
  hill(ctx, '#5b7fa6', 0.55, 196, 26, 0.004);
  hill(ctx, '#3f6b5c', 0.85, 228, 20, 0.006);
  drawLighthouse(ctx, day, t);
}
function hill(ctx, color, alpha, base, amp, freq) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, SURFACE);
  for (let x = 0; x <= W; x += 16) ctx.lineTo(x, base - Math.abs(Math.sin(x * freq + base)) * amp - Math.sin(x * freq * 2.7) * 7);
  ctx.lineTo(W, SURFACE); ctx.closePath(); ctx.fill(); ctx.restore();
}
function drawLighthouse(ctx, day, t) {
  const x = 1136, base = SURFACE + 4;
  ctx.fillStyle = '#475569'; ctx.beginPath(); ctx.ellipse(x + 22, base, 78, 16, 0, Math.PI, 0); ctx.fill();
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#e2e8f0' : '#dc2626';
    const w0 = 30 - i * 3, y0 = base - 14 - i * 24;
    ctx.beginPath(); ctx.moveTo(x + 22 - w0 / 2, y0); ctx.lineTo(x + 22 + w0 / 2, y0);
    ctx.lineTo(x + 22 + (w0 - 3) / 2, y0 - 24); ctx.lineTo(x + 22 - (w0 - 3) / 2, y0 - 24); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#1e293b'; ctx.fillRect(x + 8, base - 148, 28, 14);
  ctx.beginPath(); ctx.moveTo(x + 4, base - 148); ctx.lineTo(x + 22, base - 166); ctx.lineTo(x + 40, base - 148); ctx.closePath(); ctx.fill();
  const lit = day < 0.18 || day > 0.72;
  ctx.fillStyle = lit ? '#fde68a' : '#bae6fd'; ctx.fillRect(x + 15, base - 145, 14, 9);
  if (lit) {
    const ang = Math.sin(t * 0.5) * 0.35;
    ctx.save(); ctx.globalAlpha = 0.16; ctx.fillStyle = '#fde68a';
    ctx.beginPath(); ctx.moveTo(x + 22, base - 140);
    ctx.lineTo(x - 260, base - 140 + Math.tan(ang) * 280 - 34); ctx.lineTo(x - 260, base - 140 + Math.tan(ang) * 280 + 34);
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
}
export function drawWater(ctx, day, t, wind) {
  const deep = day > 0.8 ? '#123a5e' : '#166e8c';
  const g = ctx.createLinearGradient(0, SURFACE, 0, H);
  g.addColorStop(0, mix('#7dd3e8', '#2b6f9e', Math.min(1, day * 1.1)));
  g.addColorStop(0.35, '#1d7fa8'); g.addColorStop(1, deep);
  ctx.fillStyle = g; ctx.fillRect(0, SURFACE, W, H - SURFACE);
  // god rays
  ctx.save(); ctx.globalAlpha = 0.1; ctx.fillStyle = '#fff7cc';
  for (let i = 0; i < 5; i++) {
    const x = 380 + i * 190 + Math.sin(t * 0.3 + i) * 22;
    ctx.beginPath(); ctx.moveTo(x, SURFACE); ctx.lineTo(x + 46, SURFACE); ctx.lineTo(x + 110, H); ctx.lineTo(x + 20, H); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // zone tint bands + labels on the floor
  ctx.save(); ctx.globalAlpha = 0.13;
  ctx.fillStyle = '#fde68a'; ctx.fillRect(350, SURFACE, 260, H - SURFACE);
  ctx.fillStyle = '#fb7185'; ctx.fillRect(610, SURFACE, 295, H - SURFACE);
  ctx.fillStyle = '#312e81'; ctx.fillRect(905, SURFACE, 375, H - SURFACE);
  ctx.restore();
  drawFloor(ctx, t);
  // surface waves
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2.5; ctx.beginPath();
  for (let x = 0; x <= W; x += 10) {
    const y = SURFACE + Math.sin(x * 0.045 + t * 2.6) * 2.4 + Math.sin(x * 0.013 - t * 1.4) * 2;
    x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.6;
  for (let r = 0; r < 3; r++) {
    ctx.beginPath();
    for (let x = 300; x <= W; x += 14) {
      const y = SURFACE + 14 + r * 22 + Math.sin(x * 0.03 + t * (1.6 + r * 0.4) + r * 2) * 2;
      x === 300 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // wind streaks
  if (Math.abs(wind) > 0.25) {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const x = ((i * 337 + t * wind * 130) % 1400 + 1400) % 1400 - 60, y = 120 + i * 30;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + wind * 44, y - 3); ctx.stroke();
    }
  }
}
function drawFloor(ctx, t) {
  ctx.fillStyle = '#c2a878';
  ctx.beginPath(); ctx.moveTo(300, H); ctx.lineTo(300, 452);
  for (let x = 300; x <= W; x += 40) ctx.lineTo(x, 452 - Math.sin(x * 0.01) * 8 - (x > 905 ? 6 : 0));
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(120,90,50,0.35)';
  for (let i = 0; i < 26; i++) { const x = 330 + (i * 173) % 920; ctx.beginPath(); ctx.ellipse(x, 462 + (i * 29) % 14, 9, 3, 0, 0, Math.PI * 2); ctx.fill(); }
  // seaweed
  for (let i = 0; i < 16; i++) {
    const x = 360 + i * 58 + (i % 3) * 13, tall = 42 + (i * 37) % 62;
    ctx.strokeStyle = i % 3 ? '#15803d' : '#0d9488'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, 458);
    ctx.quadraticCurveTo(x + Math.sin(t * 1.3 + i) * 12, 458 - tall * 0.55, x + Math.sin(t * 1.3 + i + 0.7) * 17, 458 - tall);
    ctx.stroke();
  }
  // coral on the reef
  const corals = [[650, '#fb7185'], [720, '#f97316'], [800, '#e879f9'], [865, '#fb7185']];
  for (const [x, c] of corals) {
    ctx.strokeStyle = c; ctx.lineWidth = 7;
    for (let b = -2; b <= 2; b++) {
      ctx.beginPath(); ctx.moveTo(x, 456);
      ctx.quadraticCurveTo(x + b * 12, 430, x + b * 19, 408 + Math.abs(b) * 9); ctx.stroke();
      ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + b * 19, 406 + Math.abs(b) * 9, 6, 0, Math.PI * 2); ctx.fill();
    }
  }
  // rocks
  ctx.fillStyle = '#64748b';
  for (const [x, s] of [[430, 26], [960, 38], [1080, 30], [560, 18]]) {
    ctx.beginPath(); ctx.ellipse(x, 456, s, s * 0.45, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#94a3b8'; ctx.beginPath(); ctx.ellipse(x - s * 0.3, 448, s * 0.4, s * 0.2, -0.3, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#64748b';
  }
}
export function drawDockAndFisher(ctx, t, opts) {
  const { bend = 0, lean = 0, lantern = 1, reeling = false } = opts;
  // posts + planks
  ctx.fillStyle = '#6b4a2f';
  for (const x of [36, 130, 224, 300]) ctx.fillRect(x, 318, 16, 150);
  ctx.fillStyle = '#8a623d'; ctx.fillRect(0, 306, 336, 16);
  ctx.fillStyle = '#a1764d';
  for (let x = 4; x < 336; x += 42) ctx.fillRect(x, 306, 36, 5);
  ctx.strokeStyle = 'rgba(60,38,20,0.5)'; ctx.lineWidth = 2;
  for (let x = 40; x < 336; x += 42) { ctx.beginPath(); ctx.moveTo(x, 306); ctx.lineTo(x, 322); ctx.stroke(); }
  // crates, basket, bucket
  ctx.fillStyle = '#b45309'; ctx.fillRect(38, 268, 44, 38);
  ctx.strokeStyle = '#78350f'; ctx.strokeRect(38, 268, 44, 38);
  ctx.beginPath(); ctx.moveTo(38, 268); ctx.lineTo(82, 306); ctx.moveTo(82, 268); ctx.lineTo(38, 306); ctx.stroke();
  ctx.fillStyle = '#d6a756'; ctx.beginPath(); ctx.moveTo(96, 282); ctx.lineTo(140, 282); ctx.lineTo(132, 306); ctx.lineTo(104, 306); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#92600f'; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(98 + i * 2, 289 + i * 6); ctx.lineTo(138 - i * 2, 289 + i * 6); ctx.stroke(); }
  ctx.fillStyle = '#0e7490'; ctx.beginPath(); ctx.moveTo(262, 284); ctx.lineTo(292, 284); ctx.lineTo(288, 306); ctx.lineTo(266, 306); ctx.closePath(); ctx.fill();
  // lantern pole + string of paper lanterns
  ctx.strokeStyle = '#5b3a22'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(24, 306); ctx.lineTo(24, 128); ctx.stroke();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(40,26,16,0.8)';
  ctx.beginPath(); ctx.moveTo(24, 132); ctx.quadraticCurveTo(180, 172, 330, 140); ctx.stroke();
  const cols = ['#f87171', '#fbbf24', '#f472b6', '#fbbf24', '#f87171', '#34d399'];
  for (let i = 0; i < 6; i++) {
    const u = (i + 0.5) / 6;
    const x = (1 - u) * (1 - u) * 24 + 2 * (1 - u) * u * 180 + u * u * 330;
    const y = (1 - u) * (1 - u) * 132 + 2 * (1 - u) * u * 172 + u * u * 140;
    const sway = Math.sin(t * 1.8 + i * 1.3) * 3;
    const glowR = 20 + lantern * 9;
    const gl = ctx.createRadialGradient(x + sway, y + 17, 2, x + sway, y + 17, glowR);
    gl.addColorStop(0, 'rgba(255,205,110,0.55)'); gl.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = gl; ctx.fillRect(x + sway - glowR, y + 17 - glowR, glowR * 2, glowR * 2);
    ctx.fillStyle = cols[i];
    ctx.beginPath(); ctx.ellipse(x + sway, y + 17, 13, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(120,40,20,0.45)'; ctx.lineWidth = 1.4;
    for (const o of [-7, 0, 7]) { ctx.beginPath(); ctx.ellipse(x + sway + o * 0.4, y + 17, Math.abs(o) + 2, 15, 0, 0, Math.PI * 2); ctx.stroke(); }
    ctx.fillStyle = '#78350f'; ctx.fillRect(x + sway - 5, y + 1, 10, 4); ctx.fillRect(x + sway - 5, y + 30, 10, 4);
  }
  // fisher
  const fx = 196 + lean * 10, fy = 306;
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(fx, fy + 4, 34, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#334155'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(fx - 4, fy - 52); ctx.lineTo(fx - 14, fy - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(fx + 6, fy - 52); ctx.lineTo(fx + 20, fy - 4); ctx.stroke();
  ctx.fillStyle = '#1e293b'; ctx.fillRect(fx - 24, fy - 8, 20, 8); ctx.fillRect(fx + 12, fy - 8, 20, 8);
  const coat = ctx.createLinearGradient(fx, fy - 118, fx, fy - 46);
  coat.addColorStop(0, '#0e7490'); coat.addColorStop(1, '#155e75');
  ctx.fillStyle = coat;
  ctx.beginPath(); ctx.moveTo(fx - 19, fy - 46); ctx.quadraticCurveTo(fx - 23, fy - 104, fx - 8, fy - 114);
  ctx.lineTo(fx + 16, fy - 114); ctx.quadraticCurveTo(fx + 25, fy - 80, fx + 19, fy - 46); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fbbf24'; ctx.fillRect(fx - 19, fy - 58, 38, 7);
  ctx.fillStyle = '#f2c29b'; ctx.beginPath(); ctx.arc(fx + 4, fy - 128, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7c4a21'; ctx.beginPath(); ctx.arc(fx + 1, fy - 134, 15, Math.PI * 0.95, Math.PI * 1.95); ctx.fill();
  ctx.fillStyle = '#d6a756'; ctx.beginPath(); ctx.ellipse(fx + 4, fy - 140, 27, 7, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b45309'; ctx.beginPath(); ctx.ellipse(fx + 4, fy - 146, 15, 9, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.arc(fx + 13, fy - 128, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b45309'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(fx + 11, fy - 121, 5, 0.2, 1.5); ctx.stroke();
  // arms to rod handle
  const handX = fx + 34, handY = fy - 92;
  ctx.strokeStyle = '#0e7490'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(fx + 12, fy - 104); ctx.quadraticCurveTo(fx + 30, fy - 96, handX, handY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(fx + 10, fy - 96); ctx.quadraticCurveTo(fx + 26, fy - 84, handX - 12, handY + 12); ctx.stroke();
  ctx.fillStyle = '#f2c29b'; ctx.beginPath(); ctx.arc(handX, handY, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(handX - 12, handY + 12, 6, 0, Math.PI * 2); ctx.fill();
  // reel
  ctx.fillStyle = '#475569'; ctx.beginPath(); ctx.arc(handX - 4, handY + 13, 9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2.4;
  const ra = reeling ? t * 14 : 0.6;
  ctx.beginPath(); ctx.moveTo(handX - 4, handY + 13); ctx.lineTo(handX - 4 + Math.cos(ra) * 11, handY + 13 + Math.sin(ra) * 11); ctx.stroke();
  // rod: quadratic bend, returns tip
  const tipX = handX + 148 - bend * 34, tipY = handY - 96 + bend * 74;
  const ctrlX = handX + 82, ctrlY = handY - 78 + bend * 18;
  ctx.strokeStyle = '#5b3a22'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(handX - 20, handY + 18); ctx.lineTo(handX + 6, handY - 4); ctx.stroke();
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 3.6;
  ctx.beginPath(); ctx.moveTo(handX, handY); ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY); ctx.stroke();
  ctx.fillStyle = '#e2e8f0';
  for (const u of [0.35, 0.6, 0.85, 1]) {
    const x = (1 - u) * (1 - u) * handX + 2 * (1 - u) * u * ctrlX + u * u * tipX;
    const y = (1 - u) * (1 - u) * handY + 2 * (1 - u) * u * ctrlY + u * u * tipY;
    ctx.beginPath(); ctx.arc(x, y + 3, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  return { tipX, tipY, handX, handY };
}
export function drawFish(ctx, sp, x, y, size, dir, t, opts = {}) {
  const { hooked = false, alpha = 1, angle = 0 } = opts;
  const wag = Math.sin(t * (hooked ? 13 : 7) + x * 0.02) * (hooked ? 0.34 : 0.2);
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.scale(dir, 1); ctx.globalAlpha = alpha;
  const L = size, Hh = size * 0.42;
  // tail
  ctx.fillStyle = sp.accent;
  ctx.beginPath(); ctx.moveTo(-L * 0.42, 0);
  ctx.quadraticCurveTo(-L * 0.72, -Hh * 0.75 + wag * L * 0.22, -L * 0.78, -Hh * 0.72 + wag * L * 0.3);
  ctx.quadraticCurveTo(-L * 0.62, wag * L * 0.2, -L * 0.78, Hh * 0.72 + wag * L * 0.3);
  ctx.quadraticCurveTo(-L * 0.72, Hh * 0.75 + wag * L * 0.22, -L * 0.42, 0); ctx.fill();
  // sail fin
  if (sp.pattern === 'sail') {
    ctx.fillStyle = sp.accent; ctx.globalAlpha = alpha * 0.92;
    ctx.beginPath(); ctx.moveTo(-L * 0.34, -Hh * 0.32);
    ctx.quadraticCurveTo(-L * 0.05, -Hh * 1.65, L * 0.3, -Hh * 0.4);
    ctx.quadraticCurveTo(0, -Hh * 0.18, -L * 0.34, -Hh * 0.32); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = Math.max(1.4, size * 0.016);
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-L * 0.26 + i * L * 0.15, -Hh * 0.34); ctx.lineTo(-L * 0.12 + i * L * 0.13, -Hh * (1.25 - i * 0.16)); ctx.stroke(); }
    ctx.globalAlpha = alpha;
  }
  // body
  const g = ctx.createLinearGradient(0, -Hh / 2, 0, Hh / 2);
  g.addColorStop(0, sp.body); g.addColorStop(0.62, sp.body); g.addColorStop(1, sp.belly);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(L * 0.52, 0);
  ctx.quadraticCurveTo(L * 0.3, -Hh * 0.58, -L * 0.08, -Hh * 0.5);
  ctx.quadraticCurveTo(-L * 0.44, -Hh * 0.34, -L * 0.46, 0);
  ctx.quadraticCurveTo(-L * 0.44, Hh * 0.34, -L * 0.08, Hh * 0.5);
  ctx.quadraticCurveTo(L * 0.3, Hh * 0.58, L * 0.52, 0);
  ctx.fill();
  ctx.save(); ctx.clip();
  if (sp.pattern === 'stripes') {
    ctx.fillStyle = sp.accent; ctx.globalAlpha = alpha * 0.75;
    for (let i = 0; i < 5; i++) { ctx.save(); ctx.translate(-L * 0.3 + i * L * 0.16, 0); ctx.rotate(0.28); ctx.fillRect(-size * 0.035, -Hh * 0.6, size * 0.07, Hh * 1.2); ctx.restore(); }
  } else if (sp.pattern === 'spots') {
    ctx.fillStyle = sp.accent; ctx.globalAlpha = alpha * 0.8;
    const spots = [[-0.3, -0.14], [-0.14, 0.12], [0.02, -0.2], [0.16, 0.08], [-0.05, 0.24], [0.28, -0.1]];
    for (const [ox, oy] of spots) { ctx.beginPath(); ctx.arc(ox * L, oy * L, size * 0.055, 0, Math.PI * 2); ctx.fill(); }
  } else if (sp.pattern === 'band') {
    ctx.fillStyle = sp.accent; ctx.globalAlpha = alpha * 0.8;
    ctx.fillRect(-L * 0.05, -Hh * 0.6, L * 0.14, Hh * 1.2);
    ctx.globalAlpha = alpha * 0.45; ctx.fillRect(L * 0.2, -Hh * 0.6, L * 0.08, Hh * 1.2);
  }
  ctx.restore();
  // pectoral fin + gill + eye + mouth
  ctx.fillStyle = sp.accent; ctx.globalAlpha = alpha * 0.9;
  ctx.beginPath(); ctx.moveTo(L * 0.12, Hh * 0.12);
  ctx.quadraticCurveTo(-L * 0.06, Hh * 0.52 + wag * L * 0.08, L * 0.02, Hh * 0.2); ctx.closePath(); ctx.fill();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = 'rgba(15,23,42,0.4)'; ctx.lineWidth = Math.max(1.4, size * 0.018);
  ctx.beginPath(); ctx.arc(L * 0.26, 0, Hh * 0.4, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(L * 0.36, -Hh * 0.16, size * 0.055, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(L * 0.38, -Hh * 0.16, size * 0.03, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#0f172a'; ctx.lineWidth = Math.max(1.4, size * 0.02);
  ctx.beginPath(); ctx.arc(L * 0.47, Hh * 0.06, size * 0.045, hooked ? 0 : 0.4, hooked ? Math.PI * 2 : 2.2); ctx.stroke();
  ctx.restore();
}
export function drawBobber(ctx, x, y, t, dip) {
  ctx.save(); ctx.translate(x, y + dip);
  ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.arc(0, 0, 9, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(0, -20); ctx.stroke();
  ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(0, -22, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.6;
  const r = 16 + Math.sin(t * 3) * 4 + dip * 2;
  ctx.beginPath(); ctx.ellipse(x, y + 5, r, r * 0.28, 0, 0, Math.PI * 2); ctx.stroke();
}
export function drawLine(ctx, x0, y0, x1, y1, sag, color = 'rgba(248,250,252,0.9)') {
  ctx.strokeStyle = color; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + sag, x1, y1); ctx.stroke();
}
