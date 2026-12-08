import { ObjectId } from "https://deno.land/x/mongo@v0.34.0/deps.ts";

interface Player {
  usersessionid: string;
  name: string;
  sex: "M" | "F";
  avatar_url: string;
  level: number;
  classes: string[];
  races: string[];
  equipaggiamento: number;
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

export type { Game, Player, PlayerJoin, Rule };
