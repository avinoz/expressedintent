// The "About us" book. At rest it lies exactly where the magazine is in the picture; opened, it flies up and opens facing you, with
// pages that bend like paper. room.js calls pose() with its camera on every frame, and gets back how far to close in on the table.
function makeAbout(calm, done) {
const $ = id => document.getElementById(id), root = document.documentElement;
const box = $('about'), flight = $('flight'), sheet = box.querySelector('.sheet'), shut = $('shut'), canvas = $('room');
const W = 600, H = 790;                                              // a page, in its own pixels
// the magazine on the stack, in room units (stack() in source/room.py): the middle of its spine edge, on top, and how it is turned
const STACK = (() => {
  const c = Math.cos(.3), s = Math.sin(.3), half = 181.4 / 2, thick = 4;
  return { x: 1210 + s * half, y: 2200 - 13 - .406 / .00125 - .5 - 59 - thick - .3, z: 1300 + c * half,
    size: 2 * half / W, thick: thick / (2 * half / W), turn: [-s, c, 0, 0, 0, -1, -c, -s, 0] };            // columns: across the page, down the page, up
})();
const rx = a => [1, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a)];
const mul = (a, b) => [0, 1, 2].flatMap(i => [0, 1, 2].map(j => a[i * 3] * b[j] + a[i * 3 + 1] * b[j + 3] + a[i * 3 + 2] * b[j + 6]));
const DEG = Math.PI / 180, TILT = rx(3 * DEG), EYE = 3600;          // the angle it is read at, and from how far
const clamp = v => Math.min(1, Math.max(0, v)), mix = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2;
let wasAjar = false, time = 0, want = 0, leaf = 0, leafTo = 0, small = false, cam = null;
const at = (a, b) => ease(clamp((time - a) / (b - a)));
const END = () => small ? 2.7 : 2.1;

/* ---------- paper ---------- */
// A sheet is cut into upright strips, narrow by the fold where it bends most. Each strip has an angle: 0 lies to the right, 180 to the left.
const CUTS = [0, 7, 15, 25, 37, 52, 70, 92, 120, 160, 210, 270, 335, 400, 465, 532, W], N = CUTS.length - 1;
const MID = CUTS.slice(1).map((c, i) => (c + CUTS[i]) / 2 / W), WIDE = CUTS.slice(1).map((c, i) => c - CUTS[i]);
const REST = MID.map(s => 66 * Math.exp(-s / .07) - 7 * Math.sin(Math.PI * Math.min(1, s * 1.05)) - 3 * s);      // an open page: up out of the fold, then over
const el = (cls, html = '') => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; return e; };
// front and back are what is printed on it
function paper(name, front, back) {
  const e = el('paper ' + name), strips = [];
  for (let i = 0; i < N; i++) {
    const a = CUTS[i], b = CUTS[i + 1], w = b - a, s = el('strip');
    s.style.width = w + 'px';
    if (front) s.innerHTML += `<div class="face"><div class="print" style="left:${2 - a}px">${front}</div></div>`;
    if (back) s.innerHTML += `<div class="face rear"><div class="print" style="left:${b - W + 2}px">${back}</div></div>`;
    e.append(s); strips.push(s);
  }
  return { e, strips };
}
// lay a sheet along its angles, d above the middle of the book, its edge pushed out by fan
function lay({ strips }, angles, d, fan) {
  const at = [];
  let x = fan * Math.cos(angles[N >> 1] * DEG), z = 0;
  for (let i = 0; i <= N; i++) {
    const a = angles[Math.min(i, N - 1)] * DEG;
    at.push([x - Math.sin(a) * d, z + Math.cos(a) * d, a]);
    if (i < N) { x += WIDE[i] * Math.cos(a); z += WIDE[i] * Math.sin(a); }
  }
  strips.forEach((s, n) => {
    const [x, z, a] = at[n];
    s.style.transform = `translate3d(${x.toFixed(2)}px,0,${z.toFixed(2)}px) rotateY(${(-a / DEG).toFixed(2)}deg)`;
  });
}
const page = (c, more = '') => { const p = sheet.querySelector(c).cloneNode(true); p.innerHTML += more; for (const a of p.querySelectorAll('a,button')) a.tabIndex = -1; return p.outerHTML; };
const mark = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.5" fill="none" stroke="currentColor" stroke-width="1.4"/><rect x="7" y="7" width="10" height="10" fill="currentColor"/></svg>';
const blank = '<div class="blank"></div>', red = '<div class="blank red"></div>';
const book = el('book', '<div class="ground"></div><div class="block"><i class="back"></i><i class="foot"></i><i class="head"></i><i class="fore"></i><i class="spine"></i></div>');
const cover = paper('cover', `<div class="title"><span>About<br>us</span>${mark}</div>`, red), first = paper('first', '', page('.one'));
const leafs = paper('leaf', page('.two', '<button type="button" class="go">Turn the page</button>'), page('.three', '<button type="button" class="go">Back a page</button>'));
const last = paper('last', page('.four')), under = [1, 2, 3].map(() => paper('fill', blank, '')), over = [1, 2, 3].map(() => paper('fill', '', blank)), rearCover = paper('fill', red, '');
const inside = [first, leafs, last, ...under, ...over, rearCover];                 // everything that only shows once the cover lifts
book.append(...[cover, ...inside].map(p => p.e));
const q = c => book.querySelector(c), block = q('.block'), ground = q('.ground'), turn = $('turn');
flight.append(book);
block.style.setProperty('--t', STACK.thick + 'px');
box.setAttribute('role', 'dialog'); box.ariaModal = 'true'; box.ariaLabel = 'About us';

