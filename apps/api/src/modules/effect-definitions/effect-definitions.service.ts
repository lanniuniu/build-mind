import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@/src/generated/prisma/client.js';
import { PrismaService } from '@/src/prisma/prisma.service.js';

import { CreateEffectDefinitionDto } from './dto/create-effect-definition.dto.js';
import { UpdateEffectDefinitionDto } from './dto/update-effect-definition.dto.js';
import { QueryEffectDefinitionDto } from './dto/query-effect-definition.dto.js';

@Injectable()
export class EffectDefinitionsService {
  constructor(private readonly prisma: PrismaService) {}

  private async ensureGameVersion(gameId: string, versionId: string) {
    const version = await this.prisma.gameVersion.findFirst({
      where: {
        id: versionId,
        gameId,
      },
      select: { id: true },
    });

    if (!version) {
      throw new NotFoundException('游戏版本不存在');
    }
  }

  private async ensureEffectDefinition(versionId: string, id: string) {
    const effectDefinition = await this.prisma.effectDefinition.findFirst({
      where: {
        id,
        gameVersionId: versionId,
      },
      select: { id: true },
    });

    if (!effectDefinition) {
      throw new NotFoundException('效果定义不存在');
    }

    return effectDefinition;
  }

  async findByCodes(gameId: string, versionId: string, codes: string[]) {
    await this.ensureGameVersion(gameId, versionId);

    if (codes.length === 0) {
      return [];
    }

    return this.prisma.effectDefinition.findMany({
      where: {
        gameVersionId: versionId,
        code: {
          in: codes,
        },
      },
      select: {
        id: true,
        code: true,
        name: true,
        category: true,
        verified: true,
      },
    });
  }

  async create(
    gameId: string,
    versionId: string,
    dto: CreateEffectDefinitionDto,
  ) {
    await this.ensureGameVersion(gameId, versionId);

    try {
      return await this.prisma.effectDefinition.create({
        data: {
          ...dto,
          gameVersionId: versionId,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('当前游戏版本已存在相同的效果 code');
      }

      throw error;
    }
  }

  async findAll(
    gameId: string,
    versionId: string,
    query: QueryEffectDefinitionDto,
  ) {
    await this.ensureGameVersion(gameId, versionId);

    const { keyword, category, verified, page = 1, pageSize = 20 } = query;

    const where: Prisma.EffectDefinitionWhereInput = {
      gameVersionId: versionId,

      ...(category && { category }),

      ...(verified !== undefined && { verified }),

      ...(keyword && {
        OR: [{ name: { contains: keyword } }, { code: { contains: keyword } }],
      }),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.effectDefinition.findMany({
        where,
        orderBy: [{ category: 'asc' }, { name: 'asc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.effectDefinition.count({ where }),
    ]);

    return {
      data,
      meta: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    };
  }

  async findOne(gameId: string, versionId: string, id: string) {
    await this.ensureGameVersion(gameId, versionId);

    const effectDefinition = await this.prisma.effectDefinition.findFirst({
      where: {
        id,
        gameVersionId: versionId,
      },
    });

    if (!effectDefinition) {
      throw new NotFoundException('效果定义不存在');
    }

    return effectDefinition;
  }

  async update(
    gameId: string,
    versionId: string,
    id: string,
    dto: UpdateEffectDefinitionDto,
  ) {
    await this.ensureGameVersion(gameId, versionId);
    await this.ensureEffectDefinition(versionId, id);

    try {
      return await this.prisma.effectDefinition.update({
        where: { id },
        data: dto,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('当前游戏版本已存在相同的效果 code');
      }

      throw error;
    }
  }

  async remove(gameId: string, versionId: string, id: string) {
    await this.ensureGameVersion(gameId, versionId);
    await this.ensureEffectDefinition(versionId, id);

    await this.prisma.effectDefinition.delete({
      where: { id },
    });

    return {
      message: '效果定义删除成功',
    };
  }
}
