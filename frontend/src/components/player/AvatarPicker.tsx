const AVATAR_SEEDS = [
  'warrior', 'mage', 'rogue', 'cleric',
  'paladin', 'ranger', 'bard', 'druid',
  'monk', 'necromancer', 'archer', 'shaman',
];

export function avatarUrl(seed: string) {
  return `https://api.dicebear.com/7.x/adventurer/svg?seed=${seed}`;
}

interface Props {
  value: string;
  onChange: (url: string) => void;
}

export function AvatarPicker({ value, onChange }: Props) {
  return (
    <div>
      <label className="block font-body text-sm font-semibold text-brown mb-2">Avatar</label>
      <div className="grid grid-cols-4 gap-2">
        {AVATAR_SEEDS.map((seed) => {
          const url = avatarUrl(seed);
          const selected = value === url;
          return (
            <button
              key={seed}
              type="button"
              onClick={() => onChange(url)}
              className={`rounded-xl border-2 p-1 transition-all ${
                selected
                  ? 'border-gold bg-gold/20 scale-105 shadow-gold'
                  : 'border-gold/20 bg-parchment-dark hover:border-gold/60'
              }`}
            >
              <img
                src={url}
                alt={seed}
                className="w-full aspect-square rounded-lg object-cover"
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
