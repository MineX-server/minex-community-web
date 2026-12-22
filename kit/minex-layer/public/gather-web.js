// MineX Gather's corner panel for web players, from MineX's own page (MineXonRust shell/gather-web.js, 2026-12-16),
// changed for community copies (kit/minex-layer/README.md): the market's USD choice opens MineX Scan only (no local
// test address), no Item Manager (the wallet's screen), no diagnostics sent, player heads through MineX's entrance,
// Toly's topics as chat (no films).
// MineX Gather for web players on the SMP (docs/features/gather-web.md). Only the Rust web client runs this page, so
// the zone gets what a Minecraft launcher cannot show:
//  - the resources in the top-left corner (an RTS-style panel: icon, amount rolling up, a bump and a flying "+N" on
//    every gain), with the bag's fill and the current quest under them;
//  - the player's portrait bottom left (the skin's face, name, health and food bars, money, weekly rank);
//  - the kit's tools as buttons (a click or tap takes the tool: horizon_select_slot);
//  - a "+N" that rises from the block just taken, with sparkles and a soft sound;
//  - the zone's sounds (shell/gather-sfx.js): digging, breaking, steps, eating, fishing, fights, the market...;
//  - Toly's menu and his voiced films (shell/gather-films.js) in place of the chest menu and chat lines;
//  - the trial top view (/gather view, shell/gather-topview.js).
// The managed bag uses complete snapshots from MineXGather over minex:gather. The ordinary Gather HUD reads
// inventory amounts from horizon_player_state. The same channel also carries money, quest, rank and gain effects. An engine without those hooks: this module does nothing and the zone plays as before.
import { pixelIcon, shortNumber, bar, TOOLS, toolSvg } from "./gather-hud.js";
import { createSfx, stepsFor } from "./gather-sfx.js";

export const CHANNEL = "minex:gather";

// A game packet can select a view, never a destination, address, order or amount. Community copies: the only
// destination is MineX Scan, MineX's own site, where the player reviews and confirms in a new tab that this page
// cannot reach (no opener, no referrer). This page never sees a wallet, an amount or a payment.
export const SCAN_ORIGIN = "https://scan.minex.gg";
export function marketLink(message) {
  const { intent, network } = message ?? {};
  if (!["sell", "buy"].includes(intent) || !["devnet", "mainnet-beta"].includes(network)) return null;
  return SCAN_ORIGIN + "/gather?view=market&action=" + intent + "&test=" + (network === "mainnet-beta" ? "0" : "1");
}

// Only the intent comes from the server. Both commands and all destinations stay local.
export function marketOptions(message, hostname) {
  const href = marketLink(message, hostname);
  if (!href) return null;
  const selling = message.intent === "sell", choose = message.choose === true;
  return {
    href,
    title: choose ? (selling ? "Sell items" : "Buy items") : (selling ? "Sell a Gather lot" : "Buy a Gather lot"),
    coins: choose ? (selling ? "/gather coins sell" : "/gather coins buy") : null,
    primary: selling ? "Sell items for SMP coins" : "Buy items with SMP coins",
    other: selling ? "Sell to other players for USD" : "Buy from other players with USD",
    testOnly: message.network !== "mainnet-beta",
  };
}

// ---- pure helpers (tests/gather-web.test.mjs) -------------------------------------------------------------------------

/** The panel's rows: key, label, the item ids that count (without "minecraft:"; a trailing * is a prefix). */
export const ROWS = [
  ["wood", "Wood", ["*_log", "*_wood"]],
  ["stone", "Stone", ["cobblestone", "stone"]],
  ["coal", "Coal", ["coal", "charcoal"]],
  ["crops", "Crops", ["wheat", "carrot", "potato"]],
  ["fish", "Fish", ["cod", "salmon"]],
  ["food", "Cooked food", ["bread", "cooked_*", "baked_potato"]],
];

function matches(pattern, id) {
  if (pattern.startsWith("*")) return id.endsWith(pattern.slice(1));
  if (pattern.endsWith("*")) return id.startsWith(pattern.slice(0, -1));
  return id === pattern;
}

/** {wood, stone, ...} from horizon_player_state().items ({"minecraft:oak_log": 37, ...}). */
export function totals(items = {}) {
  const out = Object.fromEntries(ROWS.map(([k]) => [k, 0]));
  for (const [full, n] of Object.entries(items)) {
    const id = full.replace(/^minecraft:/, "");
    if (/^stripped_/.test(id)) continue;
    const row = ROWS.find(([, , pats]) => pats.some((p) => matches(p, id)));
    if (row) out[row[0]] += Math.max(0, +n || 0);
  }
  return out;
}

/** A complete managed bag snapshot. A replay or an older response cannot add to its counts. */
export function updateManagedBag(previous, message) {
  const { items, revision, used, capacity } = message;
  if (message.source !== "magicblock" || !Number.isSafeInteger(revision) || revision < 0
    || previous && revision <= previous.revision
    || !Number.isSafeInteger(used) || used < 0 || !Number.isSafeInteger(capacity) || capacity < 1
    || used > capacity || !items || typeof items !== "object" || Array.isArray(items)) return previous;
  const entries = Object.entries(items);
  if (!entries.every(([id, n]) => /^[A-Z][A-Z0-9_]*$/.test(id) && Number.isSafeInteger(n) && n >= 0)) return previous;
  return { revision, used, capacity, counts: totals(Object.fromEntries(entries.map(([id, n]) => [id.toLowerCase(), n]))) };
}

/** One step of the counter's roll-up (the RTS feel): a tenth of what is left, at least 1; a loss shows at once. */
export function rollStep(shown, target) {
  if (target <= shown) return target;
  const left = target - shown;
  return shown + (left > 10 ? Math.round(left / 10) : 1);
}

/** SMP balance beside the coin icon. Keep the unit clear even in the compact HUD. */
export function money(n) {
  n = Number.isFinite(+n) ? Math.max(0, +n) : 0;
  if (n >= 1e9) return Math.floor(n / 1e8) / 10 + "B SMP";
  if (n >= 1e6) return Math.floor(n / 1e5) / 10 + "M SMP";
  if (n >= 1e4) return Math.floor(n / 100) / 10 + "K SMP";
  return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " SMP";
}

/** The plugin's messages out of horizon_take_payloads()'s JSON: only our channel, only objects with a "t". */
export function messages(json) {
  let list;
  try { list = JSON.parse(json); } catch { return []; }
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const p of list) {
    if (p?.channel !== CHANNEL || typeof p.text !== "string") continue;
    try { const m = JSON.parse(p.text); if (m && typeof m.t === "string") out.push(m); } catch {}
  }
  return out;
}

/** The plugin's item name (OAK_LOG, COOKED_COD) -> the panel's row key, or null. */
export function rowOf(item) {
  const id = String(item || "").toLowerCase();
  return ROWS.find(([, , pats]) => pats.some((p) => matches(p, id)))?.[0] ?? null;
}

/** Whether this visit came through the gather links (gather.minex.gg, farm.minex.gg: ?via=gather|farm, or ?go=gather). */
export function gatherLink(search) {
  const q = new URLSearchParams(search);
  return /^(gather|farm)$/.test(q.get("via") || "") || q.get("go") === "gather";
}

