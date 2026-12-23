import { Injectable } from '@nestjs/common';

import { BuildCalculationService } from '@/src/modules/builds/build-calculation.service.js';

import type { AgentToolContext } from './tools/types/agent-tool-context.js';
import { BuildGoalService } from './build-goal.service.js';
import { EquipmentCandidateSearchService } from './equipment-candidate-search.service.js';
import { EquipmentCandidatePlannerService } from './equipment-candidate-planner.service.js';

@Injectable()
export class BuildPlanningService {
  constructor(
    private readonly buildGoalService: BuildGoalService,
    private readonly candidateSearchService: EquipmentCandidateSearchService,
    private readonly candidatePlannerService: EquipmentCandidatePlannerService,
    private readonly buildCalculationService: BuildCalculationService,
  ) {}

  async plan(context: AgentToolContext, message: string) {
    // 1. 解析用户构筑目标，并校验目标效果代码。
    const analysis = await this.buildGoalService.analyze(
      context.gameId,
      context.versionId,
      message,
    );

    // 2. 根据目标搜索装备候选池。
    const pool = await this.candidateSearchService.search(
      context.gameId,
      context.versionId,
      analysis,
    );

    // 3. 从候选池组合临时 BuildCandidate。
    const candidate = this.candidatePlannerService.plan(analysis.goal, pool);

    // 4. 校验候选，并在校验通过时调用计算引擎。
    const result =
      await this.buildCalculationService.validateAndCalculateCandidate(
        candidate,
      );

    // 5. 返回规划结果，不创建正式 Build。
    return {
      analysis,
      candidate,
      search: {
        matchedEffectCodes: pool.matchedEffectCodes,
        unmatchedEffectCodes: pool.unmatchedEffectCodes,
        availableCounts: Object.fromEntries(
          Object.entries(pool.itemsBySlot).map(([slot, items]) => [
            slot,
            items.length,
          ]),
        ),
      },
      validation: result.validation,
      calculation: result.calculation,
    };
  }
}
