// Rule bodies come from static/rule.json, authored in this repo, so the single
// dangerouslySetInnerHTML below never receives user-supplied markup.
// deno-lint-ignore-file react-no-danger
import {
  TbDice,
  TbDoorExit,
  TbMoodPuzzled,
  TbQrcode,
  TbSkull,
  TbSwords,
  TbUsersGroup,
} from "@preact-icons/tb";
import { useSignal, useComputed } from "@preact/signals";
import raw_rules from "../static/rule.json" with { type: "json" };
import type { Game, Player, Rule } from "@/backend/Interfaces.ts";
import { MessageType } from "@/backend/enum.ts";
import { AbsoluteSection, BattleModel, Classifica, Dice, ParameterEditor, ToolBox, QRCode } from "@/components/GameSubComponents.tsx";
import { PlayerEditor, PlayerModel, type PlayerModelInstance } from "@/components/PlayerInterfaces.tsx";
import { MutableRef, useEffect, useRef } from "preact/hooks";

const DashboardSection = ({ game, onlyhost, player, ws }: { game: Game; onlyhost: boolean; player: PlayerModelInstance | undefined; ws : MutableRef<WebSocket|null> }) => {
  return (<div className="w-full h-full  flex flex-col items-center p-4 gap-4">
    {onlyhost && <Classifica players={game.players}/>}
    {!onlyhost && player != undefined && <PlayerEditor playerM={player} code={game.code} ws={ws}/>}
  </div>)
};

const CombatSection = ({playerM} : {playerM : PlayerModelInstance | undefined}) => {
  const enemy = new BattleModel({level: 1, oggetti: 0, modificatore: 0});
  const playerB = new BattleModel({level: playerM?.player?.value?.level ?? 0, oggetti: playerM?.player?.value?.equipaggiamento ?? 0, modificatore: 0});
  const color = useComputed(() => {
    if (enemy.totalpower.value == playerB.totalpower.value) { return "text-accent" }
    else if (enemy.totalpower.value > playerB.totalpower.value) { return "text-error" }
    else { return "text-success" }
  });

  return (
    <div className="flex flex-col items-center h-full">
      <div className="flex min-w-[300px] w-full sm:w-2/3 flex-col p-4 h-full">
        <div className="card bg-base-300 rounded-box grid grid-cols-3 h-20 grow place-items-center p-4 grid-rows-6">
          <div className="col-span-3 text-2xl font-semibold">{playerM?.player?.value?.name ?? "Player"}</div>
          <ParameterEditor name="Livello" model={playerB} parameter="level"/>
          <ParameterEditor name="Oggetti" model={playerB} parameter="oggetti"/>
          <ParameterEditor name="Modificatore" model={playerB} parameter="modificatore" />
        </div>
        <div className={"divider divider-vertical " + color}>
          <b className="text-2xl">{playerB.totalpower}</b> VS <b className="text-2xl">{enemy.totalpower}</b>
        </div>
        <div className="card bg-base-300 rounded-box grid grid-cols-2 h-20 grow place-items-center">
          <div className="col-span-3 text-2xl font-semibold">Mostro</div>
          <ParameterEditor name="Livello" model={enemy} parameter="level"  />
          <ParameterEditor name="Modificatore" model={enemy} parameter="modificatore" />
        </div>
      </div>
    </div>);
};

