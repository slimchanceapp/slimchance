// The figure drawn as a person, on a canvas (Pact m53, the owner, 3 Dec 2026:
// "it can be bettered by a magnitude of a 100"). The same skeleton as
// figure.ts, every frame, with a body on it: arms and legs that taper and
// swell where muscles are, a torso with chest, belly, back and seat, a head in
// profile with jaw, nose, ear and hair, hands, shoes with soles, clothes over
// skin, light from the upper left with shade on the far side of every part,
// and a soft shadow on the floor under the body's weight.
import { MOMENTS, type MomentKind } from './figureMoments.ts';
import { centreOfMass, COIN_FLIP, COIN_THROW_AT, FLOOR, joints, loopLength, poseAt, viewBox, type El, type Joints, type Move, type Pose, type Pt } from './figure.ts';

export type Palette = Record<'skin' | 'skin2' | 'top' | 'top2' | 'legs' | 'legs2' | 'shoe' | 'shoe2' | 'hair' | 'kit' | 'kit2' | 'band' | 'floor', string>;

const VARS: Record<keyof Palette, string> = {
  skin: '--fig-skin', skin2: '--fig-skin2', top: '--fig-top', top2: '--fig-top2', legs: '--fig-legs', legs2: '--fig-legs2',
  shoe: '--fig-shoe', shoe2: '--fig-shoe2', hair: '--fig-hair', kit: '--fig-kit', kit2: '--fig-kit2', band: '--fig-band', floor: '--fig-floor',
};
/** The figure's colours as the page's theme has them now. */
export function paletteNow(): Palette {
  const cs = getComputedStyle(document.documentElement);
  return Object.fromEntries(Object.entries(VARS).map(([k, v]) => [k, cs.getPropertyValue(v).trim() || '#888'])) as Palette;
}

type Ctx = CanvasRenderingContext2D;
const add = (a: Pt, b: Pt): Pt => [a[0] + b[0], a[1] + b[1]];
const sub = (a: Pt, b: Pt): Pt => [a[0] - b[0], a[1] - b[1]];
const mul = (a: Pt, k: number): Pt => [a[0] * k, a[1] * k];
const len = (a: Pt) => Math.hypot(a[0], a[1]) || 1e-6;
const unit = (a: Pt): Pt => mul(a, 1 / len(a));
const perp = (u: Pt): Pt => [-u[1], u[0]];
const dot = (a: Pt, b: Pt) => a[0] * b[0] + a[1] * b[1];
const LIGHT: Pt = unit([-0.55, -0.83]);

/** Shade the shape just traced: light on the side facing the light, dark on the other. */
function shadeAcross(ctx: Ctx, m: Pt, n: Pt, w: number, strength = 1) {
  const nl = dot(n, LIGHT) > 0 ? n : mul(n, -1);
  const a = add(m, mul(nl, w / 2)), b = sub(m, mul(nl, w / 2));
  const g = ctx.createLinearGradient(a[0], a[1], b[0], b[1]);
  g.addColorStop(0, `rgba(255,255,255,${0.2 * strength})`);
  g.addColorStop(0.42, 'rgba(255,255,255,0)');
  g.addColorStop(1, `rgba(0,0,0,${0.3 * strength})`);
  ctx.fillStyle = g;
  ctx.fill();
}

/** A limb from a to b: width w0 to w1, swelling by `front` and `back` at `at`
 *  of its length (a muscle's belly), round at both ends, shaded. */
