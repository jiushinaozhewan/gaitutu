// dispatchBatch 集成测试：并发、进度、取消、大小上限
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import sharp from "sharp";
import { dispatchBatch, ProgressPhase } from "../dispatcher";
import type { ProcessRequest } from "../image/types";
import { BatchLimitError, MAX_BATCH_SIZE } from "../limits";

let tmp: string;

async function makeImage(path: string): Promise<void> {
  const buf = await sharp({
    create: { width: 100, height: 100, channels: 3, background: "#00ff00" },
  })
    .jpeg()
    .toBuffer();
  writeFileSync(path, buf);
}

function rotateReq(id: string, src: string, out: string): ProcessRequest {
  return {
    id,
    srcPath: src,
    outDir: out,
    opParams: { op: "rotate", params: { degrees: 90, background: "#fff" } },
  };
}

beforeEach(() => {
  tmp = mkdtempSync(join(tmpdir(), "gaitutu-batch-"));
});

afterEach(() => {
  rmSync(tmp, { recursive: true, force: true });
});

describe("dispatchBatch", () => {
  it("并发处理多张图，顺序不丢失", async () => {
    const requests: ProcessRequest[] = [];
    for (let i = 0; i < 6; i += 1) {
      const src = join(tmp, `in${i}.jpg`);
      // eslint-disable-next-line no-await-in-loop
      await makeImage(src);
      requests.push(rotateReq(`r${i}`, src, tmp));
    }
    const results = await dispatchBatch(requests, { concurrency: 3 });
    expect(results).toHaveLength(6);
    expect(results.every((r) => r.ok)).toBe(true);
    expect(results.map((r) => r.id)).toEqual([
      "r0",
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
    ]);
  });

  it("推送 processing + done 两种进度事件", async () => {
    const src = join(tmp, "in.jpg");
    await makeImage(src);
    const events: ProgressPhase[] = [];
    const results = await dispatchBatch([rotateReq("r1", src, tmp)], {
      concurrency: 1,
      onProgress: (e) => events.push(e),
    });
    expect(results[0].ok).toBe(true);
    const phases = events.map((e) => e.phase);
    expect(phases).toContain("processing");
    expect(phases).toContain("done");
  });

  it("abort signal 让余下未开始的任务立即失败", async () => {
    const requests: ProcessRequest[] = [];
    for (let i = 0; i < 5; i += 1) {
      const src = join(tmp, `in${i}.jpg`);
      // eslint-disable-next-line no-await-in-loop
      await makeImage(src);
      requests.push(rotateReq(`r${i}`, src, tmp));
    }
    const ac = new AbortController();
    // 立即取消：串行并发=1，几乎没有任务能处理
    ac.abort();
    const results = await dispatchBatch(requests, {
      concurrency: 1,
      signal: ac.signal,
    });
    const canceled = results.filter((r) => !r.ok && r.error === "CANCELED");
    expect(canceled.length).toBeGreaterThan(0);
  });

  it("空批次抛 BatchLimitError", async () => {
    await expect(dispatchBatch([], {})).rejects.toThrow(BatchLimitError);
  });

  it("超上限批次抛 BatchLimitError", async () => {
    const src = join(tmp, "in.jpg");
    await makeImage(src);
    const requests = Array.from({ length: MAX_BATCH_SIZE + 1 }, (_, i) =>
      rotateReq(`r${i}`, src, tmp),
    );
    await expect(dispatchBatch(requests, {})).rejects.toThrow(BatchLimitError);
  });

  it("源文件超过 100MB 上限返回 ok:false（而非崩溃）", async () => {
    // 写入一个"假大文件"：实际大小 150MB 的随机内容
    const hugePath = join(tmp, "huge.jpg");
    const bigBuf = Buffer.alloc(150 * 1024 * 1024, 1);
    writeFileSync(hugePath, bigBuf);
    const results = await dispatchBatch([rotateReq("h1", hugePath, tmp)], {
      concurrency: 1,
    });
    expect(results[0].ok).toBe(false);
    if (!results[0].ok) {
      expect(results[0].error).toContain("过大");
    }
  });
});
