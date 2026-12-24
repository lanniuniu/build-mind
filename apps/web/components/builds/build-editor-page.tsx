"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { useRouter, useSearchParams } from "next/navigation";

type GameVersion = {
  id: string;
  version: string;
  name: string;
  isCurrent: boolean;
  status: string;
};

type Game = {
  id: string;
  name: string;
  slug: string;
  versions: GameVersion[];
};

type Equipment = {
  id: string;
  name: string;
  slot: string;
  rarity: string;
  level: number;
  icon?: string | null;
  stats: Array<{
    name: string;
    value: string;
  }>;
};

type BuildEquipment = {
  equipmentId: string;
  slot: string;
  slotIndex: number;
  equipment: Equipment;
};

type Build = {
  id: string;
  name: string;
  description?: string | null;
  gameVersionId: string;
  equipments?: BuildEquipment[];
};

type BuildListResponse = {
  data: Build[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
};

type EquipmentListResponse = {
  items: Equipment[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
};

type CalculationResult = {
  effects: Record<
    string,
    {
      flat: number;
      percentAdd: number;
      percentMultiplier: number;
      sources: Array<{
        type: string;
        name: string;
        equipmentName?: string;
        equipmentSetName?: string;
        requiredCount?: number;
      }>;
    }
  >;
  mapping: {
    mappedCount: number;
    ignoredCount: number;
    unmappedCount: number;
    ignored: Array<{
      source: string;
      name: string;
      value: string;
      reason: string;
    }>;
    unmapped: Array<{
      source: string;
      name: string;
      value: string;
      reason: string;
    }>;
  };
};

type BuildValidationIssue = {
  code: string;
  severity: "error" | "warning";
  message: string;
  path: string;
};

type BuildValidationResult = {
  valid: boolean;
  totalIssues: number;
  errorCount: number;
  warningCount: number;
  issues: BuildValidationIssue[];
};

const SLOT_LABELS: Record<string, string> = {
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

const SLOT_ORDER = [
  "sword",
  "dual_swords",
  "spear",
  "helmet",
  "chest",
  "gloves",
  "legs",
  "boots",
  "accessory",
];

const RARITY_LABELS: Record<string, string> = {
  common: "普通",
  rare: "稀有",
  epic: "史诗",
  legendary: "传说",
};

export default function BuildEditorPage() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const requestedBuildId = searchParams.get("buildId");
  const [games, setGames] = useState<Game[]>([]);
  const [gameId, setGameId] = useState("");
  const [versionId, setVersionId] = useState("");

  const [builds, setBuilds] = useState<Build[]>([]);
  const [buildId, setBuildId] = useState("");

  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [selectedEquipment, setSelectedEquipment] = useState<BuildEquipment[]>(
    []
  );

  const [editBuildName, setEditBuildName] = useState("");
  const [editBuildDescription, setEditBuildDescription] = useState("");
  const [newBuildName, setNewBuildName] = useState("");
  const [equipmentSearch, setEquipmentSearch] = useState("");
  const [activeSlot, setActiveSlot] = useState("sword");

  const [calculation, setCalculation] = useState<CalculationResult | null>(
    null
  );
  const [validation, setValidation] = useState<BuildValidationResult | null>(
    null
  );
  const [validating, setValidating] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const currentGame = useMemo(
    () => games.find((game) => game.id === gameId) ?? null,
    [games, gameId]
  );

  const currentVersion = useMemo(
    () =>
      currentGame?.versions.find((version) => version.id === versionId) ?? null,
    [currentGame, versionId]
  );

  const currentBuild = useMemo(
    () => builds.find((build) => build.id === buildId) ?? null,
    [builds, buildId]
  );

  const filteredEquipment = useMemo(() => {
    return equipment.filter((item) => {
      const matchesSlot = item.slot === activeSlot;
      const matchesSearch = item.name
        .toLowerCase()
        .includes(equipmentSearch.trim().toLowerCase());

      return matchesSlot && matchesSearch;
    });
  }, [equipment, activeSlot, equipmentSearch]);

  const loadGames = useCallback(async () => {
    const result = await api<Game[]>("/games");

    setGames(result);

    const initialGame = result[0];
    if (!initialGame) return;

    setGameId(initialGame.id);

    const version =
      initialGame.versions.find((item) => item.isCurrent) ??
      initialGame.versions[0];

    if (version) {
      setVersionId(version.id);
    }
  }, []);

  const loadBuilds = useCallback(async (targetVersionId: string) => {
    const result = await api<BuildListResponse>(
      `/builds?gameVersionId=${encodeURIComponent(targetVersionId)}`
    );

    setBuilds(result.data);
    setBuildId((currentId) =>
      result.data.some((item) => item.id === currentId)
        ? currentId
        : (result.data[0]?.id ?? "")
    );
  }, []);

  const loadEquipment = useCallback(
    async (targetGameId: string, targetVersionId: string) => {
      const result = await api<EquipmentListResponse>(
        `/games/${targetGameId}/versions/${targetVersionId}/equipment?page=1&pageSize=100`
      );

      setEquipment(result.items);
    },
    []
  );

  const loadBuildDetail = useCallback(async (targetBuildId: string) => {
    if (!targetBuildId) {
      setSelectedEquipment([]);
      setCalculation(null);
      return;
    }

    const result = await api<Build>(`/builds/${targetBuildId}`);

    setSelectedEquipment(result.equipments ?? []);
    setCalculation(null);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function initialize() {
      setLoading(true);
      setError(null);

      try {
        const result = await api<Game[]>("/games");

        if (cancelled) return;

        setGames(result);

        const initialGame = result[0];

        if (!initialGame) {
          setError("目前还没有可用的游戏资料。");
          return;
        }

        // 暂时仍然使用第一个游戏。
        // 如果指定 Build 属于其他游戏，后续根据 Build 详情校正。
        const version =
          initialGame.versions.find((item) => item.isCurrent) ??
          initialGame.versions[0];

        if (!version) {
          setError("该游戏尚未创建版本。");
          return;
        }

        const [buildResult, equipmentResult] = await Promise.all([
          api<BuildListResponse>(
            `/builds?gameVersionId=${encodeURIComponent(version.id)}`
          ),
          api<EquipmentListResponse>(
            `/games/${initialGame.id}/versions/${version.id}/equipment?page=1&pageSize=100`
          ),
        ]);

        if (cancelled) return;

        setBuilds(buildResult.data);
        setEquipment(equipmentResult.items);

        let targetBuildId = "";

        if (requestedBuildId) {
          const requestedBuild = buildResult.data.find(
            (item) => item.id === requestedBuildId
          );

          if (!requestedBuild) {
            setError(
              "指定的 Build 不属于当前游戏版本，或不存在。请检查 Build ID。"
            );
            return;
          }

          targetBuildId = requestedBuild.id;
        } else {
          targetBuildId = buildResult.data[0]?.id ?? "";
        }

        setGameId(initialGame.id);
        setVersionId(version.id);
        setBuildId(targetBuildId);

        if (targetBuildId) {
          const detail = await api<Build>(`/builds/${targetBuildId}`);

          if (cancelled) return;

          setSelectedEquipment(detail.equipments ?? []);
        } else {
          setSelectedEquipment([]);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "页面初始化失败");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    initialize();

    return () => {
      cancelled = true;
    };
  }, [requestedBuildId]);

  useEffect(() => {
    if (!currentBuild) {
      setEditBuildName("");
      setEditBuildDescription("");
      return;
    }

    setEditBuildName(currentBuild.name);
    setEditBuildDescription(currentBuild.description ?? "");
  }, [currentBuild]);

  useEffect(() => {
    setValidation(null);

    if (!buildId) {
      setSelectedEquipment([]);
      setCalculation(null);
      return;
    }

    let cancelled = false;

    async function fetchDetail() {
      try {
        const detail = await api<Build>(`/builds/${buildId}`);

        if (!cancelled) {
          setSelectedEquipment(detail.equipments ?? []);
          setCalculation(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Build 加载失败");
        }
      }
    }

    fetchDetail();

    return () => {
      cancelled = true;
    };
  }, [buildId]);

  async function handleGameChange(nextGameId: string) {
    const nextGame = games.find((game) => game.id === nextGameId);
    if (!nextGame) return;

    const nextVersion =
      nextGame.versions.find((item) => item.isCurrent) ?? nextGame.versions[0];

    setGameId(nextGameId);
    setBuilds([]);
    setBuildId("");
    setSelectedEquipment([]);
    setEquipment([]);
    setCalculation(null);
    setValidation(null);

    if (!nextVersion) {
      setVersionId("");
      setError("该游戏尚未创建版本。");
      return;
    }

    setVersionId(nextVersion.id);
    setError(null);

    try {
      const [buildResult, equipmentResult] = await Promise.all([
        api<BuildListResponse>(
          `/builds?gameVersionId=${encodeURIComponent(nextVersion.id)}`
        ),
        api<EquipmentListResponse>(
          `/games/${nextGame.id}/versions/${nextVersion.id}/equipment?page=1&pageSize=100`
        ),
      ]);

      setBuilds(buildResult.data);
      setEquipment(equipmentResult.items);
      setBuildId(buildResult.data[0]?.id ?? "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "切换游戏失败");
    }
  }

  async function handleCreateBuild() {
    if (!versionId || !newBuildName.trim()) return;

    setSaving(true);
    setError(null);

    try {
      const created = await api<Build>("/builds", {
        method: "POST",
        body: JSON.stringify({
          gameVersionId: versionId,
          name: newBuildName.trim(),
        }),
      });

      setBuilds((current) => [created, ...current]);
      setBuildId(created.id);
      setNewBuildName("");
      setMessage("Build 创建成功。");
    } catch (err) {
      setError(err instanceof Error ? err.message : "创建 Build 失败");
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveBuildInfo() {
    if (!buildId || !editBuildName.trim()) {
      setError("Build 名称不能为空。");
      return;
    }

    setSaving(true);
    setError(null);
    setMessage(null);

    try {
      const updated = await api<Build>(`/builds/${buildId}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: editBuildName.trim(),
          description: editBuildDescription.trim() || null,
        }),
      });

      // 更新当前 Build 列表，确保下拉选项同步更新。
      setBuilds((current) =>
        current.map((item) =>
          item.id === updated.id
            ? {
                ...item,
                name: updated.name,
                description: updated.description,
              }
            : item
        )
      );

      setMessage("Build 基本信息已保存。");
    } catch (err) {
      setError(err instanceof Error ? err.message : "保存 Build 基本信息失败");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteBuild() {
    if (!currentBuild || deleting) return;

    const confirmed = window.confirm(
      `确定删除 Build「${currentBuild.name}」吗？\n\n删除后无法恢复。`
    );

    if (!confirmed) return;

    setDeleting(true);
    setError(null);
    setMessage(null);

    try {
      await api<void>(`/builds/${currentBuild.id}`, {
        method: "DELETE",
      });

      const remainingBuilds = builds.filter(
        (item) => item.id !== currentBuild.id
      );

      const nextBuildId = remainingBuilds[0]?.id ?? "";

      setBuilds(remainingBuilds);
      setBuildId(nextBuildId);

      // 清理旧 Build 的计算和校验结果。
      setSelectedEquipment([]);
      setCalculation(null);
      setValidation(null);

      setMessage(
        nextBuildId
          ? "Build 已删除，已切换到其他 Build。"
          : "Build 已删除，当前版本暂无其他 Build。"
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "删除 Build 失败");
    } finally {
      setDeleting(false);
    }
  }

  function handleAddEquipment(item: Equipment) {
    const existing = selectedEquipment.filter(
      (entry) => entry.equipmentId !== item.id
    );

    const usedIndexes = existing
      .filter((entry) => entry.slot === item.slot)
      .map((entry) => entry.slotIndex);

    const slotIndex = [1, 2].find((index) => !usedIndexes.includes(index));

    if (!slotIndex) {
      setError(`${SLOT_LABELS[item.slot] ?? item.slot} 已经放满两个位置。`);
      return;
    }

    setError(null);
    setCalculation(null);
    setValidation(null);

    setSelectedEquipment([
      ...existing,
      {
        equipmentId: item.id,
        slot: item.slot,
        slotIndex,
        equipment: item,
      },
    ]);
  }

  function handleRemoveEquipment(equipmentId: string) {
    setSelectedEquipment((current) =>
      current.filter((item) => item.equipmentId !== equipmentId)
    );

    setCalculation(null);
    setValidation(null);
  }

  async function handleSaveEquipment() {
    if (!buildId) return;

    setSaving(true);
    setError(null);
    setMessage(null);

    try {
      await api(`/builds/${buildId}/equipments`, {
        method: "PUT",
        body: JSON.stringify({
          equipments: selectedEquipment.map((item) => ({
            equipmentId: item.equipmentId,
            slot: item.slot,
            slotIndex: item.slotIndex,
          })),
        }),
      });

      setMessage("装备配置已保存。");
      setCalculation(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "保存装备失败");
    } finally {
      setSaving(false);
    }
  }

  async function handleValidate() {
    if (!buildId) return;

    setValidating(true);
    setError(null);
    setMessage(null);
    setValidation(null);

    try {
      // 先保存当前装备配置，确保校验的是最新数据。
      await api(`/builds/${buildId}/equipments`, {
        method: "PUT",
        body: JSON.stringify({
          equipments: selectedEquipment.map((item) => ({
            equipmentId: item.equipmentId,
            slot: item.slot,
            slotIndex: item.slotIndex,
          })),
        }),
      });

      const result = await api<BuildValidationResult>(
        `/builds/${buildId}/validate`,
        {
          method: "POST",
        }
      );

      setValidation(result);

      if (result.valid && result.warningCount === 0) {
        setMessage("Build 校验通过，没有发现问题。");
      } else if (result.valid) {
        setMessage(`Build 校验通过，但存在 ${result.warningCount} 个警告。`);
      } else {
        setMessage(`Build 校验未通过，发现 ${result.errorCount} 个错误。`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Build 校验失败");
    } finally {
      setValidating(false);
    }
  }

  async function handleCalculate() {
    if (!buildId) return;

    setSaving(true);
    setError(null);
    setMessage(null);

    try {
      // 先保存当前装备配置，避免计算到旧数据。
      await api(`/builds/${buildId}/equipments`, {
        method: "PUT",
        body: JSON.stringify({
          equipments: selectedEquipment.map((item) => ({
            equipmentId: item.equipmentId,
            slot: item.slot,
            slotIndex: item.slotIndex,
          })),
        }),
      });

      const result = await api<CalculationResult>(
        `/builds/${buildId}/calculate`,
        { method: "POST" }
      );

      setCalculation(result);
      setMessage("计算完成。");
    } catch (err) {
      setError(err instanceof Error ? err.message : "计算失败");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="rounded-xl border border-border bg-card p-10 text-center text-sm text-muted">
        正在加载 Build 编辑器...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header>
        <div className="text-xs font-medium tracking-widest text-primary">
          BUILD WORKSPACE
        </div>
        <h1 className="mt-2 text-3xl font-bold text-white">Build 构筑编辑器</h1>
        <p className="mt-2 text-sm text-muted">
          选择装备、保存配置，并计算当前构筑的装备加成。
        </p>
      </header>

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/5 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      {message && (
        <div className="rounded-lg border border-accent/30 bg-accent/5 px-4 py-3 text-sm text-accent">
          {message}
        </div>
      )}

      <section className="flex flex-wrap items-end gap-4 rounded-xl border border-border bg-card p-4">
        <label className="min-w-[200px] flex-1">
          <span className="mb-2 block text-xs text-muted">当前游戏</span>
          <select
            value={gameId}
            onChange={(event) => handleGameChange(event.target.value)}
            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-white"
          >
            {games.map((game) => (
              <option key={game.id} value={game.id}>
                {game.name}
              </option>
            ))}
          </select>
        </label>

        <div className="min-w-[180px]">
          <span className="mb-2 block text-xs text-muted">当前版本</span>
          <div className="rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-white">
            {currentVersion
              ? `${currentVersion.name} (${currentVersion.version})`
              : "未选择版本"}
          </div>
        </div>

        <label className="min-w-[220px] flex-1">
          <span className="mb-2 block text-xs text-muted">选择 Build</span>
          <select
            value={buildId}
            onChange={(event) => setBuildId(event.target.value)}
            className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-white"
          >
            <option value="">选择一个 Build</option>
            {builds.map((build) => (
              <option key={build.id} value={build.id}>
                {build.name}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          onClick={handleDeleteBuild}
          disabled={!buildId || deleting || saving || validating}
          className="rounded-lg border border-red-500/30 px-4 py-2.5 text-sm text-red-400 hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {deleting ? "删除中..." : "删除当前 Build"}
        </button>

        <div className="flex min-w-[260px] flex-1 gap-2">
          <input
            value={newBuildName}
            onChange={(event) => setNewBuildName(event.target.value)}
            placeholder="新 Build 名称"
            className="min-w-0 flex-1 rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-white outline-none focus:border-primary"
          />
          <button
            type="button"
            onClick={handleCreateBuild}
            disabled={saving || !newBuildName.trim() || !versionId}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-40"
          >
            创建
          </button>
        </div>
      </section>

      {!currentBuild ? (
        <div className="rounded-xl border border-dashed border-border p-12 text-center">
          <p className="text-sm text-muted">
            当前版本还没有 Build，请先创建一个。
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="space-y-5">
            <section className="rounded-xl border border-border bg-card p-5">
              <div className="flex flex-col gap-4">
                <div>
                  <h2 className="font-semibold text-white">Build 基本信息</h2>
                  <p className="mt-1 text-xs text-muted">
                    管理当前构筑的名称和描述。
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  <label>
                    <span className="mb-2 block text-xs text-muted">
                      Build 名称
                    </span>
                    <input
                      value={editBuildName}
                      onChange={(event) => setEditBuildName(event.target.value)}
                      maxLength={100}
                      placeholder="输入 Build 名称"
                      className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-white outline-none focus:border-primary"
                    />
                  </label>

                  <label>
                    <span className="mb-2 block text-xs text-muted">
                      Build 描述
                    </span>
                    <textarea
                      value={editBuildDescription}
                      onChange={(event) =>
                        setEditBuildDescription(event.target.value)
                      }
                      rows={3}
                      placeholder="描述这个 Build 的玩法、定位和特点..."
                      className="w-full resize-y rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-white outline-none focus:border-primary"
                    />
                  </label>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs text-muted">
                    已配置 {selectedEquipment.length} 件装备
                  </p>

                  <button
                    type="button"
                    onClick={handleSaveBuildInfo}
                    disabled={saving || !editBuildName.trim()}
                    className="rounded-lg border border-primary/40 px-4 py-2 text-sm text-primary hover:bg-primary/10 disabled:opacity-40"
                  >
                    保存基本信息
                  </button>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleSaveEquipment}
                    disabled={saving || validating}
                    className="rounded-lg border border-border px-4 py-2 text-sm text-white hover:bg-card-hover disabled:opacity-40"
                  >
                    保存配置
                  </button>

                  <button
                    type="button"
                    onClick={handleValidate}
                    disabled={saving || validating}
                    className="rounded-lg border border-accent/40 px-4 py-2 text-sm text-accent hover:bg-accent/10 disabled:opacity-40"
                  >
                    {validating ? "校验中..." : "校验 Build"}
                  </button>

                  <button
                    type="button"
                    onClick={handleCalculate}
                    disabled={saving || validating}
                    className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-40"
                  >
                    {saving ? "处理中..." : "计算加成"}
                  </button>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {SLOT_ORDER.map((slot) => {
                  const entries = selectedEquipment.filter(
                    (item) => item.slot === slot
                  );

                  return (
                    <div
                      key={slot}
                      className="rounded-lg border border-border bg-background p-3"
                    >
                      <div className="mb-3 flex items-center justify-between">
                        <span className="text-xs font-medium text-muted">
                          {SLOT_LABELS[slot]}
                        </span>
                        <span className="text-[10px] text-muted">
                          {entries.length} / 2
                        </span>
                      </div>

                      {[1, 2].map((index) => {
                        const entry = entries.find(
                          (item) => item.slotIndex === index
                        );

                        return (
                          <div
                            key={index}
                            className="mb-2 flex min-h-12 items-center justify-between rounded-md border border-border/70 px-3 last:mb-0"
                          >
                            {entry ? (
                              <>
                                <span className="truncate text-sm text-white">
                                  {entry.equipment.name}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleRemoveEquipment(entry.equipmentId)
                                  }
                                  className="ml-2 shrink-0 text-xs text-red-400 hover:text-red-300"
                                >
                                  移除
                                </button>
                              </>
                            ) : (
                              <span className="text-xs text-muted">
                                位置 {index} · 未装备
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </section>

            {validation && (
              <section className="rounded-xl border border-border bg-card p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-semibold text-white">Build 校验结果</h2>
                    <p className="mt-1 text-xs text-muted">
                      共检查出 {validation.totalIssues} 个问题
                    </p>
                  </div>

                  <span
                    className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                      validation.valid
                        ? validation.warningCount > 0
                          ? "bg-amber-500/10 text-amber-400"
                          : "bg-emerald-500/10 text-emerald-400"
                        : "bg-red-500/10 text-red-400"
                    }`}
                  >
                    {validation.valid
                      ? validation.warningCount > 0
                        ? "校验通过 · 存在警告"
                        : "校验通过"
                      : "校验未通过"}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-3">
                  <div className="rounded-lg bg-background p-3">
                    <div className="text-xs text-muted">问题总数</div>
                    <div className="mt-1 text-xl font-semibold text-white">
                      {validation.totalIssues}
                    </div>
                  </div>

                  <div className="rounded-lg bg-background p-3">
                    <div className="text-xs text-muted">错误</div>
                    <div className="mt-1 text-xl font-semibold text-red-400">
                      {validation.errorCount}
                    </div>
                  </div>

                  <div className="rounded-lg bg-background p-3">
                    <div className="text-xs text-muted">警告</div>
                    <div className="mt-1 text-xl font-semibold text-amber-400">
                      {validation.warningCount}
                    </div>
                  </div>
                </div>

                {validation.issues.length === 0 ? (
                  <div className="mt-4 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-4 text-sm text-emerald-400">
                    <div className="font-medium">没有发现问题</div>
                    <p className="mt-1 text-xs opacity-80">
                      当前 Build 的装备、技能和套装配置均通过校验。
                    </p>
                  </div>
                ) : (
                  <div className="mt-4 space-y-2">
                    {validation.issues.map((issue, index) => (
                      <div
                        key={`${issue.code}-${issue.path}-${index}`}
                        className={`rounded-lg border p-3 ${
                          issue.severity === "error"
                            ? "border-red-500/20 bg-red-500/5"
                            : "border-amber-500/20 bg-amber-500/5"
                        }`}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded px-2 py-0.5 text-[10px] font-medium ${
                              issue.severity === "error"
                                ? "bg-red-500/10 text-red-400"
                                : "bg-amber-500/10 text-amber-400"
                            }`}
                          >
                            {issue.severity === "error" ? "错误" : "警告"}
                          </span>

                          <span className="text-xs text-muted">
                            {issue.code}
                          </span>
                        </div>

                        <p className="mt-2 text-sm text-white">
                          {issue.message}
                        </p>

                        <p className="mt-1 break-all text-xs text-muted">
                          位置：{issue.path}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {calculation && (
              <section className="rounded-xl border border-border bg-card p-5">
                <h2 className="font-semibold text-white">装备加成结果</h2>

                <div className="mt-4 space-y-3">
                  {Object.entries(calculation.effects).length === 0 ? (
                    <p className="text-sm text-muted">
                      当前没有可计算的装备加成。
                    </p>
                  ) : (
                    Object.entries(calculation.effects).map(
                      ([stat, effect]) => (
                        <div
                          key={stat}
                          className="rounded-lg border border-border bg-background p-3"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-white">{stat}</span>
                            <span className="text-sm font-semibold text-accent">
                              {effect.flat !== 0
                                ? `固定值 ${effect.flat} `
                                : ""}
                              {effect.percentAdd !== 0
                                ? `+${(effect.percentAdd * 100).toFixed(2)}%`
                                : ""}
                            </span>
                          </div>

                          <div className="mt-2 space-y-1">
                            {effect.sources.map((source, index) => (
                              <p
                                key={`${source.name}-${index}`}
                                className="text-xs text-muted"
                              >
                                {source.equipmentName ??
                                  source.equipmentSetName ??
                                  source.name}
                                {source.requiredCount
                                  ? ` · ${source.requiredCount} 件效果`
                                  : ""}
                              </p>
                            ))}
                          </div>
                        </div>
                      )
                    )
                  )}
                </div>

                <div className="mt-5 grid grid-cols-3 gap-2">
                  <div className="rounded-lg bg-background p-3">
                    <div className="text-xs text-muted">已映射</div>
                    <div className="mt-1 text-xl font-semibold text-accent">
                      {calculation.mapping.mappedCount}
                    </div>
                  </div>
                  <div className="rounded-lg bg-background p-3">
                    <div className="text-xs text-muted">已忽略</div>
                    <div className="mt-1 text-xl font-semibold text-white">
                      {calculation.mapping.ignoredCount}
                    </div>
                  </div>
                  <div className="rounded-lg bg-background p-3">
                    <div className="text-xs text-muted">未映射</div>
                    <div className="mt-1 text-xl font-semibold text-amber-400">
                      {calculation.mapping.unmappedCount}
                    </div>
                  </div>
                </div>

                {calculation.mapping.unmapped.length > 0 && (
                  <div className="mt-4">
                    <h3 className="text-sm font-medium text-amber-400">
                      尚未映射的效果
                    </h3>
                    <div className="mt-2 space-y-2">
                      {calculation.mapping.unmapped.map((item, index) => (
                        <div
                          key={`${item.name}-${index}`}
                          className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3"
                        >
                          <div className="text-sm text-white">{item.name}</div>
                          <div className="mt-1 text-xs text-muted">
                            {item.value} · {item.reason}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}
          </div>

          <aside className="rounded-xl border border-border bg-card p-4">
            <h2 className="font-semibold text-white">选择装备</h2>

            <input
              value={equipmentSearch}
              onChange={(event) => setEquipmentSearch(event.target.value)}
              placeholder="搜索装备名称..."
              className="mt-4 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-white outline-none focus:border-primary"
            />

            <div className="mt-3 flex flex-wrap gap-1.5">
              {SLOT_ORDER.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setActiveSlot(slot)}
                  className={`rounded-md px-2.5 py-1.5 text-xs ${
                    activeSlot === slot
                      ? "bg-primary/20 text-primary"
                      : "bg-background text-muted hover:text-white"
                  }`}
                >
                  {SLOT_LABELS[slot]}
                </button>
              ))}
            </div>

            <div className="mt-4 max-h-[650px] space-y-2 overflow-y-auto">
              {filteredEquipment.map((item) => {
                const alreadySelected = selectedEquipment.some(
                  (entry) => entry.equipmentId === item.id
                );

                return (
                  <div
                    key={item.id}
                    className="rounded-lg border border-border bg-background p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-white">
                          {item.name}
                        </div>
                        <div className="mt-1 text-xs text-muted">
                          {RARITY_LABELS[item.rarity] ?? item.rarity}
                          {item.level ? ` · Lv.${item.level}` : ""}
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={alreadySelected}
                        onClick={() => handleAddEquipment(item)}
                        className="shrink-0 rounded-md border border-primary/40 px-2.5 py-1 text-xs text-primary disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {alreadySelected ? "已装备" : "装备"}
                      </button>
                    </div>

                    {item.stats.slice(0, 2).map((stat) => (
                      <div
                        key={stat.name}
                        className="mt-2 flex justify-between gap-2 text-xs"
                      >
                        <span className="text-muted">{stat.name}</span>
                        <span className="text-gray-300">{stat.value}</span>
                      </div>
                    ))}
                  </div>
                );
              })}

              {filteredEquipment.length === 0 && (
                <p className="py-8 text-center text-xs text-muted">
                  没有找到符合条件的装备。
                </p>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
