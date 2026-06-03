import { useState } from 'react';
import { useGameStore } from '../store/gameStore';
import { useUIStore } from '../store/uiStore';
import { useAuthStore } from '../store/authStore';
import { useSocket } from '../hooks/useSocket';
import { GameCode } from '../components/game/GameCode';
import { PlayerGrid } from '../components/dashboard/PlayerGrid';
import { Leaderboard } from '../components/dashboard/Leaderboard';
import { DicePanel } from '../components/dice/DicePanel';
import { CombatTracker } from '../components/combat/CombatTracker';
import { EventLog } from '../components/eventlog/EventLog';
import { RulesSection } from '../components/rules/RulesSection';
import { disconnectSocket } from '../services/socket';

const TABS = [
  { id: 'dashboard', label: 'Partita', icon: '⚔️' },
  { id: 'dice', label: 'Dadi', icon: '🎲' },
  { id: 'combat', label: 'Mostro', icon: '👹' },
  { id: 'log', label: 'Log', icon: '📜' },
  { id: 'rules', label: 'Regole', icon: '📖' },
] as const;

export function GamePage() {
  const { game, players, events, reset } = useGameStore();
  const { activeTab, setActiveTab } = useUIStore();
  const { user } = useAuthStore();
  const [confirmExit, setConfirmExit] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const isHost = game && user && game.host_user_id === String(user.id);
  const isHostOnly = !!(game?.host_only && isHost);

  const { emit } = useSocket(game?.id ?? null);

  if (!game) return null;

  function handleExit() {
    disconnectSocket();
    reset();
    setConfirmExit(false);
  }

  function handleDeleteGame() {
    emit('delete_game', { gameId: game!.id });
    setConfirmDelete(false);
  }

  return (
    <div className="min-h-screen bg-parchment flex flex-col">
      <header className="bg-brown border-b-2 border-gold/40 px-4 py-3 flex items-center justify-between sticky top-0 z-40">
        <button
          onClick={() => setConfirmExit(true)}
          className="text-parchment/50 hover:text-crimson-light transition-colors p-1 -ml-1"
          title="Esci dalla partita"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h6a2 2 0 012 2v1" />
          </svg>
        </button>
        <div className="text-center">
          <h1 className="font-display text-lg font-black text-gold leading-none">
            {isHostOnly ? '👁️ Monitor' : 'Munchkin'}
          </h1>
          <p className="font-body text-parchment/50 text-xs">
            {isHostOnly ? `Host · ${players.length} giocatori` : `${players.length} giocatori`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <GameCode code={game.code} />
          {isHost && (
            <button
              onClick={() => setConfirmDelete(true)}
              className="text-parchment/40 hover:text-crimson transition-colors p-1"
              title="Termina e cancella partita"
            >
              🗑️
            </button>
          )}
        </div>
      </header>

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
          <div className="absolute inset-0 bg-brown/60 backdrop-blur-sm" onClick={() => setConfirmDelete(false)} />
          <div className="relative bg-parchment rounded-2xl border-2 border-crimson p-6 w-full max-w-sm text-center shadow-2xl">
            <p className="text-3xl mb-3">🗑️</p>
            <h3 className="font-display text-xl font-bold text-brown mb-2">Terminare la partita?</h3>
            <p className="font-body text-sm text-brown/60 mb-5">
              La partita <span className="font-bold text-brown">{game.code}</span> verrà cancellata definitivamente per tutti i giocatori.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmDelete(false)} className="flex-1 py-3 rounded-xl border-2 border-gold/40 font-body font-semibold text-brown hover:border-gold transition-colors">Annulla</button>
              <button onClick={handleDeleteGame} className="flex-1 py-3 rounded-xl bg-crimson border-2 border-crimson-dark font-body font-semibold text-parchment hover:bg-crimson-light transition-colors">Termina</button>
            </div>
          </div>
        </div>
      )}

      {confirmExit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
          <div className="absolute inset-0 bg-brown/60 backdrop-blur-sm" onClick={() => setConfirmExit(false)} />
          <div className="relative bg-parchment rounded-2xl border-2 border-gold p-6 w-full max-w-sm text-center shadow-2xl animate-bounce-in">
            <p className="text-3xl mb-3">🚪</p>
            <h3 className="font-display text-xl font-bold text-brown mb-2">Uscire dalla partita?</h3>
            <p className="font-body text-sm text-brown/60 mb-5">Potrai rientrare in qualsiasi momento con il codice <span className="font-bold text-brown">{game.code}</span></p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmExit(false)} className="flex-1 py-3 rounded-xl border-2 border-gold/40 font-body font-semibold text-brown hover:border-gold transition-colors">Annulla</button>
              <button onClick={handleExit} className="flex-1 py-3 rounded-xl bg-crimson border-2 border-crimson-dark font-body font-semibold text-parchment hover:bg-crimson-light transition-colors">Esci</button>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1 overflow-y-auto p-4 pb-24">
        {activeTab === 'dashboard' && (
          <div className="space-y-4">
            {isHostOnly && <GameCode code={game.code} showQr />}
            <Leaderboard players={players} myUserId={String(user!.id)} />
            <h3 className="font-display text-base font-bold text-brown px-1">Giocatori</h3>
            <PlayerGrid players={players} myUserId={String(user!.id)} gameId={game.id} isHostOnly={isHostOnly} />
          </div>
        )}
        {activeTab === 'dice' && <DicePanel />}
        {activeTab === 'combat' && <CombatTracker />}
        {activeTab === 'log' && <EventLog events={events} />}
        {activeTab === 'rules' && <RulesSection />}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 bg-brown border-t-2 border-gold/40 safe-area-pb z-40">
        <div className="flex">
          {TABS.map(({ id, label, icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`flex-1 py-3 flex flex-col items-center gap-0.5 transition-all ${
                  isActive ? 'text-gold' : 'text-parchment/40 hover:text-parchment/70'
                }`}
              >
                <span className={`text-xl transition-transform ${isActive ? 'scale-110' : ''}`}>{icon}</span>
                <span className={`font-body text-xs font-semibold ${isActive ? '' : 'opacity-70'}`}>{label}</span>
                {isActive && <div className="w-1 h-1 rounded-full bg-gold mt-0.5" />}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
