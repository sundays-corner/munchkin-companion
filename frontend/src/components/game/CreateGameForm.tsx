import { useState } from 'react';
import { Button } from '../ui/Button';
import { Spinner } from '../ui/Spinner';
import { AvatarPicker, avatarUrl } from '../player/AvatarPicker';
import api from '../../services/api';
import { useGameStore } from '../../store/gameStore';
import { useAuthStore } from '../../store/authStore';

type Mode = 'player' | 'host';

export function CreateGameForm() {
  const [mode, setMode] = useState<Mode>('player');
  const [playerName, setPlayerName] = useState('');
  const [avatar, setAvatar] = useState(avatarUrl('warrior'));
  const [gender, setGender] = useState<'M' | 'F'>('M');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { setGameState } = useGameStore();
  const { user } = useAuthStore();

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (mode === 'player' && !playerName.trim()) { setError('Inserisci il nome del personaggio'); return; }
    setLoading(true);
    setError('');
    try {
      const body = mode === 'host'
        ? { hostOnly: true }
        : { playerName: playerName.trim(), avatarUrl: avatar, gender };
      const res = await api.post('/games', body);
      const { game, player } = res.data;
      setGameState({ game, players: player ? [player] : [], events: [], diceHistory: [] }, String(user!.id));
    } catch (e: any) {
      setError(e.response?.data?.message || 'Errore nella creazione');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleCreate} className="space-y-5">
      {/* Mode selector */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setMode('player')}
          className={`py-3 px-2 rounded-xl border-2 flex flex-col items-center gap-1 transition-all ${
            mode === 'player' ? 'border-gold bg-gold/15 text-brown' : 'border-gold/25 bg-parchment-dark text-brown/50'
          }`}
        >
          <span className="text-2xl">🧙</span>
          <span className="font-body font-semibold text-sm">Partecipo</span>
          <span className="font-body text-xs opacity-70">Gioco anch'io</span>
        </button>
        <button
          type="button"
          onClick={() => setMode('host')}
          className={`py-3 px-2 rounded-xl border-2 flex flex-col items-center gap-1 transition-all ${
            mode === 'host' ? 'border-gold bg-gold/15 text-brown' : 'border-gold/25 bg-parchment-dark text-brown/50'
          }`}
        >
          <span className="text-2xl">👁️</span>
          <span className="font-body font-semibold text-sm">Solo Host</span>
          <span className="font-body text-xs opacity-70">Monitor di gioco</span>
        </button>
      </div>

      {mode === 'host' && (
        <div className="bg-brown/10 border border-gold/30 rounded-xl p-3">
          <p className="font-body text-sm text-brown/70 text-center">
            Il tuo dispositivo fungerà da <strong className="text-brown">schermo condiviso</strong>.<br />
            Potrai vedere e modificare tutti i giocatori.
          </p>
        </div>
      )}

      {mode === 'player' && (
        <>
          <div>
            <label className="block font-body text-sm font-semibold text-brown mb-1.5">Nome personaggio</label>
            <input
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              maxLength={30}
              placeholder="Es. Thorin il Guerriero"
              autoFocus
              className="w-full px-4 py-3 rounded-lg border-2 border-gold/40 bg-parchment-dark font-body text-brown placeholder-brown/40 focus:outline-none focus:border-gold"
            />
          </div>

          <AvatarPicker value={avatar} onChange={setAvatar} />

          <div>
            <label className="block font-body text-sm font-semibold text-brown mb-2">Sesso</label>
            <div className="flex gap-3">
              {(['M', 'F'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGender(g)}
                  className={`flex-1 py-2.5 rounded-xl border-2 font-body font-semibold transition-all ${
                    gender === g ? 'bg-gold border-gold-dark text-brown' : 'bg-parchment-dark border-gold/30 text-brown/60'
                  }`}
                >
                  {g === 'M' ? '♂ Maschio' : '♀ Femmina'}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      <Button
        type="submit"
        disabled={loading || (mode === 'player' && !playerName.trim())}
        size="lg"
        className="w-full"
      >
        {loading ? <Spinner size="sm" /> : '⚔️ Crea Partita'}
      </Button>
      {error && <p className="text-crimson text-sm font-body text-center">{error}</p>}
    </form>
  );
}
