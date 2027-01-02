(() => {
const HERE = new URL('.', document.currentScript.src).href;         // the page is one folder up from the pictures
if (location.search === '?plain') return;                           // the plain list, asked for when the room could not load
const $ = id => document.getElementById(id);
const view = $('view'), card = $('card'), hint = $('hint');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- the room ---------- */
// The room is a 3D render saved as pictures: the empty room, a sharper close-up of its middle, then each piece of furniture. depth.bin says how far
// away every part of them is, so each picture is laid back over its own shape and the room turns like a real one.
// Room space: 1 unit is 1.25 mm, the picture wall is z=0, x runs right, y runs down, z comes toward you.
const CX = 1100, CY = 1593, DIST = 5118.75;                       // the spot on the wall the camera turns around, and how far back it stands
const VX = 1448, VY = 828;                                          // what the middle of the screen looks at before you move
const SHOT = { w: 2600, h: 1704, f: 1500, cy: 984, yaw: 4, pitch: 2 };   // the camera the pictures were rendered with; cy: the row it points at, as they reach further up than down
// name, x, y, columns, rows, cell size, where its depths start (written by source/pack.py)
const LAYERS = [
  ["shell", 0, 0, 325, 213, 8, 0],
  ["near", 600, 288, 400, 236, 4, 69764],
  ["sofa", 1460, 976, 374, 172, 2, 164801],
  ["note-fall", 1652, 1078, 124, 32, 2, 384543],
  ["note", 1652, 1078, 124, 32, 2, 388668],
  ["lamp", 636, 748, 88, 236, 2, 229676],
  ["chair", 792, 932, 190, 150, 2, 250769],
  ["small", 924, 1108, 184, 92, 2, 279610],
  ["big", 1144, 1072, 230, 100, 2, 296815],
  ["books", 1268, 1064, 112, 36, 2, 320146],
  ["lantern", 1712, 0, 200, 290, 2, 324327],
  ["red", 1304, 1060, 74, 22, 2, 382818],
];
const SWING = { x: 4, y: 2.5 };                                      // how many degrees the room turns as you look around
const at = (x, y, z) => `translate3d(${x}px,${y}px,${z}px)`;
// rotateX(-pitch) rotateY(yaw), row by row: the same turn CSS gives the frames
const turn = (yaw, pitch) => {
  const r = Math.PI / 180, c = Math.cos(yaw * r), s = Math.sin(yaw * r), C = Math.cos(pitch * r), S = Math.sin(pitch * r);
  return [c, 0, s, -S * s, C, S * c, -C * s, -S, C * c];
};
const home = turn(SHOT.yaw, SHOT.pitch);
const since = m => [0, 1, 2].flatMap(i => [0, 1, 2].map(j => m[i * 3] * home[j * 3] + m[i * 3 + 1] * home[j * 3 + 1] + m[i * 3 + 2] * home[j * 3 + 2]));

const canvas = $('room'), gl = canvas.getContext('webgl2', { alpha: false, antialias: true });
if (!gl) { document.documentElement.classList.remove('js'); return; }   // no 3D here: leave the plain list

const VERT = `#version 300 es
in vec3 p; uniform mat3 turn; uniform vec4 lens; uniform float flen; out vec3 spot;
const float D = ${DIST};
void main(){
  vec2 ray = (p.xy - vec2(${SHOT.w / 2}, ${SHOT.cy})) / ${SHOT.f}.;
  spot = vec3(ray, 1.) * p.z;                                        // divided again per pixel, so straight edges stay straight
  vec3 v = turn * vec3(ray * p.z, D - p.z);                          // from the render's camera to the one looking now
  float d = D - v.z;
  gl_Position = vec4((v.xy * flen + lens.zw * d) * lens.xy, 1.1429 * d - 1714.3, d);
}`;
const FRAG = `#version 300 es
precision highp float;
in vec3 spot; uniform sampler2D tex; uniform vec4 box; uniform mat3 home; uniform vec4 open; uniform float dim, wall, soft; uniform vec2 px; out vec4 col;
void main(){
  vec2 ray = spot.xy / spot.z, uv = (ray * ${SHOT.f}. + vec2(${SHOT.w / 2}, ${SHOT.cy}) - box.xy) / box.zw;
  vec4 c = texture(tex, uv);
  if (wall > 1.5) { vec2 k = min(uv, 1. - uv) * 40.; c *= clamp(min(k.x, k.y), 0., 1.); }   // the close-up fades into the room around it
  if (wall < .5 && (soft > .5) == (c.a > .5) || c.a < .01) discard;
  float lit = 0.;
  if (wall > .5 && dim > 0.) {                                       // the open frame keeps its light: find this spot on the picture wall
    vec3 e = vec3(0., 0., ${DIST}) * home, r = vec3(ray, -1.) * home;
    vec2 w = (e + r * (14. - e.z) / r.z).xy + vec2(${CX}, ${CY}), q = max(open.xy - w, w - open.zw);
    lit = 1. - smoothstep(0., 7., max(q.x, q.y));
  }
  vec2 m = gl_FragCoord.xy / px - .5;
  col = vec4(c.rgb * mix(1. - .58 * dim, 1., lit) * (1. - .2 * dot(m, m)), c.a);
}`;
const prog = gl.createProgram();
for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src); gl.compileShader(sh); gl.attachShader(prog, sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(sh));
}
gl.linkProgram(prog); gl.useProgram(prog);
const U = {};
for (const n of ['turn', 'lens', 'box', 'flen', 'home', 'open', 'dim', 'wall', 'soft', 'px']) U[n] = gl.getUniformLocation(prog, n);
gl.uniformMatrix3fv(U.home, true, home);
gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
gl.clearColor(.72, .64, .53, 1);

