import {
  TbArrowBackUp,
  TbDoorEnter,
  TbEye,
  TbHexagonPlus,
  TbInfoCircle,
  TbMoodPlus,
  TbSwords,
  TbUserSearch,
  TbUserShield,
} from "@preact-icons/tb";
import { Signal, useSignal } from "@preact/signals";
import {
  JoinPlayerForm,
  PlayerJoinModel,
} from "@/components/PlayerInterfaces.tsx";
import { useEffect } from "preact/hooks";
import { ComponentChildren } from "preact";

//TODO: surface creation failures, the way JoinSession does
const CreateSection = () => {
  const current_tab = useSignal("player");
  const player = new PlayerJoinModel({ name: "", sex: "M", imgurl: "" });

  const handleCreate = async () => {
    const response = await fetch("/api/games", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...player.playerJoin.value,
        onlyhost: current_tab.value == "host",
      }),
    });
    if (response.ok) {
      const game = await response.json();
      globalThis.location.href = `/game?code=${game.code}`;
    }
  };

  return (
    <>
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
            player.edit({ name: "", imgurl: "" });
          }}
        >
          <TbEye /> Host
        </a>
      </div>
      <div className="flex flex-col items-center gap-3">
        {current_tab.value === "player" && <JoinPlayerForm player={player} />}
        {current_tab.value === "host" && (
          <div role="alert" className="alert">
            <TbInfoCircle class="h-6/10 w-auto" />
            <p>
              Il tuo dispositivo fungerà da{" "}
              <b>schermo condiviso</b>.Potrai vedere e modificare tutti i
              giocatori.
            </p>
          </div>
        )}
        <button
          type="submit"
          className="btn btn-neutral"
          onClick={handleCreate}
          disabled={!player.isValid.value && current_tab.value !== "host"}
        >
          <TbSwords />Crea Partita
        </button>
      </div>
    </>
  );
};

type RosterEntry = { name: string; avatar_url: string; level: number };

