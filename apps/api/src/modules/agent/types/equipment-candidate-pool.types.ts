import type { EquipmentService } from '@/src/modules/equipment/equipment.service.js';

type EquipmentRecord = Awaited<
  ReturnType<EquipmentService['findAll']>
>['items'][number];

export interface EquipmentCandidatePool {
  gameVersionId: string;

  /** 按装备槽位组织的候选装备 */
  itemsBySlot: Record<string, EquipmentRecord[]>;

  /** 必选装备 */
  requiredEquipments: EquipmentRecord[];

  /** 已匹配到的目标效果代码 */
  matchedEffectCodes: string[];

  /** 没有找到匹配装备的目标效果代码 */
  unmatchedEffectCodes: string[];

  /** 排除的装备 ID */
  excludedEquipmentIds: string[];
}
