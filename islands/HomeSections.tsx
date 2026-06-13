import {
  TbArrowBackUp,
  TbDoorEnter,
  TbEye,
  TbGenderFemale,
  TbGenderMale,
  TbHexagonPlus,
  TbInfoCircle,
  TbSwords,
  TbUser,
  TbUserShield,
} from "@preact-icons/tb";
import { Signal, useComputed, useSignal } from "@preact/signals";
import { AvatarPicker } from "@/components/PlayerInterfaces.tsx";

const HomeSection = (props: { mode: Signal<string> }) => {
  return (
    <>
      <button
        type="button"
        className="btn btn-lg btn-wide p-10"
        onClick={() => {
          props.mode.value = "create";
        }}
      >
        <TbHexagonPlus className="min-w-6 w-6 h-6" /> Crea Partita
      </button>
      <button
        type="button"
        className="btn btn-lg btn-wide p-10"
        onClick={() => {
          props.mode.value = "join";
        }}
      >
        <TbDoorEnter className="min-w-6 w-6 h-6" /> Unisciti
      </button>
    </>
  );
};

const CreateSection = (props: { mode: Signal<string> }) => {
  const current_tab = useSignal("player");
  const player_data = useSignal({
    name: "",
    sex: "M",
    imgurl: "",
  });
  const validPlayer = useComputed(() =>
    player_data.value.name != "" && player_data.value.imgurl != "" && player_data.value.sex != ""
  );

  const handleCreate = async (e : any) => {
    e.preventDefault();
    console.log("Create");
    
    const response = await fetch('/api/game', {
      method: 'POST',
      headers: {
          'Content-Type': 'application/json'
      },
      body: JSON.stringify({...player_data.value, ishost: current_tab.value == 'host'})
      }
    )
    if (response.ok) {
      const game = await response.json()
      globalThis.location.href = `/game?id=${game.code}`;
    }

  };

  return (
    <>
      <button
        type="button"
        className="absolute top-4 left-4 btn"
        onClick={() => props.mode.value = "home"}
      >
        <TbArrowBackUp />Indietro
      </button>
      <div role="tablist" className="tabs tabs-box">
        <a
          role="tab"
          className={(current_tab.value === "player" ? "tab-active" : "") +
            " tab"}
          onClick={() => current_tab.value = "player"}
        >
          <TbUserShield /> Giocatore
        </a>
        <a
          role="tab"
          className={(current_tab.value === "host" ? "tab-active" : "") +
            " tab"}
          onClick={() => {
            current_tab.value = "host";
            player_data.value = { name: "", sex: "M", imgurl: "" };
          }}
        >
          <TbEye /> Host
        </a>
      </div>
      <form
        onSubmit={handleCreate}
        className="flex flex-col items-center gap-3"
      >
        {current_tab.value === "player" && (
          <>
            <label className="input">
              <TbUser />
              <input
                type="text"
                required
                placeholder="Es. Barbara la Barbara"
                maxLength={30}
                onInput={(e) => {
                  player_data.value = {
                    ...player_data.value,
                    "name": (e.currentTarget as HTMLInputElement).value,
                  };
                }}
              />
              <label className="toggle text-base-content w-10 h-auto">
                <input
                  type="checkbox"
                  onInput={(_e) => {
                    player_data.value = {
                      ...player_data.value,
                      "sex": player_data.value.sex == "M" ? "F" : "M",
                    };
                    console.log(player_data.value);
                  }}
                />
                <TbGenderMale aria-label="enabled" />
                <TbGenderFemale aria-label="disabled" />
              </label>
            </label>
            <AvatarPicker user={player_data} />
          </>
        )}
        {current_tab.value === "host" &&
          (
            <div role="alert" className="alert alert-info">
              <TbInfoCircle className="h-8/10 w-auto" />
              <span>
                Il tuo dispositivo fungerà da
                <strong>schermo condiviso</strong>.<br />Potrai vedere e
                modificare tutti i giocatori.
              </span>
            </div>
          )}
        <button
          type="submit"
          className="btn btn-neutral"
          disabled={!validPlayer.value && current_tab.value !== "host"}
        >
          <TbSwords />Crea Partita
        </button>
      </form>
    </>
  );
};

const JoinSession = (props: { mode: Signal<string>; code: string | null }) => {
  const code = useSignal(props.code ?? "");

  const handleJoin = (e: any) => {
    
  };

  return (
    <>
      <button
        type="button"
        className="btn absolute top-4 left-4"
        onClick={() => props.mode.value = "home"}
      >
        <TbArrowBackUp />Indietro
      </button>
      <form onSubmit={handleJoin}>
        <fieldset className="fieldset">
          <legend className="text-center fieldset-legend">Game Code</legend>
          <input
            type="text"
            value={code}
            className="input"
            placeholder="Es. AB3X7Z"
            maxLength={6}
            autoFocus
            onInput={(e) => { code.value = (e.currentTarget as HTMLInputElement).value }}
          />
          {code.value.length === 6 && (
            <button type="submit" className="btn btn-neutral">Unisciti</button>
          )}
        </fieldset>
      </form>
    </>
  );
};

export default function SectionManager() {
  const mode = useSignal("home");
  let params = null;
  let code = null;
  if (globalThis?.location?.search) {
    params = new URLSearchParams(globalThis.location.search);
    code = params.get("code");
  }
  if (code != null) mode.value = "join";

  return (
    <div className="space-y-3 mt-5 flex items-center flex-col w-full">
      {mode.value === "home" && <HomeSection mode={mode} />}
      {mode.value === "create" && <CreateSection mode={mode} />}
      {mode.value === "join" && <JoinSession mode={mode} code={code} />}
    </div>
  );
};