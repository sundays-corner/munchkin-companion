import { useState } from 'react';
import { DiceType } from '../../types/game';
import { useGameStore } from '../../store/gameStore';
import { useAuthStore } from '../../store/authStore';
import { getSocket } from '../../services/socket';
import { Card } from '../ui/Card';

const DICE_CONFIG: { type: DiceType; label: string; emoji: string; color: string }[] = [
  { type: 'D6', label: '1d6', emoji: '🎲', color: 'bg-gold hover:bg-gold-light text-brown' },
  { type: '2D6', label: '2d6', emoji: '🎲🎲', color: 'bg-brown hover:bg-brown-mid text-parchment' },
  { type: '3D6', label: '3d6', emoji: '🎲🎲🎲', color: 'bg-crimson hover:bg-crimson-light text-parchment' },
];

export function DicePanel() {
  const { game, myPlayer, diceHistory } = useGameStore();
  const { initData } = useAuthStore();
  const [rolling, setRolling] = useState<DiceType | null>(null);
  const [lastResult, setLastResult] = useState<{ type: DiceType; results: number[]; total: number } | null>(null);

  function roll(diceType: DiceType) {
    if (!game || !myPlayer) return;
    setRolling(diceType);
    const socket = getSocket(initData);
    socket.emit('roll_dice', { gameId: game.id, playerId: myPlayer.id, diceType });

    const handler = (data: any) => {
      if (data.player_id === myPlayer.id) {
        setLastResult({ type: data.dice_type, results: data.results, total: data.total });
        setRolling(null);
        socket.off('dice_rolled', handler);
      }
    };
    socket.on('dice_rolled', handler);
    setTimeout(() => { setRolling(null); socket.off('dice_rolled', handler); }, 5000);
  }

  return (
    <div className="space-y-4">
      <Card>
        <h3 className="font-display text-lg font-bold text-brown mb-4 text-center">🎲 Lancia i Dadi</h3>
        <div className="grid grid-cols-3 gap-3">
          {DICE_CONFIG.map(({ type, label, emoji, color }) => (
            <button
              key={type}
              onClick={() => roll(type)}
              disabled={rolling !== null || !myPlayer}
              className={`${color} rounded-xl py-5 flex flex-col items-center gap-2 border-2 border-transparent font-body font-bold transition-all active:scale-95 disabled:opacity-50 ${rolling === type ? 'animate-roll-shake' : ''}`}
            >
              <span className="text-2xl">{emoji}</span>
              <span className="text-sm">{label}</span>
            </button>
          ))}
        </div>
      </Card>

      {lastResult && (
        <Card variant="highlighted" className="text-center animate-bounce-in">
          <p className="font-body text-brown/60 text-sm mb-1">{lastResult.type}</p>
          {lastResult.results.length > 1 && (
            <div className="flex justify-center gap-2 mb-2">
              {lastResult.results.map((r, i) => (
                <div key={i} className="w-10 h-10 bg-brown rounded-lg flex items-center justify-center font-display font-black text-gold text-xl">
                  {r}
                </div>
              ))}
            </div>
          )}
          <p className="font-display text-5xl font-black text-brown">{lastResult.total}</p>
          {lastResult.results.length > 1 && (
            <p className="font-body text-brown/50 text-sm mt-1">= {lastResult.results.join(' + ')}</p>
          )}
        </Card>
      )}

      {diceHistory.length > 0 && (
        <Card>
          <h4 className="font-display text-base font-bold text-brown mb-3">Cronologia Lanci</h4>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {diceHistory.map((roll) => (
              <div key={roll.id} className="flex items-center justify-between py-2 border-b border-gold/10 last:border-0">
                <div>
                  <span className="font-body font-semibold text-brown text-sm">{roll.playerName || 'Giocatore'}</span>
                  <span className="font-body text-brown/50 text-xs ml-2">{roll.dice_type}</span>
                </div>
                <div className="text-right">
                  <span className="font-display font-black text-gold text-lg">{roll.total}</span>
                  {roll.results.length > 1 && (
                    <span className="font-body text-brown/40 text-xs ml-1">[{roll.results.join(',')}]</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
