/* US map: labels every state's pixels on assets/us-map.png once (flood fill from a seed point),
   then recolors states from live filing data and answers "which state is at (x, y)?". */
(() => {
'use strict';
const W = 640, H = 410;
const SEEDS = { WA:[60,45],OR:[55,80],CA:[50,160],NV:[85,135],ID:[130,110],MT:[180,60],WY:[205,125],UT:[150,160],AZ:[140,250],CO:[220,185],NM:[195,250],
  ND:[280,65],SD:[280,110],NE:[275,155],KS:[295,200],OK:[300,245],TX:[275,295],MN:[340,90],IA:[345,150],MO:[360,200],AR:[360,255],LA:[365,305],
  WI:[390,110],IL:[395,175],MI:[435,140],IN:[425,175],OH:[460,165],KY:[440,215],TN:[430,240],MS:[395,270],AL:[425,270],GA:[465,265],FL:[500,340],
  SC:[495,245],NC:[510,220],VA:[505,195],WV:[480,185],PA:[515,150],NY:[535,110],VT:[556,90],NH:[566,95],ME:[590,60],MA:[568,119],RI:[575,127],
  CT:[566,130],NJ:[546,160],DE:[543,180],MD:[520,170],AK:[75,340],HI:[222,378] };
const BASE = [244, 243, 240];
let orig = null, labels = null, regions = {}, ready = null;

const isLand = (d, i) => { const r = d[i], g = d[i+1], b = d[i+2]; const mx = Math.max(r,g,b), mn = Math.min(r,g,b);
  if (b - r > 40 && b > 170 && mx - mn > 40 && r < 200) return false;          // water
  if (mx - mn < 30 && r > 165 && r < 215) return false;                          // border lines
  return true; };
const isFill = (d, i) => { const r = d[i], g = d[i+1], b = d[i+2]; const mx = Math.max(r,g,b), mn = Math.min(r,g,b); return (r+g+b)/3 > 225 || mx - mn > 80 || (mx - mn < 12 && r < 170); };
const dist = (d, i, c) => Math.abs(d[i]-c[0]) + Math.abs(d[i+1]-c[1]) + Math.abs(d[i+2]-c[2]);

function build(img) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0, W, H);
  orig = cx.getImageData(0, 0, W, H); const d = orig.data;
  labels = new Int16Array(W * H).fill(-1);
  const codes = Object.keys(SEEDS);
  codes.forEach((code, li) => {
    let [sx, sy] = SEEDS[code], found = false;
    for (let r = 0; r <= 10 && !found; r++) for (let dy = -r; dy <= r && !found; dy++) for (let dx = -r; dx <= r && !found; dx++) {
      const x = sx + dx, y = sy + dy; if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const p = y * W + x; if (labels[p] === -1 && isLand(d, p * 4) && isFill(d, p * 4)) { sx = x; sy = y; found = true; }
    }
    if (!found) return;
    const p0 = sy * W + sx, c = [d[p0*4], d[p0*4+1], d[p0*4+2]];
    const stack = [p0], px = []; labels[p0] = li;
    while (stack.length) {
      const p = stack.pop(); px.push(p); const x = p % W, y = (p / W) | 0;
      for (const q of [x > 0 ? p-1 : -1, x < W-1 ? p+1 : -1, y > 0 ? p-W : -1, y < H-1 ? p+W : -1]) {
        if (q < 0 || labels[q] !== -1) continue;
        if (dist(d, q*4, c) < 48) { labels[q] = li; stack.push(q); }
      }
    }
    if (px.length > 40000 || px.some(p => p % W === 0 || p < W)) { px.forEach(p => { labels[p] = -1; }); console.warn('map: seed leaked for', code); return; }
    // pick up the anti-aliased fringe next to the region
    const fringe = [];
    for (const p of px) { const x = p % W;
      for (const q of [x > 0 ? p-1 : -1, x < W-1 ? p+1 : -1, p-W, p+W]) if (q >= 0 && q < W*H && labels[q] === -1 && dist(d, q*4, c) < 150 && isLand(d, q*4)) { labels[q] = li; fringe.push(q); } }
    regions[code] = { li, px: px.concat(fringe) };
  });
  // outlying islands (Aleutians, Hawaii chain) aren't connected to their state's main shape
  const extra = { AK: [0, 285, 165, 410], HI: [160, 330, 250, 400] };
  for (const code in extra) {
    const r = regions[code]; if (!r) continue; const [x0, y0, x1, y1] = extra[code];
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const p = y * W + x;
      if (labels[p] === -1 && isLand(d, p * 4) && (isFill(d, p * 4) || Math.max(d[p*4], d[p*4+1], d[p*4+2]) - Math.min(d[p*4], d[p*4+1], d[p*4+2]) > 30)) { labels[p] = r.li; r.px.push(p); } }
  }
}
function hex(h) { h = h.replace('#',''); return [parseInt(h.slice(0,2),16), parseInt(h.slice(2,4),16), parseInt(h.slice(4,6),16)]; }

window.USMap = {
  ready() { if (!ready) ready = new Promise(res => { const img = new Image(); img.onload = () => { build(img); res(); }; img.src = 'assets/us-map.png'; }); return ready; },
  // colors: { CA:'#FFA000', ... } — states not listed are painted the neutral base color
  paint(canvas, colors, selected) {
    if (!orig) return;
    const out = new ImageData(new Uint8ClampedArray(orig.data), W, H), d = out.data;
    for (const code in regions) {
      const col = colors[code] ? hex(colors[code]) : BASE;
      for (const p of regions[code].px) { const i = p*4; d[i] = col[0]; d[i+1] = col[1]; d[i+2] = col[2]; }
    }
    if (selected && regions[selected]) {        // outline the selected state
      const li = regions[selected].li;
      for (const p of regions[selected].px) { const x = p % W;
        const edge = [x > 0 ? p-1 : -1, x < W-1 ? p+1 : -1, p-W, p+W].some(q => q < 0 || q >= W*H || labels[q] !== li);
        if (edge) { const i = p*4; d[i] = 73; d[i+1] = 90; d[i+2] = 139; } }
    }
    canvas.width = W; canvas.height = H; canvas.getContext('2d').putImageData(out, 0, 0);
  },
  stateAt(x, y) {
    if (!labels) return null;
    for (let r = 0; r <= 3; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const xx = Math.round(x) + dx, yy = Math.round(y) + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
      const l = labels[yy * W + xx]; if (l >= 0) return Object.keys(SEEDS)[l];
    }
    return null;
  },
};
})();
