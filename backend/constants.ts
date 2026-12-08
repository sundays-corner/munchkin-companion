// Shared by the client, which renders the pickers, and the server, which checks
// what comes back. Keeping one copy is what stops the two from drifting apart
// and letting an unexpected value through validation.

export const CLASSES = ["Guerriero", "Mago", "Ladro", "Chierico", "Bardo"];
export const RAZZE = ["Umano", "Elfo", "Halfling", "Nano", "Orco", "Gnomo"];

export const AVATAR_SEEDS = [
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
  "barbarian",
  "sorcerer",
  "warlock",
  "knight",
  "assassin",
  "alchemist",
  "pirate",
  "samurai",
  "wizard",
  "gladiator",
  "witch",
  "hunter",
];

const AVATAR_BASE = "https://api.dicebear.com/7.x/adventurer/svg";

const range = (prefix: string, n: number) =>
  Array.from(
    { length: n },
    (_, i) => prefix + String(i + 1).padStart(2, "0"),
  );

// Each avatar part can be picked on its own on top of the base seed. The values
// are the ones DiceBear's adventurer style accepts; the server only lets these
// through, so the list is also the whitelist.
export const AVATAR_OPTIONS: Record<
  "hair" | "eyes" | "mouth",
  readonly string[]
> = {
  hair: [...range("short", 19), ...range("long", 26)],
  eyes: range("variant", 26),
  mouth: range("variant", 30),
};

// Skin and hair color are free choices from a color picker: six hex digits, no "#".
export const AVATAR_COLOR_OPTIONS = ["hairColor", "skinColor"] as const;
export const isHexColor = (v: string) => /^[0-9a-f]{6}$/.test(v);

export type AvatarOptionName =
  | keyof typeof AVATAR_OPTIONS
  | typeof AVATAR_COLOR_OPTIONS[number];
export type AvatarParts = Partial<Record<AvatarOptionName, string>>;

export const avatarUrl = (seed: string, parts: AvatarParts = {}) => {
  const params = new URLSearchParams({ seed });
  for (
    const name of [
      ...Object.keys(AVATAR_OPTIONS),
      ...AVATAR_COLOR_OPTIONS,
    ] as AvatarOptionName[]
  ) {
    const value = parts[name];
    if (value != undefined) params.set(name, value);
  }
  return `${AVATAR_BASE}?${params}`;
};

// Reads an avatar URL back into its seed and parts. Returns null for anything
// that is not exactly what avatarUrl can produce.
export const parseAvatar = (
  url: unknown,
): { seed: string; parts: AvatarParts } | null => {
  if (typeof url != "string" || !url.startsWith(AVATAR_BASE + "?")) return null;
  const params = new URLSearchParams(url.slice(AVATAR_BASE.length + 1));
  const seen = new Set<string>();
  let seed: string | null = null;
  const parts: AvatarParts = {};
  for (const [key, value] of params) {
    if (seen.has(key)) return null;
    seen.add(key);
    if (key == "seed") {
      if (!AVATAR_SEEDS.includes(value)) return null;
      seed = value;
    } else if (Object.hasOwn(AVATAR_OPTIONS, key)) {
      const name = key as keyof typeof AVATAR_OPTIONS;
      if (!AVATAR_OPTIONS[name].includes(value)) {
        return null;
      }
      parts[name] = value;
    } else if ((AVATAR_COLOR_OPTIONS as readonly string[]).includes(key)) {
      if (!isHexColor(value)) return null;
      parts[key as AvatarOptionName] = value;
    } else return null;
  }
  // Rebuilding must give back the same string, so no odd encodings slip through.
  return seed != null && avatarUrl(seed, parts) === url ? { seed, parts } : null;
};

export const MAX_LEVEL = 10;
export const MAX_NAME_LENGTH = 30;
// Gear bonuses stay small in a real game. This is not a rule, only a ceiling
// that stops someone storing an absurd number.
export const MAX_EQUIPAGGIAMENTO = 999;

export const MAX_CARDS = 40;
export const MAX_CARD_NAME_LENGTH = 40;
export const MAX_CARD_NOTE_LENGTH = 200;
export const MAX_CARD_MODIFIER = 99;

// Power as the table sees it: level, manual gear bonus, and every card on the
// table. One place so the roster, combat and profile always agree.
export const cardsModifier = (p: { cards?: { modifier: number }[] }) =>
  (p.cards ?? []).reduce((sum, c) => sum + c.modifier, 0);
export const playerPower = (
  p: { level: number; equipaggiamento: number; cards?: { modifier: number }[] },
) => p.level + p.equipaggiamento + cardsModifier(p);
export const MAX_ORO = 99999;
