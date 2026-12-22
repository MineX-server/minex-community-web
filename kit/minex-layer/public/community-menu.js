// MineX's menu for community copies: the MineX logo over Gather's picture, the community's name, PLAY and the
// quality choice. Sign-in never happens here: PLAY opens MineX's own window (door-signin.js).

export const QUALITIES = [["auto", "Auto"], ["off", "Fast"], ["lite", "Nice"], ["full", "Best"]];
export const QUALITY_KEY = "minex-copy-quality-v1";

/** The words for each moment of the menu, in plain English (the game's language). */
export const MESSAGES = {
  loading: "Loading the game…",
  ready: "",
  signing: "Sign in in MineX's window, then come back here.",
  joining: "Joining MineX…",
  blocked: "Your browser blocked MineX's window. Press PLAY again.",
  cancelled: "Sign-in cancelled.",
  timeout: "The sign-in took too long. Press PLAY again.",
  closed: "You left MineX. Press PLAY to come back.",
  "no-layer": "This copy is missing MineX's engine layer, so it cannot join MineX yet.",
  "no-webgpu": "This browser cannot run the game. Try Chrome or Edge on a computer.",
  quality: "The new quality applies the next time the game opens.",
  error: "Something went wrong. Press PLAY to try again.",
};
export const messageFor = (key) => MESSAGES[key] ?? MESSAGES.error;

const CSS = `
@font-face{font-family:"Monocraft";src:url("front/monocraft.woff2") format("woff2");font-display:swap}
#mx-menu{position:fixed;inset:0;z-index:50;display:grid;place-items:center;background:#0b0d12 url("smp-gather-bg.webp") center/cover no-repeat;
  font-family:"Monocraft",ui-monospace,monospace;color:#f4f1ea}
#mx-menu::before{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at center,rgba(0,0,0,.15),rgba(0,0,0,.7))}
#mx-menu .card{position:relative;display:grid;gap:14px;justify-items:center;width:min(92vw,420px);text-align:center}
#mx-menu img{width:min(70vw,300px);image-rendering:auto;filter:drop-shadow(0 6px 14px rgba(0,0,0,.6))}
#mx-menu .via{font-size:13px;color:#d9d2c3;text-shadow:0 2px 0 #000}
#mx-menu .play{min-width:240px;min-height:56px;font:inherit;font-size:22px;letter-spacing:2px;color:#fff;cursor:pointer;
  background:#3c8527;border:3px solid;border-color:#7ed35f #1f4d12 #1f4d12 #7ed35f;box-shadow:0 4px 0 #0e2508}
#mx-menu .play:disabled{filter:grayscale(1) brightness(.7);cursor:default}
#mx-menu .play:not(:disabled):is(:hover,:focus-visible){filter:brightness(1.12);outline:2px solid #fff;outline-offset:2px}
#mx-menu .q{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;font-size:12px}
#mx-menu .q button{font:inherit;min-height:40px;padding:0 12px;color:#eee;background:rgba(20,20,20,.75);border:2px solid #555;cursor:pointer}
#mx-menu .q button[aria-pressed=true]{border-color:#7ed35f;color:#fff}
#mx-menu .msg{min-height:1.4em;font-size:13px;color:#ffe08a;text-shadow:0 2px 0 #000}
#mx-menu .note{font-size:11px;color:#bdb6a8;max-width:360px;line-height:1.5}
`;

/** Draws the menu. via = the community's name. Returns {setState(key), setReady(bool), hide(), show(), onPlay(fn), quality()}. */
export function create({ doc = document, via = "", storage = globalThis.localStorage } = {}) {
  const style = doc.createElement("style");
  style.textContent = CSS;
  doc.head.append(style);
  const root = doc.createElement("div");
  root.id = "mx-menu";
  root.innerHTML = `<div class="card">
    <img src="minex-logo.png" alt="MineX">
    <div class="via"></div>
    <button type="button" class="play" disabled>PLAY</button>
    <div class="msg" role="status" aria-live="polite"></div>
    <div class="q" role="group" aria-label="Quality"></div>
    <div class="note">You sign in on MineX's own site. This website never sees your email or code.</div>
  </div>`;
  root.querySelector(".via").textContent = via ? `Entering MineX through ${via}` : "";
  let saved = "auto";
  try { saved = storage?.getItem(QUALITY_KEY) || "auto"; } catch {}
  const q = root.querySelector(".q"), msg = root.querySelector(".msg");
  for (const [k, label] of QUALITIES) {
    const b = doc.createElement("button");
    b.type = "button"; b.textContent = label; b.dataset.q = k; b.setAttribute("aria-pressed", String(k === saved));
    b.addEventListener("click", () => {
      saved = k;
      try { storage?.setItem(QUALITY_KEY, k); } catch {}
      for (const x of q.children) x.setAttribute("aria-pressed", String(x.dataset.q === k));
      msg.textContent = messageFor("quality");
    });
    q.append(b);
  }
  doc.body.append(root);
  const play = root.querySelector(".play");
  let handler = null;
  play.addEventListener("click", () => handler?.());
  return {
    setState: (key) => { msg.textContent = messageFor(key); },
    setReady: (ready) => { play.disabled = !ready; },
    onPlay: (fn) => { handler = fn; },
    quality: () => saved,
    hide: () => { root.hidden = true; },
    show: () => { root.hidden = false; },
  };
}
