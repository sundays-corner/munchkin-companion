import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { Game } from '../entities/game.entity';
import { Player } from '../entities/player.entity';
import { DiceRoll } from '../entities/dice-roll.entity';
import { GameEvent } from '../entities/game-event.entity';

export const databaseConfig = (): TypeOrmModuleOptions => ({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  entities: [Game, Player, DiceRoll, GameEvent],
  synchronize: true,
  logging: process.env.NODE_ENV === 'development',
});
