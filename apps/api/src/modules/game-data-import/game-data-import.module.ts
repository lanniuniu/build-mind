import { Module } from '@nestjs/common';

import { PrismaModule } from '@/src/prisma/prisma.module.js';

import { GameDataImportController } from './game-data-import.controller.js';
import { GameDataImportService } from './game-data-import.service.js';

@Module({
  imports: [PrismaModule],
  controllers: [GameDataImportController],
  providers: [GameDataImportService],
  exports: [GameDataImportService],
})
export class GameDataImportModule {}
