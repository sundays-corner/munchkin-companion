# Munchkin Companion

A phone-friendly companion app for the Munchkin card game. One device hosts the
game, everyone else joins by scanning a QR code or typing a 6-character code,
and each player's level, gear, classes and races stay in sync across every
device.

Also included: a shared dice roller, a live scoreboard, a combat calculator that
pits a team against a monster, and a rules reference.

## Requirements

- [Deno](https://docs.deno.com) **≥ 2.1**
- [Docker](https://docs.docker.com/get-docker/) with Compose — it runs MongoDB

## Run it

```bash
./start.sh
```

That is the whole thing on a fresh clone: it installs dependencies, generates a
`.env` with MongoDB credentials, starts MongoDB, waits until it answers, then
launches the app. `Ctrl+C` stops everything, MongoDB included.

Open the **Network URL** it prints (e.g. `http://192.168.0.124:5173`) rather
than `localhost`, so phones on the same Wi-Fi can reach it.

### For actual play, use prod mode

```bash
./start.sh prod          # builds first, then serves on port 8000
./start.sh prod 9912     # either mode takes a port as the second argument
```

**Live updates between devices only work in `prod`.** The Vite dev server cannot
forward WebSocket upgrades, so plain `./start.sh` falls back to polling every 3
seconds — fine for working on the UI, sluggish at the table.

## Hosting it permanently (e.g. a Raspberry Pi)

With Docker installed and running, `deploy` mode does everything — writes
`.env`, generates a MongoDB password, builds, and starts both containers:

```bash
./start.sh deploy --bind 0.0.0.0                    # LAN only
```

```bash
./start.sh deploy \                                 # reachable from the internet
  --public-origin https://munchkin.example.com \
  --trust-proxy
```

That is the whole deployment. The containers carry `restart: unless-stopped`, so
the app returns by itself after a reboot, and games delete themselves 24 h after
creation, so nothing piles up. Re-running the same command is safe: it updates
`.env` in place and keeps the existing password.

`--public-origin` is the one to get right — it is what the QR code encodes. Omit
it on an internet-facing host and the QR points at the machine's private LAN
address, which nobody outside can reach. Setting it also switches the app to
`127.0.0.1` and expects a TLS reverse proxy in front (`--bind` overrides).

The Pi needs a **64-bit OS** (`uname -m` must print `aarch64`; `deploy` refuses
to run on a 32-bit one) and your user in the `docker` group:

```bash
sudo usermod -aG docker $USER     # then log out and back in
sudo systemctl enable --now docker
```

Run `./start.sh --help` for every flag. Proxy config, why MongoDB is pinned to
`4.4.18` on a Pi 4, and the tunnel options are in
[IMPLEMENTATION.md](IMPLEMENTATION.md#hosting-on-a-raspberry-pi).

## More detail

[IMPLEMENTATION.md](IMPLEMENTATION.md) covers the stack, every configuration
variable, the project layout, the HTTP and WebSocket APIs, and deployment notes.

---

> Steve Jackson Games fan app. Not affiliated with or endorsed by Steve Jackson
> Games.
