import { useEffect, useState } from 'react';
import { useGameStore } from './store/gameStore';
import { useAuthStore } from './store/authStore';
import { AuthGate } from './components/auth/AuthGate';
import { HomePage } from './pages/HomePage';
import { GamePage } from './pages/GamePage';
import { Spinner } from './components/ui/Spinner';
import api from './services/api';

export function App() {
  const { game, setGameState } = useGameStore();
  const { user, isAuthenticated } = useAuthStore();
  const [rejoining, setRejoining] = useState(false);

  useEffect(() => {
    if (!isAuthenticated || !user || game) return;
    const savedCode = localStorage.getItem('munchkin_game_code');
    if (!savedCode) return;

    setRejoining(true);
    api.post('/games/join', { code: savedCode })
      .then(res => {
        const { game, players } = res.data;
        setGameState({ game, players, events: [], diceHistory: [] }, String(user.id));
      })
      .catch(() => localStorage.removeItem('munchkin_game_code'))
      .finally(() => setRejoining(false));
  }, [isAuthenticated, user]);

  return (
    <AuthGate>
      {rejoining
        ? <div className="min-h-screen bg-parchment flex items-center justify-center"><Spinner /></div>
        : game ? <GamePage /> : <HomePage />}
    </AuthGate>
  );
}
