import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany } from 'typeorm';
import { Player } from './player.entity';
import { DiceRoll } from './dice-roll.entity';
import { GameEvent } from './game-event.entity';

@Entity('games')
export class Game {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 6, unique: true })
  code: string;

  @Column({ default: 'waiting' })
  status: 'waiting' | 'active' | 'finished';

  @Column({ default: false })
  host_only: boolean;

  @Column()
  host_user_id: string;

  @CreateDateColumn()
  created_at: Date;

  @OneToMany(() => Player, (p) => p.game, { eager: false })
  players: Player[];

  @OneToMany(() => DiceRoll, (d) => d.game, { eager: false })
  dice_rolls: DiceRoll[];

  @OneToMany(() => GameEvent, (e) => e.game, { eager: false })
  events: GameEvent[];
}
