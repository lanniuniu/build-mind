import { Controller, Get, Param, Query } from '@nestjs/common';
import { GameService } from './game.service.js';
import { QueryGameDto } from './dto/query-game.dto.js';

@Controller('games')
export class GameController {
  constructor(private readonly gameService: GameService) {}

  @Get()
  findAll(@Query() query: QueryGameDto) {
    return this.gameService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.gameService.findOne(id);
  }
}