/* ---------- where it goes ---------- */
// every position below is for that one eye distance; scaling that distance with the book keeps its shape the same on any screen
const spots = m => [[0, -H / 2], [0, H / 2], [W, -H / 2], [W, H / 2], [-W, -H / 2], [-W, H / 2]].map(p => {       // where the corners land on screen
  const v = [0, 1, 2].map(i => m[i * 3] * p[0] + m[i * 3 + 1] * p[1]), n = EYE / (EYE - v[2]);
  return [v[0] * n, v[1] * n];
});
const bounds = p => { const x = p.map(a => a[0]), y = p.map(a => a[1]); return { l: Math.min(...x), r: Math.max(...x), t: Math.min(...y), b: Math.max(...y) }; };
function rest(vw, vh) {                                               // the reading pose: as large as fits
  const p = spots(TILT), b = bounds(small ? p.slice(0, 4) : p), mx = small ? 28 : 40, my = small ? 90 : 42;
  const k = Math.min((vw - 2 * mx) / (b.r - b.l), (vh - 2 * my) / (b.b - b.t), 1.5);
  return { k, x: -(b.l + b.r) / 2 * k, y: -(b.t + b.b) / 2 * k };
}
const quat = m => {                                                   // turn as a quaternion, so one turn can glide into another
  const [a, b, c, d, e, f, g, h, i] = m, t = a + e + i;
  let r;
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; r = [s / 4, (h - f) / s, (c - g) / s, (d - b) / s]; }
  else if (a > e && a > i) { const s = Math.sqrt(1 + a - e - i) * 2; r = [(h - f) / s, s / 4, (b + d) / s, (c + g) / s]; }
  else if (e > i) { const s = Math.sqrt(1 + e - a - i) * 2; r = [(c - g) / s, (b + d) / s, s / 4, (f + h) / s]; }
  else { const s = Math.sqrt(1 + i - a - e) * 2; r = [(d - b) / s, (c + g) / s, (f + h) / s, s / 4]; }
  return r;
};
const slerp = (a, b, t) => {
  let d = a.reduce((n, v, i) => n + v * b[i], 0);
  if (d < 0) { b = b.map(v => -v); d = -d; }
  const o = Math.acos(Math.min(1, d)), s = Math.sin(o), u = s < 1e-4 ? 1 - t : Math.sin((1 - t) * o) / s, v = s < 1e-4 ? t : Math.sin(t * o) / s;
  return a.map((n, i) => n * u + b[i] * v);
};
const matrix = ([w, x, y, z], k, p) => `matrix3d(${[1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y), 0, 2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x), 0,
  2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y), 0].map((n, i) => (i % 4 < 3 ? n * k : n).toFixed(6)).join()},${p.map(n => n.toFixed(3)).join()},1)`;
const FLAT = [1, 0, 0, 0];

