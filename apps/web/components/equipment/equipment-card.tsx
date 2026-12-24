import type { Equipment } from "@/types/equipment";

interface EquipmentCardProps {
  equipment: Equipment;
  selected: boolean;
  onClick: () => void;
}

const rarityStyles = {
  common: {
    label: "普通",
    color: "text-gray-300",
    border: "border-gray-500/30",
    background: "bg-gray-500/10",
  },
  rare: {
    label: "稀有",
    color: "text-sky-400",
    border: "border-sky-400/30",
    background: "bg-sky-400/10",
  },
  epic: {
    label: "史诗",
    color: "text-purple-400",
    border: "border-purple-400/30",
    background: "bg-purple-400/10",
  },
  legendary: {
    label: "传说",
    color: "text-amber-400",
    border: "border-amber-400/30",
    background: "bg-amber-400/10",
  },
};

const slotLabels: Record<string, string> = {
  sword: "太刀",
  dual_swords: "双刀",
  spear: "长枪",
  helmet: "头盔",
  chest: "胸甲",
  gloves: "手甲",
  legs: "腿甲",
  boots: "足具",
  accessory: "饰品",
};

export default function EquipmentCard({
  equipment,
  selected,
  onClick,
}: EquipmentCardProps) {
  const rarity = rarityStyles[
    equipment.rarity as keyof typeof rarityStyles
  ] ?? {
    label: "未设置",
    color: "text-gray-400",
    border: "border-gray-500/30",
    background: "bg-gray-500/10",
  };

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`group w-full rounded-xl border bg-card p-4 text-left transition hover:-translate-y-0.5 hover:bg-card-hover ${
        selected
          ? "border-primary ring-1 ring-primary/40"
          : "border-border hover:border-primary/50"
      }`}
    >
      <div className="flex items-start justify-between">
        <div
          className={`flex h-14 w-14 items-center justify-center rounded-xl border text-3xl ${rarity.border} ${rarity.background}`}
        >
          {equipment.icon}
        </div>

        <span
          className={`rounded-md border px-2 py-1 text-[10px] ${rarity.color} ${rarity.border} ${rarity.background}`}
        >
          {rarity.label}
        </span>
      </div>

      <div className="mt-4">
        <h3 className="truncate text-sm font-semibold text-white">
          {equipment.name}
        </h3>

        <p className="mt-1 text-xs text-muted">
          {slotLabels[equipment.slot]} · Lv.{equipment.level}
        </p>
      </div>

      <div className="mt-4 space-y-2 border-t border-border pt-3">
        {equipment.stats.slice(0, 2).map((stat) => (
          <div
            key={stat.name}
            className="flex items-center justify-between text-xs"
          >
            <span className="text-muted">{stat.name}</span>
            <span className="font-medium text-gray-200">{stat.value}</span>
          </div>
        ))}
      </div>
    </button>
  );
}
