// MineX's layer for a community copy of the web game (kit/README.md): what gather.minex.gg does, on the community's
// own site, with the engine the community built from Horizon web.
//
//  1. Reads minex-config.json (written by kit/assemble.sh): the door id, MineX's entrance and sign-in origin.
//  2. Shows MineX's menu and starts the engine behind it, without a server, so PLAY is quick.
//  3. PLAY: the player signs in on MineX's own site (door-signin.js); this page gets a play ticket (30 s, one login).
//  4. The engine joins the entrance as that player, in the SMP. The ticket rides in the socket's subprotocols, added
//     here to the one socket the engine opens to the entrance (never in an address, used once), and Gather's plugin
//     takes the player to the village (/gather web).
//  5. In the village: Gather's corner panel, portrait, gains and talk button (gather-web.js), third person in the zone.
//
// What never happens here: email, sign-in codes, cookies of MineX, the wallet or anything that moves money. Those stay
// on MineX's own site.

import { create as createMenu } from "./community-menu.js";
import { signIn, ticketFor } from "./door-signin.js";
import { shaderTier, shaderFiles } from "./shader-tier.js";
import { gameExtrasFile } from "./game-extras.js";
import { gameOptionsFile } from "./game-options.js";

export const DOOR_RE = /^[a-z0-9][a-z0-9-]{1,62}$/;

/** Checks minex-config.json. Only MineX's own https/wss origins are accepted, never a path or a query. */
export function checkConfig(c) {
  if (!c || typeof c !== "object") return null;
  const entrance = String(c.entrance || ""), signInOrigin = String(c.signIn || "");
  if (!DOOR_RE.test(String(c.door || ""))) return null;
  if (!/^wss:\/\/[a-z0-9.-]+(:[0-9]+)?$/.test(entrance)) return null;
  if (!/^https:\/\/[a-z0-9.-]+(:[0-9]+)?$/.test(signInOrigin)) return null;
  const host = entrance.slice("wss://".length);
  return {
    door: c.door, signIn: signInOrigin, entrance,
    host: host.includes(":") ? host : host + ":443",
    api: "https://" + host,
    via: typeof c.name === "string" ? c.name.slice(0, 40) : "",
    minexEngine: (c.engine?.minexPatches | 0) > 0,
  };
}

/** The socket path on the entrance: the door, the SMP realm, Gather as the destination. No ticket in it. */
export const socketPath = (door) => `/horizon/ws?door=${encodeURIComponent(door)}&realm=smp&via=gather`;

/** Whether a socket address is MineX's entrance (same host, port 443 by default). */
export function isEntrance(url, entrance) {
  try {
    const a = new URL(url), b = new URL(entrance);
    return a.protocol === "wss:" && a.hostname === b.hostname && (a.port || "443") === (b.port || "443");
  } catch { return false; }
}

/**
 * Wraps the page's WebSocket: the engine's socket to the entrance gets the play ticket's subprotocols, once, and its
 * end brings the menu back. Every other socket is left as it is.
 */
export function wrapSockets(entrance, { scope = globalThis, onEnd = () => {} } = {}) {
  const Native = scope.WebSocket;
  let pending = null;
  scope.WebSocket = class extends Native {
    constructor(url, protocols) {
      const ours = isEntrance(url, entrance);
      const p = ours && protocols === undefined && pending ? pending : protocols;
      if (ours) pending = null;
      super(url, p);
      if (ours) this.addEventListener("close", (e) => onEnd(e));
    }
  };
  return { arm: (protocols) => { pending = protocols; }, disarm: () => { pending = null; } };
}

/** The engine's arguments. MineX's flags only for an engine with MineX's layer (a plain engine refuses them). */
export function engineArgs({ minexEngine, api, touch = false }) {
  const args = ["--name", "Player", "--render-distance", touch ? "8" : "12"];
  if (!minexEngine) return args;
  return [...args, "--render-ramp", touch ? "12" : "16", "--join-pacing", "--smooth-camera", "--ui-motion",
    "--profile-proxy", `${api}/horizon/_profile`];
}

const isTouch = () => matchMedia?.("(pointer: coarse)")?.matches || navigator.maxTouchPoints > 1;

