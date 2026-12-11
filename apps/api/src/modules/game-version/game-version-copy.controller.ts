
import {
    Body,
    Controller,
    Param,
    Post,
  } from '@nestjs/common';
  
  import { GameVersionCopyService } from './game-version-copy.service.js';
  import { CopyGameVersionDto } from './dto/copy-game-version.dto.js';
  
  @Controller()
  export class GameVersionCopyController {
    constructor(
      private readonly copyService: GameVersionCopyService,
    ) {}
  
    @Post('games/:gameId/versions/:sourceVersionId/copy')
    copy(
      @Param('gameId') gameId: string,
      @Param('sourceVersionId') sourceVersionId: string,
      @Body() dto: CopyGameVersionDto,
    ) {
      return this.copyService.copy(gameId, sourceVersionId, dto);
    }
  }
  