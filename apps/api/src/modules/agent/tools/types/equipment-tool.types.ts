export interface AgentEquipmentSummary {
  id: string;
  name: string;
  category: string;
  slot: string;
  rarity: string | null;
  style: string | null;
  armorType: string | null;

  stats: Array<{
    name: string;
    value: string;
  }>;

  affixes: Array<{
    name: string;
    value: string | null;
    type: string;
  }>;

  set: {
    id: string;
    name: string;
    bonuses: Array<{
      requiredCount: number;
      name: string;
      description: string;
    }>;
  } | null;
}

export interface SearchEquipmentResult {
  items: AgentEquipmentSummary[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface SearchEquipmentSetsResult {
  items: Array<{
    id: string;
    name: string;
    description: string | null;
    equipmentCount: number;
    equipment: Array<{
      id: string;
      name: string;
      category: string;
      slot: string;
    }>;
    bonuses: Array<{
      requiredCount: number;
      name: string;
      description: string;
    }>;
  }>;
}
