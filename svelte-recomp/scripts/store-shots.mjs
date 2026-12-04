// Store screenshots from the live site, the way a person sees it after four
// weeks: a throwaway trial is started through the real door, given 28 mornings
// on the scale, a rough food log and steps (through its own login, so RLS
// applies), photographed tab by tab, and deleted the way Settings does.
//
//   node scripts/store-shots.mjs <out dir> [apple|play] [cdp url]
//
// apple: 430x932 at 3x = 1290x2796 (App Store, 6.9-inch). play: 360x640 at 3x =
// 1080x1920. The browser is a headless Chrome serving CDP (default
// http://127.0.0.1:9334), started for example with
//   flatpak run com.google.Chrome --headless=new --remote-debugging-port=9334 \
//     --user-data-dir=$HOME/.var/app/com.google.Chrome/store-shots about:blank
// Deep theme (dark), as the Play screenshots. Nothing here is a real person.
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const SITE = process.env.SITE ?? 'https://slimchance.app'; // SITE=http://localhost:4317 photographs a local build (before/after a refactor)
const SUPA = 'https://jerbhsasccvjelkkphgu.supabase.co';
const ANON = 'sb_publishable_H8G1aDyFJFLmgxrTc8qKeA_kxyXRLyk'; // public, as in the app
const [outArg = 'shots', kind = 'apple', cdp = 'http://127.0.0.1:9334'] = process.argv.slice(2);
const out = outArg.replace(/\/$/, '');
mkdirSync(out, { recursive: true });
const size = kind === 'play' ? { width: 360, height: 640 } : { width: 430, height: 932 };

const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const day = (back) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - back); return ymd(d); };
// 28 mornings: about 0.6 kg a week down, with a body's ordinary noise, and this
// morning up 0.7 after a big evening (the scale-up explanation has its reason).
const weights = [];
for (let b = 27; b >= 1; b--) weights.push({ date: day(b), weight: +(92.4 - 0.088 * (27 - b) + 0.35 * Math.sin(b * 1.7) + 0.15 * Math.cos(b * 0.9)).toFixed(1) });
weights.push({ date: day(0), weight: +(weights.at(-1).weight + 0.7).toFixed(1) });
const MEALS = [
  ['Oats with milk and banana', 420, 18, 68, 9], ['Chicken rice bowl', 640, 45, 70, 16],
  ['Salmon, potatoes and greens', 610, 38, 45, 28], ['Spaghetti bolognese', 720, 36, 85, 24],
  ['Greek yogurt with berries', 210, 17, 22, 5], ['Turkey sandwich', 450, 32, 48, 12],
];
const foods = [];
for (let b = 27; b >= 0; b--) {
  const picks = b === 0 ? [0, 1] : [0, b % 2 ? 1 : 5, b % 3 ? 2 : 3, 4];
  for (const i of picks) foods.push({ date: day(b), name: MEALS[i][0], kcal: MEALS[i][1], protein_g: MEALS[i][2], carbs_g: MEALS[i][3], fat_g: MEALS[i][4] });
  if (b === 1) foods.push({ date: day(1), name: 'Pizza night with friends', kcal: 1150, protein_g: 42, carbs_g: 120, fat_g: 52 });
}
const steps = Array.from({ length: 28 }, (_, b) => ({ date: day(b), count: 6000 + ((b * 2731) % 5000) }));

async function rest(token, table, rows, conflict) {
  const r = await fetch(`${SUPA}/rest/v1/${table}${conflict ? `?on_conflict=${conflict}` : ''}`, {
    method: 'POST',
    headers: { apikey: ANON, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Prefer: `return=minimal${conflict ? ',resolution=merge-duplicates' : ''}` },
    body: JSON.stringify(rows),
  });
  if (!r.ok) throw new Error(`${table}: HTTP ${r.status} ${await r.text()}`);
}

const browser = await chromium.connectOverCDP(cdp);
const ctx = await browser.newContext({
  viewport: size, deviceScaleFactor: 3, isMobile: true, hasTouch: true, colorScheme: 'dark',
  locale: 'en-GB', timezoneId: 'Europe/London',
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
});
const page = await ctx.newPage();
let token = null;
let failed = null;
try {
  await page.goto(SITE + '/?from=test', { waitUntil: 'networkidle', timeout: 60_000 });
  await page.locator('input[type=checkbox]').first().check();
  await page.locator('button:has-text("Start now")').click();
  await page.waitForFunction(() => Object.keys(localStorage).some((k) => k.endsWith('-auth-token')), null, { timeout: 30_000 });
  await page.getByRole('button', { name: 'kg', exact: true }).click();
  await page.fill('#ob-weight', String(weights.at(-1).weight));
  await page.fill('#ob-height', '178');
  await page.fill('#ob-goal', '82');
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Male', exact: true }).click();
  await page.fill('#ob-year', '1988');
  await page.locator('.ob-act').nth(1).click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: /^(Skip and start|Start)$/ }).click();
  await page.waitForTimeout(4000);
  token = await page.evaluate(() => JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => k.endsWith('-auth-token')))).access_token);
  const uid = JSON.parse(Buffer.from(token.split('.')[1], 'base64url')).sub;
  await rest(token, 'weights', weights.map((w) => ({ user_id: uid, ...w })), 'user_id,date');
  await rest(token, 'food_logs', foods.map((f) => ({ user_id: uid, ...f })));
  await rest(token, 'steps', steps.map((s) => ({ user_id: uid, ...s })), 'user_id,date');
  console.log(`trial seeded: ${weights.length} weigh-ins, ${foods.length} foods, ${steps.length} days of steps`);

  for (const [name, path] of [['1-today', '/'], ['2-progress', '/progress'], ['3-food', '/recipes'], ['4-train', '/workouts']]) {
    await page.goto(SITE + path, { waitUntil: 'networkidle', timeout: 60_000 });
    await page.waitForTimeout(6000);
    // A new person picks a week first; the picture shows the week itself.
    const pick = page.getByText('Gym 3× a week', { exact: true });
    if (path === '/workouts' && await pick.isVisible().catch(() => false)) {
      await pick.click();
      await page.getByRole('button', { name: 'Use this week' }).click();
      await page.waitForTimeout(4000);
    }
    await page.screenshot({ path: `${out}/${kind}-${name}.jpg`, type: 'jpeg', quality: 90 });
    console.log(name, (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 160));
  }
} catch (e) {
  failed = e;
  await page.screenshot({ path: `${out}/${kind}-failed.png` }).catch(() => {});
} finally {
  if (token) {
    const r = await fetch(`${SUPA}/functions/v1/delete-account`, {
      method: 'POST', headers: { Authorization: `Bearer ${token}`, apikey: ANON, 'Content-Type': 'application/json' },
      body: JSON.stringify({ confirm: 'delete' }),
    });
    console.log('trial deleted:', r.status);
  }
  await ctx.close();
  if (failed) console.error('store-shots failed:', failed.message.split('\n')[0]);
  process.exit(failed ? 1 : 0);
}
