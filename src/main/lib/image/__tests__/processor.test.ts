// processor.ts 单元测试
// 测试图片由 sharp 生成，避免依赖外部 fixtures。

import { describe, it, expect } from "vitest";
import sharp from "sharp";
import {
  processResize,
  processFormat,
  processCrop,
  processRotate,
  processCompress,
  processIdPhoto,
} from "../processor";

async function mkRedJpeg(w = 200, h = 200): Promise<Buffer> {
  return sharp({
    create: { width: w, height: h, channels: 3, background: "#ff0000" },
  })
    .jpeg({ quality: 90 })
    .toBuffer();
}

async function mkPhotoLikeJpeg(w = 1000, h = 1000): Promise<Buffer> {
  // 用噪声图模拟照片，便于触发可观测的压缩比变化
  const channels = 3;
  const buf = Buffer.alloc(w * h * channels);
  for (let i = 0; i < buf.length; i += 1)
    buf[i] = (i * 1103515245 + 12345) & 0xff;
  return sharp(buf, { raw: { width: w, height: h, channels } })
    .jpeg({ quality: 90 })
    .toBuffer();
}

describe("processResize", () => {
  it("byPixel 同时给宽高，按 fit=contain 输出", async () => {
    const input = await mkRedJpeg(400, 200);
    const out = await processResize(input, {
      mode: "byPixel",
      width: 100,
      height: 100,
      fit: "contain",
      keepAspect: true,
    });
    const meta = await sharp(out).metadata();
    expect(meta.width).toBe(100);
    expect(meta.height).toBe(100);
  });

  it("byPercent 50% 缩到原图一半", async () => {
    const input = await mkRedJpeg(400, 300);
    const out = await processResize(input, {
      mode: "byPercent",
      percent: 50,
      fit: "contain",
      keepAspect: true,
    });
    const meta = await sharp(out).metadata();
    expect(meta.width).toBe(200);
    expect(meta.height).toBe(150);
  });

  it("byPixel 只给宽，按宽高比自动缩高", async () => {
    const input = await mkRedJpeg(400, 200);
    const out = await processResize(input, {
      mode: "byPixel",
      width: 200,
      fit: "inside",
      keepAspect: true,
    });
    const meta = await sharp(out).metadata();
    expect(meta.width).toBe(200);
    expect(meta.height).toBe(100);
  });

  it("keepAspect=false 强制拉伸到目标尺寸", async () => {
    const input = await mkRedJpeg(400, 400);
    const out = await processResize(input, {
      mode: "byPixel",
      width: 100,
      height: 50,
      fit: "contain",
      keepAspect: false,
    });
    const meta = await sharp(out).metadata();
    expect(meta.width).toBe(100);
    expect(meta.height).toBe(50);
  });

  it("byPixel 宽高均缺失抛错", async () => {
    const input = await mkRedJpeg();
    await expect(
      processResize(input, {
        mode: "byPixel",
        fit: "contain",
        keepAspect: true,
      }),
    ).rejects.toThrow();
  });
});

describe("processFormat", () => {
  it("JPG → PNG 输出 PNG header", async () => {
    const input = await mkRedJpeg();
    const out = await processFormat(input, { format: "png", quality: 90 });
    expect(out[0]).toBe(0x89);
    expect(out[1]).toBe(0x50);
    expect(out[2]).toBe(0x4e);
    expect(out[3]).toBe(0x47);
  });

  it("JPG → WebP 输出 WebP header (RIFF + WEBP)", async () => {
    const input = await mkRedJpeg();
    const out = await processFormat(input, { format: "webp", quality: 80 });
    expect(out.subarray(0, 4).toString()).toBe("RIFF");
    expect(out.subarray(8, 12).toString()).toBe("WEBP");
  });

  it("不支持的格式抛错", async () => {
    const input = await mkRedJpeg();
    await expect(
      processFormat(input, {
        // @ts-expect-error 测试运行期保护
        format: "bmp",
        quality: 80,
      }),
    ).rejects.toThrow();
  });
});

describe("processCrop", () => {
  it("正常裁剪", async () => {
    const input = await mkRedJpeg(300, 300);
    const out = await processCrop(input, {
      left: 50,
      top: 50,
      width: 100,
      height: 80,
    });
    const meta = await sharp(out).metadata();
    expect(meta.width).toBe(100);
    expect(meta.height).toBe(80);
  });

  it("宽高 ≤0 抛错", async () => {
    const input = await mkRedJpeg();
    await expect(
      processCrop(input, { left: 0, top: 0, width: 0, height: 10 }),
    ).rejects.toThrow();
  });

  it("起点为负抛错", async () => {
    const input = await mkRedJpeg();
    await expect(
      processCrop(input, { left: -1, top: 0, width: 10, height: 10 }),
    ).rejects.toThrow();
  });
});

describe("processRotate", () => {
  it("旋转 90° 后宽高互换", async () => {
    const input = await mkRedJpeg(200, 100);
    const out = await processRotate(input, {
      degrees: 90,
      background: "#ffffff",
    });
    const meta = await sharp(out).metadata();
    expect(meta.width).toBe(100);
    expect(meta.height).toBe(200);
  });

  it("background 缺省值不报错", async () => {
    const input = await mkRedJpeg(100, 100);
    const out = await processRotate(input, { degrees: 45, background: "" });
    const meta = await sharp(out).metadata();
    expect(meta.width).toBeGreaterThan(100); // 旋转后边界变大
  });
});

