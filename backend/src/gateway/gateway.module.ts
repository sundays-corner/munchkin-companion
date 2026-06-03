import { Module } from '@nestjs/common';
import { GameGateway } from './game.gateway';
import { AuthModule } from '../auth/auth.module';
import { GamesModule } from '../games/games.module';
import { PlayersModule } from '../players/players.module';
import { DiceModule } from '../dice/dice.module';
import { EventsModule } from '../events/events.module';

@Module({
  imports: [AuthModule, GamesModule, PlayersModule, DiceModule, EventsModule],
  providers: [GameGateway],
})
export class GatewayModule {}