function limb(ctx: Ctx, a: Pt, b: Pt, w0: number, w1: number, colour: string, fwd: Pt, front = 0, back = 0, at = 0.4) {
  const u = unit(sub(b, a)), L = len(sub(b, a));
  let n = perp(u);
  if (dot(n, fwd) < 0) n = mul(n, -1);
  const wm = w0 + (w1 - w0) * at, m = add(a, mul(u, L * at));
  ctx.beginPath();
  ctx.moveTo(...add(a, mul(n, w0 / 2)));
  ctx.quadraticCurveTo(...add(m, mul(n, wm / 2 + front * 2)), ...add(b, mul(n, w1 / 2)));
  ctx.arc(b[0], b[1], w1 / 2, Math.atan2(n[1], n[0]), Math.atan2(-n[1], -n[0]), dot(perp(n), u) < 0);
  ctx.quadraticCurveTo(...add(m, mul(n, -(wm / 2 + back * 2))), ...add(a, mul(n, -w0 / 2)));
  ctx.arc(a[0], a[1], w0 / 2, Math.atan2(-n[1], -n[0]), Math.atan2(n[1], n[0]), dot(perp(n), u) < 0);
  ctx.closePath();
  ctx.fillStyle = colour;
  ctx.fill();
  shadeAcross(ctx, add(a, mul(sub(b, a), 0.5)), n, Math.max(w0, w1) + 2);
}

/** A smooth closed outline through points (midpoint quadratic smoothing). */
function blob(ctx: Ctx, pts: Pt[]) {
  ctx.beginPath();
  const m0 = mul(add(pts[pts.length - 1], pts[0]), 0.5);
  ctx.moveTo(m0[0], m0[1]);
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length], m = mul(add(p, q), 0.5);
    ctx.quadraticCurveTo(p[0], p[1], m[0], m[1]);
  }
  ctx.closePath();
}

// The torso from the side, by how far along hip-to-shoulder (t) and how far in
// front (+) or behind (-) the spine line: seat, lower back, upper back; belly
// and chest an ordinary build carries.
const TORSO_SIDE: Array<[number, number, number]> = [
  [0.02, 8.6, -10.6], [0.18, 9.4, -11.4], [0.36, 11.2, -9.4], [0.55, 11.4, -8.8], [0.74, 11.8, -10.2], [0.9, 9.6, -10.4], [1.04, 6.2, -7.2],
];

function torsoSide(ctx: Ctx, j: Joints, fwd: Pt, shirt: string, legs: string) {
  const u = sub(j.sh, j.hip);
  const at = (t: number, off: number): Pt => add(add(j.hip, mul(u, t)), mul(fwd, off));
  const outline = [...TORSO_SIDE.map(([t, f]) => at(t, f)), ...TORSO_SIDE.slice().reverse().map(([t, , b]) => at(t, b))];
  blob(ctx, outline);
  ctx.fillStyle = shirt;
  ctx.fill();
  shadeAcross(ctx, at(0.5, 1), fwd, 24, 0.9);
  // The waistband and seat in the joggers' colour.
  const low = [at(0.02, 8.6), at(0.18, 9.4), at(0.27, 10.1), at(0.27, -10.8), at(0.18, -11.4), at(0.02, -10.6)];
  blob(ctx, low);
  ctx.fillStyle = legs;
  ctx.fill();
  shadeAcross(ctx, at(0.12, 0), fwd, 22, 0.9);
}

function torsoFront(ctx: Ctx, j: Joints, shirt: string, legs: string) {
  const across = unit(sub(j.shN, j.shF)), u = sub(j.sh, j.hip);
  const at = (t: number, off: number): Pt => add(add(j.hip, mul(u, t)), mul(across, off));
  const rows: Array<[number, number]> = [[0.02, 14], [0.3, 13], [0.55, 13.6], [0.8, 16.2], [1.02, 15.4]];
  const outline = [...rows.map(([t, w]) => at(t, w)), ...rows.slice().reverse().map(([t, w]) => at(t, -w))];
  blob(ctx, outline);
  ctx.fillStyle = shirt;
  ctx.fill();
  shadeAcross(ctx, at(0.5, 0), across, 30, 0.8);
  blob(ctx, [at(0.02, 14.2), at(0.26, 13.6), at(0.26, -13.6), at(0.02, -14.2), at(-0.06, -12), at(-0.06, 12)]);
  ctx.fillStyle = legs;
  ctx.fill();
}