// ---- icons ------------------------------------------------------------------------------------------------------------
const ICONS = {
  wood: [["................", "...aaaaaaaaaa...", "..abbbbbbbbbba..", "..abccccccccba..", "..abcddddddcba..", "..abcdeeeedcba..", "..abcdeffedcba..",
    "..abcdeeeedcba..", "..abcddddddcba..", "..abccccccccba..", "..abbbbbbbbbba..", "..agghgghgghga..", "..ahgghgghggha..", "..agghgghgghga..", "...aaaaaaaaaa...", "................"],
  { a: "#2b1d0e", b: "#6b4a26", c: "#b8945f", d: "#9c7a48", e: "#c9a66b", f: "#7a5a32", g: "#5a3f1f", h: "#3e2a14" }],
  stone: [["................", "..aaaaaaaaaaaa..", ".abbbcbbbccbbba.", ".abccddbbbdcbba.", ".abbdddcbbbbcca.", ".acbbbbccbddbba.", ".abbcbbdddbbcba.",
    ".addbbcbbbbcbba.", ".abbbbddcbbbdda.", ".acbccbbbdbbbba.", ".abbbbbccbbccba.", ".abddbbbbddbbba.", ".abbbccbbbbbcda.", ".acbbbbddcbbbba.", "..aaaaaaaaaaaa..", "................"],
  { a: "#2e2e2e", b: "#8a8a8a", c: "#a9a9a9", d: "#686868" }],
  coal: [["................", "................", "......aaaa......", "....aabbbbaa....", "...abbccbbbba...", "..abbcddcbbbba..", "..abbbccbbbcba..",
    ".abbbbbbbbcdcba.", ".abcdcbbbbbcbba.", ".abbcbbbccbbbba.", "..abbbbcddcbba..", "..abbbbbccbbba..", "...aabbbbbbaa...", ".....aaaaaa.....", "................", "................"],
  { a: "#0b0b0b", b: "#232323", c: "#3d3d3d", d: "#6a6a6a" }],
  crops: [["................", "......a..a......", ".....aba.aba....", ".....abaaaba....", "....abcbabcba...", "....abcbabcba...", ".....abaaaba....", "....abcbabcba...",
    "....abcbabcba...", ".....aba.aba....", "......ad.da.....", ".......dd.......", ".......dd.......", "......dddd......", "................", "................"],
  { a: "#6b5200", b: "#e8c34a", c: "#fff0a0", d: "#7a9a2e" }],
  fish: [["................", "................", "................", ".....aaaaa......", "...aabbbbbaa..a.", "..abbcbbbbbbaaba", ".abdbbbbccbbbbba", ".abbbbbbbbbbbbba",
    "..abbccbbbbbaaba", "...aabbbbbaa..a.", ".....aaaaa......", "................", "................", "................", "................", "................"],
  { a: "#1d3a52", b: "#6fa8c9", c: "#b9dcef", d: "#0b0b0b" }],
  food: [["................", ".........aaa....", "........abbba...", ".......abccbba..", "......abcccccba.", ".....abccdcccba.", "....abcccccdcba.",
    "....abccdcccba..", "...aabcccccba...", "..aeeaabbbba....", ".aeffea.aaa.....", ".aeffea.........", "..aeea..........", "...aa...........", "................", "................"],
  { a: "#3b1a0c", b: "#8c3a1c", c: "#c0582b", d: "#e07a43", e: "#d9d2bf", f: "#fffbe8" }],
  coins: [["................", "......aaaa......", "....aabbbbaa....", "...abbccccbba...", "..abccbbbbccba..", "..abcbddddbcba..", ".abcbdbbbbdbcba.",
    ".abcbdbccbdbcba.", ".abcbdbccbdbcba.", ".abcbdbbbbdbcba.", "..abcbddddbcba..", "..abccbbbbccba..", "...abbccccbba...", "....aabbbbaa....", "......aaaa......", "................"],
  { a: "#5c3b00", b: "#d99a1c", c: "#ffd44a", d: "#a86d00" }],
};
export const icon = (k) => pixelIcon(...ICONS[k]);

