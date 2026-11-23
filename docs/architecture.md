# Architecture and trust boundaries

This page describes the trust boundaries and the protocol as implemented in Door protocol v1.
The detailed message flow is in [door-protocol.md](door-protocol.md); installation is in [install.md](install.md).
MineX's side is built and kept off until MineX approves a door by hand.

## Shared service, community hosting

The community hosts a website: its own landing page and the door server in `door/`.
In the implemented tier (the **link door**) the game page and its engine are served by MineX itself; the community hosts no game files.
The browser connects to the shared MineX game service.
World simulation, account records, character state, and permissions stay central.
The VPS does not receive an independent game server or a copy of the account database.

The browser should connect directly to the published central game endpoint.
A community VPS does not need to relay every game packet merely because it serves the frontend.
Any future relay requires an explicit transport design and does not gain authority to identify players or approve operations.

## Separate three permissions

| Permission | Authority | What the community receives |
| --- | --- | --- |
| Account access | Official MineX account service | A limited result from the approved sign-in flow |
| Game connection | Central admission service | A short-lived permission scoped to the installation and game session |
| Sensitive operation approval | Official authorization service and applicable wallet authorization | A minimal status result |

In Door protocol v1 the link door receives none of these: the account step and the game connection both happen on MineX's own website, attributed to the door by MineX.
The thin-door pilot (the game inside the community's page) receives a 30-second, one-use play ticket for one player and the London world only.
The endpoints are listed in [door-protocol.md](door-protocol.md); they answer only for doors MineX has registered and activated.

## Player journey

The player starts on a community website and enters account credentials only on an official account origin.
After sign-in, the browser returns through a registered callback for that community.
The callback and installation identity are checked centrally.
The browser receives limited game access, not an official account session that the community can reuse elsewhere.

A sensitive action opens an official approval page in a separate top-level browser context.
That page shows the operation details obtained from MineX.
The execution service must verify authorization for the exact operation before producing effects.
An installation credential, game session, IP address, or copied public request identifier is insufficient.

## Assume the frontend can be replaced

The operator can change HTML, scripts, styles, and client files.
They can see data delivered to their application and can display misleading interfaces.
Client minification, obfuscation, a manifest hash supplied by that client, and an approved domain do not make the operator trustworthy.

The protocol must limit the authority exposed to that application.
Private wallet implementation and service credentials are never part of the distribution.
The official approval remains independent of the community's visible confirmation button.
Account and approval pages remain necessary even if the official playable website is retired.

## Admission and operation

During the pilot, MineX reviews each operator and installation before activation.
Registered domains and installation identities are managed by the central service.
Any central credential is restricted to its stated installation capability; it does not grant general account creation or financial API access.
Limits are applied centrally and may combine installation, operator, destination, and global budgets.
Changing local configuration does not increase those limits.

Suspension can prevent new connections and, according to the selected policy, end active sessions.
Suspending an installation does not delete players' accounts or alter ownership of their wallets.
Closing a website cannot erase copies of an openly distributed package.

## Event continuity

An event session must not silently move to another game mode after a timeout.
The player should see a clear reconnect or exit choice that preserves the intended event destination.
Failures of account or approval services should not create a misleading successful game connection.

## As implemented (Door protocol v1)

| Boundary | Implementation |
| --- | --- |
| Door identity | MineX's registry, signed by a MineX registry key that a MineX root key vouches for; one HTTPS origin per door; status pending, active or suspended |
| Door's own key | Ed25519, made at install; signs only the door's heartbeat; MineX keeps the public half |
| Sign-in | only on MineX's website; a same-site reload handles MineX's `SameSite=Strict` cookie; MineX's own sign-in cards |
| Consent | MineX's page: "You are entering MineX through <door>", the door's host and the player's name from MineX's records; no script, no framing, no referrer |
| Game access (link door) | a grant held by MineX; the browser keeps only its id in an HttpOnly cookie for MineX's game path; nothing returns to the door |
| Game access (thin pilot) | OAuth 2.1 code with PKCE, then a 30-second one-use ticket carried in the WebSocket subprotocol, bound to the door's origin, the player and London |
| Limits | per door: players at once and new sessions per hour; per IP rate limits on the sign-in and token steps |
| Suspension | live door games close within seconds; the door's page shows "Closed by MineX" at its next heartbeat |
| Sensitive routes | refused for door sessions in one place on MineX's side (claims, rewards, wallet or account data, paid AI characters, the SMP world) |

## Distribution boundary

This repository contains original documentation, the preview, the door server and tools, under the MIT License.
It contains no game files, and a door never copies, mirrors or proxies them: the game build includes material that only MineX may serve.
Public code can be reused under its license; access to MineX remains a separate service decision.
