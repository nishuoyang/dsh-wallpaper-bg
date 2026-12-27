# dsh-wallpaper-bg

> v0.8.0 · MIT License

[![npm version](https://img.shields.io/npm/v/dsh-wallpaper-bg?label=npm&color=cb3837)](https://www.npmjs.com/package/dsh-wallpaper-bg)
[![npm downloads](https://img.shields.io/npm/dm/dsh-wallpaper-bg?label=downloads)](https://www.npmjs.com/package/dsh-wallpaper-bg)
[![GitHub release](https://img.shields.io/github/v/release/nishuoyang/dsh-wallpaper-bg?label=release)](https://github.com/nishuoyang/dsh-wallpaper-bg/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![Listed on dsh-plugin.org](https://dsh-plugin.org/badges/listed.svg)](https://dsh-plugin.org/plugins/nishuoyang/dsh-wallpaper-bg)
[![Awesome DSH Plugin](https://awesome-dsh-plugin.com/badge.svg)](https://awesome-dsh-plugin.com)

[English](README.en.md) | 中文

给 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（DSH）界面加上一层**独立的动态壁纸背景**的静态双半插件——`dsh web` 网页界面和 0.2 **桌面端**（0.2.1 已复核）都适用：装好（命令行一条命令；桌面端更是只在插件页面里填个包名）、刷新页面，整个界面的底层就变成一张会动的壁纸。背景层与桌面 Wallpaper Engine 完全独立：在 DSH 里换壁纸不会动你的桌面壁纸，反之亦然。

![一览：DSH 界面坐在会动的壁纸上（原生背景模式）](docs/screenshots/preview-hero.jpg)

![三种壁纸来源：内置壁纸 / 自定义上传 / 本机 Wallpaper Engine 壁纸库](docs/screenshots/preview-sources.jpg)

## 功能

- **三种壁纸来源**：内置 10 张 Unsplash 高清图（网格缩略图与 1920w 背景都随包内置，离线可用），即装即用；自定义上传（本地图片 / 视频，存入 IndexedDB，视频自动生成首帧缩略图）；以及只读接入本机 **Wallpaper Engine** 已安装壁纸（装配套插件 [`dsh-wallpaper-engine-api`](https://github.com/nishuoyang/dsh-wallpaper-engine-api#readme) 后自动发现端口），按 Steam 真实订阅清单过滤。
- **播放队列**：自定义上传与 WE 壁纸库各有独立队列，拖入壁纸循环播放，每张停留 1–10 分钟；支持拖拽排序、点选跳播、× 移除、清空，队列内容持久化到 localStorage，队列吸顶在页签顶部。
- **四种渲染**：静态图片（cover 铺满）、视频（`<video object-fit: cover>`，GPU 合成缩放）、场景（WE 自带的工坊预览图 `preview.gif` / `preview.jpg`）、网页（iframe 原生渲染 `index.html`）。
- **左侧栏「壁纸」页面**：DSH 左侧栏「新会话」下方的页面入口区新增「壁纸」入口，点开就是完整的壁纸设置页（来源页签 + 壁纸网格 + 固定常驻的外观侧栏），与「设置 → 壁纸」选项卡共用同一块面板和同一份配置，改任何一处另一处即时同步；主区域里整页滚动，浏览长网格时外观侧栏吸顶固定（和播放队列一样），没有收起 / 展开（分隔线仍可拖动调整宽度），窄窗口自动上下堆叠并取消吸顶；设置弹窗里的收起 / 展开保持原样。
- **四项调节**：浅色雾层 / 深色遮罩（随 DSH 主题自动切换）、背景模糊度（0–20px）、背景亮度（50–150%）、安全放大（0–10%，裁掉边缘黑边）。
- **统一主题配色（三套渐变预设 + 全色相自定义配色）**：蔚蓝 + 玫粉、暮紫 + 青绿、琥珀 + 玫粉三套固定预设沿用原来的主题渐变——侧栏 logo、激活的来源页签与图标按钮、开启态开关、壁纸数值滑杆的填充部分和滚动条都使用各自的彩色色带；经典档继续收拢为 DSH 原生黑白单色。另有一条覆盖红、橙、黄、绿、青、蓝、紫、洋红到玫红的自定义配色滑块：光谱不只换色相，亮黄、浅青、深靛蓝等位置的明度与彩度也不同，首尾颜色不重复，每一档自动生成相差约 150° 的互补主 / 辅色；滑块 0–100 按 0.1 步进（1001 个位置），轨道、拇指、色点与 HEX 预览始终一致。使用全色相自定义配色时，拖动颜色会实时应用到主题色、半透明表面、按钮、文字、文件索引、链接、用户气泡和弹窗底色；其中文件索引与链接的文字、代码图标及悬停 / 聚焦下划线统一跟随所选主色，logo、激活按钮、开启态开关、数值滑杆填充与滚动条也使用主色的**单一纯色**，互补辅色只保留在气泡、侧栏高亮等辅助部分；只有全色相选择轨道与四个预设色块保留渐变，作为选色提示。浅色 / 深色分别校准明度与对比度，位置自动保存并在下次打开恢复。设置 → **通用设置 → 外观 → 主题配色**随时可用；`dsh web` 与桌面端共用同一套令牌，桌面标题栏同步。
- **原生背景开关**：设置 →「壁纸」面板的「外观」组一键清除雾层 / 遮罩与页面表面的半透明覆盖，露出完整壁纸，输入框和弹窗保持可读底色；关闭后恢复原数值。同一组里还能打开「在标题区显示快捷开关」，把胶囊开关放回聊天标题区（默认关闭）。
- **同步桌面壁纸**：只读跟随当前桌面壁纸（30 秒轮询，切回 DSH 页签立即跟随），按类型渲染；多显示器自动判定并可在状态行手动指定。不修改桌面、不采样桌面画面。
- **检查更新**：设置 → 壁纸面板底部一键查询 npm 上的 `latest` 版本（10 分钟缓存，官方源超时退国内镜像）；只比版本号，不下载、不安装、不改 profile，有新版时给发布说明链接。
- **给仓库点个 Star**：外观卡片底部有「如果觉得插件有用，欢迎给仓库点个 Star」按钮，点击在新标签页打开 [GitHub 仓库](https://github.com/nishuoyang/dsh-wallpaper-bg)；左侧栏壁纸页面与设置弹窗里的外观卡片都会显示。
- **提交建议 / 想法**：外观卡片底部的「因为开发者没有idea了，所以大家对插件有什么建议或者想法都可以提」按钮会直接打开 [GitHub 新建 Issue](https://github.com/nishuoyang/dsh-wallpaper-bg/issues/new?template=feature_request.yml)，并预选功能建议模板；左侧栏壁纸页面与设置弹窗里都会显示。桌面端交给系统默认浏览器打开，`dsh web` 在新标签页打开。
- **无黑屏切换 + 下一张预热**：换壁纸采用双层交叉淡入淡出（约 0.42 秒），切换全程有画面；队列播放时会提前把下一张拉好，到点几乎立刻开始叠化。
- **零本地渲染、零缓存文件**：不解析 `scene.pkg`、不渲染场景帧、不烘焙视频、不采样桌面画面，不建 `~/.dsh-wallpaper-bg`、不落帧文件、不产 MP4。

逐项说明见 [配置说明](docs/configuration.md)。

## 安装

### 前提条件

- **DeepSeek Harness 桌面端（0.2 预览版或更新；0.2.1 已复核）**——桌面端自带 Node.js / pnpm 运行时，插件本体**无需自装 Node**；
- **或者命令行方式**（`dsh web`）：Node.js ≥ 20（`node -v` 检查）+ 能正常启动的 DeepSeek Harness；
- 可选的「WE 壁纸库」来源另有前提：Windows + 本机 Wallpaper Engine + 配套插件 `dsh-wallpaper-engine-api`（一条命令装好，不再需要 clone / `npm install` / `.bat` / 开机自启）。详见 [WE 壁纸库服务](docs/we-library-service.md)。

### 桌面端安装（无需命令行）

1. 打开**设置 → 插件**，在安装框里输入包名 `dsh-wallpaper-bg`；
2. 确认安装，按应用提示**重启桌面端**（或重载窗口）；
3. 打开**设置 → 壁纸**（或直接点左侧栏的**壁纸**入口），挑一张壁纸即可。

已把桌面端提供的 `dsh` 命令装进 PATH 时，等价命令是：

```bash
dsh plugin --profile desktop add dsh-wallpaper-bg
```

### 命令行 / 网页版安装（`dsh web`）

```bash
dsh plugin --profile web add dsh-wallpaper-bg
```

本地开发建议直接链接仓库：`dsh plugin --profile web add link:<仓库绝对路径>`（桌面端用 `--profile desktop`）。Windows 下仓库路径不能带空格。

### 可选：WE 壁纸库来源（一条命令）

想用「WE 壁纸库」页签，再装配套插件即可（Windows + 本机已装 Wallpaper Engine）：

```bash
dsh plugin --profile web add dsh-wallpaper-engine-api      # 网页版
dsh plugin --profile desktop add dsh-wallpaper-engine-api  # 桌面端（或在 设置 → 插件 里填包名）
```

它在本机 `127.0.0.1:8088` 启动只读 WE API，随 DSH 启停；主插件会通过同源状态路由自动发现实际端口。**不再需要** clone 仓库、`npm install`、双击 `.bat` 或设置开机自启。旧的 [`wallpaper-engine-api`](https://github.com/nishuoyang/wallpaper-engine-api) 服务已迁到独立仓库，供手动部署的用户使用；新用户装这个插件就行。

### 升级（为什么只跑 `add` 不会升级）

`dsh plugin … add` 转发给 `pnpm add`，而 pnpm 会保留 profile 清单里已有的版本范围，重复执行不会升级。要升级请显式指定版本：

```bash
dsh plugin --profile web add dsh-wallpaper-bg@latest    # 升到最新发布版
dsh plugin --profile web add dsh-wallpaper-bg@0.8.0     # 或锁定某个具体版本
```

> pnpm 11 只安装「发布满一天」的版本（默认 24 小时 `minimumReleaseAge`），刚发布的版本约一天内只会解析到上一个版本；写死版本号即可立刻装上。

安装、升级与本地开发的完整说明见 [安装指南](docs/installation.md)。

## 快速上手

```bash
# 1. 装进某个 profile
dsh plugin --profile web add dsh-wallpaper-bg

# 2.（可选）想用 WE 壁纸库来源，再装配套插件
dsh plugin --profile web add dsh-wallpaper-engine-api

# 3. 启动 DSH（桌面端直接打开应用即可）
dsh web
```

1. 打开**设置 → 壁纸**，或点左侧栏「新会话」下方的**壁纸**入口。
2. 选来源页签（内置壁纸 / 自定义上传 / WE 壁纸库），点选某张壁纸才应用背景——切换页签只换面板视图，不动背景。
3. 把壁纸拖进队列即可循环播放；滑杆调节雾层 / 遮罩、模糊度（0–20px）、亮度（50–150%）与安全放大（0–10%）。
4. 可选：打开**同步桌面壁纸**只读跟随桌面壁纸，或用同一面板「外观」组里的**原生背景**开关让壁纸完整透出。

确认宿主半已挂载：访问 `<DSH 地址>/dsh-wallpaper-bg/health`。

```
http://127.0.0.1:3080/dsh-wallpaper-bg/health     # dsh web（默认端口 3080）
http://127.0.0.1:19387/dsh-wallpaper-bg/health    # 桌面端 0.2.0-rc.2 及更早（固定端口）
# 桌面端 0.2.1 起：Web 服务端口是随机的，以启动日志里 dsh web: http://127.0.0.1:<port>/?token=... 为准
```

> 本包另附 `dsh-wallpaper-bg` CLI（`install` / `status` / `uninstall`），面向命令行部署一键安装；它会跳过归桌面端独占的 `desktop` profile。

## 文档

| 主题 | 文档 |
| --- | --- |
| 安装、升级、本地开发 | [docs/installation.md](docs/installation.md) |
| 设置面板逐项说明、队列、筛选 | [docs/configuration.md](docs/configuration.md) |
| 可选组件：WE 壁纸库插件 `dsh-wallpaper-engine-api` | [docs/we-library-service.md](docs/we-library-service.md) · [插件 README](https://github.com/nishuoyang/dsh-wallpaper-engine-api#readme) |
| 症状 → 原因 → 动作 | [docs/troubleshooting.md](docs/troubleshooting.md) |
| 双半结构与路由原理 | [docs/architecture.md](docs/architecture.md) |
| 发布流程（scripts/release.ps1）与 CI 工作流 | [docs/releasing.md](docs/releasing.md) |
| 那次侧栏「折叠线」为什么返工了 8 轮（复盘） | [docs/retro-2026-12-01-settings-sidebar-fold.md](docs/retro-2026-12-01-settings-sidebar-fold.md) |

原理一句话：本包是 DSH **静态双半插件**，作为 profile 补丁层（bundle）组合进 host 平面——`lib/host.js` 注册同源路由（`/dsh-wallpaper-bg/asset`、`/dsh-wallpaper-bg/we`、`/dsh-wallpaper-bg/health`，并会自动发现 `dsh-wallpaper-engine-api` 插件的实际端口），`lib/client.js` 是手写的单文件浏览器 bundle，注入背景层、注册「壁纸」设置选项卡与左侧栏「壁纸」页面，`cordis.patch.yml` 把插件行插入 profile 组合，随 DSH 启动即生效。详见 [架构说明](docs/architecture.md)。

## 开源

MIT License，见 [LICENSE](LICENSE)。欢迎 issue / PR。
