#!/usr/bin/env bash
# One-command launcher, safe to run on a fresh clone: checks the toolchain,
# installs dependencies, starts MongoDB, then runs the app.
#
#   ./start.sh          dev mode  (Vite, hot reload, no WebSocket - see README)
#   ./start.sh prod     prod mode (builds first, WebSocket live sync works)
set -euo pipefail
cd "$(dirname "$0")"

MODE="${1:-dev}"
if [ "$MODE" != "dev" ] && [ "$MODE" != "prod" ]; then
  echo "ERROR: unknown mode '$MODE'. Use 'dev' (default) or 'prod'." >&2
  exit 1
fi

need() {
  command -v "$1" >/dev/null 2>&1 || {
    echo "ERROR: '$1' is not installed. $2" >&2
    exit 1
  }
}

need deno "Install it from https://docs.deno.com (>= 2.1 required)."
need docker "Install it from https://docs.docker.com/get-docker/ — it runs MongoDB."

if ! docker info >/dev/null 2>&1; then
  echo "ERROR: Docker is installed but not running. Start Docker Desktop and retry." >&2
  exit 1
fi

# deno.json sets "nodeModulesDir": "manual", so dependencies are not fetched
# implicitly: a fresh clone has no node_modules until this runs.
if [ ! -d node_modules ]; then
  echo "==> Installing dependencies (first run)"
  deno install --allow-scripts
fi

cleanup() {
  echo ""
  echo "==> Stopping MongoDB"
  docker compose stop mongo >/dev/null 2>&1 || true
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
    >/dev/null 2>&1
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
  echo "==> Starting app in dev mode"
  echo "    Open the Network URL below (not localhost) so phones can reach it."
  exec deno task dev
fi

# Production mode serves a prebuilt snapshot, so it must be rebuilt every run:
# without this, source edits silently do not appear and a fresh clone (which has
# no _fresh/ directory at all) fails outright.
# deno serve dies with a raw AddrInUse stack trace if the port is taken, usually
# because an earlier run is still going. Say so before spending time on a build.
if deno eval --quiet \
  'try { (await Deno.connect({ hostname: "127.0.0.1", port: 8000 })).close(); } catch { Deno.exit(1); }' \
  >/dev/null 2>&1; then
  echo "ERROR: port 8000 is already in use - another instance is probably running." >&2
  echo "       Find it with:  lsof -ti:8000" >&2
  echo "       Stop it with:  lsof -ti:8000 | xargs kill" >&2
  exit 1
fi

echo "==> Building"
deno task build

# `deno serve` prints its bind address, 0.0.0.0, which is not a usable
# destination - browsers may show a blank page for it. Print the real LAN URL.
LAN_IP=$(deno eval --quiet \
  'const { getLanIp } = await import("./backend/utils.ts"); console.log(getLanIp() ?? "localhost");' \
  2>/dev/null || echo "localhost")

echo "==> Starting app in prod mode"
echo "    Open http://${LAN_IP}:8000/  (not the 0.0.0.0 address printed below)"
exec deno task start
