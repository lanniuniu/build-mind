import { BadRequestException, Injectable } from '@nestjs/common';

import { EquipmentService } from '@/src/modules/equipment/equipment.service.js';
import { EffectDefinitionsService } from '@/src/modules/effect-definitions/effect-definitions.service.js';

import type { BuildGoalService } from './build-goal.service.js';
import type { EquipmentCandidatePool } from './types/equipment-candidate-pool.types.js';

const WEAPON_SLOTS = ['sword', 'dual_swords', 'spear'] as const;

const ARMOR_SLOTS = [
  'helmet',
  'chest',
  'gloves',
  'legs',
  'boots',
  'accessory',
] as const;

@Injectable()
export class EquipmentCandidateSearchService {
  constructor(
    private readonly equipmentService: EquipmentService,
    private readonly effectDefinitionsService: EffectDefinitionsService,
  ) {}

  async search(
    gameId: string,
    gameVersionId: string,
    analysis: Awaited<ReturnType<BuildGoalService['analyze']>>,
  ): Promise<EquipmentCandidatePool> {
    const { goal, effectValidation } = analysis;

    if (!goal.style) {
      throw new BadRequestException({
        code: 'BUILD_STYLE_REQUIRED',
        message: '请先指定构筑风格：Samurai 或 Ninja',
      });
    }

    // 1. 只使用已经验证有效的效果代码
    const validEffectCodes = [...new Set(effectValidation.valid)];

    // 2. 获取当前版本对应的效果定义 ID
    const definitions = await this.effectDefinitionsService.findByCodes(
      gameId,
      gameVersionId,
      validEffectCodes,
    );

    const effectIds = new Set(definitions.map((item) => item.id));

    // 3. 确定需要搜索的装备槽位
    const weaponSlots = goal.weaponSlot ? [goal.weaponSlot] : [...WEAPON_SLOTS];

    const slots = [...weaponSlots, ...ARMOR_SLOTS];

    // 4. 按槽位并行搜索，自动处理分页
    const results = await Promise.all(
      slots.map(async (slot) => ({
        slot,
        items: await this.findAllBySlot(
          gameId,
          gameVersionId,
          slot,
          slot === 'accessory' ? undefined : goal.style!,
        ),
      })),
    );

    const excludedIds = new Set(goal.constraints.excludedEquipmentIds);

    const itemsBySlot: Record<string, (typeof results)[number]['items']> = {};

    for (const result of results) {
      itemsBySlot[result.slot] = result.items.filter((item) => {
        if (excludedIds.has(item.id)) {
          return false;
        }

        // 饰品允许当前风格装备和通用装备
        if (result.slot === 'accessory') {
          return item.style === goal.style || item.style === null;
        }

        // 武器和防具必须属于当前风格
        return item.style === goal.style;
      });
    }

    // 5. 搜集所有候选装备
    const allEquipments = Object.values(itemsBySlot).flat();

    // // 6. 检查装备词条和套装效果
    // const matchedIds = new Set<string>();

    // for (const equipment of allEquipments) {
    //   const hasMatchingAffix = equipment.affixes.some(
    //     (affix) =>
    //       affix.effectDefinitionId && effectIds.has(affix.effectDefinitionId),
    //   );

    //   const hasMatchingSetBonus = equipment.set?.bonuses.some(
    //     (bonus) =>
    //       bonus.effectDefinitionId && effectIds.has(bonus.effectDefinitionId),
    //   );

    //   if (hasMatchingAffix || hasMatchingSetBonus) {
    //     matchedIds.add(equipment.id);
    //   }
    // }

    // 7. 获取必选装备
    const requiredEquipments = await Promise.all(
      goal.constraints.requiredEquipmentIds.map((id) =>
        this.equipmentService.findOne(gameId, gameVersionId, id),
      ),
    );

    const invalidRequiredEquipments = requiredEquipments.filter((item) => {
      if (item.slot === 'accessory') {
        return item.style !== null && item.style !== goal.style;
      }

      return item.style !== goal.style;
    });

    if (invalidRequiredEquipments.length > 0) {
      throw new BadRequestException({
        code: 'REQUIRED_EQUIPMENT_STYLE_MISMATCH',
        message: '必选装备与当前构筑风格不匹配',
        equipmentIds: invalidRequiredEquipments.map((item) => item.id),
      });
    }

    // 必选装备不能同时被排除
    const conflictingRequiredIds = requiredEquipments
      .filter((item) => excludedIds.has(item.id))
      .map((item) => item.id);

    if (conflictingRequiredIds.length > 0) {
      throw new BadRequestException({
        code: 'REQUIRED_EQUIPMENT_EXCLUDED',
        message: '必选装备不能同时出现在排除列表中',
        equipmentIds: conflictingRequiredIds,
      });
    }

    // 8. 建立 EffectDefinition ID -> code 映射
    const effectCodeById = new Map(
      definitions.map((item) => [item.id, item.code]),
    );

    // 9. 记录每件候选装备命中的效果
    const equipmentsToExplain = [
      ...new Map(
        [...allEquipments, ...requiredEquipments].map((item) => [
          item.id,
          item,
        ]),
      ).values(),
    ];
    const matchedEffectsByEquipment = equipmentsToExplain
      .map((equipment) => {
        const affixEffectCodes = [
          ...new Set(
            equipment.affixes
              .map((affix) =>
                affix.effectDefinitionId
                  ? effectCodeById.get(affix.effectDefinitionId)
                  : undefined,
              )
              .filter((code): code is string => Boolean(code)),
          ),
        ];

        const availableSetBonuses = (equipment.set?.bonuses ?? [])
          .map((bonus) => {
            const effectCode = bonus.effectDefinitionId
              ? effectCodeById.get(bonus.effectDefinitionId)
              : undefined;

            if (!effectCode) {
              return null;
            }

            return {
              requiredCount: bonus.requiredCount,
              effectCode,
            };
          })
          .filter(
            (
              bonus,
            ): bonus is {
              requiredCount: number;
              effectCode: string;
            } => bonus !== null,
          );

        const availableSetBonusEffectCodes = [
          ...new Set(availableSetBonuses.map((bonus) => bonus.effectCode)),
        ];

        return {
          equipmentId: equipment.id,
          equipmentName: equipment.name,
          slot: equipment.slot,
          affixEffectCodes,
          availableSetBonusEffectCodes,
          availableSetBonuses,
        };
      })
      .filter(
        (item) =>
          item.affixEffectCodes.length > 0 ||
          item.availableSetBonusEffectCodes.length > 0,
      );

    // 10. 统计整个候选池能找到的目标效果
    const matchedEffectCodes = [
      ...new Set(
        matchedEffectsByEquipment.flatMap((item) => [
          ...item.affixEffectCodes,
          ...item.availableSetBonusEffectCodes,
        ]),
      ),
    ];

    const unmatchedEffectCodes = validEffectCodes.filter(
      (code) => !matchedEffectCodes.includes(code),
    );

    return {
      gameVersionId,
      itemsBySlot,
      requiredEquipments,
      matchedEffectCodes,
      unmatchedEffectCodes,
      matchedEffectsByEquipment,
      excludedEquipmentIds: [...excludedIds],
    };
  }

  private async findAllBySlot(
    gameId: string,
    gameVersionId: string,
    slot: string,
    style?: string,
  ) {
    const pageSize = 100;
    const items: Awaited<ReturnType<EquipmentService['findAll']>>['items'] = [];

    let page = 1;
    let totalPages = 1;

    do {
      const result = await this.equipmentService.findAll(
        gameId,
        gameVersionId,
        {
          slot: slot as never,
          style: style as never,
          page,
          pageSize,
        },
      );

      items.push(...result.items);
      totalPages = result.pagination.totalPages;
      page++;
    } while (page <= totalPages);

    return items;
  }
}
