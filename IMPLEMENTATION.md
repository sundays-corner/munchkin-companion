# Implementation notes

Everything beyond "what is this and how do I start it" — see
[README.md](README.md) for that.

## Stack

| Layer        | Tech                                             |
| ------------ | ------------------------------------------------ |
| Framework    | [Deno Fresh](https://fresh.deno.dev) 2 (islands) |
| UI           | Preact + `@preact/signals`                       |
| Styling      | Tailwind CSS 4 + daisyUI 5                       |
| Build/dev    | Vite                                             |
| Database     | MongoDB (via the Deno `mongo` driver)            |
| Live updates | WebSocket, one room per game code                |

The lockfile is v5, which is why Deno ≥ 2.1 is required.

## Project structure

```
main.ts                    # Fresh app: rate limiting, session cookie, shared Mongo handle
utils.ts                   # shared State (session, db)
routes/index.tsx           # home page
routes/game.tsx            # game dashboard (loads the game, guards access)
routes/api/wsgames/[id].ts # WebSocket room, one per game code
islands/                   # HomeSections, GameSection (client-interactive)
components/                # PlayerInterfaces, GameSubComponents (QR, combat, roster)
backend/                   # api_functions (REST), validation, constants, utils, Interfaces
static/rule.json           # rules reference
docker-compose.yml         # MongoDB service + packaged app
start.sh                   # one-command launcher
```

REST endpoints are registered in `pushEndpoints` (`backend/api_functions.ts`)
and attached in `main.ts`; they are not file-routed. Only the WebSocket room and
the two pages go through `fsRoutes()`.

## Running manually

```bash
deno install --allow-scripts   # required once: deno.json sets nodeModulesDir "manual"
docker compose up -d mongo     # MongoDB on 127.0.0.1:27017
deno task dev                  # app on :5173 (binds to the LAN via --host)
```

Use `docker compose up -d mongo`, not `docker compose up -d` — the latter also
builds and starts the packaged `app` service, which is for deployment, not dev.

Prod serves a prebuilt snapshot from `_fresh/`, so `./start.sh prod` rebuilds on
every run; `deno task start` by hand serves whatever was last built.

`deno serve` prints `Listening on http://0.0.0.0:8000/`. That is the _bind_
address, not a destination — some browsers show a blank page for it. Use the
`http://<lan-ip>:8000/` URL that `start.sh` prints just above it.

## Checks

```bash
deno task check   # deno fmt --check, deno lint, deno check
```

All three are clean. The whole repo is `deno fmt`-formatted, so keep new code
that way — run `deno fmt` before committing.

## Configuration

Copy `.env.example` to `.env` (`./start.sh` writes one with generated MongoDB
credentials on first run). `.env` is gitignored.

| Variable                     | Default                     | Purpose                                                                                                   |
| ---------------------------- | --------------------------- | --------------------------------------------------------------------------------------------------------- |
| `MONGO_USER`                 | `munchkin`                  | MongoDB user. Compose creates it on first start.                                                          |
| `MONGO_PASSWORD`             | —                           | **Required.** Compose refuses to start without it, so the database is never left open.                    |
| `MONGO_URL`                  | `mongodb://127.0.0.1:27017` | Connection string. Compose builds an authenticated one for the container.                                 |
| `MONGO_DB`                   | `dbmunch`                   | Database name.                                                                                            |
| `MONGO_IMAGE_TAG`            | `4.4.18`                    | MongoDB image tag. `4.4.18` for Raspberry Pi 4 and older; use `7` on a Pi 5, x86, or Apple Silicon.       |
| `APP_BIND`                   | `127.0.0.1`                 | Host interface the app is published on. `0.0.0.0` exposes it on the LAN, for running without a proxy.     |
| `APP_PORT`                   | `8000`                      | Host port the container is published on.                                                                  |
| `PUBLIC_ORIGIN`              | _(empty)_                   | Address players reach the app at, e.g. `https://munchkin.example.com`. **Leave empty for LAN play.**      |
| `TRUST_PROXY`                | `false`                     | Trust `X-Forwarded-For` for rate limiting. Only enable behind a proxy you control — clients can spoof it. |
| `GAME_TTL_SECONDS`           | `86400`                     | MongoDB deletes a game this long after it was created.                                                    |
| `SESSION_MAX_AGE_DAYS`       | `30`                        | How long a device stays recognised as its player.                                                         |
| `RATE_LIMIT_WRITES_PER_MIN`  | `30`                        | Per-IP cap on write endpoints. `0` disables.                                                              |
| `RATE_LIMIT_CLAIMS_PER_MIN`  | `10`                        | Stricter per-IP cap on `/api/claimplayer`, which is the code-guessing target.                             |
| `RATE_LIMIT_WS_MSGS_PER_MIN` | `120`                       | Per-socket cap on WebSocket frames. `0` disables.                                                         |

## How it works

### Identity

There are no accounts. `main.ts` sets an `httpOnly` session cookie per device on
first request, and every player and host identity hangs off it. Game codes are 6
characters from a 36-symbol alphabet, generated with `crypto.getRandomValues`
rather than `Math.random` — the code is the only thing needed to join or reclaim
a seat, so it has to be unpredictable.

### Creating and joining

- **Giocatore** — create a game and join it as a player.
- **Host** — create a monitor-only game (`host_only`, no player profile of its
  own) that can see and edit everyone.

Joining is by QR scan or by typing the code. If the device is already in the
game it goes straight into the room. Otherwise it is asked whether it is a new
player or a returning one; a returning device picks itself out of a name/avatar
roster, which is why `GET /api/games` never exposes session ids to outsiders.

Reclaiming a seat that belonged to a playing host also moves `host_session_id`,
otherwise the game would point at a dead session and nobody could end it.

### During the game

Players edit their own level, equipment, classes, races and sex. Changes are
saved over REST, then announced on the game's WebSocket so other devices update.
The host sees the live roster and can edit or remove any player; only the host
that created a game can end it.

### Input validation

Everything a client sends is checked in `backend/validation.ts` before it
reaches the database, because these values end up rendered on every other
player's device. `validatePlayerFields` (used by `/api/updateplayer`) and
`validatePlayerJoin` (`/api/games`, `/api/addplayer`) each return either the
cleaned fields or a message naming the first problem, so handlers stay a single
`typeof result == "string"` check.

The rules are allowlists rather than sanitisation:

| Field             | Accepted                                        |
| ----------------- | ----------------------------------------------- |
| `name`            | string, trimmed, 1–`MAX_NAME_LENGTH` characters |
| `sex`             | exactly `"M"` or `"F"`                          |
| `avatar_url`      | one of the twelve generated dicebear URLs       |
| `level`           | whole number, 1–`MAX_LEVEL`                     |
| `equipaggiamento` | whole number, 0–`MAX_EQUIPAGGIAMENTO`           |
| `classes`         | subset of `CLASSES`, duplicates collapsed       |
| `races`           | subset of `RAZZE`, duplicates collapsed         |

`avatar_url` matters most: unchecked it is an arbitrary URL that every other
player's browser would fetch. The lists live in `backend/constants.ts` and are
imported by both the client pickers and the server, so the two cannot drift into
disagreeing about what is valid.

Validation runs _after_ the ownership check in `/api/updateplayer`, so someone
probing the endpoint for another player learns nothing about accepted shapes.

## HTTP API

| Method   | Path                     | Purpose                                                                          |
| -------- | ------------------------ | -------------------------------------------------------------------------------- |
| `GET`    | `/api/games?code=XXXXXX` | Look up a game; returns the full game only to devices already in it.             |
| `POST`   | `/api/games`             | Create a game (`{ onlyhost, name, sex, imgurl }`).                               |
| `DELETE` | `/api/games?code=XXXXXX` | End a game (host only).                                                          |
| `POST`   | `/api/addplayer`         | Join a game (`{ code, player: { name, sex, imgurl } }`).                         |
| `POST`   | `/api/updateplayer`      | Update a player (`{ code, player }`); own player, or any player if host.         |
| `POST`   | `/api/claimplayer`       | Re-attach this device to an existing player by roster index (`{ code, index }`). |
| `POST`   | `/api/removeplayer`      | Drop a player from the game (`{ code, usersessionid }`); host only.              |

## WebSocket protocol

One room per game code at `/api/wsgames/<code>`, held in process memory.
Messages are JSON with a numeric `type` from `MessageType` (`backend/enum.ts`):

| Type            | Sent when               | Server-side check                         |
| --------------- | ----------------------- | ----------------------------------------- |
| `JOIN`          | a player enters         | must be your own player, or you are host  |
| `DELETEGAME`    | the host ends a game    | relayed only once the game is really gone |
| `PLAYERCHANGE`  | a player sheet is saved | must be your own player, or you are host  |
| `PLAYERREMOVED` | the host drops someone  | host only                                 |

The numbering is part of the wire format — append new members, never reorder.

The server re-checks authorisation on every message rather than trusting the
sender, so a client cannot broadcast changes to someone else's player.

### Dev-mode fallback

The Vite dev server passes requests through Node middleware, which never sees
WebSocket upgrades, so `ctx.upgrade()` cannot work under `deno task dev` — the
socket just hangs without emitting `error` or `close`. The client treats a 4
second silence as failure and starts polling `GET /api/games` every 3 seconds
instead. Production (`deno task start`) uses the socket.

## Hosting on a Raspberry Pi

Verified: both required images publish `linux/arm64`, and `mongo:4.4.18` is
`arm64/v8` — ARMv8-A, exactly the Pi 4's Cortex-A72 baseline. The steps below
have not been executed on real hardware, so treat timings as estimates.

### 1. Prepare the Pi

The OS must be **64-bit**. Check with `uname -m` — it has to print `aarch64`. A
32-bit Raspberry Pi OS cannot run the arm64 MongoDB image at all, and this is
the single most common reason the setup fails on a Pi.

```bash
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER     # log out and back in for this to take effect
sudo systemctl enable --now docker
```

`enable` is what makes the app return after a power cut: Docker starts at boot,
and the compose services carry `restart: unless-stopped`.

### 2. Build and start

```bash
git clone <your-repo> munchkin && cd munchkin
./start.sh deploy --bind 0.0.0.0
```

`deploy` writes `.env` itself: it generates a 32-character MongoDB password on
first run and reuses it afterwards, and updates only the keys the flags mention,
so hand-edits to other settings survive. Re-running the same command is
idempotent.

Everything is settable from the command line, so no file editing is required:

| Flag               | Sets                                               |
| ------------------ | -------------------------------------------------- |
| `--public-origin`  | `PUBLIC_ORIGIN` (and implies `APP_BIND=127.0.0.1`) |
| `--bind`           | `APP_BIND`                                         |
| `-p`, `--port`     | `APP_PORT`                                         |
| `--trust-proxy`    | `TRUST_PROXY=true`                                 |
| `--mongo-password` | `MONGO_PASSWORD` (set or rotate deliberately)      |
| `--mongo-tag`      | `MONGO_IMAGE_TAG`                                  |
| `--game-ttl`       | `GAME_TTL_SECONDS`                                 |

`deploy` does not need Deno on the host — the build happens inside the image. It
refuses to run on a 32-bit userland, where the arm64 MongoDB image cannot start.
Plain `docker compose up -d --build` still works if you would rather manage
`.env` yourself.

The first build compiles the client bundle with Vite on the Pi and takes roughly
5–15 minutes on a Pi 4. On a 1 GB or 2 GB model it can be killed by the OOM
reaper; if that happens, add swap before retrying:

```bash
sudo dphys-swapfile swapoff
sudo sed -i 's/^CONF_SWAPSIZE=.*/CONF_SWAPSIZE=2048/' /etc/dphys-swapfile
sudo dphys-swapfile setup && sudo dphys-swapfile swapon
```

Check it came up with `docker compose ps` (mongo should be `healthy`) and
`docker compose logs -f app`.

### 4. Decide how players reach it

**LAN only** — simplest, no certificates. Give the Pi a static DHCP lease so the
address stops moving, then:

```bash
./start.sh deploy --bind 0.0.0.0
```

Everyone opens `http://<pi-ip>:8000`.

**Over the internet, with a domain** — point a DNS record at your home IP (add a
dynamic-DNS updater if it changes), forward ports 80 and 443 to the Pi, run
Caddy on it (see [Reverse proxy](#reverse-proxy)), then:

```bash
./start.sh deploy --public-origin https://munchkin.example.com --trust-proxy
```

`--public-origin` implies `APP_BIND=127.0.0.1`, so only the proxy can reach the
app directly.

**Over the internet, without opening ports** — a Cloudflare Tunnel or Tailscale
funnel both work and avoid exposing your home IP. Point them at `127.0.0.1:8000`
and use the same command as above with your tunnel's hostname.

`PUBLIC_ORIGIN` matters more than it looks: it is what the QR code encodes.
Leave it empty on an internet-facing host and the QR resolves to the Pi's
private LAN address, which nobody outside the house can reach. Setting it to an
`https://` URL also turns on `Secure` session cookies — `deploy` warns if you
pass an `http://` one.

Re-running `./start.sh deploy` with different flags applies them; it rebuilds,
which for env-only changes is slower than the `docker compose up -d` you could
run by hand, but it keeps `.env` consistent.

### 5. Upkeep

Games delete themselves `GAME_TTL_SECONDS` (24 h) after creation via a MongoDB
TTL index, so the database does not grow over time. Note that the index is
created once, on first connection: changing `GAME_TTL_SECONDS` later has no
effect until the old index is dropped
(`db.games.dropIndex("games_created_at_ttl")`), because MongoDB refuses to
recreate an existing index with different options.

To update the app:

```bash
git pull && ./start.sh deploy
```

With no flags, `deploy` reuses whatever is already in `.env`.

The `mongo_data` volume survives rebuilds; only `docker compose down -v`
destroys it.

### Why the MongoDB version is pinned

`MONGO_IMAGE_TAG` defaults to **4.4.18**, which is what a **Pi 4** needs:
MongoDB requires the ARMv8.2-A microarchitecture and the Pi 4's Cortex-A72 does
not provide it, so a newer image pulls fine and then dies with an illegal
instruction — the container exits with code 132 and nothing ever listens
on 27017.

The patch version is pinned deliberately. That requirement arrived mid-series in
**4.4.19**, so the floating `4.4` tag stopped working on a Pi 4 once it moved
past `.18`, and `4.4.18` is the last release that runs there.

On a **Pi 5**, x86, or Apple Silicon, set `MONGO_IMAGE_TAG=7` for a currently
supported release. 4.4 reached end of life in February 2024 and receives no
security fixes; it is acceptable here because MongoDB is bound to loopback,
requires authentication, and is only reachable by the app.

MongoDB cannot open a data directory written by a newer release, so switching
from 7 down to 4.4 needs a fresh volume (`docker compose down -v`).

## Reverse proxy

With Caddy the whole config is one line:

```
munchkin.example.com {
    reverse_proxy 127.0.0.1:8000
}
```

Caddy handles the certificate and forwards WebSocket upgrades unchanged, which
the live sync needs. Set `TRUST_PROXY=true` once a proxy is in place, otherwise
every client looks like the proxy to the rate limiter.

## Enabling auth on an existing database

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

## What this setup does not cover

- **One instance only.** WebSocket rooms live in process memory, so a second
  replica would not share them. Restarting drops sockets; clients fall back to
  polling and recover.
- **Anyone with a game code can reclaim a player**, taking the seat from whoever
  held it. That is intended for a group of friends, not for strangers.
- Avatars are fetched from `api.dicebear.com`, so player images need outbound
  internet on the device viewing them.

Codes themselves are sound: 36^6 ≈ 2.2 billion possibilities, generated with
`crypto.getRandomValues`, and `/api/claimplayer` is rate-limited to 10 attempts
per minute per IP.
