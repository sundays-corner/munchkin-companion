import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DiceRoll } from '../entities/dice-roll.entity';

@Injectable()
export class DiceService {
  constructor(
    @InjectRepository(DiceRoll)
    private repo: Repository<DiceRoll>,
  ) {}

  async roll(gameId: string, playerId: string, diceType: 'D6' | '2D6' | '3D6'): Promise<DiceRoll> {
    const count = diceType === 'D6' ? 1 : diceType === '2D6' ? 2 : 3;
    const results = Array.from({ length: count }, () => Math.floor(Math.random() * 6) + 1);
    const total = results.reduce((a, b) => a + b, 0);
    const roll = this.repo.create({ game_id: gameId, player_id: playerId, dice_type: diceType, results, total });
    return this.repo.save(roll);
  }

  async getRecent(gameId: string, limit = 20): Promise<DiceRoll[]> {
    return this.repo.find({
      where: { game_id: gameId },
      order: { created_at: 'DESC' },
      take: limit,
    });
  }
}
