
"use client";

import { useMemo, useState } from "react";
import { Database, Package, Sparkles } from "lucide-react";

import type {
  Equipment,
  EquipmentCategory,
  EquipmentRarity,
  EquipmentSlot,
} from "@/types/equipment";

import { mockEquipment } from "@/lib/mock-equipment";

import EquipmentFilters from "./equipment-filters";
import EquipmentGrid from "./equipment-grid";
import EquipmentDetail from "./equipment-detail";

export default function EquipmentPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<
    EquipmentCategory | "all"
  >("all");
  const [slot, setSlot] = useState<EquipmentSlot | "all">("all");
  const [rarity, setRarity] = useState<
    EquipmentRarity | "all"
  >("all");

  const [selectedId, setSelectedId] = useState<string | null>(
    mockEquipment[0]?.id ?? null,
  );

  const filteredEquipment = useMemo(() => {
    return mockEquipment.filter((item) => {
      const matchesSearch =
        item.name.toLowerCase().includes(search.toLowerCase());

      const matchesCategory =
        category === "all" || item.category === category;

      const matchesSlot =
        slot === "all" || item.slot === slot;

      const matchesRarity =
        rarity === "all" || item.rarity === rarity;

      return (
        matchesSearch &&
        matchesCategory &&
        matchesSlot &&
        matchesRarity
      );
    });
  }, [search, category, slot, rarity]);

  const selectedEquipment: Equipment | null =
    filteredEquipment.find((item) => item.id === selectedId) ??
    filteredEquipment[0] ??
    null;

  function resetFilters() {
    setSearch("");
    setCategory("all");
    setSlot("all");
    setRarity("all");
  }

  function handleSelect(equipment: Equipment) {
    setSelectedId(equipment.id);
  }

  return (
    <div className="space-y-7">
      {/* Page Heading */}
      <section>
        <div className="flex items-center gap-2 text-primary">
          <Database size={17} />
          <span className="text-xs font-medium tracking-wider">
            GAME DATABASE
          </span>
        </div>

        <div className="mt-3 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-2xl font-bold text-white md:text-3xl">
              装备资料库
            </h1>

            <p className="mt-2 text-sm text-muted">
              探索装备属性、特殊词条和套装效果，为你的 Build 做好准备。
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs text-muted">
            <Sparkles size={14} className="text-primary" />
            演示数据 · 非游戏实测资料
          </div>
        </div>
      </section>

      {/* Summary */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-2 text-muted">
            <Package size={16} />
            <span className="text-xs">装备总数</span>
          </div>
          <div className="mt-2 text-2xl font-bold text-white">
            {mockEquipment.length}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-4">
          <div className="text-xs text-muted">武器数量</div>
          <div className="mt-2 text-2xl font-bold text-white">
            {mockEquipment.filter((item) => item.category === "weapon").length}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-4">
          <div className="text-xs text-muted">防具数量</div>
          <div className="mt-2 text-2xl font-bold text-white">
            {mockEquipment.filter((item) => item.category === "armor").length}
          </div>
        </div>
      </section>

      {/* Filters */}
      <EquipmentFilters
        search={search}
        category={category}
        slot={slot}
        rarity={rarity}
        onSearchChange={setSearch}
        onCategoryChange={setCategory}
        onSlotChange={setSlot}
        onRarityChange={setRarity}
        onReset={resetFilters}
      />

      {/* Content */}
      <section className="grid grid-cols-1 items-start gap-5 2xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">
              装备列表
            </h2>

            <span className="text-xs text-muted">
              找到 {filteredEquipment.length} 件装备
            </span>
          </div>

          <EquipmentGrid
            equipment={filteredEquipment}
            selectedId={selectedEquipment?.id ?? null}
            onSelect={handleSelect}
          />
        </div>

        <div className="min-w-0">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-white">
              装备详情
            </h2>
          </div>

          <EquipmentDetail equipment={selectedEquipment} />
        </div>
      </section>
    </div>
  );
}
