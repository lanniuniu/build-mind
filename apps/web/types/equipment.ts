export type EquipmentCategory = "weapon" | "armor" | "accessory";

export type EquipmentSlot =
  | "sword"
  | "dual_swords"
  | "spear"
  | "helmet"
  | "chest"
  | "gloves"
  | "legs"
  | "boots"
  | "accessory";

export type EquipmentRarity = "common" | "rare" | "epic" | "legendary";

export interface EquipmentStat {
  name: string;
  value: number | string;
}

export interface EquipmentAffix {
  id: string;
  name: string;
  description: string;
  value?: string | null;
}

export interface EquipmentSetBonus {
  id: string;
  requiredCount: number;
  name: string;
  description: string;
}

export interface EquipmentSet {
  id: string;
  name: string;
  description?: string | null;
  bonuses?: EquipmentSetBonus[];
}

export interface Equipment {
  id: string;
  name: string;
  category: EquipmentCategory;
  slot: EquipmentSlot;
  rarity: EquipmentRarity;
  level: number;
  description?: string | null;
  icon?: string | null;
  stats: EquipmentStat[];
  affixes: EquipmentAffix[];
  set?: EquipmentSet | null;
  gameVersion: string;
  source?: string | null;
  verified: boolean;
}

export interface EquipmentListResponse {
  items: Equipment[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}
