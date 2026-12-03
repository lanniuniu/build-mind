
"use client";

import {
  Search,
  Bell,
  Plus,
  Command,
} from "lucide-react";
import Link from "next/link";

export default function AppHeader() {
  return (
    <header className="flex h-16 items-center justify-between border-b border-border bg-background/90 px-8">
      {/* Search */}
      <div className="relative w-full max-w-md">
        <Search
          size={17}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
        />

        <input
          type="text"
          placeholder="搜索装备、技能、Build..."
          className="h-10 w-full rounded-lg border border-border bg-card pl-10 pr-12 text-sm outline-none transition placeholder:text-muted focus:border-primary"
        />

        <div className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-1 rounded border border-border px-1.5 py-0.5 text-[10px] text-muted">
          <Command size={10} />
          K
        </div>
      </div>

      {/* Actions */}
      <div className="ml-6 flex shrink-0 items-center gap-3">
        <Link
          href="/builds"
          className="flex h-9 items-center gap-2 rounded-lg bg-primary px-3 text-sm font-medium text-white transition hover:opacity-90"
        >
          <Plus size={16} />
          新建 Build
        </Link>

        <button
          aria-label="通知"
          className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-border text-muted transition hover:bg-card-hover hover:text-white"
        >
          <Bell size={18} />
          <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-accent" />
        </button>
      </div>
    </header>
  );
}
