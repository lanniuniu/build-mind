import { Injectable } from '@nestjs/common';

import { BuildCalculationService } from '@/src/modules/builds/build-calculation.service.js';

import type { AgentToolContext } from './tools/types/agent-tool-context.js';
import { BuildGoalService } from './build-goal.service.js';
import { EquipmentCandidateSearchService } from './equipment-candidate-search.service.js';
import { EquipmentCandidatePlannerService } from './equipment-candidate-planner.service.js';
import { BuildsService } from '../builds/builds.service.js';
import { SaveBuildCandidateDto } from './dto/save-build-candidate.dto.js';

@Injectable()
export class BuildPlanningService {
  constructor(
    private readonly buildGoalService: BuildGoalService,
    private readonly candidateSearchService: EquipmentCandidateSearchService,
    private readonly candidatePlannerService: EquipmentCandidatePlannerService,
    private readonly buildCalculationService: BuildCalculationService,
    private readonly buildsService: BuildsService,
  ) {}

  async saveCandidate(
    context: { gameId: string; versionId: string },
    dto: SaveBuildCandidateDto,
  ) {
    return this.buildsService.createFromCandidate(
      context.gameId,
      context.versionId,
      {
        name: dto.name,
        description: dto.description,
        candidate: dto.candidate,
      },
    );
  }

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

    // 5. 整理最终候选装备及其效果命中信息
    const allPoolEquipments = [
      ...Object.values(pool.itemsBySlot).flat(),
      ...pool.requiredEquipments,
    ];

    const equipmentById = new Map(
      allPoolEquipments.map((item) => [item.id, item]),
    );

    const matchedEffectsByEquipment = new Map(
      pool.matchedEffectsByEquipment.map((item) => [item.equipmentId, item]),
    );

    // 用户明确指定的必选装备
    const requiredEquipmentIds = new Set(
      analysis.goal.constraints.requiredEquipmentIds,
    );

    const requestedEffectCodes = analysis.goal.priorities.map(
      (item) => item.effectCode,
    );
    const selectedEquipments = candidate.equipments.map((item) => {
      const equipment = equipmentById.get(item.equipmentId);
      const matched = matchedEffectsByEquipment.get(item.equipmentId);

      const isRequired = requiredEquipmentIds.has(item.equipmentId);

      const affixEffectCodes = matched?.affixEffectCodes ?? [];
      const availableSetBonusEffectCodes =
        matched?.availableSetBonusEffectCodes ?? [];

      const reasons: {
        type: 'required' | 'affix_match' | 'set_bonus_match' | 'fallback';
        description: string;
        effectCodes?: string[];
      }[] = [];

      if (isRequired) {
        reasons.push({
          type: 'required',
          description: '用户指定的必选装备',
        });
      }

      const matchedAffixCodes = affixEffectCodes.filter((code) =>
        requestedEffectCodes.includes(code),
      );

      if (matchedAffixCodes.length > 0) {
        reasons.push({
          type: 'affix_match',
          description: '装备自身词条命中用户目标效果',
          effectCodes: matchedAffixCodes,
        });
      }

      const matchedSetCodes = availableSetBonusEffectCodes.filter((code) =>
        requestedEffectCodes.includes(code),
      );

      if (matchedSetCodes.length > 0) {
        reasons.push({
          type: 'set_bonus_match',
          description: '所属套装包含用户目标效果',
          effectCodes: matchedSetCodes,
        });
      }

      if (reasons.length === 0) {
        reasons.push({
          type: 'fallback',
          description: '未命中当前目标效果，作为该槽位的候选装备补位',
        });
      }

      return {
        equipmentId: item.equipmentId,
        name: equipment?.name ?? '未知装备',
        slot: item.slot,
        slotIndex: item.slotIndex,

        selectionReasons: reasons,

        affixEffectCodes,
        availableSetBonusEffectCodes,
      };
    });

    // 6. 提取最终构筑实际激活的套装效果
    const activatedSetBonuses = result.calculation
      ? Object.entries(result.calculation.effects).flatMap(
          ([effectCode, effect]) =>
            effect.sources
              .filter((source) => source.type === 'equipment_set_bonus')
              .map((source) => ({
                effectCode,
                ...source,
              })),
        )
      : [];

    // 7. 统计最终构筑实际命中的用户目标效果
    const selectedAffixEffectCodes = new Set(
      selectedEquipments.flatMap((item) => item.affixEffectCodes),
    );

    const activatedSetEffectCodes = new Set(
      activatedSetBonuses.map((item) => item.effectCode),
    );

    const satisfiedEffectCodes = requestedEffectCodes.filter(
      (code) =>
        selectedAffixEffectCodes.has(code) || activatedSetEffectCodes.has(code),
    );

    const unsatisfiedEffectCodes = requestedEffectCodes.filter(
      (code) => !satisfiedEffectCodes.includes(code),
    );

    // 8. 提取未激活的套装档位
    const inactiveSetBonuses = result.validation.issues.filter(
      (issue) => issue.code === 'SET_BONUS_NOT_ACTIVATED',
    );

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

      explanation: {
        selectedEquipments,

        targetEffects: {
          requested: analysis.goal.priorities,
          candidatePoolMatched: pool.matchedEffectCodes,
          candidatePoolUnmatched: pool.unmatchedEffectCodes,
          satisfied: satisfiedEffectCodes,
          unsatisfied: unsatisfiedEffectCodes,
        },

        setBonuses: {
          activated: activatedSetBonuses,
          inactive: inactiveSetBonuses,
        },

        calculation: result.calculation
          ? {
              effects: result.calculation.effects,
              ignored: result.calculation.mapping.ignored,
              unmapped: result.calculation.mapping.unmapped,
            }
          : null,
      },
    };
  }
}