let parts = null;                                                    // filled once everything has arrived
function part([name, x, y, nx, ny, st, from], img, depth) {
  const v = new Float32Array((nx + 1) * (ny + 1) * 3), t = new Uint32Array(nx * ny * 6);
  let a = 0, b = 0;
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const k = j * (nx + 1) + i;
    v[a++] = x + i * st; v[a++] = y + j * st; v[a++] = depth[from + k] / 6;
    if (i < nx && j < ny) { t.set([k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1], b); b += 6; }
  }
  const vao = gl.createVertexArray(), tex = gl.createTexture(), slot = gl.getAttribLocation(prog, 'p');
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(slot); gl.vertexAttribPointer(slot, 3, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, t, gl.STATIC_DRAW);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE);
  return { vao, tex, n: t.length, name, box: [x, y, nx * st, ny * st], wall: { shell: 1, near: 2 }[name] || 0 };
}

/* ---------- the opening ---------- */
const root = document.documentElement, pause = ms => new Promise(r => setTimeout(r, ms));
let got = 0;                                                         // files that have arrived
const name = document.querySelector('.name');
for (const w of name.querySelectorAll('span')) w.innerHTML = [...w.textContent].map(c => `<s data-c="${c}">${c}</s>`).join('');
[...name.querySelectorAll('s')].forEach((l, i) => l.style.setProperty('--n', i));
function fit() {                                                     // the name fills the width, less a margin each side: one line, or two on a phone
  const last = name.lastElementChild, phone = innerWidth < 700;
  name.style.fontSize = '100px'; last.style.fontSize = '';
  const w = [...name.children].map(e => e.offsetWidth);
  if (phone) {                                                       // both lines start and end together, the dot included, with the same margin either side
    last.style.fontSize = .95 * w[0] / w[1] + 'em';                   // .95: less the space either side of bigger letters
    name.style.fontSize = 100 * (innerWidth - 48) / (w[0] * .963) + 'px';
  } else name.style.fontSize = 100 * (innerWidth - 2 * Math.max(32, innerWidth * .07)) / (w[0] + w[1] + 22) + 'px';
  name.style.marginTop = -name.offsetHeight / 2 + 'px';
  name.style.setProperty('--up', -(innerHeight + name.offsetHeight) / 2 + 'px');
}
async function intro(loading) {
  view.inert = true;                                                 // nothing to reach by keyboard until the room is in
  const font = document.fonts.load('100px "Hedvig Letters Serif"', 'Expressed Intent');
  await Promise.race([font, pause(1200)]).catch(() => {});
  font.then(fit, () => {});                                          // on a slow line it lands after the name has started: measure again
  fit(); addEventListener('resize', fit);
  name.classList.add('go');
  const count = document.querySelector('.bits b'), t0 = performance.now(), least = calm ? 300 : 2150;   // long enough for the last letter to land
  let shown = 0;
  await new Promise(done => (function step(now) {
    const real = got / (LAYERS.length + 1), most = Math.min(1, (now - t0) / least);
    shown += (Math.min(real, most) - shown) * .14;
    const full = parts && most === 1;
    count.textContent = (full ? 100 : Math.min(99, Math.round(shown * 100))) + '%';
    full ? done() : requestAnimationFrame(step);
  })(t0));
  await loading; await pause(calm ? 0 : 180);
  root.classList.add('out');
  await pause(calm ? 30 : 1180);
  removeEventListener('resize', fit);
  root.classList.add('in'); root.classList.remove('out'); view.inert = reading();
}

