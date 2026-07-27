import {
  createModel,
  useComputed,
  useSignal,
} from "@preact/signals";
import { TbGenderFemale, TbGenderMale, TbMinus, TbPencil, TbPlus, TbTrash, TbUser } from "@preact-icons/tb";
import type { Player, PlayerJoin } from "@/backend/Interfaces.ts";
import { MessageType } from "@/backend/enum.ts";
import { MutableRef } from "preact/hooks";

const AVATAR_SEEDS = [
  "warrior",
  "mage",
  "rogue",
  "cleric",
  "paladin",
  "ranger",
  "bard",
  "druid",
  "monk",
  "necromancer",
  "archer",
  "shaman",
];
function avatarUrl(seed: string) {
  return `https://api.dicebear.com/7.x/adventurer/svg?seed=${seed}`;
}
export function AvatarPicker( { onSelect, current }: { onSelect: (a: string) => void, current?: string }) {
  // `current` lets the picker open on the avatar a player already has, so editing
  // mid-game starts from the real state instead of an empty selection.
  const selected_seed = useSignal(
    AVATAR_SEEDS.find((s) => avatarUrl(s) === current) ?? "",
  );
  return (
    <div class="grid grid-cols-4 gap-3 p-2">
      {AVATAR_SEEDS.map((seed) => {
        const url = avatarUrl(seed);
        return (
          <div
            className="avatar"
            key={seed}
            onClick={() => {
              onSelect(url);
              selected_seed.value = seed;
            }}
          >
            <div
              className={(selected_seed.value === seed)
                ? "ring-base-300 rounded-xl ring-3 w-20"
                : "w-20"}
            >
              <img src={url} />
            </div>
          </div>
        );
      })}
    </div>
  );
}


export const PlayerJoinModel = createModel((init : PlayerJoin) => {
  const playerJoin = useSignal<PlayerJoin>(init);
  const isValid = useComputed(() => playerJoin.value.name != "" && playerJoin.value.imgurl != "");

  return {
    playerJoin,
    isValid,
    setName(name: string) {
      playerJoin.value = { ...playerJoin.value, name: name };
    },
    setSex(sex: "M" | "F") {
      playerJoin.value = { ...playerJoin.value, sex: sex };
    },
    setImage(img: string) {
      playerJoin.value = { ...playerJoin.value, imgurl: img };
    },
  };
});
export type PlayerJoinModelInstance = InstanceType<typeof PlayerJoinModel>;

export function JoinPlayerForm({ player }: { player: PlayerJoinModelInstance }) {
  return (
    <>
      <label className="input">
        <TbUser />
        <input
          type="text"
          required
          placeholder="Es. Barbara la Barbara"
          maxLength={30}
          onInput={(e) => {
            player.setName((e.currentTarget as HTMLInputElement).value);
          }}
        />
        <label className="toggle text-base-content w-10 h-auto">
          <input
            type="checkbox"
            onInput={(_e) => {
              const value = player.playerJoin.value.sex == "M" ? "F" : "M";
              player.setSex(value);
            }}
          />
          <TbGenderMale aria-label="enabled" />
          <TbGenderFemale aria-label="disabled" />
        </label>
      </label>
      <AvatarPicker onSelect={player.setImage} />
    </>
  );
}

