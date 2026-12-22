// Horizon's built-in extras, switched on by the page (owner, 2026-11-25: the DreamWorld video's quality-of-life mods,
// "use the existing mods"). The engine already has them, off by default (engine docs/extras.md), in
// horizon-extras.txt beside options.txt. Switched on here: only
//   dynamicLights  a torch or lantern in the hand lights the blocks around (Fabulously Optimized's LambDynamicLights)
// which is a picture and nothing else. NOT switched on, on purpose: mouseTweaks (Mouse Tweaks' wheel and drags) and
// sort (a sort button on containers). Both work by sending ordinary slot clicks, and on the SMP a server menu (a
// shop, a crate, the auction) is a container too: a wheel turned over a shop's item would be a click on it. They stay
// the player's own choice (Options > Horizon Settings > Extras).
// Set only while the player's own file does not name it: the game writes that file when the player changes an extra,
// so a player who turns it off keeps that choice, and a browser that never changed anything gets it again at every
// start (the game keeps no file of its own until then). Phones keep their frames. ?extras=off leaves the file alone.
import { mergeOptions, readSavedFile } from "./game-options.js";
export const EXTRAS_FILE = "horizon-extras.txt";
export const EXTRAS_ON = { dynamicLights: "true" };

/** What to set this start: the extras the player's own file (its text, or null) does not name yet. */
export function extrasToSet({ touch = false, saved = null, search = "" } = {}) {
  if (touch || new URLSearchParams(search || "").get("extras") === "off") return {};
  const named = new Set(String(saved || "").split("\n").map((l) => l.slice(0, Math.max(0, l.indexOf(":")))));
  return Object.fromEntries(Object.entries(EXTRAS_ON).filter(([k]) => !named.has(k)));
}

/** The horizon-extras.txt to install now ({ path, data }), or null when nothing changes. */
export async function gameExtrasFile({ touch = false, search = globalThis.location?.search || "", read = () => readSavedFile(EXTRAS_FILE) } = {}) {
  const saved = await read(), set = extrasToSet({ touch, saved, search });
  if (!Object.keys(set).length) return null;
  return { path: "/" + EXTRAS_FILE, data: new TextEncoder().encode(mergeOptions(saved, set)) };
}
