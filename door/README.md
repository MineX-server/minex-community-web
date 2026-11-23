# door/

The MineX door server: your community's landing page with a Play button that sends players to MineX's own website.
No dependencies, Node.js 20 or later. It holds no MineX credentials and serves no game files.

| File | What |
| --- | --- |
| `door.mjs` | the server and its commands: `keygen`, `public-key`, `check`, `start` |
| `lib.mjs` | configuration rules, signature checks, security headers, the landing page |
| `door.config.example.json` | copy to `door.config.json` (not tracked) and fill in |
| `public/door.css` | the landing page's style (change it freely) |
| `public/thin-core.js`, `public/thin.js` | the thin-door protocol pilot page (`/pilot/thin`), off unless `thinPilot` is true |
| `test/door.test.mjs` | `node --test door/test/door.test.mjs` |

Install: [docs/install.md](../docs/install.md). Protocol: [docs/door-protocol.md](../docs/door-protocol.md).
