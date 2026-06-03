import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Game } from './game.entity';

@Entity('dice_rolls')
export class DiceRoll {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  game_id: string;

  @Column()
  player_id: string;

  @Column()
  dice_type: 'D6' | '2D6' | '3D6';

  @Column('int', { array: true })
  results: number[];

  @Column()
  total: number;

  @CreateDateColumn()
  created_at: Date;

  @ManyToOne(() => Game, (g) => g.dice_rolls)
  @JoinColumn({ name: 'game_id' })
  game: Game;
}
