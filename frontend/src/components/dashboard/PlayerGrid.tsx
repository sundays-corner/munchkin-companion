import { Player } from '../../types/game';
import { PlayerCard } from '../player/PlayerCard';

interface Props { players: Player[]; myUserId: string; gameId: string; isHostOnly?: boolean; }

export function PlayerGrid({ players, myUserId, gameId, isHostOnly }: Props) {
  const sorted = [...players].sort((a, b) => b.level - a.level || b.total_power - a.total_power);

  return (
    <div className="space-y-3">
      {sorted.map((player, i) => (
        <PlayerCard
          key={player.id}
          player={player}
          isMe={player.user_id === String(myUserId)}
          canEdit={isHostOnly || player.user_id === String(myUserId)}
          gameId={gameId}
          rank={i + 1}
        />
      ))}
      {players.length === 0 && (
        <div className="text-center py-12 text-brown/50">
          <p className="text-4xl mb-2">⚔️</p>
          <p className="font-body">Aspettando i giocatori...</p>
        </div>
      )}
    </div>
  );
}
