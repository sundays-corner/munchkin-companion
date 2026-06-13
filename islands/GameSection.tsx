import {
  TbBook,
  TbDice,
  TbDoorExit,
  TbMinus,
  TbPlus,
  TbQrcode,
  TbSkull,
  TbSwords,
  TbTools,
  TbUsersGroup,
  TbX,
} from "@preact-icons/tb";
import { Signal, useSignal } from "@preact/signals";
import raw_rules from "../static/rule.json" with { type: "json" };
import { Game, Player } from "@/backend/interfaces.ts";
import { AbsoluteSection, Dice, QRCode } from "@/components/GameSubComponents.tsx";

const TABS = [
  { id: "dashboard", label: "Partita", icon: <TbSwords /> },
  { id: "combat", label: "Mostro", icon: <TbSkull /> },
  { id: "rules", label: "Regole", icon: <TbBook /> },
] as const;

const DashboardSection = (
  { game, session, player, showDice }: {
    game: Game;
    session: string;
    player: Signal<Player | undefined>;
    showDice: Signal<boolean>
  },
) => {
  if (game.host_only && game.host_session_id == session) {
    return <></>;
  } else {
    return (
      <div className="w-full h-full  flex flex-col items-center p-4 gap-4">
        {player.value != undefined && (
          <>
            <h1 className="text-2xl font-semibold text-center">
              {player.value.name}
            </h1>
            <div className="stats stats-horizontal shadow">
  <div className="stat">
    <div className="stat-title">Totale Potenza</div>
    <div className="stat-value text-center">{player.value.equipaggiamento + player.value.level}</div>
  </div>

    <div className="stat text-secondary">
      <div className="avatar">
        <div className="w-24">
          <img src={player.value.avatar_url}/>
        </div>
      </div>
    </div>

</div>
<div className="w-full">
<p className="text-semibold">Livello</p>
            <div className="w-full max-w-xs">
          <input
            type="range"
            min={1}
            max="10"
            value={player.value.level}
            className="range"
            step="1"
          />
          <div className="flex justify-between px-2 mt-2 text-xs">
            <span>1</span>
            <span>2</span>
            <span>3</span>
            <span>4</span>
            <span>5</span>
            <span>6</span>
            <span>7</span>
            <span>8</span>
            <span>9</span>
            <span>10</span>
          </div>
        </div>
            </div>
          <p>Equipaggiamento</p>
          <div className="join">
  <button className="btn join-item h-full"><TbMinus /></button>
  <div className="join-item px-10 stat-value">{player.value.equipaggiamento}</div>
  <button className="btn join-item h-full"><TbPlus /></button>
</div>
<div className="grow-1" />

<button className="btn btn-accent">Salva</button>
          </>
        )}
        <div className="fab" style="position:absolute">
          <div
            tabIndex={0}
            role="button"
            className="btn btn-lg btn-circle btn-secondary"
          >
            <TbTools />
          </div>
          <div className="fab-close">
            <span className="btn btn-circle btn-lg btn-error">
              <TbX />
            </span>
          </div>
          <div>
            Dado<button type="button" className="btn btn-lg btn-circle" onClick={() => showDice.value = true}>
              <TbDice />
            </button>
          </div>
          <div>
            Classifica<button type="button" className="btn btn-lg btn-circle">
              <TbUsersGroup />
            </button>
          </div>
        </div>
      </div>
    );
  }
};

const CombatSection = ({player} : {player : Signal<Player | undefined>}) => {
  return (
    <div className="flex flex-col items-center h-full">
      <div className="flex min-w-[300px] w-2/3 flex-col p-4 h-full">
        <div className="card bg-base-300 rounded-box flex  h-20 grow place-items-center gap-4 p-4">
          <p className="text-4xl">0</p>
          Livello
          <div className="join">
  <button className="btn join-item h-full"><TbMinus /></button>
  <div className="join-item px-10 stat-value">0</div>
  <button className="btn join-item h-full"><TbPlus /></button>
</div>
<div className="join">
  <button className="btn join-item h-full"><TbMinus /></button>
  <div className="join-item px-10 stat-value">0</div>
  <button className="btn join-item h-full"><TbPlus /></button>
</div>
        </div>
        <div className="divider divider-vertical">VS</div>
        <div className="card bg-base-300 rounded-box grid h-20 grow place-items-center">
          content
        </div>
      </div>
    </div>
  );
};

const RulesSection = () => {
  return (
    <div className="p-4">
      {(raw_rules as any[]).map((rule: any) => {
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

export default function GameSection(
  { game, session }: { game: Game; session: string },
) {
  const active_dock = useSignal<string>(TABS[0].id);
  const showQR = useSignal(false);
  const showDice = useSignal(false);
  const init_p: Player | undefined = game.players.find((p) => {
    if (p.usersessionid == session) return p;
  });
  const player = useSignal<Player | undefined>(init_p);

  return (
    <div className="flex flex-col h-screen w-full">
      {showQR.value && (
        <AbsoluteSection show={showQR}>
          <QRCode code={game.code} size="200" />
        </AbsoluteSection>
      )}
      {showDice.value && (
        <AbsoluteSection show={showDice}>
          <Dice />
        </AbsoluteSection>
      )}

      <div className="navbar bg-base-300 shadow-sm">
        <div className="navbar-start">
          <a className="btn btn-link" href="/">
            <TbDoorExit className="h-6 w-auto" />
          </a>
        </div>
        <div className="navbar-center">
          <p className="font-semibold text-xl">Munchkin</p>
        </div>
        <div className="navbar-end">
          <b>{game.code}</b>
          <button
            type="button"
            className="btn btn-link"
            onClick={() => {
              showQR.value = true;
            }}
          >
            <TbQrcode className="h-6 w-auto" />
          </button>
        </div>
      </div>
      <main className="flex-1 overflow-y-auto relative">
        {active_dock.value === "dashboard" && (
          <DashboardSection game={game} session={session} player={player} showDice={showDice} />
        )}
        {active_dock.value === "combat" && <CombatSection player={player}/>}
        {active_dock.value === "rules" && <RulesSection />}
      </main>
      <div
        className="dock dock-lg bg-base-300 text-base-content"
        style="position:relative!important"
      >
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
