
"use client";

import { useEffect, useMemo, useState } from "react";
import { Database, Package, Sparkles } from "lucide-react";

import type {
  Equipment,
  EquipmentCategory,
  EquipmentRarity,
  EquipmentSlot,
  EquipmentListResponse,
} from "@/types/equipment";

import EquipmentFilters from "./equipment-filters";
import EquipmentGrid from "./equipment-grid";
import EquipmentDetail from "./equipment-detail";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  "http://localhost:4000/api";

export default function EquipmentPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<EquipmentCategory | "all">("all");
  const [slot, setSlot] = useState<EquipmentSlot | "all">("all");
  const [rarity, setRarity] = useState<EquipmentRarity | "all">("all");

  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 12,
    total: 0,
    totalPages: 0,
  });

  useEffect(() => {
    const controller = new AbortController();

    async function fetchEquipment() {
      setLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams({
          page: String(pagination.page),
          pageSize: String(pagination.pageSize),
        });

        if (search.trim()) params.set("keyword", search.trim());
        if (category !== "all") params.set("category", category);
        if (slot !== "all") params.set("slot", slot);
        if (rarity !== "all") params.set("rarity", rarity);

        const response = await fetch(
          `${API_BASE_URL}/equipment?${params.toString()}`,
          {
            signal: controller.signal,
          },
        );

        if (!response.ok) {
          throw new Error(`请求失败：HTTP ${response.status}`);
        }

        const result: EquipmentListResponse = await response.json();

        setEquipment(result.items);
        setPagination(result.pagination);

        setSelectedId((currentId) => {
          if (result.items.some((item) => item.id === currentId)) {
            return currentId;
          }

          return result.items[0]?.id ?? null;
        });
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "装备资料加载失败",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchEquipment();

    return () => controller.abort();
  }, [
    search,
    category,
    slot,
    rarity,
    pagination.page,
    pagination.pageSize,
  ]);

  const selectedEquipment = useMemo(
    () => equipment.find((item) => item.id === selectedId) ?? null,
    [equipment, selectedId],
  );

  function resetFilters() {
    setSearch("");
    setCategory("all");
    setSlot("all");
    setRarity("all");
    setPagination((current) => ({ ...current, page: 1 }));
  }

  function handleSelect(item: Equipment) {
    setSelectedId(item.id);
  }

  return (
    <div className="space-y-7">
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
            数据来自 BuildMind API
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-2 text-muted">
            <Package size={16} />
            <span className="text-xs">装备总数</span>
          </div>
          <div className="mt-2 text-2xl font-bold text-white">
            {pagination.total}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-4">
          <div className="text-xs text-muted">当前页装备</div>
          <div className="mt-2 text-2xl font-bold text-white">
            {equipment.filter((item) => item.category === "weapon").length}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-4">
          <div className="text-xs text-muted">当前页防具</div>
          <div className="mt-2 text-2xl font-bold text-white">
            {equipment.filter((item) => item.category === "armor").length}
          </div>
        </div>
      </section>

      <EquipmentFilters
        search={search}
        category={category}
        slot={slot}
        rarity={rarity}
        onSearchChange={(value) => {
          setSearch(value);
          setPagination((current) => ({ ...current, page: 1 }));
        }}
        onCategoryChange={(value) => {
          setCategory(value);
          setPagination((current) => ({ ...current, page: 1 }));
        }}
        onSlotChange={(value) => {
          setSlot(value);
          setPagination((current) => ({ ...current, page: 1 }));
        }}
        onRarityChange={(value) => {
          setRarity(value);
          setPagination((current) => ({ ...current, page: 1 }));
        }}
        onReset={resetFilters}
      />

      <section className="grid grid-cols-1 items-start gap-5 2xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">
              装备列表
            </h2>
            <span className="text-xs text-muted">
              共 {pagination.total} 件
            </span>
          </div>

          {loading ? (
            <div className="rounded-xl border border-border bg-card p-10 text-center text-sm text-muted">
              正在加载装备资料...
            </div>
          ) : error ? (
            <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-6">
              <p className="text-sm text-red-400">
                {error}
              </p>
              <p className="mt-2 text-xs text-muted">
                请检查 NestJS API 是否启动，以及 API 地址是否正确。
              </p>
            </div>
          ) : (
            <>
              <EquipmentGrid
                equipment={equipment}
                selectedId={selectedEquipment?.id ?? null}
                onSelect={handleSelect}
              />

              {pagination.totalPages > 1 && (
                <div className="mt-5 flex items-center justify-between">
                  <button
                    type="button"
                    disabled={pagination.page <= 1}
                    onClick={() =>
                      setPagination((current) => ({
                        ...current,
                        page: current.page - 1,
                      }))
                    }
                    className="rounded-lg border border-border px-4 py-2 text-sm text-white disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    上一页
                  </button>

                  <span className="text-xs text-muted">
                    第 {pagination.page} / {pagination.totalPages} 页
                  </span>

                  <button
                    type="button"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() =>
                      setPagination((current) => ({
                        ...current,
                        page: current.page + 1,
                      }))
                    }
                    className="rounded-lg border border-border px-4 py-2 text-sm text-white disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    下一页
                  </button>
                </div>
              )}
            </>
          )}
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
