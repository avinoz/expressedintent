(() => {
const $ = id => document.getElementById(id);
const view = $('view'), card = $('card'), hint = $('hint');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
let room = $('walls');

/* ---------- the room ---------- */
// room space: the picture wall is z=0, the floor is y=2200, the corner is x=2950, z comes toward you
const CX=1400,CY=1130,FLOOR=2200,CORNER=2950;
// Faces are drawn in the order they are added, back to front, and each carries the whole camera transform.
// (Chrome loses surfaces when it has to sort this many in one shared 3D scene.)
const faces=[];let turned='';
const layer=(turn='')=>{turned=turn};
const add=e=>{faces.push([e,turned+' '+e.style.transform]);room.append(e)};
const put=(n,w,h,t)=>{const e=document.createElement('div');e.className='p';e.style.cssText=`width:${w}px;height:${h}px;background-image:url(room/${n}.webp);transform:${t}`;add(e);return e};
const at=(x,y,z)=>`translate3d(${x}px,${y}px,${z}px)`;
const flat=(c,w,h,t)=>{const e=put('x',w,h,t);e.style.background=c;return e};
layer();put('wall',5200,3100,at(CORNER-5200,FLOOR-3100,0));
layer();put('right',2400,3100,at(CORNER,FLOOR-3100,0)+' rotateY(-90deg)');
layer();put('floor',5200,2400,at(CORNER-5200,FLOOR,0)+' rotateX(90deg)');

// the frames come from the list in the page, which is also what shows without scripting
layer(); room = $('pics');
const frames = [...document.querySelectorAll('#list .frame')].map(b => {
  const d = { details: $(b.getAttribute('aria-describedby')) };
  for (const k of 'xywh') d[k] = +b.dataset[k];
  b.className = 'f'; b.d = d;
  b.style.cssText = `width:${d.w + 60}px;height:${d.h + 60}px;transform:${at(d.x - 40, d.y - 20, 10)}`;
  add(b); return b;
});

// bookcase, a real box
room=$('front');layer();put('case',1300,700,at(-420,1500,330));
flat('#a06b42',1300,330,at(-420,1500,0)+' rotateX(90deg)').style.border='5px solid #3a2f28';
flat('#6b4327',330,700,at(-420,1500,0)+' rotateY(-90deg)').style.border='5px solid #3a2f28';
layer();put('books',420,158,at(330,1342,200));
// solid furniture: a rounded outline pushed back into depth, every side its own face
const shade=(c,k)=>'rgb('+c.map(v=>Math.round(v*k)).join()+')',INK='#3a2f28';
function solid(x,y,w,h,z,d,r,col,extra=''){
 const pts=[];const arc=(cx,cy,r,a0)=>{for(let i=0;i<=4;i++){const a=(a0+i*22.5)*Math.PI/180;pts.push([cx+r*Math.cos(a),cy+r*Math.sin(a)])}};
 arc(x+r,y+r,r,180);arc(x+w-r,y+r,r,270);pts.push([x+w,y+h],[x,y+h]);
 pts.forEach((p,i)=>{const q=pts[(i+1)%pts.length],L=Math.hypot(q[0]-p[0],q[1]-p[1]);if(L<1||i===pts.length-2)return;
  const t=Math.atan2(q[1]-p[1],q[0]-p[0]),up=Math.cos(t),e=document.createElement('div');e.className='p side';
  e.style.cssText=`width:${(L+2)/4}px;height:${d/4}px;background:${shade(col,.8+.3*Math.max(0,up)-.06*Math.abs(Math.sin(t)))};border-block:1.5px solid ${INK};transform:${at(p[0],p[1],z)} rotateZ(${t}rad) rotateX(90deg) scale(4)`;add(e)});
 const f=document.createElement('div');f.className='p';f.style.cssText=`width:${w}px;height:${h}px;transform:${at(x,y,z+d)}`;
 f.innerHTML=`<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="display:block;overflow:visible"><path d="M0 ${h}V${r}A${r} ${r} 0 0 1 ${r} 0H${w-r}A${r} ${r} 0 0 1 ${w} ${r}V${h}Z" fill="${shade(col,1)}" stroke="${INK}" stroke-width="6"/>${extra}</svg>`;add(f)}
const BR=[106,70,51],line=d=>`<path d="${d}" fill="none" stroke="${INK}" stroke-width="6"/>`;
layer();put('lamp',860,1433,at(2060,790,60));
// sofa: turned to run along the window, its back to the curtain, facing into the room
const sofa=at(2850,0,230)+' rotateY(-90deg)',SW=1340,pipe=(w,h)=>`<path d="M16 ${h}V104A88 88 0 0 1 104 16H${w-104}A88 88 0 0 1 ${w-16} 104V${h}" fill="none" stroke="#3f2a1f" stroke-width="5"/>`;
layer(sofa);solid(205,1600,SW-410,600,0,200,90,BR,line(`M${(SW-410)/2} 0V600`));
layer(sofa);solid(0,1600,215,600,0,690,100,BR,pipe(215,600));
layer(sofa);solid(215,1880,SW-430,320,200,480,46,[116,78,58],line(`M${(SW-430)/2} 0V320`));
layer();put('cush',330,330,at(2440,1570,450));put('sun',300,308,at(2390,1600,640));
layer(sofa);solid(SW-215,1600,215,600,0,690,100,BR);
// the throw goes over the arm, then the front of the arm is drawn again on top of it
layer(sofa);solid(SW-223,1590,231,430,250,270,106,[169,195,221],'<path d="M40 60V420M95 30V420M150 30V420M195 70V420" stroke="#86a5c6" stroke-width="5" fill="none"/>');
layer(sofa);solid(SW-215,1600,215,600,520,170,100,BR,pipe(215,600));
// armchair, across from the sofa, mirrored so it faces the coffee table and sofa
layer();put('chair2',740,690,at(1010,1516,700)+' rotateY(12deg) scaleX(-1)');
// coffee table, in front of the sofa
const TX=1290,TY=1950,TZ=880;
layer();put('tside',390,250,at(TX,TY,TZ)+' rotateY(-90deg)');
put('tfront',740,250,at(TX,TY,TZ+390));
put('ttop',740,390,at(TX,TY,TZ)+' rotateX(90deg)');
layer();put('books',350,130,at(TX+40,TY-130,TZ+250));
layer();put('vase',440,390,at(TX+330,TY-385,TZ+150));
layer();put('lantern',760,760,at(1450,-560,800));flat('#3a2f28',6,900,at(1827,-1450,800));


/* ---------- the camera ---------- */
let vw, vh, s, half, drawn = '';
let mx = 0, my = 0;                                   // where the pointer (or a drag, or the keys) asks to look, -1 to 1
let on = null, touch = false, pinned = false, drag = null, swallow = false, px = -1, py = -1;
let want = null, wantAt = 0, last = 0;
const cur = { x: 0, y: 0 }, from = { x: 0, y: 0, mx: 0, my: 0 }, focus = { x: 0, y: 0 }, shift = { x: 0, y: 0 };
const spread = () => 370 + Math.max(0, (2700 * s - vw) / 2 / s);   // how far to walk sideways, more on narrow screens
const eye = () => ({ x: CX + cur.x * half + shift.x, y: CY + cur.y * 170 + shift.y });

function size() {
  vw = innerWidth; vh = innerHeight; s = Math.max(vw / 3750, vh / 2420); half = spread();
  if (on) { const b = on, p = pinned; close(); open(b, p); }
}
function pose() {
  const e = eye();
  const t = `translateZ(-60px) rotateX(${(-cur.y * 4).toFixed(3)}deg) rotateY(${(19 + cur.x * 12).toFixed(3)}deg) scale3d(${s},${s},${s}) translate3d(${(-e.x).toFixed(1)}px,${(-e.y).toFixed(1)}px,0)`;
  if (t === drawn) return;
  drawn = t;
  for (const [e, own] of faces) e.style.transform = t + own;
  if (on) card.style.transform = t + card.own;
}

/* ---------- opening a project ---------- */
function open(b, pin = false) {
  if (on === b) { pinned = pinned || pin; return; }
  if (on) on.classList.remove('on');
  const d = b.d, k = 1 / s;
  on = b; pinned = pin; want = null; b.classList.add('on');
  Object.assign(from, { x: cur.x, y: cur.y, mx, my });
  card.innerHTML = d.details.innerHTML;
  card.inert = false;
  card.classList.toggle('hold', !!card.querySelector('a'));   // only a card with links needs to be reachable
  const cw = card.offsetWidth * k, ch = card.offsetHeight * k, R = d.x + d.w, B = d.y + d.h;
  let x, y;
  focus.x = focus.y = 0;
  if (vw < 700) {                                             // phones: card under the frame, and walk over to both
    x = d.x + d.w / 2 - cw / 2; y = B + 30;
    focus.x = d.x + d.w / 2 + 40 - CX - (touch ? mx : cur.x) * half;
    focus.y = (d.y + y + ch) / 2 + 36 * k - CY - (touch ? my : cur.y) * 170;
  } else {
    const e = eye(), right = e.x + vw / 2 * k * .92, v = vh / 2 * k * .86;
    x = R + 34 + cw < right ? R + 34 : d.x - 34 - cw;
    y = clamp((d.y + B - ch) / 2, e.y - v, Math.max(e.y - v, e.y + v - ch));
  }
  const hang = () => { card.own = ` ${at(x, y, 12)} scale(${k})`; drawn = ''; pose(); };
  hang();
  if (vw >= 700) for (let i = 0; i < 2; i++) {                // perspective can push a corner off screen: bring it back
    const r = card.getBoundingClientRect(), m = 14;
    x += (Math.max(0, m - r.left) - Math.max(0, r.right - vw + m)) * k;
    y += (Math.max(0, m - r.top) - Math.max(0, r.bottom - vh + m)) * k;
    hang();
  }
  card.classList.add('show'); view.classList.add('lit'); hint.classList.add('gone');
}
function close() {
  if (!on) return;
  if (card.contains(document.activeElement)) { quiet = true; on.focus({ preventScroll: true }); quiet = false; }
  on.classList.remove('on'); view.classList.remove('lit'); card.classList.remove('show', 'hold'); card.inert = true;
  on = want = null; pinned = false; focus.x = focus.y = 0;
}

let near = 0, wait = 0;
const toCard = () => { const r = card.getBoundingClientRect(); return Math.hypot(Math.max(r.left - px, 0, px - r.right), Math.max(r.top - py, 0, py - r.bottom)); };

// what the mouse is resting on; short waits keep things calm while crossing frames
function look(now) {
  if (touch || pinned || drag || px < 0) return;
  const hit = document.elementFromPoint(px, py), over = hit?.closest('#card') ? on : hit?.closest('.f') || null;
  if (over === on) { want = null; near = toCard(); return; }
  if (on && card.classList.contains('hold')) {                // heading for the card's links: don't switch on the way
    const gap = toCard();
    if (gap < near - .5) { near = gap; want = null; wait = now + 120; }
    if (now < wait) return;
  }
  if (!want || want.el !== over) { want = { el: over }; wantAt = now + (over ? on ? 150 : 90 : 240); }
  else if (now >= wantAt) { over ? open(over) : close(); want = null; }
}

// with a project open the room keeps following the mouse, about three times more slowly
function tick(now) {
  const dt = Math.min(50, now - last), slow = on && !touch && !pinned;
  const k = 1 - Math.exp(-dt / (calm ? 1 : slow ? 700 : 240));
  last = now;
  const gx = slow ? clamp(from.x + mx - from.mx, -1, 1) : mx, gy = slow ? clamp(from.y + my - from.my, -1, 1) : my;
  cur.x += (gx - cur.x) * k; cur.y += (gy - cur.y) * k;
  shift.x += (focus.x - shift.x) * k; shift.y += (focus.y - shift.y) * k;
  pose(); look(now);
  requestAnimationFrame(tick);
}

/* ---------- pointer, touch, keys ---------- */
const drags = e => e.pointerType !== 'mouse' || calm;         // with reduced motion the mouse drags instead of steering
addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') {
    px = e.clientX; py = e.clientY;
    touch = pinned = false;
    if (!calm) { mx = px / vw * 2 - 1; my = py / vh * 2 - 1; }
  }
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.moved) {
    if (Math.hypot(dx, dy) < 8) return;
    drag.moved = true; close(); hint.classList.add('gone');
  }
  mx = clamp(drag.mx - dx / (half * s), -1, 1); my = clamp(drag.my - dy / vh * 1.6, -1, 1);
});
view.addEventListener('pointerdown', e => {
  swallow = false;
  if (e.pointerType !== 'mouse') touch = true;
  if (!drags(e) || e.target.closest('#card')) return;
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, mx, my, moved: false };
});
addEventListener('pointerup', () => { swallow = !!drag?.moved; drag = null; });
addEventListener('pointercancel', () => { drag = null; });
document.documentElement.addEventListener('pointerleave', () => {
  px = -1;
  if (touch || pinned) return;
  close(); if (!calm) mx = my = 0;
});
view.addEventListener('dragstart', e => e.preventDefault());
view.addEventListener('click', e => {
  if (swallow) { swallow = false; e.preventDefault(); return; }
  if (e.target.closest('#card')) return;
  const b = e.target.closest('.f');
  if (!b) { close(); return; }
  if (touch && e.detail && on !== b) { e.preventDefault(); open(b, true); return; }   // first tap opens the card, second follows the link
  if (!b.href) open(b);
});

