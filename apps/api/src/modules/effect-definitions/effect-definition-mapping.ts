/**
 * EffectDefinition 精确名称映射。
 *
 * 左侧：数据库中实际存储的 name
 * 右侧：EffectDefinition.code
 *
 * 未列入映射的名称，不会自动关联。
 */

// 装备基础属性
export const EQUIPMENT_STAT_MAPPING: Record<string, string> = {
  攻击力: 'attack',
  暴击率: 'critical_rate',
  攻击速度: 'attack_speed',
  防御力: 'defense',
  生命值: 'health',
  精力: 'stamina',
};

// 装备词条

export const EQUIPMENT_AFFIX_MAPPING: Record<string, string> = {
  // 伤害
  近距离伤害: 'close_range_damage',
  近距离攻击伤害: 'close_range_damage',
  武技伤害: 'weapon_skill_damage',
  强攻击伤害: 'strong_attack_damage',
  中段架势攻击伤害: 'mid_stance_attack_damage',
  近距离攻击精力伤害: 'close_range_ki_damage',

  // 防御
  伤害减免: 'damage_reduction',

  // 精力
  精力: 'stamina',
  精力恢复速度: 'stamina_recovery_speed',
  上段架势攻击的精力消耗降低: 'high_stance_attack_ki_cost_reduction',
  上段架势攻击精力消耗降低: 'high_stance_attack_ki_cost_reduction',
  防御精力消耗降低: 'defense_ki_cost_reduction',
  强攻击精力消耗降低: 'strong_attack_ki_cost_reduction',

  // 经济与感知
  金钱获得量: 'gold_earned',
  'Gold Earned': 'gold_earned',
  精华感知: 'amrita_sensor',
  'Amrita Sensor': 'amrita_sensor',

  '承受的伤害减半（无伤状态）': 'damage_halved_when_unscathed',

  属性攻击伤害降低: 'elemental_damage_reduction',

  对处于毒状态敌人的近距离伤害: 'close_range_damage_vs_poisoned',

  '承受的伤害降低（攻击动作期间）': 'damage_taken_reduction_during_attack',
  '获得武功': 'glory_gain',
};

// 套装效果
export const EQUIPMENT_SET_BONUS_MAPPING: Record<string, string> = {
  强攻击伤害: 'strong_attack_damage',
  武技精力伤害: 'weapon_skill_ki_damage',
};

// 套装效果描述映射
// 左侧：从 description 中提取的实际效果名称
// 右侧：EffectDefinition.code
export const EQUIPMENT_SET_BONUS_DESCRIPTION_MAPPING: Record<string, string> = {
  强攻击伤害: 'strong_attack_damage',
  武技精力伤害: 'weapon_skill_ki_damage',
};