// a printed button is cut across several strips: point at one piece and all of them light up
const hovers = b => { for (const on of ['mouseover', 'mouseout']) b.addEventListener(on, e => {
  const t = e.target.closest('.btn,.go'), to = e.relatedTarget?.closest?.('.btn,.go');
  if (t) for (const c of t.closest('.paper').querySelectorAll(t.matches('.btn') ? '.btn' : '.go')) c.classList.toggle('over', on === 'mouseover' || to?.className.split(' ')[0] === t.className.split(' ')[0]);
}); };
hovers(book);
makeAbout.kit = { hovers, W, H, EYE, DEG, N, MID, REST, rx, mul, clamp, mix, ease, el, paper, lay, spots, bounds, quat, slerp, matrix };      // the notebook is made of the same paper

function pose(c) {
  cam = c;
  const { turn: t, s, vw, vh } = c, o = [STACK.x - c.CX, STACK.y - c.CY, STACK.z];
  const from = [0, 1, 2].map(i => s * (t[i * 3] * o[0] + t[i * 3 + 1] * o[1] + t[i * 3 + 2] * o[2]));       // where it lies, seen from here
  const n = s * c.DIST / (s * c.DIST - from[2]), spot = { x: c.x + from[0] * n, y: c.y + from[1] * n };     // and on screen: the room closes in on that
  if (time <= 0) return { ...spot, zoom: 1 };
  const r = rest(vw, vh), fly = at(0, 1.3), spin = at(.12, 1.35), open = at(.85, 2.1), flat = small ? at(1.75, 2.5) : 0, near = at(0, 1.9);
  let k = mix(s * STACK.size, r.k, fly), x = mix(c.x, r.x, fly), y = mix(c.y, r.y, fly), eye = mix(s * c.DIST, EYE * r.k, fly);
  const p = from.map(v => v * (1 - fly)), rise = Math.sin(Math.PI * fly) * vh * .05;
  let turned = slerp(quat(mul(t, STACK.turn)), quat(TILT), spin);
  if (flat) {                                                         // small screens: the left page grows into the top of the sheet
    const full = vw / W;
    turned = slerp(turned, FLAT, flat); k = mix(k, full, flat); x = mix(x, vw / 2, flat); y = mix(y, H * full / 2 - vh / 2, flat); eye = mix(eye, EYE * full, flat);
  }
  k *= 1 - .11 * Math.sin(Math.PI * clamp((time - .85) / 1.25)) * (1 - flat) - .11 * Math.sin(Math.PI * leaf);   // step back while a page swings towards you: browsers draw it wrong past the edge of the screen
  flight.style.perspective = eye + 'px';
  flight.style.transform = `translate(${x}px,${y - rise}px)`;
  book.style.transform = matrix(turned, k, p);
  // the cover, then the leaf: each strip swings over in its own time, the free edge a little ahead of the fold
  const bend = open * (1 - flat), swing = (t, i) => ease(clamp(t * 1.25 - .25 * (1 - MID[i]))), lift = clamp((time - .85) / 1.25);
  const right = REST.map(a => a * bend), left = REST.map(a => 180 - a * (1 - flat));
  const wing = right.map((a, i) => mix(a, left[i], swing(lift, i))), turning = right.map((a, i) => Math.min(mix(a, left[i], swing(leaf, i)), wing[i]));
  const thick = mix(1, .42, spin), ajar = lift > 0;
  if (ajar !== wasAjar) { wasAjar = ajar; book.classList.toggle('ajar', ajar); }
  lay(cover, wing, mix(.5, 5.5, spin), 5 * open);
  if (ajar) {
    lay(first, wing, 1, 0); over.forEach((p, i) => lay(p, wing, 2 + i, (i + 1) * 1.5 * open));
    lay(leafs, turning, 0, 0); lay(last, right, -1, 0);
    under.forEach((p, i) => lay(p, right, -2 - i, (i + 1) * 1.5 * open)); lay(rearCover, right, -5.5, 5 * open);
    const loose = bend * (1 - ease(leaf));                               // the page you read lies a touch askew, so the next one shows behind it
    leafs.e.style.transform = `translateZ(${loose * 7}px) rotateZ(${loose}deg)`;
  }
  book.style.setProperty('--bend', bend.toFixed(3));
  block.style.transform = `scaleZ(${thick})`;
  const spread = at(1.55, 2.1);
  ground.style.cssText = `left:${14 - 600 * spread}px;width:${572 + 600 * spread}px;opacity:${at(.1, 1) * (1 - flat)}`;
  canvas.style.filter = near > .01 ? `blur(${(near * 7).toFixed(1)}px)` : '';
  canvas.style.transform = near > .01 ? `scale(${1 + near * .04})` : '';
  return { ...spot, zoom: 1 + near * 1.3 };
}

