// 图像处理任务的共享类型定义
// 这些类型在主进程业务逻辑、IPC 通道、Renderer 侧 store 三层共享，
// 因此放在 main/lib 下、由 preload/index.d.ts 引导给 Renderer 使用。

export type FitStrategy = "contain" | "cover" | "inside" | "outside" | "fill";

export type OutputFormat = "jpeg" | "png" | "webp" | "avif";

export interface ResizeParams {
  // 三种模式只有一个生效。优先级：byPixel > byPercent
  mode: "byPixel" | "byPercent";
  width?: number; // byPixel 时使用，单位 px
  height?: number; // byPixel 时使用，单位 px
  percent?: number; // byPercent 时使用，0-1000 范围（百分数）
  fit: FitStrategy; // sharp resize fit 策略
  keepAspect: boolean; // 仅 byPixel 模式下控制是否锁定宽高比
}

export interface CompressParams {
  targetKB: number; // 目标文件大小，1-50000
  tolerance: number; // 容差百分比，默认 5（即 ±5%）
  format: "jpeg" | "webp"; // 仅有损格式支持质量调节
}

export interface FormatParams {
  format: OutputFormat;
  quality: number; // 1-100
}

export interface CropParams {
  // sharp.extract 的参数
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface RotateParams {
  degrees: number; // 任意角度，sharp 支持
  background: string; // 旋转后空白处背景色，CSS 颜色字符串
}

export interface IdPhotoParams {
  presetKey: string; // 证件照预设 key，详见 id-photo-presets.ts
  bgColor: string; // CSS 颜色字符串（替换后的目标底色）
  targetKB?: number; // 若设置，压缩到指定 KB（JPEG）
  tolerance?: number; // 底色替换阈值 0-255，默认 30
  edgeSoftness?: number; // 抗锯齿范围倍率，默认 1.5
}

export type ToolOp =
  | "resize"
  | "compress"
  | "format"
  | "crop"
  | "rotate"
  | "idPhoto";

export type OpParams =
  | { op: "resize"; params: ResizeParams }
  | { op: "compress"; params: CompressParams }
  | { op: "format"; params: FormatParams }
  | { op: "crop"; params: CropParams }
  | { op: "rotate"; params: RotateParams }
  | { op: "idPhoto"; params: IdPhotoParams };

export interface ProcessRequest {
  id: string;
  srcPath: string;
  outDir: string;
  opParams: OpParams;
}

export type ProcessResult =
  | {
      id: string;
      ok: true;
      dstPath: string;
      bytesIn: number;
      bytesOut: number;
      durationMs: number;
    }
  | { id: string; ok: false; error: string };
