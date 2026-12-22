// MineX Gather on the SMP (docs/features/gather.md "On the SMP"): inside the gather zone the view turns to third person
// on its own, for a 2D clicker feel; it is a default, not a rule (F5 changes it at once and the page leaves it so until
// the player leaves the zone). Leaving the zone gives first person back, unless the player changed the view meanwhile.
// Needs the engine's horizon_set_perspective / horizon_perspective (branch ai/gather-engine); an older engine: nothing.
// The zone is found from the camera's position (horizon_camera), against the zones below (the plugin's config).

/** The gather zones: centre x, z and half side (MineXGather's center and Layout.HALF). Dev SMP; the test bed. */
export const ZONES = [{ x: 2304, z: -2816, half: 48 }, { x: 3800, z: 3000, half: 48 }];

/** Whether a camera position is in a zone: inside the fence to enter, 6 blocks past it to leave (a third-person
 *  camera sits up to 4 behind the player, so the edge never flickers). */
export function inZone([x, y, z], wasInside, zones = ZONES) {
  const m = wasInside ? 6 : -1;
  return zones.some((q) => Math.abs(x - q.x) <= q.half + m && Math.abs(z - q.z) <= q.half + m && y > 30 && y < 220);
}

/** One step: the state ({inside, auto}) and the view now (0 first, 1 behind, 2 in front) -> the new state and the view
 *  to ask for (or null). auto: the page turned the view on entering and the player has not changed it since. */
export function step(state, inside, view) {
  if (inside && !state.inside) return view === 0 ? { state: { inside, auto: true }, set: 1 } : { state: { inside, auto: false }, set: null };
  if (!inside && state.inside) return { state: { inside, auto: false }, set: state.auto && view === 1 ? 0 : null };
  if (inside && state.auto && view !== 1) return { state: { inside, auto: false }, set: null };
  return { state, set: null };
}

/** Watches the camera every `every` ms. Returns a stop function. */
export function start({ glue, every = 500, zones = ZONES }) {
  if (typeof glue?.horizon_set_perspective !== "function" || typeof glue?.horizon_perspective !== "function") return () => {};
  let state = { inside: false, auto: false };
  const t = setInterval(() => {
    try {
      const cam = glue.horizon_camera?.();
      if (!cam || cam.length < 3) return;
      const r = step(state, inZone(cam, state.inside, zones), glue.horizon_perspective());
      state = r.state;
      if (r.set != null) glue.horizon_set_perspective(r.set);
    } catch {}
  }, every);
  return () => clearInterval(t);
}
