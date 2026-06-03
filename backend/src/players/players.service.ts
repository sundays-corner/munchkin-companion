import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Player } from '../entities/player.entity';
import { UpdatePlayerDto } from './dto/update-player.dto';

@Injectable()
export class PlayersService {
  constructor(
    @InjectRepository(Player)
    private repo: Repository<Player>,
  ) {}

  async findById(id: string): Promise<Player> {
    const player = await this.repo.findOne({ where: { id } });
    if (!player) throw new NotFoundException('Player not found');
    return player;
  }

  async update(id: string, userId: string, dto: UpdatePlayerDto, hostOverride = false): Promise<Player> {
    const player = await this.findById(id);
    if (!hostOverride && player.user_id !== String(userId)) {
      throw new ForbiddenException('Cannot modify another player');
    }
    Object.assign(player, dto);
    if (dto.level !== undefined) player.level = Math.max(1, Math.min(10, dto.level));
    return this.repo.save(player);
  }

  async findByGame(gameId: string): Promise<Player[]> {
    return this.repo.find({ where: { game_id: gameId } });
  }
}
