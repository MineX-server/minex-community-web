// MineX Gather's sounds for web players (docs/features/gather.md "Sounds", 0.3.11, the owner: "no sound from any
// action"). The Rust web client plays no Minecraft sound (the game's files are Mojang's and are not shipped: KI-5), so
// every sound here is made with Web Audio: nothing to download, nothing to license. The plugin says what happened
// ({"t":"sfx","k":"break","s":"wood"}, network/minexgather Sfx.java); steps, getting hurt and the coins of a sale come
// from the page's own state. One AudioContext, opened on the first key or click (browsers start audio only there).

/** The kinds the page knows: the plugin's (Sfx.java) and the page's own (step, hurt, coins). */
export const KINDS = ["dig", "hit", "break", "deny", "pickup", "eat", "drink", "hitmob", "kill", "cast", "bite", "catch", "gate", "chest", "chestclose", "buy", "quest", "click", "step", "hurt", "coins",
  // the poker table (0.3.22): your turn, 5 s left, cards dealt, chips in, a check, a fold, a pot won
  "turn", "tick", "deal", "chips", "check", "fold", "win"];
export const SURFACES = ["wood", "stone", "crop", "soft", "leaves"];
/** A hand dig knocks every DIG_MS until the block breaks or the dig stops; never longer than DIG_MAX_MS. */
export const DIG_MS = 240, DIG_MAX_MS = 8000;
/** A step every STEP_BLOCKS blocks walked on the ground (a stride; vanilla's is about the same). */
export const STEP_BLOCKS = 1.7;

const n = (dur, vol, f0, f1, { at = 0, type = "bandpass", q = 1 } = {}) => ({ v: "noise", dur, vol, f0, f1, at, type, q });
const t = (f, dur, vol, { at = 0, type = "sine", slide = 1 } = {}) => ({ v: "tone", f, dur, vol, at, type, slide });

