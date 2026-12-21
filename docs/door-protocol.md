# Door protocol v1 (public specification)

This is the protocol a community door uses with MineX, as implemented in this repository's `door/` package and on
MineX's side. It is published so operators and reviewers can check what a door can and cannot do.
It does not grant access to MineX: every door is registered and approved by MineX by hand.

## Principle

**A door is untrusted by design.** Its operator controls every byte the door's website serves and can change this
package. The protocol therefore gives a door nothing it could reuse against a player or against MineX:

- no MineX password, email, one-time code, session cookie or wallet data ever reaches the door;
- in the **link door** tier (the one that works today) the door receives nothing back at all: not even the player's name;
- the door serves no game files and relays no game traffic;
- the door's own key signs only its heartbeat; it cannot approve anything about players, items or money.

Sensitive actions (wallet, market, withdrawals, account changes, item claims) happen only on MineX's official
websites with their own authentication. A door session cannot reach them.

## Two tiers

| Tier | The door serves | The game runs | Status |
| --- | --- | --- | --- |
| Link door | its own landing page with a Play link | on MineX's own website | Implemented, behind manual approval |
| Thin game door | its own page and a loader | inside the door's page | Pilot protocol only, not for players |

No tier copies the game build. The build contains material that may be served only by MineX, so a door links to it
instead of hosting it.

## Link door flow

1. The door's page links to `https://map.minex.gg/horizon/door/enter?door=<door id>` (a normal top-level link).
2. MineX checks that the door id is registered and active. The first response is a small MineX page that reloads
   itself once: MineX's session cookie is `SameSite=Strict`, so a visit that starts on another site arrives without it,
   and this same-site reload brings it.
3. If the player is not signed in, MineX's own sign-in cards open on MineX's website and then return to the same request.
4. MineX shows its consent page: **"You are entering MineX through <door name>"**, the door's host, the player's own name,
   Continue and Cancel. The door's name and host come from MineX's registry, never from the door. The page runs no
   script, cannot be framed and sends no referrer.
5. **Continue**: MineX keeps a short-lived grant (door and player) and gives the browser only its random id, in an
   HttpOnly cookie limited to MineX's game path. The browser goes to MineX's game page. **Cancel**: back to the door's
   registered return URL.
6. The game connection, from MineX's own page, carries that grant. MineX attributes it to the door: the door's limits,
   suspension and statistics apply, and the session is limited to the London world.

Nothing is sent back to the door. A door operator who changes this package can only change its own page.

## Thin game door (pilot)

OAuth 2.1 authorization code with PKCE (S256), a public client, an exact registered redirect URI, then a one-use play
ticket. Messages:

| Step | Request | Answer |
| --- | --- | --- |
| Authorize | `GET /horizon/door/authorize?door&redirect_uri&state&code_challenge&code_challenge_method=S256&response_type=code` | the same reload, sign-in and consent as above, plus a privacy note (the game would run in the door's page, so the door could see what the player does and types in the game) |
| Callback | `303 <redirect_uri>?code&state&iss` (`iss` = MineX's origin, RFC 9207) | Cancel: `error=access_denied` |
| Token | `POST /horizon/door/token` with `code`, `code_verifier` (CORS only for the door's registered origin) | `{ticket, token_type, expires_in: 30, player, realm: "london", subprotocol}`; no refresh token |
| Game socket | `WebSocket wss://map.minex.gg/horizon/ws?door=<id>` with subprotocols `minex-door-v1` and `mxt.<ticket>` | the ticket is never put in a URL |

Lifetimes and rules: the code is random (256 bits), valid 60 seconds, usable once, bound to the door, the redirect URI,
the challenge and the player; a second use revokes what the first use produced. The ticket is signed by a MineX service
key, valid 30 seconds, usable for one game login, bound to the door's origin and to London, and recorded by MineX so it
can be revoked at once. Its claims: issuer, audience (door id), subject (player), scope `play`, realm, origin, issued,
expiry, a unique id.

The pilot page in this package (`/pilot/thin`, off unless `thinPilot` is true) proves the protocol with one Minecraft
status request over the door socket. It does not start the game: a browser game engine needs its worker scripts on the
page's own origin, and a door must not host the game files.

## Keys

| Key | Held by | Used for |
| --- | --- | --- |
| MineX root key | MineX (offline from the game servers where possible) | signs the list of MineX's current signing keys, with an expiry |
| MineX registry key | MineX | signs the registry of doors; a registry not signed by a listed key is ignored |
| MineX service key | MineX's game bridge | signs play tickets and heartbeat answers |
| Door key (Ed25519) | each door operator; MineX stores only the public half | signs the door's heartbeat |

A door pins only MineX's **root public key** (`rootKey` in `door.config.json`). It fetches the key list from
`/horizon/door/keys`, checks it against the root key and its expiry, and checks heartbeat answers against a service key
from that list. MineX can rotate its signing keys without any change on a door.

The key list may also carry `origins`: MineX's official origins, signed by the root key. A door tries its configured
`minexOrigin`, then `minexOrigins`, then these, and uses the first that answers with valid signatures for its heartbeat
and its Play link. A domain someone else takes over cannot pass that check. See [official fallback domains](official-domains.md).

## Heartbeat

`GET /horizon/door/status` with headers `x-minex-door` (door id), `x-minex-door-time` (Unix seconds, within two minutes)
and `x-minex-door-signature` (Ed25519 by the door key over `minexdoor-req1\nGET\n/horizon/door/status\n<id>\n<time>`).
The answer is a signed envelope `{body, signature, key}` whose body is `{door, status, tiers, at, echo}`; `echo` must equal
the time the door sent. The door shows **Play** only while the status is `active`; otherwise its page explains
"pending approval", "closed by MineX" or "checking". The heartbeat tells MineX the door is up; it carries no player data.

## Registry, limits and suspension

MineX registers each door by hand: id, name, one exact HTTPS origin, a return URL, the tiers it may use, the door's
public key, a status (`pending`, `active`, `suspended`) and limits (players at once, new sessions per hour).
A suspended door's live games close within seconds (close code 4402) and its links stop working.
Door session close codes: 4401 not authorised, 4402 door closed, 4403 not allowed (another world, the door full),
4410 MineX session ended.

## What a door session cannot reach

Item and collectible claims, rewards, wallet or account data, paid AI characters, the SMP world and the visitor stage
are refused for door sessions in one place on MineX's side. Door origins are never accepted by MineX's ordinary game
endpoints.

## Honest limits

- This protocol makes a modified door harmless to accounts and items; it does not make an operator trustworthy. A door
  can still show misleading text on its own page; MineX's consent page shows MineX's own words.
- Openly licensed code can be copied. What cannot be taken is access to MineX's worlds, accounts, brand and registry.
- A phishing site can imitate any login page. MineX never asks for a code or email on a door; players should check
  the address bar.