function head(ctx: Ctx, j: Joints, p: Pose, pal: Palette, front: boolean) {
  const c = j.head, up = unit(sub(j.head, j.neckTop));
  let fd = perp(up);
  if (fd[0] < 0 !== !!p.prone) fd = mul(fd, -1);
  if (p.prone) fd = mul(fd, -1);
  // Neck
  limb(ctx, j.sh, j.neckTop, 8.2, 7.2, pal.skin, fd);
  if (front) {
    ctx.beginPath(); ctx.ellipse(c[0], c[1], 9.4, 11, Math.atan2(up[1], up[0]) + Math.PI / 2, 0, Math.PI * 2);
    ctx.fillStyle = pal.skin; ctx.fill(); shadeAcross(ctx, c, perp(up), 20, 0.7);
    for (const s of [1, -1]) { const e = add(c, mul(perp(up), s * 9.4)); ctx.beginPath(); ctx.ellipse(e[0], e[1], 1.8, 2.8, 0, 0, Math.PI * 2); ctx.fillStyle = pal.skin2; ctx.fill(); }
    blob(ctx, [add(c, add(mul(up, 11.5), mul(perp(up), 0))), add(c, add(mul(up, 8), mul(perp(up), 10.2))), add(c, add(mul(up, 1), mul(perp(up), 10))), add(c, add(mul(up, 5.5), mul(perp(up), 7))), add(c, add(mul(up, 6.5), mul(perp(up), -7))), add(c, add(mul(up, 1), mul(perp(up), -10))), add(c, add(mul(up, 8), mul(perp(up), -10.2)))]);
    ctx.fillStyle = pal.hair; ctx.fill();
    return;
  }
  const P = (f: number, u: number): Pt => add(c, add(mul(fd, f), mul(up, u)));
  // Skull and face in profile: brow, nose, lips, chin, jaw, back of the head.
  blob(ctx, [P(-1, 11), P(6.5, 8.5), P(8.6, 4), P(8.4, 1.6), P(10.6, -0.6), P(8.6, -2.2), P(9, -4.4), P(7.8, -6.8), P(5.4, -9.4), P(0.6, -9.2), P(-3.6, -6), P(-9.2, -2.6), P(-10.4, 3), P(-7.6, 9.4)]);
  ctx.fillStyle = pal.skin; ctx.fill();
  shadeAcross(ctx, c, fd, 22, 0.6);
  // Ear
  const ear = P(-4.4, 0.8);
  ctx.beginPath(); ctx.ellipse(ear[0], ear[1], 1.5, 2.5, Math.atan2(up[1], up[0]), 0, Math.PI * 2);
  ctx.fillStyle = pal.skin2; ctx.fill();
  // Hair: short, over the top and the back of the head.
  blob(ctx, [P(6.4, 9.2), P(2, 12.4), P(-5.4, 11.6), P(-10.6, 5.4), P(-10.2, -1.6), P(-7.2, -2.2), P(-5.2, 4.2), P(-2, 6.6), P(3.6, 6.8), P(7.4, 6.6)]);
  ctx.fillStyle = pal.hair; ctx.fill();
  shadeAcross(ctx, P(-2, 8), up, 16, 0.6);
  // Eye and brow, small.
  const eye = P(5.8, 2.6);
  ctx.beginPath(); ctx.arc(eye[0], eye[1], 0.9, 0, Math.PI * 2); ctx.fillStyle = 'rgba(20,16,50,.75)'; ctx.fill();
}

function hand(ctx: Ctx, e: Pt, w: Pt, colour: string) {
  const u = unit(sub(w, e)), c = add(w, mul(u, 3));
  ctx.beginPath(); ctx.ellipse(c[0], c[1], 4.6, 3.2, Math.atan2(u[1], u[0]), 0, Math.PI * 2);
  ctx.fillStyle = colour; ctx.fill();
  shadeAcross(ctx, c, perp(u), 7, 0.7);
}