/** Pure (tests): the voices of one sound, kind and surface; `r` (0..1) varies the pitch a little. */
export function recipe(kind, surface = "stone", r = 0.5) {
  const p = 1 + (r - 0.5) * 0.16;
  const knock = {
    wood: [t(150 * p, 0.13, 0.4, { slide: 0.5 }), t(540 * p, 0.06, 0.18, { type: "triangle", slide: 0.72 }), n(0.05, 0.32, 1300 * p, 650 * p, { q: 1.6 })],
    stone: [t(2050 * p, 0.035, 0.08, { type: "square", slide: 0.8 }), t(3100 * p, 0.08, 0.04, { type: "triangle" }), n(0.05, 0.3, 3600 * p, 2400 * p, { q: 4 }), t(240 * p, 0.07, 0.2, { slide: 0.7 })],
    crop: [n(0.07, 0.2, 2400 * p, 1200 * p, { q: 0.9 }), t(300 * p, 0.05, 0.06, { type: "triangle", slide: 0.7 })],
    soft: [n(0.09, 0.26, 700 * p, 300, { type: "lowpass", q: 0.7 }), t(170 * p, 0.08, 0.18, { slide: 0.7 })],
    leaves: [n(0.12, 0.2, 3000 * p, 1500 * p, { q: 0.7 }), n(0.08, 0.12, 5000 * p, 3000 * p, { type: "highpass", q: 0.6, at: 0.03 })],
  };
  const s = knock[surface] ? surface : "stone";
  switch (kind) {
    case "dig": case "hit": return knock[s];
    case "break": {
      const tail = s === "wood" ? [n(0.05, 0.2, 2600, 1800, { type: "highpass", at: 0.025 }), n(0.05, 0.18, 2600, 1800, { type: "highpass", at: 0.07 }), t(98 * p, 0.2, 0.3, { at: 0.02, slide: 0.6 })]
        : s === "stone" ? [0, 1, 2, 3].map((i) => n(0.07, 0.2, 1400, 500, { type: "lowpass", q: 0.7, at: 0.02 + i * 0.035 })).concat([t(160 * p, 0.18, 0.22, { slide: 0.6, at: 0.02 })])
          : s === "crop" ? [n(0.16, 0.22, 3000, 900, { q: 0.8, at: 0.02 })]
            : s === "leaves" ? [n(0.22, 0.2, 4200, 1400, { q: 0.6, at: 0.02 })]
              : [n(0.16, 0.26, 900, 250, { type: "lowpass", q: 0.7, at: 0.02 })];
      return knock[s].concat(tail);
    }
    case "deny": return [t(120, 0.09, 0.18, { type: "triangle", slide: 0.8 }), n(0.06, 0.1, 500, 300, { type: "lowpass" })];
    case "pickup": return [t(1180 * p, 0.07, 0.07, { type: "triangle", slide: 1.4 }), t(1760 * p, 0.09, 0.05, { type: "triangle", at: 0.05 })];
    case "eat": return [0, 1, 2].map((i) => n(0.07, 0.2, 1800, 700, { q: 1.2, at: i * 0.16 })).concat([t(200 * p, 0.06, 0.08, { at: 0.48, slide: 1.3 })]);
    case "drink": return [0, 1, 2].map((i) => t(380 + i * 40, 0.1, 0.08, { at: i * 0.15, slide: 1.5 }));
    case "hitmob": return [n(0.06, 0.3, 900 * p, 400, { type: "lowpass", q: 0.8 }), t(140 * p, 0.08, 0.25, { slide: 0.6 })];
    case "kill": return [n(0.3, 0.16, 600, 2400, { q: 0.8 }), t(660, 0.12, 0.06, { type: "triangle", at: 0.1 }), t(990, 0.18, 0.05, { type: "triangle", at: 0.18 })];
    case "cast": return [n(0.35, 0.12, 600, 3200, { q: 0.9 })];
    case "bite": return [n(0.18, 0.24, 1200, 400, { q: 0.8 }), t(520, 0.08, 0.06, { at: 0.02, slide: 0.7 })];
    case "catch": return [n(0.2, 0.22, 1600, 500, { q: 0.8 }), t(784, 0.12, 0.07, { type: "triangle", at: 0.12 }), t(1175, 0.2, 0.06, { type: "triangle", at: 0.2 })];
    case "gate": return [t(180 * p, 0.1, 0.25, { slide: 0.6 }), n(0.06, 0.2, 1100, 600, { q: 1.5 }), t(620 * p, 0.05, 0.08, { type: "triangle", at: 0.06 })];
    case "chest": return [n(0.25, 0.1, 400, 1400, { q: 1.2 }), t(220, 0.12, 0.12, { at: 0.18, slide: 0.7 })];
    case "chestclose": return [t(200, 0.12, 0.2, { slide: 0.6 }), n(0.05, 0.16, 900, 500, { q: 1.2 })];
    case "buy": return [t(1568, 0.12, 0.07, { type: "triangle" }), t(2093, 0.25, 0.07, { type: "triangle", at: 0.09 })].concat([0, 1, 2, 3, 4].map((i) => t(2300 + i * 260, 0.05, 0.035, { at: 0.18 + i * 0.05 })));
    case "coins": return [0, 1, 2, 3, 4, 5, 6].map((i) => t(2200 + ((i * 397) % 1500), 0.05, 0.04, { at: i * 0.06 })).concat([t(2093, 0.4, 0.06, { type: "triangle", at: 0.42 })]);
    case "quest": return [[523, 0], [659, 0.12], [784, 0.24], [1047, 0.36]].map(([f, at]) => t(f, 0.5, 0.09, { type: "triangle", at }));
    case "turn": return [t(988, 0.35, 0.12, { type: "triangle" }), t(1319, 0.5, 0.12, { type: "triangle", at: 0.14 })];
    case "tick": return [t(1760, 0.04, 0.1, { type: "square" }), t(1760, 0.04, 0.1, { type: "square", at: 0.18 })];
    case "deal": return [0, 1].map((i) => n(0.09, 0.22, 3200 * p, 1800, { q: 0.8, at: i * 0.11 }));
    case "chips": return [0, 1, 2].map((i) => t(2600 + i * 330 * p, 0.06, 0.06, { type: "triangle", at: i * 0.05 })).concat([n(0.05, 0.12, 4000, 2500, { q: 2, at: 0.02 })]);
    case "check": return [t(170 * p, 0.09, 0.3, { slide: 0.6 }), t(170 * p, 0.09, 0.3, { slide: 0.6, at: 0.13 })];
    case "fold": return [n(0.16, 0.16, 1400 * p, 600, { type: "lowpass", q: 0.7 })];
    case "win": return [[523, 0], [659, 0.1], [784, 0.2], [1047, 0.3], [1319, 0.42]].map(([f, at]) => t(f, 0.45, 0.09, { type: "triangle", at }));
    case "click": return [t(880, 0.05, 0.06, { type: "triangle" }), t(1320, 0.06, 0.05, { type: "triangle", at: 0.035 })];
    case "step": return s === "stone" ? [n(0.04, 0.12, 2200 * p, 1400, { q: 2 }), t(200 * p, 0.04, 0.06, { slide: 0.7 })]
      : s === "wood" ? [t(170 * p, 0.06, 0.14, { slide: 0.6 }), n(0.03, 0.08, 1000, 600, { q: 1.5 })]
        : [n(0.07, 0.13, 900 * p, 350, { type: "lowpass", q: 0.7 })];
    case "hurt": return [t(330, 0.09, 0.12, { type: "square", slide: 0.7 }), n(0.08, 0.16, 900, 400, { type: "lowpass" }), t(220, 0.12, 0.08, { type: "square", at: 0.06, slide: 0.7 })];
    default: return [];
  }
}

