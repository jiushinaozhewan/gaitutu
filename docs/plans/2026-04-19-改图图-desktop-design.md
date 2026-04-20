# 改图图 桌面版 — 设计文档

- **日期：** 2026-04-19
- **产品名：** 改图图（gaitutu）
- **目标：** 复刻 gaitubao.com 核心功能到本地 Windows 桌面应用，纯离线运行

---

## 1. 需求概述

### 1.1 背景

用户希望将 [改图宝（gaitubao.com）](https://www.gaitubao.com/) 的常用图像处理功能复刻为桌面软件，解决两个痛点：

- **隐私**：照片在本地处理，不上传任何服务器
- **离线/批量**：无网可用、一次处理几十张

### 1.2 功能范围（MVP）

| # | 工具 | 核心能力 |
|---|------|---------|
| 1 | 尺寸修改 | 宽×高 / 百分比 / 保持宽高比 |
| 2 | 压缩 KB | 指定目标大小（1-5000 KB），自动逼近 |
| 3 | 格式转换 | JPG / PNG / WebP / AVIF 互转 |
| 4 | 裁剪 | 自由 / 固定比例 / 证件照预设 |
| 5 | 旋转 | 90°/180°/-90° / 任意角度 |
| 6 | 证件照 | 尺寸预设 + 背景色替换 + 输出 KB 限制 |

### 1.3 非目标（本期不做）

- AI 智能抠图、视频/GIF 处理、OCR、二维码/条形码生成、签名/印章、云同步、账号登录、实时协作。

---

## 2. 架构设计

### 2.1 总体分层

```
┌─────────────────────────────────────────────┐
│ Renderer Process（UI 层）                    │
│  React 18 + TypeScript + Vite                │
│  Konva.js（画布）· Zustand（状态）           │
│  shadcn/ui + Tailwind CSS                    │
└──────────────┬──────────────────────────────┘
           IPC via contextBridge
┌──────────────▼──────────────────────────────┐
│ Main Process（业务调度层）                   │
│  任务队列 · 文件 I/O · 系统对话框 · 设置持久化 │
└──────────────┬──────────────────────────────┘
           Worker Threads
┌──────────────▼──────────────────────────────┐
│ Image Worker Pool                            │
│  sharp (libvips) · 纯色替换算法              │
└─────────────────────────────────────────────┘
```

### 2.2 技术选型

| 组件 | 选择 | 理由 |
|------|------|------|
| 桌面框架 | Electron 30.x | 生态成熟，sharp/Konva 支持完善 |
| 前端框架 | React 18 + TypeScript | 类型安全，Konva/shadcn 生态最好 |
| 构建工具 | Vite 5 | 冷启动快，Electron 集成便捷 |
| 画布库 | Konva.js | 图层模型清晰，适合裁剪/旋转预览 |
| 状态管理 | Zustand | 轻量，适合列表/当前选中场景 |
| UI 组件 | shadcn/ui + Tailwind | 复制即用、一致性好 |
| 图像引擎 | **sharp** (libvips) | 性能第一，所有核心操作一把梭 |
| 并发 | Node.js worker_threads | CPU 密集任务隔离，UI 不卡 |
| 打包 | electron-builder + NSIS | Windows 安装包工业标准 |

### 2.3 进程职责

- **Renderer**：纯 UI + 画布交互，通过预加载脚本暴露的 IPC 发起处理请求。
- **Main**：接收 IPC，校验路径权限，入队任务，派发到 Worker 池。
- **Worker**：每个 Worker 持有独立 sharp 实例，处理一张图后返回。

---

## 3. 功能模块与 UI

### 3.1 工作台布局

```
┌────────────┬──────────────────────┬────────────────┐
│ 图片列表   │ 预览画布              │ 工具面板        │
│ (左 240px) │ (中自适应)           │ (右 320px)     │
├────────────┼──────────────────────┤                │
│ + 添加     │  ┌───────────────┐   │ [尺寸]         │
│ □ img1.jpg │  │   实时预览    │   │ [压缩 KB]     │
│ ☑ img2.png │  │   缩放 / 平移  │   │ [格式]         │
│ ☑ img3.jpg │  │               │   │ [裁剪]         │
│ ───────────│  └───────────────┘   │ [旋转]         │
│ 批量导出   │  100% ⊕ ⊖ 适应      │ [证件照]       │
└────────────┴──────────────────────┴────────────────┘
```

### 3.2 6 个工具 → sharp 映射

| 工具 | 参数 | sharp 调用 |
|------|------|-----------|
| 尺寸 | width / height / fit 策略 | `.resize(w, h, {fit: 'contain'\|'cover'\|'inside'})` |
| 压缩 KB | 目标 KB，容差 ±5% | 二分搜索 quality ∈ [1,100] |
| 格式 | JPG/PNG/WebP/AVIF + quality | `.toFormat(fmt, {quality})` |
| 裁剪 | left/top/width/height | `.extract({left, top, width, height})` |
| 旋转 | 角度 (°) | `.rotate(deg, {background})` |
| 证件照 | 尺寸预设 + 底色 + 目标 KB | pipeline: resize → extract → bgReplace → jpeg 二分 |

### 3.3 证件照预设

内置：一寸（25×35mm / 295×413 px @ 300 DPI）、二寸（35×49 / 413×579）、小一寸（22×32 / 260×378）、护照（33×48 / 390×567）、公务员（26×32 / 307×378）、驾驶证（22×32 / 260×378）。

背景色选项：红 (`#D93B3B`) · 蓝 (`#438EDB`) · 白 (`#FFFFFF`) · 自定义取色。

---

## 4. 数据流

### 4.1 IPC 消息契约

```typescript
type ProcessTask = {
  id: string;
  op: 'resize' | 'compress' | 'format' | 'crop' | 'rotate' | 'idPhoto';
  params: Record<string, unknown>;
  src: string;
  dst: string;
};

type TaskResult =
  | { id: string; ok: true; dstPath: string; size: number }
  | { id: string; ok: false; error: string };

type TaskProgress = {
  id: string;
  percent: number;
  stage: 'read' | 'process' | 'write';
};
```

### 4.2 调用流程

```
Renderer                Main                    Worker
   │  invoke('process', task)                    │
   ├────────────────────►│                       │
   │                     │ 校验 + queue.push     │
   │                     ├─────► Worker.postMsg ►│
   │                     │                       │ sharp pipeline
   │◄── 'progress' ──────│◄──── postMsg(prog) ──│
   │◄── resolve(result) ─│◄──── postMsg(done) ──│
```

### 4.3 预览专用通道

预览图生成走 **Renderer 内部 Worker**（OffscreenCanvas + sharp 在 Electron renderer 可用），不经 Main，保证 60 fps 拖拽预览。真实写盘走 Main → Worker Pool。

---

## 5. 核心算法

### 5.1 纯色背景替换

```typescript
function replaceBackground(
  img: Sharp,
  fromRGB?: [number, number, number],
  toRGB: [number, number, number],
  tolerance = 30,
): Promise<Buffer> {
  // 1. 若 fromRGB 未提供 → 采样四角各 10×10 像素，取众数
  // 2. 逐像素判断：
  //    distance = |r-fr| + |g-fg| + |b-fb|
  //    if distance < tolerance * 3  → 替换为 toRGB
  //    else if distance < tolerance * 4.5 → alpha 加权混合（抗锯齿）
  // 3. 输出新 Buffer
}
```

**局限性**：仅适用于已在纯色底前拍摄的照片。头发与背景色相近、衣角撞色会出现瑕疵。UI 上明示此限制，不误导用户。

### 5.2 压缩到指定 KB

```
目标 target KB，容差 ±5%
lo = 1, hi = 100
while hi - lo > 2:
  q = (lo + hi) / 2
  buf = encode(img, q)
  if buf.length > target * 1024:
    hi = q
  else:
    lo = q
return encode(img, lo)
```

单张 1920×1080 JPG 在现代 CPU 上 <500 ms 收敛。目标无法达到（例如要求 10 KB 但图太大）→ 返回质量 1 的结果 + 提示。

---

## 6. 错误处理

| 情况 | 策略 |
|------|------|
| 格式不支持 | 列表中标红，跳过，继续处理其他 |
| 源文件不存在 / 损坏 | 标红 + 错误提示：`"文件损坏或已被删除"` |
| 目标目录不可写 | 弹窗重新选择目录 |
| 磁盘空间不足 | 暂停任务，弹窗提示 |
| Worker 崩溃 | 自动重启该 Worker，任务重试 1 次 |
| 软件崩溃 | 启动时读取 `~/改图图/state.json`，恢复列表与参数 |
| 超大图 (>100MB) | 拒绝添加，提示"单图限 100MB" |
| 批量 >500 张 | 拒绝，建议分批 |

---

## 7. 测试策略

### 7.1 分层

- **单元测试（Vitest）**：算法纯函数 —— 背景替换、压缩二分、尺寸计算、证件照预设解析。
- **集成测试（Vitest + tmp 目录）**：sharp pipeline 端到端 —— 读入 → 处理 → 写盘 → 验证输出尺寸/格式/大小。
- **UI 组件测试（Vitest + React Testing Library）**：工具面板的参数校验、状态流转。
- **E2E（Playwright for Electron）**：关键用户流程 —— 拖入 → 选工具 → 导出 → 文件存在。

### 7.2 覆盖率目标

- 算法模块 ≥ 90%
- IPC 与 Worker 调度 ≥ 80%
- 整体 ≥ 80%（符合全局 CLAUDE.md 质量标准）

### 7.3 测试素材

`test/fixtures/`：各种尺寸 / 格式 / 损坏文件 / 超大文件 / 非纯色底证件照 / 纯色底证件照。

---

## 8. 里程碑

| M | 名称 | 可见成果 |
|---|------|---------|
| M1 | 骨架 | 双击运行、空工作台、拖入图片可预览 |
| M2 | 核心 5 工具 | 单图 resize / compress / format / crop / rotate 可用 |
| M3 | 批量 | 左侧列表多选、队列进度、失败提示、批量导出 |
| M4 | 证件照 | 尺寸预设 + 背景替换 + KB 限制 + 预览 |
| M5 | 发布 | 图标 / 启动画面 / NSIS 安装包 / 安装后可用 |

每完成一个 M，会给用户一个可双击运行的版本验收。

---

## 9. 未决项与风险

| 项 | 风险 | 缓解 |
|----|------|------|
| HEIC 解码 | Windows 无内置编解码，sharp 依赖 libheif | 首版声明"HEIC 读入实验支持"，失败降级为友好提示 |
| sharp Windows 预编译包 | 偶发 node-gyp 编译失败 | 锁定版本 + 使用官方 prebuilt binary |
| 纯色替换效果 | 非纯色底失望 | UI 明确提示限制，M4 末期视反馈决定是否做 M6 AI 增强 |
| 字体渲染 | 若未来加水印需要，Windows 字体路径 | 本期不做水印，规避 |

---

## 10. 关联资源

- 原网站：https://www.gaitubao.com/
- 项目根目录：`D:\meta\gaitutu\`
- 本文档：`D:\meta\gaitutu\docs\plans\2026-04-19-改图图-desktop-design.md`
