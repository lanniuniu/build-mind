import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@/src/generated/prisma/client.js';
import { PrismaService } from '@/src/prisma/prisma.service.js';
import { QueryEquipmentDto } from '@/src/modules/equipment/dto/query-equipment.dto.js';

@Injectable()
export class EquipmentService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: QueryEquipmentDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 12;

    const where: Prisma.EquipmentWhereInput = {
      ...(query.keyword
        ? {
            name: {
              contains: query.keyword,
            },
          }
        : {}),

      ...(query.category ? { category: query.category } : {}),

      ...(query.slot ? { slot: query.slot } : {}),

      ...(query.rarity ? { rarity: query.rarity } : {}),

      ...(query.gameVersionId
        ? { gameVersionId: query.gameVersionId }
        : {}),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.equipment.findMany({
        where,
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

  async findOne(id: string) {
    const equipment = await this.prisma.equipment.findUnique({
      where: { id },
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
}
