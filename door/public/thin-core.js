// Thin-door pilot, the pure parts (browser and Node): PKCE, the callback's checks, and one Minecraft status question.
// The pilot never starts the game; it proves the protocol (docs/door-protocol.md, "Thin door").

export const SUBPROTOCOL = "minex-door-v1";
export const PENDING_KEY = "minex-door-pilot-v1";

const b64u = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export function randomToken(n = 32, rng = globalThis.crypto) { const a = new Uint8Array(n); rng.getRandomValues(a); return b64u(a); }
export async function challengeFor(verifier, subtle = globalThis.crypto.subtle) {
  return b64u(new Uint8Array(await subtle.digest("SHA-256", new TextEncoder().encode(verifier))));
}

/** Where the pilot sends the player: MineX's official authorize page (exact redirect URI, state, S256). */
export function authorizeUrl({ minex, doorId, own }, state, challenge) {
  const q = new URLSearchParams({ door: doorId, redirect_uri: `${own}/door/callback`, state, code_challenge: challenge, code_challenge_method: "S256", response_type: "code" });
  return `${minex}/horizon/door/authorize?${q}`;
}

/**
 * The callback's checks before anything is sent: the state must be the one this tab stored (same tab, fresh), the
 * issuer must be MineX, and a code must be there. stored = {state, verifier, at} or null. {ok, code, verifier} or {ok: false, error}.
 */
export function checkCallback(search, stored, { minex, now = Date.now() } = {}) {
  const q = new URLSearchParams(search);
  if (!stored || typeof stored.state !== "string" || typeof stored.verifier !== "string") return { ok: false, error: "no sign-in was started in this tab" };
  if (!(now - stored.at >= 0 && now - stored.at < 10 * 60000)) return { ok: false, error: "the sign-in took too long; start again" };
  if (q.get("state") !== stored.state) return { ok: false, error: "state mismatch: this answer was not for this tab" };
  if (q.get("iss") !== minex) return { ok: false, error: "the answer did not come from MineX" };
  if (q.get("error")) return { ok: false, error: q.get("error") === "access_denied" ? "cancelled" : "refused" };
  const code = q.get("code");
  if (!code || !/^[A-Za-z0-9_-]{43}$/.test(code)) return { ok: false, error: "no code" };
  return { ok: true, code, verifier: stored.verifier };
}

/** The door socket's address on MineX (the ticket goes in the subprotocols, never here). */
export const socketUrl = ({ minex, doorId }) => `${minex.replace(/^http/, "ws")}/horizon/ws?door=${encodeURIComponent(doorId)}`;

// ---- a Minecraft status question (handshake with intent 1, then the status request) ----
function varint(n) { const out = []; do { let b = n & 0x7f; n >>>= 7; if (n) b |= 0x80; out.push(b); } while (n); return out; }
function packet(id, body) { const inner = [...varint(id), ...body]; return [...varint(inner.length), ...inner]; }
export function statusRequest(host, port, protocol = 777) {
  const h = new TextEncoder().encode(host);
  const hs = packet(0, [...varint(protocol), ...varint(h.length), ...h, (port >> 8) & 0xff, port & 0xff, ...varint(1)]);
  return new Uint8Array([...hs, ...packet(0, [])]);
}
/** The status answer's JSON from the bytes received so far, or null while incomplete. */
export function readStatus(bytes) {
  let at = 0;
  const rv = () => { let n = 0, s = 0, b; do { if (at >= bytes.length) throw new RangeError("short"); if (s > 28) throw new RangeError("varint too long"); b = bytes[at++]; n |= (b & 0x7f) << s; s += 7; } while (b & 0x80); return n >>> 0; };
  try {
    const len = rv(), start = at;
    if (bytes.length < start + len) return null;
    if (rv() !== 0) return null;
    const n = rv();
    return JSON.parse(new TextDecoder().decode(bytes.subarray(at, at + n)));
  } catch { return null; }
}
