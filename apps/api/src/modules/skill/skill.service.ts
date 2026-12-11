import {
    ConflictException,
    Injectable,
    NotFoundException,
  } from '@nestjs/common';
  
  import { Prisma } from '@/src/generated/prisma/client.js';
  import { PrismaService } from '@/src/prisma/prisma.service.js';
  
  import { CreateSkillDto } from './dto/create-skill.dto.js';
  import { UpdateSkillDto } from './dto/update-skill.dto.js';
  import { QuerySkillDto } from './dto/query-skill.dto.js';
  
  @Injectable()
  export class SkillsService {
    constructor(private readonly prisma: PrismaService) {}
  
    private readonly skillInclude = {
      effects: {
        orderBy: { sortOrder: 'asc' as const },
      },
      prerequisites: {
        include: {
          prerequisiteSkill: {
            select: {
              id: true,
              name: true,
              slug: true,
              category: true,
              maxLevel: true,
            },
          },
        },
      },
      requiredBy: {
        include: {
          skill: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
        },
      },
    };
  
    /**
     * 检查游戏版本是否属于指定游戏
     */
    private async ensureGameVersion(gameId: string, versionId: string) {
      const version = await this.prisma.gameVersion.findFirst({
        where: {
          id: versionId,
          gameId,
        },
        select: {
          id: true,
        },
      });
  
      if (!version) {
        throw new NotFoundException('游戏版本不存在');
      }
  
      return version;
    }
  
    /**
     * 检查技能是否属于指定游戏版本
     */
    private async ensureSkill(versionId: string, skillId: string) {
      const skill = await this.prisma.skill.findFirst({
        where: {
          id: skillId,
          gameVersionId: versionId,
        },
        select: {
          id: true,
        },
      });
  
      if (!skill) {
        throw new NotFoundException('技能不存在');
      }
  
      return skill;
    }
  
    /**
     * 检查前置技能是否合法
     */
    private async validatePrerequisites(
      versionId: string,
      prerequisites: {
        prerequisiteSkillId: string;
        requiredLevel: number;
      }[],
      currentSkillId?: string,
    ) {
      const ids = prerequisites.map((item) => item.prerequisiteSkillId);
  
      // 不允许重复的前置技能
      if (new Set(ids).size !== ids.length) {
        throw new ConflictException('前置技能不能重复');
      }
  
      // 不允许技能依赖自身
      if (currentSkillId && ids.includes(currentSkillId)) {
        throw new ConflictException('技能不能将自身设置为前置技能');
      }
  
      if (ids.length === 0) return;
  
      const skills = await this.prisma.skill.findMany({
        where: {
          id: { in: ids },
          gameVersionId: versionId,
        },
        select: {
          id: true,
          maxLevel: true,
        },
      });
  
      if (skills.length !== ids.length) {
        throw new ConflictException('前置技能不存在或不属于当前游戏版本');
      }
  
      const skillMap = new Map(skills.map((skill) => [skill.id, skill]));
  
      for (const item of prerequisites) {
        const prerequisite = skillMap.get(item.prerequisiteSkillId);
  
        if (
          !prerequisite ||
          item.requiredLevel > prerequisite.maxLevel
        ) {
          throw new ConflictException('前置技能要求等级超过其最大等级');
        }
      }
    }
  
    /**
     * 技能列表
     */
    async findAll(
      gameId: string,
      versionId: string,
      query: QuerySkillDto,
    ) {
      await this.ensureGameVersion(gameId, versionId);
  
      const page = query.page ?? 1;
      const pageSize = query.pageSize ?? 20;
  
      const where: Prisma.SkillWhereInput = {
        gameVersionId: versionId,
  
        ...(query.keyword
          ? {
              OR: [
                { name: { contains: query.keyword } },
                { description: { contains: query.keyword } },
                { slug: { contains: query.keyword } },
              ],
            }
          : {}),
  
        ...(query.category ? { category: query.category } : {}),
        ...(query.weaponType ? { weaponType: query.weaponType } : {}),
        ...(query.verified !== undefined
          ? { verified: query.verified }
          : {}),
      };
  
      const [data, total] = await this.prisma.$transaction([
        this.prisma.skill.findMany({
          where,
          include: this.skillInclude,
          orderBy: [{ name: 'asc' }, { createdAt: 'desc' }],
          skip: (page - 1) * pageSize,
          take: pageSize,
        }),
        this.prisma.skill.count({ where }),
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
  
    /**
     * 技能详情
     */
    async findOne(gameId: string, versionId: string, skillId: string) {
      await this.ensureGameVersion(gameId, versionId);
  
      const skill = await this.prisma.skill.findFirst({
        where: {
          id: skillId,
          gameVersionId: versionId,
        },
        include: this.skillInclude,
      });
  
      if (!skill) {
        throw new NotFoundException('技能不存在');
      }
  
      return skill;
    }
  
    /**
     * 创建技能
     */
    async create(gameId: string, versionId: string, dto: CreateSkillDto) {
      await this.ensureGameVersion(gameId, versionId);
  
      const prerequisites = dto.prerequisites ?? [];
  
      await this.validatePrerequisites(versionId, prerequisites);
  
      try {
        return await this.prisma.skill.create({
          data: {
            gameVersionId: versionId,
            name: dto.name,
            slug: dto.slug,
            category: dto.category,
            weaponType: dto.weaponType,
            description: dto.description,
            icon: dto.icon,
            maxLevel: dto.maxLevel ?? 1,
            source: dto.source,
  
            effects: {
              create: (dto.effects ?? []).map((effect) => ({
                effectType: effect.effectType,
                target: effect.target,
                value: effect.value,
                unit: effect.unit,
                condition: effect.condition,
                description: effect.description,
                level: effect.level,
                sortOrder: effect.sortOrder ?? 0,
              })),
            },
  
            prerequisites: {
              create: prerequisites.map((item) => ({
                requiredLevel: item.requiredLevel ?? 1,
                prerequisiteSkill: {
                  connect: { id: item.prerequisiteSkillId },
                },
              })),
            },
          },
          include: this.skillInclude,
        });
      } catch (error) {
        this.handlePrismaError(error);
      }
    }
  
    /**
     * 修改技能
     */
    async update(
      gameId: string,
      versionId: string,
      skillId: string,
      dto: UpdateSkillDto,
    ) {
      await this.ensureGameVersion(gameId, versionId);
      await this.ensureSkill(versionId, skillId);
  
      if (dto.prerequisites !== undefined) {
        await this.validatePrerequisites(
          versionId,
          dto.prerequisites,
          skillId,
        );
      }
  
      const data: Prisma.SkillUpdateInput = {
        ...(dto.name !== undefined ? { name: dto.name } : {}),
        ...(dto.slug !== undefined ? { slug: dto.slug } : {}),
        ...(dto.category !== undefined ? { category: dto.category } : {}),
        ...(dto.weaponType !== undefined
          ? { weaponType: dto.weaponType }
          : {}),
        ...(dto.description !== undefined
          ? { description: dto.description }
          : {}),
        ...(dto.icon !== undefined ? { icon: dto.icon } : {}),
        ...(dto.maxLevel !== undefined
          ? { maxLevel: dto.maxLevel }
          : {}),
        ...(dto.source !== undefined ? { source: dto.source } : {}),
  
        ...(dto.effects !== undefined
          ? {
              effects: {
                deleteMany: {},
                create: dto.effects.map((effect) => ({
                  effectType: effect.effectType,
                  target: effect.target,
                  value: effect.value,
                  unit: effect.unit,
                  condition: effect.condition,
                  description: effect.description,
                  level: effect.level,
                  sortOrder: effect.sortOrder ?? 0,
                })),
              },
            }
          : {}),
  
        ...(dto.prerequisites !== undefined
          ? {
              prerequisites: {
                deleteMany: {},
                create: dto.prerequisites.map((item) => ({
                  requiredLevel: item.requiredLevel ?? 1,
                  prerequisiteSkill: {
                    connect: { id: item.prerequisiteSkillId },
                  },
                })),
              },
            }
          : {}),
      };
  
      try {
        return await this.prisma.skill.update({
          where: { id: skillId },
          data,
          include: this.skillInclude,
        });
      } catch (error) {
        this.handlePrismaError(error);
      }
    }
  
    /**
     * 删除技能
     */
    async remove(gameId: string, versionId: string, skillId: string) {
      await this.ensureGameVersion(gameId, versionId);
      await this.ensureSkill(versionId, skillId);
  
      await this.prisma.skill.delete({
        where: { id: skillId },
      });
  
      return {
        message: '技能删除成功',
      };
    }
  
    /**
     * Prisma 常见错误转换
     */
    private handlePrismaError(error: unknown): never {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError
      ) {
        if (error.code === 'P2002') {
          throw new ConflictException('该游戏版本下的技能 slug 已存在');
        }
  
        if (error.code === 'P2025') {
          throw new NotFoundException('技能不存在');
        }
      }
  
      throw error;
    }
  }