function shoe(ctx: Ctx, a: Pt, toe: Pt, upper: string, sole: string) {
  const uf = unit(sub(toe, a));
  let nf: Pt = perp(uf);
  if (nf[1] > 0) nf = mul(nf, -1);
  const heel = sub(a, mul(uf, 4.8)), tip = add(toe, mul(uf, 1));
  const P = (base: Pt, up: number): Pt => add(base, mul(nf, up));
  blob(ctx, [P(heel, 5.2), P(a, 5.6), P(add(a, mul(uf, 7)), 3.6), P(tip, 1.4), P(tip, -2.2), P(heel, -2.4)]);
  ctx.fillStyle = upper; ctx.fill();
  shadeAcross(ctx, add(a, mul(uf, 4)), nf, 9, 0.7);
  ctx.beginPath(); ctx.moveTo(...P(heel, -2.4)); ctx.lineTo(...P(tip, -2.2)); ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.strokeStyle = sole; ctx.stroke();
}

function arm(ctx: Ctx, sh: Pt, e: Pt, w: Pt, skin: string, top: string, fwd: Pt) {
  limb(ctx, sh, e, 9.6, 7.4, skin, fwd, 0.5, 0.9, 0.45);
  limb(ctx, e, w, 7.6, 5.2, skin, fwd, 0.6, 0.3, 0.25);
  hand(ctx, e, w, skin);
  // The T-shirt's sleeve over the upper arm.
  limb(ctx, sh, add(sh, mul(sub(e, sh), 0.55)), 11.2, 10, top, fwd, 0.2, 0.2, 0.5);
}

function leg(ctx: Ctx, hip: Pt, k: Pt, a: Pt, toe: Pt, legs: string, shoeC: string, sole: string, fwd: Pt) {
  limb(ctx, hip, k, 16.4, 11.2, legs, fwd, 1.2, 0.8, 0.38);
  limb(ctx, k, a, 11, 7.4, legs, fwd, 0.2, 1.4, 0.3);
  shoe(ctx, a, toe, shoeC, sole);
}

