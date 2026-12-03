
import Link from "next/link";
import {
  ArrowRight,
  Clock3,
  Swords,
} from "lucide-react";
import { recentBuilds } from "@/lib/mock-data";

export default function RecentBuilds() {
  return (
    <section className="rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <div>
          <h2 className="font-semibold text-white">最近编辑</h2>
          <p className="mt-1 text-xs text-muted">
            最近修改的构筑方案
          </p>
        </div>

        <Link
          href="/builds"
          className="flex items-center gap-1 text-xs text-primary hover:text-white"
        >
          查看全部
          <ArrowRight size={14} />
        </Link>
      </div>

      <div className="divide-y divide-border">
        {recentBuilds.map((build) => (
          <div
            key={build.id}
            className="flex flex-col gap-3 px-5 py-4 transition hover:bg-card-hover sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#27243d] text-primary">
                <Swords size={21} />
              </div>

              <div>
                <h3 className="text-sm font-medium text-white">
                  {build.name}
                </h3>

                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                  <span>{build.weapon}</span>
                  <span>·</span>
                  <span>{build.style}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 sm:justify-end">
              <div className="flex gap-1.5">
                {build.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md bg-white/5 px-2 py-1 text-[10px] text-gray-300"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <span className="flex items-center gap-1 text-xs text-muted">
                <Clock3 size={12} />
                {build.updatedAt}
              </span>

              <span className="text-xs text-muted">
                {build.score}
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
