import AppSidebar from "./app-sidebar";
import AppHeader from "./app-header";

export default function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-dvh overflow-hidden">
      {/* 左侧固定 */}
      <AppSidebar />

      {/* 右侧整体区域 */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        {/* 顶部固定 */}
        <div className="shrink-0">
          <AppHeader />
        </div>

        {/* 所有页面统一滚动 */}
        <main className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[1440px] p-8">{children}</div>
        </main>
      </div>
    </div>
  );
}
