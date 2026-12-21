# Official fallback domains

A door helps when a **community's** website goes down: players use another door. It does not help when **MineX's own
domain** goes down, because every door sends players to MineX's official origin for sign-in, consent and the game.
This page covers that second case.

## What depends on MineX's domain today

| Step | Where it happens |
| --- | --- |
| A door's heartbeat and key list | `https://map.minex.gg/horizon/door/...` |
| Play, sign-in and consent | `https://map.minex.gg` |
| The game page and its connection | `https://map.minex.gg`, `wss://map.minex.gg` |
| The web client proposal | `wss://play.minex.gg`, sign-in on `minex.gg` |

All of these are names under one registered domain. If that domain stops resolving, every door shows
"Checking with MineX" and no door can open the game, even though MineX's servers are still running.

## Fallback origins (door side, in this repository)

- `minexOrigins` in `door.config.json`: up to five other official origins, tried in order after `minexOrigin`.
- MineX's key list (`/horizon/door/keys`) may carry `origins`: the official origins MineX currently uses, **signed by the
  root key** like the rest of the list. A door keeps them in `known-origins.json` beside its key and tries them too.
- The heartbeat uses the first origin that answers with valid signatures. The Play link and the "MineX's own website" link
  point to that origin.

Someone who takes over a MineX domain cannot sign a key list with MineX's root key, so the door skips that origin and
cannot be pointed anywhere else. The door still holds no credential and learns nothing about players.

## What MineX's side needs (not in this repository)

A fallback origin works only if MineX's own services accept it as official. Before listing one:

1. **A second registered domain** that is not a subdomain of the first, held with a different registrar if possible.
2. **TLS certificates** for its game and door hostnames.
3. **The door endpoints** (`/horizon/door/keys`, `/status`, `/enter`) served on it, with the `origins` field in the signed key list.
4. **Sign-in on that origin**: the session cookie is per site, so players sign in again on the new domain. The account
   service and any sign-in provider must allow the new origin and its return URLs.
5. **Game connections**: the game page and WebSocket must accept the new origin (origin checks, CORS, content security
   policy). Door sessions stay attributed to the door as before.
6. **Java players**: a second hostname for the proxy, accepted by its host rules, gives Java players a way in too.

## Same machine, a second IP or a second VPS

| Threat | Second domain, same machine and IP | Second IP on the same machine | Second VPS elsewhere |
| --- | --- | --- | --- |
| The domain is suspended or stops resolving | Covered | Covered | Covered |
| One IP is blocked by a network or flooded | Not covered | Covered if the other IP is not blocked | Covered |
| The hosting provider suspends the machine | Not covered | Not covered | Covered only if it can reach the game, or runs it |
| Anyone can link the two domains | Yes, same IP | Often, same network range | Harder |

A second domain on the same machine is cheap and covers the first row. Putting a proxy in front of the web origins
hides the machine's address for browser traffic; Java traffic needs its own proxy for that.

## Order of work

1. MineX's side: second domain, certificates, door endpoints, sign-in and game origin checks (list above).
2. MineX's own door on the second domain, the first door to be activated.
3. Add `origins` to the signed key list; existing doors pick it up at their next heartbeat.
4. Only then describe doors publicly as a way in when a MineX domain is unavailable.
