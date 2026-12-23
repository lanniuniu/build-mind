import { describe, it, expect, vi, beforeEach } from 'vitest';

import { BuildGoalService } from './build-goal.service.js';

describe('BuildGoalService', () => {
  const parse = vi.fn();
  const validate = vi.fn();

  let service: BuildGoalService;

  beforeEach(() => {
    vi.clearAllMocks();

    service = new BuildGoalService({ parse } as never, { validate } as never);
  });

  it('先解析目标，再校验效果代码', async () => {
    const goal = {
      weaponSlot: 'sword',
      style: 'samurai',
      priorities: [
        {
          effectCode: 'strong_attack_damage',
          priority: 1,
        },
      ],
      preferences: {
        preferSetBonuses: true,
        focus: 'offense',
      },
      constraints: {
        requiredEquipmentIds: [],
        excludedEquipmentIds: [],
      },
      unresolved: [],
    };

    const validationResult = {
      goal,
      effectValidation: {
        valid: ['strong_attack_damage'],
        invalid: [],
        unresolved: [],
      },
    };

    parse.mockResolvedValue(goal);
    validate.mockResolvedValue(validationResult);

    const result = await service.analyze(
      'game-1',
      'version-1',
      '我想做太刀武士进攻流派',
    );

    expect(parse).toHaveBeenCalledWith('我想做太刀武士进攻流派');

    expect(validate).toHaveBeenCalledWith('game-1', 'version-1', goal);

    expect(result).toEqual(validationResult);

    expect(parse.mock.invocationCallOrder[0]).toBeLessThan(
      validate.mock.invocationCallOrder[0],
    );
  });

  it('解析失败时不执行效果校验', async () => {
    parse.mockRejectedValue(new Error('解析失败'));

    await expect(
      service.analyze('game-1', 'version-1', '构筑需求'),
    ).rejects.toThrow('解析失败');

    expect(validate).not.toHaveBeenCalled();
  });

  it('效果校验失败时向上抛出异常', async () => {
    const goal = {
      priorities: [],
    };

    parse.mockResolvedValue(goal);
    validate.mockRejectedValue(new Error('校验失败'));

    await expect(
      service.analyze('game-1', 'version-1', '构筑需求'),
    ).rejects.toThrow('校验失败');
  });
});
