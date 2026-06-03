#!/usr/bin/env bash
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "Munchkin Companion — Setup"
echo ""

# ── Detect local IP ──────────────────────────────────────────────────────────
detect_ip() {
  case "$(uname -s)" in
    Darwin)
      IFACE=$(route get default 2>/dev/null | awk '/interface:/{print $2}')
      ipconfig getifaddr "${IFACE:-en0}" 2>/dev/null || echo ""
      ;;
    Linux)
      hostname -I 2>/dev/null | awk '{print $1}' || echo ""
      ;;
    *)
      echo ""
      ;;
  esac
}

HOST_IP=$(detect_ip)
if [ -z "$HOST_IP" ]; then
  echo "Could not detect local IP automatically."
  read -rp "Enter your local IP address: " HOST_IP
fi
echo "Local IP: $HOST_IP"

# ── Root .env (Docker) ───────────────────────────────────────────────────────
cat > "$DIR/.env" <<EOF
HOST_IP=$HOST_IP
EOF
echo "Created .env"

# ── backend/.env (manual mode only — Docker uses docker-compose.yml vars) ───
cat > "$DIR/backend/.env" <<EOF
DATABASE_URL=postgresql://munchkin:munchkin_secret@localhost:5432/munchkin
PORT=3000
NODE_ENV=development
EOF
echo "Created backend/.env"

# ── frontend/.env (manual mode — Docker reads HOST_IP from root .env) ────────
cat > "$DIR/frontend/.env" <<EOF
VITE_API_URL=http://$HOST_IP:3000
VITE_APP_URL=http://$HOST_IP:5173
EOF
echo "Created frontend/.env"

# ── Docker check ─────────────────────────────────────────────────────────────
echo ""
if command -v docker &>/dev/null; then
  echo "Docker: $(docker --version)"
else
  echo "Docker not found. Install it from https://docs.docker.com/get-docker/"
  exit 1
fi

echo ""
echo "All set. Run:"
echo "  docker compose up"
echo ""
echo "Then open http://localhost:5173 on this device."
echo "Other players connect at http://$HOST_IP:5173"
