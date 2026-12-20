import { Injectable, InternalServerErrorException } from '@nestjs/common';

import { EngineClientService } from '../engine/engine-client.service.js';
import { BuildDataAdapter } from './adapters/build-data.adapter.js';

@Injectable()
export class BuildCalculationService {
  constructor(
    private readonly adapter: BuildDataAdapter,
    private readonly engine: EngineClientService,
  ) {}

  async calculate(buildId: string) {
    const data = await this.adapter.adapt(buildId);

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
      throw new InternalServerErrorException(
        '计算引擎返回的 Build 标识不匹配',
      );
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
