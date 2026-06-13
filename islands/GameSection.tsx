import {
  TbBook,
  TbDice,
  TbDoorExit,
  TbQrcode,
  TbSkull,
  TbSwords,
  TbTools,
  TbUsersGroup,
  TbX,
} from "@preact-icons/tb";
import { useSignal } from "@preact/signals";
import raw_rules from "../static/rule.json" with { type: "json" };
import { Game } from "@/backend/interfaces.ts";
import {AbsoluteSection, Classifica, QRCode} from "@/components/GameSubComponents.tsx";

const TABS = [
  { id: "dashboard", label: "Partita", icon: <TbSwords /> },
  { id: "combat", label: "Mostro", icon: <TbSkull /> },
  { id: "rules", label: "Regole", icon: <TbBook /> },
] as const;

const DashboardSection = ({game, session} : {game: Game, session: string}) => {

  if (game.host_only && game.host_session_id == session) {
    return <></>
  }
  else {
      return (
    <>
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
          Dado<button type="button" className="btn btn-lg btn-circle">
            <TbDice />
          </button>
        </div>
        <div>
          Classifica<button type="button" className="btn btn-lg btn-circle">
            <TbUsersGroup />
          </button>
        </div>
      </div>
    </>
  );
  }

};

const CombatSection = () => {
  return (
    <div className="flex flex-col items-center h-full">
      <div className="flex min-w-[300px] w-2/3 flex-col p-4 h-full">
        <div className="card bg-base-300 rounded-box grid h-20 grow place-items-center">
          content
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

export default function GameSection({game, session} : {game : Game, session : string}) {
  const active_dock = useSignal<string>(TABS[0].id);
  const showQR = useSignal(false);

  return (
    <div className="flex flex-col h-screen w-full">

      { showQR.value && <AbsoluteSection show={showQR}><QRCode code={game.code} size="200"/></AbsoluteSection>}
      
      <div className="navbar bg-base-300 shadow-sm">
        <div className="navbar-start">
          <a className="btn btn-link" href="/">
            <TbDoorExit className="h-6 w-auto" />
          </a>
        </div>
        <div className="navbar-center">
          <a className="btn btn-ghost text-xl">Munchkin</a>
        </div>
        <div className="navbar-end">
            <b>{game.code}</b>
          <button type="button" className="btn btn-link" onClick={() => {showQR.value = true}}>
            <TbQrcode className="h-6 w-auto" />
          </button>
        </div>
      </div>
      <main className="flex-1 overflow-y-auto relative">
        {active_dock.value === "dashboard" && <DashboardSection game={game} session={session} />}
        {active_dock.value === "combat" && <CombatSection />}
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
