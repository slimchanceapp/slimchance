// Real people's movement for the figure (Pact m53, 3 Dec 2026, the owner: "you
// gotta go really deep to make it look realistic"). Reads recordings from the
// CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu: "free for all
// uses"; the database was created with funding from NSF EIA-0196217), sees each
// from the side, and writes src/lib/training/tracks.ts: per frame, the angles
// and heights the moves are built from, measured in leg lengths so they fit our
// figure. The recordings themselves stay out of the repo (tens of MB).
//
//   node scripts/mocap-tracks.mjs [folder with 13.asf, 13_29.amc, 144.asf, 144_17.amc, 26.asf, 26_10.amc]
//
// Each recording is a skeleton (.asf: bones, their directions and lengths) and
// motion (.amc: every bone's rotation, 120 frames a second).
import { readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';

const DIR = process.argv[2] ?? `${homedir()}/.local/share/slimchance/mocap`;
const FPS = 15;

const rad = (d) => (d * Math.PI) / 180;
const mul = (a, b) => a.map((r) => [0, 1, 2].map((j) => r[0] * b[0][j] + r[1] * b[1][j] + r[2] * b[2][j]));
const vec = (m, v) => m.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
const T = (m) => [0, 1, 2].map((i) => [0, 1, 2].map((j) => m[j][i]));
const rx = (a) => [[1, 0, 0], [0, Math.cos(a), -Math.sin(a)], [0, Math.sin(a), Math.cos(a)]];
const ry = (a) => [[Math.cos(a), 0, Math.sin(a)], [0, 1, 0], [-Math.sin(a), 0, Math.cos(a)]];
const rz = (a) => [[Math.cos(a), -Math.sin(a), 0], [Math.sin(a), Math.cos(a), 0], [0, 0, 1]];
const I = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const euler = (x, y, z, order) => order.split('').reduce((m, a) => mul({ X: rx(rad(x)), Y: ry(rad(y)), Z: rz(rad(z)) }[a], m), I);

function readAsf(path) {
  const t = readFileSync(path, 'utf8');
  const bones = { root: { dir: [0, 0, 0], len: 0, C: I, Cinv: I, dof: [] } };
  for (const blk of t.slice(t.indexOf(':bonedata'), t.indexOf(':hierarchy')).split('begin').slice(1)) {
    const ax = /axis\s+(\S+)\s+(\S+)\s+(\S+)\s+(\w+)/.exec(blk), C = euler(+ax[1], +ax[2], +ax[3], ax[4]);
    bones[/name\s+(\S+)/.exec(blk)[1]] = {
      dir: /direction\s+(\S+)\s+(\S+)\s+(\S+)/.exec(blk).slice(1).map(Number), len: +/length\s+(\S+)/.exec(blk)[1], C, Cinv: T(C),
      dof: (/dof\s+([^\n]+)/.exec(blk)?.[1] ?? '').trim().split(/\s+/).filter(Boolean),
    };
  }
  const children = {};
  for (const line of t.slice(t.indexOf(':hierarchy')).split('\n').slice(2)) {
    const p = line.trim().split(/\s+/);
    if (p[0] && p[0] !== 'end') children[p[0]] = p.slice(1);
  }
  return { bones, children };
}

function readAmc(path) {
  const frames = [];
  let cur = null;
  for (const l of readFileSync(path, 'utf8').split('\n')) {
    if (/^\d+\s*$/.test(l)) { frames.push((cur = {})); continue; }
    if (!cur || !l.trim() || l.startsWith('#') || l.startsWith(':')) continue;
    const p = l.trim().split(/\s+/);
    cur[p[0]] = p.slice(1).map(Number);
  }
  return frames;
}

/** Every bone's end in 3D for one frame (forward kinematics). */
function bonesAt(sk, frame) {
  const out = {};
  const walk = (name, M, p) => {
    const b = sk.bones[name], v = frame[name] ?? [];
    const ang = { rx: 0, ry: 0, rz: 0 };
    b.dof.forEach((d, i) => { if (d in ang) ang[d] = rad(v[i] ?? 0); });
    const G = mul(M, mul(b.C, mul(mul(rz(ang.rz), mul(ry(ang.ry), rx(ang.rx))), b.Cinv)));
    const end = p.map((x, i) => x + vec(G, b.dir)[i] * b.len);
    out[name] = end;
    for (const ch of sk.children[name] ?? []) walk(ch, G, end);
  };
  const [tx, ty, tz, a, b, c] = frame.root;
  const R = mul(rz(rad(c)), mul(ry(rad(b)), rx(rad(a))));
  out.root = [tx, ty, tz];
  for (const ch of sk.children.root ?? []) walk(ch, R, out.root);
  return out;
}

/** A recording seen from the side (the plane of the body's forward and up at
 *  the first frame), facing right, FPS frames a second, in leg lengths. */
function side(subject, motion, from, to, near) {
  const sk = readAsf(`${DIR}/${subject}.asf`), fr = readAmc(`${DIR}/${motion}.amc`);
  const leg = sk.bones.lfemur.len + sk.bones.ltibia.len;
  const p0 = bonesAt(sk, fr[from]);
  const right = p0.rhipjoint.map((v, i) => v - p0.lhipjoint[i]);
  let fwd = [-right[2], 0, right[0]]; // up x right, on the floor
  const n = Math.hypot(fwd[0], fwd[2]); fwd = [fwd[0] / n, 0, fwd[2] / n];
  const flip = (() => { const t = p0[`${near}toes`], a = p0[`${near}tibia`]; return (t[0] - a[0]) * fwd[0] + (t[2] - a[2]) * fwd[2] < 0 ? -1 : 1; })();
  const out = [];
  for (let f = from; f <= to; f += 120 / FPS) {
    const p = bonesAt(sk, fr[f]), o = {};
    for (const [k, v] of Object.entries(p)) o[k] = [(flip * (v[0] * fwd[0] + v[2] * fwd[2])) / leg, v[1] / leg];
    out.push(o);
  }
  return out;
}

const deg = (a, b) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const unwrap = () => { let last = null; return (a) => { if (last != null) { while (a - last > 180) a -= 360; while (a - last < -180) a += 360; } return (last = a); }; };
const r1 = (v) => Math.round(v * 10) / 10, r3 = (v) => Math.round(v * 1000) / 1000;

/** Angles (degrees, 0 forward, 90 up) of the torso, head and arms, and where the
 *  hips and ankles are (leg lengths; y up from the lowest ankle of the clip). */
function track(subject, motion, from, to, near) {
  const fr = side(subject, motion, from, to, near), far = near === 'l' ? 'r' : 'l';
  const floor = Math.min(...fr.flatMap((f) => [f.ltibia[1], f.rtibia[1]]));
  const x0 = fr[0][`${near}tibia`][0];
  const U = Object.fromEntries(['torso', 'neck', 'uN', 'fN', 'uF', 'fF', 'ftN', 'ftF'].map((k) => [k, unwrap()]));
  const P = (f, k) => [f[k][0] - x0, f[k][1] - floor];
  return fr.map((f) => {
    const hip = mid(P(f, 'lhipjoint'), P(f, 'rhipjoint'));
    return [
      r1(U.torso(deg(hip, mid(P(f, 'lclavicle'), P(f, 'rclavicle'))))), r1(U.neck(deg(P(f, 'lowerneck'), P(f, 'head')))),
      r1(U.uN(deg(P(f, `${near}clavicle`), P(f, `${near}humerus`)))), r1(U.fN(deg(P(f, `${near}humerus`), P(f, `${near}radius`)))),
      r1(U.uF(deg(P(f, `${far}clavicle`), P(f, `${far}humerus`)))), r1(U.fF(deg(P(f, `${far}humerus`), P(f, `${far}radius`)))),
      r3(hip[0]), r3(hip[1]),
      r3(P(f, `${near}tibia`)[0]), r3(P(f, `${near}tibia`)[1]), r1(U.ftN(deg(P(f, `${near}tibia`), P(f, `${near}toes`)))),
      r3(P(f, `${far}tibia`)[0]), r3(P(f, `${far}tibia`)[1]), r1(U.ftF(deg(P(f, `${far}tibia`), P(f, `${far}toes`)))),
    ];
  });
}

/** A recording seen from the front (facing us, the person's left on our right,
 *  as the figure's front view draws it): limb angles in that plane, how much
 *  of each limb's length shows (a bent knee pointing at us looks shorter), and
 *  how high the lowest ankle is off the floor (leg lengths). */
function front(subject, motion, from, to) {
  const sk = readAsf(`${DIR}/${subject}.asf`), fr = readAmc(`${DIR}/${motion}.amc`);
  const leg = sk.bones.lfemur.len + sk.bones.ltibia.len, arm = sk.bones.lhumerus.len + sk.bones.lradius.len;
  const p0 = bonesAt(sk, fr[from]);
  let left = [p0.lhipjoint[0] - p0.rhipjoint[0], 0, p0.lhipjoint[2] - p0.rhipjoint[2]];
  const n = Math.hypot(left[0], left[2]); left = [left[0] / n, 0, left[2] / n];
  const frames = [];
  for (let f = from; f <= to; f += 120 / FPS) {
    const p = bonesAt(sk, fr[f]), o = {};
    for (const [k, v] of Object.entries(p)) o[k] = [(v[0] * left[0] + v[2] * left[2]) / leg, v[1] / leg];
    frames.push(o);
  }
  const floor = Math.min(...frames.flatMap((f) => [f.ltibia[1], f.rtibia[1]]));
  const U = Object.fromEntries(['torso', 'neck', 'uN', 'fN', 'uF', 'fF', 'tN', 'sN', 'tF', 'sF'].map((k) => [k, unwrap()]));
  const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  return frames.map((f) => {
    const hip = mid(f.lhipjoint, f.rhipjoint);
    const legShows = (len(f.lhipjoint, f.lfemur) + len(f.lfemur, f.ltibia) + len(f.rhipjoint, f.rfemur) + len(f.rfemur, f.rtibia)) / 2;
    const armShows = (len(f.lclavicle, f.lhumerus) + len(f.lhumerus, f.lradius) + len(f.rclavicle, f.rhumerus) + len(f.rhumerus, f.rradius)) / 2;
    return [
      r1(U.torso(deg(hip, mid(f.lclavicle, f.rclavicle)))), r1(U.neck(deg(f.lowerneck, f.head))),
      r1(U.uN(deg(f.lclavicle, f.lhumerus))), r1(U.fN(deg(f.lhumerus, f.lradius))), r1(U.uF(deg(f.rclavicle, f.rhumerus))), r1(U.fF(deg(f.rhumerus, f.rradius))),
      r1(U.tN(deg(f.lhipjoint, f.lfemur))), r1(U.sN(deg(f.lfemur, f.ltibia))), r1(U.tF(deg(f.rhipjoint, f.rfemur))), r1(U.sF(deg(f.rfemur, f.rtibia))),
      r3(Math.min(1, (armShows * leg) / arm)), r3(Math.min(1, legShows)), r3(Math.min(f.ltibia[1], f.rtibia[1]) - floor),
    ];
  });
}
const FRONT_COLS = ['torso', 'neck', 'uN', 'fN', 'uF', 'fF', 'tN', 'sN', 'tF', 'sF', 'armReach', 'legReach', 'air'];

const COLS = ['torso', 'neck', 'uN', 'fN', 'uF', 'fF', 'hipX', 'hipY', 'aNX', 'aNY', 'ftN', 'aFX', 'aFY', 'ftF'];
const TRACKS = {
  // Subject 13, trial 29: a deep bodyweight squat, arms rising to balance.
  SQUAT: track('13', '13_29', 3790, 4140, 'l'),
  // Subject 144, trial 17: a forward lunge, stepping out with the right leg and back.
  LUNGE: track('144', '144_17', 700, 1000, 'r'),
  // Subject 26, trial 10: bending to lift something from the floor and standing up with it.
  HINGE: track('26', '26_10', 60, 480, 'l'),
};
const FRONT_TRACKS = {
  // Subject 13, trial 29 again: two jumping jacks before the squats.
  JACKS: front('13', '13_29', 135, 405),
};

const rowsOf = (all) => Object.entries(all).map(([k, rows]) => `export const ${k}: Track = [\n${rows.map((r) => `  [${r.join(', ')}],`).join('\n')}\n];`).join('\n\n');
const body = rowsOf(TRACKS);
writeFileSync('src/lib/training/tracks.ts', `// Generated by scripts/mocap-tracks.mjs: do not edit. Real people's movement,
// from the CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu; created
// with funding from NSF EIA-0196217), seen from the side at ${FPS} frames a second.
// Angles in degrees (0 forward, 90 up); positions in leg lengths, x from the
// near ankle's first place, y up from the floor.
export const TRACK_FPS = ${FPS};
export type Track = number[][];
export const COL = { ${COLS.map((c, i) => `${c}: ${i}`).join(', ')} } as const;

${body}

// Seen from the front: limb angles in that plane, how much of the arms and
// legs shows (1 is full length), the lowest ankle's height off the floor.
export const FCOL = { ${FRONT_COLS.map((c, i) => `${c}: ${i}`).join(', ')} } as const;

${rowsOf(FRONT_TRACKS)}
`);
console.log(Object.entries({ ...TRACKS, ...FRONT_TRACKS }).map(([k, r]) => `${k}: ${r.length} frames`).join(', '));
