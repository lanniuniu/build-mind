
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";

export default function WelcomeSection() {
  return (
    <section className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
      <div>
        <div className="mb-2 flex items-center gap-2 text-sm text-primary">
          <Sparkles size={16} />
          <span>AI Build Architect</span>
        </div>

        <h1 className="text-3xl font-bold tracking-tight text-white">
          欢迎来到 BuildMind
        </h1>

        <p className="mt-2 text-sm text-muted">
          打造你的专属流派，让每一次构筑都更有策略。
        </p>
      </div>

      <Link
        href="/builds"
        className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-border bg-card px-5 text-sm font-medium text-white transition hover:border-primary hover:bg-card-hover"
      >
        查看我的 Build
        <ArrowRight size={16} />
      </Link>
    </section>
  );
}
