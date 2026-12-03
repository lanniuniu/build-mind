
import Link from "next/link";
import {
  Bot,
  Sparkles,
  ArrowRight,
  WandSparkles,
} from "lucide-react";

const suggestions = [
  "帮我生成一个高爆发近战 Build",
  "推荐一个高生存能力的流派",
  "优化我当前的装备搭配",
];

export default function AgentPromptCard() {
  return (
    <section className="relative overflow-hidden rounded-2xl border border-primary/30 bg-gradient-to-br from-[#211d3a] via-[#191a2b] to-card p-6 md:p-8">
      {/* Decorative background */}
      <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />

      <div className="relative">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/20 text-primary">
            <Bot size={24} />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-semibold text-white">
                Build Architect Agent
              </h2>
              <span className="rounded-full border border-accent/30 bg-accent/10 px-2 py-0.5 text-[10px] text-accent">
                AI POWERED
              </span>
            </div>

            <p className="mt-1 text-xs text-muted">
              让 AI 帮你规划、分析和优化游戏构筑
            </p>
          </div>
        </div>

        <h3 className="mt-7 max-w-2xl text-2xl font-bold leading-relaxed text-white">
          你想打造什么样的 Build？
        </h3>

        <p className="mt-2 text-sm text-muted">
          描述你的武器、战斗风格和目标，Agent 将为你寻找合适的构筑方案。
        </p>

        <Link
          href="/agent"
          className="mt-6 inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-white transition hover:brightness-110"
        >
          <WandSparkles size={17} />
          开始 AI 构筑
          <ArrowRight size={16} />
        </Link>

        <div className="mt-7 flex flex-wrap gap-2">
          {suggestions.map((suggestion) => (
            <Link
              key={suggestion}
              href="/agent"
              className="rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs text-gray-300 transition hover:border-primary/50 hover:bg-primary/10 hover:text-white"
            >
              <span className="mr-1 text-primary">
                <Sparkles size={11} className="inline" />
              </span>
              {suggestion}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
