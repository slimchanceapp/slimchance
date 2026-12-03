// Every exercise the app suggests, as the figure doing it (Pact m48). These
// replaced the YouTube embeds and the borrowed photos: they work offline, put
// no outside player inside the app, never go dead, and look like the app.
//
// Each move loops between a few key poses. Standing moves pin the hip and
// let the feet reach the floor, so the feet stay planted while the body moves.
// `npm run figures` draws every move to one sheet for checking by eye; the
// self-checks hold each one inside its frame and resting on the floor.
import { FLOOR, balance, dot, go, line, mid, type El, type Kit, type Move, type Pose, type Pt } from '../figure.ts';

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

export const MOVES: Record<string, Move> = {
  'goblet-squat': {
    kit: GOBLET, derive: balanced(16),
    keys: [
      { pose: { ...stand, ...goblet(88), torso: 88, neck: 90, anchor: at(101, 94.6), footN: [102, FOOT] }, hold: 0.5, move: 2.0 },
      { pose: { ...stand, ...goblet(60), torso: 60, neck: 66, anchor: at(83, 138), footN: [102, FOOT] }, hold: 0.35, move: 1.2 },
    ],
  },
  squat: {
    derive: balanced(),
    keys: [
      { pose: { ...stand, torso: 88, uN: -40, fN: -30, uF: -42, fF: -32, anchor: at(101, 94.6), footN: [102, FOOT] }, hold: 0.5, move: 2.0 },
      { pose: { ...stand, torso: 60, neck: 66, uN: 0, fN: 0, uF: -2, fF: -2, anchor: at(83, 138), footN: [102, FOOT] }, hold: 0.35, move: 1.2 },
    ],
  },
  // Dumbbells hang straight down from the shoulders; the hips go back as far as
  // the weight in front needs.
  rdl: {
    kit: DB, derive: balanced(24),
    keys: [
      { pose: { ...stand, uN: -90, fN: -90, uF: -90, fF: -90, anchor: at(104, 94.6), footN: [106, FOOT] }, hold: 0.5, move: 2.2 },
      { pose: { ...stand, torso: 28, neck: 32, uN: -90, fN: -90, uF: -90, fF: -90, anchor: at(86, 101), footN: [106, FOOT] }, hold: 0.3, move: 1.4 },
    ],
  },
  'bent-row': {
    kit: PLATE, derive: balanced(40),
    keys: [
      { pose: { ...stand, torso: 40, neck: 44, uN: -90, fN: -90, uF: -90, fF: -90, anchor: at(88, 100), footN: [106, FOOT] }, hold: 0.3, move: 1.0 },
      { pose: { ...stand, torso: 40, neck: 44, uN: -150, fN: -95, uF: -152, fF: -97, anchor: at(88, 100), footN: [106, FOOT] }, hold: 0.45, move: 1.7 },
    ],
  },
  lunge: {
    derive: balanced(),
    keys: [
      { pose: { ...stand, torso: 88, anchor: at(99, 102), footN: [128, FOOT], footF: [60, 168], ftF: -45 }, hold: 0.4, move: 1.9 },
      { pose: { ...stand, torso: 88, anchor: at(99, 129), footN: [128, FOOT], footF: [60, 168], ftF: -45 }, hold: 0.3, move: 1.2 },
    ],
  },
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
      { pose: { torso: 135, neck: 130, handN: [55, 106], elbowSide: 'down', anchor: at(78, 140), footN: [136, FOOT] }, hold: 0.3, move: 1.1 },
      { pose: { torso: 135, neck: 130, handN: [45, 55], elbowSide: 'down', anchor: at(78, 140), footN: [136, FOOT] }, hold: 0.4, move: 1.9 },
    ],
  },
  'bench-press': {
    kit: both(still([pad([30, 150], [124, 150]), post([46, 154], [46, FLOOR]), post([108, 154], [108, FLOOR])]), PLATE),
    // The bar's path: from the lower chest, up and a little back to over the
    // shoulders, in a straight line (and the same way down, slower).
    keys: [
      { pose: { torso: 180, neck: 180, handN: [68, 117], elbowSide: 'down', anchor: at(104, 133), footN: [150, FOOT] }, hold: 0.35, move: 1.1 },
      { pose: { torso: 180, neck: 180, handN: [56, 82], elbowSide: 'down', anchor: at(104, 133), footN: [150, FOOT] }, hold: 0.4, move: 1.9 },
    ],
  },
  // The bar goes straight up over the middle of the feet, the head easing back
  // to let it past, and the body balancing the weight overhead.
  'overhead-press': {
    kit: PLATE, top: 22, derive: balanced(40),
    keys: [
      { pose: { ...stand, neck: 101, handN: [BAR_X, 47], elbowSide: 'front' }, hold: 0.35, move: 1.1 },
      { pose: { ...stand, neck: 91, handN: [BAR_X - 1, -4], elbowSide: 'front' }, hold: 0.4, move: 1.8 },
    ],
  },
  'db-press': {
    kit: DB, top: 18, derive: balanced(28),
    keys: [
      { pose: { ...stand, neck: 96, handN: [BAR_X - 2, 47], elbowSide: 'front' }, hold: 0.35, move: 1.1 },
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
};

// Names, in the order they are tried. The first part of a name decides
// ("Lat Pulldown + Lateral Raise" shows the pulldown); a name nobody knows
// shows no figure rather than a wrong one.
const NAMES: [RegExp, string][] = [
  [/goblet/, 'goblet-squat'], [/leg press/, 'leg-press'], [/leg extension/, 'leg-extension'],
  [/lunge|split squat/, 'lunge'], [/squat/, 'squat'], [/calf/, 'calf-raise'],
  [/deadlift|\brdl\b|good morning/, 'rdl'], [/bridge|hip thrust/, 'bridge'],
  [/incline.*press/, 'incline-press'], [/bench|chest press/, 'bench-press'],
  [/(dumbbell|db).*(shoulder|overhead) press|(shoulder|overhead) press.*(dumbbell|db)/, 'db-press'],
  [/overhead press|shoulder press|military/, 'overhead-press'],
  [/pulldown|pull-?up|chin-?up/, 'pulldown'], [/seated.*row|cable row$/, 'seated-row'], [/row/, 'bent-row'],
  [/pushdown|tricep/, 'pushdown'], [/leg curl/, ''], [/curl/, 'curl'],
  [/fly|flye/, 'fly'], [/lateral raise/, 'lateral-raise'], [/pull-?apart/, 'pull-apart'],
  [/arm circle|dislocate/, 'arm-circles'], [/plank/, 'plank'], [/scap/, 'scap-push-up'], [/push-?up|press-?up/, 'push-up'],
  [/dead bug/, 'dead-bug'], [/bicycle/, 'bicycle'], [/twist/, 'russian-twist'],
  // 90/90 hip transfers stay without a figure: the position only reads from
  // above, and from the side or the front it drew as a tangle of legs.
  [/90\/90/, ''], [/greatest stretch/, 'greatest-stretch'], [/child/, 'childs-pose'], [/hang/, 'dead-hang'],
];

function find(s: string): string | null {
  for (const [re, id] of NAMES) if (re.test(s)) return id || null;
  return null;
}

/** The move for an exercise name, or null when there isn't a right one. */
export function moveFor(name: string): Move | null {
  const s = name.toLowerCase().replace(/’/g, "'");
  const first = s.replace(/\(.*?\)/g, '').split('+')[0];
  const id = find(first) ?? find(s);
  return id ? MOVES[id] : null;
}
