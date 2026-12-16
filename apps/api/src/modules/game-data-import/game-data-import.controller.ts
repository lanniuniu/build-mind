import { Body, Controller, Param, Post } from '@nestjs/common';

import { GameDataImportService } from './game-data-import.service.js';
import { ImportEquipmentDto } from './dto/import-equipment.dto.js';

@Controller()
export class GameDataImportController {
  constructor(private readonly gameDataImportService: GameDataImportService) {}

  /**
   * 预览装备及套装导入
   * 不会写入数据库
   */
  @Post('games/:gameId/versions/:versionId/imports/equipment/preview')
  previewEquipmentImport(
    @Param('gameId') gameId: string,
    @Param('versionId') versionId: string,
    @Body() dto: ImportEquipmentDto,
  ) {
    return this.gameDataImportService.previewEquipmentImport(
      gameId,
      versionId,
      dto,
    );
  }

  /**
   * 正式导入装备及套装
   */
  @Post('games/:gameId/versions/:versionId/imports/equipment')
  importEquipment(
    @Param('gameId') gameId: string,
    @Param('versionId') versionId: string,
    @Body() dto: ImportEquipmentDto,
  ) {
    return this.gameDataImportService.importEquipment(gameId, versionId, dto);
  }
}
