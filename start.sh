#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

echo "Starting MongoDB..."
docker compose up -d

# Wait until MongoDB accepts connections
until docker compose exec -T mongo mongosh --quiet --eval 'db.runCommand({ ping: 1 })' >/dev/null 2>&1; do
  echo "  waiting for MongoDB..."
  sleep 1
done
echo "MongoDB ready."

# Stop MongoDB when the app is stopped (Ctrl+C)
trap 'echo "Stopping MongoDB..."; docker compose down' EXIT

deno task dev
