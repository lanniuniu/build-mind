import { BadRequestException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { EquipmentCandidateSearchService } from './equipment-candidate-search.service.js';
import type { BuildGoalService } from './build-goal.service.js';

const GAME_ID = 'game-1';
const VERSION_ID = 'version-1';

const createAnalysis = (
  overrides: {
    weaponSlot?: 'sword' | 'dual_swords' | 'spear' | null;
    style?: 'samurai' | 'ninja' | null;
    valid?: string[];
    requiredEquipmentIds?: string[];
    excludedEquipmentIds?: string[];
  } = {},
) =>
  ({
    goal: {
      weaponSlot:
        overrides.weaponSlot === undefined ? 'sword' : overrides.weaponSlot,
      style: overrides.style === undefined ? 'samurai' : overrides.style,
      priorities: [],
      preferences: {
        preferSetBonuses: null,
        focus: null,
      },
      constraints: {
        requiredEquipmentIds: overrides.requiredEquipmentIds ?? [],
        excludedEquipmentIds: overrides.excludedEquipmentIds ?? [],
      },
      unresolved: [],
    },
    effectValidation: {
      valid: overrides.valid ?? [],
      invalid: [],
      unresolved: [],
    },
  }) as Awaited<ReturnType<BuildGoalService['analyze']>>;
const createEquipment = (
  overrides: {
    id?: string;
    slot?: string;
    style?: 'samurai' | 'ninja' | null;
    affixes?: Array<{ effectDefinitionId: string | null }>;
    set?: {
      bonuses: Array<{ effectDefinitionId: string | null }>;
    } | null;
  } = {},
) =>
  ({
    id: overrides.id ?? 'equipment-1',
    name: '测试装备',
    category: overrides.slot === 'accessory' ? 'accessory' : 'armor',
    slot: overrides.slot ?? 'helmet',
    rarity: 'legendary',
    style: overrides.style === undefined ? 'samurai' : overrides.style,
    armorType: 'light',
    stats: [],
    scalings: [],
    affixes: overrides.affixes ?? [],
    requirements: [],
    set: overrides.set ?? null,
  }) as never;

describe('EquipmentCandidateSearchService', () => {
  let service: EquipmentCandidateSearchService;

  let equipmentService: {
    findAll: ReturnType<typeof vi.fn>;
    findOne: ReturnType<typeof vi.fn>;
  };

  let effectDefinitionsService: {
    findByCodes: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    equipmentService = {
      findAll: vi.fn().mockResolvedValue({
        items: [],
        pagination: {
          page: 1,
          pageSize: 100,
          total: 0,
          totalPages: 0,
        },
      }),
      findOne: vi.fn(),
    };

    effectDefinitionsService = {
      findByCodes: vi.fn().mockResolvedValue([]),
    };

    service = new EquipmentCandidateSearchService(
      equipmentService as never,
      effectDefinitionsService as never,
    );
  });

  it('指定武器槽位时，只搜索指定武器和防具槽位', async () => {
    await service.search(
      GAME_ID,
      VERSION_ID,
      createAnalysis({ weaponSlot: 'sword' }),
    );

    const searchedSlots = equipmentService.findAll.mock.calls.map(
      (call) => call[2].slot,
    );

    expect(searchedSlots).toEqual([
      'sword',
      'helmet',
      'chest',
      'gloves',
      'legs',
      'boots',
      'accessory',
    ]);
  });

  it('未指定武器槽位时，搜索全部武器和防具槽位', async () => {
    await service.search(
      GAME_ID,
      VERSION_ID,
      createAnalysis({ weaponSlot: null }),
    );

    const searchedSlots = equipmentService.findAll.mock.calls.map(
      (call) => call[2].slot,
    );

    expect(searchedSlots).toEqual([
      'sword',
      'dual_swords',
      'spear',
      'helmet',
      'chest',
      'gloves',
      'legs',
      'boots',
      'accessory',
    ]);
  });

  it('指定流派时，查询参数应携带 style', async () => {
    await service.search(
      GAME_ID,
      VERSION_ID,
      createAnalysis({ style: 'ninja' }),
    );

    for (const call of equipmentService.findAll.mock.calls) {
      const query = call[2];

      if (query.slot === 'accessory') {
        expect(query.style).toBeUndefined();
      } else {
        expect(query.style).toBe('ninja');
      }
    }
  });

  it('只查询当前版本中有效的效果代码', async () => {
    effectDefinitionsService.findByCodes.mockResolvedValue([
      {
        id: 'effect-1',
        code: 'strong_attack_damage',
        name: '强攻击伤害',
        category: 'damage',
        verified: true,
      },
    ]);

    await service.search(
      GAME_ID,
      VERSION_ID,
      createAnalysis({
        valid: ['strong_attack_damage'],
      }),
    );

    expect(effectDefinitionsService.findByCodes).toHaveBeenCalledWith(
      GAME_ID,
      VERSION_ID,
      ['strong_attack_damage'],
    );
  });

  it('能够匹配装备词条中的目标效果', async () => {
    effectDefinitionsService.findByCodes.mockResolvedValue([
      {
        id: 'effect-1',
        code: 'strong_attack_damage',
      },
    ]);

    equipmentService.findAll.mockImplementation(
      async (_gameId, _versionId, query) => ({
        items:
          query.slot === 'helmet'
            ? [
                createEquipment({
                  id: 'equipment-1',
                  affixes: [{ effectDefinitionId: 'effect-1' }],
                }),
              ]
            : [],
        pagination: {
          page: 1,
          pageSize: 100,
          total: 0,
          totalPages: 0,
        },
      }),
    );

    const result = await service.search(
      GAME_ID,
      VERSION_ID,
      createAnalysis({
        valid: ['strong_attack_damage'],
      }),
    );

    expect(result.matchedEffectCodes).toContain('strong_attack_damage');
    expect(result.unmatchedEffectCodes).toEqual([]);

    expect(result.matchedEffectsByEquipment).toEqual([
      expect.objectContaining({
        equipmentId: 'equipment-1',
        equipmentName: '测试装备',
        slot: 'helmet',
        affixEffectCodes: ['strong_attack_damage'],
        availableSetBonusEffectCodes: [],
      }),
    ]);
  });

  it('能够匹配套装奖励中的目标效果', async () => {
    effectDefinitionsService.findByCodes.mockResolvedValue([
      {
        id: 'effect-1',
        code: 'strong_attack_damage',
      },
    ]);

    equipmentService.findAll.mockImplementation(
      async (_gameId, _versionId, query) => ({
        items:
          query.slot === 'helmet'
            ? [
                createEquipment({
                  id: 'equipment-1',
                  set: {
                    bonuses: [{ effectDefinitionId: 'effect-1' }],
                  },
                }),
              ]
            : [],
        pagination: {
          page: 1,
          pageSize: 100,
          total: 0,
          totalPages: 0,
        },
      }),
    );

    const result = await service.search(
      GAME_ID,
      VERSION_ID,
      createAnalysis({
        valid: ['strong_attack_damage'],
      }),
    );

    expect(result.matchedEffectCodes).toContain('strong_attack_damage');

    expect(result.matchedEffectsByEquipment).toEqual([
      expect.objectContaining({
        equipmentId: 'equipment-1',
        equipmentName: '测试装备',
        slot: 'helmet',
        affixEffectCodes: [],
        availableSetBonusEffectCodes: ['strong_attack_damage'],
      }),
    ]);
  });

  it('排除装备不会进入候选池', async () => {
    equipmentService.findAll.mockImplementation(
      async (_gameId, _versionId, query) => ({
        items:
          query.slot === 'helmet'
            ? [
                createEquipment({ id: 'equipment-1' }),
                createEquipment({ id: 'equipment-2' }),
              ]
            : [],
        pagination: {
          page: 1,
          pageSize: 100,
          total: 0,
          totalPages: 0,
        },
      }),
    );

    const result = await service.search(
      GAME_ID,
      VERSION_ID,
      createAnalysis({
        excludedEquipmentIds: ['equipment-1'],
      }),
    );

    expect(result.itemsBySlot.helmet.map((item) => item.id)).toEqual([
      'equipment-2',
    ]);

    expect(result.excludedEquipmentIds).toEqual(['equipment-1']);
  });

  it('能够获取用户指定的必选装备', async () => {
    const requiredEquipment = createEquipment({
      id: 'required-1',
    });

    equipmentService.findOne.mockResolvedValue(requiredEquipment);

    const result = await service.search(
      GAME_ID,
      VERSION_ID,
      createAnalysis({
        requiredEquipmentIds: ['required-1'],
      }),
    );

    expect(equipmentService.findOne).toHaveBeenCalledWith(
      GAME_ID,
      VERSION_ID,
      'required-1',
    );

    expect(result.requiredEquipments).toEqual([requiredEquipment]);
  });

  it('必选装备与排除装备冲突时返回明确业务错误', async () => {
    equipmentService.findOne.mockResolvedValue(
      createEquipment({ id: 'equipment-1' }),
    );

    await expect(
      service.search(
        GAME_ID,
        VERSION_ID,
        createAnalysis({
          requiredEquipmentIds: ['equipment-1'],
          excludedEquipmentIds: ['equipment-1'],
        }),
      ),
    ).rejects.toMatchObject({
      response: {
        code: 'REQUIRED_EQUIPMENT_EXCLUDED',
      },
      status: 400,
    });
  });

  it('必选装备不存在时保留 EquipmentService 的异常', async () => {
    equipmentService.findOne.mockRejectedValue(new Error('装备不存在'));

    await expect(
      service.search(
        GAME_ID,
        VERSION_ID,
        createAnalysis({
          requiredEquipmentIds: ['not-exist'],
        }),
      ),
    ).rejects.toThrow('装备不存在');
  });

  it('能够读取同一槽位的多页装备', async () => {
    equipmentService.findAll.mockImplementation(
      async (_gameId, _versionId, query) => ({
        items:
          query.slot === 'helmet'
            ? [
                createEquipment({
                  id: `helmet-${query.page}`,
                }),
              ]
            : [],
        pagination: {
          page: query.page,
          pageSize: 100,
          total: 101,
          totalPages: 2,
        },
      }),
    );

    const result = await service.search(GAME_ID, VERSION_ID, createAnalysis());

    const helmetCalls = equipmentService.findAll.mock.calls.filter(
      (call) => call[2].slot === 'helmet',
    );

    expect(helmetCalls).toHaveLength(2);
    expect(result.itemsBySlot.helmet.map((item) => item.id)).toEqual([
      'helmet-1',
      'helmet-2',
    ]);
  });

  it('没有目标效果时不应错误匹配装备', async () => {
    const result = await service.search(
      GAME_ID,
      VERSION_ID,
      createAnalysis({
        valid: [],
      }),
    );

    expect(effectDefinitionsService.findByCodes).toHaveBeenCalledWith(
      GAME_ID,
      VERSION_ID,
      [],
    );

    expect(result.matchedEffectCodes).toEqual([]);
    expect(result.unmatchedEffectCodes).toEqual([]);
  });

  describe('EquipmentCandidateSearchService - 风格与通用饰品', () => {
    beforeEach(() => {
      vi.clearAllMocks();

      effectDefinitionsService.findByCodes.mockResolvedValue([]);
    });

    it('Samurai 搜索武器和防具时只传入 samurai 风格', async () => {
      equipmentService.findAll.mockResolvedValue({
        items: [],
        pagination: {
          page: 1,
          pageSize: 100,
          total: 0,
          totalPages: 0,
        },
      });

      await service.search(
        'game-1',
        'version-1',
        createAnalysis({
          style: 'samurai',
        }),
      );

      const queriedStyles = equipmentService.findAll.mock.calls.map(
        ([, , query]) => query.style,
      );

      expect(queriedStyles).toEqual(expect.arrayContaining(['samurai']));

      expect(
        equipmentService.findAll.mock.calls.every(
          ([, , query]) =>
            query.slot === 'accessory' || query.style === 'samurai',
        ),
      ).toBe(true);
    });

    it('Samurai 搜索饰品时不传入 style', async () => {
      equipmentService.findAll.mockResolvedValue({
        items: [],
        pagination: {
          page: 1,
          pageSize: 100,
          total: 0,
          totalPages: 0,
        },
      });

      await service.search(
        'game-1',
        'version-1',
        createAnalysis({
          style: 'samurai',
        }),
      );

      const accessoryCall = equipmentService.findAll.mock.calls.find(
        ([, , query]) => query.slot === 'accessory',
      );

      expect(accessoryCall).toBeDefined();
      expect(accessoryCall?.[2].style).toBeUndefined();
    });

    it('Samurai 饰品候选保留 samurai 和通用装备，排除 ninja', async () => {
      const accessories = [
        createEquipment({
          id: 'accessory-samurai',
          slot: 'accessory',
          style: 'samurai',
        }),
        createEquipment({
          id: 'accessory-universal',
          slot: 'accessory',
          style: null,
        }),
        createEquipment({
          id: 'accessory-ninja',
          slot: 'accessory',
          style: 'ninja',
        }),
      ];

      equipmentService.findAll.mockImplementation(
        async (_gameId, _versionId, query) => ({
          items: query.slot === 'accessory' ? accessories : [],
          pagination: {
            page: 1,
            pageSize: 100,
            total: query.slot === 'accessory' ? accessories.length : 0,
            totalPages: 1,
          },
        }),
      );

      const result = await service.search(
        'game-1',
        'version-1',
        createAnalysis({
          style: 'samurai',
        }),
      );

      expect(result.itemsBySlot.accessory.map((item) => item.id)).toEqual([
        'accessory-samurai',
        'accessory-universal',
      ]);
    });

    it('Ninja 饰品候选保留 ninja 和通用装备，排除 samurai', async () => {
      const accessories = [
        createEquipment({
          id: 'accessory-samurai',
          slot: 'accessory',
          style: 'samurai',
        }),
        createEquipment({
          id: 'accessory-universal',
          slot: 'accessory',
          style: null,
        }),
        createEquipment({
          id: 'accessory-ninja',
          slot: 'accessory',
          style: 'ninja',
        }),
      ];

      equipmentService.findAll.mockImplementation(
        async (_gameId, _versionId, query) => ({
          items: query.slot === 'accessory' ? accessories : [],
          pagination: {
            page: 1,
            pageSize: 100,
            total: query.slot === 'accessory' ? accessories.length : 0,
            totalPages: 1,
          },
        }),
      );

      const result = await service.search(
        'game-1',
        'version-1',
        createAnalysis({
          style: 'ninja',
        }),
      );

      expect(result.itemsBySlot.accessory.map((item) => item.id)).toEqual([
        'accessory-universal',
        'accessory-ninja',
      ]);
    });

    it('未指定风格时返回 BUILD_STYLE_REQUIRED', async () => {
      await expect(
        service.search(
          'game-1',
          'version-1',
          createAnalysis({
            style: null,
          }),
        ),
      ).rejects.toMatchObject({
        response: {
          code: 'BUILD_STYLE_REQUIRED',
        },
      });

      expect(equipmentService.findAll).not.toHaveBeenCalled();
    });

    it('Samurai Build 不允许必选 Ninja 装备', async () => {
      const ninjaEquipment = createEquipment({
        id: 'ninja-equipment',
        slot: 'sword',
        style: 'ninja',
      });

      equipmentService.findAll.mockResolvedValue({
        items: [],
        pagination: {
          page: 1,
          pageSize: 100,
          total: 0,
          totalPages: 0,
        },
      });

      equipmentService.findOne.mockResolvedValue(ninjaEquipment);

      await expect(
        service.search(
          'game-1',
          'version-1',
          createAnalysis({
            style: 'samurai',
            requiredEquipmentIds: ['ninja-equipment'],
          }),
        ),
      ).rejects.toMatchObject({
        response: {
          code: 'REQUIRED_EQUIPMENT_STYLE_MISMATCH',
        },
      });
    });

    it('Samurai Build 允许必选通用饰品', async () => {
      const universalAccessory = createEquipment({
        id: 'universal-accessory',
        slot: 'accessory',
        style: null,
      });

      equipmentService.findAll.mockResolvedValue({
        items: [],
        pagination: {
          page: 1,
          pageSize: 100,
          total: 0,
          totalPages: 0,
        },
      });

      equipmentService.findOne.mockResolvedValue(universalAccessory);

      const result = await service.search(
        'game-1',
        'version-1',
        createAnalysis({
          style: 'samurai',
          requiredEquipmentIds: ['universal-accessory'],
        }),
      );

      expect(result.requiredEquipments).toHaveLength(1);
      expect(result.requiredEquipments[0].id).toBe('universal-accessory');
    });
  });
});
