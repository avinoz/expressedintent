import { createScene, createTurntable } from './scene.js?v=c12';
import { createSound } from './sound.js?v=c12';
const $ = s => document.querySelector(s), root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)');

// Sample projects. Replace the text and art with real work.
const work = [
  { t: 'Second Rise', k: 'Identity', d: 'A neighbourhood bakery that sells yesterday’s loaves at half price. The mark is a loaf with a slice for each day of the week, and the slices disappear as the shelf empties.' },
  { t: 'Tern Ferries', k: 'Website', d: 'Timetables and tickets for a small bay ferry. The site works as one tide chart: slide along the day and the sailings you can catch rise into view.' },
  { t: 'Lowfog Radio', k: 'Identity and motion', d: 'A night station for people on late shifts. The dial drifts through the evening, and each show has its own knob, colour and sound.' },
  { t: 'Steep Coffee', k: 'Packaging and website', d: 'A coffee roaster at the top of a very long hill. Labels are printed on a slope, so a full shelf of bags draws the street outside.' }];
let turn = null, piece = -1, spin = 0; try { turn = createTurntable(); } catch (e) { console.error(e); }
work.forEach((w, i) => { const b = document.createElement('button'); b.className = 'card'; b.innerHTML = `<canvas aria-hidden="true"></canvas><span><b>${w.t}</b>${w.k}</span>`;
  b.onclick = () => { piece = i; spin = .35; turn?.($('#dArt'), i, spin); $('#dTitle').textContent = w.t; $('#dText').textContent = w.d; $('#detail').showModal(); }; $('#cards').append(b); turn?.(b.querySelector('canvas'), i); });
document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close],a')) d.close(); }));
$('#menuBtn').onclick = () => $('#menu').showModal();

// Route bar
const stops = [['gate', 'Golden Gate', 'Start here'], ['intro', 'Ferry Building', 'Who we are'], ['services', 'Alamo Square', 'What we take on'], ['work', 'Lombard St', 'Work from around town'], ['method', 'Cable cars', 'How a job runs'], ['contact', 'Dolores Park', 'Write to us']];
const tip = $('.tip'); let tipOff = 0;
const label = (i, ms) => { links[i].show(); if (ms) tipOff = setTimeout(() => tip.classList.remove('on'), ms); };
const links = stops.map(([id, n, what]) => { const a = document.createElement('a'); a.href = '#' + id; a.textContent = n; a.setAttribute('aria-label', `${n}: ${what}`); $('.route').append(a);
  const show = a.show = () => { const r = a.getBoundingClientRect(); tip.innerHTML = `<b>${n}</b>${what}`; tip.style.top = r.top + r.height / 2 + 'px'; tip.style.right = innerWidth - $('.route').getBoundingClientRect().left + 10 + 'px'; tip.classList.add('on'); clearTimeout(tipOff); }, hide = () => tip.classList.remove('on');
  a.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') show(); }); a.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') hide(); }); a.addEventListener('focus', () => { if (a.matches(':focus-visible')) show(); }); a.addEventListener('blur', hide);
  a.addEventListener('click', () => { show(); tipOff = setTimeout(hide, 1800); }); return a; }); // touch has no hover, so a tap names the place while you travel
