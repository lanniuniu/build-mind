import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { Prisma } from '@/src/generated/prisma/client.js';
import { PrismaService } from '@/src/prisma/prisma.service.js';

import { CreateEquipmentSetDto } from './dto/create-equipment-set.dto.js';
import { UpdateEquipmentSetDto } from './dto/update-equipment-set.dto.js';

@Injectable()
export class EquipmentSetsService {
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

  private async ensureEquipmentSet(versionId: string, id: string) {
    const set = await this.prisma.equipmentSet.findFirst({
      where: {
        id,
        gameVersionId: versionId,
      },
      select: { id: true },
    });

    if (!set) {
      throw new NotFoundException('装备套装不存在');
    }
  }

  private async validateBonuses(
    versionId: string,
    bonuses?: CreateEquipmentSetDto['bonuses'],
  ) {
    if (!bonuses) return;

    // 校验件数不能重复
    const counts = bonuses.map((item) => item.requiredCount);

    if (new Set(counts).size !== counts.length) {
      throw new ConflictException('套装效果存在重复的 requiredCount');
    }

    // 校验效果定义是否属于当前游戏版本
    const effectIds = [
      ...new Set(
        bonuses
          .map((item) => item.effectDefinitionId)
          .filter((id): id is string => Boolean(id)),
      ),
    ];

    if (effectIds.length === 0) return;

    const count = await this.prisma.effectDefinition.count({
      where: {
        id: { in: effectIds },
        gameVersionId: versionId,
      },
    });

    if (count !== effectIds.length) {
      throw new NotFoundException('部分效果定义不存在或不属于当前游戏版本');
    }
  }

  async create(gameId: string, versionId: string, dto: CreateEquipmentSetDto) {
    await this.ensureGameVersion(gameId, versionId);
    await this.validateBonuses(versionId, dto.bonuses);

    try {
      return await this.prisma.equipmentSet.create({
        data: {
          name: dto.name,
          description: dto.description,
          gameVersionId: versionId,
          bonuses: {
            create: dto.bonuses ?? [],
          },
        },
        include: {
          bonuses: {
            orderBy: { requiredCount: 'asc' },
          },
          equipment: {
            select: {
              id: true,
              name: true,
              category: true,
              slot: true,
            },
          },
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('当前游戏版本已存在同名套装');
      }

      throw error;
    }
  }

  async findAll(gameId: string, versionId: string, keyword?: string) {
    await this.ensureGameVersion(gameId, versionId);

    return this.prisma.equipmentSet.findMany({
      where: {
        gameVersionId: versionId,
        ...(keyword && {
          name: { contains: keyword },
        }),
      },
      orderBy: {
        name: 'asc',
      },
      include: {
        bonuses: {
          orderBy: { requiredCount: 'asc' },
        },
        equipment: {
          select: {
            id: true,
            name: true,
            category: true,
            slot: true,
          },
          orderBy: {
            name: 'asc',
          },
        },
        _count: {
          select: {
            equipment: true,
          },
        },
      },
    });
  }

  async findOne(gameId: string, versionId: string, id: string) {
    await this.ensureGameVersion(gameId, versionId);

    const set = await this.prisma.equipmentSet.findFirst({
      where: {
        id,
        gameVersionId: versionId,
      },
      include: {
        bonuses: {
          orderBy: { requiredCount: 'asc' },
          include: {
            effectDefinition: true,
          },
        },
        equipment: {
          include: {
            stats: true,
            scalings: true,
            affixes: true,
            requirements: true,
          },
        },
      },
    });

    if (!set) {
      throw new NotFoundException('装备套装不存在');
    }

    return set;
  }

  async update(
    gameId: string,
    versionId: string,
    id: string,
    dto: UpdateEquipmentSetDto,
  ) {
    await this.ensureGameVersion(gameId, versionId);
    await this.ensureEquipmentSet(versionId, id);
    await this.validateBonuses(versionId, dto.bonuses);

    try {
      return await this.prisma.equipmentSet.update({
        where: { id },
        data: {
          ...(dto.name !== undefined && {
            name: dto.name,
          }),

          ...(dto.description !== undefined && {
            description: dto.description,
          }),

          ...(dto.bonuses !== undefined && {
            bonuses: {
              deleteMany: {},
              create: dto.bonuses,
            },
          }),
        },
        include: {
          bonuses: {
            orderBy: { requiredCount: 'asc' },
          },
          equipment: {
            select: {
              id: true,
              name: true,
              category: true,
              slot: true,
            },
          },
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('当前游戏版本已存在同名套装');
      }

      throw error;
    }
  }

  async remove(gameId: string, versionId: string, id: string) {
    await this.ensureGameVersion(gameId, versionId);
    await this.ensureEquipmentSet(versionId, id);

    await this.prisma.equipmentSet.delete({
      where: { id },
    });

    return {
      message: '装备套装删除成功',
    };
  }
}