const RulesSection = () => {
  return (
    <div className="p-4">
      {(raw_rules as Rule[]).map((rule: Rule) => {
        return (
          <details
            key={rule.id}
            className="collapse collapse-arrow bg-base-100 border border-base-300 mt-4"
            name={rule.id} >
            <summary className="collapse-title font-semibold">{rule.icon} {rule.title}</summary>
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
  { id: "rules", label: "Regole", icon: <TbMoodPuzzled /> },
] as const;
export default function GameSection({ game, player, ishost, lanip }: { game: Game, player: Player | undefined, ishost: boolean, lanip: string | null }) {
  const active_dock = useSignal<string>(TABS[0].id);
  const showQR = useSignal(false);
  const showDice = useSignal(false);
  const showClassifica = useSignal(false);
  const gameSig = useSignal<Game>(game);
  let playerM = undefined;
  if ( player != undefined) { playerM = new PlayerModel(player); }
  const onlyhost = ishost && game.host_only;

  const wsref = useRef<WebSocket|null>(null);
  useEffect(() => {
    let disposed = false;

    // Replace the player in a fresh array: mutating gameSig's own array in place
    // would leave the signal holding a value it had already emitted.
    const upsertPlayer = (incoming: Player, addIfMissing: boolean) => {
      const players = [...gameSig.value.players];
      const id = players.findIndex((p: Player) => p.usersessionid == incoming.usersessionid);
      if (id != -1) { players[id] = incoming; }
      else if (addIfMissing) { players.push(incoming); }
      else { return; }
      gameSig.value = { ...gameSig.value, players };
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
      poll = setInterval(async () => {
        const params = new URLSearchParams({ code: game.code });
        const res = await fetch(`/api/games?${params}`);
        if (res.status === 404) { globalThis.location.href = "/"; return; }
        if (!res.ok) return;
        const body = await res.json();
        if (body.game) { gameSig.value = body.game as Game; }
      }, 3000);
    };

    const protocol = location.protocol === "https:" ? "wss" : "ws";
    const ws = new WebSocket(`${protocol}://${location.host}/api/wsgames/${game.code}`);
    wsref.current = ws;
    let opened = false;

    // Under Vite the upgrade hangs without ever emitting error or close, so a
    // timeout is the only reliable signal that no socket is coming.
    const openTimeout = setTimeout(() => { if (!opened) startPolling(); }, 4000);

    ws.onopen = () => {
      opened = true;
      clearTimeout(openTimeout);
      stopPolling(); // the socket won, drop the fallback
      // A monitor-only host has no player profile to announce.
      if (player == undefined) return;
      ws.send(JSON.stringify({type: MessageType.JOIN, player: player}));
    };
    ws.onerror = () => { if (!opened) startPolling(); };
    ws.onclose = () => { if (!opened) startPolling(); };
    ws.onmessage = (e) => {
      const message = JSON.parse(e.data);
      switch(message.type as (MessageType)) {
        case MessageType.JOIN:
          if (message.player == null) return;
          upsertPlayer(message.player as Player, true);
          break;
        case MessageType.DELETEGAME:
          globalThis.location.href = "/";
          break;
        case MessageType.PLAYERCHANGE:
          if (message.player == null) return;
          upsertPlayer(message.player as Player, false);
          break;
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
    <div className="flex flex-col h-screen w-full">
      {showQR.value && (<AbsoluteSection show={showQR}><QRCode code={game.code} canDelete={ishost} size="200" lanip={lanip} ws={wsref}/></AbsoluteSection>)}
      {showDice.value && (<AbsoluteSection show={showDice}><Dice/></AbsoluteSection>)}
      {showClassifica.value && (<AbsoluteSection show={showClassifica}><Classifica players={gameSig.value.players}/></AbsoluteSection>)}
      
      <div className="navbar bg-base-300 shadow-sm">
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
            onClick={() => { showQR.value = true; }}>
            <TbQrcode class="h-6 w-auto text-[#7c2808]" />
          </button>
        </div>
      </div>

      <main className="flex-1 overflow-y-auto relative">
        {active_dock.value === TABS[0].id  && <>
          <DashboardSection game={gameSig.value} onlyhost={onlyhost} player={playerM} ws={wsref}/>
          <ToolBox>
            <div>Dado <button type="button" className="btn btn-lg btn-circle" onClick={() => { showDice.value = true; }}><TbDice /></button></div>
            {!onlyhost && <div>Classifica <button type="button" className="btn btn-lg btn-circle" onClick={() => { showClassifica.value = true; }}><TbUsersGroup /></button></div>}
          </ToolBox>
        </>}
        {active_dock.value === TABS[1].id  && <CombatSection playerM={playerM}/>}
        {active_dock.value === TABS[2].id  && <RulesSection/> }
      </main>
      
      <div className="dock dock-lg bg-base-300 text-base-content !relative" >
        {TABS.map(({ id, label, icon }) => {
          const isActive = active_dock.value === id;
          return (
            <button
              type="button"
              class={isActive ? "dock-active" : ""}
              key={id}
              onClick={() => { active_dock.value = id; }} >
              {icon} <span className="dock-label">{label}</span>
            </button>);
        })}
      </div>
    </div>
  );
}
