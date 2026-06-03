import { create } from 'zustand';
import { Game, Player, GameEvent, DiceRoll } from '../types/game';

interface GameStore {
  game: Game | null;
  players: Player[];
  events: GameEvent[];
  diceHistory: DiceRoll[];
  myPlayer: Player | null;

  setGameState: (state: { game: Game; players: Player[]; events: GameEvent[]; diceHistory: DiceRoll[] }, myUserId: string) => void;
  updatePlayer: (player: Player) => void;
  addPlayer: (player: Player) => void;
  removePlayer: (playerId: string) => void;
  addEvent: (event: GameEvent) => void;
  addDiceRoll: (roll: DiceRoll) => void;
  reset: () => void;
}

export const useGameStore = create<GameStore>((set, get) => ({
  game: null,
  players: [],
  events: [],
  diceHistory: [],
  myPlayer: null,

  setGameState: (state, myUserId) => {
    const myPlayer = state.players.find((p) => p.user_id === String(myUserId)) ?? null;
    localStorage.setItem('munchkin_game_code', state.game.code);
    set({ ...state, myPlayer });
  },

  updatePlayer: (player) => {
    const { players, myPlayer } = get();
    const updated = players.map((p) => (p.id === player.id ? player : p));
    const newMyPlayer = myPlayer?.id === player.id ? player : myPlayer;
    set({ players: updated, myPlayer: newMyPlayer });
  },

  addPlayer: (player) => {
    const { players } = get();
    if (!players.find((p) => p.id === player.id)) {
      set({ players: [...players, player] });
    }
  },

  removePlayer: (playerId) => {
    const { players, myPlayer } = get();
    if (myPlayer?.id === playerId) localStorage.removeItem('munchkin_game_code');
    set({ players: players.filter((p) => p.id !== playerId), myPlayer: myPlayer?.id === playerId ? null : myPlayer });
  },

  addEvent: (event) => {
    const { events } = get();
    set({ events: [...events, event].slice(-100) });
  },

  addDiceRoll: (roll) => {
    const { diceHistory } = get();
    set({ diceHistory: [roll, ...diceHistory].slice(0, 30) });
  },

  reset: () => {
    localStorage.removeItem('munchkin_game_code');
    set({ game: null, players: [], events: [], diceHistory: [], myPlayer: null });
  },
}));
