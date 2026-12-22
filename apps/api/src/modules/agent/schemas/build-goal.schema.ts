import { z } from 'zod';

export const BUILD_GOAL_WEAPON_SLOTS = [
  'sword',
  'dual_swords',
  'spear',
] as const;

export const BUILD_GOAL_FOCUS = ['offense', 'defense', 'balanced'] as const;

/**
 * 构筑目标
 */
export const buildGoalSchema = z.object({
  /**
   * 目标武器槽位
   * 不确定时为 null
   */
  weaponSlot: z.enum(BUILD_GOAL_WEAPON_SLOTS).nullable(),

  /**
   * 武器流派
   */
  style: z.enum(['samurai', 'ninja']).nullable(),

  /**
   * 目标效果及优先级
   */
  priorities: z
    .array(
      z.object({
        effectCode: z.string().min(1).max(100),
        priority: z.number().int().min(1).max(10),
      }),
    )
    .max(10),

  /**
   * 构筑偏好
   */
  preferences: z.object({
    preferSetBonuses: z.boolean().nullable(),

    focus: z.enum(BUILD_GOAL_FOCUS).nullable(),
  }),

  /**
   * 装备约束
   */
  constraints: z.object({
    requiredEquipmentIds: z.array(z.string().min(1).max(30)).max(20),

    excludedEquipmentIds: z.array(z.string().min(1).max(30)).max(100),
  }),

  /**
   * 无法明确解析的需求
   */
  unresolved: z.array(z.string().max(200)).max(10),
});
