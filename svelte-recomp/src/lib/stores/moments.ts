// The app's two daily notifications, built from the same stores every screen
// reads: the morning briefing (src/lib/briefing.ts) and the evening hold
// (src/lib/hold.ts), each for today and tomorrow. The app shell hands them to
// the phone (+layout.svelte): Android posts each at the first unlock inside its
// window, the iPhone leaves it silently on the lock screen as the window opens.
// The Alarms card shows them, so what arrives is never a surprise.
import { derived, get, writable, type Readable } from 'svelte/store';
import { body, todayPulse } from './body';
import { liveDailyLogs, liveFoodLogs, liveProfile, liveSchedule, liveWeights, liveWorkoutSessions } from './live';
import { upsertRecord } from './sync';
import { userId } from './user';
import { composeBriefing, type Briefing, type DayForecast } from '#lib/moments/index.ts';
import { composeHold, holdAfter, HOLD_UNTIL } from '#lib/moments/index.ts';
import { cleanPlans, sportOf } from '#lib/moments/index.ts';
import { usualBreakfast, weekDays, type QuickFood } from '#lib/nutrition/index.ts';
import { shiftYmd } from '#lib/date.ts';
import { lastMonth, monthLetter } from '#lib/moments/index.ts';
import { forecastHere } from '#lib/moments/weather.ts';
import type { WidgetLines } from '#lib/moments/nativeAlarms.ts';
import { OFF_TREND_KG, chanceSentence, chanceHint, slimming, coinsLit } from '#lib/body/index.ts';
import { toUnit, weightUnit, type WeightUnit } from '#lib/units.ts';
import { eveningFrom } from '#lib/coach/index.ts';
import { brainToday } from './brain';

/** user_settings.briefing: the morning switch and time, and the evening's. */
export interface MomentSetting { on: boolean; after: string; hold: boolean }

export const momentSetting: Readable<MomentSetting | null> = derived(liveProfile(), ($p) => {
  const b = ($p as any)?.briefing;
  if (!b || typeof b !== 'object') return null;
  return { on: !!b.on, after: typeof b.after === 'string' && /^\d\d:\d\d$/.test(b.after) ? b.after : '06:00', hold: !!b.hold };
});

export const forecast = writable<DayForecast[] | null>(null);

/** The forecast here, reused while under an hour old. Set only on a change:
 *  a fresh copy of the same forecast would rebuild everything for nothing. */
export async function refreshForecast(ask = false): Promise<void> {
  const f = await forecastHere(ask);
  if (f && JSON.stringify(f) !== JSON.stringify(get(forecast))) forecast.set(f);
}

/** What the morning briefing's buttons do: weigh in, and log the usual
 *  breakfast when there is one. `back` stays false for builds that still read
 *  it: the back rating left with the rehab program (decision 0009). */
export interface MomentActions {
  weigh: boolean; back: boolean; meal: { label: string; kcal: number; items: QuickFood[] } | null;
  /** The weights the app saves without asking (trend ± OFF_TREND_KG); the
   *  phone asks before taking one outside it, as the app does. */
  weighRange: [number, number] | null;
  /** The unit the person types in (kg, lb, or st typed as pounds), in which
   *  weighRange is also given. Builds before 13 ignore it and say kg. */
  unit: WeightUnit;
}

/** The morning briefing written for today and tomorrow, with its buttons. */
export const briefings: Readable<Array<Briefing & { actions: MomentActions }>> = derived(
  [body, liveSchedule(), liveWorkoutSessions(), liveProfile(), forecast, liveFoodLogs(), liveDailyLogs(), liveWeights()],
  ([$body, $schedule, $sessions, $profile, $forecast, $food, $daily, $weights]) => {
    const sched = ($schedule as any[]) ?? [];
    const plans = cleanPlans(($profile as any)?.plans);
    return [$body.today, shiftYmd(1, new Date(`${$body.today}T12:00:00`))].map((date, i) => {
      const day = sched.find((s) => s.day_of_week === new Date(`${date}T12:00:00`).getDay()) ?? null;
      // That day's session: what Today will show then.
      const session = day?.session_key ? ($sessions as Map<string, { name: string }>).get(day.session_key) ?? null : null;
      const usual = usualBreakfast($food as any[], date);
      // The 1st: point at the letter from the month just gone, if it has one.
      const letter = date.endsWith('-01')
        ? monthLetter(lastMonth(date), $daily as any[], ($weights as any[]).map((w) => ({ date: w.date, weight: +w.weight })))?.label ?? null
        : null;
      return {
        ...composeBriefing({
          date, forecast: $forecast?.find((f) => f.date === date) ?? null,
          day, session, plans,
          week: i === 0 ? $body.week : $body.tomorrow,
          usual: usual ? { names: usual.items.map((x) => x.name), kcal: usual.kcal } : null,
          letter,
        }),
        actions: {
          weigh: true, back: false, meal: usual ? { label: 'Usual breakfast', kcal: usual.kcal, items: usual.items } : null,
          // In the person's own unit: the phone compares what they type with it.
          weighRange: $body.currentKg != null
            ? [Math.round(toUnit($body.currentKg - OFF_TREND_KG) * 10) / 10, Math.round(toUnit($body.currentKg + OFF_TREND_KG) * 10) / 10] as [number, number] : null,
          unit: weightUnit(),
        },
      };
    });
  },
);

