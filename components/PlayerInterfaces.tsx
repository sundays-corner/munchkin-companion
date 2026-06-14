import {
  createModel,
  Signal,
  Model,
  useComputed,
  useSignal,
} from "@preact/signals";
import { TbGenderFemale, TbGenderMale, TbMinus, TbPlus, TbUser } from "@preact-icons/tb";
import { PlayerJoin } from "@/backend/interfaces.ts";
import { Player } from "@/backend/Interfaces.ts";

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
export function AvatarPicker( { onSelect }: { onSelect: (a: string) => void }) {
  const selected_seed = useSignal("");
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
export function JoinPlayerForm({ player }: { player: Model<any> }) {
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
              const value = player.playerJoin.sex == "M" ? "F" : "M";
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
    sendChanges() {
      //send logic to server;
      player.value.updated_at = new Date();
      preplayer.value = player.value;
    }
  };
});
export function PlayerEditor({playerM} : {playerM : Model<any>}) {
	return (<>
    <h1 className="text-2xl font-semibold text-center">{playerM.player.value.name}</h1>
    <div className="stats stats-horizontal shadow">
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
    
    Sesso:
    <label className="swap swap-flip text-4xl">
      <input type="checkbox" />
      <div className="swap-on"><TbGenderMale/></div>
      <div className="swap-off"><TbGenderFemale/></div>
    </label>

    Livello:
    <div className="w-full max-w-xs">
      <input type="range" min={0} max="9" value={playerM.player.value.level} className="range range-sm" step="1" />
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


    <div className="row-span-4">
		<p className="text-center">Equipaggiamento:</p>
		<p className="text-3xl font-extrabold text-center">{playerM.player.value.equipaggiamento}</p>
		<div className="join pt-3 flex justify-center">
			<button type="button" className="btn btn-neutral btn-sm join-item" onClick={() => {}}><TbMinus /></button>
			<button type="button" className="btn btn-neutral btn-sm join-item" onClick={() => {}}><TbPlus/></button>
		</div>
	</div>
  <div className="grow"></div>
  <div className="space-x-4">
    <button type="button" className="btn join-item" onClick={() => {}}>Cancella</button>
    <button type="button" className="btn btn-neutral join-item" onClick={() => {}} disabled={playerM.ischanged.value}>Salva</button>
  </div>

  </>)
}
