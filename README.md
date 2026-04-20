<div align="center">

<img src="build/icon.png" alt="改图图" width="128" height="128" />

# 改图图 · gaitutu

**一个完全本地运行的 Windows 图片处理桌面软件**

把 [改图宝（gaitubao.com）](https://www.gaitubao.com/) 的常用功能搬到本地 —— 隐私不出本机，支持批量处理。

[![version](https://img.shields.io/badge/version-0.1.0-blue.svg)](https://github.com/jiushinaozhewan/gaitutu/releases)
[![platform](https://img.shields.io/badge/platform-Windows%2010%2B-0078D6.svg)](#下载)
[![electron](https://img.shields.io/badge/Electron-33-47848F.svg)](https://www.electronjs.org/)
[![license](https://img.shields.io/badge/license-MIT-green.svg)](#许可证)
[![tests](https://img.shields.io/badge/tests-84%20passed-brightgreen.svg)](#质量)

</div>

---

## ✨ 核心特性

- 🔒 **纯本地** · 照片不经过任何服务器，完全离线工作
- ⚡ **批量并发** · 一次处理几十上百张，默认 4 线程并行，可随时取消
- 🎯 **6 个高频工具** · 尺寸 · 压缩 KB · 格式转换 · 裁剪 · 旋转 · **证件照**
- 🖼 **证件照专业** · 一寸/二寸/护照/公务员等 6 种预设 + 换底色 + 压到指定 KB
- 🎨 **统一工作台** · 左列表 + 中预览 + 右面板，拖拽即用
- 📦 **三种发布形态** · 安装版 / 单文件绿色版 / ZIP 免安装版

---

## 📥 下载

前往 [Releases 页面](https://github.com/jiushinaozhewan/gaitutu/releases/latest) 选择合适的版本：

| 文件 | 大小 | 适合 |
|---|---|---|
| `改图图-0.1.0-setup.exe` | ~85 MB | 想装到电脑里，桌面/开始菜单有快捷方式 |
| `改图图-0.1.0-portable.exe` | ~85 MB | **单文件免安装**，双击即用；可放 U 盘带走 |
| `改图图-0.1.0-green.zip` | ~114 MB | **解压即用**，启动最快；适合放常驻目录使用 |

> Windows SmartScreen 可能提示"未知发行商"（应用未代码签名），点击"仍要运行"即可。

---

## 🧭 界面一览

```
┌────────────┬──────────────────────┬────────────────┐
│ 图片列表   │ 预览画布              │ 工具面板       │
│ (左 240px) │ (中自适应)            │ (右 320px)     │
├────────────┼──────────────────────┤                │
│ + 添加图片 │  ┌───────────────┐   │ [尺寸]         │
│ ─────────  │  │               │   │ [压缩 KB]     │
│ □ img1.jpg │  │   实时预览    │   │ [格式]         │
│ ☑ img2.png │  │   缩放/平移   │   │ [裁剪]         │
│ ☑ img3.jpg │  │               │   │ [旋转]         │
│ ─────────  │  └───────────────┘   │ [证件照]       │
│ 批量导出   │  100% ⊕ ⊖ 适应窗口   │ 参数 + 应用    │
└────────────┴──────────────────────┴────────────────┘
```

---

## 🛠 工具详解

### 1. 尺寸修改
- 按**像素**（宽×高，可锁定宽高比） or 按**百分比**
- 4 种缩放策略：包含 / 覆盖 / 适配 / 强制拉伸

### 2. 压缩到指定 KB
- 输入目标大小（如 200 KB），程序**二分逼近**质量参数自动命中
- 支持 JPG / WebP；目标过严时兜底输出最高压缩比结果
- 单张 1920×1080 通常 < 500 ms 收敛

### 3. 格式转换
- JPG · PNG · WebP · AVIF 互转
- 有损格式可调质量

### 4. 裁剪
- 按坐标 + 宽高精确截取

### 5. 旋转
- 90° / 180° / -90° 一键预设 + 自定义角度 + 可选背景色

### 6. 证件照
内置 6 种尺寸预设（300 DPI）：

| 规格 | 毫米 | 像素 |
|---|---|---|
| 一寸 | 25 × 35 | 295 × 413 |
| 小一寸 | 22 × 32 | 260 × 378 |
| 二寸 | 35 × 49 | 413 × 579 |
| 护照 | 33 × 48 | 390 × 567 |
| 公务员 | 26 × 32 | 307 × 378 |
| 驾驶证 | 22 × 32 | 260 × 378 |

- 标准三色底（白 / 蓝 / 红）+ 自定义取色
- **纯色底替换算法**：四角采样识别 + 阈值替换 + 边缘 α 混合抗锯齿
- 可指定输出 KB，自动压缩
- ⚠️ 限制：仅适合已在纯色底前拍摄的照片；头发/衣角与背景色相近时可能有瑕疵

---

## 📦 批量处理

- **并发 4** 张同时处理（sharp 释放事件循环，主线程不卡）
- 进度条显示 `已完成 / 总数` + 当前并行数
- 单张失败不影响其他，错误原因显示在结果列表
- 随时可**取消**，未开始的任务立即跳过
- 上限保护：单图 ≤ 100 MB、批量 ≤ 500 张

---

## 🚀 从源码构建

### 前置要求
- Node.js ≥ 20
- Windows 10/11（其它平台未测试）

### 步骤

```bash
# 克隆
git clone https://github.com/jiushinaozhewan/gaitutu.git
cd gaitutu

# 安装依赖（项目内 .npmrc 已配置国内镜像，不必额外设置）
npm install

# 开发模式运行（实时预览）
npm run dev

# 仅构建 JS 产物（验证）
npm run build

# 一键打包 3 种 Windows 发行形态
npm run build:win
# 产物位于 dist/：
#   改图图-0.1.0-setup.exe      NSIS 安装版
#   改图图-0.1.0-portable.exe   单文件绿色版
#   改图图-0.1.0-green.zip      ZIP 免安装版
```

### 其它脚本
```bash
npm run typecheck   # TypeScript 类型检查
npm test            # 跑全部单元测试
npm run icon        # 从 build/icon.svg 重新生成 ico/png
```

---

## 🏗 技术栈

| 层 | 选择 | 为什么 |
|---|---|---|
| 桌面框架 | Electron 33 | Windows 生态成熟，sharp/Konva 兼容好 |
| 前端 | React 18 + TypeScript | 类型安全；生态最广 |
| 构建 | electron-vite + Vite 5 | 主/预加载/渲染三进程独立打包，HMR 快 |
| 状态 | Zustand | 轻量，适合列表场景，API 直观 |
| 样式 | Tailwind CSS | 零运行时开销，类名一致 |
| 画布 | Konva | 图层模型清晰 |
| **图像引擎** | **sharp (libvips)** | 原生绑定，resize/crop/rotate/format/compress 一把梭，比 Jimp 快 5-10 倍 |
| 并发 | Promise 池（sharp 异步释放 loop） | 不需要 worker_threads，代码简洁 |
| 打包 | electron-builder + NSIS | Windows 安装包工业标准 |
| 测试 | Vitest | 主进程算法 + 状态单测，84 用例 |

---

## 📂 项目结构

```
gaitutu/
├── build/                         图标资源（svg/ico/png）
├── docs/plans/                    设计文档
├── scripts/
│   ├── generate-icon.mjs          从 SVG 生成多分辨率 ICO
│   └── rename-artifacts.mjs       打包后 artifact 改名
├── src/
│   ├── main/                      主进程
│   │   ├── index.ts               应用入口
│   │   ├── ipc.ts                 IPC 注册
│   │   └── lib/
│   │       ├── concurrency.ts     并发池
│   │       ├── dispatcher.ts      任务调度
│   │       ├── limits.ts          上限校验
│   │       └── image/
│   │           ├── processor.ts   6 个 op 核心算法
│   │           ├── bg-replace.ts  纯色底替换
│   │           ├── id-photo-presets.ts 证件照预设
│   │           ├── output.ts      输出命名
│   │           └── types.ts       共享类型
│   ├── preload/                   预加载脚本（contextBridge）
│   └── renderer/                  React UI
│       ├── index.html
│       └── src/
│           ├── App.tsx
│           ├── components/        三栏 + 6 个工具面板
│           └── store/             Zustand store
├── electron-builder.yml           打包配置
├── electron.vite.config.ts
├── tailwind.config.js
├── vitest.config.ts
└── package.json
```

---

## ✅ 质量

- **84 个单元测试**全过（涵盖：算法、状态、输出命名、批量调度、上限校验）
- **测试覆盖率 94.56%**（阈值 80%）
- TypeScript 严格模式，零编译错误

```bash
npm test               # 42 用例（算法 + 集成）
npm run typecheck      # 类型检查
npx vitest run --coverage
```

---

## 🔐 隐私

- **不联网**：应用内无任何网络请求；不上报、不收集、不登录
- **不留痕**：原图永不被修改或删除，所有输出写入用户选定目录
- **绿色版无副作用**：portable/zip 版本不写注册表、不留启动项

---

## ❌ 不做的功能（本期）

为了保持 MVP 简洁、不膨胀：
- ❌ AI 智能抠图（纯色底替换已够用于多数证件照场景）
- ❌ OCR / 二维码 / 印章 / 签名生成
- ❌ 视频 / GIF 处理
- ❌ 云同步 / 账号登录
- ❌ macOS / Linux 构建（设计上可支持，当前未产出）

---

## 🗺 路线图

- [ ] 可视化裁剪框（Konva 拖拽）
- [ ] 保留上次使用的参数
- [ ] 文件夹拖入（递归收集图片）
- [ ] 历史记录面板
- [ ] 可选 AI 抠图模块（本地 ONNX 模型按需下载）

---

## 🤝 贡献

欢迎 issue 与 PR。代码风格参考现有文件；新增功能请带测试。

---

## 📄 许可证

[MIT](./LICENSE)

---

## 🙏 致谢

- [改图宝](https://www.gaitubao.com/) · 本项目的功能灵感来源
- [sharp](https://sharp.pixelplumbing.com/) · 图像处理性能核心
- [Electron](https://www.electronjs.org/) · 跨平台桌面框架
- [electron-vite](https://electron-vite.org/) · 极佳的 Electron + Vite 集成
