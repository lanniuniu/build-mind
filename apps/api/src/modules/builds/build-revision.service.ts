import { Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '@/src/prisma/prisma.service.js';
import { BuildSnapshot } from './types/build-snapshot.type.js';
import { Prisma } from '@/src/generated/prisma/client.js';

@Injectable()
export class BuildRevisionService {
  constructor(private readonly prisma: PrismaService) {}

  async createRevision(
    tx: Prisma.TransactionClient,
    buildId: string,
    changeType = 'manual',
    changeSummary?: string,
  ) {
    const build = await tx.build.findUnique({
      where: { id: buildId },
      include: {
        equipments: {
          select: {
            equipmentId: true,
            slot: true,
            slotIndex: true,
          },
        },
        skills: {
          select: {
            skillId: true,
            level: true,
          },
        },
      },
    });

    if (!build) {
      throw new NotFoundException('Build 不存在');
    }

    const snapshot: BuildSnapshot = {
      name: build.name,
      description: build.description,
      status: build.status,
      equipments: build.equipments,
      skills: build.skills,
    };

    const latest = await tx.buildRevision.findFirst({
      where: { buildId },
      orderBy: { revision: 'desc' },
      select: { revision: true },
    });

    const revision = (latest?.revision ?? 0) + 1;

    return tx.buildRevision.create({
      data: {
        buildId,
        revision,
        name: build.name,
        description: build.description,
        status: build.status,
        snapshot: snapshot as any,
        changeType,
        changeSummary,
      },
    });
  }

  async findAll(buildId: string) {
    const build = await this.prisma.build.findUnique({
      where: { id: buildId },
      select: { id: true },
    });

    if (!build) {
      throw new NotFoundException('Build 不存在');
    }

    return this.prisma.buildRevision.findMany({
      where: { buildId },
      orderBy: { revision: 'desc' },
    });
  }

  async findOne(buildId: string, revisionId: string) {
    const revision = await this.prisma.buildRevision.findFirst({
      where: {
        id: revisionId,
        buildId,
      },
    });

    if (!revision) {
      throw new NotFoundException('Build 历史版本不存在');
    }

    return revision;
  }

  async compare(
    buildId: string,
    fromRevisionId: string,
    toRevisionId: string,
  ) {
    const [from, to] = await Promise.all([
      this.findOne(buildId, fromRevisionId),
      this.findOne(buildId, toRevisionId),
    ]);
  
    const before = from.snapshot as unknown as BuildSnapshot;
    const after = to.snapshot as unknown as BuildSnapshot;
  
    // 1. 比较基本信息
    const basic: Record<string, any> = {};
  
    if (before.name !== after.name) {
      basic.name = {
        before: before.name,
        after: after.name,
      };
    }
  
    if (before.description !== after.description) {
      basic.description = {
        before: before.description,
        after: after.description,
      };
    }
  
    if (before.status !== after.status) {
      basic.status = {
        before: before.status,
        after: after.status,
      };
    }
  
    // 2. 比较装备
    // 用 slot + slotIndex 作为装备位置的唯一标识
    const equipmentKey = (item: BuildSnapshot['equipments'][number]) =>
      `${item.slot}:${item.slotIndex}`;
  
    const beforeEquipmentMap = new Map(
      before.equipments.map((item) => [
        equipmentKey(item),
        item,
      ]),
    );
  
    const afterEquipmentMap = new Map(
      after.equipments.map((item) => [
        equipmentKey(item),
        item,
      ]),
    );
  
    const addedEquipments: typeof before.equipments = [];
    const removedEquipments: typeof before.equipments = [];
  
    const changedEquipments: {
      slot: string;
      slotIndex: number;
      before: typeof before.equipments[number];
      after: typeof after.equipments[number];
    }[] = [];
  
    for (const [key, item] of afterEquipmentMap) {
      const oldItem = beforeEquipmentMap.get(key);
  
      if (!oldItem) {
        addedEquipments.push(item);
      } else if (oldItem.equipmentId !== item.equipmentId) {
        changedEquipments.push({
          slot: item.slot,
          slotIndex: item.slotIndex,
          before: oldItem,
          after: item,
        });
      }
    }
  
    for (const [key, item] of beforeEquipmentMap) {
      if (!afterEquipmentMap.has(key)) {
        removedEquipments.push(item);
      }
    }
  
    // 3. 比较技能
    const beforeSkillMap = new Map(
      before.skills.map((item) => [
        item.skillId,
        item.level,
      ]),
    );
  
    const afterSkillMap = new Map(
      after.skills.map((item) => [
        item.skillId,
        item.level,
      ]),
    );
  
    const addedSkills: typeof before.skills = [];
    const removedSkills: typeof before.skills = [];
  
    const changedSkills: {
      skillId: string;
      before: number;
      after: number;
    }[] = [];
  
    for (const [skillId, level] of afterSkillMap) {
      const oldLevel = beforeSkillMap.get(skillId);
  
      if (oldLevel === undefined) {
        addedSkills.push({ skillId, level });
      } else if (oldLevel !== level) {
        changedSkills.push({
          skillId,
          before: oldLevel,
          after: level,
        });
      }
    }
  
    for (const [skillId, level] of beforeSkillMap) {
      if (!afterSkillMap.has(skillId)) {
        removedSkills.push({ skillId, level });
      }
    }
  
    // 4. 统计变化数量
    const basicChanges = Object.keys(basic).length;
  
    const equipmentChanges =
      addedEquipments.length +
      removedEquipments.length +
      changedEquipments.length;
  
    const skillChanges =
      addedSkills.length +
      removedSkills.length +
      changedSkills.length;
  
    return {
      from: {
        id: from.id,
        revision: from.revision,
      },
      to: {
        id: to.id,
        revision: to.revision,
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
  
      summary: {
        totalChanges:
          basicChanges + equipmentChanges + skillChanges,
        equipmentChanges,
        skillChanges,
        basicChanges,
      },
    };
  }
}