// ---- the page part ----------------------------------------------------------------------------------------------------
function css() {
  if (document.getElementById("gw-css")) return;
  const st = document.createElement("style");
  st.id = "gw-css";
  st.textContent = `
@font-face{font-family:"Gather Pixel";src:url("${new URL("fight/font/PressStart2P.ttf", import.meta.url).href}") format("truetype");font-display:swap}
.gw{font-family:"Gather Pixel",ui-monospace,monospace;user-select:none;-webkit-user-select:none;image-rendering:pixelated}
.gw-panel{background:linear-gradient(#1c1611f2,#110d0af2);border:2px solid #000;outline:2px solid #7a6240;outline-offset:-4px;box-shadow:0 6px 18px #000a}
#gw-res{position:fixed;left:10px;top:10px;z-index:40;padding:7px;display:grid;gap:3px;opacity:0;transform:translateX(-16px);transition:opacity .35s,transform .35s;pointer-events:none}
#gw-res.on{opacity:1;transform:none}
#gw-res .r{display:grid;grid-template-columns:30px 82px;align-items:center;gap:6px;position:relative}
#gw-res .slot{width:30px;height:30px;padding:3px;box-sizing:border-box;background:#00000066;border:2px solid;border-color:#3b2f20 #a58a5c #a58a5c #3b2f20}
#gw-res .n{font-size:11px;line-height:1;color:#fff;text-shadow:2px 2px 0 #2a2a2a;text-align:right;padding-right:4px;white-space:nowrap;transform-origin:right center}
#gw-res .r.zero{opacity:.55}
#gw-res .r.bump .slot{animation:gw-pop .4s cubic-bezier(.2,1.6,.4,1)}
#gw-res .r.bump .n{animation:gw-num .5s ease-out}
@keyframes gw-pop{0%{transform:scale(1.5) rotate(-8deg);filter:brightness(1.8)}100%{transform:none;filter:none}}
@keyframes gw-num{0%{transform:scale(1.45);color:#a6ff8f}100%{transform:scale(1);color:#fff}}
#gw-res .bag{margin-top:4px;height:10px;background:#000;border:2px solid #3b2f20;position:relative}
#gw-res .bag i{position:absolute;inset:0 auto 0 0;background:linear-gradient(#8fd06f,#3e7a2c);transition:width .3s}
#gw-res .bag.full i{background:linear-gradient(#ff7b6b,#b3261a)}
#gw-res .bagt{font-size:7px;color:#cdbf9f;margin-top:3px;display:flex;justify-content:space-between}
#gw-res .full-msg{display:none;margin-top:4px;font-size:7px;line-height:1.5;color:#ffd0c8;max-width:118px;animation:gw-blink 1s steps(2) infinite}
#gw-res.full .full-msg{display:block}
@keyframes gw-blink{50%{opacity:.45}}
#gw-res .quest{margin-top:6px;padding-top:6px;border-top:2px solid #3b2f20;max-width:118px}
#gw-res .quest b{display:block;font-weight:400;font-size:7px;line-height:1.5;color:#ffe9a8}
#gw-res .quest .qb{margin-top:3px;height:8px;background:#000;border:2px solid #3b2f20;position:relative}
#gw-res .quest .qb i{position:absolute;inset:0 auto 0 0;background:linear-gradient(#ffd44a,#c98a12);transition:width .4s}
#gw-res .quest small{display:block;margin-top:3px;font-size:7px;color:#cdbf9f}
#gw-me{position:fixed;left:0;bottom:0;margin:4px;z-index:40;box-sizing:border-box;width:170px;height:58px;display:grid;grid-template-columns:44px 1fr;gap:5px;align-items:center;padding:4px 6px 4px 4px;border-width:1px;outline-width:1px;outline-offset:-2px;opacity:0;transform:translateY(8px);transition:opacity .35s,transform .35s;pointer-events:none;transform-origin:left bottom}
#gw-me.on{opacity:1;transform:none}
#gw-me>div:last-child{min-width:0;overflow:hidden;position:relative;z-index:1}
#gw-me .face{width:44px;height:48px;box-sizing:border-box;position:relative;background:radial-gradient(circle at 50% 35%,#5a4a30,#17110b 75%);border:1px solid;border-color:#3b2f20 #a58a5c #a58a5c #3b2f20;overflow:hidden}
#gw-me.live{background:none;overflow:hidden}
#gw-me .face.live{background:none;box-shadow:0 0 0 300px #15100cf2}
#gw-me .face canvas{width:100%;height:100%;image-rendering:pixelated;display:block}
#gw-me .face.live canvas{display:none}
#gw-me.hurt .face{animation:gw-hurt .35s}
@keyframes gw-hurt{0%{filter:brightness(2) sepia(1) hue-rotate(-50deg) saturate(6)}100%{filter:none}}
#gw-me .who{font-size:6px;line-height:7px;color:#ffe9a8;text-shadow:1px 1px 0 #3f2f10;margin-bottom:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#gw-me .bar{position:relative;height:8px;background:#151515;border:1px solid #000;margin-top:1.5px}
#gw-me .bar i{position:absolute;inset:0 auto 0 0;display:block;transition:width .3s,background-color .3s}
#gw-me .bar u{position:absolute;inset:0 auto 0 0;display:block;background:#ffffff55;transition:width 1s .4s}
#gw-me .fd i{background:linear-gradient(#f0b35a,#a8661c)}
#gw-me .bar b{position:absolute;inset:0;font-weight:400;font-size:5px;line-height:8px;color:#fff;text-align:center;text-shadow:.6px .6px 0 #000;white-space:nowrap}
#gw-me.hungry .fd{animation:gw-need .7s steps(2) infinite}
@keyframes gw-need{50%{box-shadow:0 0 0 1.5px #ffd44a}}
#gw-me .cash{margin-top:3px;font-size:6px;line-height:7px;color:#ffd44a;text-shadow:1px 1px 0 #4a3300;display:flex;align-items:center;gap:3px;white-space:nowrap}
#gw-me .cash span{display:inline-block;width:7px;height:7px;flex:none}
#gw-me .rank{margin-top:2px;font-size:5px;line-height:6px;color:#9fd8ff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#gw-need{position:fixed;left:50%;bottom:22%;z-index:42;transform:translate(-50%,14px);max-width:min(88vw,430px);padding:11px 14px;display:grid;grid-template-columns:38px 1fr;gap:11px;align-items:center;opacity:0;transition:opacity .35s,transform .35s;pointer-events:none}
#gw-need.on{opacity:1;transform:translate(-50%,0)}
#gw-need span{width:38px;height:38px;animation:gw-pulse .8s ease-in-out infinite alternate}
@keyframes gw-pulse{to{transform:scale(1.18)}}
#gw-need b{display:block;font-weight:400;font-size:11px;line-height:1.5;color:#ffd44a;text-shadow:2px 2px 0 #4a3300}
#gw-need small{display:block;margin-top:4px;font-size:8px;line-height:1.7;color:#f1e6cc}
#gw-need::after{content:"";position:absolute;left:-22px;bottom:-6px;border:9px solid transparent;border-right-color:#ffd44a;transform:rotate(-35deg);animation:gw-blink 1s steps(2) infinite}
html.touch-ui #gw-need::after{display:none}
#gw-tools{position:fixed;left:50%;bottom:74px;transform:translateX(-50%);z-index:40;display:none;gap:6px;padding:5px;pointer-events:auto}
html.touch-ui #gw-tools.on{display:flex}
#gw-tools button{position:relative;width:40px;height:40px;padding:4px;box-sizing:border-box;background:#00000066;border:2px solid;border-color:#3b2f20 #a58a5c #a58a5c #3b2f20;cursor:pointer;touch-action:manipulation}
#gw-tools button.on{background:#b9e8a866;border-color:#fff #2c6a20 #2c6a20 #fff;box-shadow:0 0 0 2px #7fd06f}
#gw-tools button em{position:absolute;right:-3px;bottom:-3px;font-style:normal;font-size:7px;color:#ffe9a8;background:#000c;border:1px solid #6b5536;padding:2px}
.gw-fly{position:fixed;z-index:41;pointer-events:none;display:flex;align-items:center;gap:4px;font-size:13px;color:#a6ff8f;text-shadow:2px 2px 0 #0b2a05;will-change:transform,opacity}
.gw-fly span{display:inline-block;width:22px;height:22px}
.gw-menu{position:fixed;inset:0;z-index:60;display:none;place-items:center;background:radial-gradient(#0008,#000c);pointer-events:auto}
.gw-menu.on{display:grid}
.gw-menu .box{padding:16px;max-width:min(92vw,560px)}
.gw-menu h2{margin:0 0 4px;font-weight:400;font-size:13px;color:#ffe9a8;text-shadow:2px 2px 0 #3f2f10}
.gw-menu p{margin:0 0 12px;font-size:8px;line-height:1.6;color:#cdbf9f}
#gw-market .box{width:min(92vw,494px)}
#gw-market h2{margin-bottom:12px}
#gw-market p:empty{display:none}
#gw-market .grid{grid-template-columns:minmax(0,1fr);gap:8px}
#gw-market .grid>*{display:grid;align-items:center;gap:12px;padding:12px;min-height:72px;text-align:left;box-sizing:border-box;cursor:pointer;border:2px solid;text-decoration:none}
#gw-market .grid button{grid-template-columns:40px minmax(0,1fr);background:#503917;border-color:#e5b24b #72531c #72531c #e5b24b;color:#ffdf78}
#gw-market a.gw-scan-link{display:block;min-height:46px;padding:8px 12px;background:#231e18;border:1px solid #64513c;color:#eae3d4}
#gw-market .grid>*:is(:hover,:focus-visible){filter:brightness(1.14);outline:2px solid currentColor;outline-offset:1px}
#gw-market .grid span{width:38px;height:38px}
#gw-market .grid b,#gw-market .grid small{display:block;font-weight:400;line-height:1.55}
#gw-market .grid b{font-size:11px}
#gw-market .grid small{font-size:8px;margin-top:4px;color:#f6ecd6}
#gw-market a.gw-scan-link b{font-size:9px}
#gw-market a.gw-scan-link small{font-size:7px;color:#d3c3aa}
#gw-market .x{min-height:42px}
@media(max-height:370px){#gw-market .box{padding:10px} #gw-market .grid>*{padding:8px 10px} #gw-market h2{margin-bottom:8px}}
.gw-menu .grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.gw-menu button{display:grid;grid-template-columns:34px 1fr;gap:8px;align-items:center;text-align:left;padding:9px;font:inherit;color:#fff;background:#2b2118;border:2px solid;border-color:#a58a5c #3b2f20 #3b2f20 #a58a5c;cursor:pointer;touch-action:manipulation}
.gw-menu button:hover,.gw-menu button:focus-visible{background:#3d3020;outline:2px solid #ffd44a}
.gw-menu button span{width:34px;height:34px}
.gw-menu button b{font-weight:400;font-size:9px;line-height:1.5;display:block}
.gw-menu button small{font-size:7px;color:#cdbf9f;line-height:1.5;display:block;margin-top:2px}
.gw-menu .x{margin-top:10px;display:block;width:100%;grid-template-columns:1fr;text-align:center;font-size:8px;background:#1a1410}
/* Phones: the portrait goes under the round buttons of the top row (camera, inventory, pause), never over them. */
html.touch-ui #gw-me{left:auto;right:env(safe-area-inset-right,0px);bottom:auto;top:calc((env(safe-area-inset-top,0px) + 62px) / var(--gwz,1))}
html.touch-ui #gw-tools{bottom:auto;top:10px;left:50%}
/* A price, fee or confirmation tooltip may extend to either edge of the game canvas.
   Keep counting in the background, then show the current total as soon as the screen closes. */
html.gw-screen #gw-res,html.gw-screen #gw-me{visibility:hidden;pointer-events:none}
html.touch-ui.gw-screen #gw-tools,html.touch-ui.gw-screen #gw-eat{display:none!important}
.gw-menu .box{box-sizing:border-box;max-height:calc(100vh - 12px);max-height:calc(100dvh - 12px);overflow:auto;overscroll-behavior:contain}
@media (max-width:760px),(max-height:500px){#gw-res{scale:.78;transform-origin:top left}}
@media (max-width:560px){.gw-menu .grid{grid-template-columns:1fr}}
@media (max-height:370px){#gw-res{scale:.64}}
@media (max-height:520px){
  html.touch-ui #gw-me{top:calc((env(safe-area-inset-top,0px) + 50px) / var(--gwz,1))}
  .gw-menu .box{padding:10px 12px}.gw-menu h2{font-size:11px}.gw-menu p{margin-bottom:8px;font-size:7px}
  .gw-menu .grid{gap:6px}.gw-menu button{padding:6px 8px;grid-template-columns:26px 1fr;min-height:44px}.gw-menu button span{width:26px;height:26px}
  .gw-menu button b{font-size:8px}.gw-menu .x{margin-top:8px;min-height:40px}}
/* EAT (phones): held while it is pressed, as the right mouse button is on a computer. Above the jump button. */
#gw-eat{position:fixed;z-index:41;right:calc(env(safe-area-inset-right,0px) + 14px);bottom:calc(env(safe-area-inset-bottom,0px) + 96px);width:72px;height:64px;display:none;
  flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:0;font:inherit;font-size:9px;color:#fff;background:#7a4a1ccc;border:2px solid #000;outline:2px solid #ffd44a;outline-offset:-4px;
  border-radius:10px;cursor:pointer;touch-action:none;-webkit-tap-highlight-color:transparent;pointer-events:auto;text-shadow:1px 1px 0 #000}
#gw-eat.on{display:flex}
#gw-eat{font-family:"Gather Pixel",ui-monospace,monospace}
#gw-eat span{width:26px;height:26px}
#gw-eat.down{background:#c9822ecc;transform:translateY(1px)}
@media (orientation:landscape) and (max-height:520px){#gw-eat{right:calc(env(safe-area-inset-right,0px) + 10px);bottom:calc(env(safe-area-inset-bottom,0px) + 76px);width:58px;height:54px;font-size:8px}#gw-eat span{width:22px;height:22px}}
@media (orientation:portrait){#gw-eat{bottom:auto;top:48%}}
/* The talk button (0.4.14): near an NPC, centred above the hotbar; it glows so the thumb finds it. */
#gw-talk{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 27%);z-index:43;transform:translateX(-50%);display:none;align-items:center;gap:10px;
  min-height:52px;min-width:150px;padding:8px 18px;box-sizing:border-box;font-family:"Gather Pixel",ui-monospace,monospace;font-size:11px;color:#fff;
  background:#1f6b2ad9;border:2px solid #000;outline:2px solid #ffd44a;outline-offset:-5px;border-radius:12px;cursor:pointer;
  touch-action:manipulation;-webkit-tap-highlight-color:transparent;pointer-events:auto;text-shadow:1px 1px 0 #000;animation:gw-glow 1.1s ease-in-out infinite alternate}
#gw-talk.on{display:flex}
#gw-talk em{font-style:normal;font-size:8px;padding:4px 6px;color:#2b1d00;background:#ffd44a;border-radius:4px;text-shadow:none}
#gw-talk.down{transform:translateX(-50%) translateY(1px);background:#2f9a3ce6}
@keyframes gw-glow{from{box-shadow:0 0 6px 2px #ffd44a66}to{box-shadow:0 0 22px 8px #ffe066cc}}
@media (prefers-reduced-motion:reduce){#gw-talk{animation:none;box-shadow:0 0 14px 5px #ffe066aa}}
@media (orientation:landscape) and (max-height:520px){#gw-talk{bottom:calc(env(safe-area-inset-bottom,0px) + 30%);min-height:46px;font-size:10px}}
html.gw-screen #gw-talk{display:none!important}
/* The market's typing box (a search, an amount): big, with quick choices, instead of the chat a phone has no key for. */
#gw-ask .box{width:min(92vw,420px)}
#gw-ask input{display:block;width:100%;box-sizing:border-box;margin:0 0 10px;padding:10px;font:inherit;font-size:16px;color:#fff;background:#0d0a08;border:2px solid;border-color:#3b2f20 #a58a5c #a58a5c #3b2f20;outline:none;border-radius:0}
#gw-ask input:focus{border-color:#ffd44a}
#gw-ask .chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}
#gw-ask .chips button,#gw-ask .row button{display:block;grid-template-columns:none;min-height:44px;min-width:56px;padding:6px 10px;text-align:center;font-size:9px}
#gw-ask .row{display:grid;grid-template-columns:1fr 1fr;gap:8px}
#gw-ask .row .x{margin-top:0}
#gw-ask .row .go{background:#2c6a20;border-color:#8fd06f #1b4012 #1b4012 #8fd06f}
@media (max-height:520px){#gw-ask .box{width:min(92vw,520px)}#gw-ask input{padding:7px;margin-bottom:6px}#gw-ask .chips{margin-bottom:6px}#gw-ask .chips button,#gw-ask .row button{min-height:40px}}
@media (prefers-reduced-motion:reduce){#gw-res .r.bump .slot,#gw-res .r.bump .n{animation:none}}
`;
  document.head.append(st);
}

