// The app's one person (Pact m48, m49): drawn in code, moved by joint angles,
// shown doing each exercise and, later, flipping the coin. Pure: a pose in,
// SVG out, so the same drawing can serve the app, the boot screen and the
// static pages. Colours are classes (app.css, `.fig`), so it follows the theme.
//
// Who it is (the owner's brief, 3 Dec 2026): an adult in their thirties, an
// ordinary build, short hair, no beard or bun, a lavender skin that is nobody's
// skin, the app's green top and blue joggers. Never a body to compare against:
// it never stands beside a weight.
//
// Angles are degrees: 0 points forward (to the right), 90 up. Side view unless
// `front`, which turns the person to face you ("near" limbs on your right).

export type Pt = [number, number];
export type Joint = 'hip' | 'sh' | 'head' | 'eN' | 'wN' | 'eF' | 'wF' | 'kN' | 'aN' | 'toeN' | 'kF' | 'aF' | 'toeF';
export interface Pose {
  torso: number; neck?: number;
  /** Arms: upper arm and forearm, near and far side. */
  uN?: number; fN?: number; uF?: number; fF?: number;
  /** Legs: thigh and shin; ft* the foot, heel to toe. */
  tN?: number; sN?: number; tF?: number; sF?: number; ftN?: number; ftF?: number;
  /** Pins one joint to a spot. Never a joint that a hand or foot target moves. */
  anchor: [Joint, number, number];
  /** Where a wrist or ankle must be: the limb bends to reach it (feet stay planted). */
  handN?: Pt; handF?: Pt; footN?: Pt; footF?: Pt;
  /** Which way elbows and knees bend: 1 turns the joint anticlockwise. */
  elbow?: number; knee?: number;
  /** Where the elbow belongs whatever the hand does (overrides elbow): in front
   *  of the shoulder–hand line, or below it, as a lifter keeps it. */
  elbowSide?: 'front' | 'down';
  front?: boolean;
  /** An arm or leg pointing at you looks shorter: 1 is full length. */
  armReach?: number; legReach?: number;
  /** For a kit to draw: where a thrown coin is between leaving the hand (0) and landing (1); outside that it rests on the hand. */
  flight?: number;
  /** Lying face down: the body's front is towards the floor. */
  prone?: boolean;
}
export interface Key {
  pose: Pose; hold: number; move: number;
  /** How the move runs (default eases in and out). 'linear' for a thrown coin's time, 'in' to start slow, 'out' to settle, 'press' to slow through a lift's sticking point. A move of 0 is a cut. */
  ease?: 'linear' | 'in' | 'out' | 'press';
  /** samples through this move, overriding the move's */
  steps?: number;
}
export type El = { t: 'line' | 'circle' | 'ellipse'; c: string; a: Record<string, number> };
export type Joints = Record<Joint | 'shN' | 'shF' | 'hipN' | 'hipF' | 'neckTop', Pt>;
export type Kit = (j: Joints, p: Pose) => { back?: El[]; mid?: El[]; front?: El[] };
export interface Move {
  keys: Key[]; kit?: Kit;
  /** which key to show when motion is off */ still?: number;
  /** room above the usual frame, for hands that go overhead */ top?: number;
  /** samples through each move (8; more for something spinning fast) */ steps?: number;
  /** the drawing's width, cropped to where it moves (default the whole 0-200) */ x?: [number, number];
  /** a last say on each pose before it is drawn (the head following a coin in the air) */ derive?: (p: Pose) => Pose;
}
export const viewBox = (m: Move) => `${m.x?.[0] ?? 0} ${-(m.top ?? 0)} ${(m.x?.[1] ?? 200) - (m.x?.[0] ?? 0)} ${190 + (m.top ?? 0)}`;

