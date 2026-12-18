import type { EngineModifier } from '../../engine/engine-client.service.js';
import { EFFECT_CODE_MAPPINGS } from './effect-mapping.config.js';

export interface UnmappedEffect {
  source: string;
  name: string;
  value: string;
  code?: string;
  reason: string;
}

export interface MappingResult {
  modifier?: EngineModifier;
  unmapped?: UnmappedEffect;
}

export class EffectMapper {
  map(
    code: string | undefined,
    name: string,
    rawValue: string | null | undefined,
    source: string,
  ): MappingResult {
    if (!code) {
      return {
        unmapped: {
          source,
          name,
          value: rawValue ?? '',
          reason: 'NO_EFFECT_DEFINITION',
        },
      };
    }

    const rule = EFFECT_CODE_MAPPINGS[code];

    if (!rule) {
      return {
        unmapped: {
          source,
          name,
          value: rawValue ?? '',
          code,
          reason: 'UNSUPPORTED_EFFECT_CODE',
        },
      };
    }

    const parsed = this.parseValue(rawValue, rule.unit);

    if (parsed.value === null) {
      return {
        unmapped: {
          source,
          name,
          value: rawValue ?? '',
          code,
          reason: parsed.reason ?? '',
        },
      };
    }

    return {
      modifier: {
        stat: rule.stat,
        operation: rule.operation,
        value: parsed.value,
        source,
      },
    };
  }

  private parseValue(
    rawValue: string | null | undefined,
    unit: 'number' | 'percent',
  ): { value: number | null; reason?: string } {
    if (rawValue == null || rawValue.trim() === '') {
      return { value: null, reason: 'EMPTY_VALUE' };
    }

    const raw = rawValue.trim();

    if (unit === 'percent') {
      // 装备词条通常是单独的百分比，例如 7.9%。
      // 套装奖励描述可能是「强攻击伤害 +7.9%」，因此允许提取描述中的百分比。
      const match = raw.match(/(-?\d+(?:\.\d+)?)\s*%/);

      if (!match) {
        return { value: null, reason: 'EXPECTED_PERCENT_VALUE' };
      }

      return {
        value: Number(match[1]) / 100,
      };
    }

    // 普通数值必须是纯数字，不把百分比误当成整数。
    if (raw.includes('%')) {
      return { value: null, reason: 'UNEXPECTED_PERCENT_VALUE' };
    }

    if (!/^-?\d+(?:\.\d+)?$/.test(raw)) {
      return { value: null, reason: 'INVALID_NUMBER_FORMAT' };
    }

    return { value: Number(raw) };
  }
}
