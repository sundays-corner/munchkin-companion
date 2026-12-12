import { assertEquals } from "jsr:@std/assert@^1";
import { validatePlayerFields } from "@/backend/validation.ts";
import { AVATAR_SEEDS, avatarUrl } from "@/backend/constants.ts";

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
