// 图标生成脚本
// 从 build/icon.svg 生成 build/icon.png（512）与 build/icon.ico（含多分辨率）
// 运行：node scripts/generate-icon.mjs

import sharp from "sharp";
import pngToIco from "png-to-ico";
import { readFile, writeFile } from "fs/promises";
import { fileURLToPath } from "url";
import { dirname, resolve } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");
const svgPath = resolve(root, "build/icon.svg");
const pngOut = resolve(root, "build/icon.png");
const icoOut = resolve(root, "build/icon.ico");

async function main() {
  const svg = await readFile(svgPath);

  // 主 PNG（512）用于非 Windows / 应用内展示
  await sharp(svg).resize(512, 512).png().toFile(pngOut);
  console.log(`✓ ${pngOut}`);

  // ICO 必须包含 256 以上尺寸，提供多分辨率便于系统挑合适的
  const sizes = [16, 32, 48, 64, 128, 256];
  const pngBuffers = await Promise.all(
    sizes.map((size) => sharp(svg).resize(size, size).png().toBuffer()),
  );
  const ico = await pngToIco(pngBuffers);
  await writeFile(icoOut, ico);
  console.log(`✓ ${icoOut} (${sizes.join(", ")} px)`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
