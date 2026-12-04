// Every exercise the app suggests, as the figure doing it (Pact m48). These
// replaced the YouTube embeds and the borrowed photos: they work offline, put
// no outside player inside the app, never go dead, and look like the app.
//
// Each move loops between a few key poses. Standing moves pin the hip and
// let the feet reach the floor, so the feet stay planted while the body moves.
// `npm run figures` draws every move to one sheet for checking by eye; the
// self-checks hold each one inside its frame and resting on the floor.
import { FLOOR, L, balance, dot, go, joints, line, mid, type El, type Key, type Kit, type Move, type Pose, type Pt } from '../figure.ts';
import { COL as C, FCOL as F, HINGE, JACKS, LUNGE, SQUAT, TRACK_FPS, type Track } from './tracks.ts';

const pad = (a: Pt, b: Pt) => line(a, b, 9, 'ktd');
const post = (a: Pt, b: Pt) => line(a, b, 4, 'ktd');
const cable = (a: Pt, b: Pt) => line(a, b, 2, 'kc');
const both = (...kits: Kit[]): Kit => (j, p) => {
  const out = kits.map((k) => k(j, p));
  return { back: out.flatMap((o) => o.back ?? []), mid: out.flatMap((o) => o.mid ?? []), front: out.flatMap((o) => o.front ?? []) };
};
const still = (back: El[]): Kit => () => ({ back });

// Dumbbells seen end-on, a barbell's plate end-on, a dumbbell held upright.
const DB: Kit = (j) => ({ mid: [dot(j.wF, 7.5, 'ktd')], front: [dot(j.wN, 8, 'kt')] });
const PLATE: Kit = (j) => ({ front: [dot(j.wN, 11, 'kt'), dot(j.wN, 3.5, 'ktd')] });
const GOBLET: Kit = (j) => {
  const w = j.wN;
  return { mid: [line([w[0] - 1, w[1] - 10], [w[0] - 1, w[1] + 8], 5, 'ktd'), line([w[0] - 8, w[1] - 11], [w[0] + 6, w[1] - 11], 8, 'kt'), line([w[0] - 8, w[1] + 9], [w[0] + 6, w[1] + 9], 8, 'kt')] };
};
const BAND: Kit = (j) => ({ front: [line(j.wF, j.wN, 3, 'kb')] });
// A barbell's plate, end on, where the bar rests: in the elbows (Zercher), on
// the upper back, or on the front of the shoulders.
const plateAt = (p: Pt): El[] => [dot(p, 11, 'kt'), dot(p, 3.5, 'ktd')];
const ZERCHER: Kit = (j) => ({ front: plateAt(j.eN) });
const BACK_BAR: Kit = (j, p) => ({ mid: plateAt(go(j.sh, p.torso + 95, 7)) });
const FRONT_BAR: Kit = (j, p) => ({ front: plateAt(go(j.sh, p.torso - 85, 7)) });
const KB: Kit = (j) => ({ front: [dot([j.wN[0], j.wN[1] + 7], 6.5, 'kt'), dot([j.wN[0], j.wN[1] + 1.5], 2.5, 'ktd')] });
const EZ: Kit = (j) => ({ front: [dot(j.wN, 5.5, 'kt'), dot(j.wN, 2, 'ktd')] });

const FOOT = 176; // ankle height when standing on the floor
const stand: Pose = { torso: 89, neck: 90, uN: -88, fN: -88, uF: -92, fF: -92, anchor: ['hip', 100, 94.6], footN: [102, FOOT], footF: [99, FOOT] };
const at = (x: number, y: number): Pose['anchor'] => ['hip', x, y];
const front: Pose = { torso: 90, neck: 90, front: true, tN: -88, sN: -90, tF: -92, sF: -90, uN: -84, fN: -86, uF: -96, fF: -94, anchor: ['hip', 100, 94.6] };
const goblet = (torso: number) => ({ uN: torso - 165, fN: torso - 30, uF: torso - 160, fF: torso - 26 });
// Real physics (3 Dec 2026): a standing body balances over the middle of its
// feet, the load in its hands counted (kg), so the hips find their own place;
// a hanging weight hangs straight down; a bar travels a straight line (the
// hands reach for it and the arms bend to stay on it); and the tempo is a
// lifter's: lowered slowly, lifted faster, a short pause between.
const balanced = (kg = 0) => (p: Pose) => balance(p, kg);
const BAR_X = 105; // over the middle of the feet when standing

// Real people's movement (Pact m53): the squats and the lunge play a recorded
// person frame by frame (tracks.ts, from the CMU motion capture database), on
// our figure's own lengths. The squat keeps the recording's timing, depth curve,
// lean, head and, bodyweight, its arms reaching forward to balance; a weighted
// squat stays more upright and less deep the way lifters do (lean and depth
// scaled), holds its weight its own way, and balances its load over its feet.
const LEG = L.thigh + L.shin;
const near = (a: number, ref: number) => a + 360 * Math.round((ref - a) / 360);
/** A recording as keys, one a frame (`slow` stretches a frame's time); a rest
 *  after the last, then back to the first the short way round (an angle that
 *  went past 180 doesn't spin back). */
function played(track: Track, pose: (r: number[], i: number) => Pose, rest: number, slow = (_i: number) => 1): Key[] {
  const keys: Key[] = track.map((r, i) => ({ pose: pose(r, i), hold: 0, move: slow(i) / TRACK_FPS, ease: 'linear', steps: 2 }));
  const first = keys[0].pose as unknown as Record<string, unknown>, last = keys[keys.length - 1].pose as unknown as Record<string, unknown>;
  const back = Object.fromEntries(Object.entries(first).map(([k, v]) => [k, typeof v === 'number' && typeof last[k] === 'number' ? near(v, last[k] as number) : v]));
  keys[keys.length - 1] = { ...keys[keys.length - 1], hold: rest, move: 0.4, ease: undefined, steps: 8 };
  keys.push({ pose: back as unknown as Pose, hold: 0, move: 0 });
  return keys;
}
const deepest = (t: Track) => t.reduce((b, r, i) => (r[C.hipY] < t[b][C.hipY] ? i : b), 0);
const SQ_TOP = SQUAT[0][C.hipY];
const squatted = (lean: number, depth: number, arms?: (torso: number) => Partial<Pose>) => (r: number[]): Pose => {
  const torso = 90 - (90 - r[C.torso]) * lean;
  return {
    ...stand, torso, neck: r[C.neck] + torso - r[C.torso],
    ...(arms ? arms(torso) : { uN: r[C.uN], fN: r[C.fN], uF: r[C.uF], fF: r[C.fF] }),
    anchor: at(102 + (r[C.hipX] - r[C.aNX]) * LEG, FOOT - (SQ_TOP - (SQ_TOP - r[C.hipY]) * depth) * LEG), footN: [102, FOOT],
  };
};
const squatMove = (kit: Kit | undefined, kg: number, lean: number, depth: number, arms?: (torso: number) => Partial<Pose>): Move =>
  ({ kit, derive: balanced(kg), still: deepest(SQUAT), keys: played(SQUAT, squatted(lean, depth, arms), 0.6) });
