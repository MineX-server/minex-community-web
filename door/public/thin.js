// Thin-door pilot page (not for players): start -> MineX's official sign-in and consent -> back here with a one-use
// code -> a 30-second play ticket -> the door socket on MineX -> one status question to the game server.
import { PENDING_KEY, SUBPROTOCOL, randomToken, challengeFor, authorizeUrl, checkCallback, socketUrl, statusRequest, readStatus } from "./thin-core.js";

const cfg = JSON.parse(document.body.dataset.doorConfig);
const out = document.getElementById("out");
const say = (t, result) => { out.textContent += t + "\n"; if (result) document.body.dataset.result = result; };

document.getElementById("start").addEventListener("click", async () => {
  const state = randomToken(24), verifier = randomToken(32);
  sessionStorage.setItem(PENDING_KEY, JSON.stringify({ state, verifier, at: Date.now() }));
  location.assign(authorizeUrl(cfg, state, await challengeFor(verifier)));
});

if (location.pathname === "/door/callback") {
  let stored = null; try { stored = JSON.parse(sessionStorage.getItem(PENDING_KEY) || "null"); } catch {}
  sessionStorage.removeItem(PENDING_KEY);
  const cb = checkCallback(location.search, stored, { minex: cfg.minex });
  history.replaceState(null, "", "/door/callback");                   // the code leaves the address bar at once
  if (!cb.ok) say("Not signed in: " + cb.error, "refused");
  else {
    say("Signed in on MineX. Asking for a play ticket…");
    const r = await fetch(`${cfg.minex}/horizon/door/token`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ door: cfg.doorId, code: cb.code, code_verifier: cb.verifier, redirect_uri: `${cfg.own}/door/callback` }) }).catch(() => null);
    const t = r ? await r.json().catch(() => null) : null;
    if (!r?.ok || !t?.ticket) say(`No ticket (${r ? r.status : "network"}: ${t?.error || "?"})`, "no-ticket");
    else {
      say(`Ticket for ${t.player}, valid ${t.expires_in} s. Opening the door socket…`);
      const ws = new WebSocket(socketUrl(cfg), [SUBPROTOCOL, "mxt." + t.ticket]);
      ws.binaryType = "arraybuffer";
      let got = new Uint8Array(0);
      ws.onopen = () => { const u = new URL(cfg.minex); ws.send(statusRequest(u.hostname, +(u.port || 443))); };
      ws.onmessage = (e) => {
        const add = new Uint8Array(e.data), all = new Uint8Array(got.length + add.length); all.set(got); all.set(add, got.length); got = all;
        const s = readStatus(got);
        if (s) { say(`Game server answered: ${s.version?.name || "?"}, ${s.players?.online ?? "?"} online.`, "status-ok"); ws.close(); }
      };
      ws.onclose = (e) => { if (document.body.dataset.result !== "status-ok") say(`Socket closed: ${e.code} ${e.reason}`, "closed-" + e.code); };
    }
  }
}
