#!/usr/bin/env bash
# One-command launcher, safe to run on a fresh clone. See --help for usage.
#
# dev/prod run the app on this machine with MongoDB in Docker; deploy runs the
# whole thing in Docker and is what a permanent host (a Pi, a VPS) wants.
set -euo pipefail
cd "$(dirname "$0")"

usage() {
  cat <<'EOF'
Usage: ./start.sh [MODE] [OPTIONS]

Modes:
  dev              Vite dev server on this machine (default). Hot reload, but
                   live sync falls back to polling - see README.
  prod             Build, then serve on this machine. Full WebSocket sync.
  deploy           Build and run app + MongoDB in Docker, restarting on boot.
                   This is the permanent-hosting mode.

Options:
  -p, --port PORT          Port to serve on (dev: 5173, prod/deploy: 8000)
      --mongo-password PW  Set the MongoDB password. Generated on first run and
                           reused from .env afterwards, so this is only needed
                           to set or rotate it deliberately.
      --public-origin URL  deploy: the address players actually type, e.g.
                           https://munchkin.example.com. This is what the QR
                           code encodes, so it is required for internet hosting.
                           Leave unset for LAN-only play.
      --bind ADDR          deploy: host interface to publish on. Defaults to
                           127.0.0.1 when --public-origin is set (assumes a
                           reverse proxy), 0.0.0.0 otherwise (direct LAN).
      --trust-proxy        deploy: trust X-Forwarded-For for rate limiting.
                           Only with a reverse proxy you control.
      --mongo-tag TAG      MongoDB image tag (default 4.4.18, required by Pi 4).
      --game-ttl SECONDS   How long a game lives before MongoDB deletes it.
  -h, --help               Show this help.

Examples:
  ./start.sh                                  # local dev
  ./start.sh prod -p 9912                     # local, real WebSockets
  ./start.sh deploy --bind 0.0.0.0            # permanent, LAN only
  ./start.sh deploy --public-origin https://munchkin.example.com --trust-proxy
EOF
}

MODE="dev"
case "${1:-}" in
  dev | prod | deploy) MODE="$1"; shift ;;
  -*) ;;                       # no mode given, options follow
  "") ;;
  *) echo "ERROR: unknown mode '$1'. Use dev, prod or deploy." >&2; exit 1 ;;
esac

PORT=""
ARG_MONGO_PASSWORD=""
ARG_PUBLIC_ORIGIN=""
ARG_BIND=""
ARG_TRUST_PROXY=""
ARG_MONGO_TAG=""
ARG_GAME_TTL=""

needs_value() {
  [ $# -ge 2 ] && [ -n "$2" ] || { echo "ERROR: $1 needs a value." >&2; exit 1; }
}

while [ $# -gt 0 ]; do
  case "$1" in
    -p | --port) needs_value "$1" "${2:-}"; PORT="$2"; shift 2 ;;
    --mongo-password) needs_value "$1" "${2:-}"; ARG_MONGO_PASSWORD="$2"; shift 2 ;;
    --public-origin) needs_value "$1" "${2:-}"; ARG_PUBLIC_ORIGIN="$2"; shift 2 ;;
    --bind) needs_value "$1" "${2:-}"; ARG_BIND="$2"; shift 2 ;;
    --mongo-tag) needs_value "$1" "${2:-}"; ARG_MONGO_TAG="$2"; shift 2 ;;
    --game-ttl) needs_value "$1" "${2:-}"; ARG_GAME_TTL="$2"; shift 2 ;;
    --trust-proxy) ARG_TRUST_PROXY="true"; shift ;;
    -h | --help) usage; exit 0 ;;
    # `./start.sh prod 9912` kept working, since that was the old calling form.
    [0-9]*) PORT="$1"; shift ;;
    *) echo "ERROR: unknown option '$1'. Try --help." >&2; exit 1 ;;
  esac
done

