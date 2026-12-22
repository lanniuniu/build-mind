import { describe, it, expect, vi, beforeEach } from 'vitest';
import { InternalServerErrorException } from '@nestjs/common';

import { BuildCalculationService } from './build-calculation.service.js';
import type { BuildDataAdapter } from './adapters/build-data.adapter.js';
import type { EngineClientService } from '../engine/engine-client.service.js';
import type { BuildCandidate } from './types/build-candidate.types.js';
import { BuildValidatorService } from './build-validator.service.js';

describe('BuildCalculationService', () => {
  const adapter = {
    adapt: vi.fn(),
    adaptCandidate: vi.fn(),
  };

  const engine = {
    calculate: vi.fn(),
  };

  const validator = {
    validateCandidate: vi.fn(),
  };

  let service: BuildCalculationService;

  const candidate: BuildCandidate = {
    candidateId: 'candidate-test-001',
    gameVersionId: 'cmxid13ei0000efmxqlhd70q2',
    equipments: [
      {
        equipmentId: 'cmxr5nvnj0003z9mx4a4xfx8q',
        slot: 'sword',
        slotIndex: 1,
      },
    ],
  };

  beforeEach(() => {
    vi.clearAllMocks();

    service = new BuildCalculationService(
      adapter as unknown as BuildDataAdapter,
      engine as unknown as EngineClientService,
      validator as unknown as BuildValidatorService,
    );
  });

  it('validateAndCalculateCandidate：校验通过后执行计算', async () => {
    validator.validateCandidate.mockResolvedValue({
      valid: true,
      totalIssues: 0,
      errorCount: 0,
      warningCount: 0,
      issues: [],
    });

    adapter.adaptCandidate.mockResolvedValue({
      buildId: candidate.candidateId,
      gameVersionId: candidate.gameVersionId,
      baseStats: {},
      modifiers: [],
      ignored: [],
      unmapped: [],
    });

    engine.calculate.mockResolvedValue({
      buildId: candidate.candidateId,
      gameVersionId: candidate.gameVersionId,
      effects: {},
    });

    const result = await service.validateAndCalculateCandidate(candidate);

    expect(validator.validateCandidate).toHaveBeenCalledWith(candidate);
    expect(adapter.adaptCandidate).toHaveBeenCalledWith(candidate);
    expect(engine.calculate).toHaveBeenCalled();

    expect(result.validation.valid).toBe(true);
    expect(result.calculation).not.toBeNull();
  });

  it('validateAndCalculateCandidate：校验失败时不执行计算', async () => {
    validator.validateCandidate.mockResolvedValue({
      valid: false,
      totalIssues: 1,
      errorCount: 1,
      warningCount: 0,
      issues: [
        {
          code: 'DUPLICATE_EQUIPMENT',
          severity: 'error',
          message: '装备被重复配置',
          path: 'equipments.test',
        },
      ],
    });

    const result = await service.validateAndCalculateCandidate(candidate);

    expect(result.validation.valid).toBe(false);
    expect(result.calculation).toBeNull();

    expect(adapter.adaptCandidate).not.toHaveBeenCalled();
    expect(engine.calculate).not.toHaveBeenCalled();
  });

  it('validateAndCalculateCandidate：存在 warning 但没有 error 时仍执行计算', async () => {
    validator.validateCandidate.mockResolvedValue({
      valid: true,
      totalIssues: 1,
      errorCount: 0,
      warningCount: 1,
      issues: [
        {
          code: 'SET_BONUS_NOT_ACTIVATED',
          severity: 'warning',
          message: '套装效果尚未激活',
          path: 'equipments.sets.test',
        },
      ],
    });

    adapter.adaptCandidate.mockResolvedValue({
      buildId: candidate.candidateId,
      gameVersionId: candidate.gameVersionId,
      baseStats: {},
      modifiers: [],
      ignored: [],
      unmapped: [],
    });

    engine.calculate.mockResolvedValue({
      buildId: candidate.candidateId,
      gameVersionId: candidate.gameVersionId,
      effects: {},
    });

    const result = await service.validateAndCalculateCandidate(candidate);

    expect(result.validation.warningCount).toBe(1);
    expect(result.calculation).not.toBeNull();
    expect(engine.calculate).toHaveBeenCalled();
  });

  it('calculateCandidate：适配候选方案并调用计算引擎', async () => {
    const adaptedData = {
      buildId: candidate.candidateId,
      gameVersionId: candidate.gameVersionId,
      baseStats: {},
      modifiers: [
        {
          stat: 'attack',
          operation: 'flat' as const,
          value: 100,
          source: {
            type: 'equipment_stat' as const,
            equipmentId: 'cmxr5nvnj0003z9mx4a4xfx8q',
            equipmentName: '木刀',
            name: '攻击力',
          },
        },
      ],
      ignored: [],
      unmapped: [],
    };

    const engineResult = {
      buildId: candidate.candidateId,
      gameVersionId: candidate.gameVersionId,
      effects: {
        attack: {
          flat: 100,
          percentAdd: 0,
          percentMultiplier: 0,
          sources: adaptedData.modifiers.map((item) => item.source),
        },
      },
    };

    adapter.adaptCandidate.mockResolvedValue(adaptedData);
    engine.calculate.mockResolvedValue(engineResult);

    const result = await service.calculateCandidate(candidate);

    expect(adapter.adaptCandidate).toHaveBeenCalledWith(candidate);

    expect(engine.calculate).toHaveBeenCalledWith({
      buildId: candidate.candidateId,
      gameVersionId: candidate.gameVersionId,
      baseStats: {},
      modifiers: adaptedData.modifiers,
    });

    expect(result.effects).toEqual(engineResult.effects);
    expect(result.mapping).toEqual({
      mappedCount: 1,
      ignoredCount: 0,
      unmappedCount: 0,
      ignored: [],
      unmapped: [],
    });
  });

  it('calculateCandidate：正确返回 ignored 和 unmapped 诊断信息', async () => {
    const ignored = [
      {
        source: 'equipment_affix:木刀',
        name: '测试忽略效果',
        value: '3%',
        code: 'gold_earned',
        reason: 'IGNORED_EFFECT',
      },
    ];

    const unmapped = [
      {
        source: 'equipment_stat:木刀',
        name: '测试未映射效果',
        value: '10',
        code: 'unknown_effect',
        reason: 'UNSUPPORTED_EFFECT_CODE',
      },
    ];

    adapter.adaptCandidate.mockResolvedValue({
      buildId: candidate.candidateId,
      gameVersionId: candidate.gameVersionId,
      baseStats: {},
      modifiers: [],
      ignored,
      unmapped,
    });

    engine.calculate.mockResolvedValue({
      buildId: candidate.candidateId,
      gameVersionId: candidate.gameVersionId,
      effects: {},
    });

    const result = await service.calculateCandidate(candidate);

    expect(result.mapping).toEqual({
      mappedCount: 0,
      ignoredCount: 1,
      unmappedCount: 1,
      ignored,
      unmapped,
    });
  });

  it('calculateCandidate：Engine 返回错误的候选标识时抛出异常', async () => {
    adapter.adaptCandidate.mockResolvedValue({
      buildId: candidate.candidateId,
      gameVersionId: candidate.gameVersionId,
      baseStats: {},
      modifiers: [],
      ignored: [],
      unmapped: [],
    });

    engine.calculate.mockResolvedValue({
      buildId: 'wrong-candidate-id',
      gameVersionId: candidate.gameVersionId,
      effects: {},
    });

    await expect(service.calculateCandidate(candidate)).rejects.toThrow(
      InternalServerErrorException,
    );
  });

  it('calculateCandidate：Engine 返回错误的游戏版本时抛出异常', async () => {
    adapter.adaptCandidate.mockResolvedValue({
      buildId: candidate.candidateId,
      gameVersionId: candidate.gameVersionId,
      baseStats: {},
      modifiers: [],
      ignored: [],
      unmapped: [],
    });

    engine.calculate.mockResolvedValue({
      buildId: candidate.candidateId,
      gameVersionId: 'wrong-version-id',
      effects: {},
    });

    await expect(service.calculateCandidate(candidate)).rejects.toThrow(
      InternalServerErrorException,
    );
  });

  it('calculateCandidate：适配失败时不调用计算引擎', async () => {
    adapter.adaptCandidate.mockRejectedValue(new Error('候选方案适配失败'));

    await expect(service.calculateCandidate(candidate)).rejects.toThrow(
      '候选方案适配失败',
    );

    expect(engine.calculate).not.toHaveBeenCalled();
  });
});
