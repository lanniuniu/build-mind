import { Module } from '@nestjs/common';
import { GameVersionController } from './game-version.controller.js';
import { GameVersionService } from './game-version.service.js';
import { GameVersionDataService } from './game-version-data.service.js';
import { GameVersionDataController } from './game-version-data.controller.js';
import { GameVersionCopyService } from './game-version-copy.service.js';
import { GameVersionCopyController } from './game-version-copy.controller.js';

@Module({
  controllers: [
    GameVersionController,
    GameVersionDataController,
    GameVersionCopyController,
  ],
  providers: [
    GameVersionService,
    GameVersionDataService,
    GameVersionCopyService,
  ],
  exports: [GameVersionService, GameVersionDataService, GameVersionCopyService],
})
export class GameVersionModule {}
