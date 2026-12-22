import { Injectable, InternalServerErrorException } from '@nestjs/common';

import { EngineClientService } from '../engine/engine-client.service.js';
import { BuildDataAdapter } from './adapters/build-data.adapter.js';
import type { BuildCandidate } from './types/build-candidate.types.js';
import { BuildValidatorService } from './build-validator.service.js';

@Injectable()
export class BuildCalculationService {
  constructor(
    private readonly adapter: BuildDataAdapter,
    private readonly engine: EngineClientService,
    private readonly validator: BuildValidatorService,
  ) {}

  /**
   * 正式 Build 计算
   */
  async calculate(buildId: string) {
    const data = await this.adapter.adapt(buildId);

    return this.calculateData(data);
  }

  /**
   * 临时候选方案计算
   */
  async calculateCandidate(candidate: BuildCandidate) {
    const data = await this.adapter.adaptCandidate(candidate);

    return this.calculateData(data);
  }

  /**
   * 候选方案完整流程：校验通过后执行计算
   */
  async validateAndCalculateCandidate(candidate: BuildCandidate) {
    const validation = await this.validator.validateCandidate(candidate);

    if (!validation.valid) {
      return {
        validation,
        calculation: null,
      };
    }

    const calculation = await this.calculateCandidate(candidate);

    return {
      validation,
      calculation,
    };
  }

  /**
   * 共用计算引擎调用和结果处理
   */
  private async calculateData(
    data: Awaited<ReturnType<BuildDataAdapter['adapt']>>,
  ) {
    const result = await this.engine.calculate({
      buildId: data.buildId,
      gameVersionId: data.gameVersionId,
      baseStats: data.baseStats,
      modifiers: data.modifiers,
    });

    if (
      result.buildId !== data.buildId ||
      result.gameVersionId !== data.gameVersionId
    ) {
      throw new InternalServerErrorException('计算引擎返回的 Build 标识不匹配');
    }

    return {
      ...result,
      mapping: {
        mappedCount: data.modifiers.length,
        ignoredCount: data.ignored.length,
        unmappedCount: data.unmapped.length,
        ignored: data.ignored,
        unmapped: data.unmapped,
      },
    };
  }
}