/** Pure (tests): the volume 0..1 a page keeps (localStorage "gather.sfx", 0..100; 80 by default). */
export function volumeOf(stored) {
  const v = Number(stored);
  return stored == null || stored === "" || !Number.isFinite(v) ? 0.8 : Math.max(0, Math.min(1, v / 100));
}
/** Pure (tests): steps due after walking from `a` to `b` ([x, y, z]) with `carry` blocks already walked: {steps, carry}.
 *  Only on the flat (a climb or a fall is not a step) and never more than 2 a frame (a teleport is not a walk). */
export function stepsFor(a, b, carry = 0) {
  if (!a || !b) return { steps: 0, carry: 0 };
  const d = Math.hypot(b[0] - a[0], b[2] - a[2]), dy = Math.abs(b[1] - a[1]);
  if (d > 3 || dy > 0.6) return { steps: 0, carry: 0 };
  if (dy > 0.08) return { steps: 0, carry };
  let c = carry + d, s = 0;
  while (c >= STEP_BLOCKS && s < 2) { c -= STEP_BLOCKS; s++; }
  return { steps: s, carry: c };
}

/** createSfx(): play(kind, surface), dig(surface), digStop(), volume(v). Does nothing without Web Audio. */
export function createSfx({ AudioCtx = globalThis.AudioContext || globalThis.webkitAudioContext, storage = globalThis.localStorage } = {}) {
  let ctx = null, master = null, noiseBuf = null, digTimer = null, digUntil = 0;
  let vol = 0.8;
  try { vol = volumeOf(storage?.getItem("gather.sfx")); } catch {}
  function ensure() {
    if (ctx || !AudioCtx) return ctx;
    try {
      ctx = new AudioCtx();
      master = ctx.createGain(); master.gain.value = vol;
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 5;
      master.connect(comp); comp.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch { ctx = null; }
    return ctx;
  }
  function voice(v, when) {
    const g = ctx.createGain(), at = when + v.at;
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v.vol, at + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, at + v.dur);
    g.connect(master);
    if (v.v === "tone") {
      const o = ctx.createOscillator();
      o.type = v.type; o.frequency.setValueAtTime(v.f, at);
      if (v.slide !== 1) o.frequency.exponentialRampToValueAtTime(Math.max(20, v.f * v.slide), at + v.dur);
      o.connect(g); o.start(at); o.stop(at + v.dur + 0.05);
    } else {
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
      s.buffer = noiseBuf; f.type = v.type; f.Q.value = v.q;
      f.frequency.setValueAtTime(v.f0, at); f.frequency.exponentialRampToValueAtTime(Math.max(40, v.f1), at + v.dur);
      s.connect(f); f.connect(g); s.start(at, Math.random() * 0.5); s.stop(at + v.dur + 0.05);
    }
  }
  function play(kind, surface) {
    if (vol <= 0 || !ensure()) return;
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    try { const when = ctx.currentTime + 0.005; for (const v of recipe(kind, surface, Math.random())) voice(v, when); } catch {}
  }
  function digStop() { if (digTimer) clearInterval(digTimer); digTimer = null; }
  function dig(surface) {
    digStop();
    play("dig", surface);
    digUntil = performance.now() + DIG_MAX_MS;
    digTimer = setInterval(() => { if (performance.now() > digUntil) digStop(); else play("dig", surface); }, DIG_MS);
  }
  /** On the first key or click: browsers open audio only inside one. */
  function unlock() { if (ensure() && ctx.state === "suspended") ctx.resume().catch(() => {}); }
  function volume(v) {
    vol = Math.max(0, Math.min(1, v));
    try { storage?.setItem("gather.sfx", String(Math.round(vol * 100))); } catch {}
    if (master) master.gain.value = vol;
  }
  return { play, dig, digStop, unlock, volume, get vol() { return vol; } };
}
