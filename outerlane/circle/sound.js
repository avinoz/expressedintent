// Every sound here is made from oscillators and noise as the page runs. There are no recordings.
import { cast, cableX } from './journey.js?v=c10';
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sm = t => { t = cl(t); return t * t * (3 - 2 * t); }, R = Math.random, rr = (a, b) => a + R() * (b - a), pick = L => L[R() * L.length | 0];
const zone = (u, a, b, f = .3) => sm((u - a + f) / f) * sm((b + f - u) / f); // 1 between a and b, fading either side
// how each person sounds when you meet them: pitch, pace, vowel colour
const VOICE = { gus: [92, .15, 480, 1100], sal: [84, .19, 430, 900], mabel: [205, .13, 620, 1500], rosa: [230, .1, 700, 1700], olive: [300, .12, 760, 1900], kit: [190, .09, 640, 1500], june: [320, .09, 820, 2100], remy: [160, .11, 560, 1350], nico: [150, .1, 600, 1400], vera: [215, .11, 680, 1650], otis: [135, .13, 520, 1250], ines: [225, .12, 640, 1750], kai: [112, .12, 540, 1200], mei: [250, .1, 720, 1950], cal: [128, .16, 580, 1150] };
// a slow tune that changes chord from place to place (semitones from C)
const CHORDS = [[0, 7, 16, 19, 26], [5, 12, 16, 21, 24], [9, 16, 19, 24, 28], [2, 9, 17, 21, 26], [7, 14, 17, 23, 26], [4, 11, 19, 23, 26], [5, 12, 19, 21, 28], [0, 7, 14, 19, 23]];