# Vite defaults to 5173, `deno serve` and the container to 8000.
if [ -z "$PORT" ]; then
  if [ "$MODE" = "dev" ]; then PORT=5173; else PORT=8000; fi
fi
case "$PORT" in
  '' | *[!0-9]*) echo "ERROR: port '$PORT' is not a number." >&2; exit 1 ;;
esac
if [ "$PORT" -lt 1 ] || [ "$PORT" -gt 65535 ]; then
  echo "ERROR: port '$PORT' is out of range (1-65535)." >&2
  exit 1
fi

if [ -n "$ARG_PUBLIC_ORIGIN" ]; then
  case "$ARG_PUBLIC_ORIGIN" in
    http://* | https://*) ;;
    *) echo "ERROR: --public-origin must start with http:// or https://" >&2; exit 1 ;;
  esac
  if [ "$MODE" != "deploy" ]; then
    echo "NOTE: --public-origin only affects 'deploy'; ignoring it in $MODE mode." >&2
  fi
fi

need() {
  command -v "$1" >/dev/null 2>&1 || {
    echo "ERROR: '$1' is not installed. $2" >&2
    exit 1
  }
}

need docker "Install it from https://docs.docker.com/get-docker/ — it runs MongoDB."
# deploy builds inside the container, so Deno is only needed for the host modes.
[ "$MODE" = "deploy" ] || need deno "Install it from https://docs.deno.com (>= 2.1 required)."

# "cannot reach the daemon" and "not allowed to reach the daemon" need different
# fixes, so report which one it actually is.
if ! docker info >/dev/null 2>&1; then
  case "$(docker info 2>&1 || true)" in
    *"permission denied"*)
      echo "ERROR: not allowed to talk to the Docker daemon (it is running)." >&2
      echo "       Add yourself to the 'docker' group, then start a NEW session:" >&2
      echo "         sudo usermod -aG docker \$USER" >&2
      echo "         newgrp docker        # or just log out and back in" >&2
      echo "       Note: that group is effectively passwordless root." >&2
      echo "       Otherwise, re-run this script with sudo." >&2
      ;;
    *)
      echo "ERROR: Docker is installed but its daemon is not reachable." >&2
      echo "       Linux:       sudo systemctl start docker" >&2
      echo "       macOS/Win:   start Docker Desktop" >&2
      ;;
  esac
  exit 1
fi

# Update one key in .env in place, so unrelated settings survive. awk rather than
# sed because passwords and URLs contain characters sed would treat as syntax.
set_env() {
  local key="$1" val="$2" tmp
  tmp="$(mktemp)"
  if [ -f .env ] && grep -q "^${key}=" .env; then
    KEY="$key" VAL="$val" awk -F= \
      'BEGIN { k = ENVIRON["KEY"]; v = ENVIRON["VAL"] }
       $1 == k { print k "=" v; next }
       { print }' .env > "$tmp"
  else
    [ -f .env ] && cat .env > "$tmp" || : > "$tmp"
    KEY="$key" VAL="$val" awk 'BEGIN { print ENVIRON["KEY"] "=" ENVIRON["VAL"] }' >> "$tmp"
  fi
  mv "$tmp" .env
  chmod 600 .env
}

# MongoDB runs with authentication enabled, so compose needs credentials. .env is
# gitignored; an existing password is reused so restarts keep working.
if [ ! -f .env ]; then
  echo "==> Creating .env (first run)"
  : > .env
  chmod 600 .env
fi
# shellcheck disable=SC1091
set -a; . ./.env; set +a

if [ -n "$ARG_MONGO_PASSWORD" ]; then
  MONGO_PASSWORD="$ARG_MONGO_PASSWORD"
elif [ -z "${MONGO_PASSWORD:-}" ]; then
  echo "==> Generating a MongoDB password"
  # `head -c` closes the pipe as soon as it has enough, so `tr` dies of SIGPIPE;
  # under `set -o pipefail` that would abort the script despite the value being
  # fine. Swallow the status and check the result instead.
  MONGO_PASSWORD="$(LC_ALL=C tr -dc 'A-Za-z0-9' < /dev/urandom | head -c 32 || true)"
  if [ "${#MONGO_PASSWORD}" -lt 16 ]; then
    echo "ERROR: could not generate a MongoDB password; pass --mongo-password." >&2
    exit 1
  fi
