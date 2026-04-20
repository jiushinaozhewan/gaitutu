// 并发池（task pool）
// - 适用于 sharp 这类"异步释放事件循环"的 CPU 密集任务
// - 不用 worker_threads：sharp 的 libvips 计算已在 C++ 线程池里，
//   Node 主线程只调度 IO，Promise.all + concurrency limit 足够

/**
 * 用给定并发上限运行一批异步任务，按"worker 轮询"模式消费。
 * @param items 输入项
 * @param concurrency 并发数
 * @param run 单项处理函数（应处理自身错误，永不拒绝；或调用方容错）
 * @returns 与 items 顺序一致的结果数组
 */
export async function runPool<In, Out>(
  items: In[],
  concurrency: number,
  run: (item: In, index: number) => Promise<Out>,
): Promise<Out[]> {
  const n = items.length;
  const results = new Array<Out>(n);
  let next = 0;

  async function worker(): Promise<void> {
    while (true) {
      const i = next;
      next += 1;
      if (i >= n) return;
      results[i] = await run(items[i], i);
    }
  }

  const pool = Math.max(1, Math.min(concurrency, n));
  await Promise.all(Array.from({ length: pool }, () => worker()));
  return results;
}
