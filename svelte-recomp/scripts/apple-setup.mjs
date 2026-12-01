// Apple day one, the parts no person is needed for (Pact m8), run once the
// membership and its App Store Connect API key exist:
//   1. checks the key works;
//   2. registers the app's two bundle ids (the app and its coins widget) with
//      the capabilities their entitlements use (HealthKit, App Groups);
//   3. puts the four values the TestFlight job needs into the repository's
//      secrets (through stdin: never on a command line, never printed).
// Then: Actions → TestFlight → Run workflow.
//
//   node scripts/apple-setup.mjs            (everything)
//   node scripts/apple-setup.mjs --check    (step 1 only)
//
// Reads ~/.config/recompos/appstore.env (APPSTORE_KEY_ID, APPSTORE_ISSUER_ID,
// APPLE_TEAM_ID) and ~/.config/recompos/appstore.p8. Neither is ever in the repo.
import { createPrivateKey, sign } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

/** App Store Connect's token: ES256, at most 20 minutes (Apple's limit). */
export function ascToken({ keyId, issuerId, p8, now = Date.now() }) {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const iat = Math.floor(now / 1000);
  const body = `${b64({ alg: 'ES256', kid: keyId, typ: 'JWT' })}.${b64({ iss: issuerId, iat, exp: iat + 1140, aud: 'appstoreconnect-v1' })}`;
  const sig = sign('sha256', Buffer.from(body), { key: createPrivateKey(p8), dsaEncoding: 'ieee-p1363' });
  return `${body}.${sig.toString('base64url')}`;
}

export const BUNDLES = [
  { identifier: 'com.toxicminds.recompos', name: 'Slim Chance', capabilities: ['HEALTHKIT', 'APP_GROUPS'] },
  { identifier: 'com.toxicminds.recompos.CoinsWidget', name: 'Slim Chance coins widget', capabilities: ['APP_GROUPS'] },
];

async function main() {
  const dir = `${process.env.HOME}/.config/recompos`;
  const env = Object.fromEntries(readFileSync(`${dir}/appstore.env`, 'utf8').split('\n')
    .map((l) => l.match(/^([A-Z_]+)=(.*)$/)).filter(Boolean).map((m) => [m[1], m[2].trim().replace(/^["']|["']$/g, '')]));
  const p8 = readFileSync(`${dir}/appstore.p8`, 'utf8');
  for (const k of ['APPSTORE_KEY_ID', 'APPSTORE_ISSUER_ID', 'APPLE_TEAM_ID']) if (!env[k]) throw new Error(`${k} missing in ${dir}/appstore.env`);
  const token = ascToken({ keyId: env.APPSTORE_KEY_ID, issuerId: env.APPSTORE_ISSUER_ID, p8 });
  const api = async (path, init = {}) => {
    const r = await fetch(`https://api.appstoreconnect.apple.com${path}`, {
      ...init, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(30000),
    });
    const j = r.status === 204 ? {} : await r.json();
    if (!r.ok) throw new Error(`${init.method ?? 'GET'} ${path}: HTTP ${r.status} ${JSON.stringify(j.errors?.[0]?.detail ?? j).slice(0, 200)}`);
    return j;
  };

  const apps = await api('/v1/apps?limit=5');
  console.log(`1. key works: ${apps.data.length} app record(s) in App Store Connect`);
  if (process.argv.includes('--check')) return;

  for (const b of BUNDLES) {
    const found = (await api(`/v1/bundleIds?filter[identifier]=${encodeURIComponent(b.identifier)}`)).data
      .find((x) => x.attributes.identifier === b.identifier);
    const id = found?.id ?? (await api('/v1/bundleIds', { method: 'POST', body: JSON.stringify({
      data: { type: 'bundleIds', attributes: { identifier: b.identifier, name: b.name, platform: 'IOS' } } }) })).data.id;
    const have = new Set((await api(`/v1/bundleIds/${id}/bundleIdCapabilities`)).data.map((c) => c.attributes.capabilityType));
    for (const c of b.capabilities.filter((x) => !have.has(x))) {
      await api('/v1/bundleIdCapabilities', { method: 'POST', body: JSON.stringify({
        data: { type: 'bundleIdCapabilities', attributes: { capabilityType: c }, relationships: { bundleId: { data: { type: 'bundleIds', id } } } } }) });
    }
    console.log(`2. ${b.identifier}: ${found ? 'was there' : 'registered'}, with ${b.capabilities.join(' and ')}`);
  }

  const secrets = { APPSTORE_KEY_ID: env.APPSTORE_KEY_ID, APPSTORE_ISSUER_ID: env.APPSTORE_ISSUER_ID, APPLE_TEAM_ID: env.APPLE_TEAM_ID, APPSTORE_KEY_P8: p8 };
  for (const [name, value] of Object.entries(secrets)) {
    const r = spawnSync('gh', ['secret', 'set', name, '--repo', 'slimchanceapp/slimchance'], { input: value, encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`gh secret set ${name}: ${r.stderr.trim()}`);
  }
  console.log('3. the four TestFlight secrets are in the repository. Next: gh workflow run testflight.yml');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => { console.error('apple-setup:', e.message); process.exit(1); });
}
