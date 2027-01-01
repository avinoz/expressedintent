(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const root = document.documentElement, room = $('#room'), wall = $('#wall'), card = $('#card'), hint = $('#hint');
  const items = [...document.querySelectorAll('.item')];
  const W = 2604, H = 1250, SCALE = 1.1;
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), sheet = matchMedia('(max-width: 959px)');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  let vw, vh, u, halfX, halfY;          // viewport, pixels per wall unit, how far the wall can slide each way
  const base = { x: 0, y: 0 };          // where dragging, scrolling and the keys have moved the view
  const mouse = { x: 0, y: 0 };         // pointer position, -1 to 1 from the middle of the window
  const held = { x: 0, y: 0 };          // the pointer position the view is using (frozen while a frame is lit)
  const nudge = { x: 0, y: 0 };         // extra slide that brings a lit frame fully into view
  const pos = { x: 0, y: 0, rx: 0, ry: 0, mx: 0 };
  let still = null;                     // the view under a lit frame: the wall stops where the pointer found it
  let px = -1, py = -1, hasMouse = false;
  let on = null, pinned = false, side = 1, drag = null, swallow = false;
  let want = null, wantAt = 0, last = 0;

  const reach = () => calm.matches ? 0 : .8;
  // where the view is heading before any nudge
  const aim = () => still || ({
    x: clamp(base.x - held.x * halfX * reach(), -halfX, halfX),
    y: clamp(base.y - held.y * halfY * reach(), -halfY, halfY)
  });

  function size() {
    vw = innerWidth; vh = innerHeight;
    u = Math.max(vh * 1.16 / H, vw * 1.3 / W, .6);
    root.style.setProperty('--u', u + 'px');
    halfX = (W * u - vw) / 2; halfY = (H * u - vh) / 2;
    base.x = clamp(base.x, -halfX, halfX); base.y = clamp(base.y, -halfY, halfY);
    if (on) { still = null; settle(on); }
  }

  const box = el => {
    const s = getComputedStyle(el), g = k => +s.getPropertyValue(k) * u;
    return { x: g('--x'), y: g('--y'), w: g('--w'), h: g('--h') };
  };

  // choose the card's side and slide the wall so the lit frame is whole
  function settle(el) {
    const a = aim(), b = box(el), grow = (SCALE - 1) / 2;
    const ox = (vw - W * u) / 2 + a.x, oy = (vh - H * u) / 2 + a.y;
    const l = ox + b.x - b.w * grow, t = oy + b.y - b.h * grow, w = b.w * SCALE, h = b.h * SCALE;
    if (sheet.matches) {
      const room = vh - card.offsetHeight;
      nudge.x = vw / 2 - (l + w / 2); nudge.y = Math.max(20, (room - h) / 2) - t;
    } else {
      const need = card.offsetWidth + 44;
      side = vw - (l + w) >= need ? 1 : l >= need ? -1 : (vw - l - w >= l ? 1 : -1);
      const min = side < 0 && !hover() ? need : 20, max = vw - 20 - w - (side > 0 && !hover() ? need - 20 : 0);
      nudge.x = clamp(l, Math.min(min, max), Math.max(min, max)) - l;
      nudge.y = h > vh - 40 ? (vh - h) / 2 - t : clamp(t, 20, vh - 20 - h) - t;
    }
    if (hover()) {                      // never slide the frame out from under the pointer
      nudge.x = clamp(nudge.x, px + 24 - (l + w), px - 24 - l);
      nudge.y = clamp(nudge.y, py + 24 - (t + h), py - 24 - t);
    }
  }
  const hover = () => hasMouse && !pinned;

  function light(el, pin = false) {
    if (on === el) { pinned = pinned || pin; return; }
    if (on) on.classList.remove('on');
    on = el; pinned = pin; want = null;
    still = hover() ? { x: pos.x, y: pos.y } : null;
    el.classList.add('on'); room.classList.add('lit'); hint.classList.add('gone');
    card.innerHTML = $('.details', el).innerHTML;
    card.scrollTop = 0; card.inert = false; card.classList.add('show');
    settle(el);
  }
  function dark() {
    if (!on) return;
    if (card.contains(document.activeElement)) $('.frame', on).focus({ preventScroll: true });
    on.classList.remove('on'); room.classList.remove('lit'); card.classList.remove('show'); card.inert = true;
    on = want = still = null; pinned = false; nudge.x = nudge.y = 0;
  }

  // what the pointer is resting on; a short pause keeps the view calm when crossing frames
  function look(now) {
    if (!hasMouse || sheet.matches || drag || pinned || px < 0) return;
    const hit = document.elementFromPoint(px, py);
    const over = hit && (hit.closest('.card') ? on : hit.closest('.frame')?.parentNode) || null;
    if (over === on) { want = null; return; }
    if (want === null || want.el !== over) { want = { el: over }; wantAt = now + (!over ? 260 : on ? 170 : 70); }
    else if (now >= wantAt) { over ? light(over) : dark(); want = null; }
  }

  function place() {
    if (!on || sheet.matches) return;
    const f = $('.frame', on).getBoundingClientRect(), cw = card.offsetWidth, ch = card.offsetHeight;
    const x = clamp(side > 0 ? f.right + 24 : f.left - 24 - cw, 16, vw - cw - 16);
    const y = clamp(f.top + (f.height - ch) / 2, 16, Math.max(16, vh - ch - 16));
    card.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
  }

  function tick(now) {
    const dt = Math.min(50, now - last || 16); last = now;
    if (!on && !drag) { held.x = mouse.x; held.y = mouse.y; }
    const a = aim(), k = 1 - Math.exp(-dt / (calm.matches ? 1 : drag ? 45 : on ? 130 : 260));
    pos.x += (a.x + nudge.x - pos.x) * k; pos.y += (a.y + nudge.y - pos.y) * k;
    const tilt = calm.matches || pinned ? 0 : 1;
    if (!still) { pos.ry += (held.x * 2.6 * tilt - pos.ry) * k; pos.rx += (-held.y * 1.8 * tilt - pos.rx) * k; }
    const mx = calm.matches ? 0 : pos.x / halfX;
    if (Math.abs(mx - pos.mx) > .002) { pos.mx = mx; wall.style.setProperty('--mx', mx.toFixed(3)); }
    const x = (vw - W * u) / 2 + pos.x, y = (vh - H * u) / 2 + pos.y;
    wall.style.transformOrigin = `${vw / 2 - x}px ${vh / 2 - y}px`;
    wall.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) rotateX(${pos.rx.toFixed(3)}deg) rotateY(${pos.ry.toFixed(3)}deg)`;
    look(now); place();
    requestAnimationFrame(tick);
  }

  // move the base so the view holds still when the pointer takes over again
  function rebase() {
    const a = aim();
    held.x = mouse.x; held.y = mouse.y;
    base.x = a.x + held.x * halfX * reach(); base.y = a.y + held.y * halfY * reach();
  }
  function pan(dx, dy) {
    const a = aim();
    base.x += clamp(a.x + dx, -halfX, halfX) - a.x; base.y += clamp(a.y + dy, -halfY, halfY) - a.y;
  }

  addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') {
      hasMouse = true; px = e.clientX; py = e.clientY;
      mouse.x = clamp(px / vw * 2 - 1, -1, 1); mouse.y = clamp(py / vh * 2 - 1, -1, 1);
    }
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 7) return;
    if (!drag.moved) { drag.moved = true; dark(); room.classList.add('drag'); hint.classList.add('gone'); room.setPointerCapture(drag.id); }
    drag.vx = e.clientX - drag.x; drag.vy = e.clientY - drag.y; drag.t = e.timeStamp;
    pan(drag.vx, drag.vy); drag.x = e.clientX; drag.y = e.clientY;
  });
  room.addEventListener('pointerdown', e => {
    if (e.button || drag) return;
    hasMouse = e.pointerType === 'mouse'; swallow = false;
    drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, vx: 0, vy: 0, t: 0, moved: false };
  });
  const drop = e => {
    if (!drag || e.pointerId !== drag.id) return;
    if (drag.moved) {
      swallow = true;
      if (!calm.matches && e.timeStamp - drag.t < 60) pan(drag.vx * 9, drag.vy * 9);
      if (hasMouse) rebase();
    }
    drag = null; room.classList.remove('drag');
  };
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  root.addEventListener('pointerleave', () => { px = -1; mouse.x = mouse.y = 0; if (on && !pinned) dark(); });

  room.addEventListener('click', e => {
    if (swallow) { swallow = false; e.preventDefault(); return; }
    const f = e.target.closest('.frame');
    if (!f) { dark(); return; }
    const el = f.parentNode, byKey = e.detail === 0;
    if ((!hasMouse || sheet.matches) && !byKey && on !== el) { e.preventDefault(); light(el, true); return; }   // first tap (or click, where the card is a sheet) shows the details, second follows
    if (!f.href) light(el, true);
  });
  room.addEventListener('dragstart', e => e.preventDefault());
  addEventListener('wheel', e => {
    if (e.ctrlKey || e.target.closest?.('.card')) return;
    const m = e.deltaMode === 1 ? 24 : 1;
    dark(); hint.classList.add('gone');
    pan(-(e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * m, e.shiftKey ? 0 : -e.deltaY * m);
  }, { passive: true });

  // keyboard: Tab walks the frames and then into the open card, arrows pan, Escape closes
  let quiet = false;
  items.forEach(el => $('.frame', el).addEventListener('focus', e => {
    if (quiet || !e.target.matches(':focus-visible')) return;
    on && on !== el && dark();
    light(el, true);
  }));
  addEventListener('keydown', e => {
    const step = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (step && !e.target.closest('.card')) { e.preventDefault(); dark(); hint.classList.add('gone'); pan(step[0] * vw * .22, step[1] * vh * .22); }
    if (e.key === 'Escape') { quiet = true; dark(); quiet = false; }
    if (e.key !== 'Tab' || !on) return;
    const links = [...card.querySelectorAll('a')], i = links.indexOf(document.activeElement), frame = $('.frame', on);
    const go = t => { if (t) { e.preventDefault(); t.focus({ preventScroll: true }); } };
    if (document.activeElement === frame && !e.shiftKey) go(links[0]);
    else if (i === 0 && e.shiftKey) go(frame);
    else if (i >= 0 && i === links.length - 1 && !e.shiftKey) {
      const next = items[items.indexOf(on) + 1];
      if (!next) dark();
      go(next ? $('.frame', next) : $('.plates a'));
    }
  });
  // the browser tries to scroll focused frames into view; the wall moves itself instead
  room.addEventListener('scroll', () => { room.scrollTop = room.scrollLeft = 0; });

  hint.textContent = matchMedia('(hover: hover)').matches && !sheet.matches ? 'Move to look around. Stop at a frame.' : 'Drag to look around. Pick a frame.';
  addEventListener('resize', size);
  size();
  requestAnimationFrame(tick);
})();
