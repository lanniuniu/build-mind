
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Swords,
  Bot,
  Database,
  Shield,
  Sparkles,
  Heart,
  Settings,
  ChevronDown,
} from "lucide-react";

const navigationGroups = [
  {
    title: "工作台",
    items: [
      {
        label: "首页",
        href: "/",
        icon: LayoutDashboard,
      },
      {
        label: "Build 构筑",
        href: "/builds",
        icon: Swords,
      },
      {
        label: "AI Agent",
        href: "/agent",
        icon: Bot,
      },
    ],
  },
  {
    title: "游戏资料库",
    items: [
      {
        label: "装备资料",
        href: "/database/equipment",
        icon: Shield,
      },
      {
        label: "技能资料",
        href: "/database/skills",
        icon: Sparkles,
      },
    ],
  },
  {
    title: "个人空间",
    items: [
      {
        label: "我的收藏",
        href: "/favorites",
        icon: Heart,
      },
      {
        label: "设置",
        href: "/settings",
        icon: Settings,
      },
    ],
  },
];

export default function AppSidebar() {
  const pathname = usePathname();

  function isActive(href: string) {
    if (href === "/") {
      return pathname === "/";
    }

    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <aside className="flex h-screen w-[250px] shrink-0 flex-col border-r border-border bg-sidebar">
      {/* Logo */}
      <div className="flex h-16 items-center gap-3 border-b border-border px-6">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary">
          <Swords size={21} className="text-white" />
        </div>

        <div>
          <div className="text-lg font-bold tracking-wide">
            BuildMind
          </div>
          <div className="text-[10px] tracking-[2px] text-muted">
            BUILD YOUR LEGEND
          </div>
        </div>
      </div>

      {/* Game Selector */}
      <div className="px-4 pt-5">
        <button className="flex w-full items-center justify-between rounded-xl border border-border bg-card px-3 py-3 text-left transition hover:bg-card-hover">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#30291e]">
              <Swords size={19} className="text-amber-400" />
            </div>

            <div>
              <div className="text-sm font-medium">仁王3</div>
              <div className="text-xs text-muted">当前游戏</div>
            </div>
          </div>

          <ChevronDown size={16} className="text-muted" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-7 overflow-y-auto px-3 py-7">
        {navigationGroups.map((group) => (
          <div key={group.title}>
            <div className="mb-3 px-3 text-xs font-medium tracking-wider text-muted">
              {group.title}
            </div>

            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
                      active
                        ? "bg-primary/15 font-medium text-primary"
                        : "text-muted hover:bg-card-hover hover:text-white"
                    }`}
                  >
                    <Icon size={18} />
                    <span>{item.label}</span>

                    {active && (
                      <span className="ml-auto h-1.5 w-1.5 rounded-full bg-primary" />
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* User */}
      <div className="border-t border-border p-4">
        <div className="flex items-center gap-3 rounded-xl p-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-primary to-accent font-bold text-white">
            B
          </div>

          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium">
              BuildMind 用户
            </div>
            <div className="text-xs text-muted">Free Plan</div>
          </div>
        </div>
      </div>
    </aside>
  );
}
