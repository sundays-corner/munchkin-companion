import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { databaseConfig } from './config/database.config';
import { AuthModule } from './auth/auth.module';
import { GamesModule } from './games/games.module';
import { PlayersModule } from './players/players.module';
import { DiceModule } from './dice/dice.module';
import { EventsModule } from './events/events.module';
import { GatewayModule } from './gateway/gateway.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({ useFactory: databaseConfig }),
    AuthModule,
    GamesModule,
    PlayersModule,
    DiceModule,
    EventsModule,
    GatewayModule,
  ],
})
export class AppModule {}
