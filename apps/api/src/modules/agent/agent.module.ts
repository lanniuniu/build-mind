import { Module } from '@nestjs/common';

import { EquipmentModule } from '@/src/modules/equipment/equipment.module.js';
import { EquipmentSetsModule } from '@/src/modules/equipment-sets/equipment-sets.module.js';

import { AgentToolsService } from './tools/agent-tools.service.js';

@Module({
  imports: [EquipmentModule, EquipmentSetsModule],
  providers: [AgentToolsService],
  exports: [AgentToolsService],
})
export class AgentModule {}