const JoinSession = (props: { code: string | null }) => {
  const code = useSignal(props.code ?? "");
  // "code" -> enter the code; "choose" -> new player or reclaim an existing one;
  // "new" -> the join form; "claim" -> pick yourself out of the roster.
  const stage = useSignal<"code" | "choose" | "new" | "claim">("code");
  const checking = useSignal(false);
  const roster = useSignal<RosterEntry[]>([]);
  const error = useSignal<string | null>(null);
  const player = new PlayerJoinModel({ name: "", sex: "M", imgurl: "" });

  // Check the game: if this device is already in it, enter the room directly;
  // otherwise ask whether this is a new player or a returning one.
  const enterRoom = async () => {
    const param = new URLSearchParams({ code: code.value });
    const response = await fetch(`/api/games?${param}`);
    if (!response.ok) {
      error.value = "Partita non trovata";
      return;
    }
    const game = await response.json();
    if (game.alreadylogged) {
      globalThis.location.href = `/game?code=${game.code}`;
      return;
    }
    roster.value = (game.roster ?? []) as RosterEntry[];
    // Nobody to reclaim yet, so skip straight to the join form.
    stage.value = roster.value.length ? "choose" : "new";
  };

  const addPlayer = async () => {
    const response = await fetch(`/api/addplayer`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        player: player.playerJoin.value,
        code: code.value,
      }),
    });
    if (response.ok) {
      const game = await response.json();
      globalThis.location.href = `/game?code=${game.code}`;
    } else {
      error.value = "Impossibile unirsi alla partita";
    }
  };

  // Re-attach this device to a player that is already in the game, for when the
  // automatic re-entry did not recognise it (cleared cookies, new browser, ...).
  const claim = async (index: number) => {
    error.value = null;
    const response = await fetch(`/api/claimplayer`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: code.value, index }),
    });
    if (response.ok) {
      const game = await response.json();
      globalThis.location.href = `/game?code=${game.code}`;
    } else {
      const body = await response.json().catch(() => ({}));
      error.value = body.error ?? "Impossibile recuperare il giocatore";
    }
  };

  // Arrived via QR / shared link: skip the code-entry step automatically.
  useEffect(() => {
    if (props.code && props.code.length === 6) {
      checking.value = true;
      enterRoom().finally(() => {
        checking.value = false;
      });
    }
  }, []);

  if (checking.value) {
    return <span className="loading loading-spinner loading-lg"></span>;
  }

  const errorBox = error.value
    ? (
      <div role="alert" className="alert alert-error">
        <span>{error.value}</span>
      </div>
    )
    : null;

  if (stage.value === "choose") {
    return (
      <>
        {errorBox}
        <p className="text-center">Sei già in questa partita?</p>
        <button
          type="button"
          className="btn btn-neutral btn-wide"
          onClick={() => {
            stage.value = "new";
          }}
        >
          <TbMoodPlus />Sono un nuovo giocatore
        </button>
        <button
          type="button"
          className="btn btn-wide"
          onClick={() => {
            stage.value = "claim";
          }}
        >
          <TbUserSearch />Sono già in partita
        </button>
      </>
    );
  }

  if (stage.value === "claim") {
    return (
      <>
        {errorBox}
        <p className="text-center">Quale giocatore sei?</p>
        <div className="flex flex-col gap-2 w-full max-w-md">
          {roster.value.map((p, i) => (
            <button
              type="button"
              key={`${p.name}-${i}`}
              className="flex items-center gap-3 bg-base-200 hover:bg-base-300 rounded-box p-2 w-full"
              onClick={() => claim(i)}
            >
              <div className="avatar">
                <div className="w-10 rounded-full">
                  <img src={p.avatar_url} />
                </div>
              </div>
              <span className="font-semibold grow text-left">{p.name}</span>
              <span className="badge badge-neutral">Liv. {p.level}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => {
            stage.value = "choose";
          }}
        >
          <TbArrowBackUp />Indietro
        </button>
      </>
    );
  }

  const isNew = stage.value === "new";
  return (
    <>
      {errorBox}
      <fieldset className={(isNew ? "hidden " : "") + "fieldset"}>
        <legend className="text-center fieldset-legend">Game Code</legend>
        <label className="otp">
          <span></span>
          <span></span>
          <span></span>
          <span></span>
          <span></span>
          <span></span>
          <input
            type="text"
            value={code}
            hidden={isNew}
            placeholder="PR0V4."
            maxLength={6}
            autocomplete="one-time-code"
            name="gamecode"
            disabled={isNew}
            onInput={(e) => {
              code.value = (e.currentTarget as HTMLInputElement).value
                .toUpperCase();
            }}
          />
        </label>
      </fieldset>
      {isNew && <JoinPlayerForm player={player} />}
      {code.value.length === 6 &&
        (
          <button
            type="submit"
            className="btn btn-neutral"
            disabled={isNew && !player.isValid.value}
            onClick={isNew ? addPlayer : enterRoom}
          >
            <TbMoodPlus />Unisciti
          </button>
        )}
    </>
  );
};

const Subsection = (
  { mode, children }: { mode: Signal<string>; children: ComponentChildren },
) => {
  return (
    <>
      <button
        type="button"
        className="btn absolute top-4 left-4"
        onClick={() => mode.value = "home"}
      >
        <TbArrowBackUp />Indietro
      </button>
      {children}
    </>
  );
};

const HomeSection = ({ mode }: { mode: Signal<string> }) => {
  return (
    <>
      <button
        type="button"
        className="btn btn-lg btn-wide p-10"
        onClick={() => {
          mode.value = "create";
        }}
      >
        <TbHexagonPlus class="min-w-6 w-6 h-6" /> Crea Partita
      </button>
      <button
        type="button"
        className="btn btn-lg btn-wide p-10"
        onClick={() => {
          mode.value = "join";
        }}
      >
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
      if (c != null) {
        code.value = c;
        mode.value = "join";
      }
    }
  }, []);

  return (
    <div className="space-y-3 mt-5 flex items-center flex-col w-full">
      {mode.value === "home" && <HomeSection mode={mode} />}
      {mode.value === "create" && (
        <Subsection mode={mode}>
          <CreateSection />
        </Subsection>
      )}
      {mode.value === "join" && (
        <Subsection mode={mode}>
          <JoinSession code={code.value} />
        </Subsection>
      )}
    </div>
  );
}
