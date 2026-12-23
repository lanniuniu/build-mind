import { Module } from '@nestjs/common';

import { EquipmentModule } from '@/src/modules/equipment/equipment.module.js';
import { EquipmentSetsModule } from '@/src/modules/equipment-sets/equipment-sets.module.js';
import { AiModule } from '@/src/modules/ai/ai.module.js';

import { AgentController } from './agent.controller.js';
import { AgentService } from './agent.service.js';
import { AgentToolsService } from './tools/agent-tools.service.js';
import { BuildGoalParserService } from './parsers/build-goal-parser.service.js';
import { EffectDefinitionsModule } from '../effect-definitions/effect-definitions.module.js';
import { BuildGoalValidatorService } from './validators/build-goal-validator.service.js';
import { BuildGoalService } from './build-goal.service.js';
import { EquipmentCandidateSearchService } from './equipment-candidate-search.service.js';
import { EquipmentCandidatePlannerService } from './equipment-candidate-planner.service.js';
import { BuildsModule } from '../builds/builds.module.js';
import { BuildPlanningService } from './build-planning.service.js';

@Module({
  imports: [
    EquipmentModule,
    EquipmentSetsModule,
    AiModule,
    EffectDefinitionsModule,
    BuildsModule,
  ],
  controllers: [AgentController],
  providers: [
    AgentService,
    AgentToolsService,
    BuildGoalParserService,
    BuildGoalValidatorService,
    BuildGoalService,
    EquipmentCandidateSearchService,
    EquipmentCandidatePlannerService,
    BuildPlanningService,
  ],
  exports: [
    AgentService,
    AgentToolsService,
    BuildGoalParserService,
    BuildGoalValidatorService,
    BuildGoalService,
    EquipmentCandidateSearchService,
    EquipmentCandidatePlannerService,
    BuildPlanningService,
  ],
})
export class AgentModule {}
