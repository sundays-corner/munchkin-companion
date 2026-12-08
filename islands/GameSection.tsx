// Rule bodies come from static/rule.json, authored in this repo, so the single
// dangerouslySetInnerHTML below never receives user-supplied markup.
// deno-lint-ignore-file react-no-danger
import {
  TbArrowBackUp,
  TbCards,
  TbDice,
  TbDoorExit,
  TbMoodPuzzled,
  TbQrcode,
  TbSkull,
  TbSwords,
  TbUsersGroup,
} from "@preact-icons/tb";
import { useSignal } from "@preact/signals";
import raw_rules from "../static/rule.json" with { type: "json" };
import type { Game, Player, Rule } from "@/backend/Interfaces.ts";
import { MessageType } from "@/backend/enum.ts";
import { playerPower } from "@/backend/constants.ts";
import {
  AbsoluteSection,
  Classifica,
  Counter,
  Dice,
  TableSection,
  QRCode,
  ToolBox,
  ToolBoxItem,
} from "@/components/GameSubComponents.tsx";
import {
  PlayerEditor,
  PlayerEditorFor,
  PlayerModel,
  type PlayerModelInstance,
} from "@/components/PlayerInterfaces.tsx";
import { MutableRef, useEffect, useRef } from "preact/hooks";

const DashboardSection = (
  { game, ishost, onlyhost, player, ws }: {
    game: Game;
    ishost: boolean;
    onlyhost: boolean;
    player: PlayerModelInstance | undefined;
    ws: MutableRef<WebSocket | null>;
  },
) => {
  const editing = useSignal<string | null>(null);
  const self = player?.player.value.usersessionid;
  // A host that also plays already edits itself above; don't offer a second sheet.
  const others = game.players.filter((p: Player) => p.usersessionid !== self);
  const target = game.players.find((p: Player) =>
    p.usersessionid === editing.value
  );

  return (
    <div className="w-full h-full  flex flex-col items-center p-4 gap-4">
      {!onlyhost && player != undefined && (
        <PlayerEditor playerM={player} code={game.code} ws={ws} />
      )}

      {ishost && target != undefined && (
        <>
          <button
            type="button"
            className="btn btn-sm self-start"
            onClick={() => {
              editing.value = null;
            }}
          >
            <TbArrowBackUp /> Giocatori
          </button>
          <PlayerEditorFor
            key={target.usersessionid}
            target={target}
            code={game.code}
            ws={ws}
            canRemove
            onRemoved={() => {
              editing.value = null;
            }}
          />
        </>
      )}

      {ishost && target == undefined && (
        <Classifica
          players={others}
          title={others.length ? "Modifica un giocatore" : "Giocatori (0)"}
          onSelect={(p: Player) => {
            editing.value = p.usersessionid;
          }}
        />
      )}
    </div>
  );
};

// More than one player can gang up on a monster, so the side that fights is a
// selection over the roster rather than just "me".
const CombatSection = (
  { game, playerM }: { game: Game; playerM: PlayerModelInstance | undefined },
) => {
  const self = playerM?.player.value.usersessionid;
  const selected = useSignal<string[]>(self ? [self] : []);
  const teamModifier = useSignal(0);
  const enemyLevel = useSignal(1);
  const enemyModifier = useSignal(0);
  const enemyPower = enemyLevel.value + enemyModifier.value;

  const toggle = (id: string) => {
    selected.value = selected.value.includes(id)
      ? selected.value.filter((x) => x !== id)
      : [...selected.value, id];
  };

  // Derived during render (not useComputed) so it always reflects the latest
  // roster: a memoised computed would capture the game from the first render.
  const team = game.players.filter((p: Player) =>
    selected.value.includes(p.usersessionid)
  );
  const teamPower = team.reduce(
    (sum: number, p: Player) => sum + playerPower(p),
    0,
  ) +
    teamModifier.value;

  const color = enemyPower === teamPower
    ? "text-accent"
    : enemyPower > teamPower
    ? "text-error"
    : "text-success";

  return (
    <div className="flex flex-col items-center h-full">
      <div className="flex min-w-[300px] w-full sm:w-2/3 flex-col p-4 h-full">
        <div className="card bg-base-300 rounded-box p-4">
          <div className="text-2xl font-semibold text-center mb-2">
            {team.length === 1 ? team[0].name : `Squadra (${team.length})`}
          </div>

          <div className="flex flex-col gap-1">
            {game.players.length === 0 && (
              <p className="text-center opacity-60">Nessun giocatore</p>
            )}
            {game.players.map((p: Player) => (
              <label
                key={p.usersessionid}
                className="flex items-center gap-2 cursor-pointer"
              >
                <input
                  type="checkbox"
                  className="checkbox checkbox-sm"
                  checked={selected.value.includes(p.usersessionid)}
                  onChange={() => toggle(p.usersessionid)}
                />
                <div className="avatar">
                  <div className="w-8 rounded-full">
                    <img src={p.avatar_url} />
                  </div>
                </div>
                <span className="grow">{p.name}</span>
                <span className="text-sm opacity-70">
                  {playerPower(p)}
                </span>
              </label>
            ))}
          </div>

          <div className="flex items-center justify-center gap-3 mt-3">
            <span>Modificatore</span>
            <div className="join">
              <button
                type="button"
                className="btn btn-neutral btn-sm join-item"
                onClick={() => {
                  teamModifier.value--;
                }}
              >
                -
              </button>
              <span className="btn btn-sm join-item no-animation pointer-events-none">
                {teamModifier.value}
              </span>
              <button
                type="button"
                className="btn btn-neutral btn-sm join-item"
                onClick={() => {
                  teamModifier.value++;
                }}
              >
                +
              </button>
            </div>
          </div>
        </div>

        <div className={"divider divider-vertical " + color}>
          <b className="text-2xl">{teamPower}</b> VS{" "}
          <b className="text-2xl">{enemyPower}</b>
        </div>

        <div className="card bg-base-300 rounded-box grid grid-cols-2 place-items-center p-4">
          <div className="col-span-2 text-2xl font-semibold">Mostro</div>
          <Counter name="Livello" value={enemyLevel} />
          <Counter name="Modificatore" value={enemyModifier} />
        </div>
      </div>
    </div>
  );
};

