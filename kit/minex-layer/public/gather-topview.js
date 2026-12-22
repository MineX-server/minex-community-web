// MineX Gather's TRIAL top view (docs/features/gather-web.md "Top view"): /gather view turns it on, again turns it off.
// The idea is Reign of Nether's camera (an RTS mod): the camera sits high at a fixed 45 degree angle and the mouse is
// free; a click on a tree, a rock or a crop sends the player there and starts the work (the plugin's one-click chop),
// a click on the ground walks there. Here it follows the player instead of flying free, because the player is a real
// character of the SMP, not a spectator: nothing changes on the server, the page only drives the player's own keys.
//   wheel: zoom    Q / E: turn the camera 90 degrees    W A S D: walk (camera-relative)    Esc or /gather view: leave
// The page owns the camera (horizon_stage's "cam"), asks the engine what is under the pointer (horizon_ray_request)
// and moves the player through the touch hooks (stick, look, attack). An engine without those: the command says so.

const RAD = Math.PI / 180;
export const PITCH = 45, FOV = 30, ZOOM = { min: 9, max: 34, start: 19 };
export const GATHERABLE = /^minecraft:(.*_log|stone|cobblestone|coal_ore|deepslate_coal_ore|wheat|carrots|potatoes)$/;

/** Vanilla's view vector for yaw / pitch in degrees (yaw 0 looks south, +z; pitch down is positive). */
export function viewVector(yaw, pitch) {
  const y = yaw * RAD, p = pitch * RAD;
  return [-Math.sin(y) * Math.cos(p), -Math.sin(p), Math.cos(y) * Math.cos(p)];
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };

/** The camera for a player at `pos` (feet): [x, y, z] `zoom` blocks back along the view, looking at the chest. */
export function cameraFor(pos, yaw, zoom, pitch = PITCH) {
  const f = viewVector(yaw, pitch);
  return [pos[0] - f[0] * zoom, pos[1] + 1.1 - f[1] * zoom, pos[2] - f[2] * zoom];
}

/** The world ray through a screen point (nx, ny in -1..1, y up) for a camera yaw / pitch / vertical fov / aspect. */
export function screenRay(nx, ny, yaw, pitch, fov, aspect) {
  const f = viewVector(yaw, pitch);
  const right = [-Math.cos(yaw * RAD), 0, -Math.sin(yaw * RAD)];
  const up = cross(right, f);
  const t = Math.tan((fov * RAD) / 2);
  return norm([0, 1, 2].map((i) => f[i] + right[i] * nx * t * aspect + up[i] * ny * t));
}

/** The yaw (vanilla degrees) that walks from a to b on the ground. */
export function yawTo(a, b) { return Math.atan2(-(b[0] - a[0]), b[2] - a[2]) / RAD; }
/** The pitch that looks from an eye to a point. */
export function pitchTo(eye, p) { return -Math.atan2(p[1] - eye[1], Math.hypot(p[0] - eye[0], p[2] - eye[2])) / RAD; }
/** a - b folded into -180..180. */
export function turn(a, b) { let d = (a - b) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return d; }

/** The walking yaw for the keys held (camera-relative), or null: {w, a, s, d} booleans. */
export function keysYaw(keys, camYaw) {
  const fwd = (keys.w ? 1 : 0) - (keys.s ? 1 : 0), right = (keys.d ? 1 : 0) - (keys.a ? 1 : 0);
  if (!fwd && !right) return null;
  return camYaw + Math.atan2(right, fwd) / RAD;
}

export function supported(glue) {
  return ["horizon_stage", "horizon_ray_request", "horizon_ray", "horizon_player_state", "horizon_touch_active", "horizon_touch_move", "horizon_touch_look", "horizon_touch_key"].every((f) => typeof glue?.[f] === "function");
}