export const L = { torso: 50, neck: 7, head: 10, upper: 28, fore: 25, thigh: 42, shin: 40, foot: 15 };
/** The floor the person stands on, in the 200 x 190 drawing. */
export const FLOOR = 184;
const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
export const go = (p: Pt, a: number, l: number): Pt => [p[0] + l * Math.cos(rad(a)), p[1] - l * Math.sin(rad(a))];
export const mid = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
export const line = (a: Pt, b: Pt, w: number, c: string): El => ({ t: 'line', c, a: { x1: a[0], y1: a[1], x2: b[0], y2: b[1], 'stroke-width': w } });
export const dot = (p: Pt, r: number, c: string): El => ({ t: 'circle', c, a: { cx: p[0], cy: p[1], r } });
export const oval = (p: Pt, rx: number, ry: number, c: string, opacity = 1): El => ({ t: 'ellipse', c, a: { cx: p[0], cy: p[1], rx, ry, opacity } });

/** Two-bone reach: the angles that put the end of a limb on the target. */
function reach(root: Pt, tgt: Pt, a: number, b: number, bend: number): [number, number] {
  const dx = tgt[0] - root[0], dy = root[1] - tgt[1];
  const d = Math.max(Math.abs(a - b) + 0.01, Math.min(Math.hypot(dx, dy), a + b - 0.01));
  const u = Math.atan2(dy, dx) + bend * Math.acos((a * a + d * d - b * b) / (2 * a * d));
  const e: Pt = [root[0] + a * Math.cos(u), root[1] - a * Math.sin(u)];
  return [deg(u), deg(Math.atan2(e[1] - tgt[1], tgt[0] - e[0]))];
}

export function joints(p: Pose): Joints {
  const s = p.front ? 1 : 0, ua = L.upper * (p.armReach ?? 1), fa = L.fore * (p.armReach ?? 1);
  const th = L.thigh * (p.legReach ?? 1), sh = L.shin * (p.legReach ?? 1);
  const q = { uN: -90, fN: -90, tN: -90, sN: -90, ftN: 0, ...p };
  const a = { uF: q.uN, fF: q.fN, tF: q.tN, sF: q.sN, ftF: q.ftN, ...q };
  const hip: Pt = [0, 0], S = go(hip, p.torso, L.torso), nk = p.neck ?? p.torso, across = p.torso - 90;
  const j = { hip, sh: S, shN: go(S, across, 13 * s), shF: go(S, across + 180, 13 * s), hipN: go(hip, across, 7 * s), hipF: go(hip, across + 180, 7 * s) } as Joints;
  j.neckTop = go(S, nk, L.neck); j.head = go(j.neckTop, nk, L.head);
  const arm = (side: 'N' | 'F', u: number, f: number) => { j[`e${side}`] = go(j[`sh${side}`], u, ua); j[`w${side}`] = go(j[`e${side}`], f, fa); };
  const leg = (side: 'N' | 'F', t: number, sn: number, ft: number) => {
    j[`k${side}`] = go(j[`hip${side}`], t, th); j[`a${side}`] = go(j[`k${side}`], sn, sh); j[`toe${side}`] = go(j[`a${side}`], ft, L.foot);
  };
  arm('N', a.uN, a.fN); arm('F', a.uF, a.fF); leg('N', a.tN, a.sN, a.ftN); leg('F', a.tF, a.sF, a.ftF);
  const [name, x, y] = p.anchor, dx = x - j[name][0], dy = y - j[name][1];
  for (const k in j) { const v = j[k as keyof Joints]; j[k as keyof Joints] = [v[0] + dx, v[1] + dy]; }
  const elbow = p.elbow ?? -1, knee = p.knee ?? 1;
  const handF = p.handF ?? (p.handN && [p.handN[0] - 3, p.handN[1]]), footF = p.footF ?? (p.footN && [p.footN[0] - 3, p.footN[1]]);
  // A side for the elbow: of the two ways an arm can reach a point, the one
  // that keeps the elbow there.
  const sided = (root: Pt, tgt: Pt, fallback: number): [number, number] => {
    if (!p.elbowSide) return reach(root, tgt, ua, fa, fallback);
    const [a1, b1] = reach(root, tgt, ua, fa, 1), [a2, b2] = reach(root, tgt, ua, fa, -1);
    const e1 = go(root, a1, ua), e2 = go(root, a2, ua);
    const better = p.elbowSide === 'front' ? e1[0] >= e2[0] : e1[1] >= e2[1];
    return better ? [a1, b1] : [a2, b2];
  };
  if (p.handN) arm('N', ...sided(j.shN, p.handN, elbow));
  if (handF) arm('F', ...sided(j.shF, handF as Pt, s ? -elbow : elbow));
  if (p.footN) leg('N', ...reach(j.hipN, p.footN, th, sh, knee), a.ftN);
  if (footF) leg('F', ...reach(j.hipF, footF as Pt, th, sh, s ? -knee : knee), a.ftF);
  return j;
}

