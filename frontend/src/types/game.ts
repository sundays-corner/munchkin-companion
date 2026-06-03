export type Gender = 'M' | 'F';
export type DiceType = 'D6' | '2D6' | '3D6';
export type GameStatus = 'waiting' | 'active' | 'finished';

export interface AuthUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
}

export interface Game {
  id: string;
  code: string;
  status: GameStatus;
  host_user_id: string;
  host_only: boolean;
  created_at: string;
}

export interface Player {
  id: string;
  game_id: string;
  user_id: string;
  name: string;
  avatar_url: string | null;
  gender: Gender;
  level: number;
  class_name: string | null;
  race: string | null;
  equipment_bonus: number;
  temp_bonus: number;
  special_modifiers: number;
  total_power: number;
  updated_at: string;
}

export interface DiceRoll {
  id: string;
  game_id: string;
  player_id: string;
  playerName?: string;
  dice_type: DiceType;
  results: number[];
  total: number;
  created_at: string;
}

export interface GameEvent {
  id: string;
  game_id: string;
  player_id: string | null;
  event_type: string;
  description: string;
  created_at: string;
}

export interface GameState {
  game: Game;
  players: Player[];
  events: GameEvent[];
  diceHistory: DiceRoll[];
}
