export interface EquipmentStatSource {
  type: 'equipment_stat';
  equipmentId: string;
  equipmentName: string;
  name: string;
}

export interface EquipmentAffixSource {
  type: 'equipment_affix';
  equipmentId: string;
  equipmentName: string;
  name: string;
  affixType: 'innate' | 'fixed' | 'random';}

export interface EquipmentSetBonusSource {
  type: 'equipment_set_bonus';
  equipmentSetId: string;
  equipmentSetName: string;
  requiredCount: number;
  name: string;
}

export type EffectSource =
  EquipmentStatSource | EquipmentAffixSource | EquipmentSetBonusSource;
