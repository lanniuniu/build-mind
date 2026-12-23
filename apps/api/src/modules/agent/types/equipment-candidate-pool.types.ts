import type { EquipmentService } from '@/src/modules/equipment/equipment.service.js';

type EquipmentRecord = Awaited<
  ReturnType<EquipmentService['findAll']>
>['items'][number];

export interface MatchedEffectsByEquipment {
  equipmentId: string;
  equipmentName: string;
  slot: string;

  /** 装备自身词条命中的目标效果 */
  affixEffectCodes: string[];

  /** 装备所属套装中存在的目标效果，不代表已经激活 */
  availableSetBonusEffectCodes: string[];

  /** 套装奖励的门槛和目标效果 */
  availableSetBonuses: {
    requiredCount: number;
    effectCode: string;
  }[];
}

export interface EquipmentCandidatePool {
  gameVersionId: string;

  /** 按装备槽位组织的候选装备 */
  itemsBySlot: Record<string, EquipmentRecord[]>;

  /** 必选装备 */
  requiredEquipments: EquipmentRecord[];

  /** 候选池中找到的目标效果代码 */
  matchedEffectCodes: string[];

  /** 候选池中没有找到的目标效果代码 */
  unmatchedEffectCodes: string[];

  /** 每件候选装备关联的目标效果 */
  matchedEffectsByEquipment: MatchedEffectsByEquipment[];

  /** 排除的装备 ID */
  excludedEquipmentIds: string[];
}
