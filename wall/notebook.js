// The "How we work" notebook. At rest it lies open on the sofa, drawn into the room as a picture (source/notebook.mjs); clicked, it flies up to face you,
// open at the same two pages; there is one page to turn. The paper, and the way it flies, are the magazine's: see book.js. This has the same outside: pose, tick, start, warm, open, up, time.
function makeNotes(calm, done) {
const { W, H, EYE, DEG, N, MID, REST, rx, mul, clamp, mix, ease, el, paper, lay, spots, bounds, quat, slerp, matrix, hovers } = makeAbout.kit;
const $ = id => document.getElementById(id), root = document.documentElement;
const box = $('notes'), flight = box.querySelector('.flight'), sheet = box.querySelector('.sheet'), turn = box.querySelector('.turn'), shut = box.querySelector('.shut'), canvas = $('room');
// where it lies, in room units: its middle, how far it is turned, the size of a page pixel and how thick it is. source/notebook.mjs has the same numbers
const YAW = -14 * DEG, SIZE = .285, THICK = 12, SPOT = [2235, 1880 - THICK * SIZE, 1330];
const LIE = [Math.cos(YAW), Math.sin(YAW), 0, 0, 0, -1, -Math.sin(YAW), Math.cos(YAW), 0];            // columns: across the pages, down them, up
const BEND = MID.map(q => 58 * Math.exp(-q / .15) - 10.5 * Math.sin(Math.PI * Math.min(1, q * 1.02)) - 2 * q);   // lying there the paper swells out of the fold; held up to read, it settles
const TILT = rx(3 * DEG);
const FLAT = [1, 0, 0, 0], FADE = .24;
const END = () => small ? 2.05 : 1.35;
let time = 0, want = 0, leaf = 0, leafTo = 0, small = false;
const at = (a, b) => ease(clamp((time - a) / (b - a)));

const print = (c, more = '') => { const p = sheet.querySelector(c).cloneNode(true); p.innerHTML += more; for (const a of p.querySelectorAll('a,button')) a.tabIndex = -1; return p.outerHTML; };
const go = t => `<button type="button" class="go">${t}</button>`, blank = '<div class="blank"></div>';
const book = el('book note-book ajar', '<div class="ground"></div><div class="body"><i class="board"></i><i class="fore"></i><i class="fore l"></i></div><i class="edge"></i><div class="pencil"></div>');
const left = paper('first', '', print('.front')), page = paper('leaf', print('.pay', go('Turn the page')), print('.one-screen', go('Back a page'))), right = paper('last', print('.qa'));
const under = [1, 2].map(() => paper('fill', blank, '')), over = [1, 2].map(() => paper('fill', '', blank));
book.append(...[left, page, right, ...under, ...over].map(p => p.e)); flight.append(book); hovers(book);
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
  const fly = at(0, 1.3), turned = leaf, near = at(0, 1.3);
  const flat = small ? at(1.05, 2.05) : 0, full = vw / W;             // small screens: the left page grows into the top of the sheet
  const k = mix(mix(s * SIZE, K, fly) * (1 - .1 * Math.sin(Math.PI * turned)), full, flat);
  const x = mix(mix(c.x, -(b.l + b.r) / 2 * K, fly), vw / 2, flat), y = mix(mix(c.y, -(b.t + b.b) / 2 * K, fly), (H * full - vh) / 2, flat);
  flight.style.perspective = mix(mix(s * c.DIST, EYE * K, fly), EYE * full, flat) + 'px';
  flight.style.transform = `translate(${x}px,${y - Math.sin(Math.PI * fly) * vh * .05}px)`;
  book.style.transform = matrix(slerp(slerp(quat(mul(t, LIE)), quat(TILT), fly), FLAT, flat), k, from.map(v => v * (1 - fly)));
  const R = BEND.map((a, i) => mix(a, REST[i], fly) * (1 - flat)), L = R.map(a => 180 - a), swing = i => ease(clamp(turned * 1.25 - .25 * (1 - MID[i])));
  lay(left, L, 1, 0); lay(right, R, -1, 0); lay(page, R.map((a, i) => mix(a, L[i], swing(i))), 0, 0);
  const loose = fly * (1 - ease(leaf)) * (1 - flat);                              // the page you can turn lies a touch askew, so the next one shows behind it
  page.e.style.transform = `translateZ(${loose * 6}px) rotateZ(${loose * .8}deg)`;
  under.forEach((p, i) => lay(p, R, -2 - i, (i + 1) * 2)); over.forEach((p, i) => lay(p, L, 2 + i, (i + 1) * 2));
  book.style.setProperty('--bend', (1 - flat).toFixed(3));
  // the near edge of the paper, cut to the curve of the page above it; and the cover, always under the lowest part of the page
  let ex = 0, ez = 0, low = 0;
  const curve = [[0, 0]];
  R.forEach((a, i) => { ex += WIDE[i] * Math.cos(a * DEG); ez += WIDE[i] * Math.sin(a * DEG); low = Math.min(low, ez); curve.push([ex, ez]); });
  const deep = mix(THICK, 8, fly) - low, pt = ([x, z], e) => `${(600 + e * x).toFixed(1)}px ${(120 - z).toFixed(1)}px`;
  edge.style.clipPath = `polygon(${[...curve.slice(1).reverse().map(c => pt(c, -1)), ...curve.map(c => pt(c, 1))].join()},${pt([ex, -deep], 1)},${pt([ex, -deep], -1)})`;
  edge.style.opacity = 1 - at(.8, 1.3);
  body.style.transform = `translateZ(${low}px) scale3d(${1 - .03 * flat},${1 - .03 * flat},${mix(1, .75, fly)})`;
  body.classList.toggle('flat', flat > 0);
  const soft = 1 - fly;                                              // it starts as soft and as shaded as its picture in the room, and fades in over that
  flight.style.filter = soft > .01 ? `blur(${(soft * .6).toFixed(2)}px) brightness(${(1 - soft * .16).toFixed(3)})` : '';
  flight.style.opacity = clamp(time / FADE);
  const roll = at(0, .6);                                            // the pencil slips off the page as it lifts
  pencil.style.transform = `translate3d(${mix(-545, -760, roll)}px,${mix(260, 470, roll)}px,${mix(92, 74, roll)}px) rotate(${mix(11, 34, roll)}deg)`;
  pencil.style.opacity = 1 - at(.3, .6);
  ground.style.opacity = at(.1, 1) * (1 - flat);
  canvas.style.filter = near > .01 ? `blur(${(near * 7).toFixed(1)}px)` : '';
  canvas.style.transform = near > .01 ? `scale(${1 + near * .04})` : '';
  return { ...spot, zoom: 1 + near * 1.3 };
}