export function createSound() {
  const c = new AudioContext(), t0 = () => c.currentTime, out = c.createGain(), comp = c.createDynamicsCompressor(), gain = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
  comp.threshold.value = -16; comp.ratio.value = 5; comp.attack.value = .004; comp.release.value = .2; out.gain.value = 0; out.connect(comp).connect(c.destination);
  const len = c.sampleRate * 4, white = c.createBuffer(1, len, c.sampleRate), brown = c.createBuffer(1, len, c.sampleRate), W = white.getChannelData(0), B = brown.getChannelData(0); for (let i = 0, l = 0; i < len; i++) { W[i] = R() * 2 - 1; l = (l + .02 * W[i]) / 1.02; B[i] = l * 3.4; } for (let i = 0; i < 4000; i++) { const k = i / 4000; for (const D of [W, B]) D[len - 4000 + i] = D[len - 4000 + i] * (1 - k) + D[i] * k; }
  const ir = c.createBuffer(2, c.sampleRate * 2.4, c.sampleRate); for (const ch of [0, 1]) { const d = ir.getChannelData(ch); for (let i = 0, l = 0; i < d.length; i++) { l += (R() * 2 - 1 - l) * .35; d[i] = l * Math.pow(1 - i / d.length, 3.2); } }
  const amb = gain(.8, out), fx = gain(.9, out), music = gain(.5, out), room = c.createConvolver(), wet = gain(.7, out); room.buffer = ir; room.connect(wet);
  const chain = (g, o) => { const p = c.createStereoPanner(); p.pan.value = cl(o.pan || 0, -1, 1); g.connect(p); p.connect(o.bus || fx); if (o.rev) p.connect(gain(o.rev, room)); };
  const shape = (at, l, v, a) => { const g = c.createGain(), t = t0() + at; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0004, t + l); return [g, t]; };
  // one note. f may be a list of pitches to glide through
  function tone(f, l, v, type = 'sine', o = {}) { const [g, t] = shape(o.at || 0, l, v, o.a || .004), s = c.createOscillator(), F = [].concat(f); s.type = type; s.frequency.setValueAtTime(F[0], t); F.slice(1).forEach((q, i) => s.frequency.exponentialRampToValueAtTime(q, t + l * (i + 1) / (F.length - 1))); let n = s; for (const [ty, fr, q] of o.f || []) { const b = c.createBiquadFilter(); b.type = ty; b.frequency.value = fr; b.Q.value = q || .7; n.connect(b); n = b; } if (o.vib) { const v2 = c.createOscillator(), d = c.createGain(); v2.frequency.value = o.vib[0]; d.gain.value = o.vib[1]; v2.connect(d).connect(s.frequency); v2.start(t); v2.stop(t + l); } n.connect(g); chain(g, o); s.start(t); s.stop(t + l + .02); }
  // one breath of filtered noise
  function puff(f, q, l, v, o = {}) { const [g, t] = shape(o.at || 0, l, v, o.a || .003), s = c.createBufferSource(), b = c.createBiquadFilter(), F = [].concat(f); s.buffer = o.low ? brown : white; b.type = o.type || 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(F[0], t); F.slice(1).forEach((x, i) => b.frequency.exponentialRampToValueAtTime(x, t + l * (i + 1) / (F.length - 1))); s.connect(b).connect(g); chain(g, o); s.start(t, R() * 3); s.stop(t + l + .02); }
  const bell = (f, l, v, o = {}) => [[1, 1, 1], [2.01, .5, .7], [2.76, .35, .5], [5.4, .18, .25]].forEach(([m, a, k]) => tone(f * m, l * k, v * a, 'sine', o));
  // steady layers, faded up and down as the camera travels
  const loop = (buf, ty, f, q, rate = 1) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = gain(0, amb); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; b.type = ty; b.frequency.value = f; b.Q.value = q; s.connect(b).connect(g); s.start(0, R() * 3); return { g: g.gain, f: b.frequency }; };
  const L = { sea: loop(brown, 'lowpass', 520, .3), foam: loop(white, 'bandpass', 2600, .4, .9), wind: loop(white, 'bandpass', 420, 1.1, .7), howl: loop(white, 'bandpass', 760, 9, .8), grass: loop(white, 'highpass', 4200, .3, .8), city: loop(brown, 'lowpass', 260, .5, .6), track: loop(brown, 'bandpass', 190, 1.4, 1.4) };
  const osc = (ty, f, cut) => { const s = c.createOscillator(), b = c.createBiquadFilter(), g = gain(0, amb); s.type = ty; s.frequency.value = f; b.type = 'lowpass'; b.frequency.value = cut; s.connect(b).connect(g); s.start(); return { g: g.gain, s: s.frequency, f: b.frequency }; }, engine = [osc('sawtooth', 46, 260), osc('square', 23, 180)], hum = osc('triangle', 73, 400);
  const set = (p, v, k = .25) => p.setTargetAtTime(v, t0(), k);

  const S = {
    gull: (v = .1, pan = 0) => { const n = 2 + (R() * 3 | 0), b = rr(880, 1050); for (let i = 0; i < n; i++) tone([b, b * 1.65, b * 1.15], .28 + i * .03, v * (1 - i * .15), 'sawtooth', { at: i * .3, pan, rev: .5, a: .04, f: [['bandpass', 1900, 1.8]] }); },
    horn: () => [[87, .3], [130.5, .12], [174, .05]].forEach(([f, v]) => tone([f, f, f * .97], 3.6, v, 'triangle', { a: .5, rev: .8, pan: -.35 })),
    seal: () => { const n = 2 + (R() * 4 | 0), b = rr(150, 210); for (let i = 0; i < n; i++) tone([b, b * 1.35, b * .85], .2, .13, 'sawtooth', { at: i * .27, pan: .5, rev: .35, a: .02, vib: [44, 26], f: [['lowpass', 1100], ['peaking', 640, 2]] }); },
    flap: (v = .1) => { puff([240, 620, 200], .8, .24, v, { a: .07, low: 0 }); },
    bird: () => { const b = rr(2600, 4200), n = 2 + (R() * 4 | 0), pan = rr(-.8, .8); for (let i = 0; i < n; i++) tone([b, b * rr(1.1, 1.4), b * .92], .09, .03, 'sine', { at: i * .13, pan, rev: .5, a: .012 }); },
    step: (soft, pan) => { puff(soft ? [900, 380] : [420, 160], .9, .1, soft ? .16 : .24, { pan }); if (soft) puff(3800, .6, .09, .05, { pan, at: .02 }); },
    wood: (i, pan) => tone([170 + i * 9, 120], .13, .24, 'triangle', { pan, rev: .25 }),
    paws: pan => { for (let i = 0; i < 2; i++) puff(rr(1500, 2300), 1.6, .04, .07, { at: i * .07, pan }); tone(rr(4200, 5200), .09, .012, 'sine', { pan }); },
    bark: (n = 2, pan = .2) => { for (let i = 0; i < n; i++) { tone([330, 620, 260], .15, .22, 'sawtooth', { at: i * .25, pan, rev: .3, a: .012, f: [['bandpass', 950, 1.1]] }); puff(1300, .8, .09, .09, { at: i * .25, pan }); } },
    tyre: pan => tone([rr(760, 860), rr(980, 1080), 700], .34, .035, 'sawtooth', { a: .07, pan, rev: .3, vib: [31, 60], f: [['bandpass', 1500, 4]] }),
    toot: () => [0, .19].forEach(at => [392, 494].forEach(f => tone(f, at ? .3 : .13, .1, 'square', { at, a: .015, rev: .3, f: [['lowpass', 1500]] }))),
    ding: (P = [0, .17, .34, .62, .76]) => P.forEach(at => { bell(1245, .8, .085, { at: at + rr(0, .012), pan: -.2, rev: .35 }); puff(4200, 2, .02, .06, { at, pan: -.2 }); }),
    clack: () => [0, .09].forEach(at => puff([720, 300], 2.4, .07, .15, { at, pan: rr(-.3, .3) })),
    cross: () => { for (let i = 0; i < 4; i++) tone([1050, 1650], .07, .028, 'sine', { at: i * .24, pan: .55, rev: .3 }); },
    chimes: () => { for (let i = 0; i < 6; i++) bell(pick([1047, 1175, 1397, 1568, 1760, 2093]), 1.9, .02, { at: i * rr(.12, .22), pan: rr(-.6, .2), rev: .7 }); },
    mission: (n = 3) => { for (let i = 0; i < n; i++) bell(294, 3.6, .13, { at: i * 1.35, pan: .3, rev: .7 }); },
    clock: () => [659, 523, 587, 392].forEach((f, i) => bell(f, 2.6, .1, { at: i * .62, rev: .75 })),
    halyard: () => { for (let i = 0; i < 3; i++) bell(rr(2300, 2500), .35, .016, { at: i * rr(.2, .34), pan: -.6, rev: .4 }); },
    cricket: () => { const f = rr(4300, 4700), pan = rr(-.9, .9); for (let i = 0; i < 4; i++) tone(f, .05, .02, 'sine', { at: i * .07, pan, a: .012 }); },
    owl: () => [[0, .2], [.3, .16], [.62, .5]].forEach(([at, l]) => tone([370, 392, 349], l, .1, 'sine', { at, a: .05, rev: .6, pan: -.4 })),
    // controls: paper and wood
    hover: () => { puff([5200, 7400], 1.2, .05, .05); tone(rr(900, 1000), .045, .022, 'triangle'); },
    click: () => { puff([2600, 900], .8, .06, .2); tone([420, 210], .09, .17, 'triangle', { rev: .15 }); },
    unfold: () => { for (let i = 0; i < 5; i++) puff([rr(1600, 2600), rr(3400, 6200)], .9, .13, .1, { at: i * .065 + rr(0, .02), pan: rr(-.5, .5), a: .02 }); tone([262, 392], .3, .07, 'triangle', { at: .1, rev: .3 }); },
    fold: () => { for (let i = 0; i < 4; i++) puff([rr(3600, 5600), rr(1100, 1700)], .9, .1, .1, { at: i * .055, pan: rr(-.4, .4), a: .015 }); tone([392, 247], .22, .06, 'triangle', { at: .05, rev: .2 }); },
    whoosh: (v = .16) => puff([300, 1500, 420], 1, .7, v, { a: .26, rev: .3 }),
    talk: id => { const [f, pace, f1, f2] = VOICE[id] || VOICE.remy, n = 4 + (R() * 4 | 0); for (let i = 0; i < n; i++) { const p = f * rr(.88, 1.2) * (i === n - 1 ? 1.16 : 1), k = rr(.75, 1.3), l = pace * rr(1, 1.5), at = .12 + i * pace * 1.25; for (const [q, v] of [[f1 * k, .3], [f2 * k, .16]]) tone([p, p * 1.07, p * .93], l, v, 'sawtooth', { at, a: .02, rev: .12, f: [['bandpass', q, 5]] }); } },
    prop: id => ({ gus: () => S.ding([.0, .16]), kit: () => { for (let i = 0; i < 9; i++) puff(rr(700, 1100), 2, .05, .07, { at: i * .05 }); }, june: () => tone([1200, 1900], .1, .05, 'sine'), remy: () => { for (let i = 0; i < 6; i++) tone([rr(300, 460), rr(600, 900)], .06, .05, 'sine', { at: i * .06 }); }, sal: () => { for (let i = 0; i < 4; i++) puff(3200, 5, .025, .16, { at: i * .1 }); }, kai: () => { puff(3600, 1.4, .025, .26); puff(2100, 1.4, .04, .2, { at: .08 }); }, mei: () => { for (let i = 0; i < 5; i++) puff([2200, 5200], .8, .09, .09, { at: i * .07, a: .02 }); }, cal: () => puff([500, 2600, 700], .5, .9, .16, { a: .35 }), nico: () => S.bark(2), mabel: () => S.bark(1), vera: () => [147, 220, 294, 370, 440].forEach((f, i) => { tone(f, 1.5, .07, 'triangle', { at: i * .035, rev: .3 }); tone(f * 2.01, .35, .025, 'sine', { at: i * .035 }); }), otis: () => { for (let i = 0; i < 4; i++) puff(rr(900, 1500), 5, .05, .1, { at: i * .09 }); }, ines: () => tone([520, 880], .12, .05, 'sine') })[id]?.(),
    // a short motif for each project
    project: i => [() => [0, .1].forEach(at => bell(2093, 1, .07, { at, rev: .4 })), () => { puff([300, 1400, 300], .6, 1.5, .2, { a: .6 }); [523, 659, 784].forEach((f, j) => bell(f, 1.4, .06, { at: .3 + j * .2, rev: .5 })); }, () => { puff([900, 4200, 1700], 5, .7, .22, { a: .1 }); [440, 554, 659, 831].forEach((f, j) => tone(f, 1.4, .05, 'triangle', { at: .6 + j * .04, a: .06, rev: .4 })); }, () => { for (let j = 0; j < 14; j++) tone([rr(260, 420), rr(560, 980)], .07, .05, 'sine', { at: j * .06 }); puff([4200, 6400], .6, .9, .05, { at: .7, a: .3 }); }][i]?.()
  };

  let was = {}, next = {}, energy = 0, last = null, on = false, beat = 0, nextBeat = 0, chord = 0, headingWas = null;
  const every = (k, a, b, f) => { const t = t0(); if (next[k] === undefined || next[k] < t - 30) next[k] = t + rr(.3, a); if (t >= next[k]) { next[k] = t + rr(a, b); f(); } }, crossed = (u, p) => last !== null && Math.abs(u - last) < .5 && (last < p) !== (u < p), gate = {}, once = (k, gap, f) => { if ((gate[k] || -9) + gap < t0()) { gate[k] = t0(); f(); } };
  const strides = (k, s, l, f) => { const n = Math.floor(s / l); if (was[k] !== undefined && n !== was[k]) once(k, .13, () => f(n)); was[k] = n; };
  function tune(u, tod) { // plucked notes over a soft held chord
    const t = t0(), gap = .46 + tod * .14; if (nextBeat < t - 1) nextBeat = t + .1; while (nextBeat < t + .15) { const at = Math.max(0, nextBeat - t), ch = CHORDS[Math.round(cl(u, 0, 7))], base = 130.8; if (beat % 16 === 0) { chord = ch; [0, 1, 2].forEach(i => tone(base * 2 ** (ch[i] / 12), gap * 17, .034, 'triangle', { at, a: gap * 5, bus: music, rev: .4, pan: (i - 1) * .4, f: [['lowpass', 900 - tod * 350]] })); }
      const p = [1, 0, .55, .25, .8, .15, .5, .3][beat % 8]; if (R() < p * (1 - tod * .35)) { const f = base * 2 * 2 ** (pick(chord || ch) / 12), v = beat % 8 ? .09 : .13; tone(f, 1.3, v, 'sine', { at, bus: music, rev: .5, pan: rr(-.35, .35) }); tone(f * 3.01, .16, v * .28, 'sine', { at, bus: music }); } beat++; nextBeat += gap; } }

  return {
    S, ctx: c, out: comp, get on() { return on; }, get energy() { return energy; },
    async toggle(v) { on = v; if (v) await c.resume(); out.gain.cancelScheduledValues(t0()); out.gain.setTargetAtTime(v ? .85 : 0, t0(), v ? .5 : .12); if (!v) setTimeout(() => { if (!on) c.suspend(); }, 700); },
    hush(v) { set(amb.gain, v ? .28 : .8, .3); set(music.gain, v ? .32 : .5, .3); }, // step back while a dialog is open
    update(u, tod, dt, quiet) {
      if (!on || c.state !== 'running') return; const v = last === null ? 0 : Math.abs(u - last) / Math.max(dt, .008); energy = Math.max(energy * Math.exp(-dt * 2.6), Math.min(1, v * .75)); const now = t0(), slow = .5 + .5 * Math.sin(now * .55), bay = Math.max(zone(u, -1, .35, .7), zone(u, .85, 1.15, .15)), fly = zone(u, .3, 1.8, .15), park = Math.max(zone(u, 1.8, 2.75, .3), zone(u, 5.1, 8, .25)), town = zone(u, .88, 1.12, .12) * .5, drive = zone(u, 3.02, 4.62, .1), cable = zone(u, 3.75, 4.75, .25), night = sm((tod - .45) / .4);
      set(L.sea.g, bay * (.36 + .3 * slow)); set(L.foam.g, bay * .05 * slow ** 3); set(L.wind.g, .035 + fly * .12 + energy * .3); set(L.wind.f, 380 + energy * 900 + fly * 160 + 70 * Math.sin(now * .37)); set(L.howl.g, energy * .28 + fly * .05); set(L.howl.f, 620 + energy * 520 + 90 * Math.sin(now * .8)); set(L.grass.g, .008 + park * .01 + energy * .03); set(L.city.g, town * .42 + cable * .12);
      const car = cast.car(u), cv = was.car === undefined ? 0 : Math.min(1, Math.abs(car.s - was.car) / Math.max(dt, .008) / 26); was.car = car.s; was.rev = (was.rev || 0) + (cv - (was.rev || 0)) * (1 - Math.exp(-dt * 5)); engine.forEach((e, i) => { set(e.g, drive * (.05 + was.rev * .075) * (i ? .8 : 1), .1); set(e.s, (44 + was.rev * 66) / (i + 1), .1); set(e.f, 230 + was.rev * 620, .1); });
      const cx = cableX(u), kv = was.cx === undefined ? 0 : Math.min(1, Math.abs(cx - was.cx) / Math.max(dt, .008) / 7); was.cx = cx; set(L.track.g, cable * (.13 + kv * .6)); set(hum.g, cable * .035); set(hum.s, 73 + kv * 18);
      // steps, paws and tyres follow the distance actually covered
      const w = cast.walker(u), mab = zone(u, 2.05, 3, .1), oli = zone(u, 4.62, 5.4, .05); if (mab > .1) { strides('mabel', w.s, 2, () => S.step(1, -.1)); strides('paws', w.s, .95, () => S.paws(.25)); } const q = cast.picnic(u); if (oli > .1) strides('olive', q.s, 1.9 * q.k, n => q.s < 11 ? S.wood(n % 6, 0) : S.step(1, 0));
      if (drive > .3 && u < 3.55) { if (headingWas !== null) { let d = Math.abs(car.h - headingWas); d = Math.min(d, 6.283 - d); was.turn = (was.turn || 0) * .9 + d; if (was.turn > .5) once('tyre', .55, () => S.tyre(rr(-.3, .3))); } headingWas = car.h; } else headingWas = null;
      // things that happen once as you pass
      if (crossed(u, .3)) S.gull(.12); if (crossed(u, 1.86)) S.flap(.18); if (crossed(u, 2.16)) S.bark(2); if (crossed(u, 2.95)) S.bark(1); if (crossed(u, 3.1)) puff([90, 240, 140], .8, .9, .4, { low: 1, a: .2 }); if (crossed(u, 3.86)) S.toot(); if (crossed(u, 3.97)) S.ding(); if (crossed(u, 4.6)) S.ding([0, .2]); if (crossed(u, 4.66)) S.whoosh(.08); if (crossed(u, 5.5)) S.mission(3); if (crossed(u, .93)) S.clock(); if (crossed(u, .15)) S.whoosh(.2);
      if (!quiet) { if (bay > .5) { every('horn', 13, 22, S.horn); every('gull', 6, 12, () => S.gull(.06, rr(-.7, .7))); if (u < .6) every('seal', 5, 10, S.seal); every('hal', 4, 9, S.halyard); } if (fly > .4) every('flap', .42, .62, () => S.flap(.09)); if (fly > .6) every('fgull', 5, 9, () => S.gull(.08)); if (park > .4 && night < .6) every('bird', 1.1, 3.4, S.bird); if (cable > .5) { every('ding', 7, 12, () => S.ding(pick([[0, .17, .34], [0, .3, .47], [0, .17, .34, .62, .76]]))); every('clack', .9 - kv * .55, 1.3 - kv * .7, S.clack); } if (town > .5) { every('cross', 5, 9, S.cross); every('chime', 8, 14, S.chimes); } if (night > .4 && bay < .95) every('cricket', .35, .8, S.cricket); if (night > .8) every('owl', 16, 28, S.owl); }
      tune(u, tod); last = u;
    }
  };
}