// The lunge as recorded: a step forward with the near leg, down until the back
// knee nearly brushes the floor, the back heel rising, and a push back to standing.
// Fitting the recording to our figure, the way motion capture is fitted to any
// body: the back foot pivots on its toes, which stay where they are (no
// skating); the stepping foot comes home to where it started, the difference
// made up while it is in the air; a foot tipped onto its toes stops where they
// meet the floor (our feet are a touch shorter); and the recording stands with
// its hips ahead of its ankles (the person's own calibration), so standing, the
// hips move back until the person balances over their feet (less as the feet
// part, none in the full stride, where the recorded reach is the person's own).
const LUNGE_X = 58;
const ft0 = { N: LUNGE[0][C.ftN], F: LUNGE[0][C.ftF] };
const toes = (ankleY: number, ft: number) => Math.max(ft, -(Math.asin(Math.min(1, (FLOOR - 2.5 - ankleY) / L.foot)) * 180) / Math.PI);
const BACK_TOE = LUNGE_X + LUNGE[0][C.aFX] * LEG + L.foot;
const aloft = (r: number[]) => r[C.aNY] > 0.05;
const homeBy = (LUNGE[0][C.aNX] - LUNGE[LUNGE.length - 1][C.aNX]) * LEG;
const lastSwing = LUNGE.map((r, i) => (i > deepest(LUNGE) && aloft(r) ? i : -1)).filter((i) => i >= 0);
const home = (i: number) => (i <= lastSwing[0] - 1 ? 0 : i > lastSwing[lastSwing.length - 1] ? homeBy : (homeBy * (i - lastSwing[0] + 1)) / (lastSwing.length + 1));
// The recorded arms swing up to shoulder height and past (that person's own
// flourish); ours keep a third of it, a natural swing from hanging arms.
const swing = (u: number, f: number, s: 'N' | 'F') => {
  const up = -90 + (near(u, -90) + 90) * 0.35;
  return { [`u${s}`]: up, [`f${s}`]: up + near(f - u, 0) * 0.5 };
};
const lungeRaw = (r: number[], i: number, dx = 0): Pose => {
  const yN = FOOT - r[C.aNY] * LEG, yF = FOOT - r[C.aFY] * LEG, ftF = toes(yF, r[C.ftF] - ft0.F);
  return {
    torso: r[C.torso], neck: r[C.neck], ...swing(r[C.uN], r[C.fN], 'N'), ...swing(r[C.uF], r[C.fF], 'F'),
    anchor: at(LUNGE_X + r[C.hipX] * LEG + dx * Math.max(0, 1 - Math.abs(r[C.aNX] - r[C.aFX]) / 0.4), FOOT - r[C.hipY] * LEG),
    footN: [LUNGE_X + r[C.aNX] * LEG + home(i), yN], ftN: toes(yN, r[C.ftN] - ft0.N),
    footF: [BACK_TOE - L.foot * Math.cos((ftF * Math.PI) / 180), yF], ftF,
  };
};
const LUNGE_FIX = balance(lungeRaw(LUNGE[0], 0)).anchor[1] - lungeRaw(LUNGE[0], 0).anchor[1];
const lunged = (r: number[], i: number) => lungeRaw(r, i, LUNGE_FIX);
const LUNGE_LANDS = LUNGE.findIndex((r, i) => i > 0 && aloft(LUNGE[i - 1]) && !aloft(r));
// The deadlift as a recorded lift from the floor (subject 26 bending to pick
// something up and standing with it): the hips follow the recorded hips and the
// torso the recorded torso (leaning a tenth less: the chest a little higher than
// a pick-up), the arms hang straight, so the bar goes where straight arms take
// it, and the hips slide back until the load balances. How deep the hips go is
// solved so the plate (full size, as a real bar starts about 20 cm up) just
// touches the floor at the bottom.
const DL_R = 20, GRIP = 4.5, H_TOP = HINGE[0][C.hipY];
const hingedAt = (d: number) => (r: number[]): Pose => {
  const torso = 90 - (90 - r[C.torso]) * 0.9;
  return {
    ...stand, torso, neck: r[C.neck] + torso - r[C.torso], uN: -90, fN: -90, uF: -90, fF: -90,
    anchor: at(102 + (r[C.hipX] - r[C.aNX]) * LEG, FOOT - (H_TOP - (H_TOP - r[C.hipY]) * d) * LEG), footN: [102, FOOT],
  };
};
const barY = (p: Pose) => p.anchor[2] - L.torso * Math.sin((p.torso * Math.PI) / 180) + L.upper + L.fore + GRIP;
const DL_DEPTH = (() => {
  let lo = 0.3, hi = 1.5;
  for (let i = 0; i < 40; i++) { const d = (lo + hi) / 2; if (Math.max(...HINGE.map((r) => barY(hingedAt(d)(r)))) < FLOOR - DL_R) lo = d; else hi = d; }
  return (lo + hi) / 2;
})();
const hinged = hingedAt(DL_DEPTH);
// The Romanian deadlift and the good morning hinge on the same recording's
// timing: the torso folds and rises as the recorded person's did (scaled to
// each lift's own bottom), the head in line with the back, the knees soft (the
// hips drop a little as the torso folds), and the hips slide back until the
// load balances.
// Jumping jacks as recorded (subject 13), seen from the front: the arms sweep
// up to meet overhead as the feet jump apart, and back. The feet land on the
// floor when the recorded feet did and leave it by the recorded hop; a knee
// bent towards us on landing shows as a shorter leg, as it would.
const jacked = (r: number[]): Pose => {
  const p: Pose = {
    front: true, torso: r[F.torso], neck: r[F.neck], uN: r[F.uN], fN: r[F.fN], uF: r[F.uF], fF: r[F.fF],
    tN: r[F.tN], sN: r[F.sN], tF: r[F.tF], sF: r[F.sF], armReach: r[F.armReach], legReach: r[F.legReach], anchor: ['hip', 100, 0],
  };
  const j = joints(p);
  return { ...p, anchor: ['hip', 100, FOOT - r[F.air] * LEG - Math.max(j.aN[1], j.aF[1])] };
};
const T_LOW = Math.min(...HINGE.map((r) => r[C.torso]));
const hingeTimed = (bottom: number, drop: number, arms: (torso: number) => Partial<Pose>, footX: number) => (r: number[]): Pose => {
  const torso = 90 - ((90 - r[C.torso]) * (90 - bottom)) / (90 - T_LOW);
  return {
    ...stand, torso, neck: torso + 4, ...arms(torso),
    anchor: at(footX - 2, stand.anchor[2] + (drop * Math.max(0, 90 - torso)) / (90 - bottom)), footN: [footX, FOOT],
  };
};

