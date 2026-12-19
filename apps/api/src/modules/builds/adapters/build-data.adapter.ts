import { Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '@/src/prisma/prisma.service.js';
import { EngineModifier } from '../../engine/engine-client.service.js';
import { EffectDiagnostic, EffectMapper } from './effect-mapper.js';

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

    const modifiers: EngineModifier[] = [];
    const ignored: EffectDiagnostic[] = [];
    const unmapped: EffectDiagnostic[] = [];

    // 统一收集映射结果
    const collect = (result: ReturnType<EffectMapper['map']>) => {
      if (result.modifier) modifiers.push(result.modifier);
      if (result.ignored) ignored.push(result.ignored);
      if (result.unmapped) unmapped.push(result.unmapped);
    };

    // 1. 处理装备基础属性和词条
    for (const buildEquipment of build.equipments) {
      const equipment = buildEquipment.equipment;

      for (const stat of equipment.stats) {
        collect(
          this.mapper.map(
            stat.effectDefinition?.code,
            stat.name,
            stat.value,
            `equipment_stat:${equipment.name}`,
          ),
        );
      }

      for (const affix of equipment.affixes) {
        collect(
          this.mapper.map(
            affix.effectDefinition?.code,
            affix.name,
            affix.value,
            `equipment_affix:${equipment.name}`,
          ),
        );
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

        collect(
          this.mapper.map(
            bonus.effectDefinition?.code,
            bonus.name,
            bonus.description,
            `equipment_set_bonus:${set.name}:${bonus.requiredCount}件`,
          ),
        );
      }
    }

    return {
      buildId: build.id,
      gameVersionId: build.gameVersionId,
      baseStats: {},
      modifiers,
      ignored,
      unmapped,
    };
  }
}
