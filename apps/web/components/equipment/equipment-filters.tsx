
"use client";

import { Search, SlidersHorizontal, X } from "lucide-react";
import type {
  EquipmentCategory,
  EquipmentRarity,
  EquipmentSlot,
} from "@/types/equipment";

interface EquipmentFiltersProps {
  search: string;
  category: EquipmentCategory | "all";
  slot: EquipmentSlot | "all";
  rarity: EquipmentRarity | "all";
  onSearchChange: (value: string) => void;
  onCategoryChange: (value: EquipmentCategory | "all") => void;
  onSlotChange: (value: EquipmentSlot | "all") => void;
  onRarityChange: (value: EquipmentRarity | "all") => void;
  onReset: () => void;
}

const categories = [
  { label: "全部装备", value: "all" },
  { label: "武器", value: "weapon" },
  { label: "防具", value: "armor" },
  { label: "饰品", value: "accessory" },
] as const;

const slots = [
  { label: "全部槽位", value: "all" },
  { label: "太刀", value: "sword" },
  { label: "双刀", value: "dual_swords" },
  { label: "长枪", value: "spear" },
  { label: "头盔", value: "helmet" },
  { label: "胸甲", value: "chest" },
  { label: "手甲", value: "gloves" },
  { label: "腿甲", value: "legs" },
  { label: "足具", value: "boots" },
  { label: "饰品", value: "accessory" },
] as const;

const rarities = [
  { label: "全部稀有度", value: "all" },
  { label: "普通", value: "common" },
  { label: "稀有", value: "rare" },
  { label: "史诗", value: "epic" },
  { label: "传说", value: "legendary" },
] as const;

const selectClass =
  "h-10 rounded-lg border border-border bg-card px-3 text-sm text-white outline-none transition focus:border-primary";

export default function EquipmentFilters({
  search,
  category,
  slot,
  rarity,
  onSearchChange,
  onCategoryChange,
  onSlotChange,
  onRarityChange,
  onReset,
}: EquipmentFiltersProps) {
  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 xl:flex-row">
        <div className="relative min-w-0 flex-1">
          <Search
            size={17}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="搜索装备名称..."
            className="h-10 w-full rounded-lg border border-border bg-card pl-10 pr-4 text-sm text-white outline-none placeholder:text-muted focus:border-primary"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={category}
            onChange={(event) =>
              onCategoryChange(
                event.target.value as EquipmentCategory | "all",
              )
            }
            className={selectClass}
            aria-label="装备类别"
          >
            {categories.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>

          <select
            value={slot}
            onChange={(event) =>
              onSlotChange(event.target.value as EquipmentSlot | "all")
            }
            className={selectClass}
            aria-label="装备槽位"
          >
            {slots.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>

          <select
            value={rarity}
            onChange={(event) =>
              onRarityChange(
                event.target.value as EquipmentRarity | "all",
              )
            }
            className={selectClass}
            aria-label="装备稀有度"
          >
            {rarities.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onReset}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-border px-3 text-sm text-muted transition hover:border-primary hover:text-white"
          >
            <SlidersHorizontal size={15} />
            <span>重置</span>
            <X size={14} />
          </button>
        </div>
      </div>
    </section>
  );
}
