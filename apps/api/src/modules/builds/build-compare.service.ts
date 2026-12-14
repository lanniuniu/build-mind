import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class BuildCompareService {
  constructor(private readonly prisma: PrismaService) {}

  async compare(sourceId: string, targetId: string) {
    if (sourceId === targetId) {
      throw new ConflictException('不能比较同一个 Build');
    }

    const [source, target] = await Promise.all([
      this.prisma.build.findUnique({
        where: { id: sourceId },
        include: {
          version: {
            select: {
              id: true,
              version: true,
              game: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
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
              skill: true,
            },
          },
        },
      }),

      this.prisma.build.findUnique({
        where: { id: targetId },
        include: {
          version: {
            select: {
              id: true,
              version: true,
              game: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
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
              skill: true,
            },
          },
        },
      }),
    ]);

    if (!source) {
      throw new NotFoundException('Source Build 不存在');
    }

    if (!target) {
      throw new NotFoundException('Target Build 不存在');
    }

    // 不同游戏版本的装备和技能可能不是同一套规则，
    // 第一版暂时只允许比较同一个 GameVersion。
    if (source.gameVersionId !== target.gameVersionId) {
      throw new ConflictException('只能比较同一个游戏版本下的 Build');
    }

    // 后续比较逻辑接在这里

    // 比较基本信息
    const basic: Record<string, unknown> = {};

    if (source.name !== target.name) {
      basic.name = {
        before: source.name,
        after: target.name,
      };
    }

    if (source.description !== target.description) {
      basic.description = {
        before: source.description,
        after: target.description,
      };
    }

    if (source.status !== target.status) {
      basic.status = {
        before: source.status,
        after: target.status,
      };
    }

    // 比较装备
    const equipmentKey = (item: { slot: string; slotIndex: number }) =>
      `${item.slot}:${item.slotIndex}`;

    const sourceEquipmentMap = new Map(
      source.equipments.map((item) => [equipmentKey(item), item]),
    );

    const targetEquipmentMap = new Map(
      target.equipments.map((item) => [equipmentKey(item), item]),
    );

    const addedEquipments = [];
    const removedEquipments = [];
    const changedEquipments = [];

    for (const [key, item] of targetEquipmentMap) {
      const oldItem = sourceEquipmentMap.get(key);

      if (!oldItem) {
        addedEquipments.push({
          slot: item.slot,
          slotIndex: item.slotIndex,
          equipmentId: item.equipmentId,
          equipmentName: item.equipment.name,
        });
      } else if (oldItem.equipmentId !== item.equipmentId) {
        changedEquipments.push({
          slot: item.slot,
          slotIndex: item.slotIndex,
          before: {
            equipmentId: oldItem.equipmentId,
            name: oldItem.equipment.name,
          },
          after: {
            equipmentId: item.equipmentId,
            name: item.equipment.name,
          },
        });
      }
    }

    for (const [key, item] of sourceEquipmentMap) {
      if (!targetEquipmentMap.has(key)) {
        removedEquipments.push({
          slot: item.slot,
          slotIndex: item.slotIndex,
          equipmentId: item.equipmentId,
          equipmentName: item.equipment.name,
        });
      }
    }

    // 比较技能
    const sourceSkillMap = new Map(
      source.skills.map((item) => [item.skillId, item]),
    );

    const targetSkillMap = new Map(
      target.skills.map((item) => [item.skillId, item]),
    );

    const addedSkills = [];
    const removedSkills = [];
    const changedSkills = [];

    for (const [skillId, item] of targetSkillMap) {
      const oldItem = sourceSkillMap.get(skillId);

      if (!oldItem) {
        addedSkills.push({
          skillId,
          skillName: item.skill.name,
          level: item.level,
        });
      } else if (oldItem.level !== item.level) {
        changedSkills.push({
          skillId,
          skillName: item.skill.name,
          before: oldItem.level,
          after: item.level,
        });
      }
    }

    for (const [skillId, item] of sourceSkillMap) {
      if (!targetSkillMap.has(skillId)) {
        removedSkills.push({
          skillId,
          skillName: item.skill.name,
          level: item.level,
        });
      }
    }

    // 统计比较
    function getSetCounts(
      equipments: {
        equipment: {
          set: {
            id: string;
            name: string;
            bonuses: {
              requiredCount: number;
            }[];
          } | null;
        };
      }[],
    ) {
      const map = new Map<
        string,
        {
          setId: string;
          setName: string;
          count: number;
          bonuses: { requiredCount: number }[];
        }
      >();

      for (const item of equipments) {
        const set = item.equipment.set;

        if (!set) continue;

        const current = map.get(set.id);

        if (current) {
          current.count++;
        } else {
          map.set(set.id, {
            setId: set.id,
            setName: set.name,
            count: 1,
            bonuses: set.bonuses,
          });
        }
      }

      return map;
    }
    const sourceSets = getSetCounts(source.equipments);
    const targetSets = getSetCounts(target.equipments);

    const allSetIds = new Set([...sourceSets.keys(), ...targetSets.keys()]);

    const changedSets = [];

    for (const setId of allSetIds) {
      const before = sourceSets.get(setId);
      const after = targetSets.get(setId);

      const sourceCount = before?.count ?? 0;
      const targetCount = after?.count ?? 0;

      const bonuses = after?.bonuses ?? before?.bonuses ?? [];

      const bonusChanges = bonuses
        .map((bonus) => ({
          requiredCount: bonus.requiredCount,
          activeBefore: sourceCount >= bonus.requiredCount,
          activeAfter: targetCount >= bonus.requiredCount,
        }))
        .filter((item) => item.activeBefore !== item.activeAfter);

      if (sourceCount !== targetCount || bonusChanges.length > 0) {
        changedSets.push({
          setId,
          setName: after?.setName ?? before?.setName ?? '',
          sourceCount,
          targetCount,
          bonusChanges,
        });
      }
    }

    const equipmentChanges =
      addedEquipments.length +
      removedEquipments.length +
      changedEquipments.length;

    const skillChanges =
      addedSkills.length + removedSkills.length + changedSkills.length;

    const setChanges = changedSets.length;
    const basicChanges = Object.keys(basic).length;

    return {
      source: {
        id: source.id,
        name: source.name,
        status: source.status,
        gameVersionId: source.gameVersionId,
      },

      target: {
        id: target.id,
        name: target.name,
        status: target.status,
        gameVersionId: target.gameVersionId,
      },

      basic,

      equipments: {
        added: addedEquipments,
        removed: removedEquipments,
        changed: changedEquipments,
      },

      skills: {
        added: addedSkills,
        removed: removedSkills,
        changed: changedSkills,
      },

      sets: {
        source: Array.from(sourceSets.values()),
        target: Array.from(targetSets.values()),
        changed: changedSets,
      },

      summary: {
        totalChanges:
          basicChanges + equipmentChanges + skillChanges + setChanges,

        basicChanges,
        equipmentChanges,
        skillChanges,
        setChanges,
      },
    };
  }
}
