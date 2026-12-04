// The person flipping the coin as stand-alone drawings (Pact m51, m53), drawn
// by the same renderer as the animated person (src/lib/figureCanvas.ts), so the
// file and the animation are one drawing: the app shows the file first and the
// animation takes over from exactly that frame, with no swap to see.
//
//   static/figures/coin-flip.svg        the flip's first frame (ready to throw):
//                                       the opening screen and the About page,
//                                       until the animation takes over
//   static/figures/coin-flip-still.svg  the caught coin, for anyone who asked
//                                       for less motion
//
// Files, not app code: the opening screen shows one before any script has
// loaded and the phone keeps them for offline. Colours come from src/app.css
// (the figure's tokens, dark first, light when the phone is light). Run
// `node scripts/figure-files.mjs` after changing the figure or its colours;
// selfcheck fails while the files differ from what this writes.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { COIN_FLIP, poseAt, viewBox } from '../src/lib/figure.ts';
import { drawPose } from '../src/lib/figureCanvas.ts';

const css = readFileSync(new URL('../src/app.css', import.meta.url), 'utf8');
const deep = css.slice(css.indexOf(':root{'), css.indexOf('[data-theme="light"]{'));
const light = css.slice(css.indexOf('[data-theme="light"]{')).split('}')[0];
const vars = (block) => [...block.matchAll(/(--fig-[a-z0-9]+|--border2):([^;]+);/g)].map((m) => `${m[1]}:${m[2].trim()}`).join(';');
const KEYS = ['skin', 'skin2', 'top', 'top2', 'legs', 'legs2', 'shoe', 'shoe2', 'hair', 'kit', 'kit2', 'band', 'floor'];