async function main() {
  const status = document.getElementById("status");
  let config = null;
  try { config = checkConfig(await (await fetch("minex-config.json", { cache: "no-store" })).json()); } catch {}
  const menu = createMenu({ via: config?.via || "" });
  if (!config) { menu.setState("error"); status.textContent = "minex-config.json is missing or wrong: run kit/assemble.sh again."; return; }
  if (!navigator.gpu) { menu.setState("no-webgpu"); return; }
  menu.setState("loading");
  globalThis.minexApi = config.api;
  const touch = isTouch();
  const sockets = wrapSockets(config.entrance, { onEnd: () => dispatchEvent(new Event("minex-copy-left")) });

  // The menu owns the keyboard until the player is in the world (an engine with MineX's layer honours this).
  globalThis.horizonOverlayOpen = true;
  globalThis.horizonServiceWorker = crossOriginIsolated ? false : undefined;
  globalThis.horizonArgs = engineArgs({ ...config, touch });

  // Shaders and extras, written into the game's files just before it starts (Horizon web's main.js calls this).
  globalThis.horizonBeforeStart = async (g) => {
    try { const x = await gameExtrasFile({ touch }); if (x) g.horizon_install_saved_file(x.path, x.data, Date.now()); } catch {}
    let software = false;
    try { const a = await navigator.gpu.requestAdapter(); software = !!(a?.info?.isFallbackAdapter ?? a?.isFallbackAdapter); } catch {}
    const q = menu.quality();
    const pick = shaderTier({ param: q === "auto" ? null : q, touch, cores: navigator.hardwareConcurrency || 4,
      memoryGB: navigator.deviceMemory ?? null, software, ios: /iPhone|iPad/.test(navigator.userAgent) });
    try { const o = await gameOptionsFile({ phone: touch, clouds: pick.tier === "full" }); if (o) g.horizon_install_saved_file(o.path, o.data, Date.now()); } catch {}
    if (pick.tier === "off") return;
    const packs = { full: "lumina.hshader", lite: "lumina-lite.hshader" };
    const r = await fetch(`shaders/${packs[pick.tier]}`);
    if (!r.ok) return;
    for (const f of shaderFiles(pick.tier, new Uint8Array(await r.arrayBuffer()), [])) {
      if (f.path === "/options.txt") continue;            // merged above, never written over the player's own
      if (f.dir) g.horizon_install_saved_dir(f.dir); else g.horizon_install_saved_file(f.path, f.data, Date.now());
    }
  };

  await import("./main.js");
  const glue = await import("./pkg/horizon-client.js");
  if (typeof glue.horizon_connect !== "function") { menu.setState("no-layer"); return; }
  menu.setState("ready");
  menu.setReady(true);

  let busy = false, inWorld = false;
  menu.onPlay(async () => {
    if (busy) return;
    busy = true; menu.setReady(false); menu.setState("signing");
    try {
      const answer = await signIn(config);
      menu.setState("joining");
      const t = await ticketFor(config, answer);
      globalThis.horizonServerPath = socketPath(config.door);
      sockets.arm(t.protocols);                            // taken by the next socket to the entrance, once
      glue.horizon_connect(config.host, t.player);
      waitForWorld(glue, () => {
        menu.hide();
        globalThis.horizonOverlayOpen = false;
        if (!inWorld) startGather(glue, touch, t.player);
        inWorld = true;
      });
    } catch (e) {
      sockets.disarm();
      menu.setState(String(e?.message || "error"));
      menu.setReady(true);
    } finally { busy = false; }
  });
  // Back to the menu when the game's connection ends (kicked, the entrance closed, the door suspended).
  addEventListener("minex-copy-left", () => { sockets.disarm(); menu.show(); menu.setState("closed"); menu.setReady(true); globalThis.horizonOverlayOpen = true; });
}

function waitForWorld(glue, then, started = performance.now()) {
  let ok = false;
  try { ok = !!glue.horizon_in_world?.(); } catch {}
  if (ok) return then();
  if (performance.now() - started > 120000) return dispatchEvent(new Event("minex-copy-left"));
  setTimeout(() => waitForWorld(glue, then, started), 250);
}

function startGather(glue, touch, name) {
  import("./gather-camera.js").then((m) => m.start({ glue })).catch((e) => console.warn("gather camera unavailable:", e));
  import("./gather-web.js").then((m) => {
    const g = m.start({ glue, touch, name, search: "?via=gather" });
    if (g) import("./gather-topview.js").then((t) => t.install({ glue, touch, gather: g })).catch(() => {});
  }).catch((e) => console.warn("gather panel unavailable:", e));
}

if (typeof document !== "undefined" && !globalThis.__minexCopyTest) main();
