// The person flipping the coin as two stand-alone drawings (Pact m51):
// static/figures/coin-flip.svg loops by itself (SMIL inside the file) and
// coin-flip-still.svg holds the caught coin, for anyone who asked for less
// motion. Files, not app code: the opening screen shows one before any script
// has loaded, the phone keeps them for offline, the About page uses them too,
// and nothing is added to the app's download. Colours come from src/app.css
// (the figure's tokens, dark first, light when the phone is light). Run
// `node scripts/figure-files.mjs` after changing the figure or its colours;
// selfcheck fails while the files differ from what this writes.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { figureSvg, COIN_FLIP } from '../src/lib/figure.ts';

const css = readFileSync(new URL('../src/app.css', import.meta.url), 'utf8');
const deep = css.slice(css.indexOf(':root{'), css.indexOf('[data-theme="light"]{'));
const light = css.slice(css.indexOf('[data-theme="light"]{')).split('}')[0];
const vars = (block) => [...block.matchAll(/(--fig-[a-z0-9]+|--border2):([^;]+);/g)].map((m) => `${m[1]}:${m[2].trim()}`).join(';');
const rules = css.slice(css.indexOf("/* The figure's parts"), css.indexOf('/* TEXT SIZE.')).split('\n').filter((l) => l.startsWith('.fig')).join('');

/** The drawing as a file of its own: its colours inside it, both themes. */
export function figureFile(still) {
  const style = `<style>:root{${vars(deep)}}@media (prefers-color-scheme:light){:root{${vars(light)}}}${rules}</style>`;
  return figureSvg(COIN_FLIP, still).replace('<svg class="fig"', '<svg xmlns="http://www.w3.org/2000/svg" class="fig"').replace(/^(<svg[^>]*>)/, `$1${style}`) + '\n';
}

export const FILES = { 'coin-flip.svg': false, 'coin-flip-still.svg': true };

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = new URL('../static/figures/', import.meta.url);
  mkdirSync(dir, { recursive: true });
  for (const [name, still] of Object.entries(FILES)) writeFileSync(new URL(name, dir), figureFile(still));
  console.log('wrote static/figures/coin-flip.svg and coin-flip-still.svg');
}
