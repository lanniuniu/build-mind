import { describe, expect, it } from 'vitest';

import { BadRequestException } from '@nestjs/common';

import { EquipmentCandidatePlannerService } from './equipment-candidate-planner.service.js';
import type { BuildGoal } from './types/build-goal.types.js';
import type { EquipmentCandidatePool } from './types/equipment-candidate-pool.types.js';

const VERSION_ID = 'version-1';

function createGoal(overrides: Partial<BuildGoal> = {}): BuildGoal {
  return {
    weaponSlot: 'sword',
    style: 'samurai',
    priorities: [],
    preferences: {
      preferSetBonuses: null,
      focus: null,
    },
    constraints: {
      requiredEquipmentIds: [],
      excludedEquipmentIds: [],
    },
    unresolved: [],
    ...overrides,
  };
}

function createEquipment(
  id: string,
  slot: string,
): EquipmentCandidatePool['requiredEquipments'][number] {
  return {
    id,
    name: id,
    slot,
    gameVersionId: VERSION_ID,
    style: 'samurai',
  } as EquipmentCandidatePool['requiredEquipments'][number];
}

function createPool(
  overrides: Partial<EquipmentCandidatePool> = {},
): EquipmentCandidatePool {
  return {
    gameVersionId: VERSION_ID,
    itemsBySlot: {},
    requiredEquipments: [],
    matchedEffectCodes: [],
    unmatchedEffectCodes: [],
    excludedEquipmentIds: [],
    matchedEffectsByEquipment: [],
    ...overrides,
  };
}

