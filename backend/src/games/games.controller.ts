import { Controller, Post, Get, Delete, Param, Body, UseGuards, Req } from '@nestjs/common';
import { GamesService } from './games.service';
import { AuthGuard } from '../auth/auth.guard';
import { CreateGameDto } from './dto/create-game.dto';
import { JoinGameDto } from './dto/join-game.dto';

@Controller('games')
@UseGuards(AuthGuard)
export class GamesController {
  constructor(private gamesService: GamesService) {}

  @Post()
  create(@Req() req: any, @Body() dto: CreateGameDto) {
    return this.gamesService.create(req.user, dto.playerName, dto.avatarUrl, dto.gender, dto.hostOnly);
  }

  @Post('join')
  join(@Req() req: any, @Body() dto: JoinGameDto) {
    return this.gamesService.join(dto.code, req.user, dto.playerName, dto.avatarUrl, dto.gender);
  }

  @Get('peek/:code')
  peek(@Req() req: any, @Param('code') code: string) {
    return this.gamesService.peek(code, String(req.user.id));
  }

  @Get(':code')
  getByCode(@Param('code') code: string) {
    return this.gamesService.getByCode(code);
  }

  @Delete(':id')
  deleteGame(@Req() req: any, @Param('id') id: string) {
    return this.gamesService.deleteGame(id, String(req.user.id));
  }
}
