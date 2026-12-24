"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { useRouter } from "next/navigation";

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

type BuildGoal = {
  weaponSlot: string | null;
  style: string | null;
  priorities: Array<{
    effectCode: string;
    priority: number;
  }>;
  preferences: {
    preferSetBonuses: boolean | null;
    focus: string | null;
  };
  unresolved: string[];
};

type CandidateEquipment = {
  equipmentId: string;
  slot: string;
  slotIndex: number;
};

type SelectionReason = {
  type: "required" | "affix_match" | "set_bonus_match" | "fallback";
  description: string;
};

type SelectedEquipment = {
  equipmentId: string;
  name: string;
  slot: string;
  slotIndex: number;
  selectionReasons: Array<{
    type: "required" | "affix_match" | "set_bonus_match" | "fallback";
    description: string;
    effectCodes?: string[];
  }>;
  affixEffectCodes: string[];
  availableSetBonusEffectCodes: string[];
};

type SetBonus = {
  equipmentSetName?: string;
  setName?: string;
  name?: string;
  requiredCount?: number;
  effectCode?: string;
  description?: string;
  [key: string]: unknown;
};

type CalculationEffect = {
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
};

type MappingItem = {
  source: string;
  name: string;
  value: string;
  reason: string;
};

type PlanningResult = {
  analysis: {
    goal: BuildGoal;
    effectValidation: {
      valid: string[];
      invalid: string[];
      unresolved: string[];
    };
  };
  candidate: {
    candidateId: string;
    gameVersionId: string;
    equipments: CandidateEquipment[];
  };
  search: {
    matchedEffectCodes: string[];
    unmatchedEffectCodes: string[];
    availableCounts: Record<string, number>;
  };
  validation: {
    valid: boolean;
    totalIssues: number;
    errorCount: number;
    warningCount: number;
    issues: Array<{
      code: string;
      severity: "error" | "warning";
      message: string;
      path: string;
    }>;
  };
  calculation: {
    effects: Record<string, CalculationEffect>;
    mapping?: {
      mappedCount: number;
      ignoredCount: number;
      unmappedCount: number;
      ignored: MappingItem[];
      unmapped: MappingItem[];
    };
  } | null;
  explanation: {
    selectedEquipments: SelectedEquipment[];
    activatedSetBonuses: SetBonus[];
    targetEffects: {
      requested: string[];
      candidatePoolMatched: string[];
      candidatePoolUnmatched: string[];
      satisfied: string[];
      unsatisfied: string[];
    };
    setBonuses: {
      activated: SetBonus[];
      inactive: SetBonus[];
    };
    calculation: {
      effects: Record<string, CalculationEffect>;
      ignored: MappingItem[];
      unmapped: MappingItem[];
    };
  };
};

