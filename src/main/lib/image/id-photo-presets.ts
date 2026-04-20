// 证件照尺寸预设
// - 标准：300 DPI，尺寸换算 px = mm * 300 / 25.4
// - 覆盖主流报名/证件场景

import type { RGB } from "./bg-replace";

export interface IdPhotoPreset {
  key: string;
  name: string;
  widthPx: number;
  heightPx: number;
  widthMm: number;
  heightMm: number;
}

export const ID_PHOTO_PRESETS: IdPhotoPreset[] = [
  {
    key: "one-inch",
    name: "一寸 (25×35mm)",
    widthPx: 295,
    heightPx: 413,
    widthMm: 25,
    heightMm: 35,
  },
  {
    key: "small-one-inch",
    name: "小一寸 (22×32mm)",
    widthPx: 260,
    heightPx: 378,
    widthMm: 22,
    heightMm: 32,
  },
  {
    key: "two-inch",
    name: "二寸 (35×49mm)",
    widthPx: 413,
    heightPx: 579,
    widthMm: 35,
    heightMm: 49,
  },
  {
    key: "passport",
    name: "护照 (33×48mm)",
    widthPx: 390,
    heightPx: 567,
    widthMm: 33,
    heightMm: 48,
  },
  {
    key: "civil-servant",
    name: "公务员 (26×32mm)",
    widthPx: 307,
    heightPx: 378,
    widthMm: 26,
    heightMm: 32,
  },
  {
    key: "driver-license",
    name: "驾驶证 (22×32mm)",
    widthPx: 260,
    heightPx: 378,
    widthMm: 22,
    heightMm: 32,
  },
];

// 标准底色
export const STANDARD_BG_COLORS: { label: string; hex: string; rgb: RGB }[] = [
  { label: "白底", hex: "#FFFFFF", rgb: [255, 255, 255] },
  { label: "蓝底", hex: "#438EDB", rgb: [67, 142, 219] },
  { label: "红底", hex: "#D93B3B", rgb: [217, 59, 59] },
];

export function findPreset(key: string): IdPhotoPreset | null {
  return ID_PHOTO_PRESETS.find((p) => p.key === key) ?? null;
}
