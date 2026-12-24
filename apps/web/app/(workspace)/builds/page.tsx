import { Suspense } from "react";
import BuildEditorPage from "@/components/builds/build-editor-page";

export default function BuildsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-10 text-center text-sm text-muted">
          正在加载 Build 编辑器...
        </div>
      }
    >
      <BuildEditorPage />
    </Suspense>
  );
}
