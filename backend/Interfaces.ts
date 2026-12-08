import { ObjectId } from "https://deno.land/x/mongo@v0.34.0/deps.ts";

// A card a player has put on the table: what it is, what it adds to (or takes
// from) their power, and a short note on its effect for the other players.
interface Card {
  id: string;
  name: string;
  modifier: number;
  note: string;
}

interface Player {
  usersessionid: string;
  name: string;
  sex: "M" | "F";
  avatar_url: string;
  level: number;
  classes: string[];
  races: string[];
  equipaggiamento: number;
  cards?: Card[]; // missing on games saved before cards existed
  oro: number; // money; older games have none, treated as 0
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

export type { Card, Game, Player, PlayerJoin, Rule };
