import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@/src/generated/prisma/client.js';
import { PrismaService } from '@/src/prisma/prisma.service.js';
import { QueryEquipmentDto } from '@/src/modules/equipment/dto/query-equipment.dto.js';
import { CreateEquipmentDto } from './dto/create-equipment.dto.js';
import { UpdateEquipmentDto } from './dto/update-equipment.dto.js';

@Injectable()
export class EquipmentService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(gameId: string, versionId: string, query: QueryEquipmentDto) {
    const gameVersion = await this.prisma.gameVersion.findFirst({
      where: {
        id: versionId,
        gameId,
      },
      select: { id: true },
    });

    if (!gameVersion) {
      throw new NotFoundException('游戏数据版本不存在');
    }

    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 12;

    const where: Prisma.EquipmentWhereInput = {
      gameVersionId: versionId,
      ...(query.keyword ? { name: { contains: query.keyword } } : {}),
      ...(query.category ? { category: query.category } : {}),
      ...(query.slot ? { slot: query.slot } : {}),
      ...(query.rarity ? { rarity: query.rarity } : {}),
      ...(query.style ? { style: query.style } : {}),
      ...(query.armorType ? { armorType: query.armorType } : {}),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.equipment.findMany({
        where,
        include: {
          stats: {
            orderBy: { sortOrder: 'asc' },
          },
          scalings: {
            orderBy: { sortOrder: 'asc' },
          },
          affixes: {
            orderBy: { sortOrder: 'asc' },
          },
          requirements: {
            orderBy: [{ requirementType: 'asc' }, { attribute: 'asc' }],
          },
          set: {
            include: {
              bonuses: {
                orderBy: { requiredCount: 'asc' },
              },
            },
          },
        },
        orderBy: [{ rarity: 'desc' }, { name: 'asc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.equipment.count({ where }),
    ]);

    return {
      items,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    };
  }

  async findOne(gameId: string, versionId: string, id: string) {
    const equipment = await this.prisma.equipment.findFirst({
      where: {
        id,
        gameVersionId: versionId,
        version: {
          gameId,
        },
      },
      include: {
        stats: {
          orderBy: { sortOrder: 'asc' },
        },
        scalings: {
          orderBy: { sortOrder: 'asc' },
        },
        affixes: {
          orderBy: { sortOrder: 'asc' },
        },
        requirements: {
          orderBy: [{ requirementType: 'asc' }, { attribute: 'asc' }],
        },
        set: {
          include: {
            bonuses: {
              orderBy: { requiredCount: 'asc' },
            },
          },
        },
      },
    });

    if (!equipment) {
      throw new NotFoundException('装备不存在');
    }

    return equipment;
  }

  private async ensureGameVersion(gameId: string, versionId: string) {
    const version = await this.prisma.gameVersion.findFirst({
      where: { id: versionId, gameId },
      select: { id: true },
    });

    if (!version) {
      throw new NotFoundException('游戏版本不存在');
    }
  }

  private async ensureEquipment(versionId: string, id: string) {
    const equipment = await this.prisma.equipment.findFirst({
      where: { id, gameVersionId: versionId },
      select: { id: true },
    });

    if (!equipment) {
      throw new NotFoundException('装备不存在');
    }
  }

  private async validateRelations(
    versionId: string,
    dto: CreateEquipmentDto | UpdateEquipmentDto,
  ) {
    // 套装必须属于当前游戏版本
    if (dto.setId) {
      const set = await this.prisma.equipmentSet.findFirst({
        where: {
          id: dto.setId,
          gameVersionId: versionId,
        },
        select: { id: true },
      });

      if (!set) {
        throw new NotFoundException('套装不存在或不属于当前游戏版本');
      }
    }

    // 词条引用的效果定义必须属于当前游戏版本
    const effectIds = [
      ...(dto.affixes ?? [])
        .map((affix) => affix.effectDefinitionId)
        .filter((id): id is string => Boolean(id)),
    ];

    const uniqueEffectIds = [...new Set(effectIds)];

    if (uniqueEffectIds.length > 0) {
      const count = await this.prisma.effectDefinition.count({
        where: {
          id: { in: uniqueEffectIds },
          gameVersionId: versionId,
        },
      });

      if (count !== uniqueEffectIds.length) {
        throw new NotFoundException('部分效果定义不存在或不属于当前游戏版本');
      }
    }

    // 同一装备的能力补正属性不能重复
    if (dto.scalings) {
      const attributes = dto.scalings.map((item) => item.attribute);

      if (new Set(attributes).size !== attributes.length) {
        throw new ConflictException('能力补正中存在重复的 attribute');
      }
    }

    // 同一装备的同一种需求类型不能重复记录同一属性
    if (dto.requirements) {
      const keys = dto.requirements.map(
        (item) => `${item.requirementType ?? 'standard'}:${item.attribute}`,
      );

      if (new Set(keys).size !== keys.length) {
        throw new ConflictException('装备属性需求中存在重复属性');
      }
    }
  }

  async create(gameId: string, versionId: string, dto: CreateEquipmentDto) {
    await this.ensureGameVersion(gameId, versionId);
    await this.validateRelations(versionId, dto);

    const { stats, scalings, affixes, requirements, setId, ...equipmentData } =
      dto;

    return this.prisma.equipment.create({
      data: {
        ...equipmentData,
        gameVersionId: versionId,
        ...(setId !== undefined && { setId }),

        stats: {
          create: stats ?? [],
        },
        scalings: {
          create: scalings ?? [],
        },
        affixes: {
          create: affixes ?? [],
        },
        requirements: {
          create: requirements ?? [],
        },
      },
      include: {
        stats: { orderBy: { sortOrder: 'asc' } },
        scalings: { orderBy: { sortOrder: 'asc' } },
        affixes: { orderBy: { sortOrder: 'asc' } },
        requirements: {
          orderBy: [{ requirementType: 'asc' }, { attribute: 'asc' }],
        },
        set: true,
      },
    });
  }

  async update(
    gameId: string,
    versionId: string,
    id: string,
    dto: UpdateEquipmentDto,
  ) {
    await this.ensureGameVersion(gameId, versionId);
    await this.ensureEquipment(versionId, id);
    await this.validateRelations(versionId, dto);

    const { stats, scalings, affixes, requirements, ...equipmentData } = dto;

    try {
      return await this.prisma.equipment.update({
        where: { id },
        data: {
          ...equipmentData,

          ...(stats !== undefined && {
            stats: {
              deleteMany: {},
              create: stats,
            },
          }),

          ...(scalings !== undefined && {
            scalings: {
              deleteMany: {},
              create: scalings,
            },
          }),

          ...(affixes !== undefined && {
            affixes: {
              deleteMany: {},
              create: affixes,
            },
          }),

          ...(requirements !== undefined && {
            requirements: {
              deleteMany: {},
              create: requirements,
            },
          }),
        },
        include: {
          stats: { orderBy: { sortOrder: 'asc' } },
          scalings: { orderBy: { sortOrder: 'asc' } },
          affixes: { orderBy: { sortOrder: 'asc' } },
          set: true,
          requirements: {
            orderBy: [{ requirementType: 'asc' }, { attribute: 'asc' }],
          },
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('装备能力补正存在重复属性');
      }

      throw error;
    }
  }

  async remove(gameId: string, versionId: string, id: string) {
    await this.ensureGameVersion(gameId, versionId);
    await this.ensureEquipment(versionId, id);

    await this.prisma.equipment.delete({
      where: { id },
    });

    return { message: '装备删除成功' };
  }
}
