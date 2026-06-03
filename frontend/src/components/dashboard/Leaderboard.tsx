import { Player } from '../../types/game';
import { Card } from '../ui/Card';

interface Props { players: Player[]; myUserId: string; }

export function Leaderboard({ players, myUserId }: Props) {
  const sorted = [...players].sort((a, b) => b.level - a.level || b.total_power - a.total_power);

  return (
    <Card>
      <h3 className="font-display text-lg font-bold text-brown mb-3 flex items-center gap-2">
        🏆 Classifica
      </h3>
      <div className="space-y-2">
        {sorted.map((player, i) => {
          const isMe = player.user_id === String(myUserId);
          const medals = ['🥇', '🥈', '🥉'];
          const medal = medals[i] ?? `#${i + 1}`;

          return (
            <div
              key={player.id}
              className={`flex items-center gap-3 p-2.5 rounded-lg transition-all ${
                isMe ? 'bg-gold/20 border border-gold/40' : 'bg-parchment-dark/50'
              }`}
            >
              <span className="w-8 text-center text-lg">{medal}</span>
              <img
                src={player.avatar_url || `https://api.dicebear.com/7.x/adventurer/svg?seed=${player.user_id}`}
                alt={player.name}
                className="w-8 h-8 rounded-full border border-gold/40 object-cover"
                onError={(e) => { (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/adventurer/svg?seed=${player.id}`; }}
              />
              <span className="flex-1 font-body font-semibold text-brown truncate">{player.name}</span>
              <div className="text-right">
                <span className="font-display font-black text-gold text-lg">Lv.{player.level}</span>
                <span className="font-body text-brown/50 text-xs ml-1.5">⚡{player.total_power}</span>
              </div>
            </div>
          );
        })}
        {players.length === 0 && (
          <p className="text-center text-brown/50 font-body text-sm py-4">Nessun giocatore ancora</p>
        )}
      </div>
    </Card>
  );
}
