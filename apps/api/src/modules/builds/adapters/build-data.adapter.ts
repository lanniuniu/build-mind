import { Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '@/src/prisma/prisma.service.js';
import { EffectMapper } from './effect-mapper.js';
import type { EffectDiagnostic } from './effect-mapper.js';
import type { EffectSource } from './effect-source.js';
import type { EngineModifier } from '../../engine/engine-client.service.js';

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

    const collect = (result: ReturnType<EffectMapper['map']>) => {
      if (result.modifier) modifiers.push(result.modifier);
      if (result.ignored) ignored.push(result.ignored);
      if (result.unmapped) unmapped.push(result.unmapped);
    };

    // 1. 装备基础属性
    for (const buildEquipment of build.equipments) {
      const equipment = buildEquipment.equipment;

      for (const stat of equipment.stats) {
        const source: EffectSource = {
          type: 'equipment_stat',
          equipmentId: equipment.id,
          equipmentName: equipment.name,
          name: stat.name,
        };

        collect(
          this.mapper.map(
            stat.effectDefinition?.code,
            stat.name,
            stat.value,
            source,
          ),
        );
      }

      // 2. 装备词条
      for (const affix of equipment.affixes) {
        const source: EffectSource = {
          type: 'equipment_affix',
          equipmentId: equipment.id,
          equipmentName: equipment.name,
          name: affix.name,
          affixType: affix.type,
        };

        collect(
          this.mapper.map(
            affix.effectDefinition?.code,
            affix.name,
            affix.value,
            source,
          ),
        );
      }
    }

    // 3. 统计实际装备的套装件数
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

    // 4. 累计激活套装奖励
    for (const [setId, equippedCount] of setCounts) {
      const set = sets.get(setId);

      if (!set) continue;

      for (const bonus of set.bonuses) {
        if (bonus.requiredCount > equippedCount) continue;

        const source: EffectSource = {
          type: 'equipment_set_bonus',
          equipmentSetId: set.id,
          equipmentSetName: set.name,
          requiredCount: bonus.requiredCount,
          name: bonus.name,
        };

        collect(
          this.mapper.map(
            bonus.effectDefinition?.code,
            bonus.name,
            bonus.description,
            source,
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
