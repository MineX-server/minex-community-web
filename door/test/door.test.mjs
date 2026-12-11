// The door package's own checks (node --test door/test/door.test.mjs): configuration, signatures (a tampered key list, status or
// root is refused), page headers, the landing page in every state, the thin pilot's callback checks. Local only.
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { checkConfig, verifyKeyList, verifyStatus, heartbeatHeaders, pageHeaders, landingPage, playUrl, rawPublic, keyId, CONTEXT, originOk } from '../lib.mjs';
import { createDoorServer, heartbeat, keygen, loadConfig } from '../door.mjs';
import { checkCallback, authorizeUrl, socketUrl, statusRequest, readStatus, challengeFor } from '../public/thin-core.js';

// A stand-in MineX for the tests: its own root, service key and status answers (made here, never real keys).
const root = crypto.generateKeyPairSync('ed25519').privateKey, service = crypto.generateKeyPairSync('ed25519').privateKey;
const seal = (key, context, obj) => { const b = Buffer.from(JSON.stringify(obj)); return { body: b.toString('base64url'), signature: crypto.sign(null, Buffer.concat([Buffer.from(context), b]), key).toString('base64url'), key: keyId(rawPublic(key)) }; };
const keyList = (key = root, expires = Math.floor(Date.now() / 1000) + 3600) => seal(key, CONTEXT.keys, { v: 1, issued: 1, expires, keys: [{ use: 'service', x: rawPublic(service), kid: keyId(rawPublic(service)) }] });
const base = { doorId: 'test-door', name: 'Test Door', minexOrigin: 'https://map.minex.gg', ownOrigin: 'https://door.example.invalid', rootKey: rawPublic(root), port: 8790 };

test('config: an exact origin for MineX and the door, a door id, a 43-character root key, a port', () => {
  assert.ok(checkConfig(base).ok);
  assert.equal(checkConfig(base).config.thinPilot, false, 'the pilot page is off unless asked');
  for (const bad of [{ doorId: 'Bad Id' }, { minexOrigin: 'http://map.minex.gg' }, { ownOrigin: 'https://door.example.invalid/' }, { rootKey: 'x' }, { port: 0 }, { name: '' }, { lang: 'english' }]) {
    assert.equal(checkConfig({ ...base, ...bad }).ok, false, JSON.stringify(bad));
  }
  assert.equal(originOk('http://127.0.0.1:8790'), false);
  assert.equal(originOk('http://127.0.0.1:8790', { allowHttpLoopback: true }), true);
  assert.equal(checkConfig(JSON.parse(fs.readFileSync(new URL('../door.config.example.json', import.meta.url)))).ok, false, 'the example needs MineX\'s real root key and the door id first');
});

test('signatures: the key list must come from the pinned root and be current; the status from a listed service key and for this door', () => {
  const list = verifyKeyList(rawPublic(root), keyList());
  assert.equal(list.keys.length, 1);
  assert.equal(verifyKeyList(rawPublic(crypto.generateKeyPairSync('ed25519').publicKey), keyList()), null, 'another root');
  assert.equal(verifyKeyList(rawPublic(root), keyList(root, 10)), null, 'expired');
  const forged = keyList(); const body = JSON.parse(Buffer.from(forged.body, 'base64url')); body.keys[0].x = rawPublic(crypto.generateKeyPairSync('ed25519').publicKey);
  assert.equal(verifyKeyList(rawPublic(root), { ...forged, body: Buffer.from(JSON.stringify(body)).toString('base64url') }), null, 'a swapped service key');
  const st = seal(service, CONTEXT.status, { door: 'test-door', status: 'active', echo: 5 });
  assert.equal(verifyStatus(list, st, { doorId: 'test-door', sentAt: 5 }).status, 'active');
  assert.equal(verifyStatus(list, st, { doorId: 'other-door', sentAt: 5 }), null, 'for another door');
  assert.equal(verifyStatus(list, st, { doorId: 'test-door', sentAt: 6 }), null, 'an old answer replayed');
  assert.equal(verifyStatus(list, seal(crypto.generateKeyPairSync('ed25519').privateKey, CONTEXT.status, { door: 'test-door', status: 'active', echo: 5 }), { doorId: 'test-door', sentAt: 5 }), null, 'an unlisted key');
  assert.equal(verifyStatus(list, { ...st, signature: st.signature.replace(/^./, (c) => (c === 'A' ? 'B' : 'A')) }, { doorId: 'test-door', sentAt: 5 }), null, 'a tampered signature');
});

