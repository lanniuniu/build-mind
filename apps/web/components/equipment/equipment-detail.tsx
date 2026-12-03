
import {
    Shield,
    Sparkles,
    Layers,
    Info,
  } from "lucide-react";
  import type { Equipment } from "@/types/equipment";
  
  interface EquipmentDetailProps {
    equipment: Equipment | null;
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
    "dual-swords": "双刀",
    spear: "长枪",
    helmet: "头盔",
    chest: "胸甲",
    gloves: "手甲",
    legs: "腿甲",
    boots: "足具",
    accessory: "饰品",
  };
  
  export default function EquipmentDetail({
    equipment,
  }: EquipmentDetailProps) {
    if (!equipment) {
      return (
        <aside className="rounded-xl border border-border bg-card p-6">
          <div className="flex min-h-[300px] flex-col items-center justify-center text-center">
            <Info size={32} className="text-muted" />
            <p className="mt-4 text-sm text-muted">
              选择一件装备查看详情
            </p>
          </div>
        </aside>
      );
    }
  
    const rarity = rarityStyles[equipment.rarity];
  
    return (
      <aside className="h-fit rounded-xl border border-border bg-card">
        {/* Header */}
        <div className="border-b border-border p-5">
          <div className="flex items-start justify-between">
            <div
              className={`flex h-16 w-16 items-center justify-center rounded-xl border text-4xl ${rarity.border} ${rarity.background}`}
            >
              {equipment.icon}
            </div>
  
            <span
              className={`rounded-md border px-2 py-1 text-xs ${rarity.color} ${rarity.border} ${rarity.background}`}
            >
              {rarity.label}
            </span>
          </div>
  
          <h2 className="mt-4 text-lg font-bold text-white">
            {equipment.name}
          </h2>
  
          <p className="mt-1 text-xs text-muted">
            {slotLabels[equipment.slot]} · 等级 {equipment.level}
          </p>
  
          <p className="mt-3 text-sm leading-6 text-muted">
            {equipment.description}
          </p>
        </div>
  
        {/* Basic Stats */}
        <div className="border-b border-border p-5">
          <div className="mb-4 flex items-center gap-2">
            <Shield size={16} className="text-primary" />
            <h3 className="text-sm font-semibold text-white">
              基础属性
            </h3>
          </div>
  
          <div className="space-y-3">
            {equipment.stats.map((stat) => (
              <div
                key={stat.name}
                className="flex items-center justify-between text-sm"
              >
                <span className="text-muted">{stat.name}</span>
                <span className="font-semibold text-white">
                  {stat.value}
                </span>
              </div>
            ))}
          </div>
        </div>
  
        {/* Affixes */}
        <div className="border-b border-border p-5">
          <div className="mb-4 flex items-center gap-2">
            <Sparkles size={16} className="text-primary" />
            <h3 className="text-sm font-semibold text-white">
              特殊词条
            </h3>
          </div>
  
          {equipment.affixes.length > 0 ? (
            <div className="space-y-3">
              {equipment.affixes.map((affix) => (
                <div
                  key={affix.id}
                  className="rounded-lg border border-border bg-background p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-white">
                      {affix.name}
                    </span>
  
                    {affix.value && (
                      <span className="text-xs font-semibold text-accent">
                        {affix.value}
                      </span>
                    )}
                  </div>
  
                  <p className="mt-1 text-xs leading-5 text-muted">
                    {affix.description}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted">
              暂无特殊词条
            </p>
          )}
        </div>
  
        {/* Set */}
        <div className="border-b border-border p-5">
          <div className="mb-3 flex items-center gap-2">
            <Layers size={16} className="text-primary" />
            <h3 className="text-sm font-semibold text-white">
              套装信息
            </h3>
          </div>
  
          {equipment.set ? (
            <>
              <p className="text-sm font-medium text-white">
                {equipment.set.name}
              </p>
              <p className="mt-1 text-xs leading-5 text-muted">
                {equipment.set.description}
              </p>
            </>
          ) : (
            <p className="text-xs text-muted">
              不属于已配置的套装
            </p>
          )}
        </div>
  
        {/* Version */}
        <div className="flex items-center justify-between p-5 text-xs">
          <span className="text-muted">数据版本</span>
          <span className="text-gray-300">
            {equipment.gameVersion}
          </span>
        </div>
      </aside>
    );
  }
  