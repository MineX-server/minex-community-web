// MineX door: the pure parts (configuration, signatures, page headers, pages). No dependencies, Node 20 or later.
// A door is a community's own landing page that sends players to MineX. It never holds a MineX credential, never sees
// a player's email, sign-in or wallet, and serves no game files: the game runs on MineX's own website.
import crypto from 'node:crypto';

export const CONTEXT = { keys: 'minexdoor-keys1\n', status: 'minexdoor-status1\n', request: 'minexdoor-req1\n' };
export const ID_RE = /^[a-z0-9][a-z0-9-]{2,31}$/;
const B64_32 = /^[A-Za-z0-9_-]{43}$/;
/** At most this many official MineX origins are kept: from the config and from MineX's signed key list. */
export const MAX_ORIGINS = 5;

/** An exact origin (scheme://host[:port]): https, or http on this machine for a local test. */
export function originOk(o, { allowHttpLoopback = false } = {}) {
  if (typeof o !== 'string') return false;
  let u; try { u = new URL(o); } catch { return false; }
  if (u.origin !== o) return false;
  if (u.protocol === 'https:') return true;
  return allowHttpLoopback && u.protocol === 'http:' && /^(127\.0\.0\.1|localhost)$/.test(u.hostname);
}

/** Reads and checks door.config.json. Returns {ok, config} or {ok: false, errors}. */
export function checkConfig(c, { allowHttpLoopback = false } = {}) {
  const errors = [];
  if (!c || typeof c !== 'object' || Array.isArray(c)) return { ok: false, errors: ['the config must be a JSON object'] };
  if (!ID_RE.test(String(c.doorId))) errors.push('doorId: the id MineX gave this door ([a-z0-9-], 3 to 32 characters)');
  if (typeof c.name !== 'string' || !c.name.trim() || c.name.length > 60) errors.push('name: your community\'s name, 1 to 60 characters');
  if (!originOk(c.minexOrigin, { allowHttpLoopback })) errors.push('minexOrigin: MineX\'s origin, normally https://map.minex.gg');
  if (c.minexOrigins !== undefined && (!Array.isArray(c.minexOrigins) || c.minexOrigins.length > MAX_ORIGINS || !c.minexOrigins.every((o) => originOk(o, { allowHttpLoopback }))))
    errors.push(`minexOrigins: optional list of MineX's other official origins (fallbacks), at most ${MAX_ORIGINS}, each like https://map.minex.gg`);
  if (!originOk(c.ownOrigin, { allowHttpLoopback })) errors.push('ownOrigin: this door\'s public origin, e.g. https://door.example.invalid (no path, no trailing slash)');
  if (!B64_32.test(String(c.rootKey))) errors.push('rootKey: MineX\'s root public key (43 characters), from MineX\'s door documentation; it is public');
  if (!Number.isInteger(c.port) || c.port < 1 || c.port > 65535) errors.push('port: the local port this server listens on, e.g. 8790');
  for (const k of ['tagline', 'about']) if (c[k] !== undefined && (typeof c[k] !== 'string' || c[k].length > 600)) errors.push(`${k}: plain text, at most 600 characters`);
  if (c.lang !== undefined && !/^[a-z]{2}(-[A-Z]{2})?$/.test(c.lang)) errors.push('lang: a language code such as en or es');
  if (c.thinPilot !== undefined && typeof c.thinPilot !== 'boolean') errors.push('thinPilot: true or false (a test page, not for players)');
  if (errors.length) return { ok: false, errors };
  return { ok: true, config: { host: '127.0.0.1', lang: 'en', tagline: '', about: '', thinPilot: false, keyFile: 'door-key.pem', heartbeatMinutes: 5, minexOrigins: [], ...c } };
}

