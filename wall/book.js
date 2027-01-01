// The "About us" book. At rest it lies exactly where the red book is in the picture; opened, it flies up, its cover swings open and it stays at a slight
// angle. room.js calls pose() with its camera on every frame, and gets back how far to close in on the table.
function makeAbout(calm, done) {
const $ = id => document.getElementById(id), root = document.documentElement;
const box = $('about'), flight = $('flight'), sheet = box.querySelector('.sheet'), shut = $('shut'), canvas = $('room');
const W = 600, H = 790;                                              // a page, in its own pixels
// the red book on the stack, in room units (stack() in source/room.py): the middle of its spine edge, on top, and how it is turned
const STACK = (() => {
  const c = Math.cos(.28), s = Math.sin(.28), dx = -12, half = 205 * .75 * 1.18 / 2;
  return { x: 1210 + c * dx + s * half, y: 2200 - 13 - .406 / .00125 - .5 - 42 * 1.35 - 36 * 1.18, z: 1300 - s * dx + c * half,
    size: 2 * half / W, thick: 36 * 1.18 / (2 * half / W), turn: [-s, c, 0, 0, 0, -1, -c, -s, 0] };   // columns: away from you, along the spine, up
})();
const rx = a => [1, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a)], rz = a => [Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a), 0, 0, 0, 1];
const mul = (a, b) => [0, 1, 2].flatMap(i => [0, 1, 2].map(j => a[i * 3] * b[j] + a[i * 3 + 1] * b[j + 3] + a[i * 3 + 2] * b[j + 6]));
const DEG = Math.PI / 180, TILT = mul(rx(17 * DEG), rz(-5 * DEG)), LIFT = 18, EYE = 2200;    // the angle it is read at, how far the left page stays up
const clamp = v => Math.min(1, Math.max(0, v)), mix = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2;
let time = 0, want = 0, leaf = 0, leafTo = 0, small = false, cam = null;
const at = (a, b) => ease(clamp((time - a) / (b - a)));
const END = () => small ? 2.7 : 2.1;

/* the book itself: a cover with the photo inside, one leaf that turns, and the last page */
const el = (cls, html = '') => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; return e; };
const copy = c => sheet.querySelector(c).outerHTML;
const mark = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5" fill="none" stroke="currentColor" stroke-width="1.4"/><rect x="7" y="7" width="10" height="10" fill="currentColor"/></svg>';
const book = el('book', `<div class="block"><i class="back"></i><i class="foot"></i><i class="head"></i><i class="fore"></i><i class="spine"><b>About us</b></i></div>
  <div class="page under">${copy('.end')}</div>
  <div class="hinge leaf"><div class="page front">${copy('.opener')}<p class="folio"><span>Expressed Intent</span><button type="button" class="next">Turn the page</button></p></div>
    <div class="page rear">${copy('.how')}<p class="folio"><button type="button" class="prev">Back a page</button><span>Expressed Intent</span></p></div></div>
  <div class="hinge cover"><div class="page front"><p class="title" aria-hidden="true"><span>About<br>us</span>${mark}</p></div><div class="page rear">${copy('.photo')}</div></div>`);
const q = c => book.querySelector(c), cover = q('.cover'), sheetLeaf = q('.leaf'), block = q('.block'), title = q('.title'), back = q('.back');
flight.append(book);
block.style.setProperty('--t', STACK.thick + 'px');
box.setAttribute('role', 'dialog'); box.ariaModal = 'true'; box.ariaLabel = 'About us';

