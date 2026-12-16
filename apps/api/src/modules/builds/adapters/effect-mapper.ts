import { EngineModifier } from '../../engine/engine-client.service.js';

import {
  EQUIPMENT_STAT_MAPPINGS,
  EQUIPMENT_AFFIX_MAPPINGS,
  SKILL_EFFECT_MAPPINGS,
  EffectMappingRule,
} from './effect-mapping.config.js';

export interface UnmappedEffect {
  source: string;
  name: string;
  value: string;
  reason: string;
}

export interface MappingResult {
  modifiers: EngineModifier[];
  unmapped: UnmappedEffect[];
}

function parseNumericValue(rawValue: string, unit?: string): number | null {
  const value = rawValue.trim();

  if (!value) {
    return null;
  }

  // 只接受明确的数值格式，例如：
  // 250、10%、1.5、-20
  const match = value.match(/^(-?\d+(?:\.\d+)?)\s*(%)?$/);

  if (!match) {
    return null;
  }

  const numericValue = Number(match[1]);

  if (!Number.isFinite(numericValue)) {
    return null;
  }

  if (match[2] === '%' || unit === '%') {
    return numericValue / 100;
  }

  return numericValue;
}

function mapEffect(
  name: string,
  rawValue: string,
  source: string,
  rule: EffectMappingRule | undefined,
  unit?: string,
): {
  modifier?: EngineModifier;
  unmapped?: UnmappedEffect;
} {
  if (!rule) {
    return {
      unmapped: {
        source,
        name,
        value: rawValue,
        reason: '没有配置效果映射规则',
      },
    };
  }

  const value = parseNumericValue(rawValue, unit);

  if (value === null) {
    return {
      unmapped: {
        source,
        name,
        value: rawValue,
        reason: '数值格式无法解析',
      },
    };
  }

  return {
    modifier: {
      stat: rule.stat,
      operation: rule.operation,
      value,
      source: `${source}:${name}`,
    },
  };
}

export class EffectMapper {
  mapEquipmentStat(name: string, value: string) {
    return mapEffect(
      name,
      value,
      'equipment_stat',
      EQUIPMENT_STAT_MAPPINGS[name],
    );
  }

  mapEquipmentAffix(name: string, value: string) {
    return mapEffect(
      name,
      value,
      'equipment_affix',
      EQUIPMENT_AFFIX_MAPPINGS[name],
    );
  }

  mapSkillEffect(
    effectType: string,
    target: string | null,
    value: string,
    unit: string | null,
  ) {
    const key = `${effectType}:${target ?? ''}`;

    return mapEffect(
      key,
      value,
      'skill_effect',
      SKILL_EFFECT_MAPPINGS[key],
      unit ?? undefined,
    );
  }

  mapAll(
    effects: Array<{
      name: string;
      value: string;
      source: 'equipment_stat' | 'equipment_affix' | 'skill_effect';
      effectType?: string;
      target?: string | null;
      unit?: string | null;
    }>,
  ): MappingResult {
    const modifiers: EngineModifier[] = [];
    const unmapped: UnmappedEffect[] = [];

    for (const effect of effects) {
      let result;

      if (effect.source === 'equipment_stat') {
        result = this.mapEquipmentStat(effect.name, effect.value);
      } else if (effect.source === 'equipment_affix') {
        result = this.mapEquipmentAffix(effect.name, effect.value);
      } else {
        result = this.mapSkillEffect(
          effect.effectType!,
          effect.target ?? null,
          effect.value,
          effect.unit ?? null,
        );
      }

      if (result.modifier) {
        modifiers.push(result.modifier);
      }

      if (result.unmapped) {
        unmapped.push(result.unmapped);
      }
    }

    return {
      modifiers,
      unmapped,
    };
  }
}
