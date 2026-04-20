import { describe, it, expect } from "vitest";
import {
  assertBatchSize,
  BatchLimitError,
  MAX_BATCH_SIZE,
  MAX_FILE_BYTES,
  DEFAULT_CONCURRENCY,
} from "../limits";

describe("limits", () => {
  it("常量暴露合理默认值", () => {
    expect(MAX_FILE_BYTES).toBe(100 * 1024 * 1024);
    expect(MAX_BATCH_SIZE).toBe(500);
    expect(DEFAULT_CONCURRENCY).toBeGreaterThan(0);
  });

  it("assertBatchSize 接受 1..MAX", () => {
    expect(() => assertBatchSize(1)).not.toThrow();
    expect(() => assertBatchSize(MAX_BATCH_SIZE)).not.toThrow();
  });

  it("assertBatchSize 拒绝 0 或负数", () => {
    expect(() => assertBatchSize(0)).toThrow(BatchLimitError);
    expect(() => assertBatchSize(-1)).toThrow(BatchLimitError);
  });

  it("assertBatchSize 拒绝超过上限", () => {
    expect(() => assertBatchSize(MAX_BATCH_SIZE + 1)).toThrow(BatchLimitError);
  });

  it("BatchLimitError 保留错误信息", () => {
    try {
      assertBatchSize(9999);
      expect.fail("应当抛错");
    } catch (e) {
      expect(e).toBeInstanceOf(BatchLimitError);
      expect((e as Error).message).toContain("500");
    }
  });
});
