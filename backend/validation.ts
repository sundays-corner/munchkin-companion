import type { Player, PlayerJoin, TableCard } from "@/backend/Interfaces.ts";
import {
  AVATAR_SEEDS,
  avatarUrl,
  CLASSES,
  MAX_CARD_BONUS,
  MAX_CARD_EFFECT_LENGTH,
  MAX_CARD_NAME_LENGTH,
  MAX_CARDS,
  MAX_EQUIPAGGIAMENTO,
  MAX_LEVEL,
  MAX_NAME_LENGTH,
  maxClasses,
  maxRaces,
  RAZZE,
} from "@/backend/constants.ts";

// A JSON body can hold anything, and these values are written straight into the
// document and rendered on every other player's device. Whatever is not checked
// here is whatever a player can make the others' browsers display or store.
// Each validator returns the cleaned value, or null when the input is unusable.

const AVATAR_URLS = new Set(AVATAR_SEEDS.map(avatarUrl));

export type PlayerFields = Pick<
  Player,
  | "name"
  | "sex"
  | "avatar_url"
  | "level"
  | "classes"
  | "races"
  | "super_munchkin"
  | "mezzosangue"
  | "equipaggiamento"
  | "cards"
>;

const cleanName = (value: unknown): string | null => {
  if (typeof value != "string") return null;
  const trimmed = value.trim();
  return trimmed.length >= 1 && trimmed.length <= MAX_NAME_LENGTH
    ? trimmed
    : null;
};

const wholeNumber = (value: unknown, min: number, max: number): number | null =>
  typeof value == "number" && Number.isInteger(value) && value >= min &&
    value <= max
    ? value
    : null;

// Anything not on the list is rejected rather than dropped, so a client sending
// nonsense hears about it instead of silently losing a selection.
const fromList = (value: unknown, allowed: string[]): string[] | null => {
  if (!Array.isArray(value)) return null;
  const out: string[] = [];
  for (const item of value) {
    if (typeof item != "string" || !allowed.includes(item)) return null;
    if (!out.includes(item)) out.push(item);
  }
  return out;
};

// Card names and effects are free text shown on every device. Preact escapes
// them, so only the type, the length and control characters need checking.
// deno-lint-ignore no-control-regex
const CONTROL = /[\u0000-\u001f\u007f]/;
const cleanText = (value: unknown, min: number, max: number): string | null => {
  if (typeof value != "string") return null;
  const trimmed = value.trim();
  return trimmed.length >= min && trimmed.length <= max &&
      !CONTROL.test(trimmed)
    ? trimmed
    : null;
};

// Returns the cleaned cards, or a message naming the first problem found.
const cleanCards = (value: unknown): TableCard[] | string => {
  // Missing means no cards (older clients never send them).
  if (value == null) return [];
  if (!Array.isArray(value)) return "cards must be a list";
  if (value.length > MAX_CARDS) return `at most ${MAX_CARDS} cards`;
  const out: TableCard[] = [];
  for (const item of value) {
    if (item == null || typeof item != "object") return "invalid card";
    const c = item as Record<string, unknown>;
    const name = cleanText(c.name, 1, MAX_CARD_NAME_LENGTH);
    if (name == null) {
      return `card name must be 1-${MAX_CARD_NAME_LENGTH} characters`;
    }
    const bonus = wholeNumber(c.bonus, -MAX_CARD_BONUS, MAX_CARD_BONUS);
    if (bonus == null) {
      return `card bonus must be a whole number between -${MAX_CARD_BONUS} and ${MAX_CARD_BONUS}`;
    }
    const effect = cleanText(c.effect ?? "", 0, MAX_CARD_EFFECT_LENGTH);
    if (effect == null) {
      return `card effect must be at most ${MAX_CARD_EFFECT_LENGTH} characters`;
    }
    out.push({ name, bonus, effect });
  }
  return out;
};

const cleanSex = (value: unknown): "M" | "F" | null =>
  value === "M" || value === "F" ? value : null;

// Only the twelve generated avatars are allowed. Without this, `avatar_url` is
// an arbitrary URL that every other player's browser would fetch.
const cleanAvatar = (value: unknown): string | null =>
  typeof value == "string" && AVATAR_URLS.has(value) ? value : null;

// Returns the cleaned fields, or a message naming the first problem found.
export const validatePlayerFields = (input: unknown): PlayerFields | string => {
  if (input == null || typeof input != "object") return "Invalid player";
  const p = input as Record<string, unknown>;

  const name = cleanName(p.name);
  if (name == null) return `name must be 1-${MAX_NAME_LENGTH} characters`;

  const sex = cleanSex(p.sex);
  if (sex == null) return "sex must be M or F";

  const avatar_url = cleanAvatar(p.avatar_url);
  if (avatar_url == null) {
    return "avatar_url is not one of the available avatars";
  }

  const level = wholeNumber(p.level, 1, MAX_LEVEL);
  if (level == null) {
    return `level must be a whole number between 1 and ${MAX_LEVEL}`;
  }

  const equipaggiamento = wholeNumber(
    p.equipaggiamento,
    0,
    MAX_EQUIPAGGIAMENTO,
  );
  if (equipaggiamento == null) {
    return `equipaggiamento must be a whole number between 0 and ${MAX_EQUIPAGGIAMENTO}`;
  }

  const classes = fromList(p.classes, CLASSES);
  if (classes == null) return "classes contains an unknown value";

  const races = fromList(p.races, RAZZE);
  if (races == null) return "races contains an unknown value";

  // Missing means the card is not in play (older clients never send them).
  const super_munchkin = p.super_munchkin ?? false;
  if (typeof super_munchkin != "boolean") {
    return "super_munchkin must be true or false";
  }
  const mezzosangue = p.mezzosangue ?? false;
  if (typeof mezzosangue != "boolean") {
    return "mezzosangue must be true or false";
  }
  if (classes.length > maxClasses(super_munchkin)) {
    return "a second class needs Super Munchkin";
  }
  if (races.length > maxRaces(mezzosangue)) {
    return "a second race needs Mezzosangue";
  }

  const cards = cleanCards(p.cards);
  if (typeof cards == "string") return cards;

  return {
    name,
    sex,
    avatar_url,
    level,
    classes,
    races,
    super_munchkin,
    mezzosangue,
    equipaggiamento,
    cards,
  };
};

// The join form sends only these three; the rest of the player is server-set.
export const validatePlayerJoin = (input: unknown): PlayerJoin | string => {
  if (input == null || typeof input != "object") return "Invalid player";
  const p = input as Record<string, unknown>;

  const name = cleanName(p.name);
  if (name == null) return `name must be 1-${MAX_NAME_LENGTH} characters`;

  const sex = cleanSex(p.sex);
  if (sex == null) return "sex must be M or F";

  const imgurl = cleanAvatar(p.imgurl);
  if (imgurl == null) return "imgurl is not one of the available avatars";

  return { name, sex, imgurl };
};
