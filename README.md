# Munchkin Companion

A real-time web app for running Munchkin card-game sessions on a local network.
Players join via QR code or a 6-character code; a host/monitor device tracks
everyone's stats.

## Stack

| Layer        | Tech                                             |
| ------------ | ------------------------------------------------ |
| Framework    | [Deno Fresh](https://fresh.deno.dev) 2 (islands) |
| UI           | Preact + `@preact/signals`                       |
| Styling      | Tailwind CSS 4 + daisyUI 5                       |
| Build/dev    | Vite                                             |
| Database     | MongoDB (via the Deno `mongo` driver)            |
| Live updates | WebSocket, one room per game code                |

## Prerequisites

- [Deno](https://docs.deno.com) **≥ 2.1** (the lockfile is v5)
- [Docker](https://docs.docker.com/get-docker/) with Compose — used to run
  MongoDB

## Quick start

```bash
./start.sh
```

On a fresh clone this installs dependencies (`deno install`), starts MongoDB via
`docker compose`, waits until it is ready, then launches the app. Press `Ctrl+C`
to stop everything (MongoDB included).

Open the **Network URL** that is printed (e.g. `http://192.168.0.124:5173`) —
not `localhost` — so that other devices on the same Wi-Fi can reach the app and
the QR code resolves to your machine's LAN IP.

### dev vs prod

```bash
./start.sh               # dev: Vite, hot reload, port 5173
./start.sh prod          # prod: builds first, then serves on port 8000
./start.sh prod 9912     # either mode accepts a port as the second argument
```

For the containerised deployment the published port is `APP_PORT` instead.

**Live updates between devices only work in `prod`.** The Vite dev server passes
requests through Node middleware, which never sees WebSocket upgrades, so
`ctx.upgrade()` cannot work under `deno task dev` — the socket just hangs. Dev
falls back to polling the game every 3s, so the roster still updates, just less
promptly. Use `./start.sh prod` when actually playing.

In prod, `deno serve` prints `Listening on http://0.0.0.0:8000/`. That is the
_bind_ address, not a destination — some browsers show a blank page for it. Use
the `http://<lan-ip>:8000/` URL that `start.sh` prints just above it.

Prod serves a prebuilt snapshot from `_fresh/`, so `./start.sh prod` rebuilds on
every run; running `deno task start` by hand serves whatever was last built.

### Manual

```bash
deno install --allow-scripts   # required once: deno.json sets nodeModulesDir "manual"
docker compose up -d mongo     # MongoDB on 127.0.0.1:27017
deno task dev                  # app on :5173 (binds to the LAN via --host)
```

Use `docker compose up -d mongo` rather than `docker compose up -d`: the latter
also builds and starts the packaged `app` service, which is meant for
deployment, not dev.

### Configuration

Copy `.env.example` to `.env` (`./start.sh` writes one with generated MongoDB
credentials on first run). `.env` is gitignored.

| Variable                    | Default                     | Purpose                                                                                                   |
| --------------------------- | --------------------------- | --------------------------------------------------------------------------------------------------------- |
| `MONGO_USER`                | `munchkin`                  | MongoDB user. Compose creates it on first start.                                                          |
| `MONGO_PASSWORD`            | —                           | **Required.** Compose refuses to start without it, so the database is never left open.                    |
| `MONGO_URL`                 | `mongodb://127.0.0.1:27017` | Connection string. Compose builds an authenticated one for the container.                                 |
| `MONGO_DB`                  | `dbmunch`                   | Database name.                                                                                            |
| `MONGO_IMAGE_TAG`           | `4.4.18`                    | MongoDB image tag. `4.4.18` for Raspberry Pi 4 and older; use `7` on a Pi 5, x86, or Apple Silicon.       |
| `APP_BIND`                  | `127.0.0.1`                 | Host interface the app is published on. `0.0.0.0` exposes it on the LAN, for running without a proxy.     |
| `APP_PORT`                  | `8000`                      | Host port the container is published on.                                                                  |
| `PUBLIC_ORIGIN`             | _(empty)_                   | Address players reach the app at, e.g. `https://munchkin.example.com`. **Leave empty for LAN play.**      |
| `TRUST_PROXY`               | `false`                     | Trust `X-Forwarded-For` for rate limiting. Only enable behind a proxy you control — clients can spoof it. |
| `GAME_TTL_SECONDS`          | `86400`                     | MongoDB deletes a game this long after it was created.                                                    |
| `SESSION_MAX_AGE_DAYS`      | `30`                        | How long a device stays recognised as its player.                                                         |
| `RATE_LIMIT_WRITES_PER_MIN` | `30`                        | Per-IP cap on write endpoints. `0` disables.                                                              |
| `RATE_LIMIT_CLAIMS_PER_MIN` | `10`                        | Stricter per-IP cap on `/api/claimplayer`, which is the code-guessing target.                             |

### Checks

```bash
deno task check   # deno fmt --check, deno lint, deno check
```

## Hosting it permanently

The same build serves both LAN and hosted play; `PUBLIC_ORIGIN` is what switches
it. With it unset the QR code is built from the machine's detected LAN IP. Set
it, and the QR uses that address instead — necessary on a server, where the
detected address is the server's own private one and nobody scanning could reach
it.

```bash
cp .env.example .env       # set MONGO_PASSWORD and PUBLIC_ORIGIN
docker compose up -d --build
```

Compose publishes the app on `127.0.0.1:8000` only, so put a TLS-terminating
reverse proxy in front of it. With Caddy that is one line:

```
munchkin.example.com {
    reverse_proxy 127.0.0.1:8000
}
```

Caddy handles the certificate and forwards WebSocket upgrades unchanged, which
the live sync needs. Set `TRUST_PROXY=true` once a proxy is in place, otherwise
every client looks like the proxy to the rate limiter.

### Raspberry Pi

`MONGO_IMAGE_TAG` defaults to **4.4.18**, which is what a **Pi 4** needs: MongoDB
requires the ARMv8.2-A microarchitecture and the Pi 4's Cortex-A72 does not
provide it, so a newer image pulls fine and then dies with an illegal
instruction — the container exits with code 132 and nothing ever listens on
27017.

The patch version is pinned deliberately. That requirement arrived mid-series in
**4.4.19**, so the floating `4.4` tag stopped working on a Pi 4 once it moved
past `.18`, and `4.4.18` is the last release that runs there.

On a **Pi 5**, x86, or Apple Silicon, set `MONGO_IMAGE_TAG=7` for a currently
supported release. 4.4 reached end of life in February 2024 and receives no
security fixes; it is acceptable here because MongoDB is bound to loopback,
requires authentication, and is only reachable by the app.

Note that MongoDB cannot open a data directory written by a newer release, so
switching from 7 down to 4.4 needs a fresh volume (`docker compose down -v`).

### Enabling auth on an existing database

`MONGO_INITDB_ROOT_*` only takes effect on an empty data directory, so a volume
created before authentication was enabled has no user and will reject the app
with `Authentication failed`. Create the user once, without losing data —
MongoDB's localhost exception allows exactly this when no users exist yet:

```bash
docker exec -it <mongo-container> mongosh --quiet --eval '
  db.getSiblingDB("admin").createUser({
    user: "munchkin", pwd: "<your MONGO_PASSWORD>",
    roles: [{ role: "root", db: "admin" }]
  })'
```

### What this setup does not cover

- **One instance only.** WebSocket rooms live in process memory, so a second
  replica would not share them. Restarting drops sockets; clients fall back to
  polling and recover.
- **Anyone with a game code can reclaim a player**, taking the seat from whoever
  held it. That is intended for a group of friends, not for strangers.
- Avatars are fetched from `api.dicebear.com`, so player images need outbound
  internet on the device viewing them.

## How it works

### Create a game

- **Giocatore** — create a game and join as a player.
- **Host** — create a monitor-only game (no player profile); see and edit
  everyone's stats.

### Join a game

Scan the host's QR code or enter the 6-character code. Scanning takes a new
device straight to the join form for that room (or directly into the room if
that device already joined). Identity is tied to a session cookie per device.

### During the game

- Players edit their own level, equipment, classes, races, and sex; changes are
  saved to the server and pushed to the other devices over the game's WebSocket.
- The host sees the live roster; only the host that created a game can end it.
- Combat tab compares player power vs. a monster; Rules tab lists the base-game
  rules.
- The host can end the game from the QR panel (trash button).

## Project structure

```
main.ts                    # Fresh app: session-cookie and shared-Mongo middleware
utils.ts                   # shared State (session, db)
routes/index.tsx           # home page
routes/game.tsx            # game dashboard (loads the game, guards access)
routes/api/wsgames/[id].ts # WebSocket room, one per game code
islands/                   # HomeSections, GameSection (client-interactive)
components/                # PlayerInterfaces, GameSubComponents (QR, combat, roster)
backend/                   # api_functions (REST), utils (LAN IP, code gen), Interfaces
static/rule.json           # rules reference
docker-compose.yml         # MongoDB service + packaged app
start.sh                   # one-command dev launcher
```

### HTTP API

| Method   | Path                     | Purpose                                                                  |
| -------- | ------------------------ | ------------------------------------------------------------------------ |
| `GET`    | `/api/games?code=XXXXXX` | Look up a game; returns the full game only to devices already in it.     |
| `POST`   | `/api/games`             | Create a game (`{ onlyhost, name, sex, imgurl }`).                       |
| `DELETE` | `/api/games?code=XXXXXX` | End a game (host only).                                                  |
| `POST`   | `/api/addplayer`         | Join a game (`{ code, player: { name, sex, imgurl } }`).                 |
| `POST`   | `/api/updateplayer`      | Update a player (`{ code, player }`); own player, or any player if host. |

> Steve Jackson Games fan app. Not affiliated with or endorsed by Steve Jackson
> Games.
