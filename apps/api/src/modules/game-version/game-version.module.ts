import { Module } from '@nestjs/common';
import { GameVersionController } from './game-version.controller.js';
import { GameVersionService } from './game-version.service.js';

@Module({
  controllers: [GameVersionController],
  providers: [GameVersionService],
  exports: [GameVersionService],
})
export class GameVersionModule {}