// On all fours (bird dog, glute kickback): knees under the hips, hands under
// the shoulders, the back flat; arms are longer than thighs, so the shoulders
// sit a little higher than the hips.
// Plain angles, not hand targets, so a reaching arm swings rather than snaps:
// at this tilt the shoulders sit one arm's length above the floor.
const all4: Pose = { torso: 12.7, neck: 12.7, uN: -90, fN: -90, uF: -90, fF: -90, tN: -90, sN: 180, ftN: 180, tF: -90, sF: 180, ftF: 180, anchor: ['hip', 86, 136] };
// High plank for mountain climbers: hands under the shoulders, the body a line.
// The feet swap with a small hop, both off the floor for a moment, as people do.
const CLIMB = { drive: [108, 160] as Pt, back: [15, 165] as Pt, hopN: [80, 163] as Pt, hopF: [76, 163] as Pt };
const climbAt = (footN: Pt, footF: Pt, ftN: number, ftF: number): Pose =>
  ({ torso: 12, neck: 10, ftN, ftF, anchor: ['sh', 140, 128], handN: [146, 178], handF: [143, 178], elbowSide: 'front', footN, footF, knee: 1 });
export const MOVES: Record<string, Move> = {
  // Back flat against a wall, thighs level, held: the burn is the point.
  'wall-sit': {
    kit: still([line([60, 10], [60, FLOOR], 4, 'ktd')]),
    keys: [
      { pose: { torso: 90, neck: 90, uN: -86, fN: -86, uF: -88, fF: -88, tN: 0, sN: -90, tF: -2, sF: -91, anchor: ['hip', 72, 136] }, hold: 1.6, move: 1.6 },
      { pose: { torso: 90.6, neck: 91, uN: -85, fN: -85, uF: -87, fF: -87, tN: 0, sN: -90, tF: -2, sF: -91, anchor: ['hip', 72, 136.4] }, hold: 1.6, move: 1.6 },
    ],
  },
  // One arm forward and the opposite leg back, level with the back, then the other pair.
  'bird-dog': {
    keys: [
      { pose: all4, hold: 0.3, move: 0.9 },
      { pose: { ...all4, uN: 4, fN: 4, tF: -182, sF: 180, ftF: 270 }, hold: 1.0, move: 0.9 },
      { pose: all4, hold: 0.3, move: 0.9 },
      { pose: { ...all4, uF: 4, fF: 4, tN: -182, sN: 180, ftN: 270 }, hold: 1.0, move: 0.9 },
    ],
  },
  // The knee bent, the heel driven up behind until the thigh is level with the back.
  'glute-kickback': {
    keys: [
      { pose: all4, hold: 0.3, move: 0.7 },
      { pose: { ...all4, tN: -174, sN: 96, ftN: 6 }, hold: 0.4, move: 1.2 },
    ],
  },
  // A rope on a cable at face height, pulled to the face, elbows high and out to
  // the sides (so from the side the upper arm looks short, the elbow just above
  // the shoulder).
  'face-pull': {
    kit: (j) => ({ back: [cable(j.wN, [196, 46]), line([194, 40], [194, 52], 4, 'ktd')], front: [line([j.wN[0], j.wN[1] - 4], [j.wN[0] + 1, j.wN[1] + 5], 3, 'kb')] }),
    derive: balanced(),
    keys: [
      { pose: { ...stand, torso: 88, neck: 90, handN: [153, 47], elbow: 1, footN: [104, FOOT] }, hold: 0.3, move: 0.9 },
      { pose: { ...stand, torso: 88, neck: 92, handN: [117, 40], elbow: 1, armReach: 0.6, footN: [104, FOOT] }, hold: 0.5, move: 1.4 },
    ],
  },
  // Face down, arms reaching forward in a slight Y (so from the side they look a
  // little shorter); chest, arms and legs lift together and hold.
  superman: {
    keys: [
      { pose: { prone: true, torso: 0, neck: 0, uN: 4, fN: 4, uF: 2, fF: 2, tN: 180, sN: 180, tF: 182, sF: 182, ftN: 200, ftF: 200, armReach: 0.85, anchor: at(100, 172) }, hold: 0.5, move: 1.0 },
      { pose: { prone: true, torso: 10, neck: 12, uN: 18, fN: 18, uF: 16, fF: 16, tN: 168, sN: 168, tF: 170, sF: 170, ftN: 190, ftF: 190, armReach: 0.85, anchor: at(100, 172) }, hold: 1.2, move: 1.2 },
    ],
  },
  // Knees driven to the chest in turn from a high plank, quick.
  'mountain-climber': {
    keys: [
      { pose: climbAt(CLIMB.drive, CLIMB.back, -40, -95), hold: 0.06, move: 0.16 },
      { pose: climbAt(CLIMB.hopN, CLIMB.hopF, -70, -70), hold: 0, move: 0.16 },
      { pose: climbAt(CLIMB.back, CLIMB.drive, -95, -40), hold: 0.06, move: 0.16 },
      { pose: climbAt(CLIMB.hopF, CLIMB.hopN, -70, -70), hold: 0, move: 0.16 },
    ],
  },
  'jumping-jack': { top: 30, still: JACKS.reduce((b, r, i) => (r[F.uN] > JACKS[b][F.uN] ? i : b), 0), keys: played(JACKS, jacked, 0.3) },
  'goblet-squat': squatMove(GOBLET, 16, 0.75, 0.95, goblet),
  squat: squatMove(undefined, 0, 1, 1),
  // Dumbbells hang straight down from the shoulders; the hips go back as far as
  // the weight in front needs.
  rdl: { kit: DB, derive: balanced(24), still: deepest(HINGE), keys: played(HINGE, hingeTimed(28, 6.4, () => ({ uN: -90, fN: -90, uF: -90, fF: -90 }), 106), 0.5) },
  'bent-row': {
    kit: PLATE, derive: balanced(40),
    keys: [
      { pose: { ...stand, torso: 40, neck: 44, uN: -90, fN: -90, uF: -90, fF: -90, anchor: at(88, 100), footN: [106, FOOT] }, hold: 0.3, move: 1.0 },
      { pose: { ...stand, torso: 40, neck: 44, uN: -150, fN: -95, uF: -152, fF: -97, anchor: at(88, 100), footN: [106, FOOT] }, hold: 0.45, move: 1.7 },
    ],
  },
  // Lowered under control the way it is taught: from the step's landing to the
  // bottom at 1.4 times the recorded time; the rest at the person's own pace.
  lunge: { still: deepest(LUNGE), keys: played(LUNGE, lunged, 0.5, (i) => (i >= LUNGE_LANDS && i < deepest(LUNGE) ? 1.4 : 1)) },
  'calf-raise': {
    keys: [
      { pose: { ...stand, tN: -90, sN: -90, tF: -91, sF: -91, footN: undefined, footF: undefined, anchor: ['toeN', 117, 178] }, hold: 0.4, move: 0.8 },
      { pose: { ...stand, tN: -90, sN: -90, tF: -91, sF: -91, footN: undefined, footF: undefined, ftN: -32, ftF: -32, anchor: ['toeN', 117, 178] }, hold: 0.6, move: 1.4 },
    ],
  },
  bridge: {
    keys: [
      { pose: { torso: 180, neck: 180, uN: -6, fN: -6, uF: -7, fF: -7, anchor: ['sh', 52, 171], footN: [150, FOOT] }, hold: 0.4, move: 1.0 },
      { pose: { torso: 202, neck: 182, uN: -5, fN: -3, uF: -6, fF: -4, anchor: ['sh', 52, 171], footN: [150, FOOT] }, hold: 1.0, move: 1.5 },
    ],
  },
  'leg-press': {
    kit: (j) => ({
      back: [pad([62, 158], [30, 118]), pad([62, 160], [96, 160]), post([70, 164], [70, FLOOR]), line([108, 150], [168, 96], 3, 'ktd')],
      mid: [line(go(j.aN, 30, 16), go(j.aN, 210, 16), 8, 'kt')],
    }),
    keys: [
      { pose: { torso: 128, neck: 120, uN: -60, fN: -20, uF: -62, fF: -22, ftN: 40, anchor: at(74, 148), footN: [116, 116], knee: 1 }, hold: 0.3, move: 1.2 },
      { pose: { torso: 128, neck: 120, uN: -60, fN: -20, uF: -62, fF: -22, ftN: 40, anchor: at(74, 148), footN: [137, 99], knee: 1 }, hold: 0.4, move: 1.9 },
    ],
  },
  'leg-extension': {
    kit: (j) => ({ back: [pad([74, 142], [128, 142]), pad([72, 142], [64, 84]), post([98, 146], [98, FLOOR])], front: [dot(j.aN, 6, 'kt')] }),
    keys: [
      { pose: { torso: 96, neck: 92, uN: -85, fN: -60, uF: -87, fF: -62, tN: 0, sN: -90, tF: 0, sF: -92, ftN: 0, ftF: 0, anchor: at(86, 130) }, hold: 0.3, move: 1.0 },
      { pose: { torso: 96, neck: 92, uN: -85, fN: -60, uF: -87, fF: -62, tN: 0, sN: -4, tF: 0, sF: -6, ftN: 86, ftF: 84, anchor: at(86, 130) }, hold: 0.6, move: 1.9 },
    ],
  },
  'incline-press': {
    kit: both(still([pad([62, 152], [98, 152]), pad([62, 150], [24, 108]), post([80, 156], [80, FLOOR])]), DB),
    // The dumbbells go straight up from the upper chest to over the shoulders.
    keys: [
      { pose: { torso: 135, neck: 130, handN: [55, 106], elbowSide: 'down', anchor: at(78, 140), footN: [136, FOOT] }, hold: 0.3, move: 1.1, ease: 'press' },
      { pose: { torso: 135, neck: 130, handN: [45, 55], elbowSide: 'down', anchor: at(78, 140), footN: [136, FOOT] }, hold: 0.4, move: 1.9 },
    ],
  },
  'bench-press': {
    kit: both(still([pad([30, 150], [124, 150]), post([46, 154], [46, FLOOR]), post([108, 154], [108, FLOOR])]), PLATE),
    // The bar's path: from the lower chest, up and a little back to over the
    // shoulders, in a straight line (and the same way down, slower).
    keys: [
      { pose: { torso: 180, neck: 180, handN: [68, 117], elbowSide: 'down', anchor: at(104, 133), footN: [150, FOOT] }, hold: 0.35, move: 1.1, ease: 'press' },
      { pose: { torso: 180, neck: 180, handN: [56, 82], elbowSide: 'down', anchor: at(104, 133), footN: [150, FOOT] }, hold: 0.4, move: 1.9 },
    ],
  },
  // The bar goes straight up over the middle of the feet, the head easing back
  // to let it past, and the body balancing the weight overhead.
  'overhead-press': {
    kit: PLATE, top: 22, derive: balanced(40),
    keys: [
      { pose: { ...stand, neck: 101, handN: [BAR_X, 47], elbowSide: 'front' }, hold: 0.35, move: 1.1, ease: 'press' },
      { pose: { ...stand, neck: 91, handN: [BAR_X - 1, -4], elbowSide: 'front' }, hold: 0.4, move: 1.8 },
    ],
  },
  'db-press': {
    kit: DB, top: 18, derive: balanced(28),
    keys: [
      { pose: { ...stand, neck: 96, handN: [BAR_X - 2, 47], elbowSide: 'front' }, hold: 0.35, move: 1.1, ease: 'press' },
      { pose: { ...stand, neck: 90, handN: [BAR_X - 3, -4], elbowSide: 'front' }, hold: 0.4, move: 1.8 },
    ],
  },
  pulldown: {
    kit: (j) => ({ back: [pad([86, 142], [114, 142]), post([100, 146], [100, FLOOR]), pad([128, 116], [146, 116])], front: [cable(j.wN, [j.wN[0], 0]), dot(j.wN, 4, 'ktd')] }),
    keys: [
      // The bar comes straight down the cable's line to the upper chest.
      { pose: { torso: 98, neck: 98, handN: [92, 36], elbowSide: 'down', tN: 0, sN: -90, tF: 0, sF: -92, anchor: at(100, 135) }, hold: 0.3, move: 1.1 },
      { pose: { torso: 104, neck: 100, handN: [96, 80], elbowSide: 'down', tN: 0, sN: -90, tF: 0, sF: -92, anchor: at(100, 135) }, hold: 0.45, move: 1.8 },
    ],
  },
  'seated-row': {
    kit: (j) => ({ back: [pad([62, 150], [100, 150]), post([80, 154], [80, FLOOR]), pad([160, 112], [160, 150])], front: [cable(j.wN, [164, 120]), line([j.wN[0], j.wN[1] - 6], [j.wN[0], j.wN[1] + 6], 4, 'ktd')] }),
    keys: [
      // The handle comes straight back along the cable to the belly.
      { pose: { torso: 90, neck: 88, handN: [133, 98], elbowSide: 'down', anchor: at(82, 140), footN: [150, 138] }, hold: 0.3, move: 1.0 },
      { pose: { torso: 97, neck: 94, handN: [100, 103], elbowSide: 'down', anchor: at(82, 140), footN: [150, 138] }, hold: 0.45, move: 1.7 },
    ],
  },
  curl: {
    kit: DB, derive: balanced(20),
    keys: [
      { pose: { ...stand, uN: -92, fN: -90, uF: -92, fF: -90 }, hold: 0.3, move: 1.0 },
      { pose: { ...stand, uN: -96, fN: 78, uF: -98, fF: 76 }, hold: 0.45, move: 1.9 },
    ],
  },
  pushdown: {
    derive: balanced(),
    kit: (j) => ({ back: [cable(j.wN, [124, 0])], front: [line([j.wN[0] - 2, j.wN[1] - 2], [j.wN[0] + 2, j.wN[1] + 8], 4, 'ktd')] }),
    keys: [
      { pose: { ...stand, torso: 82, neck: 80, uN: -100, fN: 52, uF: -102, fF: 50 }, hold: 0.3, move: 1.0 },
      { pose: { ...stand, torso: 82, neck: 80, uN: -100, fN: -86, uF: -102, fF: -88 }, hold: 0.5, move: 1.7 },
    ],
  },
  fly: {
    kit: (j) => ({ back: [cable(j.wN, [196, 6]), cable(j.wF, [4, 6])] }),
    keys: [
      { pose: { ...front, handN: [162, 40], handF: [38, 40], elbow: 1 }, hold: 0.3, move: 1.2 },
      { pose: { ...front, handN: [107, 64], handF: [93, 64], armReach: 0.4, elbow: 1 }, hold: 0.5, move: 1.8 },
    ],
  },
  'lateral-raise': {
    kit: DB,
    keys: [
      { pose: { ...front, uN: -80, fN: -82, uF: -100, fF: -98 }, hold: 0.3, move: 1.1 },
      { pose: { ...front, uN: -2, fN: -6, uF: -178, fF: -174 }, hold: 0.4, move: 1.8 },
    ],
  },
  'pull-apart': {
    kit: BAND,
    keys: [
      { pose: { ...front, uN: -70, fN: -70, uF: -110, fF: -110, armReach: 0.4 }, hold: 0.3, move: 1.0 },
      { pose: { ...front, uN: 0, fN: 0, uF: -180, fF: -180 }, hold: 0.5, move: 1.2 },
    ],
  },
  'arm-circles': {
    keys: [
      { pose: { ...front, uN: 10, fN: 10, uF: 170, fF: 170, armReach: 0.94 }, hold: 0, move: 0.3 },
      { pose: { ...front, uN: 0, fN: 0, uF: 180, fF: 180, armReach: 1 }, hold: 0, move: 0.3 },
      { pose: { ...front, uN: -10, fN: -10, uF: 190, fF: 190, armReach: 0.94 }, hold: 0, move: 0.3 },
      { pose: { ...front, uN: 0, fN: 0, uF: 180, fF: 180, armReach: 0.88 }, hold: 0, move: 0.3 },
    ],
  },
  plank: {
    keys: [
      { pose: { torso: 7.4, neck: 0, uN: -90, fN: 0, uF: -90, fF: 0, tN: 187.4, sN: 187.4, ftN: -100, anchor: ['toeN', 30, 181] }, hold: 1.2, move: 1.6 },
      { pose: { torso: 8.6, neck: 1, uN: -90, fN: 0, uF: -90, fF: 0, tN: 186.2, sN: 186.2, ftN: -100, anchor: ['toeN', 30, 181] }, hold: 1.2, move: 1.6 },
    ],
  },
  'scap-push-up': {
    keys: [
      { pose: { torso: 17.5, neck: 14, tN: 197.5, sN: 197.5, ftN: -95, anchor: ['toeN', 22, 181], handN: [150, 178] }, hold: 0.4, move: 0.8 },
      { pose: { torso: 16.2, neck: 12, tN: 196.2, sN: 196.2, ftN: -95, anchor: ['toeN', 22, 181], handN: [150, 178] }, hold: 0.4, move: 0.8 },
    ],
  },
  'push-up': {
    keys: [
      { pose: { torso: 17.5, neck: 14, tN: 197.5, sN: 197.5, ftN: -95, anchor: ['toeN', 22, 181], handN: [150, 178] }, hold: 0.3, move: 1.8 },
      { pose: { torso: 9, neck: 6, tN: 189, sN: 189, ftN: -95, anchor: ['toeN', 22, 181], handN: [150, 178] }, hold: 0.3, move: 1.1 },
    ],
  },
  'dead-bug': {
    keys: [
      { pose: { torso: 180, neck: 180, uN: 90, fN: 90, uF: 88, fF: 88, tN: 90, sN: 0, tF: 88, sF: -2, ftN: 90, ftF: 90, anchor: ['sh', 62, 171] }, hold: 0.3, move: 1.1 },
      { pose: { torso: 180, neck: 180, uN: 168, fN: 172, uF: 88, fF: 88, tN: 90, sN: 0, tF: 12, sF: 8, ftN: 90, ftF: 90, anchor: ['sh', 62, 171] }, hold: 0.4, move: 1.1 },
      { pose: { torso: 180, neck: 180, uN: 90, fN: 90, uF: 88, fF: 88, tN: 90, sN: 0, tF: 88, sF: -2, ftN: 90, ftF: 90, anchor: ['sh', 62, 171] }, hold: 0.3, move: 1.1 },
      { pose: { torso: 180, neck: 180, uN: 90, fN: 90, uF: 168, fF: 172, tN: 12, sN: 8, tF: 88, sF: -2, ftN: 90, ftF: 90, anchor: ['sh', 62, 171] }, hold: 0.4, move: 1.1 },
    ],
  },
  bicycle: {
    keys: [
      { pose: { torso: 158, neck: 150, handN: [36, 140], elbow: 1, tN: 112, sN: 8, tF: 14, sF: 12, ftN: 80, ftF: 90, anchor: at(104, 166) }, hold: 0.15, move: 0.7 },
      { pose: { torso: 155, neck: 148, handN: [34, 138], elbow: 1, tN: 14, sN: 12, tF: 112, sF: 8, ftN: 90, ftF: 80, anchor: at(104, 166) }, hold: 0.15, move: 0.7 },
    ],
  },
  'russian-twist': {
    kit: (j) => ({ front: [dot(mid(j.wN, j.wF, 0.5), 7, 'kt')] }),
    keys: [
      { pose: { torso: 96, neck: 92, front: true, tN: 40, sN: -62, tF: 140, sF: -118, legReach: 0.6, handN: [80, 126], handF: [74, 128], elbow: 1, anchor: at(100, 160) }, hold: 0.2, move: 0.9 },
      { pose: { torso: 84, neck: 88, front: true, tN: 40, sN: -62, tF: 140, sF: -118, legReach: 0.6, handN: [126, 128], handF: [120, 126], elbow: 1, anchor: at(100, 160) }, hold: 0.2, move: 0.9 },
    ],
  },
  'greatest-stretch': {
    keys: [
      { pose: { torso: 5, neck: 0, anchor: at(90, 136), footN: [134, FOOT], footF: [52, 168], ftF: -30, handN: [124, 178], handF: [121, 178] }, hold: 0.4, move: 1.4 },
      { pose: { torso: 7, neck: 40, anchor: at(90, 136), footN: [134, FOOT], footF: [52, 168], ftF: -30, handN: [141, 78], handF: [121, 178] }, hold: 0.8, move: 1.4 },
    ],
  },
  'childs-pose': {
    keys: [
      { pose: { torso: -26, neck: -32, uN: -6, fN: -1, uF: -7, fF: -2, tN: -40, sN: 180, tF: -41, sF: 180, ftN: 180, ftF: 180, anchor: ['kN', 118, 176] }, hold: 1.4, move: 2.4 },
      { pose: { torso: -20, neck: -27, uN: -8, fN: -2, uF: -9, fF: -3, tN: -40, sN: 180, tF: -41, sF: 180, ftN: 180, ftF: 180, anchor: ['kN', 118, 176] }, hold: 1.4, move: 2.4 },
    ],
  },
  'dead-hang': {
    kit: still([line([46, -8], [154, -8], 5, 'ktd')]), top: 22,
    keys: [
      { pose: { torso: 90, neck: 90, uN: 90, fN: 90, uF: 90, fF: 90, tN: -96, sN: -158, tF: -92, sF: -150, ftN: -100, ftF: -100, anchor: ['wN', 100, -5] }, hold: 1.0, move: 1.0 },
      { pose: { torso: 90, neck: 90, uN: 90, fN: 90, uF: 90, fF: 90, tN: -96, sN: -158, tF: -92, sF: -150, ftN: -100, ftF: -100, armReach: 0.88, anchor: ['wN', 100, -5] }, hold: 1.0, move: 1.0 },
    ],
  },
  // The library, first batch (3 Dec 2026, the owner swapped in a Zercher squat
  // and got no drawing): the same physics as the rest.
  'zercher-squat': squatMove(ZERCHER, 60, 0.6, 0.85, (t) => ({ uN: t - 150, fN: t - 20, uF: t - 148, fF: t - 18 })),
  'back-squat': squatMove(BACK_BAR, 80, 0.9, 0.8, (t) => ({ uN: t - 205, fN: t - 14, uF: t - 203, fF: t - 12 })),
  'front-squat': squatMove(FRONT_BAR, 60, 0.45, 0.9, (t) => ({ uN: t - 85, fN: t + 88, uF: t - 83, fF: t + 90 })),
  deadlift: { kit: (j) => ({ front: [dot([j.wN[0], j.wN[1] + GRIP], DL_R, 'kt'), dot([j.wN[0], j.wN[1] + GRIP], 4, 'ktd')] }), derive: balanced(60), still: HINGE.reduce((b, r, i) => (barY(hinged(r)) > barY(hinged(HINGE[b])) ? i : b), 0), keys: played(HINGE, hinged, 0.5) },
  'good-morning': { kit: BACK_BAR, derive: balanced(40), still: deepest(HINGE), keys: played(HINGE, hingeTimed(18, 7, (t) => ({ uN: t - 205, fN: t - 14, uF: t - 203, fF: t - 12 }), 104), 0.5) },
  // Rear foot on a bench behind; the front leg does the work.
  'split-squat': {
    kit: still([pad([24, 154], [70, 154]), post([46, 158], [46, FLOOR])]),
    keys: [
      { pose: { ...stand, torso: 86, anchor: at(98, 104), footN: [124, FOOT], footF: [62, 144], ftF: 185 }, hold: 0.4, move: 1.9 },
      { pose: { ...stand, torso: 84, anchor: at(95, 132), footN: [124, FOOT], footF: [62, 144], ftF: 185 }, hold: 0.3, move: 1.2 },
    ],
  },
  'step-up': {
    top: 26, kit: still([line([108, 150], [168, 150], 3, 'ktd'), line([108, 150], [108, FLOOR], 3, 'ktd'), line([168, 150], [168, FLOOR], 3, 'ktd')]),
    keys: [
      { pose: { ...stand, torso: 84, anchor: at(100, 98), footN: [128, 142], footF: [92, FOOT] }, hold: 0.4, move: 1.3 },
      { pose: { ...stand, torso: 88, anchor: at(124, 62), footN: [128, 142], footF: [125, 142] }, hold: 0.4, move: 1.7 },
    ],
  },
  // Shoulders on a bench, the bar across the hips.
  'hip-thrust': {
    kit: both(still([pad([14, 146], [56, 146]), post([34, 150], [34, FLOOR])]), (j) => ({ front: plateAt([j.hip[0] + 2, j.hip[1] - 14]) })),
    keys: [
      { pose: { torso: 150, neck: 150, uN: -40, fN: -60, uF: -42, fF: -62, anchor: ['sh', 54, 136], footN: [146, FOOT] }, hold: 0.3, move: 1.0 },
      { pose: { torso: 182, neck: 170, uN: -40, fN: -60, uF: -42, fF: -62, anchor: ['sh', 54, 136], footN: [146, FOOT] }, hold: 0.8, move: 1.6 },
    ],
  },
  'pull-up': {
    kit: still([line([46, -8], [154, -8], 5, 'ktd')]), top: 30,
    keys: [
      { pose: { torso: 90, neck: 90, uN: 90, fN: 90, uF: 90, fF: 90, tN: -94, sN: -152, tF: -90, sF: -146, ftN: -120, ftF: -120, anchor: ['wN', 100, -5] }, hold: 0.4, move: 1.1 },
      { pose: { torso: 88, neck: 92, uN: -40, fN: 95, uF: -42, fF: 93, tN: -94, sN: -152, tF: -90, sF: -146, ftN: -120, ftF: -120, anchor: ['wN', 100, -5] }, hold: 0.35, move: 1.9 },
    ],
  },
  dip: {
    kit: still([line([74, 82], [126, 82], 5, 'ktd'), line([120, 82], [120, FLOOR], 3, 'ktd')]), top: 20,
    keys: [
      { pose: { torso: 86, neck: 88, uN: -90, fN: -90, uF: -90, fF: -90, tN: -112, sN: 168, tF: -108, sF: 172, ftN: -100, ftF: -100, anchor: ['wN', 100, 78] }, hold: 0.4, move: 1.9 },
      { pose: { torso: 76, neck: 80, uN: 150, fN: -95, uF: 152, fF: -93, tN: -118, sN: 162, tF: -114, sF: 166, ftN: -100, ftF: -100, anchor: ['wN', 100, 78] }, hold: 0.3, move: 1.1 },
    ],
  },
  'skull-crusher': {
    kit: both(still([pad([30, 150], [124, 150]), post([46, 154], [46, FLOOR]), post([108, 154], [108, FLOOR])]), EZ),
    keys: [
      { pose: { torso: 180, neck: 180, uN: 100, fN: 96, uF: 98, fF: 94, anchor: at(104, 133), footN: [150, FOOT] }, hold: 0.4, move: 1.9 },
      { pose: { torso: 180, neck: 180, uN: 104, fN: 172, uF: 102, fF: 170, anchor: at(104, 133), footN: [150, FOOT] }, hold: 0.3, move: 1.1 },
    ],
  },
  // The hips drive the bell; the arms only hold on.
  'kb-swing': {
    kit: KB, derive: balanced(16),
    keys: [
      { pose: { ...stand, torso: 34, neck: 40, uN: -104, fN: -104, uF: -106, fF: -106, anchor: at(86, 104), footN: [104, FOOT], footF: [101, FOOT] }, hold: 0.05, move: 0.55, ease: 'out' },
      { pose: { ...stand, torso: 90, neck: 90, uN: 2, fN: 2, uF: 0, fF: 0, anchor: at(100, 94.6), footN: [104, FOOT], footF: [101, FOOT] }, hold: 0.1, move: 0.6, ease: 'in' },
    ],
  },
  crunch: {
    keys: [
      { pose: { torso: 180, neck: 180, handN: [44, 158], elbow: -1, anchor: at(104, 168), footN: [150, FOOT] }, hold: 0.4, move: 1.0 },
      { pose: { torso: 152, neck: 140, handN: [56, 138], elbow: -1, anchor: at(104, 168), footN: [150, FOOT] }, hold: 0.5, move: 1.6 },
    ],
  },
  'leg-curl': {
    kit: (j) => ({ back: [pad([44, 152], [158, 152]), post([100, 156], [100, FLOOR])], front: [dot(j.aN, 5, 'kt')] }),
    keys: [
      { pose: { prone: true, torso: 180, neck: 186, uN: 236, fN: 2, uF: 238, fF: 4, tN: 0, sN: 0, tF: 0, sF: 1, ftN: -60, ftF: -60, anchor: at(108, 140) }, hold: 0.3, move: 1.0 },
      { pose: { prone: true, torso: 180, neck: 186, uN: 236, fN: 2, uF: 238, fF: 4, tN: 0, sN: 100, tF: 0, sF: 98, ftN: 30, ftF: 30, anchor: at(108, 140) }, hold: 0.5, move: 1.8 },
    ],
  },
  'front-raise': {
    kit: DB, derive: balanced(12),
    keys: [
      { pose: { ...stand, uN: -88, fN: -88, uF: -90, fF: -90 }, hold: 0.3, move: 1.1 },
      { pose: { ...stand, uN: 0, fN: 0, uF: -2, fF: -2 }, hold: 0.4, move: 1.8 },
    ],
  },
};

