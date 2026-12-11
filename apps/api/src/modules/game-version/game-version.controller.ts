import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';

import { GameVersionService } from './game-version.service.js';
import { CreateGameVersionDto } from './dto/create-game-version.dto.js';

@Controller()
export class GameVersionController {
  constructor(private readonly gameVersionService: GameVersionService) {}

  @Get('games/:gameId/versions')
  findAll(@Param('gameId') gameId: string) {
    return this.gameVersionService.findAll(gameId);
  }

  @Get('games/:gameId/versions/current')
  findCurrent(@Param('gameId') gameId: string) {
    return this.gameVersionService.findCurrent(gameId);
  }

  @Post('games/:gameId/versions')
  create(@Param('gameId') gameId: string, @Body() dto: CreateGameVersionDto) {
    return this.gameVersionService.create(gameId, dto);
  }

  @Patch('games/:gameId/versions/:versionId/current')
  setCurrent(
    @Param('gameId') gameId: string,
    @Param('versionId') versionId: string,
  ) {
    return this.gameVersionService.setCurrent(gameId, versionId);
  }
}