// Real physics (the owner, 3 Dec 2026: "let's get real physics in"). A body's
// weight is spread over its parts in fixed shares (Dempster's segment masses,
// as used in biomechanics), each part's weight sitting a set way along it.
// Standing still, the whole has to stay over the middle of the feet, or the
// person would fall; so a squat's hips go back, more so with a weight in front.
const BODY_KG = 80;
const SHARE = { head: 0.081, trunk: 0.497, upper: 0.028, fore: 0.016, hand: 0.006, thigh: 0.1, shank: 0.0465, foot: 0.0145 };

/** Where the body's weight (and a load held in the hands, kg) is centred, across. */
export function centreOfMass(j: Joints, loadKg = 0): number {
  const at = (a: Pt, b: Pt, f: number) => a[0] + (b[0] - a[0]) * f;
  let m = 0, x = 0;
  const add = (share: number, px: number) => { m += share; x += share * px; };
  add(SHARE.head, j.head[0]);
  add(SHARE.trunk, at(j.hip, j.sh, 0.5));
  for (const s of ['N', 'F'] as const) {
    add(SHARE.upper, at(j[`sh${s}`], j[`e${s}`], 0.436));
    add(SHARE.fore, at(j[`e${s}`], j[`w${s}`], 0.43));
    add(SHARE.hand + loadKg / BODY_KG / 2, j[`w${s}`][0]);
    add(SHARE.thigh, at(j[`hip${s}`], j[`k${s}`], 0.433));
    add(SHARE.shank, at(j[`k${s}`], j[`a${s}`], 0.433));
    add(SHARE.foot, at(j[`a${s}`], j[`toe${s}`], 0.5));
  }
  return x / m;
}

/** The middle of what the feet stand on: between both feet, a third of the
 *  way from ankle to toe (heel to toe, the middle). */
export function baseOfSupport(j: Joints): number {
  const mid = (a: Pt, t: Pt) => a[0] + (t[0] - a[0]) * 0.35;
  return (mid(j.aN, j.toeN) + mid(j.aF, j.toeF)) / 2;
}

/** A standing pose, its hips moved across until it balances over its feet
 *  (the feet stay where they are; arms reaching for a bar keep reaching). */
export function balance(p: Pose, loadKg = 0): Pose {
  let q = p;
  for (let i = 0; i < 6; i++) {
    const j = joints(q), dx = baseOfSupport(j) - centreOfMass(j, loadKg);
    if (Math.abs(dx) < 0.05) break;
    q = { ...q, anchor: [q.anchor[0], q.anchor[1] + dx, q.anchor[2]] };
  }
  return q;
}

