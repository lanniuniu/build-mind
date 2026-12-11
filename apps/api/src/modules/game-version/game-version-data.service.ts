
import {
    Injectable,
    NotFoundException,
  } from '@nestjs/common';
  
  import { PrismaService } from '@/src/prisma/prisma.service.js';
  
  type ValidationIssue = {
    code: string;
    severity: 'error' | 'warning';
    message: string;
    entityId?: string;
  };
  
  @Injectable()
  export class GameVersionDataService {
    constructor(private readonly prisma: PrismaService) {}
  
    /**
     * 检查游戏版本是否存在
     */
    private async ensureVersion(gameId: string, versionId: string) {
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
  
    /**
     * 获取版本资料统计
     */
    async getSummary(gameId: string, versionId: string) {
      await this.ensureVersion(gameId, versionId);
  
      const [
        equipment,
        equipmentSets,
        equipmentStats,
        equipmentAffixes,
        equipmentSetBonuses,
        skills,
        skillEffects,
        skillPrerequisites,
      ] = await Promise.all([
        this.prisma.equipment.count({
          where: { gameVersionId: versionId },
        }),
        this.prisma.equipmentSet.count({
          where: { gameVersionId: versionId },
        }),
        this.prisma.equipmentStat.count({
          where: {
            equipment: { gameVersionId: versionId },
          },
        }),
        this.prisma.equipmentAffix.count({
          where: {
            equipment: { gameVersionId: versionId },
          },
        }),
        this.prisma.equipmentSetBonus.count({
          where: {
            set: { gameVersionId: versionId },
          },
        }),
        this.prisma.skill.count({
          where: { gameVersionId: versionId },
        }),
        this.prisma.skillEffect.count({
          where: {
            skill: { gameVersionId: versionId },
          },
        }),
        this.prisma.skillPrerequisite.count({
          where: {
            skill: { gameVersionId: versionId },
          },
        }),
      ]);
  
      return {
        equipment,
        equipmentSets,
        equipmentStats,
        equipmentAffixes,
        equipmentSetBonuses,
        skills,
        skillEffects,
        skillPrerequisites,
      };
    }
  
    /**
     * 校验版本资料
     */
    async validate(gameId: string, versionId: string) {
      await this.ensureVersion(gameId, versionId);
  
      const issues: ValidationIssue[] = [];
  
      // 1. 检查装备与套装是否属于同一个游戏版本
      const equipments = await this.prisma.equipment.findMany({
        where: {
          gameVersionId: versionId,
          setId: { not: null },
        },
        select: {
          id: true,
          name: true,
          set: {
            select: {
              id: true,
              name: true,
              gameVersionId: true,
            },
          },
        },
      });
  
      for (const equipment of equipments) {
        if (
          equipment.set &&
          equipment.set.gameVersionId !== versionId
        ) {
          issues.push({
            code: 'EQUIPMENT_SET_VERSION_MISMATCH',
            severity: 'error',
            message: `装备「${equipment.name}」关联了其他游戏版本的套装`,
            entityId: equipment.id,
          });
        }
      }
  
      // 2. 查询技能及其效果、前置技能
      const skills = await this.prisma.skill.findMany({
        where: { gameVersionId: versionId },
        select: {
          id: true,
          name: true,
          maxLevel: true,
          effects: {
            select: {
              id: true,
              level: true,
            },
          },
          prerequisites: {
            select: {
              id: true,
              requiredLevel: true,
              prerequisiteSkillId: true,
              prerequisiteSkill: {
                select: {
                  id: true,
                  name: true,
                  maxLevel: true,
                  gameVersionId: true,
                },
              },
            },
          },
        },
      });
  
      const skillIds = new Set(skills.map((skill) => skill.id));
  
      // 用于检查技能依赖循环
      const graph = new Map<string, string[]>();
  
      for (const skill of skills) {
        const dependencies: string[] = [];
  
        // 3. 检查技能效果等级
        for (const effect of skill.effects) {
          if (
            effect.level !== null &&
            (effect.level < 1 || effect.level > skill.maxLevel)
          ) {
            issues.push({
              code: 'SKILL_EFFECT_LEVEL_INVALID',
              severity: 'error',
              message: `技能「${skill.name}」的效果等级超过有效范围`,
              entityId: effect.id,
            });
          }
        }
  
        // 4. 检查技能前置关系
        for (const prerequisite of skill.prerequisites) {
          const target = prerequisite.prerequisiteSkill;
  
          if (!skillIds.has(target.id)) {
            issues.push({
              code: 'SKILL_PREREQUISITE_VERSION_MISMATCH',
              severity: 'error',
              message: `技能「${skill.name}」引用了其他游戏版本的前置技能`,
              entityId: prerequisite.id,
            });
            continue;
          }
  
          if (prerequisite.requiredLevel < 1) {
            issues.push({
              code: 'SKILL_PREREQUISITE_LEVEL_INVALID',
              severity: 'error',
              message: `技能「${skill.name}」的前置等级必须大于等于 1`,
              entityId: prerequisite.id,
            });
          } else if (prerequisite.requiredLevel > target.maxLevel) {
            issues.push({
              code: 'SKILL_PREREQUISITE_LEVEL_EXCEEDED',
              severity: 'error',
              message: `技能「${skill.name}」要求的前置技能等级超过其最大等级`,
              entityId: prerequisite.id,
            });
          }
  
          dependencies.push(target.id);
        }
  
        graph.set(skill.id, dependencies);
      }
  
      // 5. 检查技能依赖循环
      const state = new Map<string, number>();
      const path: string[] = [];
  
      const detectCycle = (skillId: string) => {
        state.set(skillId, 1);
        path.push(skillId);
  
        for (const dependencyId of graph.get(skillId) ?? []) {
          const dependencyState = state.get(dependencyId) ?? 0;
  
          if (dependencyState === 0) {
            detectCycle(dependencyId);
          } else if (dependencyState === 1) {
            const cycleStart = path.indexOf(dependencyId);
            const cycle = path.slice(cycleStart);
  
            issues.push({
              code: 'SKILL_PREREQUISITE_CYCLE',
              severity: 'error',
              message: `检测到技能前置关系循环：${cycle.join(' → ')} → ${dependencyId}`,
              entityId: skillId,
            });
          }
        }
  
        path.pop();
        state.set(skillId, 2);
      };
  
      for (const skill of skills) {
        if (!state.has(skill.id)) {
          detectCycle(skill.id);
        }
      }
  
      // 6. 检查套装效果所需件数
      const sets = await this.prisma.equipmentSet.findMany({
        where: { gameVersionId: versionId },
        select: {
          id: true,
          name: true,
          bonuses: {
            select: {
              id: true,
              requiredCount: true,
            },
          },
          _count: {
            select: { equipment: true },
          },
        },
      });
  
      for (const set of sets) {
        for (const bonus of set.bonuses) {
          if (bonus.requiredCount < 1) {
            issues.push({
              code: 'EQUIPMENT_SET_BONUS_COUNT_INVALID',
              severity: 'error',
              message: `套装「${set.name}」的效果所需件数必须大于 0`,
              entityId: bonus.id,
            });
          } else if (bonus.requiredCount > set._count.equipment) {
            issues.push({
              code: 'EQUIPMENT_SET_BONUS_COUNT_EXCEEDED',
              severity: 'warning',
              message: `套装「${set.name}」的效果需要 ${bonus.requiredCount} 件装备，但当前只有 ${set._count.equipment} 件`,
              entityId: bonus.id,
            });
          }
        }
      }
  
      const errorCount = issues.filter(
        (item) => item.severity === 'error',
      ).length;
  
      return {
        valid: errorCount === 0,
        totalIssues: issues.length,
        errorCount,
        warningCount: issues.length - errorCount,
        issues,
      };
    }
  }
  