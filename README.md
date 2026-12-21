# MineX Community Web

**Building open-source community websites for one shared MineX game.**

[Español](README.es.md) · [Project brief](docs/project-brief.md) · [Roadmap](docs/roadmap.md)

The idea is simple: a community runs a MineX website on its own VPS or domain. Players open that website, sign in through MineX, and join the same MineX worlds as everyone else. Their account, character, and progress stay with MineX.

Think of each VPS as another **doorway** to the same game in the cloud. It hosts the website; it does not run a new MineX world or a blockchain node.

*A shared world should be bigger than any one website that opens it.*

> **What works today:** this repository has the **door package** (`door/`): a small Node.js server that serves your community's own landing page with a **Play** button. Play sends the player to MineX's own website, where they sign in and play in the shared London world. The protocol behind it ([door protocol](docs/door-protocol.md)) is built on MineX's side and tested end to end on a test machine, **behind manual approval**: a door works only after MineX registers and activates it, and MineX has not opened this to the public yet. The game itself runs on MineX's website, not on your VPS; hosting the game inside a community page (a "thin door") exists only as a protocol pilot. The older installation preview is still here.

## How it works

1. A community installs the door package on its VPS ([install guide](docs/install.md); an operator's Claude can follow the included `minex-door` skill).
2. A player visits that community's website and presses Play.
3. MineX's own page says "You are entering MineX through <your community>", and the player signs in there if needed.
4. The game opens on MineX's website, in the same world as everyone else. The community's site never sees the player's email, code, cookie or wallet.

MineX runs the shared game, accounts, and sensitive services. A community website can welcome players, but it cannot approve account or wallet actions for them.

## Why many doors?

The goal is for anyone to be able to host a doorway on their own VPS, rather than depending on MineX to run every website. Communities in different countries can choose where to host theirs.

If one website closes or becomes unavailable in a region, a player should be able to enter through another, provided the shared MineX service is reachable. They should find the same MineX account, character, progress, and wallet access. An existing player would not need to register again for each website; a new player would create one MineX account through the official sign-in flow.

That makes access less dependent on a single website and gives communities a real part in keeping MineX reachable. It does not make the shared game independent of MineX's servers. The aim is resilience at the web entrance while everyone still plays together.

**Today every door still goes through MineX's own domain** for sign-in and the game. A door keeps working when another community's site goes down, not when MineX's domain does. Doors can already fall back to other official MineX domains signed by MineX's key; MineX's side of that is the next step. See [official fallback domains](docs/official-domains.md).

## Try what exists now

You need Git and Python 3.10 or later. This starts a **preview page**, not the game:

```bash
git clone https://github.com/MineX-server/minex-community-web.git
cd minex-community-web
python3 tools/preview.py --port 8787
```

Open <http://127.0.0.1:8787> on that computer. Stop the preview with `Ctrl+C`.

To check the package:

```bash
python3 tools/check_public.py
python3 -m unittest discover -s tests -v
```

For an SSH tunnel to a VPS, follow the [VPS test plan](docs/vps-test-plan.md). The preview does not ask for a MineX password, wallet, or API key.

## What comes next

| Now | Goal |
| --- | --- |
| Door package, protocol and tests; MineX's side built and off until approval | Approved community doors open to players |
| [Community interest requests](https://github.com/MineX-server/minex-community-web/issues/new?template=pilot-request.yml) | Doors registered and activated by MineX |
| The game runs on MineX's website (link door) | Optionally, the game inside a community page, once the engine and licences allow it |

The [roadmap](docs/roadmap.md) lists the work and tests needed before we can say “install it and play.” [@MineX-server](https://github.com/MineX-server) is the first recorded interested operator. You can [add your community to the interest list](https://github.com/MineX-server/minex-community-web/issues/new?template=pilot-request.yml); a request does not activate a server by itself. See the [pilot process](docs/pilot.md).

## Two ways in

| Way in | Who serves the game page | Status |
| --- | --- | --- |
| **Door** (`door/`) | MineX | Built and tested; off until MineX approves a door. [Install guide](docs/install.md) |
| **Web client** | A community or a third party, connected to `wss://play.minex.gg` | Proposal; you cannot play this way yet. [Proposal, in Spanish](docs/portal/README.md) · [phase plan](docs/portal/08-plan-por-fases.md) |

## Why open source and Solana?

The goal is to make the **website hosting layer** reusable, so communities in different places can help people reach the same MineX game and its Solana-connected economy. The player's wallet remains tied to their MineX account, not to whichever community website they visit. This repository does not publish a wallet implementation, private API, or financial approval system. This is not a token or play-to-earn proposal.

Hosting can be spread across independent VPS providers. The worlds and account authority remain with MineX, so we describe this as **distributed web hosting**, not a fully decentralized game. The [project brief](docs/project-brief.md) separates the public work already done from the next milestones.

## Repository map

| Folder or file | What it is |
| --- | --- |
| [`docs/`](docs/README.md) | All documents, with an index |
| [`docs/portal/`](docs/portal/README.md) | Web client proposal (Spanish) |
| `door/` | Door package: landing page server and tests |
| `tools/` | `check_public.py` (keeps game files and secrets out), `check_site.py` (checks a live site), preview and packaging |
| `tests/` | Tests run on every push |
| `.claude/skills/` | Guides for an operator's Claude: `minex-door` and `minex-connect` |
| `.github/ISSUE_TEMPLATE/` | Community interest and web client request forms |
| [`SECURITY.md`](SECURITY.md) · [`TRADEMARKS.md`](TRADEMARKS.md) | Security reporting · use of names and logos |

## Contribute and learn more

Start with [CONTRIBUTING.md](CONTRIBUTING.md). See [architecture](docs/architecture.md), [testing](docs/testing.md), and [security reporting](SECURITY.md) for details. Never post passwords, OTPs, SSH keys, or wallet recovery information in an issue.

The original files in this repository use the [MIT License](LICENSE). The license does not grant rights to MineX branding, private services, or third-party game code and assets; see [TRADEMARKS.md](TRADEMARKS.md). This repository contains no game files, and a door never copies them: the game is served by MineX only.