const n = (v) => String(Math.round(v * 10) / 10);
/** A canvas that writes SVG: the handful of calls the figure renderer makes. */
function svgCanvas() {
  const out = [], defs = [];
  let d = '', has = false, m = [1, 0, 0, 1, 0, 0];
  const stack = [];
  const state = { fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, lineCap: 'butt', globalAlpha: 1 };
  const paint = (v, kind) => {
    if (typeof v === 'object') return `${kind}="url(#${v.id})"`;
    if (v.startsWith('§')) return `class="${kind === 'fill' ? 'f' : 's'}-${v.slice(1)}"`;
    return `${kind}="${v}"`;
  };
  const gradient = (type, a) => {
    const id = `g${defs.length}`, stops = [];
    const g = { id, addColorStop: (o, c) => stops.push(`<stop offset="${n(o)}" stop-color="${c}"/>`) };
    defs.push(() => type === 'linear'
      ? `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${n(a[0])}" y1="${n(a[1])}" x2="${n(a[2])}" y2="${n(a[3])}">${stops.join('')}</linearGradient>`
      : `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" fx="${n(a[0])}" fy="${n(a[1])}" fr="${n(a[2])}" cx="${n(a[3])}" cy="${n(a[4])}" r="${n(a[5])}">${stops.join('')}</radialGradient>`);
    return g;
  };
  const point = (x, y) => { d += `${has ? 'L' : 'M'}${n(x)} ${n(y)}`; has = true; };
  const arcTo = (pt, rx, ry, rot, a0, a1, ccw) => {
    let span = ccw ? a0 - a1 : a1 - a0;
    const full = Math.abs(span) >= 2 * Math.PI - 1e-6;
    span = ((span % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    const sweep = ccw ? 0 : 1, rd = n((rot * 180) / Math.PI);
    point(...pt(a0));
    if (full) {
      const mid = a0 + (ccw ? -Math.PI : Math.PI);
      d += `A${n(rx)} ${n(ry)} ${rd} 0 ${sweep} ${pt(mid).map(n).join(' ')}A${n(rx)} ${n(ry)} ${rd} 0 ${sweep} ${pt(a0).map(n).join(' ')}`;
    } else d += `A${n(rx)} ${n(ry)} ${rd} ${span > Math.PI ? 1 : 0} ${sweep} ${pt(a1).map(n).join(' ')}`;
  };
  const draw = (kind) => {
    const tf = m.join(',') === '1,0,0,1,0,0' ? '' : ` transform="matrix(${m.map(n).join(' ')})"`;
    const op = state.globalAlpha < 1 ? ` opacity="${n(state.globalAlpha)}"` : '';
    out.push(kind === 'fill'
      ? `<path d="${d}" ${paint(state.fillStyle, 'fill')}${tf}${op}/>`
      : `<path d="${d}" fill="none" ${paint(state.strokeStyle, 'stroke')} stroke-width="${n(state.lineWidth)}" stroke-linecap="${state.lineCap}"${tf}${op}/>`);
  };
  const ctx = {
    ...state,
    setTransform: (...a) => { m = a; },
    translate: (x, y) => { m = [m[0], m[1], m[2], m[3], m[4] + m[0] * x + m[2] * y, m[5] + m[1] * x + m[3] * y]; },
    scale: (x, y) => { m = [m[0] * x, m[1] * x, m[2] * y, m[3] * y, m[4], m[5]]; },
    save: () => stack.push([m, { ...state }]),
    restore: () => { const [mm, s] = stack.pop(); m = mm; Object.assign(state, s); Object.assign(ctx, s); },
    clearRect: () => {},
    beginPath: () => { d = ''; has = false; },
    moveTo: (x, y) => { d += `M${n(x)} ${n(y)}`; has = true; },
    lineTo: (x, y) => point(x, y),
    quadraticCurveTo: (cx, cy, x, y) => { d += `Q${n(cx)} ${n(cy)} ${n(x)} ${n(y)}`; },
    arc: (x, y, r, a0, a1, ccw = false) => arcTo((a) => [x + r * Math.cos(a), y + r * Math.sin(a)], r, r, 0, a0, a1, ccw),
    ellipse: (x, y, rx, ry, rot, a0, a1, ccw = false) => arcTo((a) => [
      x + rx * Math.cos(a) * Math.cos(rot) - ry * Math.sin(a) * Math.sin(rot),
      y + rx * Math.cos(a) * Math.sin(rot) + ry * Math.sin(a) * Math.cos(rot)], rx, ry, rot, a0, a1, ccw),
    closePath: () => { d += 'Z'; },
    fill: () => draw('fill'),
    stroke: () => draw('stroke'),
    createLinearGradient: (...a) => gradient('linear', a),
    createRadialGradient: (...a) => gradient('radial', a),
    svg: () => ({ defs: defs.map((f) => f()).join(''), body: out.join('') }),
  };
  // The renderer sets fillStyle and friends as properties: keep `state` in step.
  return new Proxy(ctx, { set: (t, k, v) => { t[k] = v; if (k in state) state[k] = v; return true; } });
}

/** One frame of the coin flip as an SVG file: its colours inside it, both themes. */
export function figureFile(still) {
  const move = COIN_FLIP;
  const pose = still ? (move.derive ?? ((p) => p))(move.keys[move.still].pose) : poseAt(move, 0);
  const [, , vw, vh] = viewBox(move).split(' ').map(Number);
  const ctx = svgCanvas();
  drawPose(ctx, move, pose, Object.fromEntries(KEYS.map((k) => [k, `§${k}`])), vw, vh, 1);
  const { defs, body } = ctx.svg();
  const classes = KEYS.map((k) => `.f-${k}{fill:var(--fig-${k})}.s-${k}{stroke:var(--fig-${k})}`).join('');
  const style = `<style>:root{${vars(deep)}}@media (prefers-color-scheme:light){:root{${vars(light)}}}${classes}</style>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(vw)} ${n(vh)}" aria-hidden="true">${style}<defs>${defs}</defs>${body}</svg>\n`;
}

export const FILES = { 'coin-flip.svg': false, 'coin-flip-still.svg': true };

/** The figure's colours from app.css, by theme, with --border2 filled in. */
const theme = (block) => {
  const v = Object.fromEntries([...block.matchAll(/(--[a-z0-9-]+):([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
  return Object.fromEntries(KEYS.map((k) => [k, (v[`--fig-${k}`] ?? '').replace('var(--border2)', v['--border2'])]));
};

/** static/figures/flip.js (the owner, 4 Dec: "let's have a script"): pages
 *  outside the app (the About page) show coin-flip.svg, the flip's first frame;
 *  this takes each `picture.flip` over with the same animation from that frame,
 *  so it starts moving without changing. The app's own renderer, bundled; the
 *  colours from app.css, following the phone's light or dark as the files do.
 *  Still for anyone who asked for less motion. */
export async function flipScript() {
  const { rolldown } = await import('rolldown');
  const canvas = fileURLToPath(new URL('../src/lib/figureCanvas.ts', import.meta.url));
  const entry = `import { coinFlip } from ${JSON.stringify(canvas)};
const THEMES = ${JSON.stringify({ dark: theme(deep), light: theme(light) })};
const light = matchMedia('(prefers-color-scheme: light)');
const paint = () => { for (const [k, v] of Object.entries(light.matches ? THEMES.light : THEMES.dark)) document.documentElement.style.setProperty('--fig-' + k, v); };
paint();
light.addEventListener?.('change', paint);
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  for (const pic of document.querySelectorAll('picture.flip')) {
    const img = pic.querySelector('img');
    if (!img) continue;
    const c = document.createElement('canvas');
    c.style.cssText = 'display:block;width:' + img.width + 'px;height:' + img.height + 'px';
    pic.replaceWith(c);
    coinFlip(c).play(0);
  }
}`;
  // Our modules have no side effects of their own, so anything the flip doesn't
  // use (the exercises' moments, the SVG writer) stays out of the file.
  const bundle = await rolldown({ input: 'flip-entry', logLevel: 'silent', treeshake: { moduleSideEffects: (id) => id === 'flip-entry' }, plugins: [{ name: 'entry', resolveId: (id) => (id === 'flip-entry' ? id : null), load: (id) => (id === 'flip-entry' ? entry : null) }] });
  const { output } = await bundle.generate({ format: 'iife', minify: true });
  await bundle.close();
  return `/* Generated by scripts/figure-files.mjs: the person flipping the coin (Slim Chance, AGPL). */\n${output[0].code.trim()}\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = new URL('../static/figures/', import.meta.url);
  mkdirSync(dir, { recursive: true });
  for (const [name, still] of Object.entries(FILES)) writeFileSync(new URL(name, dir), figureFile(still));
  writeFileSync(new URL('flip.js', dir), await flipScript());
  console.log('wrote static/figures/coin-flip.svg, coin-flip-still.svg and flip.js');
}
