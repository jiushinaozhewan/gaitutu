// 应用层面的硬约束常量与校验
// 与设计文档 §6 一致：单图 ≤100MB、批量 ≤500 张、默认并发 4

export const MAX_FILE_BYTES = 100 * 1024 * 1024;
export const MAX_BATCH_SIZE = 500;
export const DEFAULT_CONCURRENCY = 4;

export class BatchLimitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BatchLimitError";
  }
}

export function assertBatchSize(n: number): void {
  if (n <= 0) throw new BatchLimitError("批量任务为空");
  if (n > MAX_BATCH_SIZE) {
    throw new BatchLimitError(
      `一次最多处理 ${MAX_BATCH_SIZE} 张，当前 ${n} 张`,
    );
  }
}
