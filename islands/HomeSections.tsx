import {
  TbArrowBackUp,
  TbDoorEnter,
  TbEye,
  TbHexagonPlus,
  TbInfoCircle,
  TbMoodPlus,
  TbSwords,
  TbUserShield,
} from "@preact-icons/tb";
import { Signal, useSignal } from "@preact/signals";
import { JoinPlayerForm, PlayerJoinModel } from "@/components/PlayerInterfaces.tsx";
import { useEffect } from "preact/hooks";
import { ComponentChildren } from "preact";


//TODO: ADD error showing
const CreateSection = () => {
  const current_tab = useSignal("player");
  const player = new PlayerJoinModel({ name: "", sex: "M", imgurl: "" });

  const handleCreate = async () => {
    const response = await fetch('/api/games', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({...player.playerJoin.value, onlyhost: current_tab.value == 'host'})
      }
    );
    if (response.ok) {
      const game = await response.json()
      globalThis.location.href = `/game?code=${game.code}`;
    }
  };

  return (
    <>
      <div role="tablist" className="tabs tabs-box">
        <a
          role="tab"
          className={(current_tab.value === "player" ? "tab-active" : "") + " tab"}
          onClick={() => current_tab.value = "player"}>
          <TbUserShield /> Giocatore
        </a>
        <a
          role="tab"
          className={(current_tab.value === "host" ? "tab-active" : "") +
            " tab"}
          onClick={() => {
            current_tab.value = "host";
            player.playerJoin.value = { name: "", sex: "M", imgurl: "" };
          }}
        >
          <TbEye /> Host
        </a>
      </div>
      <div className="flex flex-col items-center gap-3" >
        {current_tab.value === "player" && <JoinPlayerForm player={player} />}
        {current_tab.value === "host" && <div role="alert" className="alert">
            <TbInfoCircle class="h-6/10 w-auto" />
            <p>Il tuo dispositivo fungerà da <b>schermo condiviso</b>.Potrai vedere e modificare tutti i giocatori.</p>
          </div>}
        <button
          type="submit"
          className="btn btn-neutral"
          onClick={handleCreate}
          disabled={!player.isValid.value && current_tab.value !== "host"}>
          <TbSwords />Crea Partita
        </button>
      </div>
    </>
  );
};

//TODO: ADD error showing
const JoinSession = (props: {code: string | null }) => {
  const code = useSignal(props.code ?? "");
  const isNew = useSignal(false);
  const checking = useSignal(false);
  const player = new PlayerJoinModel({ name: "", sex: "M", imgurl: "" });

  // Check the game: if this device is already in it, enter the room directly;
  // otherwise reveal the player form so a new member can join.
  const enterRoom = async () => {
    const param = new URLSearchParams({ code: code.value });
    const response = await fetch(`/api/games?${param}`);
    if (!response.ok) return;
    const game = await response.json();
    if (game.alreadylogged) { globalThis.location.href = `/game?code=${game.code}`; }
    else { isNew.value = true; }
  };

  const addPlayer = async () => {
    const response = await fetch(`/api/addplayer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({player : player.playerJoin.value, code: code.value})
    });
    if (response.ok) {
      const game = await response.json();
      globalThis.location.href = `/game?code=${game.code}`;
    }
  };

  const handleJoin = async () => {
    if (isNew.value) await addPlayer();
    else await enterRoom();
  };

  // Arrived via QR / shared link: skip the code-entry step automatically.
  useEffect(() => {
    if (props.code && props.code.length === 6) {
      checking.value = true;
      enterRoom().finally(() => { checking.value = false; });
    }
  }, []);

  if (checking.value) {
    return <span className="loading loading-spinner loading-lg"></span>;
  }

  return (<>
    <fieldset className={(isNew.value ? "hidden " : "") + "fieldset"}>
      <legend className="text-center fieldset-legend">Game Code</legend>
      <label className="otp">
      <span></span><span></span><span></span><span></span><span></span><span></span>
      <input type="text"
        value={code}
        hidden={isNew}
        placeholder="PR0V4."
        maxLength={6}
        autocomplete="one-time-code"
        name="gamecode"
        disabled={isNew}
        onInput={(e) => { code.value = (e.currentTarget as HTMLInputElement).value.toUpperCase(); }}
      />
      </label>
    </fieldset>
    {isNew.value && <JoinPlayerForm player={player}/>}
    {code.value.length === 6 && 
      <button type="submit" className="btn btn-neutral" disabled={isNew.value && !player.isValid.value} onClick={handleJoin}><TbMoodPlus/>Unisciti</button>
    }
  </>);
};

//FIXED (best i can do) -RM
const Subsection = ({mode, children} : { mode : Signal<string>; children : ComponentChildren}) => {
  return (
    <>
    <button
      type="button"
      className="btn absolute top-4 left-4"
      onClick={() => mode.value = "home"}>
      <TbArrowBackUp />Indietro
    </button>
    {children}
    </>
  )
}

const HomeSection = ({ mode }: { mode: Signal<string> }) => {
  return (
    <>
      <button
        type="button"
        className="btn btn-lg btn-wide p-10"
        onClick={() => { mode.value = "create"; }}>
        <TbHexagonPlus class="min-w-6 w-6 h-6" /> Crea Partita
      </button>
      <button
        type="button"
        className="btn btn-lg btn-wide p-10"
        onClick={() => { mode.value = "join"; }}>
        <TbDoorEnter class="min-w-6 w-6 h-6" /> Unisciti
      </button>
    </>
  );
};

export default function SectionManager() {
  const mode = useSignal("home");
  const code = useSignal<string | null>(null);

  useEffect(() => {
    if (globalThis?.location?.search) {
      const params = new URLSearchParams(globalThis.location.search);
      const c = params.get("code");
      if (c != null) { code.value = c; mode.value = "join"; }
    }
  }, []); //load only on first render

  return (
    <div className="space-y-3 mt-5 flex items-center flex-col w-full">
      {mode.value === "home"   && <HomeSection mode={mode}/>}
      {mode.value === "create" && <Subsection mode={mode}><CreateSection/></Subsection>}
      {mode.value === "join"   && <Subsection mode={mode}><JoinSession code={code.value}/></Subsection>}
    </div>
  );
};