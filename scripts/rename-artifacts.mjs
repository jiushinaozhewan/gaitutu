// 打包后重命名 artifacts
// electron-builder 25 不支持 `zip:` 顶级配置独立 artifactName，
// 这里在 build:win 末尾把 zip 产物改名为更贴切的 green.zip。

import { renameSync, existsSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, resolve } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const dist = resolve(__dirname, "../dist");

const renames = [["改图图-0.1.0-setup.zip", "改图图-0.1.0-green.zip"]];

for (const [from, to] of renames) {
  const src = resolve(dist, from);
  const dst = resolve(dist, to);
  if (!existsSync(src)) {
    console.log(`(skip) ${from} not found`);
    continue;
  }
  if (existsSync(dst)) {
    console.log(`(skip) ${to} already exists`);
    continue;
  }
  renameSync(src, dst);
  console.log(`✓ ${from} → ${to}`);
}