// Steve's colours when the name has no Mojang skin.
const STEVE = ["aaaaaaaa", "aabbbbaa", "abbbbbba", "bbbbbbbb", "bcdbbdcb", "bbbeebbb", "bbeffebb", "bbbbbbbb"];
const STEVE_PAL = { a: "#2f1f0f", b: "#b78a6b", c: "#ffffff", d: "#4a3cbc", e: "#8c5a3c", f: "#6a3c2a" };
// The flat face: only where the engine cannot draw the player's own model (horizon_portrait).
async function drawFace(name, canvas) {
  const g = canvas.getContext("2d");
  STEVE.forEach((row, y) => [...row].forEach((c, x) => { g.fillStyle = STEVE_PAL[c]; g.fillRect(x, y, 1, 1); }));
  try {
    const proxy = (u) => fetch((globalThis.minexApi || "") + "/horizon/_profile?u=" + encodeURIComponent(u), { credentials: "omit" }).then((r) => (r.ok ? r.json() : null));
    const id = (await proxy(`https://api.mojang.com/users/profiles/minecraft/${encodeURIComponent(name)}`))?.id;
    if (!id) return;
    const prof = await proxy(`https://sessionserver.mojang.com/session/minecraft/profile/${id}`);
    const tex = prof?.properties?.find((p) => p.name === "textures")?.value;
    const url = tex && JSON.parse(atob(tex))?.textures?.SKIN?.url;
    if (!url || !/^https?:\/\/textures\.minecraft\.net\//.test(url)) return;
    const img = new Image(); img.crossOrigin = "anonymous"; img.src = url.replace(/^http:/, "https:");
    await img.decode();
    g.imageSmoothingEnabled = false; g.clearRect(0, 0, 8, 8); g.drawImage(img, 8, 8, 8, 8, 0, 0, 8, 8); g.drawImage(img, 40, 8, 8, 8, 0, 0, 8, 8);
  } catch {}
}

/** Things a hungry player can eat (the zone's own food first). */
export const FOOD = ["bread", "baked_potato", "cooked_cod", "cooked_salmon", "cooked_chicken", "cooked_beef", "cooked_porkchop", "cooked_mutton", "cooked_rabbit", "carrot", "apple", "potato", "beetroot", "melon_slice", "cookie", "pumpkin_pie", "golden_carrot", "sweet_berries", "dried_kelp", "cod", "salmon"];
/** Food points at or under which a player cannot run (vanilla: 6). */
export const HUNGRY_AT = 6;
/** The hunger hint's two lines for this inventory (the engine's item totals). */
export function hungerHint(items = {}, touch = false) {
  const have = FOOD.find((f) => (items["minecraft:" + f] || items[f] || 0) > 0);
  return have
    ? ["You are hungry: you cannot run!", `You have food (${have.replace(/_/g, " ")}). Hold it in your hand, then ${touch ? "hold the EAT button (above jump)" : "hold the RIGHT mouse button"} to eat.`]
    : ["You are hungry: you cannot run!", "Eat to walk fast again. Pick carrots or wheat at the farm, or buy food at the BUY stall."];
}

/** What the EAT button eats: the food list and the rest of vanilla's food. */
export const EDIBLE = new Set([...FOOD, "beef", "porkchop", "chicken", "mutton", "rabbit", "golden_apple", "enchanted_golden_apple", "mushroom_stew",
  "rabbit_stew", "beetroot_soup", "suspicious_stew", "honey_bottle", "glow_berries", "chorus_fruit", "tropical_fish"]);
/** Whether the EAT button shows: food in the hand and room to eat (a golden apple always). */
export function canEat(held, food) {
  const id = String(held || "").replace(/^minecraft:/, "");
  if (!EDIBLE.has(id)) return false;
  return /golden_apple|chorus_fruit/.test(id) || (+food || 0) < 20;
}
/** The typing box's quick choices: amounts up to what is on sale (and all of it), or common searches. */
export function askChoices(kind, max = 0) {
  if (kind === "amount") {
    const m = Math.max(0, Math.floor(+max || 0));
    const out = [1, 8, 16, 32, 64, 128, 256].filter((n) => n < m);
    if (m > 0) out.push(m);
    return out.map(String);
  }
  return ["log", "stone", "coal", "iron", "diamond", "wheat", "bread", "fish"];
}
/** Whether horizon_screen()'s JSON says a game screen (a chest, the inventory, the pause menu...) is open. */
export function screenOpen(json) {
  try { const k = JSON.parse(json || "{}").kind; return !!k && k !== "none"; } catch { return false; }
}

// A soft two-note "pick" (no file to download): higher with each gain in a row.
function makeSound() {
  let ctx = null, combo = 0, last = 0;
  return () => {
    try {
      ctx ??= new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === "suspended") ctx.resume();
      const now = performance.now();
      combo = now - last < 1500 ? Math.min(combo + 1, 8) : 0; last = now;
      const t = ctx.currentTime, base = 660 * 2 ** (combo / 12);
      for (const [f, at] of [[base, 0], [base * 1.5, 0.07]]) {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = "triangle"; o.frequency.value = f;
        g.gain.setValueAtTime(0, t + at); g.gain.linearRampToValueAtTime(0.07, t + at + 0.01); g.gain.exponentialRampToValueAtTime(0.0008, t + at + 0.16);
        o.connect(g).connect(ctx.destination); o.start(t + at); o.stop(t + at + 0.18);
      }
    } catch {}
  };
}

/** Whether the engine has the hooks this module needs. */
export function supported(glue) {
  return ["horizon_player_state", "horizon_listen", "horizon_take_payloads"].every((f) => typeof glue?.[f] === "function");
}

