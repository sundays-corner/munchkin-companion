import { Injectable, NotFoundException, ConflictException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Game } from '../entities/game.entity';
import { Player } from '../entities/player.entity';
import { DiceRoll } from '../entities/dice-roll.entity';
import { GameEvent } from '../entities/game-event.entity';
import { AuthUser } from '../auth/dto/auth.dto';

@Injectable()
export class GamesService {
  constructor(
    @InjectRepository(Game) private gameRepo: Repository<Game>,
    @InjectRepository(Player) private playerRepo: Repository<Player>,
    @InjectRepository(DiceRoll) private diceRepo: Repository<DiceRoll>,
    @InjectRepository(GameEvent) private eventRepo: Repository<GameEvent>,
  ) {}

  async create(user: AuthUser, playerName?: string, avatarUrl?: string, gender?: 'M' | 'F', hostOnly = false): Promise<{ game: Game; player: Player | null }> {
    const code = await this.generateUniqueCode();
    const game = await this.gameRepo.save(
      this.gameRepo.create({ code, status: 'active', host_user_id: String(user.id), host_only: hostOnly }),
    );
    const player = hostOnly ? null : await this.createPlayer(game.id, user, playerName, avatarUrl, gender);
    return { game, player };
  }

  async getGame(id: string): Promise<Game | null> {
    return this.gameRepo.findOne({ where: { id } });
  }

  async peek(code: string, userId: string): Promise<{ isHostRejoining: boolean }> {
    const game = await this.gameRepo.findOne({ where: { code: code.toUpperCase() } });
    if (!game) return { isHostRejoining: false };
    return { isHostRejoining: !!(game.host_only && game.host_user_id === userId) };
  }

  async join(code: string, user: AuthUser, playerName?: string, avatarUrl?: string, gender?: 'M' | 'F'): Promise<{ game: Game; player: Player | null; players: Player[] }> {
    const game = await this.gameRepo.findOne({ where: { code: code.toUpperCase() } });
    if (!game) throw new NotFoundException('Game not found');

    if (game.host_only && game.host_user_id === String(user.id)) {
      const players = await this.playerRepo.find({ where: { game_id: game.id } });
      return { game, player: null, players };
    }

    const existing = await this.playerRepo.findOne({
      where: { game_id: game.id, user_id: String(user.id) },
    });
    const player = existing ?? await this.createPlayer(game.id, user, playerName, avatarUrl, gender);
    const players = await this.playerRepo.find({ where: { game_id: game.id } });

    return { game, player, players };
  }

  async getFullState(gameId: string) {
    const game = await this.gameRepo.findOne({ where: { id: gameId } });
    if (!game) throw new NotFoundException('Game not found');

    const [players, events, diceHistory] = await Promise.all([
      this.playerRepo.find({ where: { game_id: gameId } }),
      this.eventRepo.find({ where: { game_id: gameId }, order: { created_at: 'DESC' }, take: 50 }),
      this.diceRepo.find({ where: { game_id: gameId }, order: { created_at: 'DESC' }, take: 20 }),
    ]);

    return { game, players, events: events.reverse(), diceHistory: diceHistory.reverse() };
  }

  async getByCode(code: string) {
    const game = await this.gameRepo.findOne({ where: { code: code.toUpperCase() } });
    if (!game) throw new NotFoundException('Game not found');
    return this.getFullState(game.id);
  }

  private async createPlayer(gameId: string, user: AuthUser, playerName?: string, avatarUrl?: string, gender?: 'M' | 'F'): Promise<Player> {
    const name = playerName?.trim() || [user.first_name, user.last_name].filter(Boolean).join(' ');
    const player = this.playerRepo.create({
      game_id: gameId,
      user_id: String(user.id),
      name,
      avatar_url: avatarUrl ?? user.photo_url ?? `https://api.dicebear.com/7.x/adventurer/svg?seed=${user.id}`,
      gender: gender ?? 'M',
      level: 1,
      equipment_bonus: 0,
      temp_bonus: 0,
      special_modifiers: 0,
      total_power: 1,
    });
    return this.playerRepo.save(player);
  }

  async kickPlayer(gameId: string, playerId: string, hostUserId: string): Promise<{ name: string }> {
    const game = await this.gameRepo.findOne({ where: { id: gameId } });
    if (!game) throw new NotFoundException('Game not found');
    if (game.host_user_id !== String(hostUserId)) {
      throw new ForbiddenException('Only the host can kick players');
    }
    const player = await this.playerRepo.findOne({ where: { id: playerId, game_id: gameId } });
    if (!player) throw new NotFoundException('Player not found');
    await this.diceRepo.delete({ player_id: playerId });
    await this.playerRepo.delete({ id: playerId });
    return { name: player.name };
  }

  async deleteGame(gameId: string, userId: string): Promise<void> {
    const game = await this.gameRepo.findOne({ where: { id: gameId } });
    if (!game) throw new NotFoundException('Game not found');
    if (game.host_user_id !== String(userId)) {
      throw new ForbiddenException('Only the host can delete the game');
    }
    await this.eventRepo.delete({ game_id: gameId });
    await this.diceRepo.delete({ game_id: gameId });
    await this.playerRepo.delete({ game_id: gameId });
    await this.gameRepo.delete({ id: gameId });
  }

  private async generateUniqueCode(): Promise<string> {
    for (let i = 0; i < 10; i++) {
      const code = Math.random().toString(36).substring(2, 8).toUpperCase();
      const exists = await this.gameRepo.findOne({ where: { code } });
      if (!exists) return code;
    }
    throw new ConflictException('Could not generate unique code');
  }
}
