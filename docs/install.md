# Install a MineX door

A door is your community's own landing page with a **Play** button that sends players to MineX's own website.
It holds no MineX credentials and serves no game files. It works only after MineX approves it.
The protocol is described in [door-protocol.md](door-protocol.md).

## 1. What you need

- A small Linux VPS (any provider; the door uses a few MB of memory) and a domain or subdomain pointing at it.
- Node.js 20 or later (`node --version`). The door has no dependencies to install.
- Git, and a reverse proxy for HTTPS (Caddy or nginx; examples below).
- From MineX: **your door id** and **MineX's root public key** (both public values). You receive them when MineX
  reviews your request (see [pilot.md](pilot.md)).

## 2. Get the package

```bash
sudo mkdir -p /opt/minex-door && sudo chown "$USER" /opt/minex-door
git clone https://github.com/MineX-server/minex-community-web.git /opt/minex-door
cd /opt/minex-door
node --test door/test/door.test.mjs
```

## 3. Configure

```bash
cp door/door.config.example.json door/door.config.json
```

Edit `door/door.config.json`:

| Field | Value |
| --- | --- |
| `doorId` | the id MineX gave you |
| `name`, `tagline`, `about`, `lang` | your community's words (plain text; `lang` is `en` or `es` for the built-in texts) |
| `minexOrigin` | `https://map.minex.gg` |
| `minexOrigins` | optional: MineX's other official origins, tried if the first is down ([fallback domains](official-domains.md)); a door also learns them from MineX's signed key list |
| `ownOrigin` | your door's public address, e.g. `https://door.example.invalid` (no path, no trailing slash) |
| `rootKey` | MineX's root public key (43 characters) |
| `port`, `host` | where the door listens behind the proxy, e.g. `8790` on `127.0.0.1` |
| `thinPilot` | `false` (a protocol test page; leave it off unless MineX asks for a pilot test) |

## 4. Make the door's key and send MineX the public half

```bash
node door/door.mjs keygen --config door/door.config.json
```

This writes `door/door-key.pem` (mode 0600; keep it private, back it up) and prints the **public key**. Send MineX:
your door id, `ownOrigin`, the return URL (normally `ownOrigin` + `/`) and that public key. Never send the key file.

## 5. Run it as a service (systemd example)

```ini
# /etc/systemd/system/minex-door.service
[Unit]
Description=MineX community door
After=network-online.target

[Service]
User=minexdoor
WorkingDirectory=/opt/minex-door
ExecStart=/usr/bin/node door/door.mjs start --config door/door.config.json
Restart=on-failure
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
ReadOnlyPaths=/opt/minex-door
PrivateTmp=true

[Install]
WantedBy=multi-user.target
```

```bash
sudo useradd --system --home /opt/minex-door minexdoor
sudo chown -R minexdoor /opt/minex-door
sudo systemctl daemon-reload && sudo systemctl enable --now minex-door
```

## 6. HTTPS with a reverse proxy

Caddy (`Caddyfile`), which obtains certificates by itself:

```text
door.example.invalid {
	reverse_proxy 127.0.0.1:8790
	header Strict-Transport-Security "max-age=31536000"
}
```

nginx (a server block in your site configuration; certificates from your usual tool):

```nginx
server {
    listen 443 ssl;
    server_name door.example.invalid;
    ssl_certificate     /etc/letsencrypt/live/door.example.invalid/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/door.example.invalid/privkey.pem;
    add_header Strict-Transport-Security "max-age=31536000" always;
    location / {
        proxy_pass http://127.0.0.1:8790;
        proxy_set_header Host $host;
    }
}
```

The door sets its own security headers (a strict Content-Security-Policy, no framing, no referrer). Do not add scripts
or third-party trackers to the landing page: players trust it to send them to MineX.

## 7. Check it

```bash
curl -s http://127.0.0.1:8790/health          # {"ok":true,"door":"...","status":"..."}
node door/door.mjs check --config door/door.config.json
curl -sI https://door.example.invalid/ | grep -i content-security-policy
```

`status` is `pending` until MineX activates your door, `active` afterwards. While pending, the page explains it and
the Play button stays off. Then open your door in a browser, press **Play**: you should land on MineX's own page that
says "You are entering MineX through <your name>".

## 8. Update

```bash
cd /opt/minex-door && git pull --ff-only && node --test door/test/door.test.mjs && sudo systemctl restart minex-door
```

Your `door.config.json` and `door-key.pem` are not tracked by Git and survive updates.

## 9. Uninstall

```bash
sudo systemctl disable --now minex-door
sudo rm /etc/systemd/system/minex-door.service
sudo rm -rf /opt/minex-door
```

Tell MineX so it can remove your door from its registry.

## Troubleshooting

| Symptom | Cause and fix |
| --- | --- |
| `status: unknown` with "not signed by the pinned MineX root key" | `rootKey` is wrong or outdated: ask MineX for the current root key |
| `status: pending` | MineX does not know your door or its key yet, or has not activated it |
| `status: unknown` with "fetch failed" | the VPS cannot reach `minexOrigin` (DNS, firewall) |
| The MineX page says "This door link is not valid" | your door id is wrong, the door is not active, or MineX suspended it |
| `config:` errors at start | the messages name each wrong field |
| `EADDRINUSE` | another program uses the port: change `port` and the proxy |
