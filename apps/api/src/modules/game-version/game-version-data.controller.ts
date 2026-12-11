import {
    Controller,
    Get,
    Param,
    Post,
  } from '@nestjs/common';
  
  import { GameVersionDataService } from './game-version-data.service.js';
  
  @Controller()
  export class GameVersionDataController {
    constructor(
      private readonly dataService: GameVersionDataService,
    ) {}
  
    @Get('games/:gameId/versions/:versionId/summary')
    getSummary(
      @Param('gameId') gameId: string,
      @Param('versionId') versionId: string,
    ) {
      return this.dataService.getSummary(gameId, versionId);
    }
  
    @Post('games/:gameId/versions/:versionId/validate')
    validate(
      @Param('gameId') gameId: string,
      @Param('versionId') versionId: string,
    ) {
      return this.dataService.validate(gameId, versionId);
    }
  }