type SaveCandidateResponse = {
  build: {
    id: string;
    name: string;
    gameVersionId: string;
  };
  validation: PlanningResult["validation"];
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

const STYLE_LABELS: Record<string, string> = {
  samurai: "武士",
  ninja: "忍者",
};

const EFFECT_LABELS: Record<string, string> = {
  strong_attack_damage: "强攻击伤害",
  close_range_damage: "近距离伤害",
  weapon_skill_damage: "武技伤害",
  weapon_skill_ki_damage: "武技精力伤害",
  damage_reduction: "伤害减免",
  life_recovery: "体力恢复",
};

const REASON_LABELS: Record<string, string> = {
  required: "用户指定",
  affix_match: "装备词条命中",
  set_bonus_match: "套装效果匹配",
  fallback: "槽位补位",
};

function effectLabel(code: string) {
  return EFFECT_LABELS[code] ?? code;
}

function setBonusName(item: SetBonus) {
  return (
    item.equipmentSetName ??
    item.setName ??
    item.name ??
    item.description ??
    "套装效果"
  );
}

function formatEffectValue(effect: CalculationEffect) {
  const parts: string[] = [];

  if (effect.flat !== 0) {
    parts.push(`固定值 ${effect.flat}`);
  }

  if (effect.percentAdd !== 0) {
    parts.push(`${(effect.percentAdd * 100).toFixed(2)}%`);
  }

  if (effect.percentMultiplier !== 1) {
    parts.push(`倍率 ${(effect.percentMultiplier * 100).toFixed(2)}%`);
  }

  return parts.length > 0 ? parts.join(" / ") : "0";
}

export default function BuildPlannerPage() {
  const router = useRouter();
  const [games, setGames] = useState<Game[]>([]);
  const [gameId, setGameId] = useState("");
  const [versionId, setVersionId] = useState("");
  const [buildName, setBuildName] = useState("");
  const [buildDescription, setBuildDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [prompt, setPrompt] = useState(
    "帮我规划一个 Samurai 太刀输出流派，优先考虑强攻击伤害和近距离伤害，尽量利用套装效果。"
  );

  const [result, setResult] = useState<PlanningResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [planning, setPlanning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const currentGame = useMemo(
    () => games.find((game) => game.id === gameId) ?? null,
    [games, gameId]
  );

  const currentVersion = useMemo(
    () =>
      currentGame?.versions.find((version) => version.id === versionId) ?? null,
    [currentGame, versionId]
  );

  useEffect(() => {
    let cancelled = false;

    async function initialize() {
      setLoading(true);
      setError(null);

      try {
        const data = await api<Game[]>("/games");

        if (cancelled) return;

        setGames(data);

        const firstGame = data[0];

        if (!firstGame) {
          setError("目前还没有可用的游戏资料。");
          return;
        }

        const initialVersion =
          firstGame.versions.find((item) => item.isCurrent) ??
          firstGame.versions[0];

        if (!initialVersion) {
          setError("该游戏尚未创建版本。");
          return;
        }

        setGameId(firstGame.id);
        setVersionId(initialVersion.id);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "加载游戏资料失败");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    initialize();

    return () => {
      cancelled = true;
    };
  }, []);

  function handleGameChange(nextGameId: string) {
    const nextGame = games.find((game) => game.id === nextGameId);
    if (!nextGame) return;

    const nextVersion =
      nextGame.versions.find((item) => item.isCurrent) ?? nextGame.versions[0];

    setGameId(nextGameId);
    setVersionId(nextVersion?.id ?? "");
    setResult(null);
    setError(null);
  }

  async function handlePlan() {
    if (!gameId || !versionId) {
      setError("请先选择游戏和版本。");
      return;
    }

    if (!prompt.trim()) {
      setError("请描述你想构筑的玩法和目标。");
      return;
    }

    setPlanning(true);
    setError(null);
    setResult(null);

    try {
      const data = await api<PlanningResult>(
        `/games/${gameId}/versions/${versionId}/agent/plan`,
        {
          method: "POST",
          body: JSON.stringify({
            message: prompt.trim(),
          }),
        }
      );

      setResult(data);

      const styleLabel =
        STYLE_LABELS[data.analysis.goal.style ?? ""] ??
        data.analysis.goal.style ??
        "";

      const weaponLabel =
        SLOT_LABELS[data.analysis.goal.weaponSlot ?? ""] ??
        data.analysis.goal.weaponSlot ??
        "";

      setBuildName(
        `AI ${styleLabel}${weaponLabel}构筑`.trim() || "AI 构筑方案"
      );
      setBuildDescription(prompt.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : "构筑规划失败");
    } finally {
      setPlanning(false);
    }
  }

  async function handleSaveCandidate() {
    if (!result) return;

    if (!buildName.trim()) {
      setError("请输入 Build 名称。");
      return;
    }

    if (!result.validation.valid) {
      setError("当前候选方案校验未通过，无法保存。");
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const data = await api<SaveCandidateResponse>(
        `/games/${gameId}/versions/${versionId}/agent/save`,
        {
          method: "POST",
          body: JSON.stringify({
            name: buildName.trim(),
            description: buildDescription.trim() || null,
            candidate: result.candidate,
          }),
        }
      );

      router.push(`/builds?buildId=${encodeURIComponent(data.build.id)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "保存 Build 失败");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="rounded-xl border border-border bg-card p-10 text-center text-sm text-muted">
        正在加载游戏资料...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header>
        <div className="text-xs font-medium tracking-widest text-primary">
          BUILD ARCHITECT
        </div>
        <h1 className="mt-2 text-3xl font-bold text-white">AI 构筑规划</h1>
        <p className="mt-2 text-sm text-muted">
          描述你的战斗风格和效果目标，Agent 将搜索装备、组合候选 Build
          并验证计算结果。
        </p>
      </header>

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/5 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      <section className="rounded-xl border border-border bg-card p-5">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label>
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

          <div>
            <span className="mb-2 block text-xs text-muted">当前版本</span>
            <div className="rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-white">
              {currentVersion
                ? `${currentVersion.name} (${currentVersion.version})`
                : "未选择版本"}
            </div>
          </div>
        </div>

        <label className="mt-5 block">
          <span className="mb-2 block text-xs text-muted">
            描述你的构筑目标
          </span>
          <textarea
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            rows={5}
            maxLength={2000}
            placeholder="例如：帮我规划一个 Samurai 太刀输出流派，优先考虑强攻击伤害和近距离伤害，尽量利用套装效果。"
            className="w-full resize-y rounded-lg border border-border bg-background px-3 py-3 text-sm leading-6 text-white outline-none focus:border-primary"
          />
          <span className="mt-1 block text-right text-xs text-muted">
            {prompt.length} / 2000
          </span>
        </label>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted">
            Agent 会生成临时候选，不会自动修改已有 Build。
          </p>

          <button
            type="button"
            onClick={handlePlan}
            disabled={planning || !gameId || !versionId || !prompt.trim()}
            className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {planning ? "正在规划..." : "开始规划"}
          </button>
        </div>
      </section>

      {planning && (
        <div className="rounded-xl border border-primary/20 bg-primary/5 p-8 text-center">
          <div className="text-sm font-medium text-white">
            Agent 正在分析构筑目标
          </div>
          <p className="mt-2 text-xs text-muted">
            正在解析目标、搜索装备、组合候选并调用计算引擎...
          </p>
        </div>
      )}

      {result && (
        <div className="space-y-5">
          <section className="rounded-xl border border-border bg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold text-white">规划概览</h2>
                <p className="mt-1 text-xs text-muted">
                  本次规划生成 {result.candidate.equipments.length}{" "}
                  件装备的临时候选
                </p>
              </div>

              <span
                className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                  result.validation.valid
                    ? result.validation.warningCount > 0
                      ? "bg-amber-500/10 text-amber-400"
                      : "bg-emerald-500/10 text-emerald-400"
                    : "bg-red-500/10 text-red-400"
                }`}
              >
                {result.validation.valid
                  ? result.validation.warningCount > 0
                    ? "校验通过 · 存在警告"
                    : "校验通过"
                  : "校验未通过"}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
              <div className="rounded-lg bg-background p-3">
                <div className="text-xs text-muted">构筑风格</div>
                <div className="mt-1 text-lg font-semibold text-white">
                  {STYLE_LABELS[result.analysis.goal.style ?? ""] ??
                    result.analysis.goal.style ??
                    "未指定"}
                </div>
              </div>

              <div className="rounded-lg bg-background p-3">
                <div className="text-xs text-muted">目标武器</div>
                <div className="mt-1 text-lg font-semibold text-white">
                  {SLOT_LABELS[result.analysis.goal.weaponSlot ?? ""] ??
                    result.analysis.goal.weaponSlot ??
                    "未指定"}
                </div>
              </div>

              <div className="rounded-lg bg-background p-3">
                <div className="text-xs text-muted">校验错误</div>
                <div className="mt-1 text-lg font-semibold text-red-400">
                  {result.validation.errorCount}
                </div>
              </div>

              <div className="rounded-lg bg-background p-3">
                <div className="text-xs text-muted">校验警告</div>
                <div className="mt-1 text-lg font-semibold text-amber-400">
                  {result.validation.warningCount}
                </div>
              </div>
            </div>

            {result.analysis.goal.priorities.length > 0 && (
              <div className="mt-4">
                <div className="mb-2 text-xs text-muted">目标效果优先级</div>
                <div className="flex flex-wrap gap-2">
                  {result.analysis.goal.priorities.map((item) => (
                    <span
                      key={item.effectCode}
                      className="rounded-md border border-primary/20 bg-primary/5 px-3 py-1.5 text-xs text-primary"
                    >
                      {effectLabel(item.effectCode)} · 优先级 {item.priority}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {result.analysis.goal.unresolved.length > 0 && (
              <div className="mt-4 rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">
                <div className="text-xs font-medium text-amber-400">
                  尚未明确的目标
                </div>
                {result.analysis.goal.unresolved.map((item, index) => (
                  <p key={index} className="mt-1 text-xs text-muted">
                    {item}
                  </p>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-xl border border-border bg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold text-white">候选装备</h2>
                <p className="mt-1 text-xs text-muted">
                  每件装备的选择理由来自 Agent 的规划结果。
                </p>
              </div>
              <span className="text-xs text-muted">
                {result.explanation.selectedEquipments.length} 件
              </span>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              {result.explanation.selectedEquipments.map((item) => (
                <div
                  key={`${item.equipmentId}-${item.slotIndex}`}
                  className="rounded-lg border border-border bg-background p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs text-muted">
                        {SLOT_LABELS[item.slot] ?? item.slot} · 位置{" "}
                        {item.slotIndex}
                      </div>
                      <div className="mt-1 truncate text-sm font-semibold text-white">
                        {item.name}
                      </div>
                    </div>
                    <span className="shrink-0 rounded bg-white/5 px-2 py-1 text-[10px] text-muted">
                      已选中
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {item.selectionReasons.map((reason, index) => (
                      <span
                        key={`${reason.type}-${index}`}
                        className="rounded-md border border-primary/20 bg-primary/5 px-2 py-1 text-[10px] text-primary"
                        title={reason.description}
                      >
                        {REASON_LABELS[reason.type] ?? reason.type}
                      </span>
                    ))}
                  </div>

                  {item.selectionReasons.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {item.selectionReasons.map((reason, index) => (
                        <p
                          key={`${reason.type}-description-${index}`}
                          className="text-xs leading-5 text-muted"
                        >
                          {reason.description}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-border bg-card p-5">
            <h2 className="font-semibold text-white">目标效果达成情况</h2>

            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-4">
                <div className="text-xs font-medium text-emerald-400">
                  已满足 · {result.explanation.targetEffects.satisfied.length}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {result.explanation.targetEffects.satisfied.length > 0 ? (
                    result.explanation.targetEffects.satisfied.map((code) => (
                      <span
                        key={code}
                        className="rounded-md bg-emerald-500/10 px-2.5 py-1.5 text-xs text-emerald-300"
                      >
                        {effectLabel(code)}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-muted">暂无</span>
                  )}
                </div>
              </div>

              <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-4">
                <div className="text-xs font-medium text-amber-400">
                  未满足 · {result.explanation.targetEffects.unsatisfied.length}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {result.explanation.targetEffects.unsatisfied.length > 0 ? (
                    result.explanation.targetEffects.unsatisfied.map((code) => (
                      <span
                        key={code}
                        className="rounded-md bg-amber-500/10 px-2.5 py-1.5 text-xs text-amber-300"
                      >
                        {effectLabel(code)}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-muted">全部满足</span>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-4 text-xs text-muted">
              候选池命中：
              {result.search.matchedEffectCodes.map(effectLabel).join("、") ||
                "无"}
            </div>
            <div className="mt-1 text-xs text-muted">
              候选池未命中：
              {result.search.unmatchedEffectCodes.map(effectLabel).join("、") ||
                "无"}
            </div>
          </section>

          <section className="rounded-xl border border-border bg-card p-5">
            <h2 className="font-semibold text-white">套装效果</h2>

            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              <div>
                <div className="mb-2 text-xs font-medium text-emerald-400">
                  已激活
                </div>
                <div className="space-y-2">
                  {result.explanation.setBonuses.activated.length > 0 ? (
                    result.explanation.setBonuses.activated.map(
                      (item, index) => (
                        <div
                          key={`active-${index}`}
                          className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3"
                        >
                          <div className="text-sm text-white">
                            {setBonusName(item)}
                          </div>
                          {item.requiredCount && (
                            <div className="mt-1 text-xs text-muted">
                              {item.requiredCount} 件效果
                            </div>
                          )}
                          {item.effectCode && (
                            <div className="mt-1 text-xs text-emerald-300">
                              {effectLabel(item.effectCode)}
                            </div>
                          )}
                        </div>
                      )
                    )
                  ) : (
                    <p className="text-xs text-muted">暂无已激活套装效果。</p>
                  )}
                </div>
              </div>

              <div>
                <div className="mb-2 text-xs font-medium text-amber-400">
                  未激活 / 未达到条件
                </div>
                <div className="space-y-2">
                  {result.explanation.setBonuses.inactive.length > 0 ? (
                    result.explanation.setBonuses.inactive.map(
                      (item, index) => (
                        <div
                          key={`inactive-${index}`}
                          className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3"
                        >
                          <div className="text-sm text-white">
                            {setBonusName(item)}
                          </div>
                          {item.requiredCount && (
                            <div className="mt-1 text-xs text-muted">
                              需要 {item.requiredCount} 件
                            </div>
                          )}
                          {item.description && (
                            <div className="mt-1 text-xs text-muted">
                              {item.description}
                            </div>
                          )}
                        </div>
                      )
                    )
                  ) : (
                    <p className="text-xs text-muted">没有未激活的套装效果。</p>
                  )}
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-border bg-card p-5">
            <h2 className="font-semibold text-white">装备加成计算</h2>

            <div className="mt-4 space-y-2">
              {Object.entries(result.explanation.calculation.effects ?? {})
                .length > 0 ? (
                Object.entries(result.explanation.calculation.effects).map(
                  ([code, effect]) => (
                    <div
                      key={code}
                      className="rounded-lg border border-border bg-background p-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm text-white">
                          {effectLabel(code)}
                        </span>
                        <span className="text-sm font-semibold text-accent">
                          {formatEffectValue(effect)}
                        </span>
                      </div>

                      {effect.sources.length > 0 && (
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
                      )}
                    </div>
                  )
                )
              ) : (
                <p className="text-sm text-muted">当前没有可展示的计算结果。</p>
              )}
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2">
              <div className="rounded-lg bg-background p-3">
                <div className="text-xs text-muted">已映射</div>
                <div className="mt-1 text-xl font-semibold text-accent">
                  {result.calculation?.mapping?.mappedCount ?? 0}
                </div>
              </div>
              <div className="rounded-lg bg-background p-3">
                <div className="text-xs text-muted">已忽略</div>
                <div className="mt-1 text-xl font-semibold text-white">
                  {result.calculation?.mapping?.ignoredCount ??
                    result.explanation.calculation.ignored.length}
                </div>
              </div>
              <div className="rounded-lg bg-background p-3">
                <div className="text-xs text-muted">未映射</div>
                <div className="mt-1 text-xl font-semibold text-amber-400">
                  {result.calculation?.mapping?.unmappedCount ??
                    result.explanation.calculation.unmapped.length}
                </div>
              </div>
            </div>

            {result.explanation.calculation.unmapped.length > 0 && (
              <div className="mt-4">
                <h3 className="text-sm font-medium text-amber-400">
                  尚未映射的效果
                </h3>
                <div className="mt-2 space-y-2">
                  {result.explanation.calculation.unmapped.map(
                    (item, index) => (
                      <div
                        key={`${item.name}-${index}`}
                        className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3"
                      >
                        <div className="text-sm text-white">{item.name}</div>
                        <div className="mt-1 text-xs text-muted">
                          {item.value} · {item.reason}
                        </div>
                      </div>
                    )
                  )}
                </div>
              </div>
            )}

            {result.explanation.calculation.ignored.length > 0 && (
              <div className="mt-4">
                <h3 className="text-sm font-medium text-muted">已忽略的效果</h3>
                <div className="mt-2 space-y-2">
                  {result.explanation.calculation.ignored.map((item, index) => (
                    <div
                      key={`${item.name}-${index}`}
                      className="rounded-lg border border-border bg-background p-3"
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

          {result.validation.issues.length > 0 && (
            <section className="rounded-xl border border-border bg-card p-5">
              <h2 className="font-semibold text-white">校验问题</h2>
              <div className="mt-4 space-y-2">
                {result.validation.issues.map((issue, index) => (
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
                        className={`rounded px-2 py-0.5 text-[10px] ${
                          issue.severity === "error"
                            ? "bg-red-500/10 text-red-400"
                            : "bg-amber-500/10 text-amber-400"
                        }`}
                      >
                        {issue.severity === "error" ? "错误" : "警告"}
                      </span>
                      <span className="text-xs text-muted">{issue.code}</span>
                    </div>
                    <p className="mt-2 text-sm text-white">{issue.message}</p>
                    <p className="mt-1 break-all text-xs text-muted">
                      位置：{issue.path}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="rounded-xl border border-primary/20 bg-primary/5 p-5">
            <div>
              <h2 className="font-semibold text-white">确认并保存 Build</h2>
              <p className="mt-1 text-xs text-muted">
                保存后将创建正式 Build，并跳转到 Build 编辑器。现有 Build
                不会受到影响。
              </p>
            </div>

            <div className="mt-4 space-y-4">
              <label className="block">
                <span className="mb-2 block text-xs text-muted">
                  Build 名称
                </span>
                <input
                  value={buildName}
                  onChange={(event) => setBuildName(event.target.value)}
                  maxLength={100}
                  placeholder="请输入 Build 名称"
                  className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-white outline-none focus:border-primary"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-xs text-muted">
                  描述（可选）
                </span>
                <textarea
                  value={buildDescription}
                  onChange={(event) => setBuildDescription(event.target.value)}
                  rows={3}
                  maxLength={1000}
                  placeholder="记录这套 Build 的玩法思路"
                  className="w-full resize-y rounded-lg border border-border bg-background px-3 py-3 text-sm text-white outline-none focus:border-primary"
                />
              </label>

              {!result.validation.valid && (
                <p className="text-xs text-red-400">
                  当前候选方案存在校验错误，请先解决错误再保存。
                </p>
              )}

              {result.validation.valid &&
                result.validation.warningCount > 0 && (
                  <p className="text-xs text-amber-400">
                    当前方案存在 {result.validation.warningCount}{" "}
                    条警告，但允许保存。
                  </p>
                )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-muted">
                  将保存 {result.candidate.equipments.length} 件装备
                </span>

                <button
                  type="button"
                  onClick={handleSaveCandidate}
                  disabled={
                    saving || !buildName.trim() || !result.validation.valid
                  }
                  className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {saving ? "正在保存..." : "确认并保存 Build"}
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
