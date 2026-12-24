// Bobo, drawn live on a canvas. drawBobo(ctx, {keys, mood, frame, color, look, gait})
// gait: {g: 0 standing .. 1 moving, run: 0 walk .. 1 run, ph: cycles, lean: radians}. The figure faces right.
const mixN = (a, b, t) => a + (b - a) * t, mixP = (a, b, t) => a.map((p, i) => [mixN(p[0], b[i][0], t), mixN(p[1], b[i][1], t)]);
const GAIT = run => ({ A: mixN(64, 112, run), D: mixN(.58, .36, run) }); // half step in px, share of the cycle on the ground
const gaitCycle = run => { const { A, D } = GAIT(run); return 2 * A / D; }; // px of ground per cycle, so feet never slide
const gaitFoot = (p, run) => { const { A, D } = GAIT(run); p -= Math.floor(p); if (p < D) return { x: A * (1 - 2 * p / D), up: 0, tilt: p < .08 ? -.35 * (1 - p / .08) : p > D - .12 ? .7 * (p - D + .12) / .12 : 0 };
  const q = (p - D) / (1 - D), e = q * q * (3 - 2 * q); return { x: A * (2 * e - 1), up: Math.sin(Math.PI * Math.pow(q, .8)) * mixN(30, 84, run), tilt: .7 * (1 - q) ** 2 + .7 * Math.sin(Math.PI * q) * run - .35 * q * q }; };
const random = s => { let h = 9; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 9 ** 9); return ((h ^ (h >>> 9)) >>> 0) / 4294967296; };
const W = 512, H = 768;
const POSES = { // [shoulder, elbow] in degrees from straight down; positive = outward
  idle: { l: [18, 10], r: [18, 10] }, point: { l: [18, 10], r: [115, 10] }, cheer: { l: [112, 38], r: [112, 38] },
  toss: { l: [100, 62], r: [100, 62] }, reach: { l: [18, 10], r: [88, 4] }, hold: { l: [30, -80], r: [55, -60] }, bite: { l: [18, 10], r: [62, -172] }, fly: { l: [150, 20], r: [150, 20] },
  think: { l: [18, 10], r: [40, -135] }, drink: { l: [18, 10], r: [80, -205] }, belly: { l: [48, -115], r: [48, -115] }, type: { l: [35, -70], r: [35, -70] }, carry: { l: [28, -95], r: [28, -95] }, shrug: { l: [55, 60], r: [55, 60] }, salute: { l: [6, 0], r: [6, 0] }, attention: { l: [6, 0], r: [6, 0] },
};
const back = t => { t = Math.min(1, Math.max(0, t)) - 1; return 1 + 2.4 * t * t * t + 1.4 * t * t; };
const blend = (keys, f) => { let i = 0; while (i < keys.length - 1 && f >= keys[i + 1][0]) i++;
  const to = POSES[keys[i][1]] || POSES.idle, from = i ? POSES[keys[i - 1][1]] || POSES.idle : to, a = back((f - keys[i][0]) / 9), b = back((f - keys[i][0] - 2) / 10);
  return { pose: keys[i][1], p: Object.fromEntries(['l', 'r'].map(d => [d, [from[d][0] + (to[d][0] - from[d][0]) * a, from[d][1] + (to[d][1] - from[d][1]) * b]])) }; };
