import type { EngineModifier } from '../../engine/engine-client.service.js';
import type { EffectSource } from './effect-source.js';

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
    source: EffectSource,
  ): MappingResult {
    const diagnosticSource = this.formatSource(source);

    if (!code) {
      return {
        unmapped: {
          source: diagnosticSource,
          name,
          value: rawValue ?? '',
          reason: 'NO_EFFECT_DEFINITION',
        },
      };
    }

    const ignoredReason = IGNORED_EFFECT_CODES[code];

    if (ignoredReason) {
      return {
        ignored: {
          source: diagnosticSource,
          name,
          value: rawValue ?? '',
          code,
          reason: ignoredReason,
        },
      };
    }

    const rule = EFFECT_CODE_MAPPINGS[code];

    if (!rule) {
      return {
        unmapped: {
          source: diagnosticSource,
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
          source: diagnosticSource,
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

  private formatSource(source: EffectSource): string {
    switch (source.type) {
      case 'equipment_stat':
      case 'equipment_affix':
        return `${source.type}:${source.equipmentName}`;

      case 'equipment_set_bonus':
        return `equipment_set_bonus:${source.equipmentSetName}:${source.requiredCount}件`;

      default:
        return 'unknown';
    }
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
