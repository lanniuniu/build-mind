import { Module } from '@nestjs/common';

import { EquipmentSetsController } from './equipment-sets.controller.js';
import { EquipmentSetsService } from './equipment-sets.service.js';

@Module({
  controllers: [EquipmentSetsController],
  providers: [EquipmentSetsService],
  exports: [EquipmentSetsService],
})
export class EquipmentSetsModule {}
