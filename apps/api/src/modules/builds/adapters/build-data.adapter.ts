import { Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '@/src/prisma/prisma.service.js';
import { EffectMapper } from './effect-mapper.js';

@Injectable()
export class BuildDataAdapter {
  constructor(private readonly prisma: PrismaService) {}

  private readonly mapper = new EffectMapper();

  async adapt(buildId: string) {
    const build = await this.prisma.build.findUnique({
      where: {
        id: buildId,
      },
      include: {
        equipments: {
          include: {
            equipment: {
              include: {
                stats: {
                  orderBy: {
                    sortOrder: 'asc',
                  },
                },
                affixes: {
                  orderBy: {
                    sortOrder: 'asc',
                  },
                },
              },
            },
          },
        },
        skills: {
          include: {
            skill: {
              include: {
                effects: {
                  orderBy: {
                    sortOrder: 'asc',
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

    const effects = [];

    for (const item of build.equipments) {
      const equipment = item.equipment;

      for (const stat of equipment.stats) {
        effects.push({
          name: stat.name,
          value: stat.value,
          source: 'equipment_stat' as const,
        });
      }

      for (const affix of equipment.affixes) {
        if (affix.value === null) {
          continue;
        }

        effects.push({
          name: affix.name,
          value: affix.value,
          source: 'equipment_affix' as const,
        });
      }
    }

    for (const item of build.skills) {
      const skill = item.skill;

      for (const effect of skill.effects) {
        // 指定等级的效果，只在对应技能等级生效。
        // level 为 null 时表示所有等级适用。
        if (effect.level !== null && effect.level !== item.level) {
          continue;
        }

        effects.push({
          name: effect.effectType,
          value: effect.value,
          source: 'skill_effect' as const,
          effectType: effect.effectType,
          target: effect.target,
          unit: effect.unit,
        });
      }
    }

    console.log('========== Build Data Debug ==========');

    console.log('Build ID:', build.id);

    console.log('Equipment count:', build.equipments.length);

    console.log('Skill count:', build.skills.length);

    console.log(
      'Equipment details:',
      build.equipments.map((item) => ({
        equipmentId: item.equipment.id,
        name: item.equipment.name,
        statsCount: item.equipment.stats.length,
        affixesCount: item.equipment.affixes.length,
      })),
    );

    console.log(
      'Skill details:',
      build.skills.map((item) => ({
        skillId: item.skill.id,
        name: item.skill.name,
        level: item.level,
        effectsCount: item.skill.effects.length,
      })),
    );

    console.log('Raw effects:', effects);

    const mapping = this.mapper.mapAll(effects);

    console.log('Mapped modifiers:', mapping.modifiers);

    console.log('Unmapped effects:', mapping.unmapped);

    console.log('======================================');

    return {
      buildId: build.id,
      gameVersionId: build.gameVersionId,

      // 当前尚未建立真实游戏基础属性模型。
      // 暂时保持为空，后续从角色基础属性模型读取。
      baseStats: {},

      modifiers: mapping.modifiers,
      unmapped: mapping.unmapped,
    };
  }
}
