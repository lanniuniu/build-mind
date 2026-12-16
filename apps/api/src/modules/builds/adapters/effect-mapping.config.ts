import { EngineModifier } from '../../engine/engine-client.service.js';

export interface EffectMappingRule {
  stat: string;
  operation: EngineModifier['operation'];
  unit?: string;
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
