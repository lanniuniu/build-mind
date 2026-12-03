
import { PackageSearch } from "lucide-react";
import type { Equipment } from "@/types/equipment";
import EquipmentCard from "./equipment-card";

interface EquipmentGridProps {
  equipment: Equipment[];
  selectedId: string | null;
  onSelect: (equipment: Equipment) => void;
}

export default function EquipmentGrid({
  equipment,
  selectedId,
  onSelect,
}: EquipmentGridProps) {
  if (equipment.length === 0) {
    return (
      <div className="flex min-h-[300px] flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card/50 text-center">
        <PackageSearch size={36} className="text-muted" />

        <h3 className="mt-4 font-medium text-white">
          没有找到装备
        </h3>

        <p className="mt-2 text-sm text-muted">
          尝试更换搜索关键词或筛选条件。
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      {equipment.map((item) => (
        <EquipmentCard
          key={item.id}
          equipment={item}
          selected={selectedId === item.id}
          onClick={() => onSelect(item)}
        />
      ))}
    </div>
  );
}
