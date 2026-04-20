import { describe, it, expect } from "vitest";
import {
  ID_PHOTO_PRESETS,
  STANDARD_BG_COLORS,
  findPreset,
} from "../id-photo-presets";

describe("id-photo-presets", () => {
  it("预设清单覆盖 6 种常用规格", () => {
    const keys = ID_PHOTO_PRESETS.map((p) => p.key);
    expect(keys).toEqual([
      "one-inch",
      "small-one-inch",
      "two-inch",
      "passport",
      "civil-servant",
      "driver-license",
    ]);
  });

  it("一寸 / 二寸像素与 300 DPI 换算一致", () => {
    const one = findPreset("one-inch")!;
    expect(one.widthPx).toBe(295);
    expect(one.heightPx).toBe(413);
    const two = findPreset("two-inch")!;
    expect(two.widthPx).toBe(413);
    expect(two.heightPx).toBe(579);
  });

  it("findPreset 不存在返回 null", () => {
    expect(findPreset("not-a-real-key")).toBeNull();
  });

  it("STANDARD_BG_COLORS 含白蓝红", () => {
    const labels = STANDARD_BG_COLORS.map((c) => c.label);
    expect(labels).toContain("白底");
    expect(labels).toContain("蓝底");
    expect(labels).toContain("红底");
    // RGB 与 hex 对应
    const white = STANDARD_BG_COLORS.find((c) => c.label === "白底")!;
    expect(white.rgb).toEqual([255, 255, 255]);
  });
});
