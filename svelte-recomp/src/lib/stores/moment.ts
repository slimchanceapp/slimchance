// A moment the app marks with the drawn person (the owner, 4 Dec 2026: "Log a
// food - animate it. Log a workout - animate it. Log your weight - animate it."):
// a small card at the top that plays once and goes (FigureMoment.svelte). Kind
// words about what was done, never about a number.
import { writable } from 'svelte/store';
import type { MomentKind } from '#lib/figureMoments.ts';

export type { MomentKind };
export const moment = writable<{ id: number; kind: Exclude<MomentKind, 'think'>; line: string } | null>(null);
let n = 0;
export function playMoment(kind: Exclude<MomentKind, 'think'>, line: string) {
  moment.set({ id: ++n, kind, line });
}
