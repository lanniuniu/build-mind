import { Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service.js';
import { EngineClientService } from '../engine/engine-client.service.js';

@Injectable()
export class BuildCalculationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly engine: EngineClientService,
  ) {}

  async calculate(buildId: string) {
    const build = await this.prisma.build.findUnique({
      where: { id: buildId },
      select: {
        id: true,
        gameVersionId: true,
      },
    });

    if (!build) {
      throw new NotFoundException('Build 不存在');
    }

    const result = await this.engine.calculate({
      buildId: build.id,
      gameVersionId: build.gameVersionId,
      baseStats: {},
      modifiers: [],
    });

    // 防止引擎返回与本次请求不匹配的结果
    if (
      result.buildId !== build.id ||
      result.gameVersionId !== build.gameVersionId
    ) {
      throw new Error('计算引擎返回的 Build 标识不匹配');
    }

    return result;
  }
}
