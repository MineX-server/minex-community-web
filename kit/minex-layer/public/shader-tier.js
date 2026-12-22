// Which shader pack this device runs (Horizon's own WGSL packs, shell/shaders/): pure, so tests pass the facts in;
// london.js installs the picked pack before the game starts (horizonBeforeStart).
//
//   full  Lumina 0.6.0 (cosmo-jar, GPL-3.0): sky, natural surfaces and animated water, fog + god rays, grade.
//   lite  the same pack with its two heaviest effects off by default (volumetric clouds, god rays).
//   off   vanilla look.
//
// iPhones/iPads get none: iOS already kills London's tab for memory (device-profile.js). A software adapter (no GPU)
// gets none. Phones, tablets and small machines (<= 4 threads or <= 4 GB) get lite. ?shaders=off|lite|full wins and
// is remembered on the device (localStorage), so a player can turn them off and keep it off.

export const PACKS = { full: "lumina.hshader", lite: "lumina-lite.hshader" };
const TIERS = new Set(["off", "lite", "full"]);
// On by default since 2026-11-03 (owner tried full on his PC: "works quite well"): every device gets its automatic tier
// below. false = opt-in only (?shaders=).
export const AUTO_DEFAULT = true;

export function shaderTier({ param = null, saved = null, ios = false, iosTier = null, touch = false, cores = 4, memoryGB = null, software = false, auto = AUTO_DEFAULT } = {}) {
  if (TIERS.has(param)) return { tier: param, why: "asked (?shaders=)" };
  if (TIERS.has(saved)) return { tier: saved, why: "this device's choice" };
  if (!auto) return { tier: "off", why: "opt-in (?shaders=lite or full)" };
  // iPhone / iPad: off, unless the server's switch names a tier (device-profile.js iphoneFlags; shaders need
  // webkit-pipeline-constants.js there, and the tab has about 2 GB).
  if (ios) return TIERS.has(iosTier) && iosTier !== "off" ? { tier: iosTier, why: "iPhone/iPad (server switch)" } : { tier: "off", why: "iPhone/iPad memory" };
  if (software) return { tier: "off", why: "no GPU (software rendering)" };
  if (touch) return { tier: "lite", why: "phone or tablet" };
  if ((cores || 4) <= 4 || (memoryGB !== null && memoryGB <= 4)) return { tier: "lite", why: "small machine" };
  return { tier: "full", why: "default" };
}

// The tier the server's switch gives an iPhone / iPad, with one safety: a tab iOS killed for memory (london-diag.js
// previousLoadDied) plays without shaders on that device from then on (remembered), whatever the switch says. An
// iPhone has about 2 GB per tab and shaders take more of it.
export const IOS_SHADERS_OFF_KEY = "minex-horizon-ios-shaders-off-v1";
export function iosShaderTier(flag, died, storage = globalThis.localStorage) {
  try {
    if (died) storage?.setItem(IOS_SHADERS_OFF_KEY, "1");
    if (storage?.getItem(IOS_SHADERS_OFF_KEY) === "1") return null;
  } catch {}
  return typeof flag === "string" ? flag : null;
}

// The files the game reads at start: the pack in shaderpacks/ and horizon-graphics.txt picking it. extraLines: more
// horizon-graphics.txt lines (debug-switches.js: ?fps=1, ?workers=N), in the same file.
export function shaderFiles(tier, packBytes, extraLines = []) {
  const pack = PACKS[tier];
  if (!pack || !packBytes) return [];
  return [
    { dir: "/shaderpacks" },
    { path: `/shaderpacks/${pack}`, data: packBytes },
    graphicsFile([`pickedShaderPack:${pack}`, ...extraLines]),
    // Full Lumina draws its own volumetric clouds: vanilla's would clip through them (the pack's README).
    ...(tier === "full" ? [{ path: "/options.txt", data: new TextEncoder().encode('renderClouds:"false"\n') }] : []),
  ];
}

// horizon-graphics.txt with exactly these lines (the game reads it once at start).
export function graphicsFile(lines) {
  return { path: "/horizon-graphics.txt", data: new TextEncoder().encode(lines.map((l) => l + "\n").join("")) };
}