const RulesSection = () => {
  return (
    <div className="p-4">
      {(raw_rules as Rule[]).map((rule: Rule) => {
        return (
          <details
            key={rule.id}
            className="collapse collapse-arrow bg-base-100 border border-base-300 mt-4"
            name={rule.id}
          >
            <summary className="collapse-title font-semibold">
              {rule.icon} {rule.title}
            </summary>
            <div className="collapse-content text-sm">
              <div dangerouslySetInnerHTML={{ __html: rule.content }}></div>
            </div>
          </details>
        );
      })}
    </div>
  );
};

const TABS = [
  { id: "dashboard", label: "Partita", icon: <TbSwords /> },
  { id: "combat", label: "Mostro", icon: <TbSkull /> },
  { id: "table", label: "Tavolo", icon: <TbCards /> },
  { id: "rules", label: "Regole", icon: <TbMoodPuzzled /> },
] as const;
export default function GameSection(
  { game, player, ishost, lanip, origin }: {
    game: Game;
    player: Player | undefined;
    ishost: boolean;
    lanip: string | null;
    origin: string | null;
  },
) {
  const active_dock = useSignal<string>(TABS[0].id);
  const showQR = useSignal(false);
  const showDice = useSignal(false);
  const showClassifica = useSignal(false);
  const gameSig = useSignal<Game>(game);
  const playerM = player != undefined ? new PlayerModel(player) : undefined;
  const onlyhost = ishost && game.host_only;

  // The page scrolls as one document, so switching away from a long tab (Regole)
  // would otherwise leave the next one scrolled past its own, shorter content.
  useEffect(() => {
    globalThis.scrollTo(0, 0);
  }, [active_dock.value]);

  const wsref = useRef<WebSocket | null>(null);
  useEffect(() => {
    let disposed = false;

    // Replace the player in a fresh array: mutating gameSig's own array in place
    // would leave the signal holding a value it had already emitted.
    const updatePlayer = (incoming: Player) => {
      const players = [...gameSig.value.players];
      const id = players.findIndex((p: Player) =>
        p.usersessionid == incoming.usersessionid
      );
      if (id == -1) return;
      players[id] = incoming;
      gameSig.value = { ...gameSig.value, players };
    };

    // Pull the authoritative roster from the server. Used by the polling
    // fallback and whenever someone joins: a returning player reconnects under a
    // new session id, so merging by id alone would leave their old entry behind
    // as a duplicate that nobody controls.
    const refreshGame = async () => {
      const params = new URLSearchParams({ code: game.code });
      const res = await fetch(`/api/games?${params}`);
      if (res.status === 404) {
        globalThis.location.href = "/";
        return;
      }
      if (!res.ok) return;
      const body = await res.json();
      if (body.game) gameSig.value = body.game as Game;
    };

    // The Vite dev server cannot forward WebSocket upgrades to Fresh, so under
    // `deno task dev` the socket never opens. Fall back to polling so the roster
    // still updates; the production server (`deno task start`) uses the socket.
    let poll: ReturnType<typeof setInterval> | undefined;
    const stopPolling = () => {
      if (poll == undefined) return;
      clearInterval(poll);
      poll = undefined;
    };
    const startPolling = () => {
      if (disposed || poll != undefined) return;
      poll = setInterval(refreshGame, 3000);
    };

    const protocol = location.protocol === "https:" ? "wss" : "ws";
    const ws = new WebSocket(
      `${protocol}://${location.host}/api/wsgames/${game.code}`,
    );
    wsref.current = ws;
    let opened = false;

    // Under Vite the upgrade hangs without ever emitting error or close, so a
    // timeout is the only reliable signal that no socket is coming.
    const openTimeout = setTimeout(() => {
      if (!opened) startPolling();
    }, 4000);

    ws.onopen = () => {
      opened = true;
      clearTimeout(openTimeout);
      stopPolling(); // the socket won, drop the fallback
      // A monitor-only host has no player profile to announce.
      if (player == undefined) return;
      ws.send(JSON.stringify({ type: MessageType.JOIN, player: player }));
    };
    // Also after the socket was open: if it drops later (phone sleep, network
    // change) the roster must keep updating on its own, so poll from then on.
    ws.onerror = () => startPolling();
    ws.onclose = () => startPolling();
    ws.onmessage = (e) => {
      const message = JSON.parse(e.data);
      switch (message.type as (MessageType)) {
        case MessageType.JOIN:
          // Re-read the roster rather than appending: the joiner may be a
          // returning player whose old entry must disappear at the same time.
          refreshGame();
          break;
        case MessageType.DELETEGAME:
          globalThis.location.href = "/";
          break;
        case MessageType.PLAYERCHANGE:
          if (message.player == null) return;
          updatePlayer(message.player as Player);
          break;
        case MessageType.PLAYERREMOVED: {
          if (message.usersessionid == null) return;
          // Removed yourself? You are no longer allowed in the room.
          if (message.usersessionid === player?.usersessionid) {
            globalThis.location.href = "/";
            return;
          }
          gameSig.value = {
            ...gameSig.value,
            players: gameSig.value.players.filter(
              (p: Player) => p.usersessionid !== message.usersessionid,
            ),
          };
          break;
        }
      }
    };

    return () => {
      disposed = true;
      wsref.current = null;
      clearTimeout(openTimeout);
      stopPolling();
      ws.close();
    };
  }, []);

  return (
    <div className="flex flex-col min-h-screen w-full">
      {showQR.value && (
        <AbsoluteSection show={showQR}>
          <QRCode
            code={game.code}
            canDelete={ishost}
            lanip={lanip}
            origin={origin}
            ws={wsref}
          />
        </AbsoluteSection>
      )}
      {showDice.value && (
        <AbsoluteSection show={showDice}>
          <Dice />
        </AbsoluteSection>
      )}
      {showClassifica.value && (
        <AbsoluteSection show={showClassifica}>
          <Classifica players={gameSig.value.players} />
        </AbsoluteSection>
      )}

      <div className="navbar bg-base-300 shadow-sm sticky top-0 z-30">
        <div className="navbar-start">
          <a className="btn btn-link" href="/">
            <TbDoorExit class="h-6 w-auto text-[#7c2808]" />
          </a>
        </div>
        <div className="navbar-center">
          <p className="font-semibold text-xl">Munchkin</p>
        </div>
        <div className="navbar-end">
          <b className="hidden sm:contents">{game.code}</b>
          <button
            type="button"
            className="btn btn-link"
            aria-label="Mostra QR"
            onClick={() => {
              showQR.value = true;
            }}
          >
            <TbQrcode class="h-6 w-auto text-[#7c2808]" />
          </button>
        </div>
      </div>

      <main className="flex-1 relative">
        {active_dock.value === TABS[0].id && (
          <DashboardSection
            game={gameSig.value}
            ishost={ishost}
            onlyhost={onlyhost}
            player={playerM}
            ws={wsref}
          />
        )}
        {active_dock.value === TABS[1].id && (
          <CombatSection game={gameSig.value} playerM={playerM} />
        )}
        {active_dock.value === TABS[2].id && (
          <TableSection players={gameSig.value.players} />
        )}
        {active_dock.value === TABS[3].id && <RulesSection />}
      </main>

      {/* Outside <main> so it stays put on every tab instead of scrolling away. */}
      <ToolBox>
        <ToolBoxItem
          label="Dado"
          onClick={() => {
            showDice.value = true;
          }}
        >
          <TbDice />
        </ToolBoxItem>
        <ToolBoxItem
          label="Classifica"
          onClick={() => {
            showClassifica.value = true;
          }}
        >
          <TbUsersGroup />
        </ToolBoxItem>
      </ToolBox>

      <div className="dock dock-lg bg-base-300 text-base-content !sticky bottom-0 z-30">
        {TABS.map(({ id, label, icon }) => {
          const isActive = active_dock.value === id;
          return (
            <button
              type="button"
              class={isActive ? "dock-active" : ""}
              key={id}
              onClick={() => {
                active_dock.value = id;
              }}
            >
              {icon} <span className="dock-label">{label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