/** start({glue, touch, name}): listens to the plugin, draws the HUD while the player is in the zone. */
export function start({ glue, touch = false, name = "", search = location.search } = {}) {
  if (!supported(glue)) return null;
  css();
  if (touch) document.documentElement.classList.add("touch-ui");
  glue.horizon_listen([CHANNEL]);

  const res = document.createElement("div");
  res.id = "gw-res"; res.className = "gw gw-panel";
  res.innerHTML = ROWS.map(([k, label]) => `<div class="r zero" data-row="${k}" title="${label}"><span class="slot">${icon(k)}</span><span class="n">0</span></div>`).join("") +
    `<div class="bag"><i style="width:0"></i></div><div class="bagt"><span>BAG</span><span class="bagn">0/36</span></div>
     <div class="full-msg">BAG FULL! Sell at the green stall</div>
     <div class="quest" hidden><b></b><div class="qb"><i style="width:0"></i></div><small></small></div>`;
  const me = document.createElement("div");
  me.id = "gw-me"; me.className = "gw gw-panel";
  me.innerHTML = `<div class="face"><canvas width="8" height="8"></canvas></div><div>
    <div class="who"></div>
    <div class="bar hp"><u style="width:100%"></u><i style="width:100%"></i><b></b></div>
    <div class="bar fd"><i style="width:100%"></i><b></b></div>
    <div class="cash" title="SMP coins"><span>${icon("coins")}</span><em style="font-style:normal">— SMP</em></div><div class="rank"></div></div>`;
  const need = document.createElement("div");
  need.id = "gw-need"; need.className = "gw gw-panel";
  need.innerHTML = `<span>${icon("food")}</span><div><b></b><small></small></div>`;
  const tools = document.createElement("div");
  tools.id = "gw-tools"; tools.className = "gw gw-panel";
  const eat = document.createElement("button");
  eat.type = "button"; eat.id = "gw-eat"; eat.className = "gw"; eat.setAttribute("aria-label", "Eat (hold)");
  eat.innerHTML = `<span>${icon("food")}</span>EAT`;
  const talk = document.createElement("button");
  talk.type = "button"; talk.id = "gw-talk"; talk.className = "gw";
  talk.innerHTML = `<em></em><b style="font-weight:400"></b>`;
  document.body.append(res, me, tools, need, eat, talk);
  me.querySelector(".who").textContent = name;
  const live = typeof glue.horizon_portrait === "function" && !touch;   // the game draws the player's own model in the box
  const faceEl = me.querySelector(".face");
  faceEl.classList.toggle("live", live);
  me.classList.toggle("live", live);   // the panel's own background has a hole where the game draws the model
  if (!live && name) drawFace(name, faceEl.querySelector("canvas"));

  // Tools: the kit's hotbar slots (found by the held item names), a tap takes one.
  tools.innerHTML = TOOLS.map(([k, label], i) => `<button type="button" data-slot="${i}" aria-label="${label}">${toolSvg(k)}<em>${i + 1}</em></button>`).join("");
  tools.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-slot]");
    if (!b) return;
    e.preventDefault();
    glue.horizon_select_slot?.(+b.dataset.slot);
  });

  // EAT (phones): the game's use key held while the finger is on it (a tap on the view is only a click of use).
  let eatFinger = null;
  const eatKey = (down) => { try { glue.horizon_touch_key?.(4, down); } catch {} };
  eat.addEventListener("pointerdown", (e) => {
    e.preventDefault(); e.stopPropagation();
    if (eatFinger !== null) return;
    eatFinger = e.pointerId; try { eat.setPointerCapture(e.pointerId); } catch {}
    eat.classList.add("down"); eatKey(true);
  });
  const eatUp = (e) => { if (e && e.pointerId !== eatFinger) return; eatFinger = null; eat.classList.remove("down"); eatKey(false); };
  for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) eat.addEventListener(ev, eatUp);
  for (const ev of ["contextmenu", "selectstart"]) eat.addEventListener(ev, (e) => e.preventDefault());
  function showEat(on) {
    if (eat.classList.contains("on") === on) return;
    eat.classList.toggle("on", on);
    if (!on && eatFinger !== null) eatUp(null);
  }
  const asker = makeAsk({ glue, touch });

  // The talk button (0.4.14): the NPCs' places come from the plugin, the commands are the page's own (NPC_ACTIONS).
  let npcs = [], talkTo = null, talkedAt = 0;
  function showTalk(n) {
    if (n?.k === talkTo?.k && n?.x === talkTo?.x && n?.z === talkTo?.z) return;
    talkTo = n;
    const l = n && talkLabel(n.k, touch);
    talk.classList.toggle("on", !!l);
    if (!l) return;
    talk.querySelector("em").textContent = l.how;
    talk.querySelector("b").textContent = l.name;
    talk.setAttribute("aria-label", l.name);
  }
  function useTalk() {
    const l = talkTo && talkLabel(talkTo.k, touch);
    const now = performance.now();
    if (!l || now - talkedAt < 900) return;
    talkedAt = now;
    sfx.play("click");
    try { glue.horizon_send_chat(l.cmd); } catch {}
  }
  // the finger stays on the button: no look-around, no tap on the world behind it
  talk.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); talk.classList.add("down"); });
  for (const ev of ["pointerup", "pointercancel", "pointerleave"]) talk.addEventListener(ev, (e) => { e.stopPropagation(); talk.classList.remove("down"); });
  talk.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); useTalk(); });
  for (const ev of ["contextmenu", "selectstart"]) talk.addEventListener(ev, (e) => e.preventDefault());
  addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || e.repeat || !talkTo || !talk.classList.contains("on")) return;
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(t.tagName))) return;
    e.preventDefault(); useTalk();
  });

  const sound = makeSound();
  // the zone's sounds (0.3.11): the plugin says what happened, steps and hurts are seen here
  const sfx = createSfx();
  for (const ev of ["keydown", "pointerdown", "touchstart"]) addEventListener(ev, () => sfx.unlock(), { capture: true, passive: true });
  let lastPos = null, stepCarry = 0, pickupAt = 0, gainedAt = 0;
  function onSfx(m) {
    if (!(zone || cave) || typeof m.k !== "string") return;
    if (m.k === "dig") return sfx.dig(m.s);
    if (m.k === "digstop") return sfx.digStop();
    if (m.k === "break" || m.k === "deny") sfx.digStop();
    if (m.k === "pickup" && zone) { pickupAt = performance.now(); return; }   // played in tick() unless the panel's own "pick" did
    sfx.play(m.k, m.s);
  }
  const shown = Object.fromEntries(ROWS.map(([k]) => [k, 0]));
  const target = { ...shown };
  let primed = false, zone = false, cave = false, lastHealth = null, lastGainPos = null, lastGainAt = 0;
  let hungrySince = 0, needUntil = 0, needNext = 0, hintAt = 0;
  const texts = [];   // rising "+N" in the world: {id, text, pos, born}

  function rowEl(k) { return res.querySelector(`[data-row="${k}"]`); }
  function bump(k) { const r = rowEl(k); r.classList.remove("bump"); void r.offsetWidth; r.classList.add("bump"); }
  function fly(k, n) {
    const to = rowEl(k).querySelector(".slot").getBoundingClientRect();
    const el = document.createElement("div");
    el.className = "gw gw-fly";
    el.innerHTML = `<span>${icon(k)}</span>+${n}`;
    document.body.append(el);
    const x0 = innerWidth / 2 - 20, y0 = innerHeight / 2 - 30;
    const a = el.animate([
      { transform: `translate(${x0}px,${y0}px) scale(.6)`, opacity: 0 },
      { transform: `translate(${x0}px,${y0 - 34}px) scale(1.25)`, opacity: 1, offset: 0.25 },
      { transform: `translate(${x0}px,${y0 - 40}px) scale(1.1)`, opacity: 1, offset: 0.45 },
      { transform: `translate(${to.left}px,${to.top}px) scale(.7)`, opacity: 0.9 },
    ], { duration: 720, easing: "cubic-bezier(.5,0,.3,1)" });
    a.onfinish = a.oncancel = () => { el.remove(); bump(k); };
  }
  function worldPop(k, n, pos) {
    if (!pos || typeof glue.horizon_world_text !== "function") return;
    texts.push({ id: "gw" + Math.random().toString(36).slice(2, 8), text: `§a§l+${n}`, pos: [pos[0], pos[1] + 0.9, pos[2]], born: performance.now(), life: 1300, rise: 1.4, scale: 1.6 });
    if (texts.length > 8) texts.shift();
    try { glue.horizon_particles?.(JSON.stringify({ type: "happy_villager", pos: [pos[0], pos[1] + 0.5, pos[2]], count: 8, spread: [0.4, 0.4, 0.4], speed: 0.02 })); } catch {}
  }
  function drawTexts() {
    if (typeof glue.horizon_world_text !== "function") return;
    const now = performance.now();
    const had = texts.length;
    for (let i = texts.length - 1; i >= 0; i--) if (now - texts[i].born > texts[i].life) texts.splice(i, 1);
    if (!had) return;
    const list = texts.map((t) => { const a = (now - t.born) / t.life; return { id: t.id, text: t.text, pos: [t.pos[0], t.pos[1] + a * t.rise, t.pos[2]], billboard: "center", scale: t.scale * (1 - a * 0.25), opacity: a < 0.7 ? 1 : 1 - (a - 0.7) / 0.3, shadow: true, see_through: true, bright: true }; });
    try { glue.horizon_world_text(JSON.stringify({ texts: list })); } catch {}
  }

  let managedBag = false, bagSnapshot = null, requestedMenu = false;
  function onState(m) {
    const was = zone;
    zone = !!m.zone;
    const managed = zone && m.managedBag === true;
    if (!zone || !managed) bagSnapshot = null;
    if (managed !== managedBag) primed = false;
    managedBag = managed;
    if (!managed || m.marketMenu !== 1) {
      requestedMenu = false;
      if (market?.isOpen()) market.close(false);
    } else if (!requestedMenu) {
      // Once per visit. An old server never sees this command.
      try { glue.horizon_send_chat("/gather marketui 1"); requestedMenu = true; } catch {}
    }
    res.querySelector(".full-msg").textContent = managed ? "BAG FULL" : "BAG FULL! Sell at the green stall";
    cave = !zone && !!m.cave;           // 0.3.13: the Mob Cave (no panel there, but its sounds)
    if (cave) lastPos = null;
    for (const el of [res, me, tools]) el.classList.toggle("on", zone);
    if (!zone) showTalk(null);
    if (!zone && !cave) { showEat(false); document.documentElement.classList.remove("gw-screen"); }
    if (zone !== was) { fit(); if (!zone) { need.classList.remove("on"); me.classList.remove("hungry"); hungrySince = 0; } }
    if (zone && !was) primed = false;
    // The corner is the panel's in the zone: the SMP realm's two help lines step aside and come back outside.
    if (zone !== was && !touch) { try { window.__londonHud?.("help", zone ? [] : ["/london  back to London", "F5  camera    F11  fullscreen"]); } catch {} }
    if (!zone) return;
    me.querySelector(".cash em").textContent = m.money == null ? "— SMP" : money(m.money);
    me.querySelector(".rank").textContent = rankLine(m.rank, m.points);
    const q = res.querySelector(".quest");
    q.hidden = !m.quest;
    if (m.quest) {
      q.querySelector("b").textContent = `QUEST ${m.quest.n}/${m.quest.of}: ${m.quest.text}`;
      q.querySelector(".qb i").style.width = Math.min(100, Math.round((m.quest.have / Math.max(1, m.quest.need)) * 100)) + "%";
      q.querySelector("small").textContent = `${m.quest.have}/${m.quest.need}` + (m.quest.reward ? `  >  ${m.quest.reward}` : "");
    }
  }
  function onGain(m) { if (Array.isArray(m.pos) && m.pos.length === 3) { lastGainPos = m.pos.map(Number); lastGainAt = performance.now(); const k = rowOf(m.item); if (k) worldPop(k, m.n || 1, lastGainPos); } }

  // A word from the plugin drawn in the world, where the player is looking ("Crops grow back by themselves here"):
  // one at a time, at most one every 4 s whatever the server sends.
  function onHint(m) {
    const now = performance.now();
    if (now - hintAt < 4000 || typeof m.text !== "string" || !Array.isArray(m.pos) || m.pos.length !== 3) return;
    hintAt = now;
    const pos = m.pos.map(Number);
    for (let i = texts.length - 1; i >= 0; i--) if (texts[i].hint) texts.splice(i, 1);
    texts.push({ id: "gwhint", hint: true, text: "§e" + m.text.replace(/[^\x20-\x7e]/g, "").slice(0, 60), pos: [pos[0], pos[1] + 1.1, pos[2]], born: now, life: 3200, rise: 0.5, scale: 1.15 });
    try { glue.horizon_particles?.(JSON.stringify({ type: "happy_villager", pos: [pos[0], pos[1] + 0.3, pos[2]], count: 6, spread: [0.35, 0.2, 0.35], speed: 0.01 })); } catch {}
  }
  const guide = makeGuide({ glue, touch });
  let market;
  function openMarket(m) {
    const opt = marketOptions(m, location.hostname);
    if (!opt || guide.isOpen() || asker.isOpen() || market?.isOpen()) return;
    market ??= makeGuide({ glue, touch, id: "gw-market", title: "Gather market", text: "", topics: [] });
    const el = document.getElementById("gw-market");
    const heading = el.querySelector("h2");
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    heading.id = "gw-market-title";
    el.setAttribute("aria-labelledby", heading.id);
    heading.textContent = opt.title;
    el.querySelector("p").textContent = opt.coins ? "" : "Review the details in MineX Scan.";
    const grid = el.querySelector(".grid");
    grid.replaceChildren();
    const add = (node, art, label, detail) => {
      if (art) {
        const stamp = document.createElement("span");
        stamp.setAttribute("aria-hidden", "true");
        stamp.innerHTML = icon(art);
        node.append(stamp);
      }
      const content = document.createElement("div");
      const name = document.createElement("b"), hint = document.createElement("small");
      name.textContent = label;
      hint.textContent = detail;
      content.append(name, hint);
      node.append(content);
      grid.append(node);
    };
    if (opt.coins) {
      const coin = document.createElement("button");
      coin.type = "button";
      add(coin, "coins", opt.primary, "Regular items · Continue in game");
      coin.addEventListener("click", (e) => {
        e.stopPropagation();
        market.close(false);
        setTimeout(() => { try { glue.horizon_send_chat(opt.coins); } catch {} }, 310);
      }, { once: true });
    }
    const link = document.createElement("a");
    link.className = "gw-scan-link";
    link.href = opt.href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    add(link, null, opt.other, "Gather bag only · Open Scan" + (opt.testOnly ? " · Test only, no real money" : ""));
    // A new tab owns focus. Only a click back in the game can recapture the pointer.
    link.addEventListener("click", () => setTimeout(() => market.close(false), 0), { once: true });
    market.open();
    grid.firstElementChild.focus();
  }
  const handlers = { state: onState, gatherMarket: openMarket, bag: (m) => { if (managedBag) bagSnapshot = updateManagedBag(bagSnapshot, m); }, gain: onGain, hint: onHint, guide: () => guide.open(),
    ask: (m) => asker.open(m.kind === "amount" ? "amount" : "search", m.max), sfx: onSfx, sold: () => sfx.play("coins"), sfxvol: (m) => { if (Number.isFinite(+m.v)) { sfx.volume(+m.v / 100); sfx.play("click"); } },
    npcs: (m) => { npcs = npcList(m); } };   // the Item Manager NPC: the SMP's own Item Manager screen

  // The link's promise: a visit through gather.minex.gg / farm.minex.gg starts in the zone (the plugin's /gather web).
  if (gatherLink(search)) (async () => {
    await (window.__londonWorldShown || Promise.resolve());
    for (let i = 0; i < 6 && !zone; i++) { try { glue.horizon_send_chat("/gather web"); } catch {} await new Promise((r) => setTimeout(r, 2500)); }
  })();

  function steps(s) {
    if (!Array.isArray(s.pos) || s.pos.length !== 3) return;
    const st = stepsFor(lastPos, s.pos, stepCarry);
    stepCarry = st.carry;
    for (let i = 0; i < st.steps; i++) sfx.play("step", cave ? "stone" : "soft");
    lastPos = s.pos.slice();
  }
  function tick() {
    for (const m of messages(glue.horizon_take_payloads())) { try { handlers[m.t]?.(m); } catch (e) { console.warn("gather-web:", e); } }
    drawTexts();
    if (!zone && !cave) return;
    let s;
    try { s = JSON.parse(glue.horizon_player_state()); } catch { return; }
    if (!s) return;
    const scr = typeof glue.horizon_screen === "function" ? screenOpen(glue.horizon_screen()) : (touch && window.__londonTouch?.playing === false);
    document.documentElement.classList.toggle("gw-screen", scr);
    if (scr && asker.isOpen() && asker.age() > 1500) asker.close(false);   // the market opened again (answered in the game's chat)
    showEat(touch && !scr && !market?.isOpen() && !asker.isOpen() && !guide.isOpen() && canEat(s.held, s.food));
    showTalk(zone && !scr && !market?.isOpen() && !asker.isOpen() && !guide.isOpen() ? nearNpc(npcs, s.pos) : null);
    if (!zone) {                        // the Mob Cave: only the page's own sounds (steps, a hurt)
      steps(s);
      if (lastHealth != null && s.health < lastHealth - 0.4) sfx.play("hurt");
      lastHealth = s.health;
      return;
    }
    if (!managedBag && !s.items) return;
    const now = managedBag ? bagSnapshot?.counts : totals(s.items);
    if (!now) {
      for (const [k] of ROWS) rowEl(k).querySelector(".n").textContent = "–";
      res.querySelector(".bag i").style.width = "0%";
      res.querySelector(".bagn").textContent = "–";
      res.classList.remove("full");
      return;
    }
    for (const [k] of ROWS) {
      if (!primed) { shown[k] = target[k] = now[k]; continue; }
      if (now[k] > target[k]) { fly(k, now[k] - target[k]); sound(); gainedAt = performance.now(); }
      target[k] = now[k];
    }
    primed = true;
    const tnow = performance.now();
    if (pickupAt && tnow - pickupAt > 120) { if (tnow - gainedAt > 400) sfx.play("pickup"); pickupAt = 0; }
    steps(s);
    for (const [k] of ROWS) {
      shown[k] = rollStep(shown[k], target[k]);
      const r = rowEl(k);
      r.querySelector(".n").textContent = shortNumber(shown[k]);
      r.classList.toggle("zero", shown[k] === 0);
    }
    const capacity = managedBag ? bagSnapshot.capacity : 36;
    const used = managedBag ? bagSnapshot.used : 36 - (s.free ?? 36);
    res.querySelector(".bag i").style.width = Math.round((used / capacity) * 100) + "%";
    res.querySelector(".bagn").textContent = `${used}/${capacity}`;
    res.querySelector(".bag").classList.toggle("full", used >= capacity - 2);
    res.classList.toggle("full", used >= capacity);
    const hp = bar(s.health, s.max_health || 20), fd = bar(s.food, 20);
    const p = hp.pct / 100;
    me.querySelector(".hp i").style.cssText = `width:${hp.pct}%;background-color:rgb(${Math.round(255 * Math.min(1, 2 - 2 * p))},${Math.round(210 * Math.min(1, 2 * p))},40)`;
    me.querySelector(".hp u").style.width = hp.pct + "%";
    me.querySelector(".hp b").textContent = "HEALTH " + hp.label;
    me.querySelector(".fd i").style.width = fd.pct + "%";
    me.querySelector(".fd b").textContent = "FOOD " + fd.label;
    if (lastHealth != null && s.health < lastHealth - 0.4) { me.classList.remove("hurt"); void me.offsetWidth; me.classList.add("hurt"); sfx.play("hurt"); }
    lastHealth = s.health;
    for (const b of tools.querySelectorAll("button")) b.classList.toggle("on", +b.dataset.slot === s.slot);
    // Hungry for 30 s (a new player may not know how to eat): say it, with the food bar blinking; again every 90 s.
    const t = performance.now(), hungry = (window.__gatherTestFood ?? s.food) <= HUNGRY_AT;   // (a test sets the food)
    me.classList.toggle("hungry", hungry);
    if (!hungry) { hungrySince = 0; needNext = 0; need.classList.remove("on"); }
    else {
      hungrySince ||= window.__gatherTestFood != null ? t - 30001 : t;
      if (t - hungrySince > 30000 && t > needNext && !guide.isOpen()) {
        const [a, b] = hungerHint(s.items, touch);
        need.querySelector("b").textContent = a; need.querySelector("small").textContent = b;
        need.classList.add("on"); needUntil = t + 12000; needNext = t + 90000;
      }
      if (need.classList.contains("on") && t > needUntil) need.classList.remove("on");
    }
  }
  // The portrait is drawn in the game's own GUI pixels (the hotbar's scale), so it is as big as the game's HUD on
  // any screen; the engine's chat then starts above it and its input line beside it (horizon_chat_clear).
  function fit() {
    let scale = 2, gw = 0;
    try { const l = glue.horizon_hud_layout?.(); if (l && l[1] > 0) { scale = innerHeight / l[1]; gw = l[0]; } } catch {}
    const clear = typeof glue.horizon_chat_clear === "function";
    const f = portraitFit({ scale, guiWidth: gw || innerWidth / scale, touch, clear });
    me.style.zoom = f.zoom.toFixed(3);
    me.style.setProperty("--gwz", f.zoom.toFixed(3));
    if (clear) { try { glue.horizon_chat_clear(zone && !touch ? f.inset : 0, zone && !touch ? f.lift : 0); } catch {} }
    if (live) {
      try {
        const r = faceEl.getBoundingClientRect(), b = 1.5 * (f.zoom / scale);   // inside the box's border
        if (zone && r.width > 0) glue.horizon_portrait(r.left / scale + b, r.top / scale + b, r.right / scale - b, r.bottom / scale - b, (r.height / scale) * 0.95, PORTRAIT.turn);
        else glue.horizon_portrait(0, 0, 0, 0, 0, 0);
      } catch {}
    }
  }
  fit(); addEventListener("resize", fit); setInterval(fit, 3000);
  const timer = setInterval(tick, 100);

  // The stuck game's safety net (strayFlag above): who set the flag last is kept, for the report.
  let flagFrom = "", stray = { since: 0, free: false }, freed = 0;
  try {
    const d = Object.getOwnPropertyDescriptor(globalThis, "horizonOverlayOpen");
    if (!d || ("value" in d && d.configurable !== false)) {
      let v = d ? d.value : undefined;
      Object.defineProperty(globalThis, "horizonOverlayOpen", { configurable: true, enumerable: true, get: () => v,
        set: (x) => { if (x === true && v !== true) flagFrom = String(new Error().stack || "").split("\n").slice(2, 5).map((l) => l.trim()).join(" < ").slice(0, 280); v = x; } });
    }
  } catch {}
  function pagePanel() {
    if (guide.isOpen() || market?.isOpen() || asker.isOpen() || globalThis.__gatherTopView || window.__minexSocial?.open || window.__londonMap?.open) return true;
    const html = document.documentElement;
    if (PAGE_BUSY_CLASSES.some((c) => html.classList.contains(c))) return true;
    for (const el of document.querySelectorAll(PAGE_PANELS)) if (el.getClientRects().length && getComputedStyle(el).visibility !== "hidden") return true;
    const a = document.activeElement;
    return !!a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName);       // typing in a page field
  }
  function freeGame(how) {
    stray = { since: 0, free: false }; freed++;
    console.warn("gather-web: the game's keys were left resting with no window open; given back", { how, by: flagFrom });
    globalThis.horizonOverlayOpen = false;
    if (!touch) { try { document.querySelector("body > canvas")?.requestPointerLock?.()?.catch?.(() => {}); } catch {} }
  }
  setInterval(() => {
    if ((!zone && !cave) || document.hidden) { stray = { since: 0, free: false }; return; }
    stray = strayFlag({ flag: globalThis.horizonOverlayOpen === true, panel: pagePanel(), since: stray.since, now: performance.now() });
    if (stray.free) freeGame("timer");
  }, 250);
  // Escape with nothing of the page's open always gives the game back at once (a window's own Escape comes first and
  // marks its event: defaultPrevented).
  addEventListener("keydown", (e) => {
    if (e.code !== "Escape" || e.defaultPrevented || (!zone && !cave) || globalThis.horizonOverlayOpen !== true || pagePanel()) return;
    freeGame("escape");
  }, true);
  window.__gatherWeb = () => ({ zone, cave, shown: { ...shown }, target: { ...target }, guide: guide.isOpen(), ask: asker.isOpen(), eat: eat.classList.contains("on"), freed, flagFrom, need: need.classList.contains("on"), texts: texts.length, inject: (m) => handlers[m.t]?.(m) });   // inject: a test draws a message without the server
  return { stop: () => clearInterval(timer), guide, asker, inZone: () => zone };
}

