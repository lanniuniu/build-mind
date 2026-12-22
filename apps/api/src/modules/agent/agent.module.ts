import { Module } from '@nestjs/common';

import { EquipmentModule } from '@/src/modules/equipment/equipment.module.js';
import { EquipmentSetsModule } from '@/src/modules/equipment-sets/equipment-sets.module.js';
import { AiModule } from '@/src/modules/ai/ai.module.js';

import { AgentController } from './agent.controller.js';
import { AgentService } from './agent.service.js';
import { AgentToolsService } from './tools/agent-tools.service.js';
import { BuildGoalParserService } from './parsers/build-goal-parser.service.js';

@Module({
  imports: [EquipmentModule, EquipmentSetsModule, AiModule],
  controllers: [AgentController],
  providers: [AgentService, AgentToolsService, BuildGoalParserService],
  exports: [AgentService, AgentToolsService, BuildGoalParserService],
})
export class AgentModule {}
