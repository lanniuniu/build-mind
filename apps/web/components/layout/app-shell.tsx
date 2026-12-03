
import AppSidebar from "./app-sidebar";
import AppHeader from "./app-header";

export default function AppShell({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-background">
      <AppSidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader />

        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[1440px] p-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
