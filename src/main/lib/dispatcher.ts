// 调度器：把 ProcessRequest 分发到各 op，处理文件 I/O 与计时
// M3：增加批量并发 + 进度事件 + 取消信号 + 单图大小上限

import { readFile, writeFile, mkdir, stat } from "fs/promises";
import { dirname } from "path";
import {
  processResize,
  processCompress,
  processFormat,
  processCrop,
  processRotate,
  processIdPhoto,
} from "./image/processor";
import { buildOutputPath } from "./image/output";
import type { ProcessRequest, ProcessResult } from "./image/types";
import { MAX_FILE_BYTES, DEFAULT_CONCURRENCY, assertBatchSize } from "./limits";
import { runPool } from "./concurrency";

export type ProgressPhase =
  | { id: string; phase: "processing"; index: number; total: number }
  | {
      id: string;
      phase: "done";
      index: number;
      total: number;
      result: ProcessResult;
    };

export interface BatchOptions {
  concurrency?: number;
  onProgress?: (evt: ProgressPhase) => void;
  signal?: AbortSignal;
}

// ─── 单张处理 ───────────────────────────────────────────
export async function dispatch(req: ProcessRequest): Promise<ProcessResult> {
  const t0 = Date.now();
  try {
    const srcStat = await stat(req.srcPath);
    if (srcStat.size > MAX_FILE_BYTES) {
      return {
        id: req.id,
        ok: false,
        error: `文件过大：${(srcStat.size / 1024 / 1024).toFixed(1)} MB，上限 ${MAX_FILE_BYTES / 1024 / 1024} MB`,
      };
    }
    const input = await readFile(req.srcPath);
    let output: Buffer;

    switch (req.opParams.op) {
      case "resize":
        output = await processResize(input, req.opParams.params);
        break;
      case "compress":
        output = await processCompress(input, req.opParams.params);
        break;
      case "format":
        output = await processFormat(input, req.opParams.params);
        break;
      case "crop":
        output = await processCrop(input, req.opParams.params);
        break;
      case "rotate":
        output = await processRotate(input, req.opParams.params);
        break;
      case "idPhoto":
        output = await processIdPhoto(input, req.opParams.params);
        break;
      default: {
        const _exhaustive: never = req.opParams;
        throw new Error(`未知 op: ${JSON.stringify(_exhaustive)}`);
      }
    }

    const dstPath = buildOutputPath(req.srcPath, req.outDir, req.opParams);
    await mkdir(dirname(dstPath), { recursive: true });
    await writeFile(dstPath, output);

    return {
      id: req.id,
      ok: true,
      dstPath,
      bytesIn: srcStat.size,
      bytesOut: output.length,
      durationMs: Date.now() - t0,
    };
  } catch (e) {
    const err = e as Error;
    return { id: req.id, ok: false, error: err.message || String(err) };
  }
}

// ─── 批量处理 ───────────────────────────────────────────
export async function dispatchBatch(
  requests: ProcessRequest[],
  opts: BatchOptions = {},
): Promise<ProcessResult[]> {
  assertBatchSize(requests.length);
  const concurrency = opts.concurrency ?? DEFAULT_CONCURRENCY;
  const total = requests.length;

  return runPool(requests, concurrency, async (req, index) => {
    // 取消检查：如果已取消，立即返回失败，不读盘不处理
    if (opts.signal?.aborted) {
      const canceled: ProcessResult = {
        id: req.id,
        ok: false,
        error: "CANCELED",
      };
      opts.onProgress?.({
        id: req.id,
        phase: "done",
        index,
        total,
        result: canceled,
      });
      return canceled;
    }
    opts.onProgress?.({ id: req.id, phase: "processing", index, total });
    const result = await dispatch(req);
    opts.onProgress?.({ id: req.id, phase: "done", index, total, result });
    return result;
  });
}
