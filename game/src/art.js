// Tide & Tackle — every pixel is drawn in code: gradient skies, layered
// water, a dockside angler, and fish whose body, stripes and fins follow
// their species. No images, no fonts, no network.

export function panel(ctx, x, y, w, h, r = 14, fill = 'rgba(8,32,52,0.82)') {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

export function text(ctx, str, x, y, size, color = '#ffffff', align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px system-ui, "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function bar(ctx, x, y, w, h, frac, color, back = 'rgba(255,255,255,0.18)') {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fillStyle = back;
  ctx.fill();
  const fw = Math.max(0, Math.min(1, frac)) * w;
  if (fw > 2) {
    ctx.beginPath();
    ctx.roundRect(x, y, fw, h, h / 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
}

// A fish drawn nose-right, centred on (x, y). len is nose-to-tail pixels.
export function drawFish(ctx, x, y, len, species, flip = 1, wiggle = 0, alpha = 1) {
  const h = species.shape === 'round' ? len * 0.52 : species.shape === 'long' ? len * 0.26 : len * 0.36;
  const hue = species.hue;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  ctx.rotate(Math.sin(wiggle) * 0.07);
  ctx.globalAlpha = alpha;

  // tail fin, forked, wagging with the swim cycle
  const wag = Math.sin(wiggle * 6) * len * 0.05;
  ctx.beginPath();
  ctx.moveTo(-len * 0.34, 0);
  ctx.lineTo(-len * 0.56, -h * 0.62 + wag);
  ctx.lineTo(-len * 0.47, 0);
  ctx.lineTo(-len * 0.56, h * 0.62 + wag);
  ctx.closePath();
  ctx.fillStyle = `hsl(${hue} 75% 42%)`;
  ctx.fill();

  // body: a tapered lens with a bright belly
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, `hsl(${hue} 85% 62%)`);
  grad.addColorStop(0.55, `hsl(${hue} 80% 48%)`);
  grad.addColorStop(1, `hsl(${hue} 65% 88%)`);
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.bezierCurveTo(len * 0.22, -h * 0.58, -len * 0.18, -h * 0.52, -len * 0.38, 0);
  ctx.bezierCurveTo(-len * 0.18, h * 0.52, len * 0.22, h * 0.58, len * 0.5, 0);
  ctx.fillStyle = grad;
  ctx.fill();

  // stripes clipped to the body
  ctx.save();
  ctx.clip();
  ctx.fillStyle = `hsla(${(hue + 40) % 360} 85% 30% / 0.45)`;
  for (let i = 0; i < 4; i++) {
    const sx = len * (0.18 - i * 0.16);
    ctx.beginPath();
    ctx.ellipse(sx, 0, len * 0.045, h * 0.55, 0.25, 0, Math.PI * 2);
    ctx.fill();
  }
  // scale sparkle
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let i = 0; i < 7; i++) {
    const sx = len * (0.3 - i * 0.09);
    ctx.beginPath();
    ctx.arc(sx, -h * 0.18 + (i % 3) * h * 0.16, len * 0.016, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // dorsal + pectoral fins
  ctx.beginPath();
  ctx.moveTo(len * 0.02, -h * 0.44);
  ctx.quadraticCurveTo(-len * 0.08, -h * 0.72, -len * 0.2, -h * 0.42);
  ctx.closePath();
  ctx.fillStyle = `hsl(${hue} 80% 38%)`;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(len * 0.16, h * 0.18);
  ctx.quadraticCurveTo(len * 0.02, h * 0.62, -len * 0.1, h * 0.3);
  ctx.closePath();
  ctx.fillStyle = `hsla(${hue} 85% 40% / 0.85)`;
  ctx.fill();

  // gill curve, eye, mouth
  ctx.beginPath();
  ctx.arc(len * 0.3, 0, h * 0.34, -1.1, 1.1);
  ctx.strokeStyle = `hsla(${hue} 70% 25% / 0.6)`;
  ctx.lineWidth = Math.max(1.5, len * 0.012);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(len * 0.38, -h * 0.14, Math.max(2.5, len * 0.035), 0, Math.PI * 2);
  ctx.fillStyle = '#10222e';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(len * 0.39, -h * 0.17, Math.max(1, len * 0.013), 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(len * 0.47, h * 0.06, len * 0.035, 0.4, 2.2);
  ctx.strokeStyle = 'rgba(16,34,46,0.7)';
  ctx.stroke();

  // legendary aura
  if (species.rarity >= 4) {
    ctx.beginPath();
    ctx.ellipse(0, 0, len * 0.58, h * 0.85, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,211,61,0.75)';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 7]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

export function drawSky(ctx, W, horizon, spot, t, dayFrac) {
  const g = ctx.createLinearGradient(0, 0, 0, horizon);
  g.addColorStop(0, spot.sky[2]);
  g.addColorStop(0.55, spot.sky[1]);
  g.addColorStop(1, spot.sky[0]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, horizon);

  // sun riding its arc, fat and low near dusk
  const sunX = W * (0.18 + dayFrac * 0.64);
  const sunY = horizon - 60 - Math.sin(dayFrac * Math.PI) * 190;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255,240,190,0.95)');
  glow.addColorStop(0.25, 'rgba(255,205,120,0.55)');
  glow.addColorStop(1, 'rgba(255,190,110,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.beginPath();
  ctx.arc(sunX, sunY, 40, 0, Math.PI * 2);
  ctx.fillStyle = '#fff3c4';
  ctx.fill();

  // drifting clouds
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + t * (6 + i * 2)) % (W + 260)) - 130;
    const cy = 46 + (i % 3) * 44;
    const s = 0.7 + (i % 3) * 0.28;
    for (const [dx, dy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [8, -14, 26]]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx * s, cy + dy * s, r * s * 1.5, r * s * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // gulls
  ctx.strokeStyle = 'rgba(30,50,70,0.75)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 5; i++) {
    const gx = ((i * 331 + t * 26) % (W + 120)) - 60;
    const gy = 70 + (i % 3) * 36 + Math.sin(t * 2 + i) * 6;
    const flap = Math.sin(t * 7 + i * 1.7) * 6;
    ctx.beginPath();
    ctx.moveTo(gx - 13, gy + flap);
    ctx.quadraticCurveTo(gx - 4, gy - 5, gx, gy);
    ctx.quadraticCurveTo(gx + 4, gy - 5, gx + 13, gy + flap);
    ctx.stroke();
  }

  // two hill ridges + lighthouse on the far point
  ridge(ctx, W, horizon, spot.hill, 0.55, 46, 0.004, 1.3);
  ridge(ctx, W, horizon, spot.hill, 0.85, 74, 0.0026, 4.1);
  const lx = W - 128;
  ctx.fillStyle = '#f4f1e8';
  ctx.beginPath();
  ctx.moveTo(lx - 13, horizon);
  ctx.lineTo(lx - 8, horizon - 92);
  ctx.lineTo(lx + 8, horizon - 92);
  ctx.lineTo(lx + 13, horizon);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d64541';
  ctx.fillRect(lx - 11, horizon - 66, 22, 15);
  ctx.fillRect(lx - 9.5, horizon - 38, 19, 14);
  ctx.fillStyle = '#22303c';
  ctx.fillRect(lx - 10, horizon - 108, 20, 17);
  ctx.beginPath();
  ctx.arc(lx, horizon - 99, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = '#ffe98a';
  ctx.fill();
  const beam = 0.35 + 0.3 * Math.sin(t * 0.9);
  const bg = ctx.createLinearGradient(lx, horizon - 99, lx - 330, horizon - 60);
  bg.addColorStop(0, `rgba(255,233,138,${beam})`);
  bg.addColorStop(1, 'rgba(255,233,138,0)');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(lx, horizon - 99);
  ctx.lineTo(lx - 340, horizon - 118);
  ctx.lineTo(lx - 340, horizon - 34);
  ctx.closePath();
  ctx.fill();
}

function ridge(ctx, W, horizon, color, alpha, amp, freq, phase) {
  ctx.beginPath();
  ctx.moveTo(0, horizon);
  for (let x = 0; x <= W; x += 16) {
    const y = horizon - amp * (0.55 + 0.45 * Math.sin(x * freq + phase) + 0.22 * Math.sin(x * freq * 2.7 + phase * 2));
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, horizon);
  ctx.closePath();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fill();
  ctx.globalAlpha = 1;
}

export function drawWater(ctx, W, H, horizon, spot, t) {
  const g = ctx.createLinearGradient(0, horizon, 0, H);
  g.addColorStop(0, spot.water[0]);
  g.addColorStop(1, spot.water[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, horizon, W, H - horizon);

  // sun glitter path
  ctx.fillStyle = 'rgba(255,230,160,0.5)';
  for (let i = 0; i < 46; i++) {
    const y = horizon + 8 + i * 7.5;
    const spread = 26 + i * 4.4;
    const x = W * 0.62 + Math.sin(i * 12.9898 + Math.floor(t * 3) * 0.7) * spread;
    ctx.fillRect(x, y, 16 + (i % 4) * 7, 2.6);
  }

  // rolling wave bands
  for (let band = 0; band < 5; band++) {
    const y0 = horizon + 16 + band * 62;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 14) {
      const y = y0 + Math.sin(x * 0.016 + t * (1.6 + band * 0.35) + band * 2) * (3 + band);
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = `rgba(255,255,255,${0.34 - band * 0.05})`;
    ctx.lineWidth = 2.6 - band * 0.3;
    ctx.stroke();
  }

  // light rays slanting into the deep
  ctx.fillStyle = 'rgba(190,235,255,0.07)';
  for (let i = 0; i < 4; i++) {
    const x = 240 + i * 280 + Math.sin(t * 0.4 + i) * 22;
    ctx.beginPath();
    ctx.moveTo(x, horizon);
    ctx.lineTo(x + 70, horizon);
    ctx.lineTo(x + 210, H);
    ctx.lineTo(x + 60, H);
    ctx.closePath();
    ctx.fill();
  }
}

// Dock planks, posts, crates, lantern and the angler with a bending rod.
// Returns the rod tip so the line can be drawn from it.
export function drawDockAndAngler(ctx, horizon, t, rodBend, castSwing) {
  const deckY = horizon + 66;
  // posts into the water
  ctx.fillStyle = '#5d4230';
  for (const px of [36, 128, 220, 306]) ctx.fillRect(px, deckY, 15, 150);
  // deck
  ctx.fillStyle = '#8a6242';
  ctx.fillRect(0, deckY - 12, 348, 16);
  ctx.fillStyle = '#755233';
  for (let x = 6; x < 348; x += 42) ctx.fillRect(x, deckY - 12, 3, 16);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(0, deckY - 12, 348, 3);

  // crate + bucket of bait + lantern
  ctx.fillStyle = '#a9764b';
  ctx.fillRect(38, deckY - 52, 44, 40);
  ctx.strokeStyle = '#7c5636';
  ctx.lineWidth = 3;
  ctx.strokeRect(38, deckY - 52, 44, 40);
  ctx.beginPath();
  ctx.moveTo(38, deckY - 52); ctx.lineTo(82, deckY - 12);
  ctx.moveTo(82, deckY - 52); ctx.lineTo(38, deckY - 12);
  ctx.stroke();
  ctx.fillStyle = '#c94f4f';
  ctx.beginPath();
  ctx.moveTo(104, deckY - 34); ctx.lineTo(136, deckY - 34);
  ctx.lineTo(131, deckY - 12); ctx.lineTo(109, deckY - 12);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd9d9';
  ctx.beginPath(); ctx.ellipse(120, deckY - 34, 16, 4, 0, 0, Math.PI * 2); ctx.fill();
  const flick = 0.75 + 0.25 * Math.sin(t * 11);
  const lg = ctx.createRadialGradient(316, deckY - 44, 2, 316, deckY - 44, 56);
  lg.addColorStop(0, `rgba(255,214,120,${0.75 * flick})`);
  lg.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = lg;
  ctx.fillRect(256, deckY - 104, 120, 120);
  ctx.fillStyle = '#2c3e4a';
  ctx.fillRect(308, deckY - 58, 16, 30);
  ctx.fillStyle = '#ffd97a';
  ctx.fillRect(312, deckY - 52, 8, 16);

  // angler: boots, coat, hat, arms to the rod grip
  const ax = 196, ay = deckY - 12;
  ctx.fillStyle = '#31465a';
  ctx.fillRect(ax - 13, ay - 46, 11, 46);
  ctx.fillRect(ax + 4, ay - 46, 11, 46);
  ctx.fillStyle = '#22303c';
  ctx.fillRect(ax - 16, ay - 6, 17, 7);
  ctx.fillRect(ax + 3, ay - 6, 17, 7);
  ctx.fillStyle = '#e8a13a';
  ctx.beginPath();
  ctx.roundRect(ax - 19, ay - 104, 40, 62, 10);
  ctx.fill();
  ctx.fillStyle = '#c47f24';
  ctx.fillRect(ax - 19, ay - 62, 40, 8);
  ctx.beginPath();
  ctx.arc(ax + 2, ay - 122, 17, 0, Math.PI * 2);
  ctx.fillStyle = '#f2c094';
  ctx.fill();
  ctx.fillStyle = '#2e7d6b';
  ctx.beginPath();
  ctx.ellipse(ax + 2, ay - 134, 27, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(ax - 14, ay - 152, 33, 20, 7);
  ctx.fill();

  // rod: grip at hands, tip bends toward the fish under tension
  const gripX = ax + 34, gripY = ay - 88;
  const swing = castSwing * 0.9;
  const tipX = gripX + 205 * Math.cos(-0.62 + swing) - rodBend * 95;
  const tipY = gripY + 205 * Math.sin(-0.62 + swing) + rodBend * 78;
  ctx.strokeStyle = '#e8a13a';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ax + 14, ay - 92);
  ctx.lineTo(gripX, gripY);
  ctx.stroke();
  ctx.strokeStyle = '#f2c094';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(gripX - 4, gripY + 2);
  ctx.lineTo(gripX + 3, gripY - 3);
  ctx.stroke();
  ctx.strokeStyle = '#3a2c20';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(gripX - 26, gripY + 17);
  ctx.quadraticCurveTo(
    gripX + (tipX - gripX) * 0.55, gripY + (tipY - gripY) * 0.55 - rodBend * 26,
    tipX, tipY,
  );
  ctx.stroke();
  // reel
  ctx.beginPath();
  ctx.arc(gripX + 8, gripY + 13, 10, 0, Math.PI * 2);
  ctx.fillStyle = '#c8d4de';
  ctx.fill();
  ctx.strokeStyle = '#5a6b78';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  return { tipX, tipY, deckY };
}

export function drawBoat(ctx, x, y, t, scale = 1) {
  const bob = Math.sin(t * 1.4 + x) * 4;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(scale, scale);
  ctx.rotate(Math.sin(t * 1.1 + x) * 0.03);
  ctx.fillStyle = '#b5503c';
  ctx.beginPath();
  ctx.moveTo(-72, 0); ctx.lineTo(72, 0); ctx.lineTo(48, 30); ctx.lineTo(-48, 30);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8f3d2c';
  ctx.fillRect(-72, -6, 144, 8);
  ctx.fillStyle = '#e8dcc4';
  ctx.fillRect(-3, -86, 6, 82);
  ctx.beginPath();
  ctx.moveTo(4, -84); ctx.lineTo(4, -12); ctx.lineTo(52, -12);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255,250,238,0.95)';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-4, -76); ctx.lineTo(-4, -12); ctx.lineTo(-40, -12);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255,240,214,0.9)';
  ctx.fill();
  ctx.fillStyle = '#d64541';
  ctx.beginPath();
  ctx.moveTo(3, -88); ctx.lineTo(26, -82); ctx.lineTo(3, -76);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function splash(ctx, x, y, t, big = 1) {
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 3; i++) {
    const r = ((t * 46 + i * 17) % 52) * big;
    ctx.globalAlpha = Math.max(0, 0.85 - r / 60);
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.7, r * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI - Math.PI;
    const d = (18 + (i % 5) * 9) * big * (0.7 + 0.3 * Math.sin(t * 9 + i));
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * d * 1.5, y + Math.sin(a) * d * 0.8 - 4, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function coinIcon(ctx, x, y, r = 11) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#ffd33d';
  ctx.fill();
  ctx.strokeStyle = '#c9930a';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  text(ctx, '¢', x, y + 1, r * 1.25, '#8a6100', 'center', 900);
}

export function medalIcon(ctx, x, y, r, done) {
  ctx.fillStyle = done ? '#d64541' : 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.5, y - r * 1.5);
  ctx.lineTo(x, y - r * 0.4);
  ctx.lineTo(x + r * 0.5, y - r * 1.5);
  ctx.lineTo(x + r * 0.85, y - r * 1.5);
  ctx.lineTo(x, y);
  ctx.lineTo(x - r * 0.85, y - r * 1.5);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y + r * 0.35, r, 0, Math.PI * 2);
  ctx.fillStyle = done ? '#ffd33d' : 'rgba(255,255,255,0.3)';
  ctx.fill();
  ctx.strokeStyle = done ? '#c9930a' : 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  text(ctx, '★', x, y + r * 0.38, r * 1.15, done ? '#8a6100' : 'rgba(255,255,255,0.55)', 'center', 900);
}
