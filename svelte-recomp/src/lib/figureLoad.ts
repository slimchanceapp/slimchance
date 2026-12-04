// The drawing code (figureCanvas.ts) arrives after the first screen, once, for
// every drawn person on the page: the coin flips, the moments, the coach thinking.
type Fig = typeof import('./figureCanvas.ts');
let fig: Fig | null = null;
let loading: Promise<Fig> | null = null;
/** The drawing code if it is already here (so a person can appear at once). */
export const figureNow = (): Fig | null => fig;
export function loadFigure(): Promise<Fig> {
  return (loading ??= import('./figureCanvas.ts').then((m) => (fig = m)));
}