function reach() {
  const settled = time >= END() && want === 1;
  box.classList.toggle('sheeted', small && settled); box.classList.toggle('settled', settled);
  sheet.inert = turn.inert = !settled; turn.hidden = small;
  turn.textContent = leafTo ? 'Back a page' : 'Turn the page';
}
function size() {
  const was = small, vw = innerWidth;
  small = vw < 900 || innerHeight < 520;
  box.classList.toggle('small', small);
  // the printed first page is the sheet's own, scaled up to the paper, so one can take over from the other; its drawing fills whole lines, and fits the page
  box.style.setProperty('--k', W / vw); box.style.setProperty('--vw', vw + 'px');
  box.style.setProperty('--pic', 36 * Math.min(12, Math.floor((vw * H / W - 180) / 36)) + 'px');
  if (small) leaf = leafTo = 0;
  if (was !== small && want) time = END();
  reach();
}
function turnTo(n) {
  if (small || !want || time < END() || leafTo === n) return;
  leafTo = n; if (calm) leaf = n;
  reach();
}
function start() {
  if (want) return;
  want = 1; leaf = leafTo = 0; sheet.scrollTop = 0;
  root.classList.add('reading'); box.classList.add('up'); size();
  if (calm) { time = END(); reach(); }
  shut.focus({ preventScroll: true });
}
function stop() {
  if (!want) return;
  if (small && sheet.scrollTop) sheet.scrollTo({ top: 0, behavior: 'instant' });
  want = leafTo = 0; reach();
  if (calm) { time = .001; leaf = 0; }
}
function tick(dt) {
  dt /= 1000;
  if (leaf !== leafTo) leaf = leafTo > leaf ? Math.min(1, leaf + dt / .95) : Math.max(0, leaf - dt / (want ? .95 : .6));
  if (want && time < END()) { time = Math.min(END(), time + dt); if (time === END()) reach(); }
  if (want || time <= 0) return;
  time = Math.max(0, time - dt * 1.4);
  if (!time) { root.classList.remove('reading'); box.classList.remove('up'); canvas.style.filter = canvas.style.transform = ''; done(); }
}

const link = sheet.querySelector('.btn'), twins = book.querySelectorAll('.btn');          // keyboard focus lands on the real link; show it on the printed one
for (const e of ['focus', 'blur']) link.addEventListener(e, () => { for (const t of twins) t.classList.toggle('lit', e === 'focus' && link.matches(':focus-visible')); });
link.addEventListener('focus', () => turnTo(1));                     // it is on the second spread
for (const e of ['focus', 'blur']) turn.addEventListener(e, () => { for (const t of book.querySelectorAll('.go')) t.classList.toggle('lit', e === 'focus' && turn.matches(':focus-visible')); });
turn.addEventListener('click', () => turnTo(1 - leafTo));
shut.addEventListener('click', stop);
box.addEventListener('click', e => {
  if (e.target.closest('a,.shut,.sheet,.turn')) return;
  if (!e.target.closest('.book')) stop();
  else if (e.target.closest('.leaf')) turnTo(e.target.closest('.rear') ? 0 : 1);
});
addEventListener('keydown', e => {
  if (!want) return;
  if (e.key === 'Escape') { e.preventDefault(); stop(); }
  if (e.key === 'ArrowRight' || e.key === 'PageDown') turnTo(1);
  if (e.key === 'ArrowLeft' || e.key === 'PageUp') turnTo(0);
  if (e.key !== 'Tab') return;                                        // keep Tab inside the notebook
  e.preventDefault();
  const all = sheet.inert ? [shut] : small ? [link, shut] : [turn, link, shut], i = all.indexOf(document.activeElement);
  all[(i + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus({ preventScroll: !small });
});
addEventListener('resize', size);
size();
return { pose, tick, start, warm() {}, get open() { return want === 1; }, get up() { return time > 0; }, get away() { return time >= FADE; }, get time() { return time + leaf * 10; } };
}
