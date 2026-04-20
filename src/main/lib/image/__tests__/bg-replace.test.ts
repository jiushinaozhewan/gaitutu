// bg-replace 算法单元测试
// 策略：生成已知底色的合成图，调用替换，校验像素 RGB 是否符合预期

import { describe, it, expect } from "vitest";
import sharp from "sharp";
import {
  detectBgColor,
  replaceBackgroundPixels,
  parseHexColor,
} from "../bg-replace";

async function synthImage(
  width: number,
  height: number,
  bg: [number, number, number],
  inner?: {
    x: number;
    y: number;
    w: number;
    h: number;
    color: [number, number, number];
  },
): Promise<Buffer> {
  // 背景纯色
  const img = sharp({
    create: {
      width,
      height,
      channels: 3,
      background: { r: bg[0], g: bg[1], b: bg[2] },
    },
  });
  if (!inner) return img.png().toBuffer();
  // 用 composite 画一个内部矩形作为"前景"（非背景色）
  const inside = await sharp({
    create: {
      width: inner.w,
      height: inner.h,
      channels: 3,
      background: { r: inner.color[0], g: inner.color[1], b: inner.color[2] },
    },
  })
    .png()
    .toBuffer();
  return img
    .composite([{ input: inside, left: inner.x, top: inner.y }])
    .png()
    .toBuffer();
}

function getPixel(
  data: Buffer,
  width: number,
  channels: number,
  x: number,
  y: number,
): [number, number, number] {
  const i = (y * width + x) * channels;
  return [data[i], data[i + 1], data[i + 2]];
}

describe("parseHexColor", () => {
  it("解析 6 位 hex", () => {
    expect(parseHexColor("#FF8040")).toEqual([255, 128, 64]);
  });
  it("解析 3 位 hex（扩展）", () => {
    expect(parseHexColor("#F00")).toEqual([255, 0, 0]);
  });
  it("不带 # 也可以", () => {
    expect(parseHexColor("00ff00")).toEqual([0, 255, 0]);
  });
  it("无效返回 null", () => {
    expect(parseHexColor("xyz")).toBeNull();
    expect(parseHexColor("#12")).toBeNull();
  });
});

describe("detectBgColor", () => {
  it("全红图，四角采样结果接近 (255,0,0)", async () => {
    const buf = await synthImage(50, 50, [255, 0, 0]);
    const { data, info } = await sharp(buf)
      .raw()
      .toBuffer({ resolveWithObject: true });
    const [r, g, b] = detectBgColor(
      data,
      info.width,
      info.height,
      info.channels,
      5,
    );
    expect(r).toBeGreaterThanOrEqual(250);
    expect(g).toBeLessThanOrEqual(5);
    expect(b).toBeLessThanOrEqual(5);
  });
});

describe("replaceBackgroundPixels", () => {
  it("全红底换白底：全图应近似纯白", async () => {
    const buf = await synthImage(20, 20, [255, 0, 0]);
    const { data, width, channels } = await replaceBackgroundPixels(buf, {
      toRGB: [255, 255, 255],
      tolerance: 20,
    });
    expect(channels).toBe(3);
    const [r, g, b] = getPixel(data, width, channels, 10, 10);
    expect(r).toBeGreaterThan(240);
    expect(g).toBeGreaterThan(240);
    expect(b).toBeGreaterThan(240);
  });

  it("红底 + 内部绿块换白底：内部绿块保留，外部变白", async () => {
    const buf = await synthImage(40, 40, [255, 0, 0], {
      x: 15,
      y: 15,
      w: 10,
      h: 10,
      color: [0, 255, 0],
    });
    const { data, width, channels } = await replaceBackgroundPixels(buf, {
      toRGB: [255, 255, 255],
      tolerance: 30,
    });
    // 角上应为白
    const corner = getPixel(data, width, channels, 1, 1);
    expect(corner[0]).toBeGreaterThan(240);
    expect(corner[1]).toBeGreaterThan(240);
    expect(corner[2]).toBeGreaterThan(240);
    // 内部绿块中心应保留绿色
    const center = getPixel(data, width, channels, 20, 20);
    expect(center[1]).toBeGreaterThan(200); // G 主导
    expect(center[0]).toBeLessThan(100); // R 不多
  });

  it("显式 fromRGB 覆盖自动采样", async () => {
    const buf = await synthImage(20, 20, [255, 0, 0]);
    // 声称底色是蓝，红色像素不会被替换
    const { data, width, channels } = await replaceBackgroundPixels(buf, {
      fromRGB: [0, 0, 255],
      toRGB: [255, 255, 255],
      tolerance: 10,
    });
    const [r, g, b] = getPixel(data, width, channels, 10, 10);
    expect(r).toBeGreaterThan(240); // 仍为红
    expect(g).toBeLessThan(20);
    expect(b).toBeLessThan(20);
  });

  it("tolerance=0 时完全不替换（距离必须 ≤0）", async () => {
    // 合成底色略有抖动（JPEG 后可能），我们直接用 PNG 保证精确
    const buf = await synthImage(10, 10, [255, 0, 0]);
    const { data, width, channels } = await replaceBackgroundPixels(buf, {
      fromRGB: [100, 100, 100], // 与图中色相差很大
      toRGB: [0, 255, 0],
      tolerance: 0,
    });
    const [r, g, b] = getPixel(data, width, channels, 5, 5);
    expect(r).toBeGreaterThan(240); // 不变
    expect(g).toBeLessThan(20);
    expect(b).toBeLessThan(20);
  });
});
