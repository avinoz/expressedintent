// One continuous trip across town. Everything here is a function of scroll position u (0 to 7), so it plays forwards and backwards.
import { lombPoint, rail } from './toys.js?v=2';
export const GAP = 62; const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sm = t => { t = cl(t); return t * t * (3 - 2 * t); };
export const groundY = (x, z) => { const r = Math.hypot(x - cl(Math.round(x / GAP), 0, 7) * GAP, z); return -.34 * sm((r - 14.1) / 1.5); };
const G = (i, x, z) => [i * GAP + x, groundY(i * GAP + x, z), z];
function path(pts, fine = 14) { // smooth line with an even-speed lookup
  const P = [], at = (i, k) => { const q = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]]; return q[1].map((_, j) => .5 * (2 * q[1][j] + (q[2][j] - q[0][j]) * k + (2 * q[0][j] - 5 * q[1][j] + 4 * q[2][j] - q[3][j]) * k * k + (3 * q[1][j] - q[0][j] - 3 * q[2][j] + q[3][j]) * k * k * k)); };
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < fine; k++) P.push(at(i, k / fine)); P.push(pts[pts.length - 1]); const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(...P[i].map((v, j) => v - P[i - 1][j])));
  const L = S[S.length - 1], pos = s => { s = cl(s, 0, L); let a = 0, b = S.length - 1; while (b - a > 1) { const m = a + b >> 1; S[m] <= s ? a = m : b = m; } const k = (s - S[a]) / (S[b] - S[a] || 1); return P[a].map((v, j) => v + (P[b][j] - v) * k); };
  return { L, P, pos, get(s) { const a = pos(s - .5), b = pos(s + .5), d = b.map((v, j) => v - a[j]), l = Math.hypot(...d) || 1; return { p: pos(s), h: Math.atan2(d[0], d[2]), pitch: -Math.asin(cl(d[1] / l, -1, 1)), s }; } };
}
// value through time without overshoot
const track = K => u => { const n = K.length - 1; if (u <= K[0][0]) return K[0][1]; if (u >= K[n][0]) return K[n][1]; let i = 0; while (u > K[i + 1][0]) i++; const m = j => { if (j <= 0 || j >= n) return 0; const a = (K[j][1] - K[j - 1][1]) / (K[j][0] - K[j - 1][0]), b = (K[j + 1][1] - K[j][1]) / (K[j + 1][0] - K[j][0]); return a * b <= 0 ? 0 : 2 * a * b / (a + b); }, h = K[i + 1][0] - K[i][0], t = (u - K[i][0]) / h, t2 = t * t, t3 = t2 * t; return K[i][1] * (2 * t3 - 3 * t2 + 1) + m(i) * h * (t3 - 2 * t2 + t) + K[i + 1][1] * (3 * t2 - 2 * t3) + m(i + 1) * h * (t3 - t2); };
const A = 2 * GAP, B = 3 * GAP, C = 4 * GAP, D = 5 * GAP, DT = 6 * GAP, E = 7 * GAP;
const fly = path([[8.6, 11.4, 4.6], [13, 12.2, 6.4], [30, 13.6, 9.4], [48, 14.6, 10], [62, 15, 9.6], [80, 14, 9.4], [100, 12.4, 9.8], [113, 11.6, 8.4], [121, 10.6, 4], [A, 8.55, -1.9]]);
const fly2 = path([[D + 11.5, 10.1, -.2], [D + 14, 12, 3], [D + 26, 14.4, 9], [D + 44, 14.6, 11], [DT, 14.4, 11.6], [DT + 20, 14.4, 10.6], [E - 27, 13.4, 9.6], [E - 12, 11, 8], [E - 7.4, 7.6, 2.6], [E - 6, 6.0, -1]]);
const walk = path([G(2, -1.6, 9.4), G(2, 2.6, 10.8), G(2, 9.6, 10.6), G(2, 14.6, 9.8), G(2, 24, 8.4), G(2, 38, 8.2), G(2, 47.2, 9.6), G(2, 53, 10.6), G(2, 57.6, 10.4)]);
const lomb = []; for (let i = 0; i <= 16; i++) { const p = lombPoint(Math.min(.9999, i / 16)).p; lomb.push([B + p[0], p[1] + .66, p[2]]); }
const ramp = x => [C + x, rail(x) + .04, 4.25], drive = path([...lomb, [B - 1.6, .1, 7.9], G(3, 2.4, 8.7), G(3, 9.4, 8.6), G(3, 15, 7.8), G(3, 28, 6.4), G(3, 41, 5), [C - 15.4, -.2, 4.3], ramp(-12.9), ramp(-10), ramp(-5), ramp(0), ramp(5), ramp(10.4)], 10);
const near = (P, x) => { let b = 0, bd = 1e9; for (let s = 0; s <= P.L; s += .25) { const q = P.pos(s), d = Math.abs(q[0] - x) + (x < C - 20 ? Math.abs(q[2] - 7.9) : 0); if (d < bd) { bd = d; b = s; } } return b; }, sEnd = near(drive, B - 1.6), sx = x => near(drive, C + x);
export const SEAT = [-7, 7.8]; // Olive's place on the blanket at Dolores Park
const stroll = path([[C + 3.5, rail(3.2) + .5, 3], [C + 3.6, 4.95, 4.4], [C + 4.3, 4.72, 5.75], [C + 7, 2.45, 5.75], [C + 9.7, .1, 5.8], [C + 11.4, 0, 7.6], G(4, 15, 9.2), G(4, 28, 10), G(4, 41, 9.6), G(5, -12, 8.6), G(5, SEAT[0] - 1.2, SEAT[1] + .1), G(5, ...SEAT)]);
export const trails = [walk, drive, stroll]; export const cableX = track([[3.5, -8.4], [4, -2.6], [4.5, 3.2], [4.9, 3.2], [5.4, 8.4]]);
const sFly = track([[.12, 0], [.4, 4], [1, fly.L * .5], [1.6, fly.L * .92], [1.86, fly.L]]), sFly2 = track([[6.12, 0], [6.24, 4], [6.6, fly2.L * .55], [6.95, fly2.L]]), sWalk = track([[2.14, 0], [2.3, 5], [2.72, walk.L * .82], [2.96, walk.L]]), sDrive = track([[3.08, 0], [3.5, sEnd], [3.84, sx(-12.9)], [4, sx(-3.4)], [4.46, sx(2.4)], [4.6, sx(9)], [4.72, drive.L]]), sStroll = track([[4.64, 0], [4.76, 10], [5.04, stroll.L * .62], [5.27, stroll.L * .98], [5.32, stroll.L]]);
export const cast = {
  gull: u => u < 4 ? { ...fly.get(sFly(u)), rest: u >= 1.86 } : { ...fly2.get(sFly2(u)), rest: u <= 6.12 || u >= 6.95 },
  walker: u => walk.get(sWalk(u)), dog: u => { const s = sWalk(u), q = walk.get(Math.min(walk.L, s + 2.7)), c = Math.cos(q.h), n = Math.sin(q.h); return { ...q, p: [q.p[0] + c * -1.5 + (s + 2.7 > walk.L ? n * (s + 2.7 - walk.L) : 0), q.p[1], q.p[2] + n * 1.5] }; },
  car: u => drive.get(sDrive(u)), picnic: u => { const s = sStroll(u), q = stroll.get(s), k = .5 + .55 * sm((s - 13) / 22); return { ...q, pitch: 0, k, aboard: u < 4.645, sit: sm((u - 5.33) / .12) }; }
};
// camera: [u, what to look at, distance, turn, height, screen shift x, y]. A name means "follow them".
export const SHOTS = [
  [0, [0, 5.4, 0], 55, 0, .17, .16, -.24], [.12, [0, 5.4, 0], 55, 0, .17, .16, -.24], [.38, 'gull', 15, -.75, .1, 0, 0], [.7, 'gull', 12, -1.2, .2, 0, .1], [1.05, 'gull', 15, -.8, .24, 0, .15], [1.45, 'gull', 12.5, -1.25, .26, 0, .1], [1.7, 'gull', 20, -.95, .22, 0, 0],
  [1.95, [A, 5, 0], 44, -.04, .15, .28, 0], [2.1, [A, 5, 0], 43, 0, .15, .28, 0], [2.32, 'walker', 15, .5, .09, -.1, 0], [2.58, 'walker', 14.5, .85, .1, 0, 0], [2.78, 'walker', 18, -.5, .17, 0, 0],
  [2.96, [B - .6, 5, 0], 45, .04, .24, -.36, 0], [3.08, [B - .6, 5, 0], 44, 0, .24, -.36, 0], [3.22, 'car', 9.5, .5, .42, 0, 0], [3.42, 'car', 8.5, .15, .34, 0, 0], [3.6, 'car', 9.5, .8, .32, 0, 0], [3.78, 'car', 12, -.5, .3, .1, 0],
  [3.98, 'duo', 19, .1, .3, .24, .06], [4.36, 'duo', 14.5, .42, .24, .24, .04], [4.56, [C, 5.4, 0], 38, -.1, .16, 0, 0], [4.7, 'picnic', 15, .3, .1, 0, 0], [4.9, 'picnic', 13.5, .7, .08, 0, 0], [5.14, 'picnic', 16, .1, .1, 0, 0], [5.3, 'picnic', 17, -.1, .14, -.1, 0], [5.48, [D - 3, 1.9, 8], 24, .02, .25, 0, 0], [5.72, [D - 3, 2, 8], 21.5, 0, .22, 0, 0],
  [5.97, [D, 6.2, 0], 48, -.03, .17, .28, 0], [6.12, [D, 6.2, 0], 47, 0, .17, .28, 0], [6.36, 'gull', 13, -.9, .14, 0, 0], [6.6, 'gull', 19, -.7, .2, 0, 0], [6.8, 'gull', 17, -.8, .18, 0, 0], [7, [E, 7.6, 0], 54, 0, .13, .28, 0]];
export const lookAt = (w, u) => { if (typeof w !== 'string') return w; if (w === 'duo') { const x = cableX(u); return [C + x - .4, rail(x) + 2, 3]; } const a = cast[w](u), k = w === 'picnic' ? a.k : 1; return [a.p[0], a.p[1] + { gull: 0, walker: 3.5, car: 1.2, picnic: 3.4 * k }[w], a.p[2]]; };
export const shrink = (w, u) => w === 'picnic' ? Math.pow(cast.picnic(u).k / 1.05, .75) : 1;
