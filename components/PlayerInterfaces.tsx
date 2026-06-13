import { Signal, useSignal } from "@preact/signals";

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

export function avatarUrl(seed: string) {
  return `https://api.dicebear.com/7.x/adventurer/svg?seed=${seed}`;
}

export function AvatarPicker(
  props: { user: Signal<{ name: string; sex: string; imgurl: string }> },
) {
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
              props.user.value = { ...props.user.value, "imgurl": url };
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

export function JoinPlayerForm(
  props : {}
) {
  return (<></>)
}