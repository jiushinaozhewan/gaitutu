// dispatcher.ts 端到端测试：读真实文件 → 处理 → 写盘 → 校验
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, rmSync, writeFileSync, statSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import sharp from "sharp";
import { dispatch } from "../dispatcher";

let tmp: string;
let srcPath: string;

beforeEach(async () => {
  tmp = mkdtempSync(join(tmpdir(), "gaitutu-disp-"));
  srcPath = join(tmp, "in.jpg");
  const buf = await sharp({
    create: { width: 200, height: 100, channels: 3, background: "#0000ff" },
  })
    .jpeg({ quality: 90 })
    .toBuffer();
  writeFileSync(srcPath, buf);
});

afterEach(() => {
  rmSync(tmp, { recursive: true, force: true });
});

describe("dispatch (end-to-end)", () => {
  it("resize 写出新文件", async () => {
    const r = await dispatch({
      id: "t1",
      srcPath,
      outDir: tmp,
      opParams: {
        op: "resize",
        params: {
          mode: "byPixel",
          width: 50,
          height: 25,
          fit: "fill",
          keepAspect: false,
        },
      },
    });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.dstPath.endsWith("in_50x25.jpg")).toBe(true);
      expect(statSync(r.dstPath).size).toBeGreaterThan(0);
      expect(r.bytesIn).toBeGreaterThan(0);
      expect(r.bytesOut).toBeGreaterThan(0);
      expect(r.durationMs).toBeGreaterThanOrEqual(0);
    }
  });

  it("rotate 写出文件且可读", async () => {
    const r = await dispatch({
      id: "t2",
      srcPath,
      outDir: tmp,
      opParams: { op: "rotate", params: { degrees: 90, background: "#fff" } },
    });
    expect(r.ok).toBe(true);
    if (r.ok) {
      const meta = await sharp(r.dstPath).metadata();
      expect(meta.width).toBe(100);
      expect(meta.height).toBe(200);
    }
  });

  it("源文件不存在 → 返回 ok:false", async () => {
    const r = await dispatch({
      id: "t3",
      srcPath: join(tmp, "missing.jpg"),
      outDir: tmp,
      opParams: { op: "rotate", params: { degrees: 90, background: "#fff" } },
    });
    expect(r.ok).toBe(false);
  });

  it("非法参数 → 返回 ok:false 而非崩溃", async () => {
    const r = await dispatch({
      id: "t4",
      srcPath,
      outDir: tmp,
      opParams: {
        op: "crop",
        params: { left: 0, top: 0, width: 0, height: 10 },
      },
    });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBeTruthy();
  });
});
