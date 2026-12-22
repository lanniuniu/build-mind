import { describe, it, expect } from 'vitest';

import { buildGoalSchema } from '../schemas/build-goal.schema.js';

describe('BuildGoalSchema', () => {
  it('接受完整的构筑目标', () => {
    const result = buildGoalSchema.safeParse({
      weaponSlot: 'sword',
      style: 'samurai',
      priorities: [
        {
          effectCode: 'close_range_damage',
          priority: 1,
        },
        {
          effectCode: 'weapon_skill_damage',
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
    });

    expect(result.success).toBe(true);
  });

  it('接受用户没有明确表达的字段', () => {
    const result = buildGoalSchema.safeParse({
      weaponSlot: null,
      style: null,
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
    });

    expect(result.success).toBe(true);
  });

  it('拒绝非法武器槽位', () => {
    const result = buildGoalSchema.safeParse({
      weaponSlot: 'katana',
      style: null,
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
    });

    expect(result.success).toBe(false);
  });

  it('拒绝非法优先级', () => {
    const result = buildGoalSchema.safeParse({
      weaponSlot: 'sword',
      style: null,
      priorities: [
        {
          effectCode: 'close_range_damage',
          priority: 0,
        },
      ],
      preferences: {
        preferSetBonuses: null,
        focus: null,
      },
      constraints: {
        requiredEquipmentIds: [],
        excludedEquipmentIds: [],
      },
      unresolved: [],
    });

    expect(result.success).toBe(false);
  });
});