fi
# MONGO_INITDB_ROOT_PASSWORD is honoured only while creating an empty data
# directory, so on an existing volume a new password lands in .env and nowhere
# else — the app would then fail every request with "Authentication failed".
if [ -n "$ARG_MONGO_PASSWORD" ] &&
  docker volume ls --format '{{.Name}}' 2>/dev/null | grep -qE '(^|_)mongo_data$'; then
  echo "WARNING: a MongoDB volume already exists, so --mongo-password will NOT" >&2
  echo "         change the database's own password — only what the app sends," >&2
  echo "         which then fails to authenticate. To really change it, either:" >&2
  echo "           docker compose down -v          # wipes existing games, then re-run" >&2
  echo "         or change it inside MongoDB with db.changeUserPassword()." >&2
fi

set_env MONGO_USER "${MONGO_USER:-munchkin}"
set_env MONGO_PASSWORD "$MONGO_PASSWORD"
set_env MONGO_DB "${MONGO_DB:-dbmunch}"
[ -n "$ARG_MONGO_TAG" ] && set_env MONGO_IMAGE_TAG "$ARG_MONGO_TAG"
[ -n "$ARG_GAME_TTL" ] && set_env GAME_TTL_SECONDS "$ARG_GAME_TTL"
export MONGO_USER="${MONGO_USER:-munchkin}" MONGO_PASSWORD MONGO_DB="${MONGO_DB:-dbmunch}"

# ---------------------------------------------------------------- deploy mode
if [ "$MODE" = "deploy" ]; then
  # The arm64 MongoDB image cannot run on a 32-bit userland, which is the usual
  # reason this fails on a Pi that was flashed with the 32-bit image.
  case "$(uname -m)" in
    armv7l | armv6l)
      echo "ERROR: this is a 32-bit OS ($(uname -m)); MongoDB needs a 64-bit one." >&2
      echo "       Reflash with the 64-bit Raspberry Pi OS ('uname -m' must say aarch64)." >&2
      exit 1
      ;;
  esac

  # No proxy in front means the app must listen on the LAN itself, otherwise
  # only the host machine could reach it.
  if [ -n "$ARG_BIND" ]; then BIND="$ARG_BIND"
  elif [ -n "$ARG_PUBLIC_ORIGIN" ]; then BIND="127.0.0.1"
  else BIND="${APP_BIND:-0.0.0.0}"
  fi

  set_env APP_BIND "$BIND"
  set_env APP_PORT "$PORT"
  [ -n "$ARG_PUBLIC_ORIGIN" ] && set_env PUBLIC_ORIGIN "$ARG_PUBLIC_ORIGIN"
  [ -n "$ARG_TRUST_PROXY" ] && set_env TRUST_PROXY "$ARG_TRUST_PROXY"
  set_env MONGO_IMAGE_TAG "${MONGO_IMAGE_TAG:-${ARG_MONGO_TAG:-4.4.18}}"

  ORIGIN="${ARG_PUBLIC_ORIGIN:-${PUBLIC_ORIGIN:-}}"
  if [ -z "$ORIGIN" ] && [ "$BIND" = "127.0.0.1" ]; then
    echo "WARNING: bound to 127.0.0.1 with no --public-origin, so nothing off this" >&2
    echo "         machine can reach it. Use --bind 0.0.0.0 for LAN play." >&2
  fi
  case "$ORIGIN" in
    http://*)
      echo "NOTE: --public-origin is http://, so session cookies cannot be marked" >&2
      echo "      Secure. Use https:// once TLS is in front." >&2
      ;;
  esac

  echo "==> Building and starting containers (first build on a Pi takes a while)"
  docker compose up -d --build

  echo
  echo "==> Running:"
  docker compose ps
  echo
  if [ -n "$ORIGIN" ]; then
    echo "    Players open: $ORIGIN"
  else
    LAN_IP="$(hostname -I 2>/dev/null | awk '{print $1}')"
    echo "    Players open: http://${LAN_IP:-<this-machine-ip>}:${PORT}/"
  fi
  echo "    Logs:         docker compose logs -f app"
  echo "    Stop:         docker compose down"
  echo "    Restarts on boot automatically (restart: unless-stopped)."
  exit 0