// Names, in the order they are tried. The first part of a name decides
// ("Lat Pulldown + Lateral Raise" shows the pulldown); a name nobody knows
// shows no figure rather than a wrong one.
const NAMES: [RegExp, string][] = [
  [/goblet/, 'goblet-squat'], [/leg press/, 'leg-press'], [/leg extension/, 'leg-extension'],
  [/jumping jack|star jump/, 'jumping-jack'], [/wall sit/, 'wall-sit'], [/bird.?dog/, 'bird-dog'], [/glute kick ?back|donkey kick/, 'glute-kickback'], [/mountain climber/, 'mountain-climber'], [/superman/, 'superman'], [/face ?pull/, 'face-pull'], [/zercher/, 'zercher-squat'], [/front squat/, 'front-squat'], [/back squat|barbell squat|high.bar|low.bar/, 'back-squat'],
  [/bulgarian|split squat/, 'split-squat'], [/lunge/, 'lunge'], [/step.?up/, 'step-up'], [/squat/, 'squat'], [/calf/, 'calf-raise'],
  [/romanian|\brdl\b|stiff.leg/, 'rdl'], [/good morning/, 'good-morning'], [/deadlift/, 'deadlift'],
  [/hip thrust/, 'hip-thrust'], [/bridge/, 'bridge'], [/swing/, 'kb-swing'],
  [/incline.*press/, 'incline-press'], [/bench|chest press/, 'bench-press'],
  [/(dumbbell|db).*(shoulder|overhead) press|(shoulder|overhead) press.*(dumbbell|db)/, 'db-press'],
  [/overhead press|shoulder press|military/, 'overhead-press'],
  [/pulldown/, 'pulldown'], [/pull-?up|chin-?up/, 'pull-up'], [/\bdips?\b/, 'dip'], [/seated.*row|cable row$/, 'seated-row'], [/row/, 'bent-row'],
  [/skull ?crusher|lying tricep/, 'skull-crusher'], [/pushdown|tricep/, 'pushdown'], [/leg curl|hamstring curl/, 'leg-curl'], [/curl/, 'curl'],
  [/fly|flye/, 'fly'], [/lateral raise/, 'lateral-raise'], [/front raise/, 'front-raise'], [/pull-?apart/, 'pull-apart'],
  [/arm circle|dislocate/, 'arm-circles'], [/plank/, 'plank'], [/scap/, 'scap-push-up'], [/push-?up|press-?up/, 'push-up'],
  [/dead bug/, 'dead-bug'], [/bicycle/, 'bicycle'], [/crunch|sit.?up/, 'crunch'], [/twist/, 'russian-twist'],
  // 90/90 hip transfers stay without a figure: the position only reads from
  // above, and from the side or the front it drew as a tangle of legs.
  [/90\/90/, ''], [/greatest stretch/, 'greatest-stretch'], [/child/, 'childs-pose'], [/hang/, 'dead-hang'],
];


