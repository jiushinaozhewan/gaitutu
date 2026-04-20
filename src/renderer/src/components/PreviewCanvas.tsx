import { useEffect, useState } from "react";
import { useAppStore } from "../store";

export default function PreviewCanvas(): JSX.Element {
  const current = useAppStore(
    (s) => s.images.find((i) => i.id === s.currentId) ?? null,
  );
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!current?.path) {
      setUrl(null);
      return;
    }
    // 使用 file:// 直接加载本地图（CSP 已放行 file:）
    const encoded = current.path.replace(/\\/g, "/");
    setUrl(`file:///${encoded}`);
  }, [current?.path]);

  return (
    <section className="flex-1 flex items-center justify-center bg-neutral-50 overflow-hidden relative">
      {!current ? (
        <div className="text-center text-neutral-400">
          <div className="text-5xl mb-3">🖼️</div>
          <div className="text-sm">选择或拖入一张图片预览</div>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3 p-6 w-full h-full">
          <div className="flex-1 flex items-center justify-center w-full overflow-hidden">
            {url && (
              <img
                src={url}
                alt={current.name}
                className="max-w-full max-h-full object-contain shadow-lg bg-white"
              />
            )}
          </div>
          <div className="text-xs text-neutral-500 truncate max-w-full">
            {current.name}
          </div>
        </div>
      )}
    </section>
  );
}
