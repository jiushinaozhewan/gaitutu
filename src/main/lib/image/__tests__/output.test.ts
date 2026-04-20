// output.ts 单元测试
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join, basename } from "path";
import { buildOutputPath } from "../output";

let tmp: string;

beforeEach(() => {
  tmp = mkdtempSync(join(tmpdir(), "gaitutu-out-"));
});

afterEach(() => {
  rmSync(tmp, { recursive: true, force: true });
});

describe("buildOutputPath", () => {
  it("resize byPixel 命名为 stem_WxH.ext", () => {
    const out = buildOutputPath("C:/in/photo.jpg", tmp, {
      op: "resize",
      params: {
        mode: "byPixel",
        width: 1920,
        height: 1080,
        fit: "contain",
        keepAspect: true,
      },
    });
    expect(basename(out)).toBe("photo_1920x1080.jpg");
  });

  it("resize byPercent 命名为 stem_XXpct.ext", () => {
    const out = buildOutputPath("C:/in/photo.png", tmp, {
      op: "resize",
      params: {
        mode: "byPercent",
        percent: 50,
        fit: "contain",
        keepAspect: true,
      },
    });
    expect(basename(out)).toBe("photo_50pct.png");
  });

  it("resize 缺参数命名 _resized", () => {
    const out = buildOutputPath("C:/in/photo.jpg", tmp, {
      op: "resize",
      params: { mode: "byPixel", fit: "contain", keepAspect: true },
    });
    expect(basename(out)).toBe("photo_resized.jpg");
  });

  it("compress 命名带格式扩展名", () => {
    const out = buildOutputPath("C:/in/photo.png", tmp, {
      op: "compress",
      params: { targetKB: 200, tolerance: 5, format: "jpeg" },
    });
    expect(basename(out)).toBe("photo_compressed_200kb.jpg");
  });

  it("format 仅换扩展名，无后缀", () => {
    const out = buildOutputPath("C:/in/photo.jpg", tmp, {
      op: "format",
      params: { format: "webp", quality: 80 },
    });
    expect(basename(out)).toBe("photo.webp");
  });

  it("crop 命名 _cropped", () => {
    const out = buildOutputPath("C:/in/photo.jpg", tmp, {
      op: "crop",
      params: { left: 0, top: 0, width: 100, height: 100 },
    });
    expect(basename(out)).toBe("photo_cropped.jpg");
  });

  it("rotate 命名 _rotated_角度", () => {
    const out = buildOutputPath("C:/in/photo.jpg", tmp, {
      op: "rotate",
      params: { degrees: 90, background: "#fff" },
    });
    expect(basename(out)).toBe("photo_rotated_90.jpg");
  });

  it("idPhoto 命名 _id_预设key.jpg，忽略原扩展名", () => {
    const out = buildOutputPath("C:/in/photo.png", tmp, {
      op: "idPhoto",
      params: { presetKey: "one-inch", bgColor: "#FFFFFF" },
    });
    expect(basename(out)).toBe("photo_id_one-inch.jpg");
  });

  it("文件已存在时追加 _2、_3", () => {
    writeFileSync(join(tmp, "photo_compressed_100kb.jpg"), "a");
    writeFileSync(join(tmp, "photo_compressed_100kb_2.jpg"), "a");
    const out = buildOutputPath("C:/in/photo.jpg", tmp, {
      op: "compress",
      params: { targetKB: 100, tolerance: 5, format: "jpeg" },
    });
    expect(basename(out)).toBe("photo_compressed_100kb_3.jpg");
  });

  it("无扩展名源文件回退到 .jpg", () => {
    const out = buildOutputPath("C:/in/photo", tmp, {
      op: "rotate",
      params: { degrees: 90, background: "#fff" },
    });
    expect(basename(out)).toBe("photo_rotated_90.jpg");
  });
});
