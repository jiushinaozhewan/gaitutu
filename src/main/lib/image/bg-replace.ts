// 纯色背景替换
// - 适用：已经在纯色底前拍摄的证件照
// - 原理：采样四角（近似证件照背景区域）估算底色，逐像素按距离阈值替换
// - 抗锯齿：距离接近阈值的像素做 alpha 加权混合，减少生硬边缘
// - 不支持：复杂背景、头发/衣角与背景撞色 —— 文档 §5.1 已明示

import sharp from "sharp";

export type RGB = [number, number, number];

export interface BgReplaceOptions {
  fromRGB?: RGB; // 不给则自动采样
  toRGB: RGB;
  tolerance?: number; // 单通道平均距离阈值，0-255，默认 30
  edgeSoftness?: number; // 抗锯齿范围倍率，默认 1.5（即阈值~1.5 倍阈值为软边）
  sampleSize?: number; // 每角采样边长，默认 10
}

/**
 * 从原始像素数据（RGB 顺序）估算四角的平均底色。
 * 对四角区域取 RGB 平均 → 四角再平均 → 最终估值。
 */
export function detectBgColor(
  data: Buffer | Uint8Array,
  width: number,
  height: number,
  channels: number,
  sampleSize = 10,
): RGB {
  const size = Math.max(1, Math.min(sampleSize, width, height));
  const corners: [number, number][] = [
    [0, 0],
    [width - size, 0],
    [0, height - size],
    [width - size, height - size],
  ];
  let r = 0;
  let g = 0;
  let b = 0;
  let count = 0;
  for (const [x0, y0] of corners) {
    for (let y = y0; y < y0 + size; y += 1) {
      for (let x = x0; x < x0 + size; x += 1) {
        const i = (y * width + x) * channels;
        r += data[i];
        g += data[i + 1];
        b += data[i + 2];
        count += 1;
      }
    }
  }
  return [Math.round(r / count), Math.round(g / count), Math.round(b / count)];
}

/**
 * 替换输入图像的纯色背景为目标颜色。
 * 返回编码前的 RGB 像素 Buffer + 元数据，便于后续再接 sharp pipeline。
 */
export async function replaceBackgroundPixels(
  input: Buffer,
  opts: BgReplaceOptions,
): Promise<{ data: Buffer; width: number; height: number; channels: 3 }> {
  const tolerance = Math.max(0, opts.tolerance ?? 30);
  const softness = Math.max(1, opts.edgeSoftness ?? 1.5);
  const edgeUpper = tolerance * softness;

  // 确保读到 3 通道 RGB（扁平化 alpha 后更一致）
  const { data, info } = await sharp(input)
    .flatten({ background: { r: 255, g: 255, b: 255 } })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height } = info;
  const channels = 3 as const;

  const [fr, fg, fb] =
    opts.fromRGB ??
    detectBgColor(data, width, height, info.channels, opts.sampleSize);
  const [tr, tg, tb] = opts.toRGB;

  // 生成新数据（3 通道）
  const out = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const srcIdx = (y * width + x) * info.channels;
      const dstIdx = (y * width + x) * 3;
      const r = data[srcIdx];
      const g = data[srcIdx + 1];
      const b = data[srcIdx + 2];

      // 使用单通道平均距离
      const dist = (Math.abs(r - fr) + Math.abs(g - fg) + Math.abs(b - fb)) / 3;

      if (dist <= tolerance) {
        // 完全替换
        out[dstIdx] = tr;
        out[dstIdx + 1] = tg;
        out[dstIdx + 2] = tb;
      } else if (dist <= edgeUpper) {
        // 抗锯齿：线性混合
        const w = 1 - (dist - tolerance) / (edgeUpper - tolerance); // 0..1
        out[dstIdx] = Math.round(tr * w + r * (1 - w));
        out[dstIdx + 1] = Math.round(tg * w + g * (1 - w));
        out[dstIdx + 2] = Math.round(tb * w + b * (1 - w));
      } else {
        // 保留原色
        out[dstIdx] = r;
        out[dstIdx + 1] = g;
        out[dstIdx + 2] = b;
      }
    }
  }
  return { data: out, width, height, channels };
}

/** CSS 颜色字符串（#RRGGBB 或 #RGB）转 RGB 三元组；失败返回 null。 */
export function parseHexColor(hex: string): RGB | null {
  const m = hex.trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return null;
  const v = m[1];
  const full =
    v.length === 3
      ? v
          .split("")
          .map((c) => c + c)
          .join("")
      : v;
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}