function drawBobo(c, { keys, mood, walk, frame, color, prop, skin = '#fff', hair, look = [0, 0], chew, eyes, run = 0, gait, hold = 0, part = 0, apron, phone }) {
  const { pose, p } = blend(keys, frame);
  const step = Math.floor(frame / 4), j = k => (random(`${step}-${k}`) - 0.5) * 5; // boiling line, 7.5 fps
  c.clearRect(0, 0, W, H); c.lineCap = c.lineJoin = 'round';
  const path = (pts, w, col) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.lineWidth = w; c.strokeStyle = col; c.stroke(); };
  const limb = (pts, col = skin) => { path(pts, 40, '#15131a'); path(pts, 20, col); };
  const s = walk ? Math.sin(frame * 0.42) : run ? Math.sin(frame * 0.8) * run : 0, bob = walk ? Math.abs(s) * 12 : Math.sin(frame / 9) * 5 * (1 - (gait ? gait.g : 0)) + (gait ? gait.g * mixN(9 + Math.cos(gait.ph * Math.PI * 4) * 9, 16 + Math.cos(gait.ph * Math.PI * 4 - 1.1) * 17, gait.run) : 0), y0 = 400 + bob, g = gait ? gait.g : 0;
  const rad = Math.PI / 180;
  const stand = d => [[256 + d * 32, y0 + 120], [256 + d * 38, y0 + 215], [256 + d * 42, 738], [256 + d * 42 + 26, 738]];
  const stepLeg = d => { const o = gaitFoot(gait.ph + (d < 0 ? 0 : .5), gait.run), hx = 256 + d * -9, hy = y0 + 118, ax = 256 + o.x, ay = 738 - o.up - Math.max(0, o.tilt) * 20, dx = ax - hx, dy = ay - hy, S = mixN(108, 116, gait.run), D = Math.min(2 * S - .5, Math.hypot(dx, dy)), a = Math.atan2(dy, dx) - Math.acos(D / (2 * S)); return [[hx, hy], [hx + Math.cos(a) * S, hy + Math.sin(a) * S], [ax, ay], [ax + Math.cos(o.tilt) * 28, ay + Math.sin(o.tilt) * 28]]; };
  if (g > 0) for (const d of [1, -1]) limb(mixP(stand(d), stepLeg(d), g));
  else for (const d of [-1, 1]) limb([[256 + d * 32, y0 + 120], [256 + d * 38 + s * d * 34, y0 + 215], [256 + d * 42 + s * d * 66, 738 - Math.max(0, s * d) * 30], [256 + d * 42 + s * d * 66 + 26, 738 - Math.max(0, s * d) * 30]]);
  const arm = (d, [a, b]) => {
    const w = pose === 'cheer' ? Math.sin(frame / 3) * 10 : pose === 'type' ? Math.sin(frame * 1.3 + d) * 9 : walk ? s * d * 28 : pose === 'point' && d > 0 ? Math.sin(frame / 4) * 6 : Math.sin(frame / 9 + d) * 3;
    const x = 256 + d * 62, y = y0 - 45, A = (a + w) * rad, B = A + b * rad;
    const ex = x + d * Math.sin(A) * 82, ey = y + Math.cos(A) * 82;
    let pts = [[x, y], [ex + j(d), ey], [ex + d * Math.sin(B) * 78, ey + Math.cos(B) * 78 + j(d + 3)]];
    if (g > 0) { const sw = -Math.cos((gait.ph + (d < 0 ? 0 : .5)) * 2 * Math.PI - .25), u = sw * mixN(.55, 1.05, gait.run) - gait.run * .12, v = u + mixN(.3 + Math.max(0, sw) * .35, 1.55, gait.run), sx = 256 + d * 26, k = [sx + Math.sin(u) * 80, y + Math.cos(u) * 80]; pts = mixP(pts, [[sx, y], k, [k[0] + Math.sin(v) * 76, k[1] + Math.cos(v) * 76]], g); }
    if (hold && d > 0) pts = mixP(pts, [[mixN(318, 282, g), y], [mixN(362, 340, g), y + 58], [382, y - 14]], hold); // an umbrella in this hand
    limb(pts); if (phone && d > 0) { const [px, py] = pts[2]; c.beginPath(); c.roundRect(px - 24, py - 46, 48, 78, 10); c.fillStyle = '#2a2438'; c.fill(); c.lineWidth = 9; c.strokeStyle = '#15131a'; c.stroke(); c.fillStyle = '#9fe6ff'; c.fillRect(px - 14, py - 36, 28, 52); }
  };
  c.save(); if (g > 0) { c.translate(256, y0 + 120); c.rotate(gait.lean); c.translate(-256, -y0 - 120); }
  const near = g > .5 ? -1 : 1; arm(-near, near > 0 ? p.l : p.r);
  c.beginPath(); c.roundRect(182 + j(1), y0 - 85, 148 + j(2), 215, 62); c.fillStyle = color; c.fill(); c.lineWidth = 11; c.strokeStyle = '#15131a'; c.stroke();
  if (apron) { path([[212, y0 - 74], [226, y0 - 20]], 13, apron); path([[300, y0 - 74], [286, y0 - 20]], 13, apron); c.beginPath(); c.roundRect(206, y0 - 26, 100, 142, 22); c.fillStyle = apron; c.fill(); c.lineWidth = 7; c.strokeStyle = '#15131a'; c.stroke(); path([[232, y0 + 52], [280, y0 + 52]], 7, '#15131a'); }
  if (prop === 'doc') { path([[256, y0 - 40], [256, y0 + 118]], 8, '#15131a'); path([[210, y0 - 74], [222, y0 - 5], [256, y0 + 18], [290, y0 - 5], [302, y0 - 74]], 11, '#3b7dff'); c.beginPath(); c.arc(256, y0 + 38, 17, 0, 7); c.fillStyle = '#dcdff0'; c.fill(); c.lineWidth = 8; c.strokeStyle = '#15131a'; c.stroke(); }
  if (pose !== 'salute') arm(near, near > 0 ? p.r : p.l);
  const hy = 195 + bob * 1.3 + (g ? Math.sin(gait.ph * Math.PI * 4 - .9) * 7 * g : 0), tail = g ? g * mixN(10, 38, gait.run) + Math.sin(gait.ph * Math.PI * 4) * 7 * g : 0;
  c.beginPath(); c.ellipse(256 + j(4), hy, 128 + j(5) / 2, 118 + j(6) / 2, 0, 0, 7); c.fillStyle = skin; c.fill(); c.strokeStyle = '#15131a'; c.lineWidth = 12; c.stroke();
  path([[236, hy - 118], [226 + j(7) - tail + part * 62, hy - 158 + tail * .35 + Math.abs(part) * 26]], 10, '#15131a'); path([[262, hy - 120], [270 + j(8) - tail + part * 66, hy - 166 + tail * .3 + Math.abs(part) * 30]], 10, '#15131a');
  if (hair) { c.beginPath(); c.moveTo(140, hy + 95); c.quadraticCurveTo(95, hy - 130, 256, hy - 135); c.quadraticCurveTo(417, hy - 130, 372, hy + 95); c.quadraticCurveTo(350, hy - 20, 335, hy - 62); c.quadraticCurveTo(255, hy - 25, 178, hy - 62); c.quadraticCurveTo(160, hy - 10, 140, hy + 95); c.fillStyle = hair; c.fill(); c.lineWidth = 11; c.strokeStyle = '#15131a'; c.stroke(); }
  if (prop === 'doc') { path([[136, hy - 45], [256, hy - 74], [376, hy - 45]], 20, '#15131a'); path([[136, hy - 45], [256, hy - 74], [376, hy - 45]], 8, '#8b93ad'); c.beginPath(); c.arc(256, hy - 84, 30, 0, 7); c.fillStyle = '#dff6ff'; c.fill(); c.lineWidth = 10; c.strokeStyle = '#15131a'; c.stroke(); }
  c.strokeStyle = '#15131a'; c.fillStyle = '#15131a'; const blink = (((frame + 40) % 84) + 84) % 84 < 4 || eyes === 'shut', [lx, ly] = look;
  for (const d of [-1, 1]) {
    c.beginPath(); c.ellipse(262 + d * 42 + lx, hy - 8 + ly, 13, blink ? 2 : mood === 'wow' ? 25 : 19, 0, 0, 7); c.fill();
    if (!blink) { c.beginPath(); c.arc(266 + d * 42 + lx, hy - 15 + ly, 5, 0, 7); c.fillStyle = '#fff'; c.fill(); c.fillStyle = '#15131a'; }
    const lift = mood === 'wow' ? 18 : 0; path([[262 + d * 60 + lx * 0.6, hy - 46 - lift + ly * 0.6], [262 + d * 28 + lx * 0.6, hy - 50 - lift + ly * 0.6 - (mood === 'think' ? d * 14 : 0)]], 9, '#15131a');
  }
  if (mood === 'happy' || chew) for (const d of [-1, 1]) { c.beginPath(); c.ellipse(262 + d * 82 + lx * 0.5, hy + 30, chew ? 25 + Math.sin(frame * 0.9 + d) * 5 : 19, chew ? 20 : 12, 0, 0, 7); c.fillStyle = 'rgba(255,120,130,.55)'; c.fill(); }
  c.beginPath(); c.lineWidth = 10; c.translate(lx * 0.8, ly * 0.6);
  if (chew) { const q = Math.sin(frame * 0.9) * 9; c.moveTo(236, hy + 48 + q * 0.3); c.quadraticCurveTo(262 + q, hy + 62 + q, 290, hy + 48 - q * 0.3); }
  else if (mood === 'happy') { c.arc(262, hy + 32, 34, 0.1, Math.PI - 0.1); c.closePath(); c.fillStyle = '#e8485a'; c.fill(); }
  else if (mood === 'wow') { c.ellipse(262, hy + 54, 17, 22, 0, 0, 7); c.fillStyle = '#e8485a'; c.fill(); }
  else if (mood === 'sick') { c.moveTo(222, hy + 52); for (let k = 1; k < 5; k++) c.quadraticCurveTo(212 + k * 20, hy + (k % 2 ? 34 : 68), 222 + k * 20, hy + 52); }
  else { c.moveTo(238, hy + 48); c.quadraticCurveTo(262, hy + 40, 290, hy + 50); }
  c.stroke(); c.translate(-lx * 0.8, -ly * 0.6);
  if (prop === 'cap') { c.strokeStyle = '#15131a'; c.lineWidth = 11; c.beginPath(); c.moveTo(134, hy - 52); c.quadraticCurveTo(140, hy - 150, 256, hy - 150); c.quadraticCurveTo(372, hy - 150, 378, hy - 52); c.closePath(); c.fillStyle = '#ffd93b'; c.fill(); c.stroke(); c.beginPath(); c.roundRect(236, hy - 74, 196, 30, 15); c.fillStyle = '#ffb14a'; c.fill(); c.stroke(); }
  if (prop === 'helmet') { c.strokeStyle = '#15131a'; c.lineWidth = 11; c.beginPath(); c.moveTo(122, hy - 40); c.bezierCurveTo(122, hy - 185, 390, hy - 185, 390, hy - 40); c.closePath(); c.fillStyle = '#5f7a4a'; c.fill(); c.stroke(); c.beginPath(); c.roundRect(104, hy - 58, 304, 26, 13); c.fillStyle = '#4f6a3a'; c.fill(); c.stroke(); for (const [x, y, r] of [[190, -122, -0.6], [262, -146, 0.1], [330, -118, 0.7]]) { c.save(); c.translate(x, hy + y); c.rotate(r); c.beginPath(); c.ellipse(0, -18, 17, 38, 0, 0, 7); c.fillStyle = '#7fc96a'; c.fill(); c.lineWidth = 9; c.stroke(); c.restore(); } }
  if (prop === 'guard') { c.strokeStyle = '#15131a'; c.lineWidth = 11; c.beginPath(); c.moveTo(150, hy - 56); c.bezierCurveTo(150, hy - 190, 362, hy - 190, 362, hy - 56); c.closePath(); c.fillStyle = '#2b2a3a'; c.fill(); c.stroke(); c.beginPath(); c.roundRect(116, hy - 74, 290, 28, 14); c.fillStyle = '#2b2a3a'; c.fill(); c.stroke(); path([[160, hy - 84], [352, hy - 84]], 12, '#ffd93b'); path([[352, hy - 90], [398, hy - 150], [408, hy - 100], [392, hy - 40]], 34, '#15131a'); path([[352, hy - 90], [398, hy - 150], [408, hy - 100], [392, hy - 40]], 18, '#4a4a66'); }
  if (pose === 'salute') limb([[318, y0 - 40], [436, y0 - 84], [366, hy - 36]]);
  if (prop === 'tash') { c.strokeStyle = '#15131a'; c.lineWidth = 9; for (const d of [-1, 1]) { c.beginPath(); c.arc(262 + d * 44, hy - 6, 36, 0, 7); c.fillStyle = 'rgba(95,216,255,.25)'; c.fill(); c.stroke(); } path([[298, hy + 34], [262, hy + 26], [226, hy + 34]], 26, '#15131a'); path([[214, hy + 24], [226, hy + 34]], 14, '#15131a'); path([[310, hy + 24], [298, hy + 34]], 14, '#15131a'); }
  if (pose === 'drink') { c.save(); c.translate(330, hy + 62); c.rotate(-0.95 + Math.sin(frame / 4) * 0.05); c.scale(1.5, 1.5); c.beginPath(); c.moveTo(-34, -50); c.lineTo(34, -50); c.lineTo(26, 50); c.lineTo(-26, 50); c.closePath(); c.fillStyle = '#e6fbff'; c.fill(); c.fillStyle = '#5fc4ff'; c.fillRect(-29, -18, 57, 66); c.lineWidth = 10; c.stroke(); c.restore(); }
  if (prop === 'old') { c.beginPath(); c.moveTo(178, hy + 62); c.quadraticCurveTo(200, hy + 200, 262, hy + 235); c.quadraticCurveTo(325, hy + 195, 340, hy + 62); c.quadraticCurveTo(262, hy + 112, 178, hy + 62); c.fillStyle = '#dfe3ee'; c.fill(); c.lineWidth = 10; c.stroke(); path([[425, 470], [445, 740]], 22, '#15131a'); path([[425, 470], [445, 740]], 10, '#a8683a'); }
  if (prop === 'vr') { c.beginPath(); c.roundRect(158, hy - 48, 216, 78, 26); c.fillStyle = '#2b2f55'; c.fill(); c.lineWidth = 11; c.stroke(); path([[190, hy - 24], [250, hy - 24]], 9, '#58e6ff'); }
  c.restore();
}
