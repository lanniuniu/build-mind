import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service.js';
import { CreateBuildDto } from './dto/create-build.dto.js';
import { UpdateBuildDto } from './dto/update-build.dto.js';
import { QueryBuildDto } from './dto/query-build.dto.js';
import { SetBuildEquipmentsDto } from './dto/set-build-equipments.dto.js';
import { UpsertBuildEquipmentDto } from './dto/upsert-build-equipment.dto.js';
import { SetBuildSkillsDto } from './dto/set-build-skills.dto.js';
import { UpsertBuildSkillDto } from './dto/upsert-build-skill.dto.js';
import { BuildValidatorService } from './build-validator.service.js';
import { CopyBuildDto } from './dto/copy-build.dto.js';
import { BuildRevisionService } from './build-revision.service.js';
import { BuildCandidate } from './types/build-candidate.types.js';
import { Prisma } from '../../generated/prisma/client.js';

@Injectable()
export class BuildsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly buildValidatorService: BuildValidatorService,
    private readonly buildRevisionService: BuildRevisionService,
  ) {}

  private static readonly MAX_BUILDS = 100;

  /**
   * 全局 Build 容量保护。
   *
   * 通过锁定 Game 表的第一条记录，
   * 确保所有 Build 创建事务串行检查容量。
   */
  private async assertBuildCapacity(
    tx: Prisma.TransactionClient,
  ): Promise<void> {
    await tx.$queryRaw`
    SELECT id
    FROM \`Game\`
    ORDER BY id
    LIMIT 1
    FOR UPDATE
  `;

    const count = await tx.build.count();

    if (count >= BuildsService.MAX_BUILDS) {
      throw new ConflictException({
        code: 'BUILD_LIMIT_REACHED',
        message:
          'Build 数量已达到系统上限（100 个），请删除不需要的 Build 后重试',
        limit: BuildsService.MAX_BUILDS,
        current: count,
      });
    }
  }

  async createFromCandidate(
    gameId: string,
    versionId: string,
    input: {
      name: string;
      description?: string;
      candidate: BuildCandidate;
    },
  ) {
    const name = input.name.trim();

    if (!name) {
      throw new BadRequestException('Build 名称不能为空');
    }

    const candidate = input.candidate;

    if (candidate.gameVersionId !== versionId) {
      throw new BadRequestException({
        code: 'BUILD_VERSION_MISMATCH',
        message: '候选 Build 的游戏版本与请求版本不一致',
      });
    }

    // 保存前重新执行候选校验。
    const validation =
      await this.buildValidatorService.validateCandidate(candidate);

    if (!validation.valid) {
      throw new BadRequestException({
        code: 'BUILD_CANDIDATE_INVALID',
        message: '候选 Build 校验未通过，无法保存',
        validation,
      });
    }

    const buildId = await this.prisma.$transaction(async (tx) => {
      await this.assertBuildCapacity(tx);

      // 防止通过 URL 传入其他游戏的版本 ID。
      const version = await tx.gameVersion.findFirst({
        where: {
          id: versionId,
          gameId,
        },
        select: { id: true },
      });

      if (!version) {
        throw new BadRequestException({
          code: 'GAME_VERSION_MISMATCH',
          message: '游戏版本不存在或不属于当前游戏',
        });
      }

      const build = await tx.build.create({
        data: {
          name,
          description: input.description?.trim() || undefined,
          version: {
            connect: { id: versionId },
          },
        },
        select: { id: true },
      });

      if (candidate.equipments.length > 0) {
        await tx.buildEquipment.createMany({
          data: candidate.equipments.map((item) => ({
            buildId: build.id,
            equipmentId: item.equipmentId,
            slot: item.slot,
            slotIndex: item.slotIndex,
          })),
        });
      }

      // 必须在装备写入后创建，确保 Revision 快照包含装备。
      await this.buildRevisionService.createRevision(
        tx,
        build.id,
        'create',
        '由 Agent 构筑规划创建',
      );

      return build.id;
    });

    return {
      build: await this.findOne(buildId),
      validation,
    };
  }

  // 创建 Build
  async create(dto: CreateBuildDto) {
    const gameVersion = await this.prisma.gameVersion.findUnique({
      where: {
        id: dto.gameVersionId,
      },
    });

    if (!gameVersion) {
      throw new BadRequestException('游戏版本不存在');
    }

    return this.prisma.$transaction(async (tx) => {
      await this.assertBuildCapacity(tx);
      // 1. 创建 Build
      const build = await tx.build.create({
        data: {
          name: dto.name,
          description: dto.description,
          version: {
            connect: {
              id: dto.gameVersionId,
            },
          },
        },
      });

      // 2. 创建初始 Revision
      await this.buildRevisionService.createRevision(
        tx,
        build.id,
        'create',
        '创建初始 Build',
      );

      return build;
    });
  }

  // Build 列表
  async findAll(query: QueryBuildDto) {
    const { gameVersionId, status, keyword, page = 1, pageSize = 20 } = query;

    const where = {
      ...(gameVersionId ? { gameVersionId } : {}),
      ...(status ? { status } : {}),
      ...(keyword
        ? {
            name: {
              contains: keyword,
            },
          }
        : {}),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.build.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: {
          updatedAt: 'desc',
        },
        include: {
          version: {
            select: {
              id: true,
              version: true,
              name: true,
              game: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                },
              },
            },
          },
          _count: {
            select: {
              equipments: true,
              skills: true,
            },
          },
        },
      }),
      this.prisma.build.count({ where }),
    ]);

    return {
      data,
      meta: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    };
  }

  // Build 详情
  async findOne(id: string) {
    const build = await this.prisma.build.findUnique({
      where: { id },
      include: {
        version: {
          include: {
            game: {
              select: {
                id: true,
                name: true,
                slug: true,
              },
            },
          },
        },
        equipments: {
          orderBy: [{ slot: 'asc' }, { slotIndex: 'asc' }],
          include: {
            equipment: {
              include: {
                stats: {
                  orderBy: { sortOrder: 'asc' },
                },
                affixes: {
                  orderBy: { sortOrder: 'asc' },
                },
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
                effects: {
                  orderBy: { sortOrder: 'asc' },
                },
                prerequisites: {
                  include: {
                    prerequisiteSkill: {
                      select: {
                        id: true,
                        name: true,
                        slug: true,
                        maxLevel: true,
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

    return build;
  }

  // 修改 Build 基础信息
  async update(id: string, dto: UpdateBuildDto) {
    await this.ensureExists(id);

    if (dto.status === 'published') {
      const result = await this.buildValidatorService.validate(id);

      if (!result.valid) {
        throw new BadRequestException({
          message: 'Build 校验未通过，无法发布',
          validation: result,
        });
      }
    }

    return this.prisma.$transaction(async (tx) => {
      // 1. 更新 Build
      const build = await tx.build.update({
        where: { id },
        data: {
          ...(dto.name !== undefined ? { name: dto.name } : {}),
          ...(dto.description !== undefined
            ? { description: dto.description }
            : {}),
          ...(dto.status !== undefined ? { status: dto.status as any } : {}),
        },
      });

      // 2. 创建 Revision
      await this.buildRevisionService.createRevision(
        tx,
        id,
        'update',
        '修改 Build 基本信息',
      );

      return build;
    });
  }

  // 删除 Build
  async remove(id: string) {
    await this.ensureExists(id);

    await this.prisma.build.delete({
      where: { id },
    });

    return {
      success: true,
      message: 'Build 删除成功',
    };
  }

  private async ensureExists(id: string) {
    const build = await this.prisma.build.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!build) {
      throw new NotFoundException('Build 不存在');
    }

    return build;
  }

  async setEquipments(buildId: string, dto: SetBuildEquipmentsDto) {
    return this.prisma.$transaction(async (tx) => {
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

      const equipmentIds = dto.equipments.map((item) => item.equipmentId);

      if (new Set(equipmentIds).size !== equipmentIds.length) {
        throw new BadRequestException('同一件装备不能重复添加');
      }

      const slotKeys = dto.equipments.map(
        (item) => `${item.slot}:${item.slotIndex}`,
      );

      if (new Set(slotKeys).size !== slotKeys.length) {
        throw new BadRequestException('同一装备槽位不能重复配置');
      }

      const equipments = await tx.equipment.findMany({
        where: {
          id: { in: equipmentIds },
          gameVersionId: build.gameVersionId,
        },
        select: {
          id: true,
          name: true,
          slot: true,
        },
      });

      if (equipments.length !== equipmentIds.length) {
        throw new BadRequestException(
          '部分装备不存在，或不属于当前 Build 的游戏版本',
        );
      }

      const equipmentMap = new Map(equipments.map((item) => [item.id, item]));

      for (const item of dto.equipments) {
        const equipment = equipmentMap.get(item.equipmentId);

        if (!equipment || equipment.slot !== item.slot) {
          throw new BadRequestException(
            `装备 ${equipment?.name ?? item.equipmentId} 的槽位不匹配`,
          );
        }
      }

      await tx.buildEquipment.deleteMany({
        where: { buildId },
      });

      if (dto.equipments.length > 0) {
        await tx.buildEquipment.createMany({
          data: dto.equipments.map((item) => ({
            buildId,
            equipmentId: item.equipmentId,
            slot: item.slot,
            slotIndex: item.slotIndex,
          })),
        });
      }

      const result = await tx.buildEquipment.findMany({
        where: { buildId },
        orderBy: [{ slot: 'asc' }, { slotIndex: 'asc' }],
        include: {
          equipment: true,
        },
      });

      // 创建 Revision
      await this.buildRevisionService.createRevision(
        tx,
        buildId,
        'equipment_update',
        '批量修改装备配置',
      );

      return result;
    });
  }

  async upsertEquipment(buildId: string, dto: UpsertBuildEquipmentDto) {
    const build = await this.prisma.build.findUnique({
      where: { id: buildId },
      select: {
        id: true,
        gameVersionId: true,
      },
    });

    if (!build) {
      throw new NotFoundException('Build 不存在');
    }

    const equipment = await this.prisma.equipment.findFirst({
      where: {
        id: dto.equipmentId,
        gameVersionId: build.gameVersionId,
      },
      select: {
        id: true,
        name: true,
        slot: true,
      },
    });

    if (!equipment) {
      throw new BadRequestException(
        '装备不存在，或不属于当前 Build 的游戏版本',
      );
    }

    if (equipment.slot !== dto.slot) {
      throw new BadRequestException('装备槽位不匹配');
    }

    const slotIndex = dto.slotIndex ?? 1;

    return this.prisma.$transaction(async (tx) => {
      // 防止同一装备在另一个槽位重复出现
      await tx.buildEquipment.deleteMany({
        where: {
          buildId,
          equipmentId: dto.equipmentId,
          NOT: {
            slot: dto.slot,
            slotIndex,
          },
        },
      });

      const result = await tx.buildEquipment.upsert({
        where: {
          buildId_slot_slotIndex: {
            buildId,
            slot: dto.slot,
            slotIndex,
          },
        },
        create: {
          buildId,
          equipmentId: dto.equipmentId,
          slot: dto.slot,
          slotIndex,
        },
        update: {
          equipmentId: dto.equipmentId,
        },
        include: {
          equipment: true,
        },
      });

      await this.buildRevisionService.createRevision(
        tx,
        buildId,
        'equipment_update',
        '添加或修改装备',
      );

      return result;
    });
  }

  async removeEquipment(buildId: string, equipmentId: string) {
    return this.prisma.$transaction(async (tx) => {
      const result = await tx.buildEquipment.deleteMany({
        where: {
          buildId,
          equipmentId,
        },
      });

      if (result.count === 0) {
        throw new NotFoundException('该 Build 中不存在这件装备');
      }

      await this.buildRevisionService.createRevision(
        tx,
        buildId,
        'equipment_update',
        '移除装备',
      );

      return {
        success: true,
        message: '装备移除成功',
      };
    });
  }

  async setSkills(buildId: string, dto: SetBuildSkillsDto) {
    return this.prisma.$transaction(async (tx) => {
      // 1. 查询 Build 是否存在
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

      // 2. 提取技能 ID
      const skillIds = dto.skills.map((item) => item.skillId);

      // 3. 检查是否有重复技能
      if (new Set(skillIds).size !== skillIds.length) {
        throw new BadRequestException('同一个技能不能重复添加');
      }

      // 4. 查询技能，确保技能属于当前 Build 的游戏版本
      const skills = await tx.skill.findMany({
        where: {
          id: { in: skillIds },
          gameVersionId: build.gameVersionId,
        },
        select: {
          id: true,
          name: true,
          maxLevel: true,
        },
      });

      if (skills.length !== skillIds.length) {
        throw new BadRequestException(
          '部分技能不存在，或不属于当前 Build 的游戏版本',
        );
      }

      // 5. 建立技能 Map，方便后续校验
      const skillMap = new Map(skills.map((item) => [item.id, item]));

      // 6. 检查技能等级
      for (const item of dto.skills) {
        const skill = skillMap.get(item.skillId);

        if (!skill || item.level > skill.maxLevel) {
          throw new BadRequestException(
            `技能 ${skill?.name ?? item.skillId} 的等级超出范围`,
          );
        }
      }

      // 7. 删除 Build 原有的技能配置
      await tx.buildSkill.deleteMany({
        where: { buildId },
      });

      // 8. 批量创建新的技能配置
      if (dto.skills.length > 0) {
        await tx.buildSkill.createMany({
          data: dto.skills.map((item) => ({
            buildId,
            skillId: item.skillId,
            level: item.level,
          })),
        });
      }

      // 9. 查询更新后的技能配置
      const result = await tx.buildSkill.findMany({
        where: { buildId },
        include: {
          skill: true,
        },
      });

      // 10. 创建 Build Revision
      await this.buildRevisionService.createRevision(
        tx,
        buildId,
        'skill_update',
        '批量修改技能配置',
      );

      // 11. 返回更新结果
      return result;
    });
  }

  async upsertSkill(buildId: string, dto: UpsertBuildSkillDto) {
    const build = await this.prisma.build.findUnique({
      where: { id: buildId },
      select: {
        id: true,
        gameVersionId: true,
      },
    });

    if (!build) {
      throw new NotFoundException('Build 不存在');
    }

    const skill = await this.prisma.skill.findFirst({
      where: {
        id: dto.skillId,
        gameVersionId: build.gameVersionId,
      },
      select: {
        id: true,
        name: true,
        maxLevel: true,
      },
    });

    if (!skill) {
      throw new BadRequestException(
        '技能不存在，或不属于当前 Build 的游戏版本',
      );
    }

    if (dto.level > skill.maxLevel) {
      throw new BadRequestException(`技能等级不能超过 ${skill.maxLevel}`);
    }

    return this.prisma.$transaction(async (tx) => {
      const result = await tx.buildSkill.upsert({
        where: {
          buildId_skillId: {
            buildId,
            skillId: dto.skillId,
          },
        },
        create: {
          buildId,
          skillId: dto.skillId,
          level: dto.level,
        },
        update: {
          level: dto.level,
        },
        include: {
          skill: true,
        },
      });

      await this.buildRevisionService.createRevision(
        tx,
        buildId,
        'skill_update',
        '添加或修改技能',
      );

      return result;
    });
  }

  async removeSkill(buildId: string, skillId: string) {
    return this.prisma.$transaction(async (tx) => {
      const result = await tx.buildSkill.deleteMany({
        where: {
          buildId,
          skillId,
        },
      });

      if (result.count === 0) {
        throw new NotFoundException('该 Build 中不存在这个技能');
      }

      await this.buildRevisionService.createRevision(
        tx,
        buildId,
        'skill_update',
        '移除技能',
      );

      return {
        success: true,
        message: '技能移除成功',
      };
    });
  }

  async copy(id: string, dto: CopyBuildDto) {
    const source = await this.prisma.build.findUnique({
      where: { id },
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

    if (!source) {
      throw new NotFoundException('Build 不存在');
    }

    const name = dto.name?.trim() || `${source.name}（副本）`;

    if (!name) {
      throw new BadRequestException('Build 名称不能为空');
    }

    return this.prisma.$transaction(
      async (tx) => {
        await this.assertBuildCapacity(tx);
        const build = await tx.build.create({
          data: {
            gameVersionId: source.gameVersionId,
            name,
            description: source.description,
            status: 'draft',

            equipments: {
              create: source.equipments.map((item) => ({
                equipmentId: item.equipmentId,
                slot: item.slot,
                slotIndex: item.slotIndex,
              })),
            },

            skills: {
              create: source.skills.map((item) => ({
                skillId: item.skillId,
                level: item.level,
              })),
            },
          },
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

        // 创建副本的初始 Revision
        await this.buildRevisionService.createRevision(
          tx,
          build.id,
          'copy',
          `从 Build ${source.name} 复制`,
        );

        return build;
      },
      {
        isolationLevel: 'Serializable',
      },
    );
  }
}
