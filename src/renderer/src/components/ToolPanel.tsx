import { useMemo, useState } from "react";
import { useAppStore, ToolTab, ToolParams, LastResult } from "../store";
import ResizePanel from "./tools/ResizePanel";
import CompressPanel from "./tools/CompressPanel";
import FormatPanel from "./tools/FormatPanel";
import CropPanel from "./tools/CropPanel";
import RotatePanel from "./tools/RotatePanel";
import IdPhotoPanel from "./tools/IdPhotoPanel";
import type { OpParams, ProcessRequest } from "../../../main/lib/image/types";

const TABS: { key: ToolTab; label: string; icon: string }[] = [
  { key: "resize", label: "尺寸", icon: "📐" },
  { key: "compress", label: "压缩 KB", icon: "🗜️" },
  { key: "format", label: "格式", icon: "🔄" },
  { key: "crop", label: "裁剪", icon: "✂️" },
  { key: "rotate", label: "旋转", icon: "🔃" },
  { key: "idPhoto", label: "证件照", icon: "🪪" },
];

const PANELS: Record<ToolTab, () => JSX.Element> = {
  resize: ResizePanel,
  compress: CompressPanel,
  format: FormatPanel,
  crop: CropPanel,
  rotate: RotatePanel,
  idPhoto: IdPhotoPanel,
};

const MAX_BATCH = 500;

function buildOpParams(tool: ToolTab, params: ToolParams): OpParams | null {
  switch (tool) {
    case "resize":
      return { op: "resize", params: params.resize };
    case "compress":
      return { op: "compress", params: params.compress };
    case "format":
      return { op: "format", params: params.format };
    case "crop":
      return { op: "crop", params: params.crop };
    case "rotate":
      return { op: "rotate", params: params.rotate };
    case "idPhoto":
      return { op: "idPhoto", params: params.idPhoto };
  }
}