// ---------- keys and signatures ----------
export const keyId = (raw) => crypto.createHash('sha256').update(Buffer.from(raw, 'base64url')).digest('hex');
export function publicKeyFromRaw(x) {
  if (!B64_32.test(String(x))) throw new Error('public key: 32 bytes base64url');
  return crypto.createPublicKey({ key: { kty: 'OKP', crv: 'Ed25519', x }, format: 'jwk' });
}
export const rawPublic = (key) => (key.type === 'private' ? crypto.createPublicKey(key) : key).export({ format: 'jwk' }).x;

/** Opens a signed envelope {body, signature} made by MineX; null when the signature or content is wrong. */
export function openEnvelope(publicKey, context, env) {
  try {
    if (!env || typeof env.body !== 'string' || typeof env.signature !== 'string') return null;
    const bytes = Buffer.from(env.body, 'base64url');
    if (!crypto.verify(null, Buffer.concat([Buffer.from(context), bytes]), publicKey, Buffer.from(env.signature, 'base64url'))) return null;
    const o = JSON.parse(bytes.toString('utf8'));
    return o && typeof o === 'object' && !Array.isArray(o) ? o : null;
  } catch { return null; }
}
/** MineX's current signing keys, if MineX's root key signed the list and it has not expired. */
export function verifyKeyList(rootRaw, env, nowS = Date.now() / 1000) {
  let root; try { root = publicKeyFromRaw(rootRaw); } catch { return null; }
  const l = openEnvelope(root, CONTEXT.keys, env);
  if (!l || l.v !== 1 || !(l.expires > nowS) || !Array.isArray(l.keys)) return null;
  // origins: MineX's official origins, signed by the root key, so a door learns a new official domain without a config
  // change, and nobody who takes over a domain can add one. Only exact https origins are kept.
  const origins = Array.isArray(l.origins) ? [...new Set(l.origins.filter((o) => originOk(o)))].slice(0, MAX_ORIGINS) : [];
  return { ...l, origins, keys: l.keys.filter((k) => k && B64_32.test(String(k.x)) && k.kid === keyId(k.x)) };
}
/** The official origins a door tries, in order: the config's main one, its fallbacks, then those learned from MineX. */
export function candidateOrigins(c, learned = []) {
  return [...new Set([c.minexOrigin, ...(c.minexOrigins || []), ...learned.filter((o) => originOk(o))])].slice(0, 1 + 2 * MAX_ORIGINS);
}
/** MineX's answer to this door's heartbeat, checked against a service key of the verified list. */
export function verifyStatus(keyList, env, { doorId, sentAt }) {
  if (!keyList || !env) return null;
  const k = keyList.keys.find((x) => x.use === 'service' && x.kid === env.key);
  if (!k) return null;
  const s = openEnvelope(publicKeyFromRaw(k.x), CONTEXT.status, env);
  if (!s || s.door !== doorId || s.echo !== sentAt || !['pending', 'active', 'suspended'].includes(s.status)) return null;
  return s;
}
/** The headers of a heartbeat: this door's id, the time and an Ed25519 signature with its own key. */
export function heartbeatHeaders(privateKey, doorId, t = Math.floor(Date.now() / 1000)) {
  const text = `${CONTEXT.request}GET\n/horizon/door/status\n${doorId}\n${t}`;
  return { 'x-minex-door': doorId, 'x-minex-door-time': String(t), 'x-minex-door-signature': crypto.sign(null, Buffer.from(text), privateKey).toString('base64url') };
}

