// The "How we work" notebook. At rest it lies open on the sofa, drawn into the room as a picture (source/notebook.mjs); clicked, it flies up to face you and
// turns its first page. The paper, and the way it flies, are the magazine's: see book.js. This has the same outside: pose, tick, start, warm, open, up, time.
function makeNotes(calm, done) {
const { W, H, EYE, DEG, N, MID, REST, rx, mul, clamp, mix, ease, el, paper, lay, spots, bounds, quat, slerp, matrix, hovers } = makeAbout.kit;
const $ = id => document.getElementById(id), root = document.documentElement;
const box = $('notes'), flight = box.querySelector('.flight'), sheet = box.querySelector('.sheet'), shut = box.querySelector('.shut'), canvas = $('room');
// where it lies, in room units: its middle, how far it is turned, the size of a page pixel and how thick it is. source/notebook.mjs has the same numbers
const YAW = -14 * DEG, SIZE = .285, THICK = 12, SPOT = [2235, 1880 - THICK * SIZE, 1330];
const LIE = [Math.cos(YAW), Math.sin(YAW), 0, 0, 0, -1, -Math.sin(YAW), Math.cos(YAW), 0];            // columns: across the pages, down them, up
const BEND = MID.map(q => 58 * Math.exp(-q / .15) - 10.5 * Math.sin(Math.PI * Math.min(1, q * 1.02)) - 2 * q);   // lying there the paper swells out of the fold; held up to read, it settles
const TILT = rx(3 * DEG);
const END = 2, FADE = .24;
let time = 0, want = 0, small = false;
const at = (a, b) => ease(clamp((time - a) / (b - a)));

const print = c => { const p = sheet.querySelector(c).cloneNode(true); for (const a of p.querySelectorAll('a')) a.tabIndex = -1; return p.outerHTML; };
const doodle = $('doodle').innerHTML, blank = '<div class="blank"></div>';
const book = el('book note-book ajar', '<div class="ground"></div><div class="body"><i class="board"></i><i class="fore"></i><i class="fore l"></i></div><i class="edge"></i><div class="pencil"></div>');
const left = paper('first', '', `<div class="nb">${doodle}</div>`), leaf = paper('leaf', '<div class="nb front"><p>How <br>we work</p></div>', print('.pay')), right = paper('last', print('.one-screen'));
const under = [1, 2].map(() => paper('fill', blank, '')), over = [1, 2].map(() => paper('fill', '', blank));
book.append(...[left, leaf, right, ...under, ...over].map(p => p.e)); flight.append(book); hovers(book);
const ground = book.querySelector('.ground'), body = book.querySelector('.body'), pencil = book.querySelector('.pencil'), edge = book.querySelector('.edge');
const WIDE = MID.map((m, i) => 2 * (m * W - MID.slice(0, i).reduce((x, n, j, a) => 2 * n * W - x, 0)));       // each strip's width, back from its middle
ground.style.cssText = 'left:-586px;width:1172px';
box.setAttribute('role', 'dialog'); box.ariaModal = 'true'; box.ariaLabel = 'How we work';

function pose(c) {
  const { turn: t, s, vw, vh } = c, o = [SPOT[0] - c.CX, SPOT[1] - c.CY, SPOT[2]];
  const from = [0, 1, 2].map(i => s * (t[i * 3] * o[0] + t[i * 3 + 1] * o[1] + t[i * 3 + 2] * o[2])), n = s * c.DIST / (s * c.DIST - from[2]);
  const spot = { x: c.x + from[0] * n, y: c.y + from[1] * n };
  if (time <= 0) return { ...spot, zoom: 1 };
  const b = bounds(spots(TILT)), mx = small ? 18 : 48, K = Math.min((vw - 2 * mx) / (b.r - b.l), (vh - 2 * 46) / (b.b - b.t), 1.5);
  const fly = at(0, 1.3), turned = at(.95, 1.9), near = at(0, 1.7);
  const k = mix(s * SIZE, K, fly) * (1 - .1 * Math.sin(Math.PI * turned)), x = mix(c.x, -(b.l + b.r) / 2 * K, fly), y = mix(c.y, -(b.t + b.b) / 2 * K, fly);
  flight.style.perspective = mix(s * c.DIST, EYE * K, fly) + 'px';
  flight.style.transform = `translate(${x}px,${y - Math.sin(Math.PI * fly) * vh * .05}px)`;
  book.style.transform = matrix(slerp(quat(mul(t, LIE)), quat(TILT), fly), k, from.map(v => v * (1 - fly)));
  const R = BEND.map((a, i) => mix(a, REST[i], fly)), L = R.map(a => 180 - a), swing = i => ease(clamp(turned * 1.25 - .25 * (1 - MID[i])));
  lay(left, L, 1, 0); lay(right, R, -1, 0); lay(leaf, R.map((a, i) => mix(a, L[i], swing(i))), 0, 0);
  under.forEach((p, i) => lay(p, R, -2 - i, (i + 1) * 2)); over.forEach((p, i) => lay(p, L, 2 + i, (i + 1) * 2));
  book.style.setProperty('--bend', 1);
  // the near edge of the paper, cut to the curve of the page above it; and the cover, always under the lowest part of the page
  let ex = 0, ez = 0, low = 0;
  const curve = [[0, 0]];
  R.forEach((a, i) => { ex += WIDE[i] * Math.cos(a * DEG); ez += WIDE[i] * Math.sin(a * DEG); low = Math.min(low, ez); curve.push([ex, ez]); });
  const deep = mix(THICK, 8, fly) - low, pt = ([x, z], e) => `${(600 + e * x).toFixed(1)}px ${(120 - z).toFixed(1)}px`;
  edge.style.clipPath = `polygon(${[...curve.slice(1).reverse().map(c => pt(c, -1)), ...curve.map(c => pt(c, 1))].join()},${pt([ex, -deep], 1)},${pt([ex, -deep], -1)})`;
  edge.style.opacity = 1 - at(.8, 1.3);
  body.style.transform = `translateZ(${low}px) scaleZ(${mix(1, .75, fly)})`;
  const soft = 1 - fly;                                              // it starts as soft and as shaded as its picture in the room, and fades in over that
  flight.style.filter = soft > .01 ? `blur(${(soft * .6).toFixed(2)}px) brightness(${(1 - soft * .16).toFixed(3)})` : '';
  flight.style.opacity = clamp(time / FADE);
  const roll = at(0, .6);                                            // the pencil slips off the page as it lifts
  pencil.style.transform = `translate3d(${mix(-545, -760, roll)}px,${mix(260, 470, roll)}px,${mix(92, 74, roll)}px) rotate(${mix(11, 34, roll)}deg)`;
  pencil.style.opacity = 1 - at(.3, .6);
  ground.style.opacity = at(.1, 1);
  canvas.style.filter = near > .01 ? `blur(${(near * 7).toFixed(1)}px)` : '';
  canvas.style.transform = near > .01 ? `scale(${1 + near * .04})` : '';
  return { ...spot, zoom: 1 + near * 1.3 };
}

function reach() {
  const settled = time >= END && want === 1;
  box.classList.toggle('sheeted', small && settled); box.classList.toggle('settled', settled);
  sheet.inert = !settled;
}
function size() { small = innerWidth < 900 || innerHeight < 520; box.classList.toggle('small', small); reach(); }
function start() {
  if (want) return;
  want = 1; sheet.scrollTop = 0;
  root.classList.add('reading'); box.classList.add('up'); size();
  if (calm) { time = END; reach(); }
  shut.focus({ preventScroll: true });
}
function stop() {
  if (!want) return;
  want = 0; reach();
  if (calm) time = .001;
}
function tick(dt) {
  dt /= 1000;
  if (want && time < END) { time = Math.min(END, time + dt); if (time === END) reach(); }
  if (want || time <= 0) return;
  time = Math.max(0, time - dt * 1.4);
  if (!time) { root.classList.remove('reading'); box.classList.remove('up'); canvas.style.filter = canvas.style.transform = ''; done(); }
}

const link = sheet.querySelector('.btn'), twin = book.querySelector('.btn');          // keyboard focus lands on the real link; show it on the printed one
for (const e of ['focus', 'blur']) link.addEventListener(e, () => twin.classList.toggle('lit', e === 'focus' && link.matches(':focus-visible')));
shut.addEventListener('click', stop);
box.addEventListener('click', e => { if (!e.target.closest('a,.shut,.sheet,.book')) stop(); });
addEventListener('keydown', e => {
  if (!want) return;
  if (e.key === 'Escape') { e.preventDefault(); stop(); }
  if (e.key !== 'Tab') return;                                        // keep Tab inside the notebook
  e.preventDefault();
  (document.activeElement === shut && !sheet.inert ? link : shut).focus({ preventScroll: !small });
});
addEventListener('resize', size);
size();
return { pose, tick, start, warm() {}, get open() { return want === 1; }, get up() { return time > 0; }, get away() { return time >= FADE; }, get time() { return time; } };
}