// A coach's video for each move, so an exercise drawn with a move has one even
// when the exercise itself carries none (a swapped-in name, 3 Dec 2026). The
// ids are the ones npm run check:videos already checks, wherever they appear.
export const MOVE_VIDEOS: Array<{ move: string; vid: string }> = [
  { move: 'goblet-squat', vid: 'lRYBbchqxtI' },
  { move: 'incline-press', vid: '8fXfwG4ftaQ' },
  { move: 'pulldown', vid: 'SALxEARiMkw' },
  { move: 'db-press', vid: '0JfYxMRsUCQ' },
  { move: 'plank', vid: 'mwlp75MS6Rg' },
  { move: 'seated-row', vid: 'xQNrFHEMhI4' },
  { move: 'curl', vid: 'ykJmrZ5v0Oo' },
  { move: 'pushdown', vid: 'kiuVA0gs3EI' },
  { move: 'leg-press', vid: 'p5dCqF7wWUw' },
  { move: 'rdl', vid: '5rIqP63yWFg' },
  { move: 'lunge', vid: 'DlhojghkaQ0' },
  { move: 'dead-bug', vid: 'GbSC02oU3To' },
  { move: 'bicycle', vid: 'HWX93vAoLvw' },
  { move: 'russian-twist', vid: 'wkD8rjkodUI' },
  { move: 'greatest-stretch', vid: '-CiWQ2IvY34' },
  { move: 'bridge', vid: 'bf7MS2rtfIg' },
  { move: 'leg-extension', vid: 'w72YiHz15CA' },
  { move: 'dead-hang', vid: 'fq9gDvNZQ2c' },
  { move: 'childs-pose', vid: 'hvEzdYzEjNw' },
  { move: 'pull-apart', vid: 'osRimvxXlKQ' },
  { move: 'arm-circles', vid: 'gXE-gVzYD9w' },
  { move: 'scap-push-up', vid: 'NKekqeudgWs' },
  { move: 'bench-press', vid: 'hWbUlkb5Ms4' },
  { move: 'overhead-press', vid: '4LBVP2Oe7fg' },
  { move: 'bent-row', vid: 'Nqh7q3zDCoQ' },
  // The library's second batch (Pact m52, 4 Dec): each checked public and
  // embeddable, from established coaches where one had the move.
  { move: 'zercher-squat', vid: 'JiAmqNV15xU' },
  { move: 'back-squat', vid: '7v_V6xiA_AA' },
  { move: 'front-squat', vid: 'npVgCT7NznU' },
  { move: 'deadlift', vid: 'p2OPUi4xGrM' },
  { move: 'good-morning', vid: 'BJ0G0d_iOdo' },
  { move: 'split-squat', vid: '-4LVK1crLSw' },
  { move: 'step-up', vid: 'URHdW9js6DM' },
  { move: 'hip-thrust', vid: 'z8WwUC_UA4w' },
  { move: 'pull-up', vid: 'aNUSgyWRJYA' },
  { move: 'dip', vid: 'hsEKg3M45dc' },
  { move: 'skull-crusher', vid: 'GaK2da6B2zM' },
  { move: 'kb-swing', vid: 'm-S9H2XVvYg' },
  { move: 'crunch', vid: 'tnZNcIqhGb0' },
  { move: 'leg-curl', vid: 'SbSNUXPRkc8' },
  { move: 'front-raise', vid: 'qmFQTDYwpsg' },
  { move: 'squat', vid: 'l83R5PblSMA' },
  { move: 'calf-raise', vid: '0PhsQvV-ZXg' },
  { move: 'fly', vid: 'ETtXO4FW1EU' },
  { move: 'lateral-raise', vid: 'XPPfnSEATJA' },
  { move: 'push-up', vid: 'zF0jbubK_jU' },
  { move: 'jumping-jack', vid: 'nGaXj3kkmrU' },
  { move: 'wall-sit', vid: 'cWTZ8Am1Ee0' },
  { move: 'bird-dog', vid: 'ww-6lRXvI9Y' },
  { move: 'glute-kickback', vid: 'SJ1Xuz9D-ZQ' },
  { move: 'mountain-climber', vid: 'hq_0YlyfqGM' },
  { move: 'superman', vid: 'hhq86gJvrvo' },
  { move: 'face-pull', vid: '0Po47vvj9g4' },
];

/** The video to show for an exercise: its own, else its move's, else none. */
export function coachVideo(name: string, vid?: string | null): string | null {
  if (vid) return vid;
  const id = moveIdFor(name);
  return MOVE_VIDEOS.find((v) => v.move === id)?.vid ?? null;
}

function find(s: string): string | null {
  for (const [re, id] of NAMES) if (re.test(s)) return id || null;
  return null;
}

/** Which move an exercise name is, or null when there isn't a right one. */
export function moveIdFor(name: string): string | null {
  const s = name.toLowerCase().replace(/’/g, "'");
  const first = s.replace(/\(.*?\)/g, '').split('+')[0];
  return find(first) ?? find(s);
}

/** The move for an exercise name, or null when there isn't a right one. */
export function moveFor(name: string): Move | null {
  const id = moveIdFor(name);
  return id ? MOVES[id] : null;
}
