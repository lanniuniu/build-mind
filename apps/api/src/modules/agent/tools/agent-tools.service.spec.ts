import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import { Test, type TestingModule } from '@nestjs/testing';

import { AppModule } from '../../../app.module.js';
import { PrismaService } from '@/src/prisma/prisma.service.js';
import { AgentToolsService } from './agent-tools.service.js';
import { BadRequestException } from '@nestjs/common';
import { SearchEquipmentInput } from './dto/search-equipment.input.js';

describe('AgentToolsService integration', () => {
  let moduleRef: TestingModule;

  let tools: AgentToolsService;
  let prisma: PrismaService;

  let context: {
    gameId: string;
    versionId: string;
  };

  let equipmentId: string;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    tools = moduleRef.get(AgentToolsService);
    prisma = moduleRef.get(PrismaService);

    // 先找一条真实装备
    const equipment = await prisma.equipment.findFirst({
      select: {
        id: true,
        gameVersionId: true,
      },
    });

    if (!equipment) {
      throw new Error('数据库中没有任何装备数据，请先导入装备数据');
    }

    // 根据装备所属版本获取游戏信息
    const version = await prisma.gameVersion.findUnique({
      where: {
        id: equipment.gameVersionId,
      },
      select: {
        id: true,
        gameId: true,
      },
    });

    if (!version) {
      throw new Error('装备所属的游戏版本不存在');
    }

    context = {
      gameId: version.gameId,
      versionId: version.id,
    };

    equipmentId = equipment.id;
  });

  afterAll(async () => {
    await moduleRef?.close();
  });

  it('searchEquipment: 搜索装备', async () => {
    const result = await tools.searchEquipment(context, {
      page: 1,
      pageSize: 5,
    });

    expect(result).toBeDefined();
    expect(result.success).toBe(true);

    if (!result.success) {
      throw new Error(result.error.message);
    }

    expect(Array.isArray(result.data.items)).toBe(true);
    expect(result.data.pagination).toBeDefined();
  });

  it('searchEquipmentSets: 搜索套装', async () => {
    const result = await tools.searchEquipmentSets(context, {});

    expect(result).toBeDefined();
    expect(result.success).toBe(true);

    if (!result.success) {
      throw new Error(result.error.message);
    }

    expect(Array.isArray(result.data.items)).toBe(true);
  });

  it('getEquipmentDetail: 查询装备详情', async () => {
    const result = await tools.getEquipmentDetail(context, {
      equipmentId,
    });

    expect(result).toBeDefined();
    expect(result.success).toBe(true);

    if (!result.success) {
      throw new Error(result.error.message);
    }

    expect(result.data.id).toBe(equipmentId);
  });

  it('searchEquipment: 非法分页参数返回 INVALID_ARGUMENT', async () => {
    const pageResult = await tools.searchEquipment(context, {
      page: 0,
    });

    expect(pageResult.success).toBe(false);

    if (!pageResult.success) {
      expect(pageResult.error.code).toBe('INVALID_ARGUMENT');
    }

    const pageSizeResult = await tools.searchEquipment(context, {
      pageSize: 21,
    });

    expect(pageSizeResult.success).toBe(false);

    if (!pageSizeResult.success) {
      expect(pageSizeResult.error.code).toBe('INVALID_ARGUMENT');
    }
  });

  it('searchEquipment: 参数错误返回 INVALID_ARGUMENT', async () => {
    const result = await tools.searchEquipment(context, {
      page: 0,
    });

    expect(result.success).toBe(false);

    if (!result.success) {
      expect(result.error.code).toBe('INVALID_ARGUMENT');
    }
  });

  it('getEquipmentDetail: 不存在的装备返回 RESOURCE_NOT_FOUND', async () => {
    const result = await tools.getEquipmentDetail(context, {
      equipmentId: 'non-existent-equipment',
    });

    expect(result.success).toBe(false);

    if (!result.success) {
      expect(result.error.code).toBe('RESOURCE_NOT_FOUND');
    }
  });

  it('searchEquipment: 无匹配结果时返回空数组', async () => {
    const result = await tools.searchEquipment(context, {
      keyword: 'BuildMind不存在的测试装备关键词',
    });

    expect(result.success).toBe(true);

    if (!result.success) {
      throw new Error(result.error.message);
    }

    expect(result.data.items).toEqual([]);
    expect(result.data.pagination.total).toBe(0);
  });

  it('searchEquipment: 非法装备槽位返回 INVALID_ARGUMENT', async () => {
    const result = await tools.searchEquipment(context, {
      slot: 'unknown_slot',
    } as unknown as SearchEquipmentInput);

    expect(result.success).toBe(false);

    if (!result.success) {
      expect(result.error.code).toBe('INVALID_ARGUMENT');
    }
  });

  it('searchEquipment: 未声明参数返回 INVALID_ARGUMENT', async () => {
    const result = await tools.searchEquipment(context, {
      unexpectedField: 'test',
    } as SearchEquipmentInput);

    expect(result.success).toBe(false);

    if (!result.success) {
      expect(result.error.code).toBe('INVALID_ARGUMENT');
    }
  });

  it('getEquipmentDetail: 空装备 ID 返回 INVALID_ARGUMENT', async () => {
    const result = await tools.getEquipmentDetail(context, {
      equipmentId: '',
    });

    expect(result.success).toBe(false);

    if (!result.success) {
      expect(result.error.code).toBe('INVALID_ARGUMENT');
    }
  });
});
