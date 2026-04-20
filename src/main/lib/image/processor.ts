// 图像处理核心：5 个 op 的 sharp pipeline
// - 单一职责：本模块只关心"输入 Buffer + 参数 → 输出 Buffer"
// - 不涉及文件 I/O、IPC、UI；那些由调用方负责
// - 压缩 KB 用二分逼近 quality

import sharp from "sharp";
import type {
  ResizeParams,
  CompressParams,
  FormatParams,
  CropParams,
  RotateParams,
  IdPhotoParams,
  OutputFormat,
} from "./types";
import { replaceBackgroundPixels, parseHexColor } from "./bg-replace";
import { findPreset } from "./id-photo-presets";

// ─── resize ────────────────────────────────────────────
export async function processResize(
  input: Buffer,
  p: ResizeParams,
): Promise<Buffer> {
  const img = sharp(input);
  if (p.mode === "byPercent" && p.percent != null && p.percent > 0) {
    const meta = await img.metadata();
    if (!meta.width || !meta.height) throw new Error("无法读取图片尺寸");
    const w = Math.max(1, Math.round((meta.width * p.percent) / 100));
    const h = Math.max(1, Math.round((meta.height * p.percent) / 100));
    return img.resize(w, h, { fit: p.fit }).toBuffer();
  }
  // byPixel
  const w = p.width;
  const h = p.height;
  if (!w && !h) throw new Error("尺寸参数缺失：宽与高至少给一个");
  return img
    .resize(w, h, {
      fit: p.fit,
      withoutEnlargement: false,
      // keepAspect=false 时 fit='fill' 强制拉伸；否则按用户选的 fit
      ...(p.keepAspect === false ? { fit: "fill" } : {}),
    })
    .toBuffer();
}

// ─── format ────────────────────────────────────────────
export async function processFormat(
  input: Buffer,
  p: FormatParams,
): Promise<Buffer> {
  const img = sharp(input);
  return encodeWith(img, p.format, p.quality);
}

// ─── crop (extract) ────────────────────────────────────
export async function processCrop(
  input: Buffer,
  p: CropParams,
): Promise<Buffer> {
  if (p.width <= 0 || p.height <= 0) throw new Error("裁剪宽高必须为正");
  if (p.left < 0 || p.top < 0) throw new Error("裁剪起点不能为负");
  return sharp(input)
    .extract({ left: p.left, top: p.top, width: p.width, height: p.height })
    .toBuffer();
}

// ─── rotate ────────────────────────────────────────────
export async function processRotate(
  input: Buffer,
  p: RotateParams,
): Promise<Buffer> {
  return sharp(input)
    .rotate(p.degrees, { background: p.background || "#ffffff" })
    .toBuffer();
}

// ─── compress (二分逼近 quality) ─────────────────────
export async function processCompress(
  input: Buffer,
  p: CompressParams,
): Promise<Buffer> {
  if (p.targetKB <= 0) throw new Error("目标大小必须 > 0 KB");
  const targetBytes = Math.round(p.targetKB * 1024);
  const toleranceBytes = Math.round(targetBytes * (p.tolerance / 100));
  const fmt: OutputFormat = p.format;

  // 先用 q=100 编码，若已经小于目标 → 直接返回（无需压缩）
  let lo = 1;
  let hi = 100;
  const initial = await encodeWith(sharp(input), fmt, hi);
  if (initial.length <= targetBytes) return initial;

  // 二分：寻找满足 size <= target 的最大 quality
  // foundUnder 跟踪是否找过满足条件的 quality
  let best: Buffer | null = null;
  for (let iter = 0; iter < 8 && hi - lo > 1; iter += 1) {
    const q = Math.floor((lo + hi) / 2);
    // eslint-disable-next-line no-await-in-loop
    const buf = await encodeWith(sharp(input), fmt, q);
    if (buf.length > targetBytes) {
      hi = q;
    } else {
      lo = q;
      best = buf;
      if (targetBytes - buf.length <= toleranceBytes) break;
    }
  }

  // 兜底：若二分始终找不到 ≤ target 的 quality（目标过严，例如要求 10KB 但原图过大），
  // 返回 q=1 的最强压缩结果，由调用方决定是否继续/告警。
  if (best === null) {
    return encodeWith(sharp(input), fmt, 1);
  }
  return best;
}

// ─── 内部：根据格式编码 ───────────────────────────────
async function encodeWith(
  img: sharp.Sharp,
  format: OutputFormat,
  quality: number,
): Promise<Buffer> {
  const q = Math.max(1, Math.min(100, Math.round(quality)));
  switch (format) {
    case "jpeg":
      return img.jpeg({ quality: q, mozjpeg: true }).toBuffer();
    case "webp":
      return img.webp({ quality: q }).toBuffer();
    case "png":
      return img.png({ compressionLevel: 9 }).toBuffer();
    case "avif":
      return img.avif({ quality: q }).toBuffer();
    default:
      throw new Error(`不支持的格式：${format as string}`);
  }
}

// ─── idPhoto (证件照) ─────────────────────────────────
// 流水线：输入 → 按预设 cover 缩放并居中裁剪到精确尺寸 → 纯色底替换 → JPEG 编码
// 若指定 targetKB，再用二分逼近 quality 压缩到目标。
export async function processIdPhoto(
  input: Buffer,
  p: IdPhotoParams,
): Promise<Buffer> {
  const preset = findPreset(p.presetKey);
  if (!preset) throw new Error(`未知证件照预设：${p.presetKey}`);
  const toRGB = parseHexColor(p.bgColor);
  if (!toRGB) throw new Error(`无效背景色：${p.bgColor}`);

  // 1) cover 模式缩放到目标尺寸（保持宽高比，多余裁掉，居中）
  const sized = await sharp(input)
    .resize(preset.widthPx, preset.heightPx, {
      fit: "cover",
      position: "centre",
    })
    .toBuffer();

  // 2) 背景替换 —— 得到新的 RGB 像素 buffer
  const { data, width, height, channels } = await replaceBackgroundPixels(
    sized,
    {
      toRGB,
      tolerance: p.tolerance,
      edgeSoftness: p.edgeSoftness,
    },
  );

  // 3) 把像素 buffer 喂回 sharp，按 JPEG 输出；若需压到指定 KB 则二分
  const pixelSharp = (): sharp.Sharp =>
    sharp(data, { raw: { width, height, channels } });

  if (!p.targetKB || p.targetKB <= 0) {
    return encodeWith(pixelSharp(), "jpeg", 90);
  }

  const targetBytes = Math.round(p.targetKB * 1024);
  const initial = await encodeWith(pixelSharp(), "jpeg", 100);
  if (initial.length <= targetBytes) return initial;

  let lo = 1;
  let hi = 100;
  let best: Buffer | null = null;
  for (let iter = 0; iter < 8 && hi - lo > 1; iter += 1) {
    const q = Math.floor((lo + hi) / 2);
    // eslint-disable-next-line no-await-in-loop
    const buf = await encodeWith(pixelSharp(), "jpeg", q);
    if (buf.length > targetBytes) {
      hi = q;
    } else {
      lo = q;
      best = buf;
      if (targetBytes - buf.length <= targetBytes * 0.05) break;
    }
  }
  return best ?? encodeWith(pixelSharp(), "jpeg", 1);
}
