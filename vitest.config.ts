import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    globals: false,
    include: ["src/**/*.test.{ts,tsx}"],
    coverage: {
      provider: "v8",
      // 仅对含业务逻辑的模块计覆盖率（store / 算法 / worker / 主进程业务）。
      // UI 组件 / App 壳 / main 启动器暂不计入 —— 待 M2 落实功能后再补组件测试。
      include: [
        "src/renderer/src/store/**/*.ts",
        "src/renderer/src/lib/**/*.ts",
        "src/main/lib/**/*.ts",
        "src/main/workers/**/*.ts",
      ],
      exclude: ["**/__tests__/**", "**/*.test.{ts,tsx}"],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 75,
        statements: 80,
      },
    },
  },
});