fi

# ------------------------------------------------------------- dev/prod modes
# deno.json sets "nodeModulesDir": "manual", so dependencies are not fetched
# implicitly: a fresh clone has no node_modules until this runs.
if [ ! -d node_modules ]; then
  echo "==> Installing dependencies (first run)"
  deno install --allow-scripts
fi

# The app runs on the host here, not in the container, so it reaches MongoDB
# through the loopback port published by compose.
export MONGO_URL="mongodb://${MONGO_USER}:${MONGO_PASSWORD}@127.0.0.1:27017/?authSource=admin"

cleanup() {
  echo ""
  echo "==> Stopping MongoDB"
  docker compose stop mongo > /dev/null 2>&1 || true
}
trap cleanup EXIT INT TERM

echo "==> Starting MongoDB"
docker compose up -d mongo

# Wait for the port to answer from *this* machine, not just from inside the
# container: a stale container can report healthy while its port is unpublished,
# which the app would then hit as a connection error on every request.
echo "==> Waiting for MongoDB on 127.0.0.1:27017"
reachable() {
  deno eval --quiet \
    'try { (await Deno.connect({ hostname: "127.0.0.1", port: 27017 })).close(); } catch { Deno.exit(1); }' \
    > /dev/null 2>&1
}

for i in $(seq 1 30); do
  if reachable; then
    echo "    ready"
    break
  fi
  if [ "$i" = 30 ]; then
    echo "    MongoDB is not reachable on 127.0.0.1:27017 after 30s." >&2
    echo "    If a stale container is in the way, try: docker compose up -d --force-recreate mongo" >&2
    exit 1
  fi
  sleep 1
done

if [ "$MODE" = "dev" ]; then
  echo "==> Starting app in dev mode on port $PORT"
  echo "    Open the Network URL below (not localhost) so phones can reach it."
  exec deno task dev --port "$PORT"
fi

# Production mode serves a prebuilt snapshot, so it must be rebuilt every run:
# without this, source edits silently do not appear and a fresh clone (which has
# no _fresh/ directory at all) fails outright.
# deno serve dies with a raw AddrInUse stack trace if the port is taken, usually
# because an earlier run is still going. Say so before spending time on a build.
if deno eval --quiet \
  "try { (await Deno.connect({ hostname: '127.0.0.1', port: $PORT })).close(); } catch { Deno.exit(1); }" \
  > /dev/null 2>&1; then
  echo "ERROR: port $PORT is already in use - another instance is probably running." >&2
  echo "       Find it with:  lsof -ti:$PORT" >&2
  echo "       Stop it with:  lsof -ti:$PORT | xargs kill" >&2
  exit 1
fi

echo "==> Building"
deno task build

# `deno serve` prints its bind address, 0.0.0.0, which is not a usable
# destination - browsers may show a blank page for it. Print the real LAN URL.
LAN_IP=$(deno eval --quiet \
  'const { getLanIp } = await import("./backend/utils.ts"); console.log(getLanIp() ?? "localhost");' \
  2> /dev/null || echo "localhost")

echo "==> Starting app in prod mode on port $PORT"
echo "    Open http://${LAN_IP}:${PORT}/  (not the 0.0.0.0 address printed below)"
# Not `deno task start`: deno serve only honours --port before the script path,
# and a task appends its arguments after it, where they are treated as script
# arguments and silently ignored.
exec deno serve -A --port "$PORT" _fresh/server.js