/* ---------- where it goes ---------- */
// every position below is for a 2200 px eye distance; scaling that distance with the book keeps its shape the same on any screen
const spots = (m, left) => {                                          // where the corners land on screen
  const a = left * DEG, pts = [[0, -H / 2, 0], [0, H / 2, 0], [W, -H / 2, 0], [W, H / 2, 0], [-W * Math.cos(a), -H / 2, W * Math.sin(a)], [-W * Math.cos(a), H / 2, W * Math.sin(a)]];
  return pts.map(p => { const v = [0, 1, 2].map(i => m[i * 3] * p[0] + m[i * 3 + 1] * p[1] + m[i * 3 + 2] * p[2]), n = EYE / (EYE - v[2]); return [v[0] * n, v[1] * n]; });
};
const bounds = p => { const x = p.map(a => a[0]), y = p.map(a => a[1]); return { l: Math.min(...x), r: Math.max(...x), t: Math.min(...y), b: Math.max(...y) }; };
function rest(vw, vh) {                                               // the reading pose: as large as fits
  const p = spots(TILT, LIFT), b = bounds(small ? p.slice(0, 4) : p), mx = small ? 28 : 36, my = small ? 90 : 26;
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
  if (flat) {                                                         // small screens: the photo page grows into the top of the sheet
    const full = vw / W, top = sheet.querySelector('.photo').offsetHeight, over = (top - H * full) * .78;
    turned = slerp(turned, FLAT, flat); k = mix(k, full, flat); x = mix(x, vw / 2, flat); y = mix(y, over + H * full / 2 - vh / 2, flat); eye = mix(eye, EYE * full, flat);
  }
  flight.style.perspective = eye + 'px';
  flight.style.transform = `translate(${x}px,${y - rise}px)`;
  book.style.transform = matrix(turned, k, p);
  const left = mix(180 - LIFT, 180, flat), wing = open * left, over = Math.min(ease(leaf) * (left - .6), wing);
  cover.style.transform = `translateZ(${mix(3, 0, open)}px) rotateY(${-wing}deg)`;
  sheetLeaf.style.transform = `translateZ(${mix(1.5, 3, clamp(over / left))}px) rotateY(${-over}deg)`;
  sheetLeaf.style.setProperty('--shade', Math.sin(Math.PI * clamp(over / left)) * .3);
  cover.style.setProperty('--shade', Math.sin(Math.PI * open) * .25);
  block.style.transform = `scaleZ(${mix(1, .55, spin)})`;             // a thinner book once it is the size of the screen
  title.style.opacity = at(0, .6); back.style.setProperty('--fall', at(.1, 1));
  canvas.style.filter = near > .01 ? `blur(${(near * 7).toFixed(1)}px)` : '';
  canvas.style.transform = near > .01 ? `scale(${1 + near * .04})` : '';
  return { ...spot, zoom: 1 + near * 1.3 };
}

/* ---------- opening, turning, closing ---------- */
function reach() {                                                    // what can be reached and read right now
  const settled = time >= END() && want === 1, turned = leafTo === 1;
  q('.under').inert = !settled || !turned || small; q('.leaf .rear').inert = !settled || !turned || small;
  q('.leaf .front').inert = !settled || turned || small; q('.cover .rear').inert = turned || small; q('.cover .front').inert = true;
  sheet.inert = !small || !settled;
  box.classList.toggle('sheeted', small && settled); box.classList.toggle('settled', settled);
}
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
  root.classList.add('reading'); size();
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
  const held = q('.leaf').contains(document.activeElement);
  leafTo = n; if (calm) leaf = n;
  reach();
  if (held) q(n ? '.prev' : '.next').focus({ preventScroll: true });
}
function tick(dt) {
  dt /= 1000;
  if (leaf !== leafTo) leaf = leafTo > leaf ? Math.min(1, leaf + dt / .95) : Math.max(0, leaf - dt / (want ? .95 : .6));
  if (want && time < END()) { time = Math.min(END(), time + dt); if (time === END()) reach(); }
  if (!want && time > 0) {
    time = Math.max(0, time - dt * 1.4);
    if (!time) { root.classList.remove('reading'); canvas.style.filter = canvas.style.transform = ''; done(); }
  }
}
let warmed = false;
function warm() {                                                     // fetch the photo before it is needed
  if (warmed) return;
  warmed = true;
  for (const i of box.querySelectorAll('.photo')) i.loading = 'eager';
}

shut.addEventListener('click', stop);
box.addEventListener('click', e => {
  if (e.target.closest('a,#shut')) return;
  if (e.target.closest('.sheet')) return;
  if (!e.target.closest('.book')) { stop(); return; }
  if (String(getSelection())) return;                                 // selecting words isn't turning the page
  if (e.target.closest('.leaf .front,.next')) turnTo(1);
  else if (e.target.closest('.leaf .rear,.prev')) turnTo(0);
});
addEventListener('keydown', e => {
  if (!want) return;
  if (e.key === 'Escape') { e.preventDefault(); stop(); }
  if (e.key === 'ArrowRight' || e.key === 'PageDown') turnTo(1);
  if (e.key === 'ArrowLeft' || e.key === 'PageUp') turnTo(0);
  if (e.key !== 'Tab') return;                                        // keep Tab inside the book
  const all = [...box.querySelectorAll('a,button')].filter(b => !b.closest('[inert]')), i = all.indexOf(document.activeElement);
  e.preventDefault(); all[(i + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus({ preventScroll: !small });
});
addEventListener('resize', size);
size();
// open: reading, or on the way there. up: off the table, so the picture of it must be hidden. time + leaf: anything that needs a new frame
return { pose, tick, start, warm, get open() { return want === 1; }, get up() { return time > 0; }, get time() { return time + leaf * 10; } };
}
