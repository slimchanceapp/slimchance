// The person in the app's moments (the owner, 4 Dec 2026: "Log a food - animate
// it. Log a workout - animate it. Log your weight - animate it."). The same
// figure and rig as the exercises (figure.ts) and drawn by the same renderer
// (figureCanvas.ts), loaded with it, after the first screen.
//
// Each praises the act, never the result: stepping on the scale is the habit,
// so the scale they step on shows no number, and nothing here stands beside
// one (figure.ts: never a body to compare against).
import { line, oval, type Kit, type Move, type Pose, type Pt } from './figure.ts';

const FOOT = 176; // ankle height standing on the floor
const ON_SCALE = 170; // ankle height standing on the scale (6 tall)
const hang = { uN: -86, fN: -86, uF: -94, fF: -94 };
const at = (x: number, y: number): Pose['anchor'] => ['hip', x, y];
const stand = (x: number, extra: Partial<Pose> = {}): Pose =>
  ({ torso: 89, neck: 90, ...hang, anchor: at(x, 94.6), footN: [x + 2, FOOT], footF: [x - 1, FOOT], ...extra });

// A bathroom scale, flat on the floor, with a display that shows no number.
const SCALE: Kit = () => ({ back: [line([86, 181], [124, 181], 6, 'ktd'), line([100, 178.4], [110, 178.4], 1.6, 'kb')] });

// A bowl in the far hand and a spoon in the near one.
const BOWL: Kit = (j) => {
  const b: Pt = [j.wF[0] + 2, j.wF[1] + 3];
  return {
    mid: [oval(b, 9, 4.5, 'kt'), oval([b[0], b[1] - 1.4], 7.2, 1.8, 'ktd')],
    front: [line([j.wN[0] + 1, j.wN[1] - 1], [j.wN[0] + 6, j.wN[1] - 4.5], 2.2, 'kt')],
  };
};

// A notepad in the far hand and a pen in the near one.
const NOTEPAD: Kit = (j) => ({
  mid: [line([j.wF[0] + 1, j.wF[1] - 8], [j.wF[0] + 4, j.wF[1] + 3], 9, 'kt')],
  front: [line([j.wN[0] + 1, j.wN[1] - 1], [j.wN[0] + 4, j.wN[1] - 6], 1.8, 'ktd')],
});

export const MOMENTS: Record<'weigh' | 'eat' | 'train' | 'think' | 'plan', Move> = {
  // Steps onto the scale, near foot then far, settles, looks down at it, and
  // looks up again: done for today.
  weigh: {
    kit: SCALE, x: [36, 160], still: 5,
    keys: [
      { pose: stand(66, { neck: 86 }), hold: 0.35, move: 0.35 },
      { pose: stand(74, { neck: 78, anchor: at(74, 95), footN: [92, 162], footF: [65, FOOT] }), hold: 0, move: 0.3 },
      { pose: stand(86, { neck: 80, anchor: at(86, 95), footN: [104, ON_SCALE], footF: [66, 174], ftF: -20 }), hold: 0, move: 0.35 },
      { pose: stand(102, { neck: 84, anchor: at(102, 88.6), footN: [105, ON_SCALE], footF: [100, ON_SCALE] }), hold: 0.1, move: 0.3 },
      { pose: stand(102, { neck: 62, anchor: at(102, 88.6), footN: [105, ON_SCALE], footF: [100, ON_SCALE] }), hold: 0.7, move: 0.35 },
      { pose: stand(102, { neck: 92, anchor: at(102, 88.6), footN: [105, ON_SCALE], footF: [100, ON_SCALE] }), hold: 0.8, move: 0 },
    ],
  },
  // A spoonful from the bowl, and back to it.
  eat: {
    kit: BOWL, x: [36, 160], still: 1,
    keys: [
      { pose: stand(100, { neck: 76, handN: [111, 73], handF: [114, 77], elbowSide: 'down' }), hold: 0.3, move: 0.5 },
      { pose: stand(100, { neck: 86, handN: [107, 36], handF: [114, 76], elbowSide: 'down' }), hold: 0.45, move: 0.5 },
      { pose: stand(100, { neck: 80, handN: [111, 73], handF: [114, 77], elbowSide: 'down' }), hold: 0.35, move: 0.45 },
      { pose: stand(100, { neck: 84, handN: [111, 70], handF: [114, 77], elbowSide: 'down' }), hold: 0.5, move: 0 },
    ],
  },
  // A session done: a long stretch up, looking up, and a breath out.
  train: {
    x: [36, 160], top: 26, still: 1,
    keys: [
      { pose: stand(100), hold: 0.2, move: 0.7 },
      { pose: stand(100, { torso: 91, neck: 100, uN: 92, fN: 94, uF: 88, fF: 86 }), hold: 0.7, move: 0.6 },
      { pose: stand(100, { torso: 89, neck: 88, uN: -84, fN: -82, uF: -96, fF: -98 }), hold: 0.6, move: 0 },
    ],
  },
  // A plan written down: a few strokes on the notepad, then a look up, settled.
  plan: {
    kit: NOTEPAD, x: [36, 160], still: 1,
    keys: [
      { pose: stand(100, { neck: 72, handN: [110, 68], handF: [113, 72], elbowSide: 'down' }), hold: 0.15, move: 0.22 },
      { pose: stand(100, { neck: 72, handN: [113, 66], handF: [113, 72], elbowSide: 'down' }), hold: 0, move: 0.22 },
      { pose: stand(100, { neck: 72, handN: [110, 70], handF: [113, 72], elbowSide: 'down' }), hold: 0, move: 0.22 },
      { pose: stand(100, { neck: 73, handN: [113, 68], handF: [113, 72], elbowSide: 'down' }), hold: 0, move: 0.22 },
      { pose: stand(100, { neck: 72, handN: [110, 71], handF: [113, 72], elbowSide: 'down' }), hold: 0.2, move: 0.5 },
      { pose: stand(100, { neck: 92, handN: [109, 72], handF: [113, 74], elbowSide: 'down' }), hold: 0.9, move: 0 },
    ],
  },
  // Thinking it over: a hand at the chin, the other arm across, eyes up now and then.
  think: {
    x: [36, 160], still: 0,
    keys: [
      { pose: stand(100, { neck: 94, handN: [106, 37], handF: [104, 62], elbowSide: 'down' }), hold: 0.9, move: 0.8 },
      { pose: stand(101.2, { neck: 102, handN: [106, 36], handF: [104, 62], elbowSide: 'down' }), hold: 1.1, move: 0.9 },
    ],
  },
};
export type MomentKind = keyof typeof MOMENTS;
