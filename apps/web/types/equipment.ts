
export type EquipmentCategory =
  | "weapon"
  | "armor"
  | "accessory";

export type EquipmentSlot =
  | "sword"
  | "dual-swords"
  | "spear"
  | "helmet"
  | "chest"
  | "gloves"
  | "legs"
  | "boots"
  | "accessory";

export type EquipmentRarity =
  | "common"
  | "rare"
  | "epic"
  | "legendary";

export interface EquipmentStat {
  name: string;
  value: number | string;
}

export interface EquipmentAffix {
  id: string;
  name: string;
  description: string;
  value?: string;
}

export interface EquipmentSet {
  id: string;
  name: string;
  description: string;
}

export interface Equipment {
  id: string;
  name: string;
  category: EquipmentCategory;
  slot: EquipmentSlot;
  rarity: EquipmentRarity;

  level: number;

  description: string;

  icon: string;

  stats: EquipmentStat[];

  affixes: EquipmentAffix[];

  set?: EquipmentSet;

  gameVersion: string;
}
