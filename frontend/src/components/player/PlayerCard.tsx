import { useState } from 'react';
import { Player } from '../../types/game';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { PlayerEditor } from './PlayerEditor';

interface Props {
  player: Player;
  isMe: boolean;
  canEdit?: boolean;
  gameId: string;
  rank?: number;
}

export function PlayerCard({ player, isMe, canEdit = isMe, gameId, rank }: Props) {
  const [editing, setEditing] = useState(false);

  const genderIcon = player.gender === 'M' ? '♂' : '♀';
  const genderColor = player.gender === 'M' ? 'text-blue-500' : 'text-pink-500';

  return (
    <>
      <Card
        variant={isMe ? 'highlighted' : 'default'}
        className={`transition-all duration-200 ${canEdit ? 'cursor-pointer hover:shadow-gold active:scale-[0.98]' : ''}`}
        onClick={() => canEdit && setEditing(true)}
      >
        <div className="flex items-center gap-3">
          {rank && (
            <div className="flex-shrink-0 w-7 h-7 rounded-full bg-gold flex items-center justify-center">
              <span className="font-display text-xs font-black text-brown">{rank}</span>
            </div>
          )}

          <div className="relative flex-shrink-0">
            <img
              src={player.avatar_url || `https://api.dicebear.com/7.x/adventurer/svg?seed=${player.user_id}`}
              alt={player.name}
              className="w-14 h-14 rounded-full border-2 border-gold/60 bg-parchment-dark object-cover"
              onError={(e) => { (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/adventurer/svg?seed=${player.id}`; }}
            />
            <div className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-parchment border border-gold/40 flex items-center justify-center text-xs ${genderColor} font-bold`}>
              {genderIcon}
            </div>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-body font-bold text-brown truncate">{player.name}</span>
              {isMe && <Badge variant="gold" size="sm">Tu</Badge>}
            </div>
            <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
              {player.class_name && <Badge variant="brown" size="sm">{player.class_name}</Badge>}
              {player.race && <Badge variant="brown" size="sm">{player.race}</Badge>}
            </div>
          </div>

          <div className="flex-shrink-0 text-center">
            <div className="bg-brown rounded-lg px-3 py-1.5">
              <p className="font-body text-parchment/60 text-xs">Lv.</p>
              <p className="font-display text-2xl font-black text-gold leading-none">{player.level}</p>
            </div>
            <p className="font-body text-xs text-brown/50 mt-1">⚡ {player.total_power}</p>
          </div>
        </div>

        {(player.equipment_bonus !== 0 || player.temp_bonus !== 0 || player.special_modifiers !== 0) && (
          <div className="mt-3 pt-3 border-t border-gold/20 grid grid-cols-3 gap-2 text-center">
            {[
              { label: 'Equip.', value: player.equipment_bonus },
              { label: 'Temp.', value: player.temp_bonus },
              { label: 'Spec.', value: player.special_modifiers },
            ].map(({ label, value }) => (
              <div key={label}>
                <p className="font-body text-xs text-brown/50">{label}</p>
                <p className={`font-body font-bold text-sm ${value > 0 ? 'text-emerald-600' : value < 0 ? 'text-crimson' : 'text-brown/40'}`}>
                  {value > 0 ? `+${value}` : value}
                </p>
              </div>
            ))}
          </div>
        )}

        {canEdit && (
          <div className="mt-2 text-center">
            <p className="font-body text-xs text-gold/60">
              {isMe ? 'Tocca per modificare ✏️' : '✏️ Modifica (host)'}
            </p>
          </div>
        )}
      </Card>

      {canEdit && (
        <PlayerEditor open={editing} onClose={() => setEditing(false)} player={player} gameId={gameId} canKick={canEdit && !isMe} />
      )}
    </>
  );
}
