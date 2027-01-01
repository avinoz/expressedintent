// One continuous trip across town. Everything here is a function of scroll position u (0 to 6), so it plays forwards and backwards.
import { lombPoint, rail } from './toys.js?v=c5';
import { mul, T, RY } from './toys.js?v=c5';
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sm = t => { t = cl(t); return t * t * (3 - 2 * t); };
// Seven landmarks stand on one ring. They face out and in by turns. Each has its own frame: x runs on round the ring, z points to where we watch from.
export const N = 7, RING = 54, STEP = 6.28319 / N, inward = i => i % 2 === 1, plain = i => mul(RY(i * STEP), T(0, 0, RING)), frame = i => { const m = plain(i); return inward(i) ? m.map((v, n) => n > 5 && n < 9 ? -v : v) : m; }, facing = (i, a) => i * STEP + (inward(i) ? Math.PI - a : a), W = (i, x, y, z) => mul(frame(i), T(x, y, z)).slice(9);
const G = (i, x, z) => W(i, x, .02, z), MID = 24.2; // halfway to the next landmark
function path(pts, fine = 14) { // smooth line with an even-speed lookup
  const P = [], at = (i, k) => { const q = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]]; return q[1].map((_, j) => .5 * (2 * q[1][j] + (q[2][j] - q[0][j]) * k + (2 * q[0][j] - 5 * q[1][j] + 4 * q[2][j] - q[3][j]) * k * k + (3 * q[1][j] - q[0][j] - 3 * q[2][j] + q[3][j]) * k * k * k)); };
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < fine; k++) P.push(at(i, k / fine)); P.push(pts[pts.length - 1]); const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(...P[i].map((v, j) => v - P[i - 1][j])));
  const L = S[S.length - 1], pos = s => { s = cl(s, 0, L); let a = 0, b = S.length - 1; while (b - a > 1) { const m = a + b >> 1; S[m] <= s ? a = m : b = m; } const k = (s - S[a]) / (S[b] - S[a] || 1); return P[a].map((v, j) => v + (P[b][j] - v) * k); };
  return { L, P, pos, get(s, w = .5) { const a = pos(s - w), b = pos(s + w), d = b.map((v, j) => v - a[j]), l = Math.hypot(...d) || 1; return { p: pos(s), h: Math.atan2(d[0], d[2]), pitch: -Math.asin(cl(d[1] / l, -1, 1)), s }; } };
}
// value through time without overshoot
const track = K => u => { const n = K.length - 1; if (u <= K[0][0]) return K[0][1]; if (u >= K[n][0]) return K[n][1]; let i = 0; while (u > K[i + 1][0]) i++; const m = j => { if (j <= 0 || j >= n) return 0; const a = (K[j][1] - K[j - 1][1]) / (K[j][0] - K[j - 1][0]), b = (K[j + 1][1] - K[j][1]) / (K[j + 1][0] - K[j][0]); return a * b <= 0 ? 0 : 2 * a * b / (a + b); }, h = K[i + 1][0] - K[i][0], t = (u - K[i][0]) / h, t2 = t * t, t3 = t2 * t; return K[i][1] * (2 * t3 - 3 * t2 + 1) + m(i) * h * (t3 - 2 * t2 + t) + K[i + 1][1] * (3 * t2 - 2 * t3) + m(i + 1) * h * (t3 - t2); };
// the gull goes through the bridge, across the park, over the Ferry Building, round the palace and back in
const fly = path([W(0, 7.4, 11.6, 13), W(0, 5, 11.2, 8), W(0, 2.6, 10.8, 2), W(0, 1.2, 10.7, -5), W(0, 1.4, 11, -14), W(0, 3.8, 11.7, -23.5), W(0, 9, 12.4, -32), W(1, -6, 13.4, 23), W(1, 2, 14.4, 14), W(1, 7, 14, 3), W(1, 9.4, 13.4, -8), W(1, 16, 13.2, -17), W(2, -13, 13.6, 15), W(2, 0, 14, 17), W(2, 13, 13.4, 12), W(2, MID - 2, 12.8, 0), W(3, -14, 12.4, 13), W(3, -6, 12, 16), W(3, -1.4, 10.8, 9), W(3, 0, 8.55, -1.9)]);
const walk = path([G(3, -1.6, 9.4), G(3, 2.6, 10.8), G(3, 9, 10.8), G(3, 14, 9), G(3, MID, 0), G(4, -14, 9), G(4, -10, 11), G(4, -7, 11)]);
const lomb = []; for (let i = 0; i <= 16; i++) { const p = lombPoint(Math.min(.9999, i / 16)).p; lomb.push(W(4, p[0], p[1] + .66, p[2])); }
const ramp = x => W(5, x, rail(x) + .04, 4.25), drive = path([...lomb, W(4, -1.6, .1, 7.9), G(4, 2.4, 8.9), G(4, 9, 9.4), G(4, 14, 8.6), G(4, MID, 0), G(5, -19.4, 2.4), W(5, -15.4, .02, 4.25), ramp(-12.9), ramp(-10), ramp(-5), ramp(0), ramp(5), ramp(10.4)], 10);
const near = (P, w) => { let b = 0, bd = 1e9; for (let s = 0; s <= P.L; s += .25) { const q = P.pos(s), d = Math.hypot(q[0] - w[0], q[2] - w[2]); if (d < bd) { bd = d; b = s; } } return b; }, sEnd = near(drive, W(4, -1.6, 0, 7.9)), sx = x => near(drive, ramp(x));
export const SEAT = [-7, 7.8]; // Olive's place on the blanket at Dolores Park
const stroll = path([W(5, 3.5, rail(3.2) + .5, 3), W(5, 3.6, 4.95, 4.4), W(5, 4.3, 4.72, 5.75), W(5, 7, 2.45, 5.75), W(5, 9.7, .1, 5.8), G(5, 12, 7.4), G(5, 15.4, 7), G(5, MID, 0), G(6, -15.5, 7), G(6, -12, 8.4), G(6, SEAT[0] - 1.2, SEAT[1] + .1), G(6, ...SEAT)]);
// the road round town: out in front of each landmark, then in between the houses
const road = []; for (let i = 0; i < N; i++) road.push(G(i, -14, [11, 9, 9, 9, 9, 9, 12.6][i]), G(i, i === 6 ? -3 : 0, [14, 12.4, 12.4, 12.4, 12.6, 11.4, 14.4][i]), G(i, 14, i ? 9 : 11), G(i, MID, i === 6 ? 9 : 0)); road.push(road[0]);
export const ribbon = path(road, 20);
export const trails = [walk, drive, stroll]; export const cableX = track([[3.5, -8.4], [4, -2.6], [4.5, 3.2], [4.9, 3.2], [5.4, 8.4]]);
const sFly = track([[.12, 0], [.34, 4.5], [.5, near(fly, W(0, 1.6, 0, -2))], [.74, near(fly, W(0, 3.8, 0, -23.5))], [1, near(fly, W(1, 2, 0, 14))], [1.22, near(fly, W(1, 9.4, 0, -8))], [1.45, near(fly, W(2, 0, 0, 17))], [1.66, near(fly, W(2, MID - 2, 0, 0))], [1.9, fly.L]]), sWalk = track([[2.14, 0], [2.3, 5], [2.72, walk.L * .82], [2.96, walk.L]]), sDrive = track([[3.08, 0], [3.47, sEnd], [3.55, sEnd + 9], [3.77, sx(-12.9)], [4, sx(4.6)], [4.26, sx(7)], [4.6, sx(10)], [4.72, drive.L]]), sStroll = track([[4.64, 0], [4.8, stroll.L * .2], [5.12, stroll.L * .72], [5.33, stroll.L]]);
export const cast = {
  gull: u => u < 4 ? { ...fly.get(sFly(u), 3), rest: u >= 1.9 } : { p: W(6, 11.5, 10.1, -.2), h: 0, pitch: 0, s: 0, rest: true },
  walker: u => walk.get(sWalk(u)), dog: u => { const s = sWalk(u), q = walk.get(Math.min(walk.L, s + 2.7)), c = Math.cos(q.h), n = Math.sin(q.h); return { ...q, p: [q.p[0] + c * -1.5 + (s + 2.7 > walk.L ? n * (s + 2.7 - walk.L) : 0), q.p[1], q.p[2] + n * 1.5] }; },
  car: u => ({ ...drive.get(sDrive(u), 1.1), k: (1.45 + .65 * sm((u - 3.42) / .16) - .65 * sm((u - 3.7) / .16)) * (1 - sm((u - 4.77) / .08)) }), // the van grows to street size once it is off the hill, and is gone once we have turned away to follow Olive
  picnic: u => { const s = sStroll(u), q = stroll.get(s), k = .5 + .55 * sm((s - 13) / 22); return { ...q, pitch: 0, k, aboard: u < 4.645, sit: sm((u - 5.33) / .12) }; }
};
// how far round the ring we are
export const whereabouts = track([[0, 0], [.3, 0], [.95, 1], [1.1, 1], [1.5, 2], [1.95, 3], [2.2, 3], [2.95, 4], [3.3, 4], [3.95, 5], [4.6, 5], [5.4, 6], [6, 6]]);
// camera: [u, what to look at, distance, compass turn, height, screen shift x, y, furthest we may stand back on tall screens]. A name means "follow them".
// It is one long slalom: face a landmark, fall in behind someone as they go through to the other side, and come out facing the next.
const Y = (i, a = 0) => i * STEP + (inward(i) ? a - Math.PI : a);
export const SHOTS = [
  [0, W(0, 0, 5.4, 0), 55, Y(0), .17, .16, -.24], [.47, 'gull', 26, -.05, .17, .03, 0], [.6, 'gull', 20, -.45, .36, .05, 0], [.78, 'gull', 20, -1.3, .17, .12, 0],
  [.95, W(1, 0, 8, 0), 47, Y(1, -.03), .13, .28, 0, 74], [1.08, W(1, 0, 8, 0), 44, Y(1, .03), .13, .28, 0, 74], [1.24, 'gull', 21.6, -1.58, 0.33, .1, 0], [1.38, 'gull', 18, -0.9, 0.24, 0, 0], [1.52, 'gull', 14.8, -0.34, 0.17, 0, 0], [1.66, 'gull', 14.4, -0.15, 0.18, 0, 0], [1.8, 'gull', 27.9, -0.24, 0.08, -.12, 0],
  [1.98, W(3, 0, 5, 0), 43, Y(3, -.02), .15, -.34, 0, 74], [2.1, W(3, 0, 5, 0), 40, Y(3, .04), .15, -.34, 0, 74], [2.3, 'walker', 19.6, 0.22, 0.1, -.1, 0], [2.48, 'walker', 16.1, 1.05, 0.31, 0, 0, 18], [2.64, 'walker', 16.7, 1.9, 0.44, 0, 0, 19], [2.8, 'walker', 18.3, 2.72, 0.24, .08, 0],
  [2.97, W(4, -.6, 5, 0), 44, Y(4, -.03), .24, .2, 0], [3.08, W(4, -.6, 5, 0), 40, Y(4), .25, .2, 0], [3.26, 'car', 17, 3.41, 0.36, .08, 0], [3.44, 'car', 13, 3.13, 0.32, 0, 0], [3.6, 'car', 13.5, 2.84, 0.33, 0, 0], [3.74, 'car', 15.5, 2.4, .52, 0, 0, 15], [3.86, 'car', 14.6, 1.82, 0.4, .17, 0],
  [4, 'duo', 20, Y(5, .05), .27, .34, .06], [4.3, 'duo', 17.5, Y(5), .25, .28, .04], [4.52, W(5, 1, 5, 0), 27, Y(5, .05), .2, .1, 0, 74], [4.7, 'picnic', 17.1, 1.85, .3, 0, 0], [4.86, 'picnic', 14, 2.25, .72, 0, 0, 14], [5, 'picnic', 14, 2.95, .7, 0, 0, 14], [5.14, 'picnic', 15.8, 3.78, .38, 0, 0, 18], [5.3, 'picnic', 19, 4.6, 0.24, 0, 0],
  [5.48, W(6, -3, 2, 8), 22.5, Y(6), .22, .18, 0], [6, W(6, -3, 2, 8), 22.5, Y(6), .22, .18, 0]];
