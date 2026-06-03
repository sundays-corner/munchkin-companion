import { useEffect, useRef } from 'react';
import { useAuthStore } from '../store/authStore';
import { useGameStore } from '../store/gameStore';
import { getSocket, disconnectSocket } from '../services/socket';

export function useSocket(gameId: string | null) {
  const { initData, user } = useAuthStore();
  const { setGameState, updatePlayer, addPlayer, removePlayer, addEvent, addDiceRoll, reset } = useGameStore();
  const socketRef = useRef<ReturnType<typeof getSocket> | null>(null);

  useEffect(() => {
    if (!initData || !gameId || !user) return;

    const socket = getSocket(initData);
    socketRef.current = socket;

    const joinGame = () => socket.emit('join_game', { gameId });

    // Use `once` for the initial connect so Strict Mode double-run doesn't emit twice.
    // `reconnect` still re-joins after a disconnection.
    if (socket.connected) {
      joinGame();
    } else {
      socket.once('connect', joinGame);
    }

    socket.on('reconnect', joinGame);

    socket.on('game_state', (state) => setGameState(state, String(user.id)));
    socket.on('player_updated', updatePlayer);
    socket.on('player_joined', addPlayer);
    socket.on('player_kicked', ({ playerId }: { playerId: string }) => removePlayer(playerId));
    socket.on('event_logged', addEvent);
    socket.on('dice_rolled', addDiceRoll);
    socket.on('game_ended', () => { reset(); disconnectSocket(); });

    return () => {
      socket.off('connect', joinGame);
      socket.off('reconnect', joinGame);
      socket.off('game_state');
      socket.off('player_updated');
      socket.off('player_joined');
      socket.off('player_kicked');
      socket.off('event_logged');
      socket.off('dice_rolled');
      socket.off('game_ended');
    };
  }, [initData, gameId, user]);

  const emit = (event: string, data: object) => {
    socketRef.current?.emit(event, data);
  };

  return { emit, socket: socketRef.current };
}
