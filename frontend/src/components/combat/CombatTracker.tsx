import { useState, useMemo } from 'react';
import { useGameStore } from '../../store/gameStore';
import { Card } from '../ui/Card';

export function CombatTracker() {
  const { players } = useGameStore();
  const [monsterLevel, setMonsterLevel] = useState(1);
  const [monsterBonus, setMonsterBonus] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(() => new Set(players.map((p) => p.id)));

  const monsterStrength = monsterLevel + monsterBonus;

  const fighters = useMemo(
    () => players.filter((p) => selected.has(p.id)),
    [players, selected],
  );
  const groupStrength = fighters.reduce((sum, p) => sum + p.total_power, 0);
  const diff = groupStrength - monsterStrength;

  const result = diff > 0
    ? { label: '⚔️ Vittoria!', sub: `Vantaggio di +${diff}`, color: 'text-emerald-600', bg: 'bg-emerald-50 border-emerald-200' }
    : diff < 0
    ? { label: '💀 Sconfitta!', sub: `Svantaggio di ${diff}`, color: 'text-crimson', bg: 'bg-crimson/10 border-crimson/30' }
    : { label: '⚖️ Pareggio', sub: 'Forze equivalenti', color: 'text-gold-dark', bg: 'bg-gold/10 border-gold/30' };

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function NumInput({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
    return (
      <div>
        <label className="block font-body text-sm text-brown/70 mb-1">{label}</label>
        <div className="flex items-center gap-2">
          <button onClick={() => onChange(value - 1)} className="w-9 h-9 rounded-lg bg-crimson text-parchment font-bold text-lg hover:bg-crimson-light transition-colors">−</button>
          <input
            type="number" value={value}
            onChange={(e) => onChange(parseInt(e.target.value) || 0)}
            className="flex-1 px-3 py-2 rounded-lg border-2 border-gold/40 bg-parchment-dark font-body text-brown text-center font-bold focus:outline-none focus:border-gold text-xl"
          />
          <button onClick={() => onChange(value + 1)} className="w-9 h-9 rounded-lg bg-gold text-brown font-bold text-lg hover:bg-gold-light transition-colors">+</button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <h3 className="font-display text-lg font-bold text-brown mb-4">👹 Mostro</h3>
        <div className="space-y-4">
          <NumInput label="Livello Mostro" value={monsterLevel} onChange={(v) => setMonsterLevel(Math.max(1, v))} />
          <NumInput label="Bonus Mostro" value={monsterBonus} onChange={setMonsterBonus} />
          <div className="bg-brown rounded-xl p-4 text-center">
            <p className="font-body text-parchment/60 text-sm">Forza Mostro</p>
            <p className="font-display text-4xl font-black text-crimson">{monsterStrength}</p>
            <p className="font-body text-parchment/40 text-xs">{monsterLevel} + {monsterBonus}</p>
          </div>
        </div>
      </Card>

      <Card>
        <h3 className="font-display text-lg font-bold text-brown mb-1">🛡️ Combattenti</h3>
        <p className="font-body text-xs text-brown/50 mb-3">Tocca un giocatore per includerlo o escluderlo</p>
        <div className="space-y-2 mb-4">
          {players.map((p) => {
            const active = selected.has(p.id);
            return (
              <button
                key={p.id}
                onClick={() => toggle(p.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl border-2 transition-all ${
                  active
                    ? 'border-gold bg-gold/10 text-brown'
                    : 'border-brown/20 bg-brown/5 text-brown/35'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className={`w-5 h-5 rounded-full border-2 flex items-center justify-center text-xs transition-colors ${
                    active ? 'border-gold bg-gold text-brown' : 'border-brown/30 bg-transparent'
                  }`}>
                    {active ? '✓' : ''}
                  </span>
                  <span className="font-body text-sm font-semibold">{p.name}</span>
                </div>
                <span className={`font-body font-bold text-sm ${active ? 'text-brown' : 'text-brown/30'}`}>
                  ⚡{p.total_power}
                </span>
              </button>
            );
          })}
        </div>
        <div className="border-t border-gold/30 pt-2 flex justify-between items-center">
          <span className="font-body font-bold text-brown">
            Totale ({fighters.length}/{players.length})
          </span>
          <span className="font-display font-black text-gold text-xl">⚡{groupStrength}</span>
        </div>
      </Card>

      <div className={`rounded-xl border-2 p-6 text-center ${result.bg}`}>
        <p className={`font-display text-3xl font-black ${result.color}`}>{result.label}</p>
        <p className={`font-body text-sm mt-1 ${result.color} opacity-80`}>{result.sub}</p>
        <div className="mt-3 flex justify-center gap-6 font-body text-sm">
          <div className="text-center">
            <p className="text-brown/50">Gruppo</p>
            <p className="font-bold text-brown text-lg">{groupStrength}</p>
          </div>
          <div className="text-center text-2xl flex items-center">vs</div>
          <div className="text-center">
            <p className="text-brown/50">Mostro</p>
            <p className="font-bold text-brown text-lg">{monsterStrength}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
