import { randomUUID } from 'node:crypto';
import { BadRequestException, Injectable } from '@nestjs/common';

import type { BuildCandidate } from '@/src/modules/builds/types/build-candidate.types.js';
import type { BuildGoal } from './types/build-goal.types.js';
import type { EquipmentCandidatePool } from './types/equipment-candidate-pool.types.js';

const WEAPON_SLOTS = ['sword', 'dual_swords', 'spear'] as const;

const ARMOR_SLOTS = ['helmet', 'chest', 'gloves', 'legs', 'boots'] as const;

@Injectable()
export class EquipmentCandidatePlannerService {
  /**
   * 按目标效果和可实现的套装奖励对候选装备排序。
   * 分数相同时保留原始候选顺序。
   */
  private rankCandidates(
    goal: BuildGoal,
    pool: EquipmentCandidatePool,
    candidates: EquipmentCandidatePool['itemsBySlot'][string],
  ) {
    const effectsByEquipment = new Map(
      pool.matchedEffectsByEquipment.map((item) => [item.equipmentId, item]),
    );

    // 统计每个套装在当前候选池中可用的装备数量。
    const setEquipmentCounts = new Map<string, number>();

    const allEquipments = [
      ...pool.requiredEquipments,
      ...Object.values(pool.itemsBySlot).flat(),
    ];

    const uniqueEquipments = [
      ...new Map(allEquipments.map((item) => [item.id, item])).values(),
    ];

    for (const equipment of uniqueEquipments) {
      const setId = equipment.set?.id;

      if (!setId) {
        continue;
      }

      setEquipmentCounts.set(setId, (setEquipmentCounts.get(setId) ?? 0) + 1);
    }

    const getScore = (equipment: (typeof candidates)[number]) => {
      const matched = effectsByEquipment.get(equipment.id);

      if (!matched) {
        return 0;
      }

      const affixCodes = new Set(matched.affixEffectCodes);

      const setId = equipment.set?.id;
      const availableSetCount = setId
        ? (setEquipmentCounts.get(setId) ?? 0)
        : 0;

      return goal.priorities.reduce((score, priority) => {
        const weight = 11 - priority.priority;

        // 装备自身词条：直接按优先级加分。
        if (affixCodes.has(priority.effectCode)) {
          return score + weight;
        }

        // 未启用套装偏好时，不考虑套装奖励。
        if (goal.preferences.preferSetBonuses !== true || !setId) {
          return score;
        }

        // 只对当前套装中能够达到门槛的目标奖励加分。
        const matchingBonus = matched.availableSetBonuses.find(
          (bonus) =>
            bonus.effectCode === priority.effectCode &&
            availableSetCount >= bonus.requiredCount,
        );

        if (!matchingBonus) {
          return score;
        }

        // 奖励权重由达到门槛所需的装备数量均摊。
        return score + weight / matchingBonus.requiredCount;
      }, 0);
    };

    return candidates
      .map((equipment, index) => ({
        equipment,
        index,
        score: getScore(equipment),
      }))
      .sort((a, b) => b.score - a.score || a.index - b.index)
      .map((item) => item.equipment);
  }

  plan(goal: BuildGoal, pool: EquipmentCandidatePool): BuildCandidate {
    if (!goal.style) {
      throw new BadRequestException({
        code: 'BUILD_STYLE_REQUIRED',
        message: '构筑必须指定 Samurai 或 Ninja 风格',
      });
    }

    const excludedIds = new Set(pool.excludedEquipmentIds);
    const selectedIds = new Set<string>();
    const slotCounts = new Map<string, number>();

    const equipments: BuildCandidate['equipments'] = [];

    const append = (
      equipment: EquipmentCandidatePool['requiredEquipments'][number],
      required = false,
    ) => {
      if (selectedIds.has(equipment.id)) {
        return;
      }

      if (excludedIds.has(equipment.id)) {
        if (required) {
          throw new BadRequestException({
            code: 'REQUIRED_EQUIPMENT_EXCLUDED',
            message: '必选装备不能同时出现在排除列表中',
            equipmentIds: [equipment.id],
          });
        }

        return;
      }

      if (equipment.gameVersionId !== pool.gameVersionId) {
        throw new BadRequestException({
          code: 'EQUIPMENT_VERSION_MISMATCH',
          message: `装备 ${equipment.name} 不属于当前游戏版本`,
          equipmentIds: [equipment.id],
        });
      }

      const currentCount = slotCounts.get(equipment.slot) ?? 0;

      // 当前 Build 装备配置允许每个槽位使用 1、2 两个位置。
      if (currentCount >= 2) {
        if (required) {
          throw new BadRequestException({
            code: 'REQUIRED_EQUIPMENT_SLOT_LIMIT',
            message: `必选装备在槽位 ${equipment.slot} 中超过两个`,
            slot: equipment.slot,
          });
        }

        return;
      }

      equipments.push({
        equipmentId: equipment.id,
        slot: equipment.slot,
        slotIndex: (currentCount + 1) as 1 | 2,
      });

      selectedIds.add(equipment.id);
      slotCounts.set(equipment.slot, currentCount + 1);
    };

    // 1. 先加入所有必选装备。
    for (const equipment of pool.requiredEquipments) {
      append(equipment, true);
    }

    // 2. 选择武器。
    const hasRequiredWeapon = equipments.some((item) =>
      WEAPON_SLOTS.includes(item.slot as (typeof WEAPON_SLOTS)[number]),
    );

    if (!hasRequiredWeapon) {
      const weaponSlots = goal.weaponSlot
        ? [goal.weaponSlot]
        : [...WEAPON_SLOTS];

      for (const slot of weaponSlots) {
        const candidate = this.rankCandidates(
          goal,
          pool,
          pool.itemsBySlot[slot] ?? [],
        ).find(
          (item) => !selectedIds.has(item.id) && !excludedIds.has(item.id),
        );

        if (candidate) {
          append(candidate);
          break;
        }
      }
    }

    // 3. 每个防具槽选择一件；没有候选时允许留空。
    for (const slot of ARMOR_SLOTS) {
      if ((slotCounts.get(slot) ?? 0) > 0) {
        continue;
      }

      const candidate = this.rankCandidates(
        goal,
        pool,
        pool.itemsBySlot[slot] ?? [],
      ).find((item) => !selectedIds.has(item.id) && !excludedIds.has(item.id));

      if (candidate) {
        append(candidate);
      }
    }

    // 4. 饰品最多选择两件。
    const accessoryCount = slotCounts.get('accessory') ?? 0;
    const accessoryCandidates = this.rankCandidates(
      goal,
      pool,
      pool.itemsBySlot.accessory ?? [],
    );

    for (const candidate of accessoryCandidates) {
      if ((slotCounts.get('accessory') ?? 0) >= 2) {
        break;
      }

      if (selectedIds.has(candidate.id) || excludedIds.has(candidate.id)) {
        continue;
      }

      append(candidate);
    }

    return {
      candidateId: randomUUID(),
      gameVersionId: pool.gameVersionId,
      equipments,
    };
  }
}
