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
./start.sh          # dev: Vite, hot reload, port 5173
./start.sh prod     # prod: builds first, then serves on port 8000
```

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

| Variable    | Default                     | Purpose                                                                                                       |
| ----------- | --------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `MONGO_URL` | `mongodb://127.0.0.1:27017` | MongoDB connection string. `docker-compose.yml` sets it to `mongodb://mongo:27017` for the containerised app. |
| `MONGO_DB`  | `dbmunch`                   | Database name.                                                                                                |

### Checks

```bash
deno task check   # deno fmt --check, deno lint, deno check
```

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
