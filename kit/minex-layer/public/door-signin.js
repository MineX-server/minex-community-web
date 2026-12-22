// Sign-in for a community copy (kit/README.md): the player signs in on MineX's own site, in a window of MineX's,
// never in this page. This page only ever holds a one-time code (60 s, bound to this door and this tab's secret) and
// then a play ticket (30 s, one game login). It never sees an email, a sign-in code, a password or a MineX cookie.
// Protocol: docs/door-protocol.md, "Thin game door". Pure parts are exported for tests/test_kit_layer.mjs.

export const SUBPROTOCOL = "minex-door-v1";
export const RETURN_PATH = "/minex-return.html";
const PENDING_KEY = "minex-door-signin-v1";
export const CHANNEL = "minex-door-signin";
const MAX_AGE_MS = 10 * 60000;

const b64u = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export function randomToken(n = 32, rng = globalThis.crypto) { const a = new Uint8Array(n); rng.getRandomValues(a); return b64u(a); }
export async function challengeFor(verifier, subtle = globalThis.crypto.subtle) {
  return b64u(new Uint8Array(await subtle.digest("SHA-256", new TextEncoder().encode(verifier))));
}

/** MineX's official authorize page (exact redirect URI, state, S256), for the realm the copy plays in. */
export function authorizeUrl({ signIn, door, own, realm = "smp" }, state, challenge) {
  const q = new URLSearchParams({ door, redirect_uri: own + RETURN_PATH, state, code_challenge: challenge,
    code_challenge_method: "S256", response_type: "code", realm });
  return `${signIn}/horizon/door/authorize?${q}`;
}

/** The answer's checks before anything is sent: this tab's state, fresh, issued by MineX, a well-formed code. */
export function checkAnswer(search, stored, { signIn, now = Date.now() } = {}) {
  const q = new URLSearchParams(search);
  if (!stored || typeof stored.state !== "string" || typeof stored.verifier !== "string") return { ok: false, error: "no-start" };
  if (!(now - stored.at >= 0 && now - stored.at < MAX_AGE_MS)) return { ok: false, error: "expired" };
  if (q.get("state") !== stored.state) return { ok: false, error: "state" };
  if (q.get("iss") !== signIn) return { ok: false, error: "issuer" };
  if (q.get("error")) return { ok: false, error: q.get("error") === "access_denied" ? "cancelled" : "refused" };
  const code = q.get("code");
  if (!code || !/^[A-Za-z0-9_-]{43}$/.test(code)) return { ok: false, error: "no-code" };
  return { ok: true, code, verifier: stored.verifier };
}

/** The token answer's checks: a ticket in MineX's format and a player name a game accepts. */
export function checkTicket(body) {
  if (!body || typeof body.ticket !== "string" || !/^mxd1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(body.ticket)) return null;
  if (typeof body.player !== "string" || !/^[A-Za-z0-9_]{3,16}$/.test(body.player)) return null;
  return { ticket: body.ticket, player: body.player, protocols: [SUBPROTOCOL, "mxt." + body.ticket] };
}

/**
 * Opens MineX's sign-in window and waits for its answer. Resolves {code, verifier}; rejects with Error(reason):
 * "blocked" (the browser blocked the window), "timeout", "cancelled", or a check's reason. abort() stops waiting.
 * Must be called from the player's click (browsers block windows opened later).
 *
 * The game page is cross-origin isolated (COOP same-origin), so the window MineX opens is cut off from this page and
 * the two cannot see each other. The answer comes back through the return page on this same origin, over a
 * BroadcastChannel, which only pages of this origin in this browser can hear.
 */
export function signIn(config, { win = window, storage = win.sessionStorage, Channel = globalThis.BroadcastChannel, abort = null } = {}) {
  const state = randomToken(), verifier = randomToken(48);
  const stored = { state, verifier, at: Date.now() };
  storage.setItem(PENDING_KEY, JSON.stringify(stored));
  const popup = win.open("about:blank", "minex-signin", "popup,width=480,height=720");
  if (!popup) return Promise.reject(new Error("blocked"));
  return challengeFor(verifier).then((challenge) => {
    popup.location.href = authorizeUrl({ ...config, own: win.location.origin }, state, challenge);
    return new Promise((resolve, reject) => {
      const channel = new Channel(CHANNEL);
      const done = (fn, v) => { channel.close(); clearTimeout(timer); storage.removeItem(PENDING_KEY); fn(v); };
      channel.onmessage = (e) => {
        if (e.data?.type !== "minex-signin") return;
        const r = checkAnswer(String(e.data.search || ""), stored, { signIn: config.signIn });
        if (r.ok) done(resolve, { code: r.code, verifier: r.verifier });
        else if (r.error !== "state") done(reject, new Error(r.error));   // another tab's answer is not ours: keep waiting
      };
      const timer = setTimeout(() => done(reject, new Error("timeout")), MAX_AGE_MS);
      abort?.addEventListener?.("abort", () => done(reject, new Error("cancelled")), { once: true });
    });
  });
}

/** Trades the one-time code for a play ticket on MineX (CORS only for this door's registered origin). */
export async function ticketFor(config, { code, verifier }, doFetch = globalThis.fetch.bind(globalThis)) {
  const body = new URLSearchParams({ code, code_verifier: verifier, door: config.door, redirect_uri: location.origin + RETURN_PATH });
  const r = await doFetch(`${config.signIn}/horizon/door/token`, { method: "POST", body, credentials: "omit", cache: "no-store" });
  if (!r.ok) throw new Error(`token-${r.status}`);
  const t = checkTicket(await r.json());
  if (!t) throw new Error("token-format");
  return t;
}
