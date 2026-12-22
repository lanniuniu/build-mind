import { beforeAll, describe, expect, it } from 'vitest';
import { NotFoundException } from '@nestjs/common';

import { BuildDataAdapter } from './build-data.adapter.js';
import type { BuildCandidate } from '../types/build-candidate.types.js';
import { ConfigService } from '@nestjs/config';
import { Test, type TestingModule } from '@nestjs/testing';
import { AppModule } from '@/src/app.module.js';
import { PrismaService } from '@/src/prisma/prisma.service.js';
const GAME_VERSION_ID = 'cmxid13ei0000efmxqlhd70q2';

const EQUIPMENT_IDS = {
  weapon: 'cmxl9gp7e0000slmxqt2w6lqg',
  wayfarer: [
    'cmxrlc1w7000vdmmxxj2eoirw',
    'cmxrlc1wu000ydmmxtq3o5ikq',
    'cmxrlc1xe0011dmmxw6p9k0lb',
    'cmxrlc1xx0014dmmxfyu4tmrn',
    'cmxrlc1yd0017dmmxm99nuiep',
  ],
} as const;

describe('BuildDataAdapter.adaptCandidate', () => {
  let moduleRef: TestingModule;
  let prisma: PrismaService;
  let adapter: BuildDataAdapter;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    prisma = moduleRef.get(PrismaService);
    adapter = new BuildDataAdapter(prisma);
  });

  afterAll(async () => {
    await moduleRef.close();
  });

  const createCandidate = (equipmentIds: string[]): BuildCandidate => ({
    candidateId: 'candidate-test-001',
    gameVersionId: GAME_VERSION_ID,
    equipments: equipmentIds.map((equipmentId, index) => ({
      equipmentId,
      slot: index === 0 ? 'sword' : 'helmet',
      slotIndex: 1,
    })),
  });

  const findModifier = (
    modifiers: Array<{
      stat: string;
      operation: string;
      value: number;
      source: unknown;
    }>,
    stat: string,
  ) => modifiers.find((item) => item.stat === stat);

  it('适配真实装备：木刀', async () => {
    const candidate = createCandidate(['cmxr5nvnj0003z9mx4a4xfx8q']);

    const result = await adapter.adaptCandidate(candidate);

    expect(result.modifiers).toEqual([]);
    expect(result.ignored).toEqual([]);
    expect(result.unmapped).toEqual([]);
  });

  it('装备游历剑士装束三件时，累计激活二件和三件奖励', async () => {
    const candidate = createCandidate(EQUIPMENT_IDS.wayfarer.slice(0, 3));

    const result = await adapter.adaptCandidate(candidate);

    expect(
      findModifier(result.modifiers, 'strong_attack_damage'),
    ).toMatchObject({
      stat: 'strong_attack_damage',
      value: 0.079,
    });

    expect(
      result.unmapped.some((item) => item.source.includes('游历剑士装束:2件')),
    ).toBe(true);

    expect(
      result.unmapped.some((item) => item.source.includes('游历剑士装束:3件')),
    ).toBe(false);

    expect(
      result.unmapped.some((item) => item.source.includes('游历剑士装束:4件')),
    ).toBe(false);
  });

  it('装备游历剑士装束五件时，累计激活二至五件奖励', async () => {
    const candidate = createCandidate([...EQUIPMENT_IDS.wayfarer]);

    const result = await adapter.adaptCandidate(candidate);

    expect(
      findModifier(result.modifiers, 'strong_attack_damage'),
    ).toMatchObject({
      stat: 'strong_attack_damage',
      value: 0.079,
    });

    expect(
      findModifier(result.modifiers, 'weapon_skill_ki_damage'),
    ).toMatchObject({
      stat: 'weapon_skill_ki_damage',
      value: 0.091,
    });

    // 2 件奖励没有 EffectDefinition
    expect(
      result.unmapped.some((item) => item.source.includes('游历剑士装束:2件')),
    ).toBe(true);

    // 5 件奖励没有 EffectDefinition
    expect(
      result.unmapped.some((item) => item.source.includes('游历剑士装束:5件')),
    ).toBe(true);

    // 3、4 件奖励已经成功映射
    expect(
      result.unmapped.some(
        (item) =>
          item.source.includes('游历剑士装束:3件') ||
          item.source.includes('游历剑士装束:4件'),
      ),
    ).toBe(false);
  });

  it('拒绝重复装备 ID', async () => {
    const candidate = createCandidate([
      EQUIPMENT_IDS.weapon,
      EQUIPMENT_IDS.weapon,
    ]);

    await expect(adapter.adaptCandidate(candidate)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('拒绝不存在的装备 ID', async () => {
    const candidate = createCandidate(['non-existent-equipment-id']);

    await expect(adapter.adaptCandidate(candidate)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('候选适配不会创建或修改 Build 和 Revision', async () => {
    const before = {
      builds: await prisma.build.count(),
      revisions: await prisma.buildRevision.count(),
    };

    await adapter.adaptCandidate(createCandidate([EQUIPMENT_IDS.weapon]));

    const after = {
      builds: await prisma.build.count(),
      revisions: await prisma.buildRevision.count(),
    };

    expect(after).toEqual(before);
  });
});
