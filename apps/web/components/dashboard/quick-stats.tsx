
import {
    Swords,
    Heart,
    Bot,
    TrendingUp,
  } from "lucide-react";
  import { dashboardStats } from "@/lib/mock-data";
  
  const icons = [Swords, Heart, Bot];
  
  export default function QuickStats() {
    return (
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {dashboardStats.map((stat, index) => {
          const Icon = icons[index] ?? Swords;
  
          return (
            <div
              key={stat.label}
              className="rounded-xl border border-border bg-card p-5 transition hover:border-primary/40"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-muted">{stat.label}</p>
  
                  <div className="mt-3 text-3xl font-bold text-white">
                    {stat.value}
                  </div>
                </div>
  
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon size={20} />
                </div>
              </div>
  
              <div className="mt-4 flex items-center gap-2">
                <span className="flex items-center gap-1 text-xs text-accent">
                  <TrendingUp size={13} />
                  {stat.change}
                </span>
  
                <span className="text-xs text-muted">
                  {stat.description}
                </span>
              </div>
            </div>
          );
        })}
      </section>
    );
  }
  