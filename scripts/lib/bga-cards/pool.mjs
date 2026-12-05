// 並行数を絞って非同期処理を回す。結果は items の順
import os from 'node:os';

export const CONCURRENCY = Math.max(2, Math.min(8, os.cpus().length - 1));

export async function pool(items, fn, concurrency = CONCURRENCY) {
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, worker));
  return results;
}
