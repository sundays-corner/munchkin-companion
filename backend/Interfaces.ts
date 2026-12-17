import { ObjectId } from "https://deno.land/x/mongo@v0.34.0/deps.ts";

// A card a player has in play: shown to everyone, its bonus (negative for a
// malus) counted in the player's power.
interface TableCard {
  name: string;
  bonus: number;
  effect: string;
}

interface Player {
  usersessionid: string;
  name: string;
  sex: "M" | "F";
  avatar_url: string;
  level: number;
  classes: string[];
  races: string[];
  // Super Munchkin / Mezzosangue cards in play. Optional: games saved before
  // they existed have neither, which means false.
  super_munchkin?: boolean;
  mezzosangue?: boolean;
  equipaggiamento: number;
  // Optional: games saved before cards existed have none.
  cards?: TableCard[];
  updated_at: Date;
}

interface Game {
  _id?: ObjectId;
  code: string;
  host_only: boolean;
  host_session_id: string;
  created_at: Date;
  players: Player[];
}

interface PlayerJoin { //minimum parameter for joining in a game
  name: string;
  sex: "M" | "F";
  imgurl: string;
}

interface Rule {
  id: string;
  icon: string;
  title: string;
  content: string;
}

export type { Game, Player, PlayerJoin, Rule, TableCard };
