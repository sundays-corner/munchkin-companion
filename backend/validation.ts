import type { Card, Player, PlayerJoin } from "@/backend/Interfaces.ts";
import {
  parseAvatar,
  CLASSES,
  MAX_CARD_MODIFIER,
  MAX_CARD_NAME_LENGTH,
  MAX_CARD_NOTE_LENGTH,
  MAX_CARDS,
  MAX_EQUIPAGGIAMENTO,
  MAX_LEVEL,
  MAX_NAME_LENGTH,
  MAX_ORO,
  RAZZE,
} from "@/backend/constants.ts";

// A JSON body can hold anything, and these values are written straight into the
// document and rendered on every other player's device. Whatever is not checked
// here is whatever a player can make the others' browsers display or store.
// Each validator returns the cleaned value, or null when the input is unusable.

export type PlayerFields = Pick<
  Player,
  | "name"
  | "sex"
  | "avatar_url"
  | "level"
  | "classes"
  | "races"
  | "equipaggiamento"
  | "cards"
  | "oro"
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

const cleanSex = (value: unknown): "M" | "F" | null =>
  value === "M" || value === "F" ? value : null;

// Only avatars built from the known seeds and part options are allowed. Without
// this, `avatar_url` is an arbitrary URL that every other player's browser would fetch.
const cleanAvatar = (value: unknown): string | null =>
  parseAvatar(value) != null ? value as string : null;

const cleanCards = (value: unknown): Card[] | null => {
  if (!Array.isArray(value) || value.length > MAX_CARDS) return null;
  const out: Card[] = [];
  const ids = new Set<string>();
  for (const item of value) {
    if (item == null || typeof item != "object") return null;
    const c = item as Record<string, unknown>;
    if (typeof c.id != "string" || c.id.length < 1 || c.id.length > 40) {
      return null;
    }
    if (ids.has(c.id)) return null;
    ids.add(c.id);
    if (typeof c.name != "string") return null;
    const name = c.name.trim();
    if (name.length < 1 || name.length > MAX_CARD_NAME_LENGTH) return null;
    if (typeof c.note != "string" || c.note.length > MAX_CARD_NOTE_LENGTH) {
      return null;
    }
    const modifier = wholeNumber(c.modifier, -MAX_CARD_MODIFIER, MAX_CARD_MODIFIER);
    if (modifier == null) return null;
    out.push({ id: c.id, name, modifier, note: c.note.trim() });
  }
  return out;
};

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

  // Players stored before the money counter existed send no value: that is 0.
  const oro = wholeNumber(p.oro ?? 0, 0, MAX_ORO);
  if (oro == null) {
    return `oro must be a whole number between 0 and ${MAX_ORO}`;
  }

  const classes = fromList(p.classes, CLASSES);
  if (classes == null) return "classes contains an unknown value";

  const races = fromList(p.races, RAZZE);
  if (races == null) return "races contains an unknown value";

  const cards = cleanCards(p.cards ?? []);
  if (cards == null) {
    return `cards must be at most ${MAX_CARDS} cards with a name, a note and a modifier between -${MAX_CARD_MODIFIER} and ${MAX_CARD_MODIFIER}`;
  }

  return {
    name,
    sex,
    avatar_url,
    level,
    classes,
    races,
    equipaggiamento,
    oro,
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
