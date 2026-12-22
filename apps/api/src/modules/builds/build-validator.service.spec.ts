import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { Test, type TestingModule } from '@nestjs/testing';

import { AppModule } from '@/src/app.module.js';
import { PrismaService } from '@/src/prisma/prisma.service.js';
import { BuildValidatorService } from './build-validator.service.js';

import type { BuildCandidate } from './types/build-candidate.types.js';

describe('BuildValidatorService - Candidate', () => {
  let moduleRef: TestingModule;
  let service: BuildValidatorService;
  let prisma: PrismaService;

  let equipment: {
    id: string;
    gameVersionId: string;
    slot: string;
  };

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    service = moduleRef.get(BuildValidatorService);
    prisma = moduleRef.get(PrismaService);

    const found = await prisma.equipment.findFirst({
      select: {
        id: true,
        gameVersionId: true,
        slot: true,
      },
    });

    if (!found) {
      throw new Error('测试数据库中没有可用装备');
    }

    equipment = found;
  });

  afterAll(async () => {
    await moduleRef?.close();
  });

  function createCandidate(
    overrides: Partial<BuildCandidate> = {},
  ): BuildCandidate {
    return {
      candidateId: 'test-candidate',
      gameVersionId: equipment.gameVersionId,
      equipments: [
        {
          equipmentId: equipment.id,
          slot: equipment.slot as BuildCandidate['equipments'][number]['slot'],
          slotIndex: 1,
        },
      ],
      ...overrides,
    };
  }

  it('validateCandidate: 合法装备组合通过校验', async () => {
    const result = await service.validateCandidate(createCandidate());

    expect(result.valid).toBe(true);
    expect(result.errorCount).toBe(0);
  });

  it('validateCandidate: 拒绝重复装备', async () => {
    const candidate = createCandidate();

    candidate.equipments.push({
      ...candidate.equipments[0],
      slotIndex: 2,
    });

    const result = await service.validateCandidate(candidate);

    expect(result.valid).toBe(false);
    expect(
      result.issues.some((item) => item.code === 'DUPLICATE_EQUIPMENT'),
    ).toBe(true);
  });

  it('validateCandidate: 拒绝游戏版本不匹配', async () => {
    const result = await service.validateCandidate(
      createCandidate({
        gameVersionId: 'invalid-game-version',
      }),
    );

    expect(result.valid).toBe(false);
    expect(
      result.issues.some((item) => item.code === 'EQUIPMENT_VERSION_MISMATCH'),
    ).toBe(true);
  });

  it('validateCandidate: 拒绝装备槽位不匹配', async () => {
    const currentSlot =
      equipment.slot as BuildCandidate['equipments'][number]['slot'];

    const wrongSlot = currentSlot === 'sword' ? 'dual_swords' : 'sword';

    const result = await service.validateCandidate(
      createCandidate({
        equipments: [
          {
            equipmentId: equipment.id,
            slot: wrongSlot,
            slotIndex: 1,
          },
        ],
      }),
    );

    expect(result.valid).toBe(false);
    expect(
      result.issues.some((item) => item.code === 'EQUIPMENT_SLOT_MISMATCH'),
    ).toBe(true);
  });

  it('validateCandidate: 拒绝非法槽位位置', async () => {
    const candidate = createCandidate();

    candidate.equipments[0].slotIndex = 3;

    const result = await service.validateCandidate(candidate);

    expect(result.valid).toBe(false);
    expect(
      result.issues.some((item) => item.code === 'INVALID_SLOT_INDEX'),
    ).toBe(true);
  });

  it('validateCandidate: 不存在的装备返回明确错误', async () => {
    const result = await service.validateCandidate(
      createCandidate({
        equipments: [
          {
            equipmentId: 'non-existent-equipment',
            slot: 'sword',
            slotIndex: 1,
          },
        ],
      }),
    );

    expect(result.valid).toBe(false);
    expect(
      result.issues.some((item) => item.code === 'EQUIPMENT_NOT_FOUND'),
    ).toBe(true);
  });
});