describe('EquipmentCandidatePlannerService', () => {
  const service = new EquipmentCandidatePlannerService();

  it('指定武器槽时选择对应武器', () => {
    const candidate = service.plan(
      createGoal({ weaponSlot: 'sword' }),
      createPool({
        itemsBySlot: {
          sword: [createEquipment('sword-1', 'sword')],
          spear: [createEquipment('spear-1', 'spear')],
        },
      }),
    );

    expect(candidate.equipments).toContainEqual({
      equipmentId: 'sword-1',
      slot: 'sword',
      slotIndex: 1,
    });

    expect(candidate.equipments).toHaveLength(1);
  });

  it('未指定武器槽时按预设顺序选择第一件武器', () => {
    const candidate = service.plan(
      createGoal({ weaponSlot: null }),
      createPool({
        itemsBySlot: {
          dual_swords: [createEquipment('dual-1', 'dual_swords')],
          spear: [createEquipment('spear-1', 'spear')],
        },
      }),
    );

    expect(candidate.equipments).toContainEqual({
      equipmentId: 'dual-1',
      slot: 'dual_swords',
      slotIndex: 1,
    });

    expect(candidate.equipments).toHaveLength(1);
  });

  it('选择有候选的防具槽，没有候选的槽位留空', () => {
    const candidate = service.plan(
      createGoal(),
      createPool({
        itemsBySlot: {
          helmet: [createEquipment('helmet-1', 'helmet')],
          chest: [createEquipment('chest-1', 'chest')],
        },
      }),
    );

    expect(candidate.equipments).toHaveLength(2);
    expect(candidate.equipments.map((item) => item.slot)).toEqual([
      'helmet',
      'chest',
    ]);
  });

  it('饰品最多选择两件', () => {
    const candidate = service.plan(
      createGoal(),
      createPool({
        itemsBySlot: {
          accessory: [
            createEquipment('accessory-1', 'accessory'),
            createEquipment('accessory-2', 'accessory'),
            createEquipment('accessory-3', 'accessory'),
          ],
        },
      }),
    );

    expect(
      candidate.equipments.filter((item) => item.slot === 'accessory'),
    ).toEqual([
      {
        equipmentId: 'accessory-1',
        slot: 'accessory',
        slotIndex: 1,
      },
      {
        equipmentId: 'accessory-2',
        slot: 'accessory',
        slotIndex: 2,
      },
    ]);
  });

  it('必选装备优先加入，且不会重复加入', () => {
    const required = createEquipment('helmet-1', 'helmet');

    const candidate = service.plan(
      createGoal(),
      createPool({
        requiredEquipments: [required],
        itemsBySlot: {
          helmet: [required, createEquipment('helmet-2', 'helmet')],
        },
      }),
    );

    expect(
      candidate.equipments.filter((item) => item.slot === 'helmet'),
    ).toHaveLength(1);

    expect(candidate.equipments[0].equipmentId).toBe('helmet-1');
  });

  it('排除装备不会进入候选', () => {
    const candidate = service.plan(
      createGoal(),
      createPool({
        itemsBySlot: {
          sword: [
            createEquipment('sword-excluded', 'sword'),
            createEquipment('sword-1', 'sword'),
          ],
        },
        excludedEquipmentIds: ['sword-excluded'],
      }),
    );

    expect(candidate.equipments).toHaveLength(1);
    expect(candidate.equipments[0].equipmentId).toBe('sword-1');
  });

  it('必选装备与排除列表冲突时返回明确错误', () => {
    expect(() =>
      service.plan(
        createGoal(),
        createPool({
          requiredEquipments: [createEquipment('helmet-1', 'helmet')],
          excludedEquipmentIds: ['helmet-1'],
        }),
      ),
    ).toThrow(BadRequestException);
  });

  it('未指定构筑风格时拒绝规划', () => {
    expect(() =>
      service.plan(createGoal({ style: null }), createPool()),
    ).toThrow(BadRequestException);
  });

  it('返回临时 BuildCandidate，不修改数据库', () => {
    const candidate = service.plan(
      createGoal(),
      createPool({
        itemsBySlot: {
          sword: [createEquipment('sword-1', 'sword')],
        },
      }),
    );

    expect(candidate.candidateId).toBeTruthy();
    expect(candidate.gameVersionId).toBe(VERSION_ID);
    expect(candidate.equipments).toHaveLength(1);
  });

  it('优先选择具有高优先级目标词条的装备', () => {
    const candidate = service.plan(
      createGoal({
        priorities: [
          { effectCode: 'strong_attack_damage', priority: 1 },
          { effectCode: 'close_range_damage', priority: 2 },
        ],
      }),
      createPool({
        itemsBySlot: {
          sword: [
            createEquipment('sword-1', 'sword'),
            createEquipment('sword-2', 'sword'),
          ],
        },
        matchedEffectsByEquipment: [
          {
            equipmentId: 'sword-1',
            equipmentName: 'sword-1',
            slot: 'sword',
            affixEffectCodes: ['close_range_damage'],
            availableSetBonusEffectCodes: [],
            availableSetBonuses: [],
          },
          {
            equipmentId: 'sword-2',
            equipmentName: 'sword-2',
            slot: 'sword',
            affixEffectCodes: ['strong_attack_damage'],
            availableSetBonusEffectCodes: [],
            availableSetBonuses: [],
          },
        ],
      }),
    );

    expect(candidate.equipments[0].equipmentId).toBe('sword-2');
  });

  it('开启套装偏好时优先选择能够激活目标套装效果的装备', () => {
    const setId = 'set-1';

    const helmet2 = {
      ...createEquipment('helmet-2', 'helmet'),
      set: { id: setId },
    } as EquipmentCandidatePool['requiredEquipments'][number];

    const chest = {
      ...createEquipment('chest-set', 'chest'),
      set: { id: setId },
    } as EquipmentCandidatePool['requiredEquipments'][number];

    const gloves = {
      ...createEquipment('gloves-set', 'gloves'),
      set: { id: setId },
    } as EquipmentCandidatePool['requiredEquipments'][number];

    const candidate = service.plan(
      createGoal({
        preferences: {
          preferSetBonuses: true,
          focus: 'offense',
        },
        priorities: [
          {
            effectCode: 'strong_attack_damage',
            priority: 1,
          },
        ],
      }),
      createPool({
        itemsBySlot: {
          helmet: [createEquipment('helmet-1', 'helmet'), helmet2],
          chest: [chest],
          gloves: [gloves],
        },
        matchedEffectsByEquipment: [
          {
            equipmentId: 'helmet-2',
            equipmentName: 'helmet-2',
            slot: 'helmet',
            affixEffectCodes: [],
            availableSetBonusEffectCodes: ['strong_attack_damage'],
            availableSetBonuses: [
              {
                requiredCount: 3,
                effectCode: 'strong_attack_damage',
              },
            ],
          },
        ],
      }),
    );

    expect(candidate.equipments[0].equipmentId).toBe('helmet-2');
  });

  it('候选装备评分相同时保持原始顺序', () => {
    const candidate = service.plan(
      createGoal({
        priorities: [{ effectCode: 'strong_attack_damage', priority: 1 }],
      }),
      createPool({
        itemsBySlot: {
          helmet: [
            createEquipment('helmet-1', 'helmet'),
            createEquipment('helmet-2', 'helmet'),
          ],
        },
        matchedEffectsByEquipment: [
          {
            equipmentId: 'helmet-1',
            equipmentName: 'helmet-1',
            slot: 'helmet',
            affixEffectCodes: ['strong_attack_damage'],
            availableSetBonusEffectCodes: [],
            availableSetBonuses: [],
          },
          {
            equipmentId: 'helmet-2',
            equipmentName: 'helmet-2',
            slot: 'helmet',
            affixEffectCodes: ['strong_attack_damage'],
            availableSetBonusEffectCodes: [],
            availableSetBonuses: [],
          },
        ],
      }),
    );

    expect(candidate.equipments[0].equipmentId).toBe('helmet-1');
  });
});
