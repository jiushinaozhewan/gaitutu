import { describe, it, expect } from "vitest";
import { runPool } from "../concurrency";

describe("runPool", () => {
  it("返回结果按输入顺序", async () => {
    const items = [1, 2, 3, 4, 5];
    const out = await runPool(items, 2, async (n) => n * 10);
    expect(out).toEqual([10, 20, 30, 40, 50]);
  });

  it("并发数不超过上限", async () => {
    let active = 0;
    let peak = 0;
    const items = Array.from({ length: 20 }, (_, i) => i);
    await runPool(items, 4, async () => {
      active += 1;
      peak = Math.max(peak, active);
      await new Promise((r) => setTimeout(r, 10));
      active -= 1;
    });
    expect(peak).toBeLessThanOrEqual(4);
    expect(peak).toBeGreaterThan(1); // 确实并发了
  });

  it("并发数 > 任务数时，池大小退化为任务数", async () => {
    const out = await runPool([1, 2], 100, async (n) => n);
    expect(out).toEqual([1, 2]);
  });

  it("空数组返回空结果", async () => {
    const out = await runPool([] as number[], 4, async (n) => n);
    expect(out).toEqual([]);
  });

  it("单项中抛出的错误冒泡（调用方负责容错）", async () => {
    await expect(
      runPool([1, 2, 3], 2, async (n) => {
        if (n === 2) throw new Error("boom");
        return n;
      }),
    ).rejects.toThrow("boom");
  });
});