// Tab walks the frames, then into the open card; arrows look around; Escape closes
let quiet = false;
for (const b of frames) b.addEventListener('focus', () => {
  if (quiet || !b.matches(':focus-visible')) return;
  px = -1;
  if (on !== b) close();
  mx = clamp((b.d.x + b.d.w / 2 - CX) / 1250, -1, 1); my = 0;
  cur.x = mx; cur.y = my;
  open(b, true);
});
addEventListener('keydown', e => {
  const step = { ArrowLeft: [-.3, 0], ArrowRight: [.3, 0], ArrowUp: [0, -.5], ArrowDown: [0, .5] }[e.key];
  if (step) { e.preventDefault(); close(); px = -1; hint.classList.add('gone'); mx = clamp(mx + step[0], -1, 1); my = clamp(my + step[1], -1, 1); }
  if (e.key === 'Escape') { close(); px = -1; }
  if (e.key !== 'Tab' || !on) return;
  const links = [...card.querySelectorAll('a')], i = links.indexOf(document.activeElement);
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

if (calm || matchMedia('(hover: none)').matches) hint.textContent = calm && !matchMedia('(hover: none)').matches ? 'Drag to look around. Stop at a frame.' : 'Drag to look around. Tap a frame.';
addEventListener('resize', size);
size();
requestAnimationFrame(tick);
})();