// Slide along the bar to travel. The label names the nearest stop, and letting go settles on it.
{ const bar = $('.route'); let hold = null, slid = false, near = 0;
  const go = y => { const a = links[0].getBoundingClientRect(), z = links[links.length - 1].getBoundingClientRect(), b = Math.min(1, Math.max(0, (y - a.top - a.height / 2) / (z.top - a.top))) * (links.length - 1), i = Math.min(links.length - 2, Math.floor(b)); near = Math.round(b); scrollTo({ top: (at[i] + (at[i + 1] - at[i]) * (b - i)) * max, behavior: 'instant' }); label(near); };
  bar.addEventListener('pointerdown', e => { if (e.button || !e.isPrimary) return; hold = { id: e.pointerId, y: e.clientY }; slid = false; });
  bar.addEventListener('pointermove', e => { if (hold?.id !== e.pointerId) return; if (!slid && Math.abs(e.clientY - hold.y) > 7) { slid = true; bar.setPointerCapture(e.pointerId); bar.classList.add('held'); setView(false); } if (slid) go(e.clientY); });
  const drop = e => { if (hold?.id !== e.pointerId) return; hold = null; if (!slid) return; bar.classList.remove('held'); scrollTo({ top: at[near] * max }); history.replaceState(null, '', links[near].hash); label(near, 1600); setTimeout(() => slid = false); };
  bar.addEventListener('pointerup', drop); bar.addEventListener('pointercancel', drop); bar.addEventListener('dragstart', e => e.preventDefault());
  bar.addEventListener('click', e => { if (slid) { e.preventDefault(); e.stopPropagation(); } }, true); }
let max = 1, at = [];
// Info cards. Each one waits behind a building and rises over the roof as you arrive, then goes back as you leave. They are ordinary page elements lying under the picture, and the scene opens a window wherever nothing stands in front of them.
// el, [starts out, fully out, starts back, gone], the spot it hides at (landmark, x, y, z), how big it may be there, and a tilt
const cards = [['#intro .sign', [.86, .965, 1.05, 1.16], [1, -6, 2.2, -3.6], [7, 3], -5], ['#services .board', [1.84, 1.955, 2.05, 2.18], [3, 2, 3, -6], [7, 5], 5],
  ['#work h2', [2.85, 2.93, 3.05, 3.13], [4, -9, 7.6, -9.8], [3, 2], -6], ...[[-9.3, 5.6, -5.2], [-9, 6, -9.7], [-9.5, 3.1, -.75], [-9.3, 3, -.85]].map((p, i) => [`.card:nth-child(${i + 1})`, [2.86 + i * .018, 2.935 + i * .012, 3.05 + i * .008, 3.12 + i * .012], [4, ...p], [2.6, 2.6], i % 2 ? 8 : -8]),
  ['#method .board', [3.83, 3.955, 4.08, 4.3], [5, -3, 4.6, -6.7], [3.4, 5], -4], ['#contact .sign', [5.45, 5.64, 9, 9.1], [6, -6.5, 2.4, -7], [4, 3.4], 4]].map(([q, t, from, room, tilt]) => ({ el: $(q), t, from, room, tilt, box: null, k: 0 }));