/** The drawing of one pose, back to front. */
export function parts(p: Pose, kit?: Kit): El[] {
  const j = joints(p), k = kit?.(j, p) ?? {};
  const arm = (shp: Pt, e: Pt, w: Pt, sk: string, tp: string) => [line(shp, e, 11, sk), line(e, w, 9, sk), line(shp, mid(shp, e, 0.55), 13, tp)];
  const leg = (hp: Pt, kn: Pt, an: Pt, toe: Pt, lg: string, shoe: string) => [line(hp, kn, 16, lg), line(kn, an, 13, lg), line(mid(an, toe, -0.3), toe, 8, shoe)];
  // Hair behind and above, the face pushed the way they look.
  const nk = p.neck ?? p.torso, up: Pt = [Math.cos(rad(nk)), -Math.sin(rad(nk))];
  const fwd: Pt = p.front ? [0, 0] : [Math.cos(rad(nk - 90)), -Math.sin(rad(nk - 90))];
  const hair: Pt = [j.head[0] - fwd[0] * 2.6 + up[0] * (p.front ? 2.6 : 1.9), j.head[1] - fwd[1] * 2.6 + up[1] * (p.front ? 2.6 : 1.9)];
  const face: Pt = [j.head[0] + fwd[0] * 1.9 - up[0] * 1.1, j.head[1] + fwd[1] * 1.9 - up[1] * 1.1];
  const tf = rad(p.torso - 90), b = mid(j.hip, j.sh, 0.4), bulge = p.front ? 0 : 3;
  return [
    ...(k.back ?? []),
    ...arm(j.shF, j.eF, j.wF, 'skf', 'tpf'),
    ...leg(j.hipF, j.kF, j.aF, j.toeF, 'lgf', 'shf'),
    line(j.hipF, j.hipN, 20, 'lg'),
    line(j.hip, mid(j.hip, j.sh, 0.25), p.front ? 28 : 24, 'lg'),
    line(mid(j.hip, j.sh, 0.2), j.sh, p.front ? 30 : 25, 'tp'),
    line(j.shF, j.shN, 18, 'tp'),
    dot([b[0] + Math.cos(tf) * bulge, b[1] - Math.sin(tf) * bulge], 12.5, 'tp'),
    ...leg(j.hipN, j.kN, j.aN, j.toeN, 'lg', 'sh'),
    line(j.sh, j.neckTop, 8, 'sk'),
    dot(hair, 11.6, 'hr'), dot(face, 9.6, 'sk'),
    ...(k.mid ?? []),
    ...arm(j.shN, j.eN, j.wN, 'sk', 'tp'),
    ...(k.front ?? []),
  ];
}

const inout = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t);
// A press's sticking point (Pact m53): off the chest fast, slowest about 40% of
// the way up, where the muscles are worst placed, then quick to lockout. Eases
// in and out like the rest; k sets how much it slows (under 1, so it never stops).
const STICK = { at: 0.4, k: 0.6 };
const press = (t: number) => { const u = inout(t); return u - (STICK.k * (Math.sin(2 * Math.PI * (u - STICK.at)) + Math.sin(2 * Math.PI * STICK.at))) / (2 * Math.PI); };
export const EASE = { inout, linear: (t: number) => t, in: (t: number) => t * t, out: (t: number) => 1 - (1 - t) * (1 - t), press };
const lerpPt = (a: Pt | undefined, b: Pt | undefined, t: number) => (a && b ? mid(a, b, t) : a);
export function lerpPose(a: Pose, b: Pose, t: number): Pose {
  // A number one pose leaves out takes its default (full reach, the head in
  // line with the body), so a move eases out of what it eased into.
  const num = (p: Pose, k: string): number | undefined => (p as unknown as Record<string, number>)[k] ?? (k === 'armReach' || k === 'legReach' ? 1 : k === 'neck' ? p.torso : undefined);
  const o: Record<string, unknown> = { ...a };
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = num(a, k), y = num(b, k);
    if (typeof x === 'number' || typeof y === 'number') o[k] = (x ?? y!) + ((y ?? x!) - (x ?? y!)) * t;
  }
  for (const k of ['handN', 'handF', 'footN', 'footF'] as const) o[k] = lerpPt(a[k], b[k], t);
  o.anchor = [a.anchor[0], ...lerpPt([a.anchor[1], a.anchor[2]], [b.anchor[1], b.anchor[2]], t)!];
  return o as unknown as Pose;
}

/** How long one loop of a move takes, in seconds. */
export const loopLength = (m: Move): number => m.keys.reduce((n, k) => n + k.hold + k.move, 0);

