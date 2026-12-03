import { writable } from 'svelte/store';

/** The coach's video playing in the floating window (CoachVideo.svelte), or
 *  null. Set only by a tap on "Watch a coach do it". */
export const coachVideo = writable<{ vid: string; name: string } | null>(null);
