import { Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service.js';

import {
  BuildValidationIssue,
  BuildValidationResult,
} from './types/build-validation.types.js';
import { Prisma } from '@/src/generated/prisma/client.js';
import type { BuildCandidate } from './types/build-candidate.types.js';

@Injectable()
export class BuildValidatorService {
  constructor(private readonly prisma: PrismaService) {}

  async validate(
    buildId: string,
    db: PrismaService | Prisma.TransactionClient = this.prisma,
  ): Promise<BuildValidationResult> {
    const build = await db.build.findUnique({
      where: { id: buildId },
      include: {
        version: true,
        equipments: {
          include: {
            equipment: {
              include: {
                set: {
                  include: {
                    bonuses: true,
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
                prerequisites: {
                  include: {
                    prerequisiteSkill: true,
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

    const issues: BuildValidationIssue[] = [];

    this.validateEquipments(build, issues);
    this.validateSkills(build, issues);
    this.validateSetBonuses(build, issues);

    const errorCount = issues.filter(
      (item) => item.severity === 'error',
    ).length;

    const warningCount = issues.filter(
      (item) => item.severity === 'warning',
    ).length;

    return {
      valid: errorCount === 0,
      totalIssues: issues.length,
      errorCount,
      warningCount,
      issues,
    };
  }

  // ==============================
  // 装备校验
  // ==============================

  private validateEquipments(build: any, issues: BuildValidationIssue[]) {
    const equipmentIds = new Set<string>();
    const slotKeys = new Set<string>();

    for (const item of build.equipments) {
      const equipment = item.equipment;

      if (equipmentIds.has(equipment.id)) {
        issues.push({
          code: 'DUPLICATE_EQUIPMENT',
          severity: 'error',
          message: `装备 ${equipment.name} 被重复配置`,
          path: `equipments.${equipment.id}`,
        });
      }

      equipmentIds.add(equipment.id);

      if (item.slot !== equipment.slot) {
        issues.push({
          code: 'EQUIPMENT_SLOT_MISMATCH',
          severity: 'error',
          message: `装备 ${equipment.name} 的配置槽位与实际槽位不一致`,
          path: `equipments.${equipment.id}`,
        });
      }

      if (![1, 2].includes(item.slotIndex)) {
        issues.push({
          code: 'INVALID_SLOT_INDEX',
          severity: 'error',
          message: `装备 ${equipment.name} 的槽位位置不合法`,
          path: `equipments.${equipment.id}`,
        });
      }

      const slotKey = `${item.slot}:${item.slotIndex}`;

      if (slotKeys.has(slotKey)) {
        issues.push({
          code: 'DUPLICATE_SLOT',
          severity: 'error',
          message: `装备槽位 ${slotKey} 被重复占用`,
          path: `equipments.${slotKey}`,
        });
      }

      slotKeys.add(slotKey);

      if (equipment.gameVersionId !== build.gameVersionId) {
        issues.push({
          code: 'EQUIPMENT_VERSION_MISMATCH',
          severity: 'error',
          message: `装备 ${equipment.name} 不属于当前 Build 的游戏版本`,
          path: `equipments.${equipment.id}`,
        });
      }
    }
  }

  // ==============================
  // 技能校验
  // ==============================

  private validateSkills(build: any, issues: BuildValidationIssue[]) {
    const selectedSkills = new Map<string, number>();

    for (const item of build.skills) {
      selectedSkills.set(item.skillId, item.level);

      if (item.skill.gameVersionId !== build.gameVersionId) {
        issues.push({
          code: 'SKILL_VERSION_MISMATCH',
          severity: 'error',
          message: `技能 ${item.skill.name} 不属于当前 Build 的游戏版本`,
          path: `skills.${item.skillId}`,
        });
      }

      if (item.level < 1 || item.level > item.skill.maxLevel) {
        issues.push({
          code: 'INVALID_SKILL_LEVEL',
          severity: 'error',
          message: `技能 ${item.skill.name} 等级不合法`,
          path: `skills.${item.skillId}`,
        });
      }
    }

    for (const item of build.skills) {
      for (const prerequisite of item.skill.prerequisites) {
        const selectedLevel = selectedSkills.get(
          prerequisite.prerequisiteSkillId,
        );

        if (
          selectedLevel === undefined ||
          selectedLevel < prerequisite.requiredLevel
        ) {
          issues.push({
            code: 'SKILL_PREREQUISITE_NOT_MET',
            severity: 'error',
            message:
              `技能 ${item.skill.name} 需要前置技能 ` +
              `${prerequisite.prerequisiteSkill.name} ` +
              `达到 ${prerequisite.requiredLevel} 级`,
            path: `skills.${item.skillId}`,
          });
        }
      }
    }
  }

  // ==============================
  // 套装效果校验
  // ==============================

  private validateSetBonuses(build: any, issues: BuildValidationIssue[]) {
    const setCounts = new Map<
      string,
      {
        name: string;
        count: number;
        bonuses: {
          id: string;
          requiredCount: number;
          name: string;
        }[];
      }
    >();

    for (const item of build.equipments) {
      const set = item.equipment.set;

      if (!set) {
        continue;
      }

      const current = setCounts.get(set.id) ?? {
        name: set.name,
        count: 0,
        bonuses: set.bonuses,
      };

      current.count += 1;
      setCounts.set(set.id, current);
    }

    for (const [setId, data] of setCounts) {
      for (const bonus of data.bonuses) {
        if (data.count < bonus.requiredCount) {
          issues.push({
            code: 'SET_BONUS_NOT_ACTIVATED',
            severity: 'warning',
            message:
              `${data.name} 的套装效果「${bonus.name}」需要 ` +
              `${bonus.requiredCount} 件，目前只有 ${data.count} 件`,
            path: `equipments.sets.${setId}`,
          });
        }
      }
    }
  }

  async validateCandidate(
    candidate: BuildCandidate,
    db: PrismaService | Prisma.TransactionClient = this.prisma,
  ): Promise<BuildValidationResult> {
    const equipmentIds = [
      ...new Set(candidate.equipments.map((item) => item.equipmentId)),
    ];

    const equipments = await db.equipment.findMany({
      where: {
        id: {
          in: equipmentIds,
        },
      },
      include: {
        set: {
          include: {
            bonuses: true,
          },
        },
      },
    });

    const equipmentMap = new Map(
      equipments.map((equipment) => [equipment.id, equipment]),
    );

    const issues: BuildValidationIssue[] = [];

    const normalizedEquipments = candidate.equipments.flatMap((item) => {
      const equipment = equipmentMap.get(item.equipmentId);

      if (!equipment) {
        issues.push({
          code: 'EQUIPMENT_NOT_FOUND',
          severity: 'error',
          message: `装备 ${item.equipmentId} 不存在`,
          path: `equipments.${item.equipmentId}`,
        });

        return [];
      }

      return [
        {
          ...item,
          equipment,
        },
      ];
    });

    const normalizedCandidate = {
      gameVersionId: candidate.gameVersionId,
      equipments: normalizedEquipments,
    };

    this.validateEquipments(normalizedCandidate, issues);
    this.validateSetBonuses(normalizedCandidate, issues);

    const errorCount = issues.filter(
      (item) => item.severity === 'error',
    ).length;

    const warningCount = issues.filter(
      (item) => item.severity === 'warning',
    ).length;

    return {
      valid: errorCount === 0,
      totalIssues: issues.length,
      errorCount,
      warningCount,
      issues,
    };
  }
}
