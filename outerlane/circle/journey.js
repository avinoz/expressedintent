// One continuous trip across town. Everything here is a function of scroll position u (0 to 6), so it plays forwards and backwards.
import { lombPoint, rail } from './toys.js?v=c1';
import { mul, T, RY } from './toys.js?v=c1';
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sm = t => { t = cl(t); return t * t * (3 - 2 * t); };
// Seven landmarks stand on one ring. Each has its own frame: x runs along the ring, z points outwards, to where we watch from.
export const N = 7, RING = 54, STEP = 6.28319 / N, frame = i => mul(RY(i * STEP), T(0, 0, RING)), W = (i, x, y, z) => mul(frame(i), T(x, y, z)).slice(9);
export const turnOf = p => { const a = Math.atan2(p[0], p[2]); return a < -STEP / 2 ? a + 6.28319 : a; }; // angle round the ring
const G = (i, x, z) => W(i, x, .02, z), MID = 24.2; // halfway to the next landmark
function path(pts, fine = 14) { // smooth line with an even-speed lookup
  const P = [], at = (i, k) => { const q = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]]; return q[1].map((_, j) => .5 * (2 * q[1][j] + (q[2][j] - q[0][j]) * k + (2 * q[0][j] - 5 * q[1][j] + 4 * q[2][j] - q[3][j]) * k * k + (3 * q[1][j] - q[0][j] - 3 * q[2][j] + q[3][j]) * k * k * k)); };
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < fine; k++) P.push(at(i, k / fine)); P.push(pts[pts.length - 1]); const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(...P[i].map((v, j) => v - P[i - 1][j])));
  const L = S[S.length - 1], pos = s => { s = cl(s, 0, L); let a = 0, b = S.length - 1; while (b - a > 1) { const m = a + b >> 1; S[m] <= s ? a = m : b = m; } const k = (s - S[a]) / (S[b] - S[a] || 1); return P[a].map((v, j) => v + (P[b][j] - v) * k); };
  return { L, P, pos, get(s) { const a = pos(s - .5), b = pos(s + .5), d = b.map((v, j) => v - a[j]), l = Math.hypot(...d) || 1; return { p: pos(s), h: Math.atan2(d[0], d[2]), pitch: -Math.asin(cl(d[1] / l, -1, 1)), s }; } };
}
// value through time without overshoot
const track = K => u => { const n = K.length - 1; if (u <= K[0][0]) return K[0][1]; if (u >= K[n][0]) return K[n][1]; let i = 0; while (u > K[i + 1][0]) i++; const m = j => { if (j <= 0 || j >= n) return 0; const a = (K[j][1] - K[j - 1][1]) / (K[j][0] - K[j - 1][0]), b = (K[j + 1][1] - K[j][1]) / (K[j + 1][0] - K[j][0]); return a * b <= 0 ? 0 : 2 * a * b / (a + b); }, h = K[i + 1][0] - K[i][0], t = (u - K[i][0]) / h, t2 = t * t, t3 = t2 * t; return K[i][1] * (2 * t3 - 3 * t2 + 1) + m(i) * h * (t3 - 2 * t2 + t) + K[i + 1][1] * (3 * t2 - 2 * t3) + m(i + 1) * h * (t3 - t2); };
// the gull weaves behind, in front and behind again
const fly = path([W(0, 8.6, 11.4, 4.6), W(0, 13.5, 12.2, 5.4), W(0, MID, 13, -5), W(1, -14, 15.4, 4), W(1, -4, 17, 11.5), W(1, 8, 16.6, 11.5), W(1, MID, 14, -5), W(2, -12, 13.6, 7), W(2, 1, 13.4, 12), W(2, 13, 13, 7), W(2, MID, 12.6, -5), W(3, -13, 12.4, 6.5), W(3, -8, 11.6, 8.4), W(3, -2.6, 10.6, 4), W(3, 0, 8.55, -1.9)]);
const walk = path([G(3, -1.6, 9.4), G(3, 2.6, 10.8), G(3, 9, 10.8), G(3, 14, 9), G(3, MID, -1), G(4, -14, 9), G(4, -9, 10.8), G(4, -4.4, 10.4)]);
const lomb = []; for (let i = 0; i <= 16; i++) { const p = lombPoint(Math.min(.9999, i / 16)).p; lomb.push(W(4, p[0], p[1] + .66, p[2])); }
const ramp = x => W(5, x, rail(x) + .04, 4.25), drive = path([...lomb, W(4, -1.6, .1, 7.9), G(4, 2.4, 8.9), G(4, 9, 9.4), G(4, 14, 8.6), G(4, MID, -1), G(5, -19.4, 2.4), W(5, -15.4, .02, 4.25), ramp(-12.9), ramp(-10), ramp(-5), ramp(0), ramp(5), ramp(10.4)], 10);
const near = (P, w) => { let b = 0, bd = 1e9; for (let s = 0; s <= P.L; s += .25) { const q = P.pos(s), d = Math.hypot(q[0] - w[0], q[2] - w[2]); if (d < bd) { bd = d; b = s; } } return b; }, sEnd = near(drive, W(4, -1.6, 0, 7.9)), sx = x => near(drive, ramp(x));
export const SEAT = [-7, 7.8]; // Olive's place on the blanket at Dolores Park
const stroll = path([W(5, 3.5, rail(3.2) + .5, 3), W(5, 3.6, 4.95, 4.4), W(5, 4.3, 4.72, 5.75), W(5, 7, 2.45, 5.75), W(5, 9.7, .1, 5.8), G(5, 12, 7.4), G(5, 15.4, 7), G(5, MID, -1), G(6, -15.5, 7), G(6, -12, 8.4), G(6, SEAT[0] - 1.2, SEAT[1] + .1), G(6, ...SEAT)]);
// the road round town: out in front of each landmark, then in between the houses
const road = []; for (let i = 0; i < N; i++) road.push(G(i, -14, [11, 9, 9, 9, 9, 9, 12.6][i]), G(i, i === 6 ? -3 : 0, [14, 12.4, 12.4, 12.4, 12.6, 11.4, 14.4][i]), G(i, 14, i ? 9 : 11), G(i, MID, i ? -1 : 9)); road.push(road[0]);
export const ribbon = path(road, 20);
export const trails = [walk, drive, stroll]; export const cableX = track([[3.5, -8.4], [4, -2.6], [4.5, 3.2], [4.9, 3.2], [5.4, 8.4]]);
const sFly = track([[.12, 0], [.4, 5], [.7, near(fly, W(0, MID, 0, -5))], [1, near(fly, W(1, 5, 0, 11.5))], [1.28, near(fly, W(1, MID, 0, -5))], [1.6, near(fly, W(2, MID, 0, -5))], [1.86, fly.L]]), sWalk = track([[2.14, 0], [2.3, 5], [2.72, walk.L * .82], [2.96, walk.L]]), sDrive = track([[3.08, 0], [3.5, sEnd], [3.84, sx(-12.9)], [4, sx(-3.4)], [4.46, sx(2.4)], [4.6, sx(9)], [4.72, drive.L]]), sStroll = track([[4.64, 0], [4.76, 10], [5.04, stroll.L * .62], [5.27, stroll.L * .98], [5.32, stroll.L]]);
export const cast = {
  gull: u => u < 4 ? { ...fly.get(sFly(u)), rest: u >= 1.86 } : { p: W(6, 11.5, 10.1, -.2), h: 0, pitch: 0, s: 0, rest: true },
  walker: u => walk.get(sWalk(u)), dog: u => { const s = sWalk(u), q = walk.get(Math.min(walk.L, s + 2.7)), c = Math.cos(q.h), n = Math.sin(q.h); return { ...q, p: [q.p[0] + c * -1.5 + (s + 2.7 > walk.L ? n * (s + 2.7 - walk.L) : 0), q.p[1], q.p[2] + n * 1.5] }; },
  car: u => drive.get(sDrive(u)), picnic: u => { const s = sStroll(u), q = stroll.get(s), k = .5 + .55 * sm((s - 13) / 22); return { ...q, pitch: 0, k, aboard: u < 4.645, sit: sm((u - 5.33) / .12) }; }
};
// camera: [u, what to look at, distance, turn, height, screen shift x, y]. A name means "follow them".
export const SHOTS = [
  [0, W(0, 0, 5.4, 0), 55, 0, .17, .16, -.24], [.12, W(0, 0, 5.4, 0), 55, 0, .17, .16, -.24], [.36, 'gull', 15, -.75, .1, 0, 0], [.62, 'gull', 13, -1.1, .18, 0, .1],
  [.92, W(1, 0, 8, 0), 54, -.03, .13, .28, 0], [1.08, W(1, 0, 8, 0), 53, 0, .13, .28, 0], [1.3, 'gull', 15, -.8, .24, 0, .15], [1.5, 'gull', 12.5, -1.25, .26, 0, .1], [1.7, 'gull', 20, -.95, .22, 0, 0],
  [1.95, W(3, 0, 5, 0), 44, .04, .15, -.34, 0], [2.1, W(3, 0, 5, 0), 43, 0, .15, -.34, 0], [2.32, 'walker', 15, .5, .09, -.1, 0], [2.58, 'walker', 14.5, .85, .1, 0, 0], [2.78, 'walker', 18, -.5, .17, 0, 0],
  [2.96, W(4, -.6, 5, 0), 45, .04, .24, .2, 0], [3.08, W(4, -.6, 5, 0), 44, 0, .24, .2, 0], [3.22, 'car', 9.5, .5, .42, 0, 0], [3.42, 'car', 8.5, .15, .34, 0, 0], [3.6, 'car', 9.5, .8, .32, 0, 0], [3.78, 'car', 12, -.5, .3, .1, 0],
  [3.98, 'duo', 20, .1, .28, .34, .06], [4.36, 'duo', 14.5, .42, .24, .24, .04], [4.56, W(5, 0, 5.4, 0), 38, -.1, .16, 0, 0], [4.7, 'picnic', 15, .3, .1, 0, 0], [4.9, 'picnic', 13.5, .7, .08, 0, 0], [5.14, 'picnic', 16, .1, .1, 0, 0], [5.3, 'picnic', 17, -.1, .14, -.1, 0],
  [5.48, W(6, -3, 2, 8), 22.5, 0, .22, .18, 0], [6, W(6, -3, 2, 8), 22.5, 0, .22, .18, 0]];
export const lookAt = (w, u) => { if (typeof w !== 'string') return w; if (w === 'duo') { const x = cableX(u); return W(5, x - .4, rail(x) + 2, 3); } const a = cast[w](u), k = w === 'picnic' ? a.k : 1; return [a.p[0], a.p[1] + { gull: 0, walker: 3.5, car: 1.2, picnic: 3.4 * k }[w], a.p[2]]; };
export const shrink = (w, u) => w === 'picnic' ? Math.pow(cast.picnic(u).k / 1.05, .75) : 1;