let out = 1; // 0 puts every card away, for "Just the view" and while you meet someone
const soft = (v, a, b) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
function place(u, spot, dt, fov) {
  const aside = world.zoomed || document.body.classList.contains('viewing'); out = calm.matches ? +!aside : out + ((aside ? 0 : 1) - out) * (1 - Math.exp(-dt * 5)); if (out > .999) out = 1;
  const w = innerWidth, h = $('#world').clientHeight, panes = [];
  for (const c of cards) {
    const k = c.k = soft(u, c.t[0], c.t[1]) * (1 - soft(u, c.t[2], c.t[3])) * out, P = k > .002 && spot(...c.from), s = c.el.style;
    if (!P) { if (s.opacity !== '0') { s.opacity = 0; s.pointerEvents = 'none'; s.transform = ''; } continue; }
    if (!c.box) { let x = 0, y = 0, e = c.el; while (e) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } const bw = c.el.offsetWidth, bh = c.el.offsetHeight; c.box = { x: x + bw / 2, y: y + bh / 2, w: bw, h: bh, low: y + bh / 2 > h * .55 };
      const top = y, room = $('.hero').offsetHeight - top - 20, f = c.box.fit = Math.min(1, room / bh); c.box.x = (c.el.matches('.right .board') ? x + bw - bw * f / 2 : x + bw * f / 2); c.box.y = top + bh * f / 2; c.box.ox = x + bw / 2; c.box.oy = y + bh / 2; }
    const b = c.box, unit = h / 2 / (fov * P[3]), small = Math.min(.8 * b.fit, c.room[0] * unit / b.w, c.room[1] * unit / b.h), px = (P[0] + 1) / 2 * w, py = (1 - P[1]) / 2 * h;
    const fast = 1 - (1 - k) ** 2, slow = k * k * (3 - 2 * k), up = b.low ? slow : fast, over = b.low ? fast : slow, z = small + (b.fit - small) * (k * .35 + slow * .65), x = px + (b.x - px) * over, y = py + (b.y - py) * up, r = c.tilt * (1 - k) * Math.PI / 180, cs = Math.cos(r), sn = Math.sin(r), hw = b.w * z / 2, hh = b.h * z / 2;
    const deep = f => 1.00222 - 2.00222 / (P[3] * (4 / P[3]) ** f); // once clear of the roof it steps forward past the building, head first
    s.opacity = 1; s.pointerEvents = k > .85 ? '' : 'none'; s.transform = k === 1 && b.fit === 1 ? '' : `translate(${x - b.ox}px,${y - b.oy}px) rotate(${r}rad) scale(${z})`;
    panes.push({ c: [x / w * 2 - 1, 1 - y / h * 2], x: [hw * cs / w * 2, -hw * sn / h * 2], y: [hh * sn / w * 2, hh * cs / h * 2], s: [b.w * z, b.h * z], z: [deep(soft(k, .66, .98)), deep(soft(k, .5, .86))], on: soft(k, .6, 1) });
  }
  return panes;
}
document.addEventListener('focusin', e => { const i = cards.findIndex(c => c.el.contains(e.target)); if (i >= 0 && cards[i].k < .8 && root.classList.contains('deep')) { setView(false); world?.select(-1); scrollTo({ top: at[stops.findIndex(q => document.getElementById(q[0]).contains(cards[i].el))] * max }); } });
const centre = id => { const e = document.getElementById(id); return e.classList.contains('stop') ? e.offsetTop + (e.offsetHeight - cover()) / 2 : e.offsetTop; };
const cover = () => $('#world').clientHeight || innerHeight; // full screen height, the same whether or not a phone's address bar is showing
function measure() { max = Math.max(1, root.scrollHeight - cover()); at = stops.map(([id], i) => i === stops.length - 1 ? 1 : Math.min(1, centre(id) / max)); knots(); cards.forEach(c => c.box = null); }
// stops are evenly spaced on the bar, so map scroll progress between them
const PLACE = [0, 1, 2, 3, 4, 6], LINGER = .05; // where on the trip each stop lands. The trip slows right down either side of a stop, so there is time to read
let KNOT = [[0, 0], [1, 6]];
function knots() { const hold = Math.min(cover() * .5 / max, (at[2] - at[1]) * .28); KNOT = [[0, 0]]; for (let i = 1; i < 5; i++) KNOT.push([at[i] - hold, PLACE[i] - LINGER], [at[i] + hold, PLACE[i] + LINGER]); KNOT.push([1, 6]); }
// one smooth curve through those, so the trip never changes pace suddenly
const placeAt = v => { const K = KNOT, n = K.length - 1; let i = 0; while (i < n - 1 && v > K[i + 1][0]) i++; const gap = j => K[j + 1][0] - K[j][0] || 1, rise = j => (K[j + 1][1] - K[j][1]) / gap(j), m = j => j < 1 ? rise(0) * .3 : j >= n ? rise(n - 1) * .5 : 2 * rise(j - 1) * rise(j) / (rise(j - 1) + rise(j)), h = gap(i), t = Math.min(1, Math.max(0, (v - K[i][0]) / h)), q = t * t, c = q * t; return K[i][1] * (2 * c - 3 * q + 1) + m(i) * h * (c - 2 * q + t) + K[i + 1][1] * (3 * q - 2 * c) + m(i + 1) * h * (c - q); };
const onBar = v => { let i = 0; while (i < at.length - 2 && v > at[i + 1]) i++; return (i + Math.min(1, Math.max(0, (v - at[i]) / (at[i + 1] - at[i] || 1)))) / (at.length - 1); };
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const id = a.hash.slice(1), i = stops.findIndex(s => s[0] === id); if (i < 0) return;
  e.preventDefault(); setView(false); scrollTo({ top: at[i] * max }); history.replaceState(null, '', a.hash);
  if (a.className === 'skip') { const t = document.getElementById(id); t.tabIndex = -1; t.focus({ preventScroll: true }); } });
