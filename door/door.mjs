#!/usr/bin/env node
// MineX door server: a community's own landing page that sends players into MineX (docs/door-protocol.md).
// No dependencies, Node 20 or later. TLS is a reverse proxy's job (docs/install.md).
//
//   node door/door.mjs keygen      [--config door/door.config.json]   this door's Ed25519 key (0600); prints the PUBLIC key
//   node door/door.mjs public-key  [--config ...]                     prints the public key again
//   node door/door.mjs check       [--config ...]                     checks the config, asks MineX for this door's status
//   node door/door.mjs start       [--config ...]                     serves the door
//
// What it never does: hold or ask for a MineX password, code, cookie or wallet; serve or copy game files; relay game
// traffic. Its own key signs only its heartbeat to MineX (a status check); it authorises nothing about players.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { checkConfig, candidateOrigins, verifyKeyList, verifyStatus, heartbeatHeaders, pageHeaders, landingPage, rawPublic, esc } from './lib.mjs';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const ASSETS = { '/assets/door.css': ['public/door.css', 'text/css; charset=utf-8'], '/assets/thin.js': ['public/thin.js', 'text/javascript; charset=utf-8'],
  '/assets/thin-core.js': ['public/thin-core.js', 'text/javascript; charset=utf-8'] };

export function loadConfig(file, opts = {}) {
  let raw; try { raw = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return { ok: false, errors: [`${file}: ${e.code === 'ENOENT' ? 'not found (copy door.config.example.json)' : 'not valid JSON'}`] }; }
  const r = checkConfig(raw, { allowHttpLoopback: !!process.env.DOOR_ALLOW_HTTP_LOOPBACK, ...opts });
  if (r.ok) r.config.keyPath = path.resolve(path.dirname(file), r.config.keyFile);
  return r;
}

export function keygen(keyPath) {
  fs.mkdirSync(path.dirname(keyPath), { recursive: true });
  const { privateKey } = crypto.generateKeyPairSync('ed25519');
  // wx: never overwrite an existing key by accident (MineX knows only its public half)
  fs.writeFileSync(keyPath, privateKey.export({ type: 'pkcs8', format: 'pem' }), { mode: 0o600, flag: 'wx' });
  return rawPublic(privateKey);
}
const loadKey = (p) => crypto.createPrivateKey(fs.readFileSync(p));

/** Asks one official origin for this door's status (checked signatures only). */
async function askOrigin(c, origin, k, fetchImpl) {
  try {
    const kr = await fetchImpl(`${origin}/horizon/door/keys`, { signal: AbortSignal.timeout(8000) });
    if (!kr.ok) return { status: 'unknown', why: `keys ${kr.status}` };
    const list = verifyKeyList(c.rootKey, await kr.json());
    if (!list) return { status: 'unknown', why: 'the key list is not signed by the pinned MineX root key' };
    const h = heartbeatHeaders(k, c.doorId);
    const sr = await fetchImpl(`${origin}/horizon/door/status`, { headers: h, signal: AbortSignal.timeout(8000) });
    if (sr.status === 401) return { status: 'pending', why: 'MineX does not know this door or its key yet', origin, origins: list.origins };
    if (!sr.ok) return { status: 'unknown', why: `status ${sr.status}`, origins: list.origins };
    const s = verifyStatus(list, await sr.json(), { doorId: c.doorId, sentAt: Number(h['x-minex-door-time']) });
    if (!s) return { status: 'unknown', why: 'MineX\'s answer is not signed by a key of the verified list', origins: list.origins };
    return { status: s.status, tiers: s.tiers, origin, origins: list.origins };
  } catch (e) { return { status: 'unknown', why: String(e.message || e).slice(0, 120) }; }
}

/**
 * Asks MineX for this door's status: active | pending | suspended | unknown. Tries each official origin in turn (the
 * config's main one, its fallbacks, those learned from MineX's signed key list) and keeps the first that answers with
 * valid signatures, so a door keeps working when one MineX domain is down or taken over. Returns the origin that
 * answered (the Play link uses it) and the official origins that MineX's root key currently lists.
 */
export async function heartbeat(c, { fetchImpl = fetch, key = null, learned = [] } = {}) {
  let k; try { k = key || loadKey(c.keyPath); } catch (e) { return { status: 'unknown', why: String(e.message || e).slice(0, 120) }; }
  const tried = [];
  let signedOrigins = null;
  for (const origin of candidateOrigins(c, learned)) {
    const r = await askOrigin(c, origin, k, fetchImpl);
    if (r.origins) signedOrigins = r.origins;
    if (r.origin) return { ...r, origins: r.origins || signedOrigins || [] };
    tried.push(`${origin}: ${r.why}`);
  }
  return { status: 'unknown', why: tried.join('; ').slice(0, 400), origins: signedOrigins || [] };
}

