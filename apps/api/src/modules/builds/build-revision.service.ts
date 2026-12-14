import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '@/src/prisma/prisma.service.js';
import { BuildSnapshot } from './types/build-snapshot.type.js';
import { Prisma } from '@/src/generated/prisma/client.js';
import { BuildValidatorService } from './build-validator.service.js';
import { RestoreBuildRevisionDto } from './dto/restore-build-revision.dto.js';

@Injectable()
export class BuildRevisionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly buildValidatorService: BuildValidatorService,
  ) {}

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

  async compare(buildId: string, fromRevisionId: string, toRevisionId: string) {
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
      before.equipments.map((item) => [equipmentKey(item), item]),
    );

    const afterEquipmentMap = new Map(
      after.equipments.map((item) => [equipmentKey(item), item]),
    );

    const addedEquipments: typeof before.equipments = [];
    const removedEquipments: typeof before.equipments = [];

    const changedEquipments: {
      slot: string;
      slotIndex: number;
      before: (typeof before.equipments)[number];
      after: (typeof after.equipments)[number];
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
      before.skills.map((item) => [item.skillId, item.level]),
    );

    const afterSkillMap = new Map(
      after.skills.map((item) => [item.skillId, item.level]),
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
      addedSkills.length + removedSkills.length + changedSkills.length;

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
        totalChanges: basicChanges + equipmentChanges + skillChanges,
        equipmentChanges,
        skillChanges,
        basicChanges,
      },
    };
  }

  async restore(
    buildId: string,
    revisionId: string,
    dto: RestoreBuildRevisionDto,
  ) {
    return this.prisma.$transaction(
      async (tx) => {
        // 1. 查询当前 Build
        const build = await tx.build.findUnique({
          where: { id: buildId },
          select: {
            id: true,
            gameVersionId: true,
          },
        });
  
        if (!build) {
          throw new NotFoundException('Build 不存在');
        }
  
        // 2. 查询指定 Revision
        const revision = await tx.buildRevision.findFirst({
          where: {
            id: revisionId,
            buildId,
          },
        });
  
        if (!revision) {
          throw new NotFoundException('Build 历史版本不存在');
        }
  
        // 3. 读取快照
        const snapshot =
          revision.snapshot as unknown as BuildSnapshot;
  
        if (
          !snapshot ||
          !Array.isArray(snapshot.equipments) ||
          !Array.isArray(snapshot.skills) ||
          !snapshot.name
        ) {
          throw new BadRequestException('历史快照数据格式错误');
        }
  
        // 4. 替换 Build 基本信息
        await tx.build.update({
          where: { id: buildId },
          data: {
            name: snapshot.name,
            description: snapshot.description,
            status: snapshot.status,
          },
        });
  
        // 5. 替换装备配置
        await tx.buildEquipment.deleteMany({
          where: { buildId },
        });
  
        if (snapshot.equipments.length > 0) {
          await tx.buildEquipment.createMany({
            data: snapshot.equipments.map((item) => ({
              buildId,
              equipmentId: item.equipmentId,
              slot: item.slot,
              slotIndex: item.slotIndex,
            })),
          });
        }
  
        // 6. 替换技能配置
        await tx.buildSkill.deleteMany({
          where: { buildId },
        });
  
        if (snapshot.skills.length > 0) {
          await tx.buildSkill.createMany({
            data: snapshot.skills.map((item) => ({
              buildId,
              skillId: item.skillId,
              level: item.level,
            })),
          });
        }
  
        // 7. 使用同一个事务客户端执行校验
        const validation =
          await this.buildValidatorService.validate(buildId, tx);
  
        if (!validation.valid) {
          throw new BadRequestException({
            message: '历史构筑已不符合当前规则，无法恢复',
            validation,
          });
        }
  
        // 8. 创建一条新的 Revision
        const newRevision = await this.createRevision(
          tx,
          buildId,
          'restore',
          dto.changeSummary?.trim() ||
            `恢复到 Revision ${revision.revision}`,
        );
  
        // 9. 返回恢复后的结果
        const restoredBuild = await tx.build.findUnique({
          where: { id: buildId },
          include: {
            equipments: {
              include: {
                equipment: true,
              },
            },
            skills: {
              include: {
                skill: true,
              },
            },
            version: {
              include: {
                game: true,
              },
            },
          },
        });
  
        return {
          build: restoredBuild,
          restoredFrom: {
            revisionId: revision.id,
            revision: revision.revision,
          },
          newRevision,
          validation,
        };
      },
      {
        isolationLevel: 'Serializable',
      },
    );
  }
}