/* ---------- opening, turning, closing ---------- */
function reach() {                                                    // what can be reached right now
  const settled = time >= END() && want === 1;
  box.classList.toggle('sheeted', small && settled); box.classList.toggle('settled', settled);
  sheet.inert = turn.inert = !settled; turn.hidden = small;              // on a big screen the sheet is still what a screen reader reads
  turn.textContent = leafTo ? 'Back a page' : 'Turn the page';
}
// keyboard focus lands on the real link and button; show it on their printed twins
for (const [real, twin] of [[turn, '.go'], [sheet.querySelector('.btn'), '.btn']]) for (const on of ['focus', 'blur'])
  real.addEventListener(on, () => { for (const t of book.querySelectorAll(twin)) t.classList.toggle('lit', on === 'focus' && real.matches(':focus-visible')); });
function size() {
  const was = small;
  small = innerWidth < 900 || innerHeight < 520;
  box.classList.toggle('small', small);
  if (was !== small && want) { leaf = leafTo = 0; time = END(); }
  reach();
}
function start() {
  if (want) return;
  want = 1; leaf = leafTo = 0; warm(); sheet.scrollTop = 0;
  root.classList.add('reading'); box.classList.add('up'); size();
  if (calm) { time = END(); reach(); }
  shut.focus({ preventScroll: true });
}
function stop() {
  if (!want) return;
  want = 0;
  if (small && sheet.scrollTop) sheet.scrollTo({ top: 0, behavior: 'instant' });
  leafTo = 0; reach();
  if (calm) { time = .001; leaf = 0; }
}
function turnTo(n) {
  if (small || !want || time < END() || leafTo === n) return;
  leafTo = n; if (calm) leaf = n;
  reach();
}
function tick(dt) {
  dt /= 1000;
  if (leaf !== leafTo) leaf = leafTo > leaf ? Math.min(1, leaf + dt / .95) : Math.max(0, leaf - dt / (want ? .95 : .6));
  if (want && time < END()) { time = Math.min(END(), time + dt); if (time === END()) reach(); }
  if (!want && time > 0) {
    time = Math.max(0, time - dt * 1.4);
    if (!time) { root.classList.remove('reading'); box.classList.remove('up'); canvas.style.filter = canvas.style.transform = ''; done(); }
  }
}
let warmed = false;
function warm() {                                                     // fetch the photo before it is needed
  if (warmed) return;
  warmed = true;
  for (const i of box.querySelectorAll('img')) i.loading = 'eager';
}

shut.addEventListener('click', stop);
turn.addEventListener('click', () => turnTo(1 - leafTo));
sheet.querySelector('.btn').addEventListener('focus', () => turnTo(1));           // it is printed on the second spread
box.addEventListener('click', e => {
  if (e.target.closest('a,#shut')) return;
  if (e.target.closest('.sheet,#turn')) return;
  if (!e.target.closest('.book')) { stop(); return; }
  if (e.target.closest('.leaf')) turnTo(e.target.closest('.rear') ? 0 : 1);
});
addEventListener('keydown', e => {
  if (!want) return;
  if (e.key === 'Escape') { e.preventDefault(); stop(); }
  if (e.key === 'ArrowRight' || e.key === 'PageDown') turnTo(1);
  if (e.key === 'ArrowLeft' || e.key === 'PageUp') turnTo(0);
  if (e.key !== 'Tab') return;                                        // keep Tab inside the book
  const all = [...box.querySelectorAll('a,button')].filter(b => !b.closest('[inert],#flight') && !b.hidden), i = all.indexOf(document.activeElement);
  e.preventDefault(); all[(i + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus({ preventScroll: !small });
});
addEventListener('resize', size);
size();
// open: reading, or on the way there. up: off the table, so the picture of it must be hidden. time + leaf: anything that needs a new frame
return { pose, tick, start, warm, get open() { return want === 1; }, get up() { return time > 0; }, get time() { return time + leaf * 10; } };
}
