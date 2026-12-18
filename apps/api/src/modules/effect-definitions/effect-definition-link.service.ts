import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/src/prisma/prisma.service.js';

import {
  EQUIPMENT_STAT_MAPPING,
  EQUIPMENT_AFFIX_MAPPING,
  EQUIPMENT_SET_BONUS_MAPPING,
  EQUIPMENT_SET_BONUS_DESCRIPTION_MAPPING,
} from './effect-definition-mapping.js';

type LinkResult = {
  model: string;
  id: string;
  name: string;
  code: string;
};

type UnmatchedResult = {
  model: string;
  id: string;
  name: string;
  reason: 'NO_MAPPING' | 'DEFINITION_NOT_FOUND';
};

/**
 * 从套装效果描述中提取实际效果名称。
 *
 * 示例：
 * 强攻击伤害 +7.9% => 强攻击伤害
 * 武技精力伤害 +9.1% => 武技精力伤害
 */
function extractSetBonusEffectName(description: string): string {
  return description
    .trim()
    .replace(/\s*[+＋-]\s*\d+(?:\.\d+)?\s*%?\s*$/, '')
    .trim();
}

@Injectable()
export class EffectDefinitionLinkService {
  constructor(private readonly prisma: PrismaService) {}

  async link(gameVersionId: string, dryRun = true) {
    const definitions = await this.prisma.effectDefinition.findMany({
      where: { gameVersionId },
      select: {
        id: true,
        code: true,
        name: true,
      },
    });

    if (definitions.length === 0) {
      throw new NotFoundException(
        `No EffectDefinition found for version ${gameVersionId}`,
      );
    }

    const definitionMap = new Map(definitions.map((item) => [item.code, item]));

    const equipments = await this.prisma.equipment.findMany({
      where: { gameVersionId },
      select: {
        id: true,
        name: true,
        stats: {
          select: {
            id: true,
            name: true,
            effectDefinitionId: true,
          },
        },
        affixes: {
          select: {
            id: true,
            name: true,
            effectDefinitionId: true,
          },
        },
      },
    });

    const setBonuses = await this.prisma.equipmentSetBonus.findMany({
      where: {
        set: {
          gameVersionId,
        },
      },
      select: {
        id: true,
        name: true,
        description: true,
        effectDefinitionId: true,
        set: {
          select: {
            name: true,
          },
        },
      },
    });

    const linked: LinkResult[] = [];
    const unmatched: UnmatchedResult[] = [];
    const skipped: LinkResult[] = [];

    const plans: Array<{
      model: 'equipmentStat' | 'equipmentAffix' | 'equipmentSetBonus';
      id: string;
      definitionId: string;
    }> = [];

    const processItem = (
      model: LinkResult['model'],
      id: string,
      name: string,
      currentDefinitionId: string | null,
      mapping: Record<string, string>,
      updateModel: 'equipmentStat' | 'equipmentAffix' | 'equipmentSetBonus',
      mappingKey: string = name,
    ) => {
      // 不覆盖已经存在的关联
      if (currentDefinitionId) {
        skipped.push({
          model,
          id,
          name,
          code: 'ALREADY_LINKED',
        });
        return;
      }

      const code = mapping[mappingKey];

      if (!code) {
        unmatched.push({
          model,
          id,
          name,
          reason: 'NO_MAPPING',
        });
        return;
      }

      const definition = definitionMap.get(code);

      if (!definition) {
        unmatched.push({
          model,
          id,
          name,
          reason: 'DEFINITION_NOT_FOUND',
        });
        return;
      }

      linked.push({
        model,
        id,
        name,
        code,
      });

      plans.push({
        model: updateModel,
        id,
        definitionId: definition.id,
      });
    };

    for (const equipment of equipments) {
      for (const stat of equipment.stats) {
        processItem(
          'EquipmentStat',
          stat.id,
          stat.name,
          stat.effectDefinitionId,
          EQUIPMENT_STAT_MAPPING,
          'equipmentStat',
        );
      }

      for (const affix of equipment.affixes) {
        processItem(
          'EquipmentAffix',
          affix.id,
          affix.name,
          affix.effectDefinitionId,
          EQUIPMENT_AFFIX_MAPPING,
          'equipmentAffix',
        );
      }
    }

    for (const bonus of setBonuses) {
      const effectName = extractSetBonusEffectName(bonus.description);

      // 优先使用 description 映射
      // 如果 description 没有匹配，再尝试原来的 name 映射
      const mapping = EQUIPMENT_SET_BONUS_DESCRIPTION_MAPPING[effectName]
        ? EQUIPMENT_SET_BONUS_DESCRIPTION_MAPPING
        : EQUIPMENT_SET_BONUS_MAPPING;

      const mappingKey =
        mapping === EQUIPMENT_SET_BONUS_DESCRIPTION_MAPPING
          ? effectName
          : bonus.name;

      processItem(
        'EquipmentSetBonus',
        bonus.id,
        bonus.name,
        bonus.effectDefinitionId,
        mapping,
        'equipmentSetBonus',
        mappingKey,
      );
    }

    if (!dryRun) {
      await this.prisma.$transaction(async (tx) => {
        for (const plan of plans) {
          const args = {
            where: {
              id: plan.id,
              effectDefinitionId: null,
            },
            data: {
              effectDefinitionId: plan.definitionId,
            },
          };

          switch (plan.model) {
            case 'equipmentStat':
              await tx.equipmentStat.updateMany(args);
              break;

            case 'equipmentAffix':
              await tx.equipmentAffix.updateMany(args);
              break;

            case 'equipmentSetBonus':
              await tx.equipmentSetBonus.updateMany(args);
              break;
          }
        }
      });
    }

    return {
      gameVersionId,
      dryRun,
      summary: {
        totalDefinitions: definitions.length,
        planned: linked.length,
        unmatched: unmatched.length,
        skipped: skipped.length,
        updated: dryRun ? 0 : plans.length,
      },
      linked,
      unmatched,
      skipped,
    };
  }
}
