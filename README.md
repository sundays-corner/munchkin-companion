# Munchkin Companion

A real-time web app for managing Munchkin card game sessions on a local network. Players join via QR code or a 6-character code; a monitor device tracks everyone's stats in real time.

## Stack

| Layer | Tech |
|---|---|
| Frontend | React 18 + TypeScript + Vite + Tailwind 3 |
| Backend | NestJS 10 + TypeORM + PostgreSQL 16 |
| Realtime | Socket.io 4 |
| State | Zustand 4 |

---

## Quick start

### Prerequisites
- [Docker](https://docs.docker.com/get-docker/) with Docker Compose

### 1. Clone and run setup

```bash
git clone <repo-url>
cd Munchkin
bash install.sh
```

`install.sh` detects your local IP and generates all required config files. On Windows, run it inside Git Bash or WSL.

### 2. Start

```bash
docker compose up
```

First run builds images and installs dependencies (~2 min). Subsequent starts are instant.

Open `http://localhost:5173` on the host device. Other players scan the QR code in the monitor dashboard or open `http://<HOST_IP>:5173`.

### 3. Stop and clean up

```bash
docker compose down        # stops containers, keeps game data
docker compose down -v     # stops containers and deletes all game data
```

---

## Manual setup (without Docker)

### Prerequisites
- Node.js 18+
- PostgreSQL 16

### 1. Install and configure

```bash
bash install.sh
cd backend && npm install && cd ..
cd frontend && npm install
```

### 2. Create the database

```bash
psql -U postgres -c "CREATE USER munchkin WITH PASSWORD 'munchkin_secret';"
psql -U postgres -c "CREATE DATABASE munchkin OWNER munchkin;"
```

### 3. Start

```bash
# Terminal 1
cd backend && npm run start:dev

# Terminal 2
cd frontend && npm run dev -- --host
```

---

## How it works

### Creating a game

| Mode | Description |
|---|---|
| **Partecipo** | Creates a game and joins as a player |
| **Solo Host** | Creates a game as monitor-only — no player profile, can view and edit all players' stats |

### Joining a game

Players scan the QR code shown in the monitor's dashboard, or enter the 6-character code manually at `http://<HOST_IP>:5173`.

### Player identity

Each device generates a persistent random ID stored in `localStorage`. Reloading keeps the same identity. To simulate a different player on the same device, use a private/incognito window.

---

## Project structure

```
Munchkin/
├── docker-compose.yml
├── install.sh              ← run this first
├── .env.example            ← reference; install.sh generates .env
├── backend/
│   └── src/
│       ├── auth/           # Token-based identity
│       ├── entities/       # TypeORM: Game, Player, DiceRoll, GameEvent
│       ├── games/          # REST: create, join, peek, delete
│       ├── players/        # REST: update player stats
│       ├── dice/           # Dice roll logic
│       ├── events/         # Game event log
│       └── gateway/        # Socket.io realtime sync
└── frontend/
    └── src/
        ├── components/     # UI: dashboard, combat, dice, rules, player editor
        ├── hooks/          # useAuth, useSocket
        ├── pages/          # HomePage, GamePage
        ├── services/       # axios (api.ts), socket.io (socket.ts)
        └── store/          # Zustand: authStore, gameStore, uiStore
```

## Features

- Real-time player stats sync across all devices
- Level, class, race, equipment/temp/special bonuses per player
- Combat tracker — select which players fight, compare group power vs. monster
- Dice roller (D6, 2D6, 3D6) with shared roll history
- Event log
- Official Munchkin base game rules reference
- Host can kick players, edit any player's stats, and delete the game
- QR code for instant joining (monitor view)
