import { useEffect, useRef } from 'react';
import { GameEvent } from '../../types/game';
import { Card } from '../ui/Card';

const EVENT_ICONS: Record<string, string> = {
  player_joined: '👋',
  player_updated: '✏️',
  dice_roll: '🎲',
  combat: '⚔️',
};

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export function EventLog({ events }: { events: GameEvent[] }) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [events.length]);

  return (
    <Card>
      <h3 className="font-display text-lg font-bold text-brown mb-3 flex items-center gap-2">
        📜 Log Partita
      </h3>
      <div className="space-y-1.5 max-h-[60vh] overflow-y-auto pr-1">
        {events.length === 0 && (
          <p className="text-center text-brown/40 font-body text-sm py-8">Nessun evento ancora</p>
        )}
        {events.map((event) => (
          <div key={event.id} className="flex gap-2.5 py-2 border-b border-gold/10 last:border-0 animate-slide-up">
            <span className="text-lg flex-shrink-0">{EVENT_ICONS[event.event_type] ?? '📌'}</span>
            <div className="flex-1 min-w-0">
              <p className="font-body text-sm text-brown leading-snug">{event.description}</p>
              <p className="font-body text-xs text-brown/40 mt-0.5">{formatTime(event.created_at)}</p>
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
    </Card>
  );
}