export const PlayerModel = createModel((init : Player) => {
  const player = useSignal(init);
  const preplayer = useSignal(init);
  const ischanged = useComputed(() => player.value != preplayer.value);
  return {
    player,
    ischanged,
    setSex(sex : "M" | "F") {
      player.value = { ...player.value, sex: sex };
    },
    changeName(name: string) {
      player.value = { ...player.value, name: name };
    },
    changeAvatar(url: string) {
      player.value = { ...player.value, avatar_url: url };
    },
    changeLevel(level: number) {
      player.value = { ...player.value, level: level };
    },
    changeClasses(classes: string[]) {
      player.value = { ...player.value, classes: classes };
    },
    changeRaces(races: string[]) {
      player.value = { ...player.value, races: races };
    },
    changeEquipaggiamento(equipaggiamento: number) {
      player.value = { ...player.value, equipaggiamento: equipaggiamento };
    },
    cancelChanges() {
      player.value = preplayer.value;
    },
    async sendChanges(code: string) {
      const res = await fetch("/api/updateplayer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, player: player.value }),
      });
      if (!res.ok) return false;
      preplayer.value = player.value; // mark current state as saved
      return true;
    }
  };
});
const RAZZE = ["Umano", "Elfo", "Halfling", "Nano", "Orco", "Gnomo"];
const CLASSES = ["Guerriero", "Mago", "Ladro", "Chierico", "Bardo"];
export type PlayerModelInstance = InstanceType<typeof PlayerModel>;

// Builds the model inside its own component so that a `key` on this element
// remounts it and picks up a different player: PlayerModel's useSignal keeps the
// value it was first created with and ignores later init arguments.
export function PlayerEditorFor(
  {target, code, ws, canRemove, onRemoved} :
  {target : Player, code: string, ws: MutableRef<WebSocket|null>, canRemove?: boolean, onRemoved?: () => void},
) {
  const model = new PlayerModel(target);
  return <PlayerEditor playerM={model} code={code} ws={ws} canRemove={canRemove} onRemoved={onRemoved} />;
}