/** The stuck game (0.3.12, the owner: "after a few steps and clicks a map shows in my hand and I can't walk or press
 *  Escape"): the page's flag that rests the game's keys (globalThis.horizonOverlayOpen) was left on with no page window
 *  open, so the game took no key and the player's own model held the "in a menu" picture. In the zone, a flag left on
 *  with nothing of the page's shown for `after` ms is let go. Pure: the time it has been on, and whether to let it go. */
export function strayFlag({ flag, panel, since = 0, now, after = 1500 }) {
  if (!flag || panel) return { since: 0, free: false };
  const from = since || now;
  return { since: from, free: now - from >= after };
}
/** The page's own windows and films that hold the game's keys on purpose (any of them shown: the flag is theirs). */
export const PAGE_PANELS = ".gw-menu.on, #gather-panel, #smp-panel, #smp-chat, #minex-account:not([hidden]), [role=dialog], [aria-modal=true]";
export const PAGE_BUSY_CLASSES = ["minex-film", "gwf-on", "arrival-on", "mx-menu-live"];

/** The portrait panel's size in GUI pixels (its CSS), and what the chat must keep clear of. */
export const PORTRAIT = { w: 170, h: 58, margin: 4, turn: 32 };   // turn: the model's body, degrees to the side
/** How big the portrait is drawn and how far the chat steps aside, for a GUI scale and the GUI's width in GUI pixels. */
export function portraitFit({ scale = 2, guiWidth = 640, touch = false, clear = true } = {}) {
  if (touch) return { zoom: Math.max(1, scale * 0.8), inset: 0, lift: 0 };
  if (!clear) return { zoom: Math.max(0.9, scale * 0.5), inset: 0, lift: 0 };   // an older engine: small, under the chat's lines
  // never under the hotbar (182 GUI pixels wide, centred): shrink on a narrow window
  const room = guiWidth / 2 - 91 - 6 - PORTRAIT.margin;
  const k = Math.max(0.6, Math.min(1, room / PORTRAIT.w));
  return { zoom: scale * k, inset: Math.ceil((PORTRAIT.w + PORTRAIT.margin) * k) + 2, lift: Math.max(0, Math.ceil((PORTRAIT.h + PORTRAIT.margin) * k) + 3 - 40) };
}
/** The line under the money: the player's place in this week's ranking (by gather points). */
export function rankLine(rank, points) {
  if (!rank) return points > 0 ? `THIS WEEK: ${shortNumber(points)} PTS` : "";
  return `WEEK RANK #${rank}` + (points > 0 ? `  ${shortNumber(points)} PTS` : "");
}


