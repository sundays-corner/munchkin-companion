import { assertEquals } from "jsr:@std/assert@^1";
import { validatePlayerFields } from "@/backend/validation.ts";
import {
  AVATAR_SEEDS,
  avatarUrl,
  cardTotals,
  MAX_CARD_BONUS,
  MAX_CARD_EFFECT_LENGTH,
  MAX_CARD_NAME_LENGTH,
  MAX_CARDS,
  playerPower,
} from "@/backend/constants.ts";

const base = {
  name: "Barbara",
  sex: "F",
  avatar_url: avatarUrl(AVATAR_SEEDS[0]),
  level: 1,
  equipaggiamento: 0,
  classes: ["Ranger"],
  races: ["Centauro"],
};

Deno.test("Munchkin 9 class and race are accepted; missing cards mean false", () => {
  const r = validatePlayerFields(base);
  if (typeof r == "string") throw new Error(r);
  assertEquals(r.super_munchkin, false);
  assertEquals(r.mezzosangue, false);
});

Deno.test("a second class needs Super Munchkin, a second race Mezzosangue", () => {
  const two = {
    ...base,
    classes: ["Ranger", "Bardo"],
    races: ["Elfo", "Nano"],
  };
  assertEquals(
    validatePlayerFields(two),
    "a second class needs Super Munchkin",
  );
  assertEquals(
    validatePlayerFields({ ...two, super_munchkin: true }),
    "a second race needs Mezzosangue",
  );
  const ok = validatePlayerFields({
    ...two,
    super_munchkin: true,
    mezzosangue: true,
  });
  assertEquals(typeof ok, "object");
  assertEquals(
    validatePlayerFields({
      ...two,
      classes: ["Ranger", "Bardo", "Mago"],
      super_munchkin: true,
      mezzosangue: true,
    }),
    "a second class needs Super Munchkin",
  );
});

Deno.test("the card flags must be booleans", () => {
  assertEquals(
    validatePlayerFields({ ...base, mezzosangue: "yes" }),
    "mezzosangue must be true or false",
  );
});

Deno.test("cards on the table: missing means none, fields are cleaned", () => {
  const none = validatePlayerFields(base);
  if (typeof none == "string") throw new Error(none);
  assertEquals(none.cards, []);

  const r = validatePlayerFields({
    ...base,
    cards: [
      { name: "  Elmo del Coraggio ", bonus: 1, effect: " Solo Guerriero " },
      { name: "Maledizione", bonus: -2 },
    ],
  });
  if (typeof r == "string") throw new Error(r);
  assertEquals(r.cards, [
    { name: "Elmo del Coraggio", bonus: 1, effect: "Solo Guerriero" },
    { name: "Maledizione", bonus: -2, effect: "" },
  ]);
});

Deno.test("cards on the table: bad cards are refused", () => {
  const card = { name: "Spada", bonus: 3, effect: "" };
  assertEquals(
    validatePlayerFields({ ...base, cards: "Spada" }),
    "cards must be a list",
  );
  assertEquals(
    validatePlayerFields({ ...base, cards: [{ ...card, name: " " }] }),
    `card name must be 1-${MAX_CARD_NAME_LENGTH} characters`,
  );
  assertEquals(
    validatePlayerFields({ ...base, cards: [{ ...card, name: "a\u0000b" }] }),
    `card name must be 1-${MAX_CARD_NAME_LENGTH} characters`,
  );
  assertEquals(
    validatePlayerFields({ ...base, cards: [{ ...card, bonus: 1.5 }] }),
    `card bonus must be a whole number between -${MAX_CARD_BONUS} and ${MAX_CARD_BONUS}`,
  );
  assertEquals(
    validatePlayerFields({
      ...base,
      cards: [{ ...card, effect: "x".repeat(MAX_CARD_EFFECT_LENGTH + 1) }],
    }),
    `card effect must be at most ${MAX_CARD_EFFECT_LENGTH} characters`,
  );
  assertEquals(
    validatePlayerFields({
      ...base,
      cards: Array.from({ length: MAX_CARDS + 1 }, () => card),
    }),
    `at most ${MAX_CARDS} cards`,
  );
});

Deno.test("power adds level, Equip and every card's bonus or malus", () => {
  const p = {
    level: 3,
    equipaggiamento: 2,
    cards: [{ bonus: 4 }, { bonus: -1 }, { bonus: 0 }, { bonus: 2 }],
  };
  assertEquals(cardTotals(p), { bonus: 6, malus: -1 });
  assertEquals(playerPower(p), 10);
  assertEquals(playerPower({ level: 1, equipaggiamento: 0 }), 1);
});