/** The pose at any moment of a looping move (the same easing as samples()),
 *  for drawing every frame instead of a sampled loop. */
export function poseAt(m: Move, t: number): Pose {
  const total = loopLength(m);
  let s = ((t % total) + total) % total;
  const done = (p: Pose) => (m.derive ? m.derive(p) : p);
  for (let i = 0; i < m.keys.length; i++) {
    const k = m.keys[i], next = m.keys[(i + 1) % m.keys.length].pose;
    if (s < k.hold) return done(k.pose);
    s -= k.hold;
    if (s < k.move) return done(lerpPose(k.pose, next, EASE[k.ease ?? 'inout'](s / k.move)));
    s -= k.move;
  }
  return done(m.keys[0].pose);
}

/** The loop sampled: the start and end of each hold, and eight steps through each move. */
export function samples(keys: Key[], steps = 8): { t: number; pose: Pose }[] {
  const out: { t: number; pose: Pose }[] = [];
  let t = 0;
  keys.forEach((k, i) => {
    const next = keys[(i + 1) % keys.length].pose;
    out.push({ t, pose: k.pose });
    if (k.hold > 0) out.push({ t: (t += k.hold), pose: k.pose });
    const e = EASE[k.ease ?? 'inout'], n0 = k.move > 0 ? (k.steps ?? steps) : 1;
    for (let n = 1; n < n0; n++) out.push({ t: t + (k.move * n) / n0, pose: lerpPose(k.pose, next, e(n / n0)) });
    t += k.move;
  });
  out.push({ t, pose: keys[0].pose });
  return out;
}

const n1 = (v: number) => String(Math.round(v * 10) / 10);
const tag = (e: El, attrs: string, inner = '') => `<${e.t} class="${e.c}"${attrs}>${inner}</${e.t}>`;

/** The move as an SVG that loops by itself (SMIL: no script runs per frame), or still. */
export function figureSvg(move: Move, still = false): string {
  const head = `<svg class="fig" viewBox="${viewBox(move)}" aria-hidden="true">`
    + `<line class="fl" x1="8" y1="${FLOOR}" x2="192" y2="${FLOOR}" stroke-width="3"/>`;
  if (still || move.keys.length < 2) {
    const p = move.keys[(move.still ?? 1) % move.keys.length].pose;
    const els = parts(move.derive ? move.derive(p) : p, move.kit);
    return head + els.map((e) => tag(e, Object.entries(e.a).map(([k, v]) => ` ${k}="${n1(v)}"`).join(''))).join('') + '</svg>';
  }
  const ss = samples(move.keys, move.steps), total = ss[ss.length - 1].t;
  const frames = ss.map((s) => parts(move.derive ? move.derive(s.pose) : s.pose, move.kit));
  const kt = ss.map((s) => (s.t / total).toFixed(4)).join(';');
  return head + frames[0].map((e, i) => {
    let attrs = '', inner = '';
    for (const k of Object.keys(e.a)) {
      const vals = frames.map((f) => n1(f[i].a[k]));
      if (vals.every((v) => v === vals[0])) attrs += ` ${k}="${vals[0]}"`;
      else { attrs += ` ${k}="${vals[0]}"`; inner += `<animate attributeName="${k}" dur="${total.toFixed(2)}s" repeatCount="indefinite" keyTimes="${kt}" values="${vals.join(';')}"/>`; }
    }
    return tag(e, attrs, inner);
  }).join('') + '</svg>';
}

