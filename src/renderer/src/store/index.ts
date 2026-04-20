import { create } from "zustand";
import type {
  ResizeParams,
  CompressParams,
  FormatParams,
  CropParams,
  RotateParams,
  IdPhotoParams,
  ProcessResult,
  ToolOp,
} from "../../../main/lib/image/types";

export type ImageItem = {
  id: string;
  name: string;
  path: string; // 本地绝对路径
  size: number; // 字节
  selected: boolean;
};

export type ToolTab = ToolOp;

export type ToolParams = {
  resize: ResizeParams;
  compress: CompressParams;
  format: FormatParams;
  crop: CropParams;
  rotate: RotateParams;
  idPhoto: IdPhotoParams;
};

export type LastResult = ProcessResult & { srcName: string };

const DEFAULT_PARAMS: ToolParams = {
  resize: {
    mode: "byPixel",
    width: 1920,
    height: 1080,
    fit: "inside",
    keepAspect: true,
  },
  compress: { targetKB: 200, tolerance: 5, format: "jpeg" },
  format: { format: "webp", quality: 85 },
  crop: { left: 0, top: 0, width: 200, height: 200 },
  rotate: { degrees: 90, background: "#ffffff" },
  idPhoto: {
    presetKey: "one-inch",
    bgColor: "#FFFFFF",
    targetKB: 30,
    tolerance: 30,
    edgeSoftness: 1.5,
  },
};

type State = {
  images: ImageItem[];
  currentId: string | null;
  activeTool: ToolTab;
  outDir: string | null;
  toolParams: ToolParams;
  processing: boolean;
  lastResults: LastResult[]; // 最近一次"应用到选中"的结果
  // M3：批次进度状态
  batchId: string | null;
  batchTotal: number; // 本批总数
  batchDone: number; // 已完成数（含成功与失败）
  batchProcessingIds: Set<string>; // 正在处理的 request id 集合
};

type Actions = {
  addImages: (items: Omit<ImageItem, "selected">[]) => void;
  removeImage: (id: string) => void;
  clear: () => void;
  setCurrent: (id: string | null) => void;
  toggleSelected: (id: string) => void;
  selectAll: (v: boolean) => void;
  setActiveTool: (t: ToolTab) => void;
  setOutDir: (dir: string | null) => void;
  patchParams: <K extends keyof ToolParams>(
    tool: K,
    patch: Partial<ToolParams[K]>,
  ) => void;
  setProcessing: (v: boolean) => void;
  setLastResults: (r: LastResult[]) => void;
  startBatch: (batchId: string, total: number) => void;
  onItemProcessing: (id: string) => void;
  onItemDone: (id: string) => void;
  endBatch: () => void;
};

export const useAppStore = create<State & Actions>((set) => ({
  images: [],
  currentId: null,
  activeTool: "resize",
  outDir: null,
  toolParams: DEFAULT_PARAMS,
  processing: false,
  lastResults: [],
  batchId: null,
  batchTotal: 0,
  batchDone: 0,
  batchProcessingIds: new Set<string>(),

  addImages: (items) =>
    set((s) => {
      const existing = new Set(s.images.map((i) => i.path));
      const fresh = items
        .filter((i) => !existing.has(i.path))
        .map((i) => ({ ...i, selected: true }));
      return {
        images: [...s.images, ...fresh],
        currentId: s.currentId ?? fresh[0]?.id ?? null,
      };
    }),

  removeImage: (id) =>
    set((s) => {
      const images = s.images.filter((i) => i.id !== id);
      return {
        images,
        currentId: s.currentId === id ? (images[0]?.id ?? null) : s.currentId,
      };
    }),

  clear: () => set({ images: [], currentId: null, lastResults: [] }),

  setCurrent: (id) => set({ currentId: id }),

  toggleSelected: (id) =>
    set((s) => ({
      images: s.images.map((i) =>
        i.id === id ? { ...i, selected: !i.selected } : i,
      ),
    })),

  selectAll: (v) =>
    set((s) => ({ images: s.images.map((i) => ({ ...i, selected: v })) })),

  setActiveTool: (t) => set({ activeTool: t }),

  setOutDir: (dir) => set({ outDir: dir }),

  patchParams: (tool, patch) =>
    set((s) => ({
      toolParams: {
        ...s.toolParams,
        [tool]: { ...s.toolParams[tool], ...patch },
      },
    })),

  setProcessing: (v) => set({ processing: v }),

  setLastResults: (r) => set({ lastResults: r }),

  startBatch: (batchId, total) =>
    set({
      batchId,
      batchTotal: total,
      batchDone: 0,
      batchProcessingIds: new Set(),
      processing: true,
      lastResults: [],
    }),

  onItemProcessing: (id) =>
    set((s) => {
      const next = new Set(s.batchProcessingIds);
      next.add(id);
      return { batchProcessingIds: next };
    }),

  onItemDone: (id) =>
    set((s) => {
      const next = new Set(s.batchProcessingIds);
      next.delete(id);
      return { batchProcessingIds: next, batchDone: s.batchDone + 1 };
    }),

  endBatch: () =>
    set({
      batchId: null,
      batchProcessingIds: new Set(),
      processing: false,
    }),
}));