test('heartbeat: signed with the door\'s own key; MineX\'s answer decides the status, a bad answer means unknown', async () => {
  const doorKey = crypto.generateKeyPairSync('ed25519');
  const c = { ...checkConfig(base).config };
  const seen = [];
  const fake = (status, list = keyList()) => async (url, opts = {}) => {
    seen.push({ url, headers: opts.headers });
    if (url.endsWith('/keys')) return new Response(JSON.stringify(list), { status: 200 });
    const t = Number(opts.headers['x-minex-door-time']);
    const text = `${CONTEXT.request}GET\n/horizon/door/status\ntest-door\n${t}`;
    assert.ok(crypto.verify(null, Buffer.from(text), doorKey.publicKey, Buffer.from(opts.headers['x-minex-door-signature'], 'base64url')));
    return status === 401 ? new Response('{}', { status: 401 }) : new Response(JSON.stringify(seal(service, CONTEXT.status, { door: 'test-door', status, echo: t })), { status: 200 });
  };
  assert.equal((await heartbeat(c, { fetchImpl: fake('active'), key: doorKey.privateKey })).status, 'active');
  assert.equal((await heartbeat(c, { fetchImpl: fake('pending'), key: doorKey.privateKey })).status, 'pending');
  assert.equal((await heartbeat(c, { fetchImpl: fake(401), key: doorKey.privateKey })).status, 'pending', 'not registered yet');
  assert.equal((await heartbeat(c, { fetchImpl: fake('active', keyList(crypto.generateKeyPairSync('ed25519').privateKey)), key: doorKey.privateKey })).status, 'unknown', 'a key list from someone else');
  assert.equal((await heartbeat(c, { fetchImpl: async () => { throw new Error('offline'); }, key: doorKey.privateKey })).status, 'unknown');
  assert.ok(seen.every((s) => !JSON.stringify(s).includes('PRIVATE')), 'nothing secret leaves');
});