/** The evening hold written for today and tomorrow. Only today's knows the
 *  food; tomorrow's is rewritten tomorrow, whenever the app is next open.
 *  Today's is the coach brain's when it wrote one (stores/brain), and null
 *  when it chose silence: it replaces this one message, never adds one. */
export const holds: Readable<Array<Briefing | null>> = derived(
  [body, liveSchedule(), liveProfile(), brainToday],
  ([$body, $schedule, $profile, $brain]) => {
    const sched = ($schedule as any[]) ?? [];
    const plans = cleanPlans(($profile as any)?.plans);
    return [$body.today, shiftYmd(1, new Date(`${$body.today}T12:00:00`))].map((date, i) => {
      const day = sched.find((s) => s.day_of_week === new Date(`${date}T12:00:00`).getDay());
      const hold = composeHold({
        date, plans, why: ($profile as any)?.why ?? null,
        sportDay: !!sportOf(day),
        food: i === 0 ? {
          kcal: $body.intake.get(date)?.kcal ?? 0, share: $body.week?.share ?? null,
          proteinG: $body.intake.get(date)?.protein ?? 0, proteinTargetG: $body.proteinTargetG,
        } : null,
      });
      return i === 0 ? eveningFrom(hold, $brain) : hold;
    });
  },
);

/** The morning briefing's window ends with the day: the first unlock after its
 *  time brings it, whatever the hour (the owner, 2026-11-11, after a late night
 *  when it closed at noon: "any time I unlock my phone after 6am"). */
export const MORNING_UNTIL = 24 * 60;

export interface Moment { date: string; key: 'morning' | 'evening'; after: number; until: number; title: string; body: string; actions?: MomentActions }

/** Everything Android should hold, with each one's window. */
export const moments: Readable<Moment[]> = derived([momentSetting, briefings, holds], ([$s, $b, $h]) => {
  if (!$s) return [];
  const out: Moment[] = [];
  if ($s.on) for (const b of $b) out.push({ ...b, key: 'morning', after: minutesOf($s.after), until: MORNING_UNTIL });
  if ($s.hold) for (const h of $h) if (h) out.push({ ...h, key: 'evening', after: holdAfter(new Date(`${h.date}T12:00:00`).getDay()), until: HOLD_UNTIL });
  return out;
});

export function minutesOf(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export async function saveMoments(s: MomentSetting): Promise<void> {
  const uid = get(userId);
  if (!uid) throw new Error('Not signed in — sign back in.');
  await upsertRecord('user_settings', { user_id: uid, briefing: { on: s.on, after: s.after, hold: s.hold }, updated_at: new Date().toISOString() });
}

/** The home-screen widget (Android, build 22+; SlimWidget.java): Today's
 *  coins and sentence on the chance and what turns it, whether today is
 *  weighed, the day's food and protein against the week's budget (the
 *  briefing's number, from stores/body), and the week's days; tomorrow's food
 *  line too, which the widget shows after midnight until the app writes again
 *  (build 25+). Never a weight. */
export const widgetLines: Readable<WidgetLines> = derived([todayPulse, body, liveWeights()], ([$p, $b, $w]) => {
  const losing = slimming($b.goalKg, $b.currentKg, $b.keepSince);
  const weekOf = (start: string) => weekDays($b.intake, start, $b.today, $b.week ? $b.week.budget / 7 : 0);
  const day = (kcal: number, protein: number, share: number | null) => ({
    food: share ? `${kcal.toLocaleString()} of ${share.toLocaleString()} kcal` : kcal ? `${kcal.toLocaleString()} kcal` : 'Nothing logged yet',
    protein: `${protein} of ${$b.proteinTargetG} g protein`,
    kcal, share, proteinG: protein, proteinTarget: $b.proteinTargetG,
  });
  const eaten = $b.intake.get($b.today);
  const tomorrow = shiftYmd(1, new Date(`${$b.today}T12:00:00`));
  return {
    date: $b.today,
    title: chanceSentence($p.odds, losing),
    hint: chanceHint($p.odds, losing) ?? '',
    weighed: (($w as any[]) ?? []).some((x) => x?.date === $b.today && x.weight != null),
    unit: weightUnit(),
    lit: coinsLit($p.odds, $b.weight?.n ?? 0),
    ...day(Math.round(eaten?.kcal ?? 0), Math.round(eaten?.protein ?? 0), $b.week?.share ?? null),
    week: $b.week ? weekOf($b.week.start) : null,
    next: $b.tomorrow ? { date: tomorrow, ...day(0, 0, $b.tomorrow.share), week: weekOf($b.tomorrow.start) } : null,
  };
});