// steady value between camera keys: no braking at each one, and no overshoot
export const glide = (i, u, f) => { const t = j => SHOTS[j][0], n = SHOTS.length - 1, m = j => { if (j <= 0 || j >= n) return 0; const a = (f(SHOTS[j]) - f(SHOTS[j - 1])) / (t(j) - t(j - 1)), b = (f(SHOTS[j + 1]) - f(SHOTS[j])) / (t(j + 1) - t(j)); return a * b <= 0 ? 0 : 2 * a * b / (a + b); }, h = t(i + 1) - t(i), q = cl((u - t(i)) / h), q2 = q * q, q3 = q2 * q; return f(SHOTS[i]) * (2 * q3 - 3 * q2 + 1) + m(i) * h * (q3 - 2 * q2 + q) + f(SHOTS[i + 1]) * (3 * q2 - 2 * q3) + m(i + 1) * h * (q3 - q2); };
export const lookAt = (w, u) => { if (typeof w !== 'string') return w; if (w === 'duo') { const x = cableX(u); return W(5, x - .4, rail(x) + 2, 3); } const a = cast[w](u), k = a.k || 1; return [a.p[0], a.p[1] + { gull: 0, walker: 3.5, car: 1.2 * k, picnic: 3.4 * k }[w], a.p[2]]; };
export const shrink = (w, u) => w === 'picnic' ? Math.pow(cast.picnic(u).k / 1.05, .75) : 1;
