import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@/src/generated/prisma/client.js';
import { PrismaService } from '@/src/prisma/prisma.service.js';
import { QueryEquipmentDto } from '@/src/modules/equipment/dto/query-equipment.dto.js';
import { CreateEquipmentDto } from './dto/create-equipment.dto.js';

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
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.equipment.findMany({
        where,
        include: {
          stats: { orderBy: { sortOrder: 'asc' } },
          affixes: { orderBy: { sortOrder: 'asc' } },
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
        affixes: {
          orderBy: { sortOrder: 'asc' },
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

  async create(gameId: string, versionId: string, dto: CreateEquipmentDto) {
    // 确认数据版本属于指定游戏
    const gameVersion = await this.prisma.gameVersion.findFirst({
      where: {
        id: versionId,
        gameId,
      },
      select: {
        id: true,
      },
    });

    if (!gameVersion) {
      throw new NotFoundException('游戏数据版本不存在');
    }

    return this.prisma.equipment.create({
      data: {
        name: dto.name,
        category: dto.category,
        slot: dto.slot,
        rarity: dto.rarity,
        level: dto.level,
        description: dto.description,
        icon: dto.icon,
        source: dto.source,

        // 通过关系字段关联数据版本
        version: {
          connect: {
            id: versionId,
          },
        },

        stats: dto.stats?.length
          ? {
              create: dto.stats,
            }
          : undefined,

        affixes: dto.affixes?.length
          ? {
              create: dto.affixes,
            }
          : undefined,
      },
      include: {
        stats: {
          orderBy: { sortOrder: 'asc' },
        },
        affixes: {
          orderBy: { sortOrder: 'asc' },
        },
      },
    });
  }
}
