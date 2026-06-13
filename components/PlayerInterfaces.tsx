import {
  createModel,
  Model,
  useComputed,
  useSignal,
} from "@preact/signals";
import { TbGenderFemale, TbGenderMale, TbUser } from "@preact-icons/tb";
import { PlayerJoin } from "@/backend/interfaces.ts";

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