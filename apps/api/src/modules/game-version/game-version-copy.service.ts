import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { Prisma } from '@/src/generated/prisma/client.js';
import { PrismaService } from '@/src/prisma/prisma.service.js';

import { CopyGameVersionDto } from './dto/copy-game-version.dto.js';

@Injectable()
export class GameVersionCopyService {
  constructor(private readonly prisma: PrismaService) {}

  async copy(gameId: string, sourceVersionId: string, dto: CopyGameVersionDto) {
    try {
      return await this.prisma.$transaction(
        async (tx) => {
          // 1. 确认源版本属于指定游戏
          const sourceVersion = await tx.gameVersion.findFirst({
            where: {
              id: sourceVersionId,
              gameId,
            },
          });

          if (!sourceVersion) {
            throw new NotFoundException('源游戏版本不存在');
          }

          // 2. 创建目标草稿版本
          const targetVersion = await tx.gameVersion.create({
            data: {
              gameId,
              version: dto.version,
              name: dto.name,
              description: dto.description,
              releasedAt: dto.releasedAt ? new Date(dto.releasedAt) : undefined,
              status: 'draft',
              isCurrent: false,
            },
          });

          // 3. 查询源版本全部资料
          const [sourceSets, sourceEquipments, sourceSkills] =
            await Promise.all([
              tx.equipmentSet.findMany({
                where: { gameVersionId: sourceVersionId },
                include: { bonuses: true },
              }),

              tx.equipment.findMany({
                where: { gameVersionId: sourceVersionId },
                include: {
                  stats: true,
                  affixes: true,
                },
              }),

              tx.skill.findMany({
                where: { gameVersionId: sourceVersionId },
                include: {
                  effects: true,
                  prerequisites: true,
                },
              }),
            ]);

          // 4. 复制套装，并建立旧 ID -> 新 ID 映射
          const setIdMap = new Map<string, string>();

          for (const sourceSet of sourceSets) {
            const targetSet = await tx.equipmentSet.create({
              data: {
                name: sourceSet.name,
                description: sourceSet.description,
                version: {
                  connect: { id: targetVersion.id },
                },

                bonuses: {
                  create: sourceSet.bonuses.map((bonus) => ({
                    requiredCount: bonus.requiredCount,
                    name: bonus.name,
                    description: bonus.description,
                  })),
                },
              },
            });

            setIdMap.set(sourceSet.id, targetSet.id);
          }

          // 5. 复制装备、属性和词条
          for (const sourceEquipment of sourceEquipments) {
            let targetSetId: string | null = null;

            if (sourceEquipment.setId) {
              const mappedSetId = setIdMap.get(sourceEquipment.setId);

              if (!mappedSetId) {
                throw new ConflictException(
                  `装备「${sourceEquipment.name}」关联的套装不属于源版本`,
                );
              }

              targetSetId = mappedSetId;
            }

            await tx.equipment.create({
              data: {
                name: sourceEquipment.name,
                category: sourceEquipment.category,
                slot: sourceEquipment.slot,
                rarity: sourceEquipment.rarity,
                level: sourceEquipment.level,
                description: sourceEquipment.description,
                icon: sourceEquipment.icon,
                source: sourceEquipment.source,
                verified: sourceEquipment.verified,

                version: {
                  connect: { id: targetVersion.id },
                },
                ...(targetSetId
                  ? {
                      set: {
                        connect: { id: targetSetId },
                      },
                    }
                  : {}),

                stats: {
                  create: sourceEquipment.stats.map((stat) => ({
                    name: stat.name,
                    value: stat.value,
                    sortOrder: stat.sortOrder,
                  })),
                },

                affixes: {
                  create: sourceEquipment.affixes.map((affix) => ({
                    name: affix.name,
                    description: affix.description,
                    value: affix.value,
                    sortOrder: affix.sortOrder,
                  })),
                },
              },
            });
          }

          // 6. 先复制技能和技能效果，建立技能 ID 映射
          const skillIdMap = new Map<string, string>();

          for (const sourceSkill of sourceSkills) {
            const targetSkill = await tx.skill.create({
              data: {
                version: {
                  connect: { id: targetVersion.id },
                },
                name: sourceSkill.name,
                slug: sourceSkill.slug,
                category: sourceSkill.category,
                weaponType: sourceSkill.weaponType,
                description: sourceSkill.description,
                icon: sourceSkill.icon,
                maxLevel: sourceSkill.maxLevel,
                source: sourceSkill.source,
                verified: sourceSkill.verified,

                effects: {
                  create: sourceSkill.effects.map((effect) => ({
                    effectType: effect.effectType,
                    target: effect.target,
                    value: effect.value,
                    unit: effect.unit,
                    condition: effect.condition,
                    description: effect.description,
                    level: effect.level,
                    sortOrder: effect.sortOrder,
                  })),
                },
              },
            });

            skillIdMap.set(sourceSkill.id, targetSkill.id);
          }

          // 7. 最后复制技能前置关系
          // 必须等所有技能都创建完，才能正确映射关联 ID
          for (const sourceSkill of sourceSkills) {
            const targetSkillId = skillIdMap.get(sourceSkill.id);

            if (!targetSkillId) {
              throw new ConflictException('技能 ID 映射失败');
            }

            for (const prerequisite of sourceSkill.prerequisites) {
              const targetPrerequisiteId = skillIdMap.get(
                prerequisite.prerequisiteSkillId,
              );

              if (!targetPrerequisiteId) {
                throw new ConflictException(
                  `技能「${sourceSkill.name}」引用了源版本以外的前置技能`,
                );
              }

              await tx.skillPrerequisite.create({
                data: {
                  skillId: targetSkillId,
                  prerequisiteSkillId: targetPrerequisiteId,
                  requiredLevel: prerequisite.requiredLevel,
                },
              });
            }
          }

          // 8. 返回目标版本
          return {
            ...targetVersion,
            copied: {
              equipmentSets: sourceSets.length,
              equipmentSetBonuses: sourceSets.reduce(
                (total, item) => total + item.bonuses.length,
                0,
              ),
              equipments: sourceEquipments.length,
              equipmentStats: sourceEquipments.reduce(
                (total, item) => total + item.stats.length,
                0,
              ),
              equipmentAffixes: sourceEquipments.reduce(
                (total, item) => total + item.affixes.length,
                0,
              ),
              skills: sourceSkills.length,
              skillEffects: sourceSkills.reduce(
                (total, item) => total + item.effects.length,
                0,
              ),
              skillPrerequisites: sourceSkills.reduce(
                (total, item) => total + item.prerequisites.length,
                0,
              ),
            },
          };
        },
        {
          maxWait: 5000,
          timeout: 30000,
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        },
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('该游戏版本号已经存在');
      }

      throw error;
    }
  }
}
