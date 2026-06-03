import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GameEvent } from '../entities/game-event.entity';

@Injectable()
export class EventsService {
  constructor(
    @InjectRepository(GameEvent)
    private repo: Repository<GameEvent>,
  ) {}

  async log(gameId: string, eventType: string, description: string, playerId?: string): Promise<GameEvent> {
    const event = this.repo.create({ game_id: gameId, player_id: playerId, event_type: eventType, description });
    return this.repo.save(event);
  }

  async getRecent(gameId: string, limit = 50): Promise<GameEvent[]> {
    return this.repo.find({
      where: { game_id: gameId },
      order: { created_at: 'DESC' },
      take: limit,
    });
  }
}