addEventListener('resize', measure); addEventListener('load', measure); document.fonts?.ready.then(measure); measure();

// Controls
const panel = $('#settings'), openSet = v => { panel.hidden = !v; $('#setBtn').setAttribute('aria-expanded', v); };
$('#setBtn').onclick = () => openSet(panel.hidden);
addEventListener('pointerdown', e => { if (!panel.hidden && !e.target.closest('#settings,#setBtn')) openSet(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { openSet(false); $('#setBtn').focus(); } });
let todPick = 'auto';
document.querySelectorAll('[data-tod]').forEach(b => b.onclick = () => { todPick = b.dataset.tod; setTimeout(() => say(...{ night: ['owl'], 1: ['owl'], 0: ['bird'] }[todPick] || ['chimes']), 150); document.querySelectorAll('[data-tod]').forEach(q => q.setAttribute('aria-pressed', q === b)); });
function setView(on) { if (!on) world?.recentre(); document.body.classList.toggle('viewing', on); $('#view').setAttribute('aria-pressed', on); $('#view').textContent = on ? 'Show text' : 'Just the view'; }
$('#view').onclick = () => setView(!document.body.classList.contains('viewing'));

// Sound. It starts with the first click, stays off once you switch it off, and pauses when you leave the tab.
let au = null, muted = false; try { muted = localStorage.getItem('sound') === 'off'; } catch {}
const say = (n, ...a) => { if (au?.on) au.S[n](...a); };
async function sound(v) { try { au ??= createSound(); await au.toggle(v); } catch (e) { console.error(e); v = false; } $('#sound').setAttribute('aria-pressed', v); $('#sound').textContent = v ? 'Sound on' : 'Sound off'; }
$('#sound').onclick = () => { const v = !au?.on; muted = !v; try { localStorage.setItem('sound', v ? 'on' : 'off'); } catch {} sound(v); };
addEventListener('click', e => { if (!au && !muted && !e.target.closest('#sound')) sound(true).then(() => say('click')); else if (e.target.closest('a,button')) say('click'); }, true);
let hot = null; addEventListener('pointerover', e => { const b = e.pointerType === 'mouse' ? e.target.closest('a,button') : null; if (b && b !== hot) say('hover'); hot = b; });
document.querySelectorAll('dialog').forEach(d => new MutationObserver(() => { say(d.open ? 'unfold' : 'fold'); au?.hush(d.open); if (d.open && d.id === 'detail') setTimeout(() => say('project', piece), 260); }).observe(d, { attributes: true, attributeFilter: ['open'] }));
document.addEventListener('visibilitychange', () => { if (au?.on) document.hidden ? au.ctx.suspend() : au.ctx.resume(); });

// Frame loop
var world = null; try { world = createScene($('#world')); } catch (e) { console.error(e); }
root.classList.add(world ? 'deep' : 'nogl'); if (world) { cards.forEach(c => { c.el.style.opacity = 0; c.el.style.pointerEvents = 'none'; }); measure(); }
let p = scrollY / max, speed = 0, tod = 0, mx = 0, my = 0, tx = 0, ty = 0, last = 0, clock = 0, light = null;
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; } });
// If frames are slow, try a lower resolution once. Keep it only if it really helps.
const calmScreen = matchMedia('(pointer: coarse)').matches; // phones keep one resolution, since switching it shows as a flash
let sum = 0, seen = 0, before = 0, settled = false;
function tune(gap) {
  if (settled || !world || calmScreen || gap > 200 || document.visibilityState !== 'visible') return;
  if (++seen > 40) sum += gap; if (seen < 130) return;
  const avg = sum / 90; sum = seen = 0;
  if (!before) { if (avg > 24) { before = avg; world.quality(.7); } else settled = true; }
  else { if (avg > before * .85) world.quality(1); settled = true; }
}
function frame(now) {
  tune(now - last);
  const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
  const goal = Math.min(1, Math.max(0, scrollY / max)), e = calm.matches ? 1 : 1 - Math.exp(-dt * 5);
  // follow the scroll like something with weight: it gathers speed and slows down, and never races
  if (calm.matches) p = goal; else { const W = 5.5, x = Math.max(-.16, Math.min(.16, p - goal)), k = (speed + W * x) * dt, f = Math.exp(-W * dt), to = p - x; p = to + (x + k) * f; speed = (speed - W * k) * f; }
  const want = todPick === 'auto' ? Math.min(1, Math.max(0, (placeAt(p) - 4.6) / 1.4)) * .4 : +todPick; tod += (want - tod) * (calm.matches ? 1 : 1 - Math.exp(-dt * 3.5));
  if (!calm.matches) { clock += dt; mx += (tx - mx) * e * .5; my += (ty - my) * e * .5; }
  const lt = tod > .62; if (lt !== light) { light = lt; root.style.setProperty('--ink', lt ? '#fbf4df' : '#40222e'); root.style.setProperty('--ink2', lt ? '#f7bd5a' : '#93303f'); }
  document.body.classList.toggle('past', scrollY > innerHeight * .6 || document.body.classList.contains('viewing'));
  const b = onBar(p); $('#fill').style.transform = `scaleY(${b})`; $('#dot').style.top = b * 100 + '%';
  let cur = 0; at.forEach((q, i) => { if (goal >= q - .03) cur = i; }); links.forEach((a, i) => i === cur ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  au?.update(placeAt(p), tod, dt, $('#detail').open);
  if ($('#detail').open && turn) { if (!calm.matches) spin += dt * .6; turn($('#dArt'), piece, spin); } else world?.draw({ at: placeAt(p), tod, time: clock, mx, my, calm: calm.matches, cards: place });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Pick a figure to zoom in; click away, scroll or press Escape to pull back. In "Just the view", drag to turn.
const ui = 'a,button,dialog,header,.route,.hero-foot,.sign,.board,.card', spot = e => [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2]; let from = 0, drag = null, moved = 0;
addEventListener('click', e => { if (!world || moved > 8 || e.target.closest(ui)) return; const i = world.pick(...spot(e)); world.select(i); from = scrollY; if (i >= 0) { const id = world.who(i); say('whoosh', .1); say('talk', id); setTimeout(() => say('prop', id), 900); } });
addEventListener('scroll', () => { if (world?.zoomed && Math.abs(scrollY - from) > 60) world.select(-1); }, { passive: true });
addEventListener('keydown', e => { if (e.key === 'Escape') world?.select(-1); });
addEventListener('pointerdown', e => { moved = 0; drag = document.body.classList.contains('viewing') && !e.target.closest(ui) ? e.clientX : null; });
addEventListener('pointermove', e => { if (drag !== null) { moved += Math.abs(e.clientX - drag); world?.orbit((drag - e.clientX) * .006); drag = e.clientX; } else if (e.pointerType === 'mouse' && world) document.body.style.cursor = !e.target.closest(ui) && world.pick(...spot(e)) >= 0 ? 'pointer' : ''; });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => drag = null);
$('#world').addEventListener('webglcontextlost', () => { world = null; root.classList.remove('deep'); root.classList.add('nogl'); cards.forEach(c => c.el.removeAttribute('style')); measure(); });
