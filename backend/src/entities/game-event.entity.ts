import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Game } from './game.entity';

@Entity('game_events')
export class GameEvent {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  game_id: string;

  @Column({ nullable: true })
  player_id: string;

  @Column()
  event_type: string;

  @Column('text')
  description: string;

  @CreateDateColumn()
  created_at: Date;

  @ManyToOne(() => Game, (g) => g.events)
  @JoinColumn({ name: 'game_id' })
  game: Game;
}
