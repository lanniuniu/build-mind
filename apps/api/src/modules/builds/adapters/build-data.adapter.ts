import { Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '@/src/prisma/prisma.service.js';
import { EffectMapper, UnmappedEffect } from './effect-mapper.js';

@Injectable()
export class BuildDataAdapter {
  constructor(private readonly prisma: PrismaService) {}

  private readonly mapper = new EffectMapper();

  async adapt(buildId: string) {
    const build = await this.prisma.build.findUnique({
      where: { id: buildId },
      include: {
        equipments: {
          include: {
            equipment: {
              include: {
                stats: {
                  orderBy: { sortOrder: 'asc' },
                  include: {
                    effectDefinition: true,
                  },
                },
                affixes: {
                  orderBy: { sortOrder: 'asc' },
                  include: {
                    effectDefinition: true,
                  },
                },
                set: {
                  include: {
                    bonuses: {
                      orderBy: { requiredCount: 'asc' },
                      include: {
                        effectDefinition: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!build) {
      throw new NotFoundException('Build 不存在');
    }

    const modifiers = [];
    const unmapped: UnmappedEffect[] = [];

    // 1. 处理装备基础属性和词条
    for (const buildEquipment of build.equipments) {
      const equipment = buildEquipment.equipment;

      for (const stat of equipment.stats) {
        const result = this.mapper.map(
          stat.effectDefinition?.code,
          stat.name,
          stat.value,
          `equipment_stat:${equipment.name}`,
        );

        if (result.modifier) modifiers.push(result.modifier);
        if (result.unmapped) unmapped.push(result.unmapped);
      }

      for (const affix of equipment.affixes) {
        const result = this.mapper.map(
          affix.effectDefinition?.code,
          affix.name,
          affix.value,
          `equipment_affix:${equipment.name}`,
        );

        if (result.modifier) modifiers.push(result.modifier);
        if (result.unmapped) unmapped.push(result.unmapped);
      }
    }

    // 2. 统计 Build 中实际装备的套装件数
    const setCounts = new Map<string, number>();
    const sets = new Map<
      string,
      (typeof build.equipments)[number]['equipment']['set']
    >();

    for (const item of build.equipments) {
      const set = item.equipment.set;

      if (!set) continue;

      setCounts.set(set.id, (setCounts.get(set.id) ?? 0) + 1);
      sets.set(set.id, set);
    }

    // 3. 累计激活套装奖励
    // 例如装备 6 件时，2/3/4/5/6 件档位全部生效。
    for (const [setId, equippedCount] of setCounts) {
      const set = sets.get(setId);

      if (!set) continue;

      for (const bonus of set.bonuses) {
        if (bonus.requiredCount > equippedCount) continue;

        const result = this.mapper.map(
          bonus.effectDefinition?.code,
          bonus.name,
          bonus.description,
          `equipment_set_bonus:${set.name}:${bonus.requiredCount}件`,
        );

        if (result.modifier) modifiers.push(result.modifier);
        if (result.unmapped) unmapped.push(result.unmapped);
      }
    }

    return {
      buildId: build.id,
      gameVersionId: build.gameVersionId,

      // 当前阶段不将装备属性擅自当成角色基础属性。
      baseStats: {},

      modifiers,
      unmapped,
    };
  }
}