export function PlayerEditor({playerM, code, ws, canRemove, onRemoved} : {playerM : PlayerModelInstance, code: string, ws: MutableRef<WebSocket|null>, canRemove?: boolean, onRemoved?: () => void}) {
  const saving = useSignal(false);
  const editingIdentity = useSignal(false);
  const removing = useSignal(false);

  const save = async () => {
    saving.value = true;
    const ok = await playerM.sendChanges(code);
    // Only tell the other devices once the server actually accepted the change.
    if (ok) {
      ws.current?.send(JSON.stringify({ type: MessageType.PLAYERCHANGE, player: playerM.player.value }));
      editingIdentity.value = false;
    }
    saving.value = false;
  };

  const remove = async () => {
    const target = playerM.player.value;
    if (!confirm(`Rimuovere ${target.name} dalla partita?`)) return;
    removing.value = true;
    const res = await fetch("/api/removeplayer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, usersessionid: target.usersessionid }),
    });
    removing.value = false;
    if (!res.ok) return;
    ws.current?.send(JSON.stringify({ type: MessageType.PLAYERREMOVED, usersessionid: target.usersessionid }));
    onRemoved?.();
  };

	return (<>
    <h1 className="text-2xl font-semibold text-center">{playerM.player.value.name}</h1>
    <div className="stats stats-horizontal shadow" style="overflow-x: visible;">
      <div className="stat">
        <div className="stat-title">Totale Potenza</div>
        <div className="stat-value text-center">{playerM.player.value.equipaggiamento + playerM.player.value.level}</div>
      </div>
      <div className="stat text-secondary">
        <div className="avatar">
          <div className="w-24">
            <img src={playerM.player.value.avatar_url}/>
          </div>
        </div>
      </div>
     </div>

    <button
      type="button"
      className="btn btn-ghost btn-xs"
      onClick={() => { editingIdentity.value = !editingIdentity.value; }}>
      <TbPencil /> {editingIdentity.value ? "Chiudi" : "Nome e aspetto"}
    </button>
    {editingIdentity.value && (
      <div className="flex flex-col items-center gap-2 w-full max-w-xs">
        <label className="input w-full">
          <TbUser />
          <input
            type="text"
            value={playerM.player.value.name}
            placeholder="Es. Barbara la Barbara"
            maxLength={30}
            onInput={(e) => playerM.changeName((e.currentTarget as HTMLInputElement).value)}
          />
        </label>
        <AvatarPicker
          current={playerM.player.value.avatar_url}
          onSelect={playerM.changeAvatar}
        />
      </div>
    )}

    Livello:
    <div className="w-full max-w-xs">
      <input
        type="range" min={1} max="10" step="1"
        value={playerM.player.value.level}
        className="range range-sm"
        onInput={(e) => playerM.changeLevel(parseInt((e.currentTarget as HTMLInputElement).value, 10))}
      />
      <div className="flex justify-between px-2.5 mt-2 text-xs">
        <span>|</span>
        <span>|</span>
        <span>|</span>
        <span>|</span>
        <span>|</span>
        <span>|</span>
        <span>|</span>
        <span>|</span>
        <span>|</span>
        <span>|</span>
      </div>
      <div className="flex justify-between px-2.5 mt-2 text-xs">
        <span>01</span>
        <span>02</span>
        <span>03</span>
        <span>04</span>
        <span>05</span>
        <span>06</span>
        <span>07</span>
        <span>08</span>
        <span>09</span>
        <span>10</span>
      </div>
    </div>
    
    <div className="grid grid-flow-col grid-cols-2 gap-4">
    <div className="row-span-4">
    <p className="text-center">Sesso:</p>
    <label className="swap swap-flip text-5xl w-full">
      <input
        type="checkbox"
        checked={playerM.player.value.sex === "M"}
        onInput={(e) => playerM.setSex((e.currentTarget as HTMLInputElement).checked ? "M" : "F")}
      />
      <div className="swap-on"><TbGenderMale/></div>
      <div className="swap-off"><TbGenderFemale/></div>
    </label></div>
    <div className="row-span-4">
      <p className="text-center">Equip:</p>
      <p className="text-3xl font-extrabold text-center">{playerM.player.value.equipaggiamento}</p>
      <div className="join pt-3 flex justify-center">
        <button type="button" className="btn btn-neutral btn-sm join-item" onClick={() => playerM.changeEquipaggiamento(Math.max(0, playerM.player.value.equipaggiamento - 1))}><TbMinus /></button>
        <button type="button" className="btn btn-neutral btn-sm join-item" onClick={() => playerM.changeEquipaggiamento(playerM.player.value.equipaggiamento + 1)}><TbPlus/></button>
      </div>
    </div></div>

    <form className="content-gap-4 mt-6 text-center" id="classes">
      {
        CLASSES.map((c : string) => { return (
        <input 
          className="btn btn-xs mr-1"
          type="checkbox"
          name="classes" 
          checked={playerM.player.value.classes.includes(c)}
          aria-label={c}
          onChange={(e) => {
            const checked = (e.target as HTMLInputElement).checked;
            if (checked) {
              playerM.changeClasses([...playerM.player.value.classes, c]);
            } else {
              playerM.changeClasses(playerM.player.value.classes.filter((x : string) => x !== c));
            }
          }}
          />); })
      }
    </form>
    <form className="content-gap-4 text-center" id="races">
      {
        RAZZE.map((c : string) => { return (
        <input 
        className="btn btn-xs mr-1"
        type="checkbox"
        name="race" 
        checked={playerM.player.value.races.includes(c)}
        aria-label={c}
        onChange={(e) => {
            const checked = (e.target as HTMLInputElement).checked;
            if (checked) {
              playerM.changeRaces([...playerM.player.value.races, c]);
            } else {
              playerM.changeRaces(playerM.player.value.races.filter((x : string) => x !== c));
            }
          }}
        />); })
      }
    </form>
    
  <div className="grow"></div>
  <div className="space-x-4 mb-2">
    <button type="button" className="btn join-item" onClick={() => playerM.cancelChanges()} disabled={!playerM.ischanged.value || saving.value}>Cancella</button>
    <button type="button" className="btn btn-neutral join-item" onClick={save} disabled={!playerM.ischanged.value || saving.value}>{saving.value ? "Salvataggio..." : "Salva"}</button>
  </div>
  {canRemove && (
    <button
      type="button"
      className="btn btn-error btn-sm mb-2"
      onClick={remove}
      disabled={removing.value}>
      <TbTrash /> {removing.value ? "Rimozione..." : "Rimuovi giocatore"}
    </button>
  )}
  </>)
}