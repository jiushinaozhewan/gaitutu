// 输出文件命名规则：原文件名_描述性后缀.扩展名
// 例：photo.jpg → photo_compressed.jpg
//     photo.jpg → photo_1920x1080.jpg
//     photo.jpg → photo_rotated_90.jpg

import { basename, extname, join } from "path";
import { existsSync } from "fs";
import type { OpParams, OutputFormat } from "./types";

const FORMAT_EXT: Record<OutputFormat, string> = {
  jpeg: ".jpg",
  png: ".png",
  webp: ".webp",
  avif: ".avif",
};

/**
 * 根据原路径与操作生成输出路径。
 * - 输出扩展名：format/compress 的格式决定；其余保持原扩展名
 * - 后缀语义：每个 op 有自己的后缀
 * - 冲突避让：若目标文件已存在，追加 _2、_3 …
 */
export function buildOutputPath(
  srcPath: string,
  outDir: string,
  opParams: OpParams,
): string {
  const stem = basename(srcPath, extname(srcPath));
  const srcExt = extname(srcPath).toLowerCase() || ".jpg";

  let suffix = "";
  let ext = srcExt;

  switch (opParams.op) {
    case "resize": {
      const p = opParams.params;
      if (p.mode === "byPixel" && (p.width || p.height)) {
        suffix = `_${p.width ?? "auto"}x${p.height ?? "auto"}`;
      } else if (p.mode === "byPercent" && p.percent != null) {
        suffix = `_${p.percent}pct`;
      } else {
        suffix = "_resized";
      }
      break;
    }
    case "compress":
      suffix = `_compressed_${opParams.params.targetKB}kb`;
      ext = FORMAT_EXT[opParams.params.format];
      break;
    case "format":
      suffix = "";
      ext = FORMAT_EXT[opParams.params.format];
      break;
    case "crop":
      suffix = "_cropped";
      break;
    case "rotate":
      suffix = `_rotated_${opParams.params.degrees}`;
      break;
    case "idPhoto":
      suffix = `_id_${opParams.params.presetKey}`;
      ext = ".jpg"; // 证件照统一输出 JPEG
      break;
  }

  let candidate = join(outDir, `${stem}${suffix}${ext}`);
  let i = 2;
  while (existsSync(candidate)) {
    candidate = join(outDir, `${stem}${suffix}_${i}${ext}`);
    i += 1;
  }
  return candidate;
}