// ---- the talk button (0.4.14) ----------------------------------------------------------------------------------------
// Owner, 2026-12-16: the Sell NPC is hard to click on a phone. Near any of the zone's NPCs a glowing button shows its
// name; a tap (or a click, or Enter on a computer) does what clicking the NPC does. Clicking the NPC still works. The
// plugin says only which NPCs stand where ({t:"npcs"}); each one's label and command stay here, in the page.
export const NPC_ACTIONS = {
  sell: ["Sell items", "/gather sell"],
  buy: ["Buy items", "/ah"],
  lobby: ["MineX Lobby", "/gather lobby"],
  roulette: ["Roulette", "/gather roulette"],
  guide: ["Talk to Toly", "/gather guide"],
  storage: ["Storage", "/gather storage"],
  raffle: ["Raffle", "/raffle"],
  poker: ["Poker", "/poker"],
};
export const NPC_RANGE = 4;          // blocks, level with the NPC (the game's own reach is about 3)

/** The plugin's {t:"npcs"} -> [{k, x, y, z}] of known kinds only (at most 16), or [] when it is not one. */
export function npcList(m) {
  if (!m || !Array.isArray(m.list)) return [];
  const out = [];
  for (const n of m.list.slice(0, 16)) {
    if (!n || !Object.hasOwn(NPC_ACTIONS, n.k) || ![n.x, n.y, n.z].every((v) => typeof v === "number" && Number.isFinite(v))) continue;
    out.push({ k: n.k, x: n.x, y: n.y, z: n.z });
  }
  return out;
}