function newBatchId(): string {
  return `b_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export default function ToolPanel(): JSX.Element {
  const activeTool = useAppStore((s) => s.activeTool);
  const setActiveTool = useAppStore((s) => s.setActiveTool);
  // ⚠ 绝不要写 useAppStore((s) => s.images.filter(...))：每次返回新数组
  // 会让 useSyncExternalStore 认为 state 变了 → 无限 re-render → React #185
  const images = useAppStore((s) => s.images);
  const selected = useMemo(() => images.filter((i) => i.selected), [images]);
  const outDir = useAppStore((s) => s.outDir);
  const setOutDir = useAppStore((s) => s.setOutDir);
  const toolParams = useAppStore((s) => s.toolParams);
  const processing = useAppStore((s) => s.processing);
  const lastResults = useAppStore((s) => s.lastResults);
  const setLastResults = useAppStore((s) => s.setLastResults);

  const batchId = useAppStore((s) => s.batchId);
  const batchTotal = useAppStore((s) => s.batchTotal);
  const batchDone = useAppStore((s) => s.batchDone);
  const batchProcessingIds = useAppStore((s) => s.batchProcessingIds);
  const startBatch = useAppStore((s) => s.startBatch);
  const onItemProcessing = useAppStore((s) => s.onItemProcessing);
  const onItemDone = useAppStore((s) => s.onItemDone);
  const endBatch = useAppStore((s) => s.endBatch);

  const [error, setError] = useState<string | null>(null);
  const Panel = PANELS[activeTool];

  const onApply = async (): Promise<void> => {
    setError(null);
    if (selected.length === 0) {
      setError("请先在左侧勾选要处理的图片");
      return;
    }
    if (selected.length > MAX_BATCH) {
      setError(`一次最多处理 ${MAX_BATCH} 张，请分批`);
      return;
    }
    const op = buildOpParams(activeTool, toolParams);
    if (!op) {
      setError("该工具尚未实装");
      return;
    }
    let dir = outDir;
    if (!dir) {
      dir = await window.api.chooseOutDir();
      if (!dir) return; // 用户取消
      setOutDir(dir);
    }

    const bid = newBatchId();
    startBatch(bid, selected.length);

    const requests: ProcessRequest[] = selected.map((img) => ({
      id: img.id,
      srcPath: img.path,
      outDir: dir,
      opParams: op,
    }));
    const nameById = new Map(selected.map((i) => [i.id, i.name]));

    // 订阅进度
    const unsubscribe = window.api.onBatchProgress(bid, (evt) => {
      if (evt.phase === "processing") onItemProcessing(evt.id);
      else if (evt.phase === "done") onItemDone(evt.id);
    });

    try {
      const raw = await window.api.processBatch(bid, requests);
      const results: LastResult[] = raw.map((r) => ({
        ...r,
        srcName: nameById.get(r.id) ?? r.id,
      }));
      setLastResults(results);
    } catch (e) {
      setError((e as Error).message || "批量处理失败");
    } finally {
      unsubscribe();
      endBatch();
    }
  };

  const onCancel = async (): Promise<void> => {
    if (!batchId) return;
    await window.api.cancelBatch(batchId);
  };

  const onChooseOutDir = async (): Promise<void> => {
    const d = await window.api.chooseOutDir();
    if (d) setOutDir(d);
  };

  const okCount = lastResults.filter((r) => r.ok).length;
  const failCount = lastResults.length - okCount;
  const percent =
    batchTotal > 0 ? Math.round((batchDone / batchTotal) * 100) : 0;

  return (
    <aside className="flex flex-col w-80 border-l border-border bg-panel">
      <div className="grid grid-cols-3 border-b border-border">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setActiveTool(t.key)}
            className={`flex flex-col items-center py-2 text-xs hover:bg-neutral-100 ${
              activeTool === t.key
                ? "bg-white text-blue-600 border-b-2 border-blue-600"
                : ""
            }`}
          >
            <span className="text-lg leading-none">{t.icon}</span>
            <span className="mt-1">{t.label}</span>
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <Panel />
      </div>

      <div className="border-t border-border bg-white">
        <div className="px-3 py-2 text-xs border-b border-border flex items-center gap-2">
          <span className="text-neutral-500 shrink-0">输出到：</span>
          <span
            className="flex-1 truncate text-neutral-700"
            title={outDir ?? "尚未选择"}
          >
            {outDir ?? "未选择"}
          </span>
          <button
            onClick={onChooseOutDir}
            className="text-blue-600 hover:underline"
          >
            选择
          </button>
        </div>

        {processing && (
          <div className="px-3 py-2 text-xs border-b border-border">
            <div className="flex items-center justify-between mb-1">
              <span className="text-neutral-700">
                处理中 {batchDone}/{batchTotal}（{percent}%）
              </span>
              <span className="text-neutral-400">
                并行 {batchProcessingIds.size}
              </span>
            </div>
            <div className="h-1 bg-neutral-200 rounded overflow-hidden">
              <div
                className="h-full bg-blue-600 transition-all"
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>
        )}

        {lastResults.length > 0 && !processing && (
          <div className="px-3 py-2 text-xs border-b border-border max-h-32 overflow-y-auto">
            <div className="mb-1 text-neutral-700">
              上次结果：成功 {okCount} · 失败 {failCount}
            </div>
            {lastResults.map((r, idx) => (
              <div
                key={idx}
                className={`truncate ${
                  r.ok ? "text-neutral-500" : "text-red-600"
                }`}
                title={r.ok ? r.dstPath : r.error}
              >
                {r.ok ? "✓" : "✗"} {r.srcName}
              </div>
            ))}
          </div>
        )}

        {error && (
          <div className="px-3 py-2 text-xs text-red-600 bg-red-50 border-b border-red-200">
            {error}
          </div>
        )}

        <div className="p-3 flex gap-2">
          {processing ? (
            <button
              onClick={onCancel}
              className="flex-1 py-2 text-sm bg-red-600 text-white rounded hover:bg-red-700"
            >
              取消
            </button>
          ) : (
            <button
              onClick={onApply}
              disabled={selected.length === 0}
              className="flex-1 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-neutral-300 disabled:cursor-not-allowed"
            >
              应用到选中（{selected.length}）
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
