import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DiceRoll } from '../entities/dice-roll.entity';
import { DiceService } from './dice.service';

@Module({
  imports: [TypeOrmModule.forFeature([DiceRoll])],
  providers: [DiceService],
  exports: [DiceService],
})
export class DiceModule {}