describe("processCompress", () => {
  it("已小于目标 → 直接返回 q=100 的结果", async () => {
    const input = await mkRedJpeg(100, 100); // 纯色图很小
    const out = await processCompress(input, {
      targetKB: 500, // 远大于原图
      tolerance: 5,
      format: "jpeg",
    });
    expect(out.length).toBeLessThanOrEqual(500 * 1024);
    expect(out.length).toBeGreaterThan(0);
  });

  it("能压到指定 KB 以内（噪声大图）", async () => {
    const input = await mkPhotoLikeJpeg(800, 800);
    const targetKB = 30;
    const out = await processCompress(input, {
      targetKB,
      tolerance: 10,
      format: "jpeg",
    });
    expect(out.length).toBeLessThanOrEqual(targetKB * 1024);
  });

  it("WebP 格式：宽松目标可达，输出 RIFF/WEBP", async () => {
    const input = await mkPhotoLikeJpeg(600, 600);
    const targetKB = 200;
    const out = await processCompress(input, {
      targetKB,
      tolerance: 10,
      format: "webp",
    });
    expect(out.length).toBeLessThanOrEqual(targetKB * 1024);
    expect(out.subarray(0, 4).toString()).toBe("RIFF");
    expect(out.subarray(8, 12).toString()).toBe("WEBP");
  });

  it("目标过严不可达 → 兜底返回 q=1 结果（不抛错）", async () => {
    const input = await mkPhotoLikeJpeg(800, 800);
    const out = await processCompress(input, {
      targetKB: 1, // 噪声大图无法压到 1KB
      tolerance: 5,
      format: "jpeg",
    });
    // 不报错、有内容、是合法 JPEG（FF D8 起始）
    expect(out.length).toBeGreaterThan(0);
    expect(out[0]).toBe(0xff);
    expect(out[1]).toBe(0xd8);
  });

  it("targetKB ≤0 抛错", async () => {
    const input = await mkRedJpeg();
    await expect(
      processCompress(input, { targetKB: 0, tolerance: 5, format: "jpeg" }),
    ).rejects.toThrow();
  });
});

describe("processIdPhoto", () => {
  async function mkRedBgWithBlueSquare(w: number, h: number): Promise<Buffer> {
    const bg = sharp({
      create: {
        width: w,
        height: h,
        channels: 3,
        background: { r: 255, g: 0, b: 0 },
      },
    });
    const inside = await sharp({
      create: {
        width: Math.floor(w * 0.4),
        height: Math.floor(h * 0.4),
        channels: 3,
        background: { r: 0, g: 0, b: 255 },
      },
    })
      .png()
      .toBuffer();
    return bg
      .composite([
        {
          input: inside,
          left: Math.floor(w * 0.3),
          top: Math.floor(h * 0.3),
        },
      ])
      .png()
      .toBuffer();
  }

  it("输出尺寸严格匹配预设（一寸 295×413）", async () => {
    const input = await mkRedBgWithBlueSquare(800, 600);
    const out = await processIdPhoto(input, {
      presetKey: "one-inch",
      bgColor: "#FFFFFF",
    });
    const meta = await sharp(out).metadata();
    expect(meta.width).toBe(295);
    expect(meta.height).toBe(413);
    expect(meta.format).toBe("jpeg");
  });

  it("换底色后，原红底变成白底；蓝色前景保留", async () => {
    const input = await mkRedBgWithBlueSquare(600, 800); // 注意同宽高比 3:4
    const out = await processIdPhoto(input, {
      presetKey: "one-inch", // 295×413，比例 ~0.714
      bgColor: "#FFFFFF",
      tolerance: 30,
    });
    const { data, info } = await sharp(out)
      .raw()
      .toBuffer({ resolveWithObject: true });
    // 角上应为白
    const cornerIdx = 0;
    expect(data[cornerIdx]).toBeGreaterThan(240);
    expect(data[cornerIdx + 1]).toBeGreaterThan(240);
    expect(data[cornerIdx + 2]).toBeGreaterThan(240);
    // 中心应保留蓝色调
    const cx = Math.floor(info.width / 2);
    const cy = Math.floor(info.height / 2);
    const cIdx = (cy * info.width + cx) * info.channels;
    expect(data[cIdx + 2]).toBeGreaterThan(150); // B 主导
  });

  it("指定 targetKB 时输出文件大小接近/小于目标", async () => {
    const input = await mkRedBgWithBlueSquare(800, 600);
    const out = await processIdPhoto(input, {
      presetKey: "two-inch",
      bgColor: "#438EDB",
      targetKB: 20,
    });
    expect(out.length).toBeLessThanOrEqual(30 * 1024); // 容许一定偏差
  });

  it("未知 preset 抛错", async () => {
    const input = await mkRedBgWithBlueSquare(200, 200);
    await expect(
      processIdPhoto(input, {
        presetKey: "bogus",
        bgColor: "#FFFFFF",
      }),
    ).rejects.toThrow("未知证件照预设");
  });

  it("无效背景色抛错", async () => {
    const input = await mkRedBgWithBlueSquare(200, 200);
    await expect(
      processIdPhoto(input, {
        presetKey: "one-inch",
        bgColor: "not-a-color",
      }),
    ).rejects.toThrow("无效背景色");
  });
});
