# Munchkin Companion

A real-time web app for running Munchkin card-game sessions on a local network.
Players join via QR code or a 6-character code; a host/monitor device tracks
everyone's stats.

## Stack

| Layer | Tech |
|---|---|
| Framework | [Deno Fresh](https://fresh.deno.dev) 2 (islands) |
| UI | Preact + `@preact/signals` |
| Styling | Tailwind CSS 4 + daisyUI 5 |
| Build/dev | Vite |
| Database | MongoDB (via the Deno `mongo` driver) |

## Prerequisites

- [Deno](https://docs.deno.com) **≥ 2.1** (the lockfile is v5)
- [Docker](https://docs.docker.com/get-docker/) with Compose — used to run MongoDB

## Quick start

```bash
./start.sh
```

This starts MongoDB (via `docker compose`), waits until it's ready, then launches
the app with `deno task dev`. Press `Ctrl+C` to stop everything (MongoDB included).

Open the **Network URL** that the dev server prints (e.g. `http://192.168.0.124:5173`)
— not `localhost` — so that other devices on the same Wi-Fi can reach the app and
the QR code resolves to your machine's LAN IP.

### Manual

```bash
docker compose up -d     # MongoDB on 127.0.0.1:27017
deno task dev            # app on :5173 (binds to the LAN via --host)
```

## How it works

### Create a game
- **Giocatore** — create a game and join as a player.
- **Host** — create a monitor-only game (no player profile); see and edit everyone's stats.

### Join a game
Scan the host's QR code or enter the 6-character code. Scanning takes a new device
straight to the join form for that room (or directly into the room if that device
already joined). Identity is tied to a session cookie per device.

### During the game
- Players edit their own level, equipment, and sex; changes are saved to the server.
- The host's dashboard polls every few seconds and shows the live roster.
- Combat tab compares player power vs. a monster; Rules tab lists the base-game rules.
- The host can end the game from the QR panel (trash button).

## Project structure

```
main.ts                  # Fresh app, middleware (session cookie, Mongo), /ws stub
utils.ts                 # shared State (session, db)
routes/                  # index (home) and game pages
islands/                 # HomeSections, GameSection (client-interactive)
components/              # PlayerInterfaces, GameSubComponents (QR, combat, roster)
backend/                 # api_functions (REST), utils (LAN IP, code gen), interfaces
static/rule.json         # rules reference
docker-compose.yml       # MongoDB service
start.sh                 # one-command dev launcher
```

> Steve Jackson Games fan app. Not affiliated with or endorsed by Steve Jackson Games.