test('keygen: a 0600 key file, never overwritten; the config resolves it beside itself', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'door-keygen-'));
  try {
    const x = keygen(path.join(dir, 'door-key.pem'));
    assert.match(x, /^[A-Za-z0-9_-]{43}$/);
    assert.equal(fs.statSync(path.join(dir, 'door-key.pem')).mode & 0o777, 0o600);
    assert.throws(() => keygen(path.join(dir, 'door-key.pem')), /EEXIST/);
    fs.writeFileSync(path.join(dir, 'door.config.json'), JSON.stringify(base));
    assert.equal(loadConfig(path.join(dir, 'door.config.json')).config.keyPath, path.join(dir, 'door-key.pem'));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('pages: strict headers everywhere; Play only when MineX says active; pending still explains; text is escaped', async () => {
  const c = checkConfig({ ...base, name: 'Door <b>&', thinPilot: true }).config;
  let status = 'pending';
  const server = createDoorServer(c, { getStatus: () => ({ status }) });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const at = (p, init) => fetch(`http://127.0.0.1:${server.address().port}${p}`, init);
  try {
    let r = await at('/');
    const csp = r.headers.get('content-security-policy');
    assert.match(csp, /default-src 'none'/); assert.match(csp, /frame-ancestors 'none'/); assert.doesNotMatch(csp, /script-src/, 'the landing page runs no script');
    assert.equal(r.headers.get('x-frame-options'), 'DENY'); assert.equal(r.headers.get('referrer-policy'), 'no-referrer'); assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
    let html = await r.text();
    assert.match(html, /Pending approval/); assert.doesNotMatch(html, /href="https:\/\/map\.minex\.gg\/horizon\/door\/enter/);
    assert.match(html, /Door &lt;b&gt;&amp;/); assert.doesNotMatch(html, /<form|<input|password|email"/i, 'no credential field, ever');
    status = 'active';
    html = await (await at('/')).text();
    assert.ok(html.includes(`href="${playUrl(c)}"`)); assert.equal(playUrl(c), 'https://map.minex.gg/horizon/door/enter?door=test-door');
    status = 'suspended'; assert.match(await (await at('/')).text(), /Closed by MineX/);
    assert.deepEqual(await (await at('/health')).json(), { ok: true, door: 'test-door', status: 'suspended', checkedAt: null });
    assert.equal((await at('/', { method: 'POST' })).status, 405);
    assert.equal((await at('/../door.config.json')).status, 404);
    assert.equal((await at('/door-key.pem')).status, 404);
    r = await at('/pilot/thin');
    assert.match(r.headers.get('content-security-policy'), /script-src 'self'; connect-src https:\/\/map\.minex\.gg wss:\/\/map\.minex\.gg/);
  } finally { server.close(); }
  const off = createDoorServer(checkConfig(base).config, { getStatus: () => ({ status: 'active' }) });
  await new Promise((r) => off.listen(0, '127.0.0.1', r));
  try { assert.equal((await fetch(`http://127.0.0.1:${off.address().port}/pilot/thin`)).status, 404, 'no pilot page unless asked'); } finally { off.close(); }
});

test('thin pilot: the callback needs this tab\'s state, MineX as issuer and a code; the rest is plain encoding', async () => {
  const stored = { state: 's'.repeat(32), verifier: 'v'.repeat(43), at: 1000 };
  const ok = `?code=${'c'.repeat(43)}&state=${stored.state}&iss=${encodeURIComponent('https://map.minex.gg')}`;
  assert.deepEqual(checkCallback(ok, stored, { minex: 'https://map.minex.gg', now: 2000 }), { ok: true, code: 'c'.repeat(43), verifier: stored.verifier });
  assert.equal(checkCallback(ok.replace(stored.state, 'x'.repeat(32)), stored, { minex: 'https://map.minex.gg', now: 2000 }).error, 'state mismatch: this answer was not for this tab');
  assert.equal(checkCallback(ok, null, { minex: 'https://map.minex.gg', now: 2000 }).ok, false, 'nothing started in this tab');
  assert.equal(checkCallback(ok, stored, { minex: 'https://evil.example.invalid', now: 2000 }).ok, false, 'another issuer');
  assert.equal(checkCallback(ok, stored, { minex: 'https://map.minex.gg', now: 1000 + 11 * 60000 }).ok, false, 'stale');
  assert.equal(checkCallback(`?error=access_denied&state=${stored.state}&iss=${encodeURIComponent('https://map.minex.gg')}`, stored, { minex: 'https://map.minex.gg', now: 2000 }).error, 'cancelled');
  assert.equal(await challengeFor('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk'), 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM', 'RFC 7636');
  const a = new URL(authorizeUrl({ minex: 'https://map.minex.gg', doorId: 'test-door', own: 'https://door.example.invalid' }, 'st', 'ch'));
  assert.equal(a.searchParams.get('redirect_uri'), 'https://door.example.invalid/door/callback');
  assert.equal(socketUrl({ minex: 'https://map.minex.gg', doorId: 'test-door' }), 'wss://map.minex.gg/horizon/ws?door=test-door');
  const req = statusRequest('map.minex.gg', 443);
  assert.deepEqual([...req.slice(-2)], [1, 0], 'status request after the handshake');
  const json = Buffer.from(JSON.stringify({ players: { online: 3 } }));
  const answer = new Uint8Array([json.length + 3, 0, json.length, 1, ...json]);
  assert.equal(readStatus(answer), null, 'a wrong length prefix');
  const good = new Uint8Array([json.length + 2, 0, json.length, ...json]);
  assert.deepEqual(readStatus(good), { players: { online: 3 } });
  assert.equal(readStatus(good.subarray(0, 5)), null, 'incomplete');
  assert.equal(readStatus(new Uint8Array([0x80, 0x80, 0x80, 0x80, 0x80, 0x80, 0x01, 0])), null, 'a varint longer than 5 bytes');
});
