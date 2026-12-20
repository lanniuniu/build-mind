import { EngineModifier } from '../../engine/engine-client.service.js';

export interface EffectMappingRule {
  stat: string;
  operation: EngineModifier['operation'];
  unit: 'number' | 'percent';
}

/**
 * 只允许登记已经确认含义的效果。
 *
 * 注意：
 * 这里暂时不预设仁王3的真实数值规则。
 * 后续需要根据可靠的游戏资料逐项添加。
 */
export const EQUIPMENT_STAT_MAPPINGS: Record<string, EffectMappingRule> = {};

export const EQUIPMENT_AFFIX_MAPPINGS: Record<string, EffectMappingRule> = {};

export const SKILL_EFFECT_MAPPINGS: Record<string, EffectMappingRule> = {};

export const EFFECT_CODE_MAPPINGS: Record<string, EffectMappingRule> = {
  close_range_damage: {
    stat: 'close_range_damage',
    operation: 'percent_add',
    unit: 'percent',
  },
  weapon_skill_damage: {
    stat: 'weapon_skill_damage',
    operation: 'percent_add',
    unit: 'percent',
  },
  weapon_skill_ki_damage: {
    stat: 'weapon_skill_ki_damage',
    operation: 'percent_add',
    unit: 'percent',
  },
  strong_attack_damage: {
    stat: 'strong_attack_damage',
    operation: 'percent_add',
    unit: 'percent',
  },
  mid_stance_attack_damage: {
    stat: 'mid_stance_attack_damage',
    operation: 'percent_add',
    unit: 'percent',
  },
};

export const IGNORED_EFFECT_CODES: Record<string, string> = {
  gold_earned: 'NON_COMBAT_EFFECT',
  amrita_sensor: 'NON_COMBAT_EFFECT',
};
