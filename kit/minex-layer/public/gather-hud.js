// MineX Gather's HUD (docs/features/gather.md "HUD"), in the spirit of an RTS: the few resources in the top-left corner
// (wood, stone, coal, food, coins: a pixel icon in a slot and a number) and the player in small at the bottom right
// (face, name, health and hunger bars). The numbers come from the server (GET /horizon/gather/me, every 2.5 s while
// the tab is shown), never from the page. Phones: the resources only, smaller (the touch controls have the bottom).

/** A 16 x 16 pixel icon from rows of palette letters ("." = clear) as an inline SVG. */
export function pixelIcon(rows, palette) {
  let rects = "";
  rows.forEach((row, y) => [...row].forEach((c, x) => { if (c !== "." && palette[c]) rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="${palette[c]}"/>`; }));
  return `<svg viewBox="0 0 16 16" width="100%" height="100%" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
}

const ICONS = {
  wood: [[
    "................", "...aaaaaaaaaa...", "..abbbbbbbbbba..", "..abccccccccba..", "..abcddddddcba..", "..abcdeeeedcba..", "..abcdeffedcba..",
    "..abcdeeeedcba..", "..abcddddddcba..", "..abccccccccba..", "..abbbbbbbbbba..", "..agghgghgghga..", "..ahgghgghggha..", "..agghgghgghga..",
    "...aaaaaaaaaa...", "................"],
    { a: "#2b1d0e", b: "#6b4a26", c: "#b8945f", d: "#9c7a48", e: "#c9a66b", f: "#7a5a32", g: "#5a3f1f", h: "#3e2a14" }],
  stone: [[
    "................", "..aaaaaaaaaaaa..", ".abbbcbbbccbbba.", ".abccddbbbdcbba.", ".abbdddcbbbbcca.", ".acbbbbccbddbba.", ".abbcbbdddbbcba.",
    ".addbbcbbbbcbba.", ".abbbbddcbbbdda.", ".acbccbbbdbbbba.", ".abbbbbccbbccba.", ".abddbbbbddbbba.", ".abbbccbbbbbcda.", ".acbbbbddcbbbba.",
    "..aaaaaaaaaaaa..", "................"],
    { a: "#2e2e2e", b: "#8a8a8a", c: "#a9a9a9", d: "#686868" }],
  coal: [[
    "................", "................", "......aaaa......", "....aabbbbaa....", "...abbccbbbba...", "..abbcddcbbbba..", "..abbbccbbbcba..",
    ".abbbbbbbbcdcba.", ".abcdcbbbbbcbba.", ".abbcbbbccbbbba.", "..abbbbcddcbba..", "..abbbbbccbbba..", "...aabbbbbbaa...", ".....aaaaaa.....",
    "................", "................"],
    { a: "#0b0b0b", b: "#232323", c: "#3d3d3d", d: "#6a6a6a" }],
  food: [[
    "................", ".........aaa....", "........abbba...", ".......abccbba..", "......abcccccba.", ".....abccdcccba.", "....abcccccdcba.",
    "....abccdcccba..", "...aabcccccba...", "..aeeaabbbba....", ".aeffea.aaa.....", ".aeffea.........", "..aeea..........", "...aa...........",
    "................", "................"],
    { a: "#3b1a0c", b: "#8c3a1c", c: "#c0582b", d: "#e07a43", e: "#d9d2bf", f: "#fffbe8" }],
  coins: [[
    "................", "......aaaa......", "....aabbbbaa....", "...abbccccbba...", "..abccbbbbccba..", "..abcbddddbcba..", ".abcbdbbbbdbcba.",
    ".abcbdbccbdbcba.", ".abcbdbccbdbcba.", ".abcbdbbbbdbcba.", "..abcbddddbcba..", "..abccbbbbccba..", "...abbccccbba...", "....aabbbbaa....",
    "......aaaa......", "................"],
    { a: "#5c3b00", b: "#d99a1c", c: "#ffd44a", d: "#a86d00" }],
};
export const RESOURCE_ROWS = [
  ["wood", "Wood"], ["stone", "Stone"], ["coal", "Coal"], ["food", "Food"], ["coins", "Earnings (paid on the SMP)"],
];

// The tools (the datapack's kit, hotbar 1 to 4): a wooden handle from bottom left to top right and a head per tool.
const WOOD = { h: "#5a3f1f", s: "#3b2810", b: "#c9a66b", d: "#8f6a3a", o: "#2b1d0e" };
function toolIcon(head) {
  const px = [];
  for (let i = 0; i < 10; i++) { px.push([2 + i, 13 - i, "h"]); px.push([2 + i, 14 - i, "s"]); }
  for (const [x, y, c] of head) px.push([x, y, c]);
  const rows = Array.from({ length: 16 }, () => Array(16).fill("."));
  for (const [x, y, c] of px) if (x >= 0 && x < 16 && y >= 0 && y < 16) rows[y][x] = c;
  return pixelIcon(rows.map((r) => r.join("")), WOOD);
}
const span = (y, x1, x2, c) => Array.from({ length: x2 - x1 + 1 }, (_, i) => [x1 + i, y, c]);
const TOOL_HEADS = {
  axe: [...span(1, 9, 12, "o"), ...span(2, 8, 13, "b"), ...span(3, 8, 13, "b"), ...span(4, 8, 12, "d"), ...span(5, 9, 11, "o"), [7, 2, "o"], [7, 3, "o"], [7, 4, "o"], [14, 2, "o"], [14, 3, "o"]],
  pickaxe: [...span(1, 6, 13, "o"), ...span(2, 5, 14, "b"), ...span(3, 4, 6, "d"), ...span(3, 13, 15, "d"), [4, 4, "o"], [15, 4, "o"], [4, 5, "o"], [15, 5, "o"], [3, 3, "o"]],
  hoe: [...span(1, 8, 13, "o"), ...span(2, 7, 13, "b"), ...span(3, 7, 9, "d"), [6, 2, "o"], [6, 3, "o"], [7, 4, "o"], [8, 4, "o"], [14, 2, "o"]],
  sword: [[13, 1, "o"], [14, 1, "o"], [12, 2, "b"], [13, 2, "b"], [14, 2, "o"], [11, 3, "b"], [12, 3, "d"], [10, 4, "b"], [11, 4, "d"], [9, 5, "b"], [10, 5, "d"], [8, 6, "b"], [9, 6, "d"],
    [7, 7, "b"], [8, 7, "d"], [6, 8, "b"], [7, 8, "d"], [4, 8, "o"], [5, 9, "d"], [6, 10, "o"], [3, 9, "o"], [7, 11, "o"], [4, 10, "d"], [5, 11, "d"]],
};
/** A kit tool's icon (axe, pickaxe, hoe, sword) as inline SVG. */
export const toolSvg = (k) => toolIcon(TOOL_HEADS[k]);
export const TOOLS = [["axe", "Axe", "Wood"], ["pickaxe", "Pickaxe", "Stone, coal"], ["hoe", "Hoe", "Crops"], ["sword", "Sword", "Animals"]];

/** Hotbar slot n (0-based) in the engine: the key a player would press (Digit1..Digit9), on the game's canvas. */
export function selectSlot(n, target = typeof document !== "undefined" ? document.querySelector("canvas") : null) {
  if (!target || !(n >= 0 && n <= 8)) return false;
  const code = `Digit${n + 1}`, key = String(n + 1);
  for (const type of ["keydown", "keyup"]) target.dispatchEvent(new KeyboardEvent(type, { code, key, bubbles: true, cancelable: true }));
  return true;
}

/** 12345 -> "12,345"; 1234567 -> "1.2M" (the slot is narrow). */
export function shortNumber(n) {
  n = Math.max(0, Math.floor(+n || 0));
  if (n >= 1e6) return (Math.floor(n / 1e5) / 10) + "M";
  return n.toLocaleString("en-US");
}

/** Earnings in cents -> "$12.40", "$1.2K", "$3.4M" (the slot is narrow). */
export function moneyShort(cents) {
  const d = Math.max(0, Math.floor(+cents || 0)) / 100;
  if (d >= 1e6) return "$" + Math.floor(d / 1e5) / 10 + "M";
  if (d >= 1e4) return "$" + Math.floor(d / 100) / 10 + "K";
  return "$" + (d >= 1000 ? Math.round(d).toLocaleString("en-US") : d.toFixed(2));
}

/** A bar's fill (0..100 %) and label from a vanilla value out of `max`. */
export function bar(value, max = 20) {
  if (value == null || !Number.isFinite(+value)) return { pct: 0, label: "–" };
  const v = Math.max(0, Math.min(max, +value));
  return { pct: Math.round((v / max) * 100), label: `${Math.ceil(v)}/${max}` };
}

// Steve's face, 8 x 8, when the player has no Mojang skin (offline names, guests).
const STEVE = ["aaaaaaaa", "aabbbbaa", "abbbbbba", "bbbbbbbb", "bcdbbdcb", "bbbeebbb", "bbeffebb", "bbbbbbbb"];
const STEVE_PAL = { a: "#2f1f0f", b: "#b78a6b", c: "#ffffff", d: "#4a3cbc", e: "#8c5a3c", f: "#6a3c2a" };

async function skinFace(name, canvas) {
  const draw = (img) => { const g = canvas.getContext("2d"); g.imageSmoothingEnabled = false; g.clearRect(0, 0, 8, 8); g.drawImage(img, 8, 8, 8, 8, 0, 0, 8, 8); g.drawImage(img, 40, 8, 8, 8, 0, 0, 8, 8); };
  try {
    const proxy = (u) => fetch((globalThis.minexApi || "") + "/horizon/_profile?u=" + encodeURIComponent(u), { credentials: "omit" }).then((r) => (r.ok ? r.json() : null));
    const id = (await proxy(`https://api.mojang.com/users/profiles/minecraft/${encodeURIComponent(name)}`))?.id;
    if (!id) return false;
    const prof = await proxy(`https://sessionserver.mojang.com/session/minecraft/profile/${id}`);
    const tex = prof?.properties?.find((p) => p.name === "textures")?.value;
    const url = tex && JSON.parse(atob(tex))?.textures?.SKIN?.url;
    if (!url || !/^https?:\/\/textures\.minecraft\.net\//.test(url)) return false;
    const img = new Image(); img.crossOrigin = "anonymous"; img.src = url.replace(/^http:/, "https:");
    await img.decode(); draw(img); return true;
  } catch { return false; }
}

function steveFace(canvas) {
  const g = canvas.getContext("2d");
  STEVE.forEach((row, y) => [...row].forEach((c, x) => { g.fillStyle = STEVE_PAL[c]; g.fillRect(x, y, 1, 1); }));
}

function css() {
  if (document.getElementById("gather-hud-css")) return;
  const st = document.createElement("style");
  st.id = "gather-hud-css";
  st.textContent = `
@font-face{font-family:"Gather Pixel";src:url("${new URL("fight/font/PressStart2P.ttf", import.meta.url).href}") format("truetype");font-display:swap}
#g-res{position:fixed;left:10px;top:10px;z-index:40;display:grid;gap:4px;padding:6px;background:linear-gradient(#1b1410ee,#120d0aee);
  border:2px solid #000;outline:2px solid #6b5536;outline-offset:-4px;box-shadow:0 4px 14px #0008;pointer-events:auto;user-select:none}
#g-res .r{display:grid;grid-template-columns:30px 76px;align-items:center;gap:6px}
#g-res .slot{width:30px;height:30px;padding:3px;box-sizing:border-box;background:#8b8b8b;border:2px solid;border-color:#373737 #fff #fff #373737}
#g-res .n{font:400 11px/1 "Gather Pixel",ui-monospace,monospace;color:#fff;text-shadow:2px 2px 0 #3f3f3f;text-align:right;white-space:nowrap}
#g-res .r.coins .n{color:#ffd44a;text-shadow:2px 2px 0 #4a3300}
#g-res .r.bump .n{animation:g-bump .45s ease-out}
@keyframes g-bump{0%{transform:scale(1.35);color:#9dff8a}100%{transform:scale(1)}}
#g-res button{margin-top:2px;font:400 10px/1 "Gather Pixel",ui-monospace,monospace;color:#fff;background:#3a7a35;border:2px solid;border-color:#7fd06f #1d3d1a #1d3d1a #7fd06f;
  padding:8px 6px;cursor:pointer;touch-action:manipulation;text-shadow:1px 1px 0 #1d3d1a}
#g-res button:active{border-color:#1d3d1a #7fd06f #7fd06f #1d3d1a}
#g-me{position:fixed;right:10px;bottom:10px;z-index:40;display:grid;grid-template-columns:auto 150px;gap:8px;align-items:end;padding:6px 8px 8px;
  background:linear-gradient(#1b1410ee,#120d0aee);border:2px solid #000;outline:2px solid #6b5536;outline-offset:-4px;box-shadow:0 4px 14px #0008;user-select:none}
#g-me .face{width:56px;height:56px;padding:3px;background:#8b8b8b;border:2px solid;border-color:#373737 #fff #fff #373737}
#g-me canvas{width:100%;height:100%;image-rendering:pixelated;display:block}
#g-me .who{font:400 10px/1.2 "Gather Pixel",ui-monospace,monospace;color:#ffe9a8;text-shadow:2px 2px 0 #3f2f10;margin-bottom:8px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#g-me .bar{position:relative;height:14px;background:#1a1a1a;border:2px solid #000;margin-top:4px}
#g-me .bar i{position:absolute;inset:0 auto 0 0;display:block;transition:width .3s}
#g-me .hp i{background:linear-gradient(#ff6b6b,#c21f1f)}
#g-me .fd i{background:linear-gradient(#f0b35a,#a8661c)}
#g-me .bar b{position:absolute;inset:0;font:400 8px/14px "Gather Pixel",ui-monospace,monospace;color:#fff;text-align:center;text-shadow:1px 1px 0 #000}
#g-tools{position:fixed;right:10px;top:50%;transform:translateY(-50%);z-index:40;display:grid;gap:6px;padding:6px;background:linear-gradient(#1b1410ee,#120d0aee);
  border:2px solid #000;outline:2px solid #6b5536;outline-offset:-4px;box-shadow:0 4px 14px #0008;user-select:none}
#g-tools button{position:relative;display:grid;grid-template-columns:40px auto;align-items:center;gap:8px;width:150px;padding:0;background:none;border:0;cursor:pointer;
  text-align:left;touch-action:manipulation;color:#fff}
#g-tools .slot{width:40px;height:40px;padding:4px;box-sizing:border-box;background:#8b8b8b;border:2px solid;border-color:#373737 #fff #fff #373737}
#g-tools .on .slot{background:#b9e8a8;border-color:#fff #2c6a20 #2c6a20 #fff;box-shadow:0 0 0 2px #7fd06f}
#g-tools .k{position:absolute;left:28px;top:26px;min-width:14px;padding:2px 2px 1px;font:400 8px/1 "Gather Pixel",ui-monospace,monospace;color:#ffe9a8;background:#000c;border:1px solid #6b5536;text-align:center}
#g-tools .t{font:400 9px/1.35 "Gather Pixel",ui-monospace,monospace;text-shadow:2px 2px 0 #3f3f3f}
#g-tools .t small{display:block;font-size:7px;color:#c9c0a8}
#g-tools .on .t{color:#b9ff9a}
html.touch-ui #g-me{display:none}
html.touch-ui #g-tools button{width:auto;grid-template-columns:44px}
html.touch-ui #g-tools .t{display:none}
@media (max-width:700px),(max-height:480px){#g-res{transform:scale(.8);transform-origin:top left}#g-me{display:none}#g-tools button{width:auto;grid-template-columns:40px}#g-tools .t{display:none}}
`;
  document.head.append(st);
}

/** start({onMarket, touch}): draws the HUD and keeps it fresh. Returns {refresh()}. */
export function start({ onMarket, touch = false } = {}) {
  css();
  if (touch) document.documentElement.classList.add("touch-ui");
  const res = document.createElement("div");
  res.id = "g-res";
  res.innerHTML = RESOURCE_ROWS.map(([k, label]) => `<div class="r ${k}" title="${label}"><span class="slot">${pixelIcon(...ICONS[k])}</span><span class="n" data-k="${k}">–</span></div>`).join("") +
    `<button type="button" id="gather-btn">${touch ? "MARKET" : "MARKET (G)"}</button>`;
  res.querySelector("button").addEventListener("click", (e) => { e.preventDefault(); onMarket?.(); });
  document.body.append(res);

  const me = document.createElement("div");
  me.id = "g-me";
  me.innerHTML = `<div class="face"><canvas width="8" height="8"></canvas></div>
    <div><div class="who">…</div><div class="bar hp"><i style="width:0"></i><b>–</b></div><div class="bar fd"><i style="width:0"></i><b>–</b></div></div>`;
  document.body.append(me);
  const canvas = me.querySelector("canvas");

  // The tool keys on the right: the tool in hand lit (the server's selected slot), a tap or click takes it.
  const tools = document.createElement("div");
  tools.id = "g-tools";
  tools.innerHTML = TOOLS.map(([k, label, what], i) => `<button type="button" data-slot="${i}" aria-label="${label} (${i + 1})"><span class="slot">${toolIcon(TOOL_HEADS[k])}</span><span class="k">${i + 1}</span><span class="t">${label}<small>${what}</small></span></button>`).join("");
  tools.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-slot]");
    if (!b) return;
    e.preventDefault();
    selectSlot(+b.dataset.slot);
    for (const x of tools.querySelectorAll("button")) x.classList.toggle("on", x === b);
    setTimeout(refresh, 400);
  });
  document.body.append(tools);
  // A key 1 to 9 or the wheel changes the slot: light the new one at once, the server confirms at the next refresh.
  addEventListener("keydown", (e) => { const m = /^Digit([1-9])$/.exec(e.code); if (m) for (const x of tools.querySelectorAll("button")) x.classList.toggle("on", +x.dataset.slot === +m[1] - 1); }, true);
  steveFace(canvas);

  const last = {};
  let faced = false, timer = 0;
  async function refresh() {
    clearTimeout(timer);
    try {
      const r = await fetch("/horizon/gather/me", { cache: "no-store", credentials: "same-origin" });
      if (r.ok) {
        const v = await r.json();
        const vals = { ...v.resources, coins: v.earnings };
        for (const [k] of RESOURCE_ROWS) {
          const el = res.querySelector(`[data-k="${k}"]`);
          el.textContent = k === "coins" ? moneyShort(vals[k]) : shortNumber(vals[k]);
          if (last[k] != null && vals[k] > last[k]) { const row = el.parentElement; row.classList.remove("bump"); void row.offsetWidth; row.classList.add("bump"); }
          last[k] = vals[k];
        }
        me.querySelector(".who").textContent = v.name;
        for (const [sel, val] of [[".hp", v.health], [".fd", v.food]]) { const b = bar(val); me.querySelector(`${sel} i`).style.width = b.pct + "%"; me.querySelector(`${sel} b`).textContent = b.label; }
        if (!faced) { faced = true; skinFace(v.name, canvas); }
        if (v.slot != null) for (const x of tools.querySelectorAll("button")) x.classList.toggle("on", +x.dataset.slot === v.slot);
      }
    } catch {}
    timer = setTimeout(refresh, document.hidden ? 10000 : 2500);
  }
  refresh();
  window.__gatherHud = () => ({ ...last, name: me.querySelector(".who").textContent });
  return { refresh };
}
