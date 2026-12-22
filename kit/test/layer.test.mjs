// MineX's page layer for community copies (kit/minex-layer/public/): the security rules it must keep.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { checkConfig, isEntrance, wrapSockets, socketPath, engineArgs } from "../minex-layer/public/community.js";
import { authorizeUrl, checkAnswer, checkTicket, SUBPROTOCOL } from "../minex-layer/public/door-signin.js";
import { marketOptions, marketLink, NPC_ACTIONS } from "../minex-layer/public/gather-web.js";
import { messageFor } from "../minex-layer/public/community-menu.js";

const LAYER = join(dirname(fileURLToPath(import.meta.url)), "../minex-layer/public");
const files = (dir) => readdirSync(dir).flatMap((n) => statSync(join(dir, n)).isDirectory() ? files(join(dir, n)) : [join(dir, n)]);
const texts = files(LAYER).filter((f) => /\.(js|html|json)$/.test(f)).map((f) => [f, readFileSync(f, "utf8")]);
const GOOD = { door: "my-door", entrance: "wss://play.minex.gg", signIn: "https://minex.gg", name: "Our Club", engine: { minexPatches: 1 } };

test("the config takes only MineX's https and wss origins, never a path, a query or plain http", () => {
  const c = checkConfig(GOOD);
  assert.equal(c.host, "play.minex.gg:443");
  assert.equal(c.api, "https://play.minex.gg");
  assert.equal(c.minexEngine, true);
  for (const bad of [{ entrance: "ws://play.minex.gg" }, { entrance: "wss://play.minex.gg/x" }, { signIn: "http://minex.gg" },
    { signIn: "https://minex.gg/?a=1" }, { door: "Bad Door" }, { door: "" }]) assert.equal(checkConfig({ ...GOOD, ...bad }), null);
  assert.equal(checkConfig(null), null);
});

test("the socket path names the door and Gather, and never carries a ticket", () => {
  assert.equal(socketPath("my-door"), "/horizon/ws?door=my-door&realm=smp&via=gather");
  assert.doesNotMatch(socketPath("my-door"), /mxt|ticket/);
});

test("the ticket goes once, only to the entrance's socket", () => {
  const made = [];
  const scope = { WebSocket: class { constructor(url, p) { made.push([url, p]); } addEventListener() {} } };
  const s = wrapSockets("wss://play.minex.gg", { scope });
  s.arm(["minex-door-v1", "mxt.abc"]);
  new scope.WebSocket("wss://elsewhere.example/ws");
  new scope.WebSocket("wss://play.minex.gg:443/horizon/ws?door=d");
  new scope.WebSocket("wss://play.minex.gg:443/horizon/ws?door=d");
  assert.deepEqual(made, [["wss://elsewhere.example/ws", undefined], ["wss://play.minex.gg:443/horizon/ws?door=d", ["minex-door-v1", "mxt.abc"]],
    ["wss://play.minex.gg:443/horizon/ws?door=d", undefined]]);
  assert.equal(isEntrance("ws://play.minex.gg/x", "wss://play.minex.gg"), false);
  assert.equal(isEntrance("wss://play.minex.gg:8443/x", "wss://play.minex.gg"), false);
});

test("sign-in happens on MineX's page with PKCE, and only this tab's answer from MineX counts", () => {
  const u = new URL(authorizeUrl({ signIn: "https://minex.gg", door: "my-door", own: "https://club.example" }, "S", "C"));
  assert.equal(u.origin + u.pathname, "https://minex.gg/horizon/door/authorize");
  assert.equal(u.searchParams.get("redirect_uri"), "https://club.example/minex-return.html");
  assert.equal(u.searchParams.get("code_challenge_method"), "S256");
  const stored = { state: "S", verifier: "V", at: Date.now() };
  const code = "a".repeat(43);
  assert.equal(checkAnswer(`?state=S&iss=https://minex.gg&code=${code}`, stored, { signIn: "https://minex.gg" }).ok, true);
  assert.equal(checkAnswer(`?state=X&iss=https://minex.gg&code=${code}`, stored, { signIn: "https://minex.gg" }).error, "state");
  assert.equal(checkAnswer(`?state=S&iss=https://evil.example&code=${code}`, stored, { signIn: "https://minex.gg" }).error, "issuer");
  assert.equal(checkAnswer(`?state=S&iss=https://minex.gg&code=${code}`, { ...stored, at: 0 }, { signIn: "https://minex.gg" }).error, "expired");
  assert.deepEqual(checkTicket({ ticket: "mxd1.abc.def", player: "Steve" }).protocols, [SUBPROTOCOL, "mxt.mxd1.abc.def"]);
  assert.equal(checkTicket({ ticket: "mxd1.abc.def", player: "a b" }), null);
  assert.equal(checkTicket({ ticket: "x", player: "Steve" }), null);
});

test("the USD market only opens MineX Scan, in a tab this page cannot reach; no wallet screen", () => {
  assert.equal(marketLink({ intent: "sell", network: "mainnet-beta" }), "https://scan.minex.gg/gather?view=market&action=sell&test=0");
  assert.equal(marketLink({ intent: "buy", network: "devnet" }), "https://scan.minex.gg/gather?view=market&action=buy&test=1");
  for (const bad of [{ intent: "sell", network: "devnet-local" }, { intent: "buy&price=1", network: "devnet" }, { intent: "sell", network: "x" }, null])
    assert.equal(marketLink(bad), null);
  const opt = marketOptions({ intent: "buy", network: "mainnet-beta", choose: true, url: "https://evil.example", amount: "100" });
  assert.equal(new URL(opt.href).origin, "https://scan.minex.gg");
  assert.equal(opt.coins, "/gather coins buy");
  assert.ok(!Object.hasOwn(NPC_ACTIONS, "items"));
  for (const [, cmd] of Object.values(NPC_ACTIONS)) assert.doesNotMatch(cmd, /mxopen|wallet/);
  const gw = readFileSync(join(LAYER, "gather-web.js"), "utf8");
  assert.match(gw, /link\.rel = "noopener noreferrer"/);
  for (const [f, t] of texts) {
    for (const bad of [/127\.0\.0\.1/, /localhost/, /mxopen items/, /\/api\/account/, /\/api\/wallet/, /\/horizon\/diag/])
      assert.doesNotMatch(t, bad, `${f}: ${bad}`);
  }
});

test("nothing whose licence covers only MineX's own site is in the layer", () => {
  for (const f of files(LAYER)) assert.doesNotMatch(f.toLowerCase(), /watut|punchy|\.mxp$|gather-films|npcs\//);
  for (const [f, t] of texts) assert.doesNotMatch(t, /punchy\.mxp|watut\/sheet|presence\.js/, f);
});

test("the page limits where it can send data, and engine flags match the engine", () => {
  const html = readFileSync(join(LAYER, "index.html"), "utf8");
  assert.match(html, /connect-src 'self' https:\/\/play\.minex\.gg wss:\/\/play\.minex\.gg https:\/\/minex\.gg/);
  assert.match(html, /form-action 'none'/);
  assert.ok(!engineArgs({ minexEngine: false, api: "https://play.minex.gg" }).includes("--join-pacing"));
  assert.ok(engineArgs({ minexEngine: true, api: "https://play.minex.gg" }).includes("--profile-proxy"));
  assert.match(messageFor("signing"), /MineX's window/);
});
