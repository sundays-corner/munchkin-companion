import { useState, useEffect } from 'react';
import { useAuthStore } from '../store/authStore';
import { CreateGameForm } from '../components/game/CreateGameForm';
import { JoinGameForm } from '../components/game/JoinGameForm';

export function HomePage() {
  const { user } = useAuthStore();
  const [mode, setMode] = useState<'home' | 'create' | 'join'>('home');
  const [initialCode, setInitialCode] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    if (code) {
      setInitialCode(code.toUpperCase());
      setMode('join');
      window.history.replaceState({}, '', '/');
    }
  }, []);

  return (
    <div className="min-h-screen bg-parchment flex flex-col">
      <div className="flex-1 flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-sm space-y-6">
          <div className="text-center space-y-2">
            <div className="text-7xl mb-2">⚔️</div>
            <h1 className="font-display text-3xl font-black text-brown leading-tight">
              Munchkin<br />Companion
            </h1>
            <p className="font-body text-brown/60 text-sm">
              Benvenuto, <span className="font-semibold text-brown">{user?.first_name}</span>!
            </p>
          </div>

          {mode === 'home' && (
            <div className="space-y-3">
              <button
                onClick={() => setMode('create')}
                className="w-full bg-gold border-2 border-gold-dark text-brown rounded-xl py-5 flex flex-col items-center gap-1 font-body font-bold text-lg hover:bg-gold-light active:scale-95 transition-all shadow-gold"
              >
                <span className="text-3xl">🎮</span>
                <span>Crea Partita</span>
                <span className="text-sm font-normal text-brown/60">Inizia una nuova avventura</span>
              </button>
              <button
                onClick={() => setMode('join')}
                className="w-full bg-brown border-2 border-brown-mid text-parchment rounded-xl py-5 flex flex-col items-center gap-1 font-body font-bold text-lg hover:bg-brown-mid active:scale-95 transition-all"
              >
                <span className="text-3xl">🚪</span>
                <span>Unisciti</span>
                <span className="text-sm font-normal text-parchment/60">Entra con un codice</span>
              </button>
            </div>
          )}

          {mode === 'create' && (
            <div className="space-y-3">
              <button onClick={() => setMode('home')} className="flex items-center gap-2 text-brown/60 font-body text-sm hover:text-brown">
                ← Indietro
              </button>
              <CreateGameForm />
            </div>
          )}

          {mode === 'join' && (
            <div className="space-y-3">
              <button onClick={() => setMode('home')} className="flex items-center gap-2 text-brown/60 font-body text-sm hover:text-brown">
                ← Indietro
              </button>
              <JoinGameForm initialCode={initialCode} />
            </div>
          )}
        </div>
      </div>

      <div className="text-center pb-6">
        <p className="font-body text-xs text-brown/30">Munchkin Companion · Steve Jackson Games fan app</p>
      </div>
    </div>
  );
}
