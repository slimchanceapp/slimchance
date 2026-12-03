// Every exercise move drawn to one sheet, eight moments each, for checking by
// eye after changing a pose (Pact m48). Needs a headless Chrome serving CDP:
//   flatpak run com.google.Chrome --headless=new --remote-debugging-port=9334 \
//     --user-data-dir=$HOME/.var/app/com.google.Chrome/store-shots about:blank
//   node scripts/figures.mjs <out.png> [light] [move ids, comma separated]
import { chromium } from 'playwright-core';
import { readFileSync } from 'node:fs';
import { parts, samples, viewBox, FLOOR, COIN_FLIP } from '../src/lib/figure.ts';
import { MOVES as TRAINING } from '../src/lib/training/moves.ts';
const MOVES = { ...TRAINING, 'coin-flip': COIN_FLIP };

const [out = 'figures.png', theme = 'dark', only] = process.argv.slice(2);
const css = readFileSync('src/app.css', 'utf8');
const pick = only ? only.split(',') : Object.keys(MOVES);
const svgOf = (els, m) => `<svg class="fig" viewBox="${viewBox(m)}" height="${only && pick.length < 3 ? 284 : 142}"><line class="fl" x1="8" y1="${FLOOR}" x2="192" y2="${FLOOR}" stroke-width="3"/>${els.map((e) => `<${e.t} class="${e.c}" ${Object.entries(e.a).map(([k, v]) => `${k}="${v.toFixed(1)}"`).join(' ')}/>`).join('')}</svg>`;
const rows = pick.map((id) => {
  const m = MOVES[id], ss = samples(m.keys, m.steps), total = ss.at(-1).t, show = (p) => (m.derive ? m.derive(p) : p);
  const cells = Array.from({ length: 8 }, (_, i) => {
    const t = (i / 8) * total, s = ss.reduce((b, x) => (Math.abs(x.t - t) < Math.abs(b.t - t) ? x : b));
    return svgOf(parts(show(s.pose), m.kit), m);
  }).join('');
  return `<div class="row"><b>${id}</b>${cells}</div>`;
}).join('');
const browser = await chromium.connectOverCDP('http://127.0.0.1:9334');
const ctx = await browser.newContext({ viewport: { width: pick.length < 3 ? 2560 : 1340, height: 20 + (pick.length < 3 ? 290 : 146) * pick.length } });
const page = await ctx.newPage();
await page.setContent(`<html ${theme === 'light' ? 'data-theme="light"' : ''}><style>${css}</style><style>body{background:var(--bg2);margin:8px;font:12px sans-serif;color:var(--muted)}.row{display:flex;align-items:center;gap:2px}.row b{width:110px;font-weight:600}</style><body>${rows}</body></html>`);
await page.screenshot({ path: out, fullPage: true });
await ctx.close();
process.exit(0);
