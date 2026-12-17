// Shared by the client, which renders the pickers, and the server, which checks
// what comes back. Keeping one copy is what stops the two from drifting apart
// and letting an unexpected value through validation.

// Munchkin 9 (Cretini Cretacei / Jurassic Snark) reprints the classic classes and
// races and adds the Ranger and the Centaur.
export const CLASSES = [
  "Guerriero",
  "Mago",
  "Ladro",
  "Chierico",
  "Bardo",
  "Ranger",
];
export const RAZZE = [
  "Umano",
  "Elfo",
  "Halfling",
  "Nano",
  "Orco",
  "Gnomo",
  "Centauro",
];

// One class and one race at a time; Super Munchkin allows a second class and
// Mezzosangue (Half-Breed) a second race.
export const maxClasses = (superMunchkin: boolean) => superMunchkin ? 2 : 1;
export const maxRaces = (mezzosangue: boolean) => mezzosangue ? 2 : 1;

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
];

export const avatarUrl = (seed: string) =>
  `https://api.dicebear.com/7.x/adventurer/svg?seed=${seed}`;

export const MAX_LEVEL = 10;
export const MAX_NAME_LENGTH = 30;
// Gear bonuses stay small in a real game. This is not a rule, only a ceiling
// that stops someone storing an absurd number.
export const MAX_EQUIPAGGIAMENTO = 999;

// Cards on the table: ceilings against abuse, not game rules.
export const MAX_CARDS = 30;
export const MAX_CARD_NAME_LENGTH = 40;
export const MAX_CARD_EFFECT_LENGTH = 200;
export const MAX_CARD_BONUS = 99;

type Powered = {
  level: number;
  equipaggiamento: number;
  cards?: { bonus: number }[];
};

// The sum of the bonuses (positive) and of the maluses (negative) of a player's
// cards on the table.
export const cardTotals = (p: { cards?: { bonus: number }[] }) => {
  let bonus = 0;
  let malus = 0;
  for (const card of p.cards ?? []) {
    if (card.bonus > 0) bonus += card.bonus;
    else malus += card.bonus;
  }
  return { bonus, malus };
};

// Level, the manual Equip counter and every card on the table.
export const playerPower = (p: Powered) => {
  const { bonus, malus } = cardTotals(p);
  return p.level + p.equipaggiamento + bonus + malus;
};
