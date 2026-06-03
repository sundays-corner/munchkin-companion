import {
  WebSocketGateway, WebSocketServer, SubscribeMessage,
  OnGatewayConnection, OnGatewayDisconnect, ConnectedSocket, MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { AuthService } from '../auth/auth.service';
import { GamesService } from '../games/games.service';
import { PlayersService } from '../players/players.service';
import { DiceService } from '../dice/dice.service';
import { EventsService } from '../events/events.service';

@WebSocketGateway({ cors: { origin: '*' }, namespace: '/' })
export class GameGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  constructor(
    private authService: AuthService,
    private gamesService: GamesService,
    private playersService: PlayersService,
    private diceService: DiceService,
    private eventsService: EventsService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const initData = client.handshake.auth?.initData as string;
      if (!initData) { client.disconnect(); return; }
      const user = this.authService.verifyToken(initData);
      client.data.user = user;
    } catch {
      client.disconnect();
    }
  }

  handleDisconnect(_client: Socket) {}

  @SubscribeMessage('join_game')
  async handleJoinGame(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { gameId: string },
  ) {
    try {
      const alreadyInRoom = client.rooms.has(payload.gameId);
      const state = await this.gamesService.getFullState(payload.gameId);
      client.join(payload.gameId);
      client.emit('game_state', state);

      if (!alreadyInRoom) {
        const user = client.data.user;
        const myPlayer = state.players.find((p) => p.user_id === String(user.id));
        if (myPlayer) {
          client.to(payload.gameId).emit('player_joined', myPlayer);
          const event = await this.eventsService.log(
            payload.gameId,
            'player_joined',
            `${myPlayer.name} è entrato/a nella partita`,
            myPlayer.id,
          );
          this.server.to(payload.gameId).emit('event_logged', event);
        }
      }
    } catch (e) {
      client.emit('error', { message: e.message });
    }
  }

  @SubscribeMessage('update_player')
  async handleUpdatePlayer(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { gameId: string; playerId: string; [key: string]: any },
  ) {
    try {
      const user = client.data.user;
      const { gameId, playerId, ...fields } = payload;

      const game = await this.gamesService.getGame(gameId);
      const hostOverride = !!game?.host_only && game.host_user_id === String(user.id);

      const before = await this.playersService.findById(playerId);
      const updated = await this.playersService.update(playerId, String(user.id), fields, hostOverride);

      this.server.to(gameId).emit('player_updated', updated);

      const changes = this.describeChanges(before, updated);
      if (changes.length > 0) {
        const event = await this.eventsService.log(
          gameId, 'player_updated',
          `${updated.name}: ${changes.join(', ')}`,
          playerId,
        );
        this.server.to(gameId).emit('event_logged', event);
      }
    } catch (e) {
      client.emit('error', { message: e.message });
    }
  }

  @SubscribeMessage('delete_game')
  async handleDeleteGame(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { gameId: string },
  ) {
    try {
      const user = client.data.user;
      await this.gamesService.deleteGame(payload.gameId, String(user.id));
      this.server.to(payload.gameId).emit('game_ended');
    } catch (e) {
      client.emit('error', { message: e.message });
    }
  }

  @SubscribeMessage('kick_player')
  async handleKickPlayer(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { gameId: string; playerId: string },
  ) {
    try {
      const user = client.data.user;
      const { name } = await this.gamesService.kickPlayer(payload.gameId, payload.playerId, String(user.id));
      this.server.to(payload.gameId).emit('player_kicked', { playerId: payload.playerId });
      const event = await this.eventsService.log(
        payload.gameId, 'player_kicked',
        `${name} è stato/a rimosso/a dalla partita`,
        null,
      );
      this.server.to(payload.gameId).emit('event_logged', event);
    } catch (e) {
      client.emit('error', { message: e.message });
    }
  }

  @SubscribeMessage('roll_dice')
  async handleRollDice(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { gameId: string; playerId: string; diceType: 'D6' | '2D6' | '3D6' },
  ) {
    try {
      const roll = await this.diceService.roll(payload.gameId, payload.playerId, payload.diceType);
      const player = await this.playersService.findById(payload.playerId);

      const rollWithName = { ...roll, playerName: player.name };
      this.server.to(payload.gameId).emit('dice_rolled', rollWithName);

      const resultsStr = roll.results.length > 1
        ? `[${roll.results.join(', ')}] = ${roll.total}`
        : String(roll.total);
      const event = await this.eventsService.log(
        payload.gameId, 'dice_roll',
        `${player.name} ha lanciato ${payload.diceType}: ${resultsStr}`,
        payload.playerId,
      );
      this.server.to(payload.gameId).emit('event_logged', event);
    } catch (e) {
      client.emit('error', { message: e.message });
    }
  }

  private describeChanges(before: any, after: any): string[] {
    const tracked = ['level', 'gender', 'class_name', 'race', 'equipment_bonus', 'temp_bonus', 'special_modifiers'];
    const labels: Record<string, string> = {
      level: 'Livello', gender: 'Sesso', class_name: 'Classe', race: 'Razza',
      equipment_bonus: 'Bonus Equip.', temp_bonus: 'Bonus Temp.', special_modifiers: 'Mod. Speciali',
    };
    return tracked
      .filter((k) => before[k] !== after[k])
      .map((k) => `${labels[k]} ${before[k]} → ${after[k]}`);
  }
}