/** Official origins learned from MineX's signed key list, kept beside the door's key between restarts. */
const learnedPath = (c) => path.join(path.dirname(c.keyPath), 'known-origins.json');
export function readLearned(c) {
  try { const a = JSON.parse(fs.readFileSync(learnedPath(c), 'utf8')); return Array.isArray(a) ? a.filter((o) => typeof o === 'string') : []; } catch { return []; }
}
export function writeLearned(c, origins) {
  try { fs.writeFileSync(learnedPath(c), JSON.stringify(origins), { mode: 0o644 }); } catch { /* a door works without the cache */ }
}

export function createDoorServer(c, { getStatus }) {
  const minexWs = c.minexOrigin.replace(/^http/, 'ws');
  return http.createServer((req, res) => {
    const u = new URL(req.url, 'http://door');
    const send = (code, type, body, extra = {}) => {
      res.writeHead(code, { ...pageHeaders(extra.csp || {}), 'content-type': type, 'cache-control': extra.cache || 'no-store', ...(extra.headers || {}) });
      res.end(req.method === 'HEAD' ? undefined : body);
    };
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, 'text/plain; charset=utf-8', 'method not allowed');
    const st = getStatus();
    if (u.pathname === '/') return send(200, 'text/html; charset=utf-8', landingPage(c, st.status, st.origin || c.minexOrigin));
    if (u.pathname === '/health') return send(200, 'application/json', JSON.stringify({ ok: true, door: c.doorId, status: st.status, minex: st.origin || null, checkedAt: st.at || null }));
    const asset = ASSETS[u.pathname];
    if (asset && (u.pathname === '/assets/door.css' || c.thinPilot)) return send(200, asset[1], fs.readFileSync(path.join(HERE, asset[0])), { cache: 'no-cache' });
    if (c.thinPilot && (u.pathname === '/pilot/thin' || u.pathname === '/door/callback')) {
      // The thin-door PILOT test page (not for players): authorize + PKCE, the play ticket, and one status question to
      // the game server over the door socket. It never starts the game.
      const cfg = esc(JSON.stringify({ doorId: c.doorId, minex: c.minexOrigin, own: c.ownOrigin }));
      return send(200, 'text/html; charset=utf-8', `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer"><title>Thin door pilot · ${esc(c.name)}</title><link rel="stylesheet" href="/assets/door.css">
<script type="module" src="/assets/thin.js"></script></head><body data-door-config="${cfg}"><main><h1>Thin door pilot</h1>
<p>A test of the thin-door protocol (not for players). It signs in on MineX, gets a one-use play ticket and asks the game server one status question.</p>
<button id="start" class="play" type="button">Start</button><pre id="out" aria-live="polite"></pre></main></body></html>`,
        { csp: { scripts: true, connect: [c.minexOrigin, minexWs] } });
    }
    return send(404, 'text/plain; charset=utf-8', 'not found');
  });
}

async function main(argv) {
  const cmd = argv[0] || 'start';
  const ci = argv.indexOf('--config');
  const file = path.resolve(ci > 0 ? argv[ci + 1] : path.join(HERE, 'door.config.json'));
  const r = loadConfig(file);
  if (!r.ok) { for (const e of r.errors) console.error('config:', e); return 1; }
  const c = r.config;
  if (cmd === 'keygen') {
    if (fs.existsSync(c.keyPath)) { console.error(`${c.keyPath} exists; not overwritten. Its public key: node door/door.mjs public-key`); return 1; }
    const x = keygen(c.keyPath);
    console.log(`Door key written to ${c.keyPath} (mode 0600; keep it private, back it up).`);
    console.log(`Public key to send to MineX: ${x}`);
    return 0;
  }
  if (cmd === 'public-key') { console.log(rawPublic(loadKey(c.keyPath))); return 0; }
  if (cmd === 'check') {
    const h = await heartbeat(c, { learned: readLearned(c) });
    if (h.origins.length) writeLearned(c, h.origins);
    console.log(JSON.stringify({ door: c.doorId, minex: h.origin || null, status: h.status, ...(h.why ? { why: h.why } : {}) }));
    return h.status === 'unknown' ? 1 : 0;
  }
  if (cmd !== 'start') { console.error('usage: door.mjs keygen|public-key|check|start [--config file]'); return 2; }
  let st = { status: 'unknown', at: null, origin: null };
  let learned = readLearned(c);
  const beat = async () => {
    const h = await heartbeat(c, { learned });
    if (h.origins.length && JSON.stringify(h.origins) !== JSON.stringify(learned)) { learned = h.origins; writeLearned(c, learned); }
    st = { status: h.status, at: new Date().toISOString(), origin: h.origin || null };
    console.log(`[door] MineX status: ${h.status}${h.origin ? ` via ${h.origin}` : ''}${h.why ? ` (${h.why})` : ''}`);
  };
  await beat();
  setInterval(beat, c.heartbeatMinutes * 60000).unref();
  const server = createDoorServer(c, { getStatus: () => st });
  server.listen(c.port, c.host, () => console.log(`[door] ${c.name} on http://${c.host}:${c.port} (public: ${c.ownOrigin})`));
  process.once('SIGTERM', () => server.close(() => process.exit(0)));
  return null;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main(process.argv.slice(2)).then((code) => { if (code !== null) process.exitCode = code; }, (e) => { console.error(e.message); process.exitCode = 1; });
}
