import {
  Entity, PrimaryGeneratedColumn, Column, UpdateDateColumn,
  ManyToOne, JoinColumn, BeforeInsert, BeforeUpdate,
} from 'typeorm';
import { Game } from './game.entity';

@Entity('players')
export class Player {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  game_id: string;

  @Column()
  user_id: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  avatar_url: string;

  @Column({ default: 'M' })
  gender: 'M' | 'F';

  @Column({ default: 1 })
  level: number;

  @Column({ nullable: true })
  class_name: string;

  @Column({ nullable: true })
  race: string;

  @Column({ default: 0 })
  equipment_bonus: number;

  @Column({ default: 0 })
  temp_bonus: number;

  @Column({ default: 0 })
  special_modifiers: number;

  @Column({ default: 1 })
  total_power: number;

  @UpdateDateColumn()
  updated_at: Date;

  @ManyToOne(() => Game, (g) => g.players)
  @JoinColumn({ name: 'game_id' })
  game: Game;

  @BeforeInsert()
  @BeforeUpdate()
  computeTotalPower() {
    this.total_power = this.level + this.equipment_bonus + this.temp_bonus + this.special_modifiers;
  }
}
