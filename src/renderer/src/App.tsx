import { useCallback, useEffect, useState } from "react";
import ImageList from "./components/ImageList";
import PreviewCanvas from "./components/PreviewCanvas";
import ToolPanel from "./components/ToolPanel";
import { useAppStore } from "./store";

export default function App(): JSX.Element {
  const addImages = useAppStore((s) => s.addImages);
  const [version, setVersion] = useState("");
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    window.api
      ?.getVersion()
      .then(setVersion)
      .catch(() => {});
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      const files = Array.from(e.dataTransfer.files).filter((f) =>
        f.type.startsWith("image/"),
      );
      if (files.length === 0) return;
      const items = files.map((f) => ({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name: f.name,
        path: window.api?.getPathForFile(f) ?? "",
        size: f.size,
      }));
      addImages(items);
    },
    [addImages],
  );

  return (
    <div
      className="flex flex-col h-full w-full"
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
    >
      <header className="flex items-center justify-between px-4 h-10 bg-white border-b border-border">
        <div className="flex items-center gap-2">
          <span className="text-lg">🎨</span>
          <span className="font-medium">改图图</span>
          {version && (
            <span className="text-xs text-neutral-400">v{version}</span>
          )}
        </div>
        <div className="text-xs text-neutral-400">
          本地处理 · 不联网 · 原图不动
        </div>
      </header>

      <main className="flex flex-1 overflow-hidden">
        <ImageList />
        <PreviewCanvas />
        <ToolPanel />
      </main>

      {dragging && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-blue-500/10 border-4 border-dashed border-blue-500">
          <div className="bg-white px-6 py-4 rounded shadow-lg text-blue-600 font-medium">
            松开鼠标添加图片
          </div>
        </div>
      )}
    </div>
  );
}