async function load() {
  const get = async ([n]) => { const i = new Image(); i.src = `${HERE}room/${n}.webp?v=14`; await i.decode(); got++; return i; };
  const [depth, ...imgs] = await Promise.all([fetch(HERE + 'room/depth.bin?v=14').then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(b => { got++; return b; }), ...LAYERS.map(get)]);
  const d = new Uint16Array(depth);
  parts = LAYERS.map((l, i) => part(l, imgs[i], d));
  drawn = ''; root.classList.add('ready');
}
function paint(t, x, y, zoom) {
  if (!parts) return;
  gl.viewport(0, 0, canvas.width, canvas.height);
  const q = 1 - .58 * dim; gl.clearColor(.72 * q, .64 * q, .53 * q, 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.uniformMatrix3fv(U.turn, true, since(t));
  gl.uniform4f(U.lens, 2 / vw, -2 / vh, x, y); gl.uniform1f(U.flen, s * DIST * zoom);
  gl.uniform2f(U.px, canvas.width, canvas.height); 
  for (const p of parts) {
    const book = shining?.look.includes(p.name);
    if (p.name === 'red' && about.up || p.name.startsWith('note') && notes.away) continue;      // it has left the table, or the sofa
    gl.uniform1f(U.dim, book ? dim * (1 - glow) : dim);
    if (p.wall > 1) gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.uniform4fv(U.box, p.box); gl.uniform1f(U.wall, p.wall);
    gl.bindTexture(gl.TEXTURE_2D, p.tex); gl.bindVertexArray(p.vao);
    gl.uniform1f(U.soft, 0); gl.drawElements(gl.TRIANGLES, p.n, gl.UNSIGNED_INT, 0);
    if (p.wall) continue;
    gl.depthMask(false); gl.uniform1f(U.soft, 1);                    // soft edges go on after, without hiding what is drawn next
    gl.drawElements(gl.TRIANGLES, p.n, gl.UNSIGNED_INT, 0); gl.depthMask(true);
  }
}

// the frames come from the list in the page, which is also what shows without scripting; here they are clear panes over the render
const faces = [];
const frames = [...document.querySelectorAll('#list .frame')].map(b => {
  const d = { details: $(b.getAttribute('aria-describedby')) };
  for (const k of 'xywh') d[k] = +b.dataset[k];
  b.className = 'f'; b.d = d;
  b.style.cssText = `width:${d.w}px;height:${d.h}px`;
  faces.push([b, ' ' + at(d.x, d.y, 14)]);
  $('pics').append(b); return b;
});

// the books on the table: a pane standing along the black one’s spine
// Focus moves by itself when the magazine opens and closes. Only someone finding their way by keyboard needs to see where it went, and Escape alone is not that.
addEventListener('pointerdown', () => document.documentElement.classList.add('pointer'), true);
addEventListener('keydown', e => { if (!['Escape', 'Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) document.documentElement.classList.remove('pointer'); }, true);
const stack = document.createElement('button');
stack.type = 'button'; stack.className = 'f prop stack'; stack.ariaLabel = 'About us: open the book'; stack.ariaHasPopup = 'dialog';
stack.innerHTML = '<span aria-hidden="true">About us</span>';
stack.look = ['books', 'red']; stack.d = { x: 1640, y: 0, w: 300, h: 0 };                       // roughly where they sit against the wall, for turning to them
faces.push([stack, ` ${at(1088, 1723, 1531)} rotateY(17.2deg)`]);
$('pics').append(stack); frames.push(stack);
// the notebook on the sofa: a pane standing along its near edge
const note = document.createElement('button');
note.type = 'button'; note.className = 'f prop note'; note.ariaLabel = 'How we work: open the notebook'; note.ariaHasPopup = 'dialog';
note.innerHTML = '<span aria-hidden="true">How we work</span>';
note.look = ['note']; note.d = { x: 2462, y: 0, w: 342, h: 0, down: .85 };              // well in front of the wall, so turn further for it, and look down
faces.push([note, ` ${at(2042, 1782, 1398)} rotateY(-14deg)`]);
$('pics').append(note); frames.push(note);

/* ---------- the camera ---------- */
let vw, vh, s, half, roam, drawn = '', dim = 0, glow = 0;           // s: screen pixels per room unit at the wall
let mx = 0, my = 0;                                   // where the pointer (or a drag, or the keys) asks to look, -1 to 1
let on = null, touch = false, pinned = false, drag = null, swallow = false, px = -1, py = -1;
let want = null, wantAt = 0, last = 0, shining = null;      // shining: the magazine or the notebook, while it is pointed at
const cur = { x: 0, y: 0 }, focus = { x: 0, y: 0 }, shift = { x: 0, y: 0 };
const spread = () => 370 + Math.max(0, (3100 * s - vw) / 2 / s);   // how far to walk sideways, more on narrow screens
const FREE = matchMedia('(hover: none)').matches, TALL = FREE ? 560 : 420;   // and how far up and down: a finger or a phone gets to see ceiling and floor
const rise = v => FREE ? v * TALL : v < 0 ? v * 150 : v * v * TALL;      // a mouse: a little way up, and down to the table without the lower frames running off on the way
const lookY = v => clamp(v, Math.max(-1, (CY - roam.up - VY) / TALL), Math.min(1, (CY + roam.down - VY) / TALL));   // no further than the picture goes, so turning back answers at once
const eye = () => ({ x: clamp(VX + cur.x * half + shift.x, CX - roam.x, CX + roam.x), y: clamp(VY + rise(cur.y) + shift.y, CY - roam.up, CY + roam.down) });

function size() {
  vw = innerWidth; vh = innerHeight; s = Math.max(vh / 800, vw / 1900) * SHOT.f / DIST; half = spread();
  const edge = (n, v) => Math.max(0, (n - 155) * DIST / SHOT.f - v / 2 / s);      // how far the view can slide before the render runs out
  roam = { x: edge(SHOT.w / 2, vw), up: edge(SHOT.cy, vh), down: edge(SHOT.h - SHOT.cy, vh) };
  const k = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(vw * k); canvas.height = Math.round(vh * k); drawn = '';
  for (const e of [$('pics'), $('top')]) e.style.perspective = s * DIST + 'px';
  if (on) { const b = on, p = pinned; close(); open(b, p); for (const a of $('top').getAnimations({ subtree: true })) a.finish(); }   // the same card, moved: no need to play it again
}
// Two fingers pull the room closer or push it away. Between OUT and IN it goes with them and stays where it is left; past that it gives less and less,
// never passes NEAR or FAR, and eases back once let go. The camera stands 21 feet from the wall; FAR is 11 feet further back.
const IN = 1.15, NEAR = 1.28, OUT = .75, FAR = 21 / 32, fingers = new Map();
const lens = { z: 1, v: 0, x: 0, y: 0 };                          // how close, how fast that is changing, and how far the fingers have slid the picture
let pinch = null, kept = 1;                                        // kept: the zoom it was left at
const give = (v, most) => most > 0 ? most * (1 - Math.exp(-v / most)) : 0;
function spread2() { const [a, b] = [...fingers.values()]; return { d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), x: (a.x + b.x) / 2 - vw / 2, y: (a.y + b.y) / 2 - vh / 2 }; }
// how far the picture reaches from its middle, on screen and a little short of its edge; and the smallest it may be drawn and still fill the screen
const reach = () => { const k = s * DIST / SHOT.f; return { x: (SHOT.w / 2 - 155) * k, up: (SHOT.cy - 155) * k, down: (SHOT.h - SHOT.cy - 155) * k }; };
const least = () => { const r = reach(); return Math.min(1, Math.max(vw / 2 / r.x, vh / (r.up + r.down))); };
const free = () => on || reading() ? [1, 1] : [Math.max(OUT, least()), IN];      // with a card or the magazine open the zoom only stretches, so there is always normal-sized text to read
function grab() { const n = spread2(); pinch = { d: n.d, z: lens.z, x: (n.x - lens.x) / lens.z, y: (n.y - lens.y) / lens.z }; }      // x, y: the spot of the picture between the fingers, which stays there
function letGo() {
  const [lo, hi] = free();
  pinch = null;
  if (on) return;
  kept = clamp(lens.z, lo, hi);
  mx = clamp(mx - lens.x / lens.z / (half * s), -1, 1); my = lookY(my - lens.y / lens.z / (TALL * s));      // the camera takes over what the fingers slid, as fast as lens.x and y run out
}
function stretch(dt) {
  const [lo, hi] = free();
  if (pinch) {
    const n = spread2(), z = pinch.z * n.d / pinch.d, far = Math.max(FAR, least());
    const to = z > hi ? hi + give(z - hi, NEAR - hi) : z < lo ? lo - give(lo - z, lo - far) : z;
    lens.z += (to - lens.z) * (1 - Math.exp(-dt / 30)); lens.v = 0;
    lens.x = n.x - pinch.x * lens.z; lens.y = n.y - pinch.y * lens.z;
    return;
  }
  const to = clamp(kept, lo, hi), off = lens.z - to, run = Math.exp(-dt / (calm ? 1 : 240));
  if (calm) lens.z = to;
  else { lens.v += (-190 * off - 20 * lens.v) * dt / 1000; lens.z += lens.v * dt / 1000; }
  if (Math.abs(lens.z - to) < .0004 && Math.abs(lens.v) < .008) { lens.z = to; lens.v = 0; }
  lens.x = Math.abs(lens.x) < .05 ? 0 : lens.x * run; lens.y = Math.abs(lens.y) < .05 ? 0 : lens.y * run;
}

// Looking around turns the camera a little and slides the picture, the way a shift lens does
function pose(draw = true) {                                 // draw = false: only lay out the card and frames, to measure them
  const e = eye(), yaw = SHOT.yaw + cur.x * SWING.x, pitch = SHOT.pitch + cur.y * SWING.y, x = (CX - e.x) * s, y = (CY - e.y) * s;
  const near = draw ? lens.z : 1, r = reach();
  let X = x, Y = y;
  if (draw) { X = clamp(x * near + lens.x, vw / 2 - r.x * near, r.x * near - vw / 2); Y = clamp(y * near + lens.y, vh / 2 - r.down * near, r.up * near - vh / 2); }      // never past the edge of the picture
  const key = [yaw, pitch, X, Y, near, dim, glow, about.time, notes.time].map(n => n.toFixed(3)).join();
  if (key === drawn) return;
  drawn = key;
  const t = `rotateX(${-pitch}deg) rotateY(${yaw}deg) scale3d(${s},${s},${s}) translate3d(${-CX}px,${-CY}px,0)`;
  for (const n of ['pics', 'top']) $(n).style.transform = `translate(${X}px,${Y}px)` + (near === 1 ? '' : ` scale(${near})`);
  for (const [f, own] of faces) f.style.transform = t + own;
  for (const c of [card, ghost]) if (c?.own) c.style.transform = t + c.own;
  if (!draw) return;
  const t3 = turn(yaw, pitch), c = (notes.up ? notes : about).pose({ turn: t3, x: X, y: Y, s: s * near, vw, vh, CX, CY, DIST }), z = c.zoom;
  paint(t3, (X - c.x) * z + c.x, (Y - c.y) * z + c.y, z * near);          // closing in on the books
}

/* ---------- opening a project ---------- */
let unfolding = [], ghost = null;                             // ghost: a copy of the card that is leaving, so the next one can open meanwhile
// The card starts as a see-through blue rectangle of its frame's shape, right behind the frame; it slides out while one line draws its border, then opens to full size, turning solid as its words fade in.
// Everything is in the card's own pixels. Played backwards, it is also how a card leaves.
const UNFOLD = 450;                                           // ms, from behind the frame to a card you can read
function unfold(el, { w, h, start, out, clip }) {
  const panel = el.firstChild, [page, trace] = panel.children, slide = 'cubic-bezier(.3,0,.15,1)', spread = 'cubic-bezier(.3,0,.1,1)', T = UNFOLD, mid = .52;
  const at = ([x, y, W, H], r) => ({ left: x + 'px', top: y + 'px', width: W + 'px', height: H + 'px', borderRadius: r + 'px' });
  const still = ([x, y]) => ({ left: -x + 'px', top: -y + 'px' });    // the words stay put while the panel opens around them
  const play = (e, frames) => e.animate(frames, { duration: T, fill: 'both' });
  const glass = { backgroundColor: 'rgba(70,140,255,.26)', borderColor: 'rgba(140,196,255,0)', boxShadow: '0 8px 20px rgba(15,10,6,0), 0 28px 56px rgba(15,10,6,0)' }, solid = { backgroundColor: '#15181e', borderColor: '#3b3d42', boxShadow: '0 8px 20px rgba(15,10,6,.32), 0 28px 56px rgba(15,10,6,.4)' };   // as .panel in style.css
  // The line: two halves that leave the frame's side together and meet on the far side just before the panel opens. From there it is a plain outline, which can grow.
  const W = start[2] - 2, H = start[3] - 2, L = W + H - 3, line = e => `inset 0 0 0 ${e}px #8cc4ff`, ends = (n, back) => back ? [n - .75, .75] : [.75, n - .75];   // less the panel's own edge
  const flat = Math.abs(out[1] - start[1]) < 1, [near, far] = flat ? ends(W, out[0] < start[0]) : ends(H, out[1] < start[1]);
  [.75, (flat ? H : W) - .75].forEach((q, i) => trace.children[i].setAttribute('d', flat ? `M${near} ${H / 2}V${q}H${far}V${H / 2}` : `M${W / 2} ${near}H${q}V${far}H${W / 2}`));
  const hide = s => `inset(${s.map(n => n.toFixed(1) + 'px').join(' ')})`;
  return [
    play(panel, [{ ...at(start, 2), easing: slide }, { ...at(out, 2), offset: mid, easing: spread }, at([0, 0, w, h], 8)]),
    // Each fade shares its animation with something the browser must lay out. Fades alone are handed to the graphics chip, and on a slow machine
    // they would run ahead: words with no paper behind them.
    play(page, [{ ...still(start), opacity: 0, easing: slide }, { ...still(out), offset: mid, easing: spread }, { opacity: 0, offset: mid + .14 }, { opacity: 1, offset: .92 }, { ...still([0, 0]), opacity: 1 }]),
    play(panel, [{ ...glass }, { ...glass, offset: mid + .08 }, { ...solid, offset: .86 }, { ...solid }]),
    play(trace, [{ opacity: 1, top: 0, boxShadow: line(0) }, { boxShadow: line(0), offset: mid }, { boxShadow: line(1.5), offset: mid + .001 }, { opacity: 1, offset: mid + .16 }, { opacity: 0, offset: .88 }, { opacity: 0, top: '.01px', boxShadow: line(1.5) }]),
    ...[...trace.children].map(p => play(p, [{ strokeDasharray: `${L} ${L}`, strokeDashoffset: L, opacity: 1 }, { strokeDashoffset: L, offset: .05, easing: 'cubic-bezier(.4,0,.2,1)' }, { strokeDashoffset: 0, offset: mid - .03 }, { opacity: 1, offset: mid }, { opacity: 0, offset: mid + .001 }, { strokeDasharray: `${L} ${L}`, strokeDashoffset: 0, opacity: 0 }])),
    play(el, [{ clipPath: hide(clip) }, { clipPath: hide(clip), offset: mid }, { clipPath: hide([-90, -90, -90, -90]), offset: mid + .01 }, { clipPath: hide([-90, -90, -90, -90]) }]),   // what is still behind the frame doesn't show
  ];
}
function leave() {
  ghost?.remove(); ghost = null;
  if (calm) return;
  const t = unfolding[0]?.currentTime ?? UNFOLD, g = ghost = card.cloneNode(true);
  g.removeAttribute('id'); g.className = 'card'; g.inert = true; g.ariaHidden = 'true'; g.own = card.own;
  card.before(g);
  const all = unfold(g, card.fold);
  for (const a of all) { a.currentTime = t; a.updatePlaybackRate(-2); }
  all[0].onfinish = () => { g.remove(); if (ghost === g) ghost = null; };
}
function open(b, pin = false) {
  if (on === b) { pinned = pinned || pin; return; }
  for (const a of unfolding) a.cancel();
  unfolding = [];
  if (on) { if (!on.book) leave(); on.classList.remove('on'); }
  if (b.book) {                                               // these only light up; a click opens them
    on = b; pinned = pin; want = null; b.classList.add('on');
    card.classList.remove('show', 'hold'); card.inert = true; focus.x = focus.y = 0; held.x = px; held.y = py;
    gl.uniform4f(U.open, 1e5, 1e5, 1e5, 1e5);
    view.classList.add('lit'); hint.classList.add('gone'); b.book.warm();
    return;
  }
  const d = b.d, k = 1 / s;
  on = b; pinned = pin; want = null; b.classList.add('on');
  gl.uniform4f(U.open, b.d.x, b.d.y, b.d.x + b.d.w, b.d.y + b.d.h);
  card.style.height = '';
  card.innerHTML = `<div class="panel"><div class="page">${d.details.innerHTML}</div><svg class="trace" aria-hidden="true"><path/><path/></svg></div>`;
  card.inert = false;
  card.classList.toggle('hold', !!card.querySelector('a'));   // only a card with links needs to be reachable
  const cw = card.offsetWidth * k, ch = card.offsetHeight * k, R = d.x + d.w, B = d.y + d.h;
  let x, y;
  let back = () => {};
  held.x = px; held.y = py;
  focus.x = focus.y = 0;
  if (vw < 700) {                                             // phones: card under the frame, and walk over to both
    x = d.x + d.w / 2 - cw / 2; y = (B + 30 + ch + d.y) / 2 - CY > roam.down ? d.y - 30 - ch : B + 30;   // or over it, when it hangs low
    const px = touch ? mx : cur.x, py = touch ? my : cur.y, r = turn(SHOT.yaw + px * SWING.x, SHOT.pitch + py * SWING.y);
    const u = d.x + d.w / 2 - CX, v = (Math.min(d.y, y) + Math.max(B, y + ch)) / 2 - CY, n = DIST / (DIST - r[6] * u - r[7] * v);   // where that middle lands once the room has turned
    focus.x = CX + (r[0] * u + r[1] * v) * n - VX - px * half;
    focus.y = CY + (r[3] * u + r[4] * v) * n + 36 * k - VY - rise(py);
  } else {
    const was = { ...cur };
    back = () => { Object.assign(cur, was); drawn = ''; };   // measure where the room will come to rest, not mid-glide
    cur.x = mx; cur.y = my;
    const e = eye(), right = e.x + vw / 2 * k * .92, v = vh / 2 * k * .86;
    const before = d.x - 34 - cw, after = R + 34;              // frames left of Map the Reel open to the left, where the card fits
    x = (d.x + d.w / 2 < 1000 ? before > e.x - (vw / 2 + 16) * k : after + cw >= right) ? before : after;
    y = clamp((d.y + B - ch) / 2, e.y - v, Math.max(e.y - v, e.y + v - ch));
  }
  const hang = () => { card.own = ` ${at(x, y, 12)} scale(${k})`; drawn = ''; pose(false); };
  hang();
  if (vw >= 700) for (let i = 0; i < 2; i++) {                // perspective can push a corner off screen: bring it back
    const r = card.getBoundingClientRect(), m = 14;
    x += (Math.max(0, m - r.left) - Math.max(0, r.right - vw + m)) * k;
    y += (Math.max(0, m - r.top) - Math.max(0, r.bottom - vh + m)) * k;
    hang();
  }
  back(); drawn = ''; pose();                                 // and straight back to where the room really is, before anything shows
  const X = (d.x - x) * s, Y = (d.y - y) * s, W = d.w * s, H = d.h * s, w = card.offsetWidth, h = card.offsetHeight, far = -4000;   // the frame, seen from the card
  const side = y > B ? 2 : y + ch < d.y ? 0 : x < d.x ? 3 : 1;         // the card is above, to the right of, below or to the left of its frame
  card.style.height = h + 'px';
  card.fold = { w, h, start: [X, Y, W, H],
    out: [[X, h - H, W, H], [0, Y, W, H], [X, 0, W, H], [w - W, Y, W, H]][side],
    clip: [[far, far, h - Y, far], [far, far, far, X + W], [Y + H, far, far, far], [far, w - X, far, far]][side] };
  unfolding = calm ? [] : unfold(card, card.fold);
  card.classList.add('show'); view.classList.add('lit'); hint.classList.add('gone');
}
function close() {
  if (!on) return;
  if (card.contains(document.activeElement)) { quiet = true; on.focus({ preventScroll: true }); quiet = false; }
  if (!on.book) leave();
  on.classList.remove('on'); view.classList.remove('lit'); card.classList.remove('show', 'hold'); card.inert = true;
  on = want = null; pinned = false; focus.x = focus.y = 0;
}

let near = 0, wait = 0;
const held = { x: 0, y: 0 };                                  // where the pointer was when the card opened
const beside = (e, n) => { const r = e.getBoundingClientRect(); return px > r.left - n && px < r.right + n && py > r.top - n && py < r.bottom + n; };
const toCard = () => { const r = card.getBoundingClientRect(); return Math.hypot(Math.max(r.left - px, 0, px - r.right), Math.max(r.top - py, 0, py - r.bottom)); };

// what the mouse is resting on; short waits keep things calm while crossing frames
function look(now) {
  if (reading() || touch || pinned || drag || px < 0 || !root.classList.contains('in')) return;
  if (on && px === held.x && py === held.y) { want = null; return; }   // the room may glide on under a resting pointer: that isn't leaving
  const hit = document.elementFromPoint(px, py);
  let over = hit?.closest('#card') ? on : hit?.closest('.f') || null;
  if (!over && on && beside(on, on.book ? 8 : 28)) over = on;
  if (over === on) { want = null; near = toCard(); return; }
  if (on && card.classList.contains('hold')) {                // heading for the card's links: don't switch on the way
    const gap = toCard();
    if (gap < near - .5) { near = gap; want = null; wait = now + 120; }
    if (now < wait) return;
  }
  if (!want || want.el !== over) { want = { el: over }; wantAt = now + (over ? on ? 150 : 90 : 240); }
  else if (now >= wantAt) { over ? open(over) : close(); want = null; }
}

// the room follows the mouse at the same pace whether or not a project is open
function tick(now) {
  const dt = Math.min(50, now - last), k = 1 - Math.exp(-dt / (calm ? 1 : 240));
  last = now;
  const q = drag?.moved ? 1 - Math.exp(-dt / 70) : k;          // stay close under a finger, glide otherwise
  cur.x += (mx - cur.x) * q; cur.y += (my - cur.y) * q;
  shift.x += (focus.x - shift.x) * k; shift.y += (focus.y - shift.y) * k;
  stretch(dt); about.tick(dt); notes.tick(dt);
  const to = on || reading() ? 1 : 0, lit = on?.book && !reading() ? 1 : 0;
  if (lit) shining = on;
  glow = lit || (notes.up && !notes.away ? 1 : about.up || notes.up ? 0 : glow * Math.exp(-dt / 110) * (dim > .004));
  dim = Math.abs(to - dim) < .004 ? to : dim + (to - dim) * (1 - Math.exp(-dt / (calm ? 1 : 110)));
  look(now); pose();
  requestAnimationFrame(tick);
}

/* ---------- the magazine and the notebook ---------- */
const landed = b => () => {                                    // called once it is back in its place
  view.inert = false; document.querySelector('.plates').inert = false;
  quiet = true; b.focus({ preventScroll: true }); quiet = false;
};
const about = stack.book = makeAbout(calm, landed(stack)), notes = note.book = makeNotes(calm, landed(note));
const reading = () => about.open || notes.open;
function read(book) {
  if (about.up || notes.up) return;                            // one is still on its way back
  close(); drag = pinch = null; fingers.clear(); mx = cur.x; my = cur.y;                // hold the room still from here
  gl.uniform4f(U.open, 1e5, 1e5, 1e5, 1e5);                   // no frame stays lit
  view.inert = true; document.querySelector('.plates').inert = true;
  book.start();
}

/* ---------- pointer, touch, keys ---------- */
const PULL = 2, FLICK = 260;                                 // the room moves twice as far as the finger; and how long a swipe carries on, in ms
const drags = e => e.pointerType !== 'mouse' || calm;         // with reduced motion the mouse drags instead of steering
addEventListener('pointermove', e => {
  if (reading()) return;
  if (e.pointerType === 'mouse') {
    px = e.clientX; py = e.clientY;
    touch = pinned = false;
    if (!calm) { mx = px / vw * 2 - 1; my = py / vh * 2 - 1; }
  }
  if (fingers.has(e.pointerId)) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch || !drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.moved) {
    if (Math.hypot(dx, dy) < 8) return;
    drag.moved = true; close(); hint.classList.add('gone');
  }
  mx = clamp(drag.mx - dx * PULL / (half * s), -1, 1); my = lookY(drag.my - dy * PULL / (TALL * s));
  const t = e.timeStamp, d = Math.max(1, t - drag.t), f = Math.min(1, d / 40);   // how fast the finger is going, in pixels a millisecond
  drag.vx += ((e.clientX - drag.lx) / d - drag.vx) * f; drag.vy += ((e.clientY - drag.ly) / d - drag.vy) * f;
  drag.lx = e.clientX; drag.ly = e.clientY; drag.t = t;
});
view.addEventListener('pointerdown', e => {
  swallow = false;
  if (e.pointerType !== 'mouse') touch = true;
  if (e.pointerType === 'touch') {
    if (e.isPrimary) { fingers.clear(); pinch = null; }        // a fresh touch: forget any finger whose lift was never reported
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.size > 1) {
      if (fingers.size === 2) {
        grab(); drag = null; mx = cur.x; my = cur.y; hint.classList.add('gone');
      }
      swallow = true; return;
    }
  }
  if (!drags(e) || e.target.closest('#card')) return;
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, mx, my, moved: false, lx: e.clientX, ly: e.clientY, t: e.timeStamp, vx: 0, vy: 0 };
});
const lift = e => { if (fingers.delete(e.pointerId) && fingers.size < 2 && pinch) letGo(); };
addEventListener('pointerup', e => {
  const two = !!pinch || swallow && !drag; lift(e);
  if (drag?.moved && !calm && e.timeStamp - drag.t < 80) {     // let go mid-swipe and the room carries on a little
    mx = clamp(mx - drag.vx * FLICK / (half * s), -1, 1); my = lookY(my - drag.vy * FLICK / (TALL * s));
  }
  swallow = two || !!drag?.moved; drag = null; });
addEventListener('pointercancel', e => { lift(e); drag = null; });
for (const n of ['gesturestart', 'gesturechange']) view.addEventListener(n, e => e.preventDefault());      // iPhones: the room zooms, not the page
document.documentElement.addEventListener('pointerleave', () => {
  px = -1;
  if (touch || pinned || reading()) return;
  close(); if (!calm) mx = my = 0;
});
view.addEventListener('dragstart', e => e.preventDefault());
view.addEventListener('click', e => {
  if (swallow && e.detail) { swallow = false; e.preventDefault(); return; }      // detail is 0 for a click made with the keyboard
  if (e.target.closest('#card')) return;
  const b = e.target.closest('.f');
  if (!b) { close(); return; }
  if (b.book) { read(b.book); return; }
  if (touch && e.detail && on !== b) { e.preventDefault(); open(b, true); return; }   // first tap opens the card, second follows the link
  if (!b.href) open(b);
});

// Tab walks the frames, then into the open card; arrows look around; Escape closes
let quiet = false;
for (const b of frames) b.addEventListener('focus', () => {
  if (quiet || !b.matches(':focus-visible')) return;
  px = -1;
  if (on !== b) close();
  mx = clamp((b.d.x + b.d.w / 2 - VX) / 1250, -1, 1); my = lookY(b.d.down || 0);
  cur.x = mx; cur.y = my;
  open(b, true);
});
addEventListener('keydown', e => {
  if (reading()) return;                                     // book.js has the keys
  const step = { ArrowLeft: [-.3, 0], ArrowRight: [.3, 0], ArrowUp: [0, -.5], ArrowDown: [0, .5] }[e.key];
  if (step) { e.preventDefault(); close(); px = -1; hint.classList.add('gone'); mx = clamp(mx + step[0], -1, 1); my = clamp(my + step[1], -1, 1); }
  if (e.key === 'Escape') { close(); px = -1; }
  if (e.key !== 'Tab' || !on) return;
  const links = on.book ? [] : [...card.querySelectorAll('a')], i = links.indexOf(document.activeElement);
  const go = t => { e.preventDefault(); t.focus({ preventScroll: true }); };
  if (document.activeElement === on && !e.shiftKey && links[0]) go(links[0]);
  else if (i === 0 && e.shiftKey) { quiet = true; go(on); quiet = false; }
  else if (i >= 0 && i === links.length - 1 && !e.shiftKey) {
    const next = frames[frames.indexOf(on) + 1];
    if (!next) close();
    go(next || document.querySelector('.plates a'));
  }
});
view.addEventListener('focusout', e => { if (pinned && !touch && e.relatedTarget && !view.contains(e.relatedTarget)) close(); });
view.addEventListener('scroll', () => { view.scrollTop = view.scrollLeft = 0; });

/* ---------- tilting a phone ---------- */
// The phone is a window onto the room: point it further right and you see further right. Each reading is compared with the one before, so there is
// no "level" to hold it at, dragging still works alongside, and turning back at the edge of the room answers at once.
const hand = matchMedia('(hover: none)').matches, tiltable = hand && !calm && 'DeviceOrientationEvent' in window;
const TILT = { x: Math.sin(25 * Math.PI / 180), y: Math.sin(16 * Math.PI / 180) };   // how far to turn it to see from the middle to either end
let was = null, tilted = 0, heldAt = null;
function onTilt(e) {
  if (reading() || e.beta === null || e.gamma === null) return;
  const r = Math.PI / 180, a = (e.alpha || 0) * r, b = e.beta * r, g = e.gamma * r, o = (screen.orientation?.angle ?? window.orientation ?? 0) * r;
  const cA = Math.cos(a), sA = Math.sin(a), cB = Math.cos(b), sB = Math.sin(b), cG = Math.cos(g), sG = Math.sin(g), cO = Math.cos(o), sO = Math.sin(o);
  const X = [cA * cG - sA * sB * sG, sA * cG + cA * sB * sG, -cB * sG], Y = [-cB * sA, cA * cB, sB];      // the phone's own right and top, in the world
  const now = {
    right: X.map((n, i) => cO * n - sO * Y[i]), up: X.map((n, i) => sO * n + cO * Y[i]),                 // the same for the screen, whichever way round it is
    back: [-(cA * sG + cG * sA * sB), -(sA * sG - cA * cG * sB), -cB * cG], t: e.timeStamp, o,           // and where its back points
  };
  const p = was, dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  was = now;
  if (!p || p.o !== o || now.t - p.t > 500 || drag || pinch || !root.classList.contains('in')) return;
  const dx = dot(p.right, now.back), dy = -dot(p.up, now.back);
  if (Math.hypot(dx, dy) > .4) return;                         // a jump in the reading, not a movement
  let x = clamp(mx + dx / TILT.x, -1, 1), y = lookY(my + dy / TILT.y);
  if (on) {                                                    // reading a card: the room still sways, but not so far that the card leaves the screen
    if (heldAt?.b !== on) heldAt = { b: on, x: mx, y: my };
    const far = clamp((vw - card.offsetWidth) / 2 - 8, 6, 60) / (half * s);
    x = clamp(x, heldAt.x - far, heldAt.x + far); y = clamp(y, heldAt.y - 38 / TALL, heldAt.y + 38 / TALL);
  } else heldAt = null;
  mx = x; my = y; touch = true;
  if (!tilted) hint.textContent = 'Tilt or drag to look around. Tap a frame.';
  tilted += Math.hypot(dx, dy);
  if (tilted > .6) hint.classList.add('gone');
}
if (tiltable) {
  const listen = () => addEventListener('deviceorientation', onTilt), button = $('tilt'), ask = DeviceOrientationEvent.requestPermission?.bind(DeviceOrientationEvent);
  if (!ask) listen();
  else {                                                       // iPhones want a tap first, unless they have already said yes
    const offer = () => { button.hidden = false; hint.hidden = true; };
    ask().then(a => a === 'granted' ? listen() : offer(), offer);
    button.addEventListener('click', async () => {
      const a = await ask().catch(() => 'denied');
      button.hidden = true; hint.hidden = false;
      if (a === 'granted') { hint.textContent = 'Tilt or drag to look around. Tap a frame.'; listen(); }
    });
  }
}

if (calm || matchMedia('(hover: none)').matches) hint.textContent = calm && !matchMedia('(hover: none)').matches ? 'Drag to look around. Stop at a frame.' : 'Drag to look around. Tap a frame.';
addEventListener('resize', size);
size();
const loading = load();
intro(loading).catch(() => {});
loading.catch(e => { console.error(e); location.replace('?plain'); });   // the page then shows the plain list
canvas.addEventListener('webglcontextlost', e => e.preventDefault());
canvas.addEventListener('webglcontextrestored', () => location.reload());
requestAnimationFrame(tick);
})();