// ---------- pages ----------
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/** The security headers of every answer: nothing framed, nothing sniffed, no referrer, a strict policy. */
export function pageHeaders({ scripts = false, connect = [], formTo = [] } = {}) {
  return {
    'content-security-policy': [`default-src 'none'`, `style-src 'self'`, `img-src 'self'`, scripts ? `script-src 'self'` : null,
      connect.length ? `connect-src ${connect.join(' ')}` : null, `form-action ${formTo.length ? formTo.join(' ') : "'none'"}`,
      `frame-ancestors 'none'`, `base-uri 'none'`].filter(Boolean).join('; '),
    'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer',
    'cross-origin-opener-policy': 'same-origin', 'cross-origin-resource-policy': 'same-origin',
    'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  };
}
const WORDS = {
  en: { play: 'Play MineX', open: 'This door is open.', pending: 'Pending approval', pendingText: 'MineX has not approved this door yet. Until it does, the Play button stays off. You can already play on MineX\'s own website.',
    suspended: 'Closed by MineX', suspendedText: 'MineX has closed this door for now. You can still play on MineX\'s own website.',
    unknown: 'Checking with MineX', unknownText: 'This door could not reach MineX just now. Try again in a minute, or play on MineX\'s own website.',
    how: 'How it works', howText: 'Play takes you to MineX\'s own website. You sign in there, never here: this website never sees your email, code or wallet. Your player, items and progress stay with MineX, whichever door you use.',
    official: 'MineX\'s own website', foot: 'A community door to MineX. Not an official Minecraft product, not approved by or associated with Mojang or Microsoft.' },
  es: { play: 'Jugar MineX', open: 'Esta puerta está abierta.', pending: 'Pendiente de aprobación', pendingText: 'MineX todavía no aprobó esta puerta. Hasta entonces el botón Jugar queda apagado. Ya puedes jugar en la web oficial de MineX.',
    suspended: 'Cerrada por MineX', suspendedText: 'MineX cerró esta puerta por ahora. Puedes seguir jugando en la web oficial de MineX.',
    unknown: 'Consultando a MineX', unknownText: 'Esta puerta no pudo contactar a MineX ahora. Prueba en un minuto, o juega en la web oficial de MineX.',
    how: 'Cómo funciona', howText: 'Jugar te lleva a la web oficial de MineX. Inicias sesión allí, nunca aquí: esta web nunca ve tu email, tu código ni tu billetera. Tu jugador, objetos y progreso quedan en MineX, entres por la puerta que entres.',
    official: 'la web oficial de MineX', foot: 'Una puerta comunitaria a MineX. No es un producto oficial de Minecraft, ni está aprobado por Mojang o Microsoft ni asociado a ellos.' },
};
/** The play link: MineX's official door entrance for this door (MineX checks everything there). */
/** origin: the official origin that answered the last heartbeat (default: the config's main one). */
export const playUrl = (c, origin = c.minexOrigin) => `${origin}/horizon/door/enter?door=${encodeURIComponent(c.doorId)}`;

/** The landing page. status: active | pending | suspended | unknown. origin: the official origin that answered. */
export function landingPage(c, status, origin = c.minexOrigin) {
  if (!originOk(origin, { allowHttpLoopback: true })) origin = c.minexOrigin;
  const w = WORDS[c.lang.slice(0, 2)] || WORDS.en;
  const open = status === 'active';
  const note = open ? `<p class="ok">${esc(w.open)}</p>` : `<div class="note"><b>${esc(w[status] || w.unknown)}</b><p>${esc(w[`${status}Text`] || w.unknownText)}</p></div>`;
  return `<!doctype html><html lang="${esc(c.lang)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer"><title>${esc(c.name)} · MineX</title><link rel="stylesheet" href="/assets/door.css"></head>
<body data-door-status="${esc(status)}"><main><h1>${esc(c.name)}</h1>${c.tagline ? `<p class="tag">${esc(c.tagline)}</p>` : ''}
${open ? `<a class="play" href="${esc(playUrl(c, origin))}">${esc(w.play)}</a>` : `<span class="play off" aria-disabled="true">${esc(w.play)}</span>`}
${note}${c.about ? `<p>${esc(c.about)}</p>` : ''}<h2>${esc(w.how)}</h2><p>${esc(w.howText)}</p>
<p><a href="${esc(origin)}/horizon/">${esc(w.official)}</a></p></main><footer>${esc(w.foot)}</footer></body></html>`;
}
