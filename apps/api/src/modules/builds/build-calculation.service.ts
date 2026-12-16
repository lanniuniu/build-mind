import { Injectable, NotFoundException } from '@nestjs/common';

import { EngineClientService } from '../engine/engine-client.service.js';
import { BuildDataAdapter } from './adapters/build-data.adapter.js';

@Injectable()
export class BuildCalculationService {
  constructor(
    private readonly adapter: BuildDataAdapter,
    private readonly engine: EngineClientService,
  ) {}

  async calculate(buildId: string) {
    // 1. 查询 Build，提取装备、技能及其效果
    const data = await this.adapter.adapt(buildId);

    // 2. 将适配后的数据交给 Engine
    const result = await this.engine.calculate({
      buildId: data.buildId,
      gameVersionId: data.gameVersionId,
      baseStats: data.baseStats,
      modifiers: data.modifiers,
    });

    // 3. 防止引擎返回与本次请求不匹配的结果
    if (
      result.buildId !== data.buildId ||
      result.gameVersionId !== data.gameVersionId
    ) {
      throw new Error('计算引擎返回的 Build 标识不匹配');
    }

    // 4. 返回计算结果，同时保留未映射效果供调试
    return {
      ...result,
      mapping: {
        mappedCount: data.modifiers.length,
        unmappedCount: data.unmapped.length,
        unmapped: data.unmapped,
      },
    };
  }
}