export function install({ glue, touch = false, gather = null }) {
  let on = false, raf = 0, camYaw = 135, yawGoal = 135, zoom = ZOOM.start, goal = null, hover = null, tag = 1, pendingClick = null, lastRay = 0;
  const keys = { w: false, a: false, s: false, d: false };
  const pointer = { x: 0, y: 0, seen: false };
  let tip = null;
  const dbg = { downs: 0, taken: 0, answered: 0, last: "" };

  const menuOpen = () => !!document.querySelector(".gw-menu.on");
  const say = (line) => { try { glue.horizon_chat_local?.(line); } catch {} };
  const state = () => { try { const s = JSON.parse(glue.horizon_player_state()); return s?.pos ? s : null; } catch { return null; } };

  function aspect() { const c = document.querySelector("body > canvas") || document.querySelector("canvas"); return c ? c.clientWidth / Math.max(1, c.clientHeight) : 16 / 9; }
  function askRay(click) {
    const s = state();
    if (!s) return;
    const cam = cameraFor(s.pos, camYaw, zoom);
    const d = screenRay((pointer.x / innerWidth) * 2 - 1, 1 - (pointer.y / innerHeight) * 2, camYaw, PITCH, FOV, aspect());
    tag = (tag % 1e6) + 1;
    if (click) pendingClick = tag;
    glue.horizon_ray_request(cam[0], cam[1], cam[2], d[0], d[1], d[2], zoom + 40, tag);
  }
  function readRay() {
    const r = glue.horizon_ray();
    if (!r || r.length < 2 || r[0] !== tag) return;
    const hit = r[1] === 1 ? { point: [r[2], r[3], r[4]], block: [r[8], r[9], r[10]], name: glue.horizon_ray_block?.() || "" } : null;
    if (pendingClick === tag) {
      pendingClick = null; dbg.answered++;
      if (hit) goal = { ...hit, work: GATHERABLE.test(hit.name), since: performance.now(), clicked: false };
    }
    const key = hit ? hit.block.join(",") : "";
    if (key !== (hover?.key ?? "")) {
      hover = hit ? { key, ...hit } : null;
      try {
        if (hit && GATHERABLE.test(hit.name)) glue.horizon_client_blocks?.(JSON.stringify({ id: "gw-hover", kind: "outline", min: hit.block, max: hit.block.map((v) => v + 1), color: "#7dff6a", alpha: 0.95 }));
        else glue.horizon_client_blocks?.(JSON.stringify({ id: "gw-hover", clear: true }));
      } catch {}
      document.documentElement.style.cursor = hit && GATHERABLE.test(hit.name) ? "pointer" : "crosshair";
    }
  }

  function frame() {
    if (!on) return;
    raf = requestAnimationFrame(frame);
    const s = state();
    if (!s) return;
    camYaw += turn(yawGoal, camYaw) * 0.18;
    const cam = cameraFor(s.pos, camYaw, zoom);
    glue.horizon_stage(JSON.stringify({ on: true, cam: [cam[0], cam[1], cam[2], camYaw, PITCH, FOV], hud: true, self: true, puppets: [] }));
    const now = performance.now();
    if (pointer.seen && now - lastRay > 120 && pendingClick == null) { lastRay = now; askRay(false); }
    readRay();

    // Where the player goes this frame: the keys win over a click's goal.
    let wantYaw = keysYaw(keys, camYaw), walk = wantYaw != null, wantPitch = 20;
    if (walk) goal = null;
    else if (goal) {
      const c = goal.work ? goal.block.map((v) => v + 0.5) : goal.point;
      const dist = Math.hypot(c[0] - s.pos[0], c[2] - s.pos[2]);
      wantYaw = yawTo(s.pos, c);
      const near = goal.work ? 2.6 : 0.6;
      if (dist > near && now - goal.since < 15000) walk = true;
      else if (goal.work) {
        wantPitch = pitchTo([s.pos[0], s.pos[1] + 1.62, s.pos[2]], c);
        const aimed = Math.abs(turn(wantYaw, s.yaw)) < 6 && Math.abs(wantPitch - s.pitch) < 6;
        if (aimed && !goal.clicked) { goal.clicked = true; glue.horizon_touch_key(3, true); setTimeout(() => glue.horizon_touch_key(3, false), 700); setTimeout(() => { goal = null; }, 900); }
      } else goal = null;
    }
    if (wantYaw != null) {
      const dy = Math.max(-25, Math.min(25, turn(wantYaw, s.yaw))), dp = Math.max(-12, Math.min(12, wantPitch - s.pitch));
      if (Math.abs(dy) > 0.3 || Math.abs(dp) > 0.3) glue.horizon_touch_look(dy, dp);
      glue.horizon_touch_move(0, walk && Math.abs(turn(wantYaw, s.yaw)) < 50 ? 1 : 0);
    } else glue.horizon_touch_move(0, 0);
  }

  const KEY = { KeyW: "w", KeyA: "a", KeyS: "s", KeyD: "d", ArrowUp: "w", ArrowLeft: "a", ArrowDown: "s", ArrowRight: "d" };
  function onKey(e) {
    if (!on || menuOpen() || /^(INPUT|TEXTAREA)$/.test(e.target?.tagName || "")) return;
    const down = e.type === "keydown";
    if (KEY[e.code]) { keys[KEY[e.code]] = down; e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (!down) return;
    if (e.code === "KeyQ") { yawGoal -= 90; e.preventDefault(); e.stopImmediatePropagation(); }
    else if (e.code === "KeyE") { yawGoal += 90; e.preventDefault(); e.stopImmediatePropagation(); }
    else if (e.code === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); set(false); }
  }
  function onMove(e) { pointer.x = e.clientX; pointer.y = e.clientY; pointer.seen = true; }
  function onDown(e) {
    dbg.downs++; dbg.last = `${e.target?.tagName}#${e.target?.id}.${e.target?.className} b${e.button} ${e.pointerType}`;
    if (!on || menuOpen() || e.target?.closest?.(".gw, button, a, input")) return;
    if (e.button !== 0 && e.pointerType === "mouse") return;
    onMove(e);
    e.preventDefault(); e.stopImmediatePropagation();
    dbg.taken++;
    askRay(true);
  }
  function onWheel(e) { if (!on) return; zoom = Math.max(ZOOM.min, Math.min(ZOOM.max, zoom + Math.sign(e.deltaY) * 2)); e.preventDefault(); e.stopImmediatePropagation(); }
  function keepFree() { if (on && document.pointerLockElement) { try { document.exitPointerLock(); } catch {} } }

  function set(want) {
    if (want === on) return;
    if (want && !supported(glue)) { say("§cThe top view needs a newer game build. Reload the page and try again."); return; }
    on = want;
    const opts = { capture: true, passive: false };
    if (on) {
      globalThis.__gatherTopView = true;
      globalThis.horizonPointerFree = true;   // the engine leaves the pointer and the canvas clicks to the page
      globalThis.horizonOverlayOpen = true;   // the page owns keys and pointer: the game takes neither (no pause on Esc, no double walk)
      glue.horizon_touch_active(true);
      try { document.exitPointerLock?.(); } catch {}
      for (const t of ["keydown", "keyup"]) addEventListener(t, onKey, true);
      addEventListener("pointermove", onMove, true);
      addEventListener("pointerdown", onDown, opts);
      addEventListener("wheel", onWheel, opts);
      document.addEventListener("pointerlockchange", keepFree);
      tip = document.createElement("div");
      tip.className = "gw gw-panel";
      tip.style.cssText = "position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:45;padding:8px 12px;font-size:8px;line-height:1.7;color:#ffe9a8;text-align:center;pointer-events:auto";
      tip.innerHTML = touch ? `TOP VIEW (trial) &nbsp; tap a tree, a rock or the ground &nbsp; <button type="button" style="font:inherit;color:#fff;background:#7a2a20;border:2px solid #000;padding:4px 6px">Leave</button>`
        : `TOP VIEW (trial) &nbsp; click a tree, a rock or the ground &nbsp;|&nbsp; wheel: zoom &nbsp; Q/E: turn &nbsp; Esc: leave`;
      tip.querySelector("button")?.addEventListener("click", () => set(false));
      document.body.append(tip);
      raf = requestAnimationFrame(frame);
    } else {
      cancelAnimationFrame(raf);
      delete globalThis.__gatherTopView;
      delete globalThis.horizonPointerFree;
      setTimeout(() => { if (!on && !menuOpen()) globalThis.horizonOverlayOpen = undefined; }, 250);
      for (const t of ["keydown", "keyup"]) removeEventListener(t, onKey, true);
      removeEventListener("pointermove", onMove, true);
      removeEventListener("pointerdown", onDown, opts);
      removeEventListener("wheel", onWheel, opts);
      document.removeEventListener("pointerlockchange", keepFree);
      tip?.remove(); tip = null; goal = null; hover = null;
      for (const k of Object.keys(keys)) keys[k] = false;
      document.documentElement.style.cursor = "";
      try { glue.horizon_touch_move(0, 0); glue.horizon_client_blocks?.(JSON.stringify({ id: "gw-hover", clear: true })); glue.horizon_stage(JSON.stringify({ on: false })); } catch {}
      if (!touch) { glue.horizon_touch_active(false); try { (document.querySelector("body > canvas") || document.querySelector("canvas"))?.requestPointerLock?.(); } catch {} }
    }
  }

  // /gather view (and /topview): the page takes it, the server never sees it.
  const before = globalThis.horizonCommand;
  globalThis.horizonCommand = (command) => {
    const c = String(command || "").trim().toLowerCase();
    if (c === "gather view" || c === "topview" || c === "gather topview") {
      if (!on && gather && !gather.inZone()) { say("§eThe top view works inside MineX Gather. Type §f/gather§e first."); return true; }
      set(!on);
      return true;
    }
    return typeof before === "function" ? before(command) : false;
  };
  window.__gatherTopViewState = () => ({ on, camYaw, zoom, goal, hover: hover?.name ?? null, dbg });
  return { set, isOn: () => on };
}
