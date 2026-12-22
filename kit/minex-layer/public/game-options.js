// The game's options.txt, set by the page before the game starts, MERGED into the player's own (main.js has already
// put the saved one back from the browser's storage): the player's settings are kept, only these keys change.
// - Phones (owner, 2026-11-14): field of view 100 by default ("the phone looks zoomed in"; vanilla's 70 on a small
//   screen shows little). Set once per device (PHONE_FOV_KEY); a player who changes it later keeps their choice.
// - Full Lumina draws its own clouds: vanilla's would clip through them (renderClouds "false", every start).
// - 3D held items (items3d.js, opt-in): resourcePacks gets the pack on top of the player's local packs, or loses it
//   again when the switch is off; only read when the page passes items3d (true or false).
// Before this, the full tier wrote an options.txt holding only renderClouds, which reset every other setting.
export const PHONE_FOV = 100;
export const PHONE_FOV_KEY = "minex-horizon-phone-fov-v1";

/** The value options.txt stores for a field of view in degrees (vanilla: (fov - 70) / 40; 100 -> 0.75). */
export function fovValue(deg) { return String((deg - 70) / 40); }

/** `text` with these keys set (replaced in place, or added at the end); every other line kept as it was. */
export function mergeOptions(text, set) {
  const lines = String(text || "").split("\n").filter((l, i, a) => l !== "" || i < a.length - 1);
  const left = new Map(Object.entries(set));
  const out = lines.map((l) => {
    const k = l.slice(0, l.indexOf(":"));
    if (l.indexOf(":") > 0 && left.has(k)) { const v = left.get(k); left.delete(k); return `${k}:${v}`; }
    return l;
  });
  for (const [k, v] of left) out.push(`${k}:${v}`);
  return out.filter((l) => l !== "").join("\n") + "\n";
}

/** What to set this start: { set, fovNow } (fovNow: the phone's field of view is set now, remember it). */
export function optionsToSet({ phone = false, clouds = false, fovDone = false } = {}) {
  const set = {};
  if (clouds) set.renderClouds = '"false"';
  const fovNow = phone && !fovDone;
  if (fovNow) set.fov = fovValue(PHONE_FOV);
  return { set, fovNow };
}

/** One of the player's saved game files (main.js keeps them in OPFS "horizon", else IndexedDB "horizon"), or null. */
export async function readSavedFile(name) {
  try {
    const root = await (await navigator.storage.getDirectory()).getDirectoryHandle("horizon");
    return await (await (await root.getFileHandle(name)).getFile()).text();
  } catch {}
  try {
    const db = await new Promise((res, rej) => { const r = indexedDB.open("horizon", 1); r.onupgradeneeded = () => r.result.createObjectStore("files"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const rec = await new Promise((res, rej) => { const r = db.transaction("files").objectStore("files").get("/" + name); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    db.close();
    return rec?.data ? new TextDecoder().decode(rec.data) : null;
  } catch { return null; }
}
/** The player's saved options.txt. */
export const readSavedOptions = () => readSavedFile("options.txt");

/** The options.txt to install now ({ path, data }), or null when nothing changes. Community copies: field of view and
 *  clouds only (MineX's own site also lists its extra resource packs here). */
export async function gameOptionsFile({ phone, clouds, storage = globalThis.localStorage, read = readSavedOptions } = {}) {
  let fovDone = false; try { fovDone = storage?.getItem(PHONE_FOV_KEY) === "1"; } catch {}
  const { set, fovNow } = optionsToSet({ phone, clouds, fovDone });
  if (!Object.keys(set).length) return null;
  const text = mergeOptions(await read(), set);
  if (fovNow) try { storage?.setItem(PHONE_FOV_KEY, "1"); } catch {}
  return { path: "/options.txt", data: new TextEncoder().encode(text) };
}
