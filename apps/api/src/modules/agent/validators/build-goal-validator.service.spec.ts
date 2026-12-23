import { describe, it, expect, vi, beforeEach } from 'vitest';

import { BuildGoalValidatorService } from './build-goal-validator.service.js';
import type { BuildGoal } from '../types/build-goal.types.js';

describe('BuildGoalValidatorService', () => {
  const findByCodes = vi.fn();

  let service: BuildGoalValidatorService;

  const goal: BuildGoal = {
    weaponSlot: 'sword',
    style: 'samurai',
    priorities: [
      {
        effectCode: 'strong_attack_damage',
        priority: 1,
      },
      {
        effectCode: 'close_range_damage',
        priority: 2,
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

  beforeEach(() => {
    vi.clearAllMocks();

    service = new BuildGoalValidatorService({
      findByCodes,
    } as never);
  });

  it('所有效果代码都存在时，全部进入 valid', async () => {
    findByCodes.mockResolvedValue([
      { code: 'strong_attack_damage' },
      { code: 'close_range_damage' },
    ]);

    const result = await service.validate('game-1', 'version-1', goal);

    expect(result.effectValidation).toEqual({
      valid: ['strong_attack_damage', 'close_range_damage'],
      invalid: [],
      unresolved: [],
    });

    expect(findByCodes).toHaveBeenCalledWith('game-1', 'version-1', [
      'strong_attack_damage',
      'close_range_damage',
    ]);
  });

  it('部分效果代码不存在时，分别进入 valid 和 invalid', async () => {
    findByCodes.mockResolvedValue([{ code: 'strong_attack_damage' }]);

    const result = await service.validate('game-1', 'version-1', goal);

    expect(result.effectValidation).toEqual({
      valid: ['strong_attack_damage'],
      invalid: ['close_range_damage'],
      unresolved: [],
    });
  });

  it('所有效果代码都不存在时，全部进入 invalid', async () => {
    findByCodes.mockResolvedValue([]);

    const result = await service.validate('game-1', 'version-1', goal);

    expect(result.effectValidation).toEqual({
      valid: [],
      invalid: ['strong_attack_damage', 'close_range_damage'],
      unresolved: [],
    });
  });

  it('没有 priorities 时不查询数据库', async () => {
    const emptyGoal: BuildGoal = {
      ...goal,
      priorities: [],
    };

    const result = await service.validate('game-1', 'version-1', emptyGoal);

    expect(findByCodes).not.toHaveBeenCalled();

    expect(result).toEqual({
      goal: emptyGoal,
      effectValidation: {
        valid: [],
        invalid: [],
        unresolved: [],
      },
    });
  });

  it('重复 effectCode 只查询一次', async () => {
    const duplicatedGoal: BuildGoal = {
      ...goal,
      priorities: [
        {
          effectCode: 'strong_attack_damage',
          priority: 1,
        },
        {
          effectCode: 'strong_attack_damage',
          priority: 2,
        },
      ],
    };

    findByCodes.mockResolvedValue([{ code: 'strong_attack_damage' }]);

    const result = await service.validate(
      'game-1',
      'version-1',
      duplicatedGoal,
    );

    expect(findByCodes).toHaveBeenCalledTimes(1);

    expect(findByCodes).toHaveBeenCalledWith('game-1', 'version-1', [
      'strong_attack_damage',
    ]);

    expect(result.effectValidation.valid).toEqual(['strong_attack_damage']);
  });

  it('只根据当前游戏版本查询效果代码', async () => {
    findByCodes.mockResolvedValue([]);

    await service.validate('game-1', 'version-2', goal);

    expect(findByCodes).toHaveBeenCalledWith('game-1', 'version-2', [
      'strong_attack_damage',
      'close_range_damage',
    ]);
  });

  it('保留原始 unresolved 内容', async () => {
    const unresolvedGoal: BuildGoal = {
      ...goal,
      unresolved: ['希望装备带有特殊属性', '需要确认某个特殊效果'],
    };

    findByCodes.mockResolvedValue([
      { code: 'strong_attack_damage' },
      { code: 'close_range_damage' },
    ]);

    const result = await service.validate(
      'game-1',
      'version-1',
      unresolvedGoal,
    );

    expect(result.effectValidation.unresolved).toEqual([
      '希望装备带有特殊属性',
      '需要确认某个特殊效果',
    ]);

    expect(result.goal).toEqual(unresolvedGoal);
  });
});