// The person flipping the coin (Pact m51): the app's face where it waits or
// teaches. Real enough to believe (the owner, 3 Dec 2026: "it looks a little
// fake"): a small dip before the flick, the thumb and forearm snapping up, the
// coin on a true arc (slowing as it rises, quickening as it falls) turning at
// a steady rate with its edge and a glint showing, the head following it, a
// reach to catch, a give as it lands, a look down at it, and a sway at rest.
const COIN_R = 4.2, COIN_H = 46, HALF_TURNS = 9;
const ready: Pose = { torso: 89, neck: 90, uN: -78, fN: 2, uF: -94, fF: -94, anchor: ['hip', 96, 94.6], footN: [98, 176], footF: [95, 176], flight: 0 };
const onHand = (j: Joints): Pt => [j.wN[0] + 3.5, j.wN[1] - 2.2];
const FLICK: Pose = { ...ready, uN: -70, fN: 38, neck: 94, anchor: ['hip', 96, 94.2] };
const CATCH: Pose = { ...ready, uN: -74, fN: 14, neck: 92, flight: 1 };
const LAUNCH_AT = onHand(joints(FLICK)), CATCH_AT = onHand(joints(CATCH));
const aloft = (f: number) => f > 0 && f < 1;
const COIN: Kit = (j, p) => {
  const f = p.flight ?? 0;
  let at = onHand(j), ry = 1.1, c = 1;
  if (aloft(f)) {
    at = [LAUNCH_AT[0] + (CATCH_AT[0] - LAUNCH_AT[0]) * f, LAUNCH_AT[1] + (CATCH_AT[1] - LAUNCH_AT[1]) * f - 4 * COIN_H * f * (1 - f)];
    c = Math.cos(Math.PI * HALF_TURNS * f);
    ry = Math.max(0.35, COIN_R * Math.abs(c));
  }
  const edge: Pt = [at[0], at[1] + 0.9];
  return { front: [
    oval(edge, COIN_R, ry + 0.25, 'cne'),
    oval(at, COIN_R, ry, 'cn'),
    oval(at, COIN_R * 0.72, Math.max(0.2, ry * 0.72), 'cnt', c < 0 ? 0.5 : 0),
    oval([at[0] - 1.3, at[1] - ry * 0.35], 1.1, Math.max(0.2, ry * 0.25), 'cng', aloft(f) ? 0.9 * Math.max(0, c) ** 6 : 0.35),
  ] };
};
/** The head follows the coin: up as it rises, back down as it falls. */
const follow = (p: Pose): Pose => (aloft(p.flight ?? 0) ? { ...p, neck: (p.neck ?? p.torso) + 30 * 4 * (p.flight ?? 0) * (1 - (p.flight ?? 0)) } : p);
export const COIN_FLIP: Move = {
  kit: COIN, derive: follow, top: 0, still: 4, x: [46, 154],
  keys: [
    { pose: ready, hold: 0.45, move: 0.5 },
    { pose: { ...ready, torso: 88.3, neck: 89 }, hold: 0.15, move: 0.3 },
    // The dip: knees give a little, the hand drops to load the flick.
    { pose: { ...ready, uN: -82, fN: -9, anchor: ['hip', 96, 96.2] }, hold: 0.05, move: 0.11, ease: 'in' },
    // The flick; the coin leaves the thumb and flies on its own clock.
    { pose: FLICK, hold: 0, move: 0.34, ease: 'linear', steps: 28 },
    { pose: { ...ready, uN: -80, fN: 0, neck: 90, flight: 0.5 }, hold: 0, move: 0.34, ease: 'linear', steps: 28 },
    // The catch, then the hand gives with the coin's weight.
    { pose: CATCH, hold: 0, move: 0.14, ease: 'out' },
    { pose: { ...ready, uN: -80, fN: -7, neck: 82, flight: 1, anchor: ['hip', 96, 95.4] }, hold: 0, move: 0.32 },
    // A look at how it landed.
    { pose: { ...ready, fN: 3, neck: 66, flight: 1 }, hold: 0.85, move: 0.45 },
    // Back at rest, then a cut to the start (the coin is on the hand both ways).
    { pose: { ...ready, flight: 1 }, hold: 0, move: 0 },
  ],
};
/** Seconds into the coin flip where the throw begins (the dip before the
 *  flick): pull-to-refresh winds up to here as the finger pulls, and lets go from here. */
export const COIN_THROW_AT = COIN_FLIP.keys.slice(0, 2).reduce((t, k) => t + k.hold + k.move, 0);