/** Where the body's weight meets the floor: a soft shadow, darker the closer the body is. */
function floorShadow(ctx: Ctx, j: Joints, load: number) {
  const pts = Object.values(j);
  const near = pts.filter((p) => p[1] > FLOOR - 34);
  const xs = (near.length ? near : pts).map((p) => p[0]);
  const lo = Math.min(...xs), hi = Math.max(...xs);
  const cx = near.length > 6 ? (lo + hi) / 2 : centreOfMass(j, load);
  const rx = Math.max(16, (hi - lo) / 2 + 10), alpha = near.length ? 0.42 : 0.18;
  ctx.save();
  ctx.translate(cx, FLOOR - 0.6); ctx.scale(1, 4.2 / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, `rgba(0,0,0,${alpha})`); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

/** Equipment, from the same drawings figure.ts uses, made solid: plates and
 *  dumbbells shaded round, pads and bars with depth, cables thin. */
function kit(ctx: Ctx, els: El[], pal: Palette) {
  const fill: Record<string, string> = { kt: pal.kit, ktd: pal.kit2, kc: pal.kit2, kb: pal.band, cn: '#F5B81F', cne: '#9C6A08', cnt: '#8A5A06', cng: '#FFF8DC' };
  for (const e of els) {
    const col = fill[e.c] ?? pal.kit;
    if (e.t === 'line') {
      const a: Pt = [e.a.x1, e.a.y1], b: Pt = [e.a.x2, e.a.y2], w = e.a['stroke-width'];
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
      ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.strokeStyle = col; ctx.stroke();
      if (w >= 4) { // a pad or a bar: light along its top edge
        const n = perp(unit(sub(b, a))), up = n[1] < 0 ? n : mul(n, -1);
        ctx.beginPath(); ctx.moveTo(...add(a, mul(up, w * 0.28))); ctx.lineTo(...add(b, mul(up, w * 0.28)));
        ctx.lineWidth = w * 0.3; ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.stroke();
      }
    } else if (e.t === 'circle') {
      const c: Pt = [e.a.cx, e.a.cy], r = e.a.r;
      const g = ctx.createRadialGradient(c[0] - r * 0.35, c[1] - r * 0.4, r * 0.1, c[0], c[1], r);
      g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.35)');
      ctx.beginPath(); ctx.arc(c[0], c[1], r, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill(); ctx.fillStyle = g; ctx.fill();
      if (r > 6) { ctx.lineWidth = Math.max(1, r * 0.12); ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.stroke(); }
    } else {
      ctx.save(); ctx.globalAlpha = e.a.opacity ?? 1;
      ctx.beginPath(); ctx.ellipse(e.a.cx, e.a.cy, e.a.rx, Math.max(0.2, e.a.ry), 0, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill();
      ctx.restore();
    }
  }
}

/** One frame of a move at time t (seconds) on a canvas of w x h CSS pixels. */
export function drawPose(ctx: Ctx, move: Move, p: Pose, pal: Palette, w: number, h: number, dpr = 1, loadKg = 0) {
  const [x0, y0, vw, vh] = viewBox(move).split(' ').map(Number);
  const k = Math.min(w / vw, h / vh);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.setTransform(k * dpr, 0, 0, k * dpr, (w - vw * k) / 2 * dpr - x0 * k * dpr, (h - vh * k) / 2 * dpr - y0 * k * dpr);
  // The floor line, faint.
  ctx.beginPath(); ctx.moveTo(x0 + 6, FLOOR + 1); ctx.lineTo(x0 + vw - 6, FLOOR + 1);
  ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.strokeStyle = pal.floor; ctx.stroke();
  const j = joints(p);
  const kits = move.kit?.(j, p) ?? {};
  floorShadow(ctx, j, loadKg);
  kit(ctx, kits.back ?? [], pal);
  const fwd = unit(perp(unit(sub(j.sh, j.hip))));
  const front: Pt = p.front ? [0, -1] : (fwd[0] < 0 !== !!p.prone ? mul(fwd, -1) : fwd);
  const far = { skin: pal.skin2, top: pal.top2, legs: pal.legs2, shoe: pal.shoe2 };
  arm(ctx, j.shF, j.eF, j.wF, far.skin, far.top, front);
  leg(ctx, j.hipF, j.kF, j.aF, j.toeF, far.legs, far.shoe, pal.shoe2, front);
  if (p.front) torsoFront(ctx, j, pal.top, pal.legs); else torsoSide(ctx, j, p.prone ? mul(fwd, -1) : (fwd[0] < 0 ? mul(fwd, -1) : fwd), pal.top, pal.legs);
  leg(ctx, j.hipN, j.kN, j.aN, j.toeN, pal.legs, pal.shoe, pal.shoe2, front);
  head(ctx, j, p, pal, !!p.front);
  kit(ctx, kits.mid ?? [], pal);
  arm(ctx, j.shN, j.eN, j.wN, pal.skin, pal.top, front);
  kit(ctx, kits.front ?? [], pal);
}

// One clock for every figure on the page: about 30 frames a second, only the
// figures on screen, nothing while the app is in the background (the browser
// stops animation frames there), and a still pose for people who turn motion off.
interface Live { canvas: HTMLCanvasElement; move: Move; still: boolean; seen: boolean; t0: number; drawn: boolean; at?: number; once?: boolean }
const live = new Set<Live>();
let raf = 0, last = 0;
const FRAME_MS = 1000 / 30;
const seenBy = typeof IntersectionObserver === 'function'
  ? new IntersectionObserver((es) => { for (const e of es) for (const f of live) if (f.canvas === e.target) { f.seen = e.isIntersecting; f.drawn = false; } wake(); })
  : null;

function paint(f: Live, pal: Palette, now: number) {
  const w = f.canvas.clientWidth, h = f.canvas.clientHeight, dpr = Math.min(3, globalThis.devicePixelRatio || 1);
  if (!w || !h) return;
  if (f.canvas.width !== Math.round(w * dpr)) { f.canvas.width = Math.round(w * dpr); f.canvas.height = Math.round(h * dpr); }
  const ctx = f.canvas.getContext('2d');
  if (!ctx) return;
  const m = f.move;
  if (f.once && !f.still && (now - f.t0) / 1000 >= loopLength(m) - 0.001) { f.still = true; f.at = loopLength(m) - 0.001; } // played once: rest on the last frame
  const p = f.at !== undefined ? poseAt(m, f.at) : f.still ? (m.derive ?? ((q: Pose) => q))(m.keys[(m.still ?? 1) % m.keys.length].pose) : poseAt(m, (now - f.t0) / 1000);
  drawPose(ctx, m, p, pal, w, h, dpr);
  f.drawn = true;
}

function tick(now: number) {
  raf = 0;
  let moving = false;
  if (now - last >= FRAME_MS - 2) {
    last = now;
    const pal = paletteNow();
    for (const f of live) if (f.seen && !(f.still && f.drawn)) paint(f, pal, now);
  }
  for (const f of live) if (f.seen && !f.still) moving = true;
  if (moving) raf = requestAnimationFrame(tick);
}
function wake() { if (!raf) raf = requestAnimationFrame(tick); }

/** Show a move on a canvas until the returned function is called. `t0` is when
 *  its loop began (default: somewhere in it, so a list of figures never moves
 *  in step). The first frame is drawn at once, so it can replace a picture
 *  without a blank moment. */
export function animate(canvas: HTMLCanvasElement, move: Move, still = false, t0 = performance.now() - Math.random() * loopLength(move) * 1000): () => void {
  const f: Live = { canvas, move, still, seen: true, t0, drawn: false };
  live.add(f);
  seenBy?.observe(canvas);
  paint(f, paletteNow(), performance.now());
  wake();
  return () => { live.delete(f); seenBy?.unobserve(canvas); };
}

/** The person flipping the coin on a canvas (CoinFlip.svelte): `hold(t)` shows
 *  the moment t seconds into the flip and stays there (pull-to-refresh winding
 *  up with the finger), `play(t)` runs on from t seconds, `stop()` ends it. */
export function coinFlip(canvas: HTMLCanvasElement) {
  return figure(canvas, COIN_FLIP);
}

/** A move on a canvas under control: `hold(t)`, `play(from, once)` (once: rest
 *  on the last frame instead of looping), `stop()`. */
export function figure(canvas: HTMLCanvasElement, move: Move) {
  const f: Live = { canvas, move, still: true, seen: true, t0: 0, drawn: false, at: 0 };
  live.add(f);
  seenBy?.observe(canvas);
  return {
    hold(t: number) { f.still = true; f.at = t; paint(f, paletteNow(), performance.now()); },
    play(from = 0, once = false) { f.still = false; f.once = once; f.at = undefined; f.t0 = performance.now() - from * 1000; paint(f, paletteNow(), performance.now()); wake(); },
    stop() { live.delete(f); seenBy?.unobserve(canvas); },
    length: loopLength(move),
  };
}

/** One of the app's moments (figureMoments.ts) on a canvas. */
export const moment = (canvas: HTMLCanvasElement, kind: MomentKind) => figure(canvas, MOMENTS[kind]);

/** The opening screen (src/app.html) shows the flip's first frame as a file
 *  until any script runs; once this module is here, the same person starts
 *  flipping from that very frame, so nothing changes but that it moves. */
export { COIN_THROW_AT };

export function animateBoot() {
  const pic = document.querySelector('#boot picture'), img = pic?.querySelector('img');
  if (!pic || !img || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = document.createElement('canvas');
  c.style.cssText = `display:block;width:${img.width}px;height:${img.height}px`;
  pic.replaceWith(c);
  coinFlip(c).play(0);
}
