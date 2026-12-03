
import Link from "next/link";
import {
  ArrowUpRight,
  Swords,
  Shield,
  Zap,
} from "lucide-react";
import { featuredBuilds } from "@/lib/mock-data";

const weaponIcons = [Swords, Shield, Zap];

export default function FeaturedBuilds() {
  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="font-semibold text-white">推荐构筑</h2>
          <p className="mt-1 text-xs text-muted">
            探索不同的战斗风格
          </p>
        </div>

        <span className="text-xs text-muted">示例内容</span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {featuredBuilds.map((build, index) => {
          const Icon = weaponIcons[index] ?? Swords;

          return (
            <Link
              key={build.id}
              href="/builds"
              className="group rounded-xl border border-border bg-card p-5 transition hover:-translate-y-1 hover:border-primary/50 hover:bg-card-hover"
            >
              <div className="flex items-start justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon size={22} />
                </div>

                <ArrowUpRight
                  size={18}
                  className="text-muted transition group-hover:text-primary"
                />
              </div>

              <h3 className="mt-5 font-semibold text-white">
                {build.name}
              </h3>

              <p className="mt-2 min-h-10 text-xs leading-5 text-muted">
                {build.description}
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                {build.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md border border-border px-2 py-1 text-[10px] text-gray-300"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-border pt-4 text-xs">
                <span className="text-muted">
                  武器：{build.weapon}
                </span>

                <span className="text-primary">
                  难度：{build.difficulty}
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