/** The nearest NPC within `range` blocks of the player's feet (and within 3 blocks up or down), or null. */
export function nearNpc(list, pos, range = NPC_RANGE) {
  if (!Array.isArray(pos) || pos.length !== 3 || !pos.every(Number.isFinite)) return null;
  let best = null, bestD = Infinity;
  for (const n of list) {
    if (Math.abs(n.y - pos[1]) > 3) continue;
    const d = Math.hypot(n.x - pos[0], n.z - pos[2]);
    if (d <= range && d < bestD) { best = n; bestD = d; }
  }
  return best;
}

/** What the button says: the NPC's name, and how to use it on this device. */
export function talkLabel(k, touch) {
  const a = NPC_ACTIONS[k];
  return a ? { name: a[0], how: touch ? "TAP" : "ENTER", cmd: a[1] } : null;
}

// ---- Toly's menu (the page's own, in place of the chest menu): four films -----------------------------------------------
export const TOPICS = [
  ["zone", "wood", "What can I do here?", "Chop, mine, farm, fish, cook"],
  ["sell", "coins", "How do I earn SMP coins?", "Sell items to other players"],
  ["quests", "crops", "Quests and the weekly top", "Rewards for your work"],
  ["leave", "stone", "Leaving the village", "The portals and the open world"],
  ["items", "coins", "The Item Manager", "Where your items are kept"],
];

function makeGuide({ glue, touch, id = "gw-guide", title = "Toly", text = "Hi! What do you want to know? Pick one and I will show you.", topics = TOPICS }) {
  const el = document.createElement("div");
  el.id = id; el.className = "gw gw-menu";
  el.innerHTML = `<div class="box gw-panel"><h2>${title}</h2><p>${text}</p><div class="grid">` +
    topics.map(([k, ic, title, sub]) => `<button type="button" data-topic="${k}"><span>${icon(ic)}</span><div><b>${title}</b><small>${sub}</small></div></button>`).join("") +
    `</div><button type="button" class="x">Close${touch ? "" : " (Esc)"}</button></div>`;
  document.body.append(el);
  let open = false, release = 0, hold = 0;
  function set(on, recapture = true) {
    open = on;
    el.classList.toggle("on", on);
    clearTimeout(release); clearInterval(hold);
    // held while open: another module's clean-up (a film ending) must not hand the keys back to the game under the menu
    if (on) { globalThis.horizonOverlayOpen = true; hold = setInterval(() => { if (open) globalThis.horizonOverlayOpen = true; }, 200); }
    else release = setTimeout(() => { if (!open && !globalThis.__gatherTopView) globalThis.horizonOverlayOpen = undefined; }, 250);   // after the closing key's own events
    if (on) { try { document.exitPointerLock?.(); } catch {} el.querySelector("button")?.focus(); }
    else if (recapture && !touch && !globalThis.__gatherTopView && document.hasFocus()) {
      try { document.querySelector("body > canvas")?.requestPointerLock?.()?.catch?.(() => {}); } catch {}
    }
  }
  async function play(topic) {
    set(false);
    if (topic.startsWith("cmd:")) { setTimeout(() => { try { glue.horizon_send_chat(topic.slice(4)); } catch {} }, 320); return; }   // after the menu let the keys go
    // Community copies: Toly's films are not published yet, so every client gets the chat version.
    try { glue.horizon_send_chat("/gather guide " + topic); } catch {}   // the chat version every client has
  }
  el.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) { if (e.target === el) set(false); return; }
    e.preventDefault();
    if (b.dataset.topic) play(b.dataset.topic); else set(false);
  });
  el.addEventListener("keydown", (e) => {
    if (!open || e.key !== "Tab") return;
    const controls = el.querySelectorAll("button, a[href]");
    const first = controls[0], last = controls[controls.length - 1];
    if (document.activeElement === (e.shiftKey ? first : last)) {
      e.preventDefault();
      (e.shiftKey ? last : first).focus();
    }
  });
  addEventListener("keydown", (e) => { if (open && e.code === "Escape") { e.preventDefault(); e.stopPropagation(); set(false); } }, true);
  return { open: () => set(true), close: (recapture = true) => set(false, recapture), isOpen: () => open, play };
}

// ---- the market's typing box (0.3.14): the plugin asks for a search or an amount; the answer goes back as a chat line ----
function makeAsk({ glue, touch }) {
  const el = document.createElement("div");
  el.id = "gw-ask"; el.className = "gw gw-menu";
  el.innerHTML = `<form class="box gw-panel" autocomplete="off"><h2></h2><p></p><input name="v" enterkeyhint="send" maxlength="32">
    <div class="chips"></div><div class="row"><button type="button" class="x no">Cancel</button><button type="submit" class="go">OK</button></div></form>`;
  document.body.append(el);
  const form = el.querySelector("form"), input = el.querySelector("input"), chips = el.querySelector(".chips");
  let open = false, kind = "search", max = 0, hold = 0, release = 0, timeout = 0, openedAt = 0;
  function set(on) {
    open = on;
    el.classList.toggle("on", on);
    clearInterval(hold); clearTimeout(release); clearTimeout(timeout);
    if (on) {
      globalThis.horizonOverlayOpen = true; hold = setInterval(() => { if (open) globalThis.horizonOverlayOpen = true; }, 200);
      timeout = setTimeout(() => { if (open) set(false); }, 58000);   // the plugin forgets the question after 60 s
      try { document.exitPointerLock?.(); } catch {}
    } else {
      input.blur();
      release = setTimeout(() => { if (!open && !globalThis.__gatherTopView) globalThis.horizonOverlayOpen = undefined; }, 250);
      if (!touch) { try { document.querySelector("body > canvas")?.requestPointerLock?.(); } catch {} }
    }
  }
  function answer(text) {
    const t = String(text || "").trim().slice(0, 32);
    set(false);
    setTimeout(() => { try { glue.horizon_send_chat(t || "cancel"); } catch {} }, 60);
  }
  form.addEventListener("submit", (e) => { e.preventDefault(); answer(input.value); });
  el.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) { if (e.target === el) answer("cancel"); return; }
    if (b.classList.contains("no")) { e.preventDefault(); answer("cancel"); }
    else if (b.dataset.v) { e.preventDefault(); answer(b.dataset.v); }
  });
  addEventListener("keydown", (e) => { if (open && e.code === "Escape") { e.preventDefault(); e.stopPropagation(); answer("cancel"); } }, true);
  return {
    open(k, m) {
      kind = k; max = Math.max(0, Math.floor(+m || 0));
      el.querySelector("h2").textContent = kind === "amount" ? "How many?" : "Search the market";
      el.querySelector("p").textContent = kind === "amount" ? `Pick an amount or type one (1 to ${max.toLocaleString("en-US")}).` : "Pick one or type a name.";
      input.value = ""; input.type = kind === "amount" ? "number" : "text"; input.inputMode = kind === "amount" ? "numeric" : "text";
      if (kind === "amount") { input.min = "1"; input.max = String(max); } else { input.removeAttribute("min"); input.removeAttribute("max"); }
      input.placeholder = kind === "amount" ? "Amount" : "e.g. oak log";
      chips.innerHTML = askChoices(kind, max).map((v, i, a) => `<button type="button" data-v="${v}">${kind === "amount" && i === a.length - 1 && +v === max && a.length > 1 ? "All " + v : v}</button>`).join("");
      set(true); openedAt = performance.now();
      // a phone's keyboard covers half the screen: on touch the quick choices come first, the field only when tapped
      if (!touch) setTimeout(() => input.focus({ preventScroll: true }), 30);
    },
    close: (send = true) => (send ? answer("cancel") : set(false)),
    isOpen: () => open,
    age: () => (open ? performance.now() - openedAt : 0),
    kind: () => kind,
  };
}
