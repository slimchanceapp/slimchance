// What the coach knows of the last two weeks beyond the daily totals (3 Dec
// 2026, the owner: "that coach seems to not be able to read my history from my
// workouts or food or sleep"). One row a day, oldest first, from what the app
// already holds: what they ate, how they moved (watch workouts with minutes and
// heart rate, sessions marked done), their lifts set by set, sleep, resting
// heart rate, HRV and steps. Empty fields are left out, so a quiet day costs
// almost nothing. Pure: Talk to your coach (stores/coachChat.ts) gathers the rows.

export interface HistoryInput {
  now: Date;
  /** The person's weight unit, and kg into it, for the lifts. */
  unit: string;
  toUnit: (kg: number) => number;
  foods: Array<{ date: string; name: string }>;
  lifts: Array<{ date: string; exercise_name: string; sets: Array<{ reps: number | null; weight_kg: number | null }> }>;
  activity: Array<{ date: string; label?: string; kind?: string; duration_min?: number; avg_hr?: number | null }>;
  done: Array<{ date: string; type?: string }>;
  body: Array<{ date: string; sleep_hours?: number | null; resting_hr?: number | null; hrv?: number | null }>;
  steps: Map<string, number>;
}

export interface HistoryDay {
  date: string; dow: string;
  ate?: string[]; moved?: string[]; lifts?: string[];
  sleepH?: number; restingHr?: number; hrv?: number; steps?: number;
}

const DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const r1 = (n: number) => Math.round(n * 10) / 10;
const short = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
// Caps per day, so a heavy fortnight stays well inside what the server takes.
const MAX = { ate: 10, moved: 4, lifts: 8, sets: 6 };

export function historyFacts(i: HistoryInput, days = 14): HistoryDay[] {
  const out: HistoryDay[] = [];
  for (let back = days - 1; back >= 0; back--) {
    const d = new Date(i.now); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - back);
    const date = ymd(d);
    const day: HistoryDay = { date, dow: DOW[d.getDay()] };

    const ate = [...new Set(i.foods.filter((f) => f.date === date && f.name?.trim()).map((f) => short(f.name.trim(), 40)))].slice(0, MAX.ate);
    if (ate.length) day.ate = ate;

    const moved = i.activity.filter((a) => a.date === date).map((a) =>
      `${a.label || a.kind || 'Workout'}${a.duration_min ? ` ${Math.round(a.duration_min)} min` : ''}${a.avg_hr ? `, avg HR ${Math.round(a.avg_hr)}` : ''}`);
    for (const s of i.done.filter((x) => x.date === date && x.type)) moved.push(`${s.type} (marked done)`);
    if (moved.length) day.moved = moved.slice(0, MAX.moved);

    const lifts = i.lifts.filter((l) => l.date === date).flatMap((l) => {
      const sets = (l.sets ?? []).filter((s) => s.reps).slice(0, MAX.sets)
        .map((s) => (s.weight_kg != null ? `${s.reps}×${r1(i.toUnit(s.weight_kg))}` : `${s.reps} reps`));
      return sets.length ? [`${short(l.exercise_name, 40)}: ${sets.join(', ')}${sets.some((s) => s.includes('×')) ? ` ${i.unit}` : ''}`] : [];
    }).slice(0, MAX.lifts);
    if (lifts.length) day.lifts = lifts;

    const b = i.body.find((x) => x.date === date);
    if (b?.sleep_hours) day.sleepH = r1(b.sleep_hours);
    if (b?.resting_hr) day.restingHr = Math.round(b.resting_hr);
    if (b?.hrv) day.hrv = Math.round(b.hrv);
    const steps = i.steps.get(date);
    if (steps) day.steps = Math.round(steps);
    out.push(day);
  }
  return out;
}
