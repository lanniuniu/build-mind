import { describe, expect, it, vi } from 'vitest';

import { BuildPlanningService } from './build-planning.service.js';

function createFixture() {
  const analysis = {
    goal: {
      weaponSlot: 'sword',
      style: 'samurai',
      priorities: [
        { effectCode: 'strong_attack_damage', priority: 1 },
        { effectCode: 'close_range_damage', priority: 2 },
      ],
      preferences: {
        preferSetBonuses: true,
        focus: 'offense',
      },
      constraints: {
        requiredEquipmentIds: ['required-1'],
        excludedEquipmentIds: [],
      },
      unresolved: [],
    },
    effectValidation: {
      valid: ['strong_attack_damage', 'close_range_damage'],
      invalid: [],
      unresolved: [],
    },
  };

  const equipments = [
    {
      id: 'required-1',
      name: '必选武器',
    },
    {
      id: 'affix-1',
      name: '词条装备',
    },
    {
      id: 'set-1',
      name: '套装装备',
    },
    {
      id: 'fallback-1',
      name: '补位装备',
    },
  ];

  const candidate = {
    candidateId: 'candidate-1',
    gameVersionId: 'version-1',
    equipments: equipments.map((item, index) => ({
      equipmentId: item.id,
      slot: index === 0 ? 'sword' : 'helmet',
      slotIndex: 1,
    })),
  };

  const pool = {
    gameVersionId: 'version-1',
    itemsBySlot: {
      sword: [equipments[0], equipments[1]],
      helmet: [equipments[2], equipments[3]],
    },
    requiredEquipments: [equipments[0]],
    matchedEffectCodes: ['strong_attack_damage'],
    unmatchedEffectCodes: ['close_range_damage'],
    excludedEquipmentIds: [],
    matchedEffectsByEquipment: [
      {
        equipmentId: 'required-1',
        equipmentName: '必选武器',
        slot: 'sword',
        affixEffectCodes: [],
        availableSetBonusEffectCodes: [],
        availableSetBonuses: [],
      },
      {
        equipmentId: 'affix-1',
        equipmentName: '词条装备',
        slot: 'helmet',
        affixEffectCodes: ['strong_attack_damage'],
        availableSetBonusEffectCodes: [],
        availableSetBonuses: [],
      },
      {
        equipmentId: 'set-1',
        equipmentName: '套装装备',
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
      {
        equipmentId: 'fallback-1',
        equipmentName: '补位装备',
        slot: 'helmet',
        affixEffectCodes: [],
        availableSetBonusEffectCodes: [],
        availableSetBonuses: [],
      },
    ],
  };

  const validation = {
    valid: true,
    totalIssues: 0,
    errorCount: 0,
    warningCount: 0,
    issues: [],
  };

  const calculation = {
    buildId: 'candidate-1',
    gameVersionId: 'version-1',
    effects: {
      strong_attack_damage: {
        flat: 0,
        percentAdd: 0.079,
        percentMultiplier: 1,
        sources: [
          {
            type: 'equipment_set_bonus',
            equipmentSetId: 'set-id',
            equipmentSetName: '测试套装',
            requiredCount: 3,
            name: '三件套奖励',
          },
        ],
      },
    },
    mapping: {
      mappedCount: 1,
      ignoredCount: 0,
      unmappedCount: 0,
      ignored: [],
      unmapped: [],
    },
  };

  const buildGoalService = {
    analyze: vi.fn().mockResolvedValue(analysis),
  };

  const candidateSearchService = {
    search: vi.fn().mockResolvedValue(pool),
  };

  const candidatePlannerService = {
    plan: vi.fn().mockReturnValue(candidate),
  };

  const buildCalculationService = {
    validateAndCalculateCandidate: vi.fn().mockResolvedValue({
      validation,
      calculation,
    }),
  };

  const buildsService = {
    createFromCandidate: vi.fn(),
  };
  const service = new BuildPlanningService(
    buildGoalService as never,
    candidateSearchService as never,
    candidatePlannerService as never,
    buildCalculationService as never,
    buildsService as never,
  );

  return {
    service,
    analysis,
    candidate,
    pool,
    validation,
    calculation,
    buildCalculationService,
  };
}

describe('BuildPlanningService', () => {
  it('应该为用户指定的必选装备生成 required 理由', async () => {
    const { service } = createFixture();

    const result = await service.plan(
      { gameId: 'game-1', versionId: 'version-1' },
      '规划一个输出 Build',
    );

    const equipment = result.explanation.selectedEquipments.find(
      (item) => item.equipmentId === 'required-1',
    );

    expect(equipment?.selectionReasons).toContainEqual(
      expect.objectContaining({
        type: 'required',
      }),
    );
  });

  it('应该为命中目标词条的装备生成 affix_match 理由', async () => {
    const { service } = createFixture();

    const result = await service.plan(
      { gameId: 'game-1', versionId: 'version-1' },
      '规划一个输出 Build',
    );

    const equipment = result.explanation.selectedEquipments.find(
      (item) => item.equipmentId === 'affix-1',
    );

    expect(equipment?.selectionReasons).toContainEqual(
      expect.objectContaining({
        type: 'affix_match',
        effectCodes: ['strong_attack_damage'],
      }),
    );
  });

  it('应该为具有目标套装效果的装备生成 set_bonus_match 理由', async () => {
    const { service } = createFixture();

    const result = await service.plan(
      { gameId: 'game-1', versionId: 'version-1' },
      '规划一个输出 Build',
    );

    const equipment = result.explanation.selectedEquipments.find(
      (item) => item.equipmentId === 'set-1',
    );

    expect(equipment?.selectionReasons).toContainEqual(
      expect.objectContaining({
        type: 'set_bonus_match',
        effectCodes: ['strong_attack_damage'],
      }),
    );
  });

  it('没有命中目标效果的装备应该生成 fallback 理由', async () => {
    const { service } = createFixture();

    const result = await service.plan(
      { gameId: 'game-1', versionId: 'version-1' },
      '规划一个输出 Build',
    );

    const equipment = result.explanation.selectedEquipments.find(
      (item) => item.equipmentId === 'fallback-1',
    );

    expect(equipment?.selectionReasons).toContainEqual(
      expect.objectContaining({
        type: 'fallback',
      }),
    );
  });

  it('实际激活的套装效果应该来自计算结果，而不是候选池', async () => {
    const { service } = createFixture();

    const result = await service.plan(
      { gameId: 'game-1', versionId: 'version-1' },
      '规划一个输出 Build',
    );

    expect(result.explanation.setBonuses.activated).toHaveLength(1);
    expect(result.explanation.setBonuses.activated[0]).toMatchObject({
      effectCode: 'strong_attack_damage',
      requiredCount: 3,
    });
  });

  it('计算结果为空时应该正确返回空计算解释', async () => {
    const { service, buildCalculationService } = createFixture();

    vi.mocked(
      buildCalculationService.validateAndCalculateCandidate,
    ).mockResolvedValue({
      validation: {
        valid: false,
        totalIssues: 1,
        errorCount: 1,
        warningCount: 0,
        issues: [
          {
            code: 'INVALID_CANDIDATE',
            severity: 'error',
            message: '候选装备无效',
            path: 'equipments',
          },
        ],
      },
      calculation: null,
    });

    const result = await service.plan(
      { gameId: 'game-1', versionId: 'version-1' },
      '规划一个输出 Build',
    );

    expect(result.calculation).toBeNull();
    expect(result.explanation.calculation).toBeNull();
    expect(result.explanation.setBonuses.activated).toEqual([]);
    expect(result.explanation.targetEffects.satisfied).toEqual([
      'strong_attack_damage',
    ]);

    expect(result.explanation.targetEffects.unsatisfied).toEqual([
      'close_range_damage',
    ]);
  });
});
