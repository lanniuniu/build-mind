import type { EngineModifier } from '../../engine/engine-client.service.js';
import {
  EFFECT_CODE_MAPPINGS,
  IGNORED_EFFECT_CODES,
} from './effect-mapping.config.js';

export interface EffectDiagnostic {
  source: string;
  name: string;
  value: string;
  code?: string;
  reason: string;
}

export interface MappingResult {
  modifier?: EngineModifier;
  ignored?: EffectDiagnostic;
  unmapped?: EffectDiagnostic;
}

export class EffectMapper {
  map(
    code: string | undefined,
    name: string,
    rawValue: string | null | undefined,
    source: string,
  ): MappingResult {
    const value = rawValue ?? '';

    // 1. 没有关联 EffectDefinition
    if (!code) {
      return {
        unmapped: {
          source,
          name,
          value,
          reason: 'NO_EFFECT_DEFINITION',
        },
      };
    }

    // 2. 已知非战斗效果，明确忽略
    const ignoredReason = IGNORED_EFFECT_CODES[code];

    if (ignoredReason) {
      return {
        ignored: {
          source,
          name,
          value,
          code,
          reason: ignoredReason,
        },
      };
    }

    // 3. 查找支持的计算规则
    const rule = EFFECT_CODE_MAPPINGS[code];

    if (!rule) {
      return {
        unmapped: {
          source,
          name,
          value,
          code,
          reason: 'UNSUPPORTED_EFFECT_CODE',
        },
      };
    }

    // 4. 解析数值
    const parsed = this.parseValue(rawValue, rule.unit);

    if (parsed.value === null) {
      return {
        unmapped: {
          source,
          name,
          value,
          code,
          reason: parsed.reason ?? 'INVALID_VALUE',
        },
      };
    }

    // 5. 转换成 Engine Modifier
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
      const match = raw.match(/(-?\d+(?:\.\d+)?)\s*%/);

      if (!match) {
        return { value: null, reason: 'EXPECTED_PERCENT_VALUE' };
      }

      return {
        value: Number(match[1]) / 100,
      };
    }

    if (raw.includes('%')) {
      return { value: null, reason: 'UNEXPECTED_PERCENT_VALUE' };
    }

    if (!/^-?\d+(?:\.\d+)?$/.test(raw)) {
      return { value: null, reason: 'INVALID_NUMBER_FORMAT' };
    }

    return { value: Number(raw) };
  }
}
