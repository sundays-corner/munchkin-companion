import { useState, useEffect } from 'react';
import { Button } from '../ui/Button';
import { Spinner } from '../ui/Spinner';
import { AvatarPicker, avatarUrl } from '../player/AvatarPicker';
import api from '../../services/api';
import { useGameStore } from '../../store/gameStore';
import { useAuthStore } from '../../store/authStore';

export function JoinGameForm({ initialCode = '' }: { initialCode?: string }) {
  const [code, setCode] = useState(initialCode);
  const [playerName, setPlayerName] = useState('');
  const [avatar, setAvatar] = useState(avatarUrl('warrior'));
  const [gender, setGender] = useState<'M' | 'F'>('M');
  const [loading, setLoading] = useState(false);
  const [peeking, setPeeking] = useState(false);
  const [isHostRejoining, setIsHostRejoining] = useState<boolean | null>(null);
  const [error, setError] = useState('');
  const { setGameState } = useGameStore();
  const { user } = useAuthStore();

  useEffect(() => {
    if (code.length !== 6) { setIsHostRejoining(null); return; }
    let cancelled = false;
    setPeeking(true);
    api.get(`/games/peek/${code.toUpperCase()}`)
      .then(res => { if (!cancelled) setIsHostRejoining(res.data.isHostRejoining); })
      .catch(() => { if (!cancelled) setIsHostRejoining(false); })
      .finally(() => { if (!cancelled) setPeeking(false); });
    return () => { cancelled = true; };
  }, [code]);

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    if (code.length !== 6) { setError('Il codice deve essere di 6 caratteri'); return; }
    if (!isHostRejoining && !playerName.trim()) { setError('Inserisci il nome del personaggio'); return; }
    setLoading(true);
    setError('');
    try {
      const body = isHostRejoining
        ? { code: code.toUpperCase() }
        : { code: code.toUpperCase(), playerName: playerName.trim(), avatarUrl: avatar, gender };
      const res = await api.post('/games/join', body);
      const { game, player, players } = res.data;
      setGameState({ game, players, events: [], diceHistory: [] }, String(user!.id));
    } catch (e: any) {
      setError(e.response?.data?.message || 'Partita non trovata');
    } finally {
      setLoading(false);
    }
  }

  const canSubmit = code.length === 6 && (isHostRejoining === true || playerName.trim().length > 0);

  return (
    <form onSubmit={handleJoin} className="space-y-5">
      <div>
        <label className="block font-body text-sm font-semibold text-brown mb-1.5">Codice partita</label>
        <div className="relative">
          <input
            value={code}
            onChange={(e) => { setCode(e.target.value.toUpperCase()); setError(''); }}
            maxLength={6}
            placeholder="Es. AB3X7Z"
            autoFocus
            className="w-full px-4 py-3 rounded-lg border-2 border-gold/40 bg-parchment-dark font-body text-brown placeholder-brown/40 focus:outline-none focus:border-gold text-center text-xl tracking-widest uppercase"
          />
          {peeking && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2">
              <Spinner size="sm" />
            </div>
          )}
        </div>
      </div>

      {isHostRejoining === true && (
        <div className="bg-brown/10 border-2 border-gold/40 rounded-xl p-4 text-center space-y-1">
          <p className="text-3xl">👁️</p>
          <p className="font-body font-semibold text-brown">Sei l'host di questa partita</p>
          <p className="font-body text-sm text-brown/60">Rientrerai come monitor. Potrai vedere e modificare tutti i giocatori.</p>
        </div>
      )}

      {isHostRejoining === false && (
        <>
          <div>
            <label className="block font-body text-sm font-semibold text-brown mb-1.5">Nome personaggio</label>
            <input
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              maxLength={30}
              placeholder="Es. Elara la Maga"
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

      {code.length === 6 && isHostRejoining !== null && (
        <Button type="submit" variant="brown" disabled={loading || !canSubmit} size="lg" className="w-full">
          {loading ? <Spinner size="sm" /> : isHostRejoining ? '👁️ Rientra come Monitor' : '🚪 Unisciti alla Partita'}
        </Button>
      )}

      {error && <p className="text-crimson text-sm font-body text-center">{error}</p>}
    </form>
  );
}
