# 架构与原理

> 适用版本：dsh-wallpaper-bg 0.5.19（配套插件 dsh-wallpaper-engine-api 0.1.1）。本页说明本包的双半结构、组合方式与运行时的加载 / 刷新规则。

- [双半结构](#双半结构)
- [左侧栏「壁纸」页面（0.7.0 起）](#左侧栏壁纸页面070-起)
- [零构建与 CLI](#零构建与-cli)
- [运行时加载规则](#运行时加载规则)
- [桌面端窗口镶嵌（0.2.1 起）](#桌面端窗口镶嵌021-起)
- [仓库结构速览](#仓库结构速览)

## 双半结构

本包是 DSH **静态双半插件**，并作为 **profile 补丁层（bundle）**组合进 DSH 的 host 平面：

| 半边 | 文件 | 职责 |
| --- | --- | --- |
| 宿主半（Node） | `lib/host.js` | 注册同源路由：`/dsh-wallpaper-bg/builtin`（随包内置的 10 张 400w WebP 网格缩略图 + 10 张 1920w WebP 背景，固定命名白名单）、`/dsh-wallpaper-bg/asset`（本地文件流式代理，支持 Range）、`/dsh-wallpaper-bg/we`（WE API 只读代理，带缓存，透传 `previewFile` / `previewSize`，`action=current` 时透传「跟随显示器」的 `monitor` 并计入缓存键；不传 base 时先向同源 `/dsh-wallpaper-engine-api/status` 发现配套插件的实际端口）、`/dsh-wallpaper-bg/health`（含 `monitorForward` / `discoverWeApi` 能力标记）、`/dsh-wallpaper-bg/update`（向 npm 查 `latest` 版本号，只读、不下载，10 分钟缓存，官方源超时退国内镜像） |
| 浏览器半 | `lib/client.js` | 单文件 client bundle（`window.__ModuleLoader__` 工厂形式），注入背景层与遮罩、注册设置面板「壁纸」选项卡与左侧栏「壁纸」独立页面（两者共用同一块 `WallpaperPanel`）；「同步桌面壁纸」只读跟随桌面壁纸，再按类型走普通渲染路径（场景 → 工坊预览图） |
| 组合层 | `cordis.patch.yml` | `dsh.bundle` 补丁：把插件行插入 profile 组合的 host 平面，**随 DSH 启动即生效**（`dsh web` 与桌面端都一样），首次加载页面就带背景 |
| 可选配套插件 | `dsh-wallpaper-engine-api`（[独立仓库](https://github.com/nishuoyang/dsh-wallpaper-engine-api)） | 独立 npm 包 / profile bundle：在 DSH 宿主进程内监听 `127.0.0.1:8088`（可配置）提供只读 WE API，并注册同源状态路由供本包发现 |

两端零构建：`lib/client.js` 是手写的单文件 bundle，无需任何打包工具。

宿主半只在宿主的 `webServer` 服务存在时才注册路由——所以装进 `headless` / `tui` 这类没有 Web 界面的 profile 也无害（插件静默不生效，profile 照常启动）。

安装后，`profiles/<name>/package.json` 的 `dsh.profile.bundles` 里会出现 `dsh-wallpaper-bg`——这一项由 DSH 安装时自己回填，`dsh-wallpaper-bg status` 会检查它。

## 左侧栏「壁纸」页面（0.7.0 起）

浏览器半除了 `settings.section` 里的「壁纸」选项卡，还注册了两个配对的 slot：

- `sidebar.panellist`：左侧栏「新会话」下方的页面入口区，`id: 'wallpaper'`、`order: 20`（排在宿主内置的「插件」order 0、「定时任务」order 10 之后），标签「壁纸」，组件只返回一个按 Wallpaper Engine 2.0 标志造型简化的单色 SVG（两片圆角卡片 + 齿轮中孔，跟随 `currentColor`，上层卡片同色半透明；不套 wrapper）。入口收起侧栏时仍以图标显示，点击由宿主调 `layout.selectPanel(id)` 切到主区域。
- `main`：keyed slot，`key: 'wallpaper'`，渲染 `WallpaperPage`。页面外壳 `.wbg-page` 负责整页滚动与标题（留白对齐宿主的插件 / 定时任务页，macOS 顶部让出 `--dsh-frame-top-clearance`），内部就是同一块 `WallpaperPanel`。

面板通过 `props.mode` 区分运行环境：设置弹窗里是 `mode: 'dialog'`，侧栏页面里是 `mode: 'page'`。只有 dialog 模式才会做弹窗加宽（`anchorDialogLeft()`）和弹窗对比度标记（`data-wbg-settings`），页面模式里折叠线只改页内分栏宽度、不提供收起 / 展开，不动窗口或页面尺寸；`settingsDialogNode()` 也只从 `[role="dialog"]` 里找 `.wbg-panel`，避免误伤主页面里的同一块面板。两处共用模块级状态与 `dsh-wallpaper-bg:settings:v1`，所以壁纸 / 外观改动实时同步。主面板选中态由宿主保存在内存里，刷新后照默认回到会话页，与其他一级页面一致。

独立页面里外观侧栏还加了 `position: sticky`（`top: 16px`，与播放队列的吸顶同一手法）：浏览长壁纸网格时它保持不动。卡片用 `max-height: calc(100vh - var(--dsh-frame-top-clearance, 0px) - 32px)` 限高并在内部滚动，矮窗口下「恢复默认 / 检查更新」仍然滚得到；容器查询窄于 720px 退回堆叠时取消吸顶与限高。这些规则全部挂在 `.wbg-page` 下，设置弹窗里的「壁纸」页保持原来的不吸顶行为。

独立页面里的外观侧栏固定常驻：页面模式强制 `sideOpen` 为 true，不渲染设置弹窗里的「收起」链接和工具栏开关，分隔线双击不再折叠（拖动调整宽度与左右键仍然可用）；持久化的 `sideOpen` 只在 dialog 模式生效。

## 零构建与 CLI

另附 `dsh-wallpaper-bg` CLI（`install` / `status` / `uninstall`）完成一键安装——它面向命令行部署，会**跳过 `desktop` profile**（归 Electron 桌面端独占），桌面端请在**设置 → 插件**里安装，或用 `dsh plugin --profile desktop add dsh-wallpaper-bg`。

`install-local.ps1` 是等价的本地安装脚本：把仓库链接到 `%DSH_HOME%\node_modules`（全程无空格，规避 Windows 下 `dsh plugin` 经 shell 转发 pnpm 时空格被拆词的问题）并写入 profile 补丁层。

## 运行时加载规则

- **浏览器半（`lib/client.js`）**：每次请求都从磁盘现读（`cache-control: no-cache`），改完**普通刷新页面（F5）即可**；
- **宿主半（`lib/host.js`）与 `bin/`**：Node 侧 ESM 模块，随进程启动加载、进程内不会重新导入，改完**必须重启 DSH**（`dsh web` 重启进程，桌面端退出应用再打开）；
- 增删插件行 / 修改 `dsh.client` 声明等插件集合变化同样需要重启；
- 判断当前跑的是哪版宿主半：打开 `<DSH 地址>/dsh-wallpaper-bg/health` 看 `version`（`dsh web` 默认 3080；桌面端 0.2.0-rc.2 及更早固定 19387，0.2.1 起为随机端口，以启动日志为准）。0.5.14 起该响应还带 `discoverWeApi: 1`。
- 改宿主的 `weApi` 发现逻辑或配套插件后，同样需要重启 DSH；配套插件是 host 平面模块，不支持进程内热重载。

## 桌面端窗口镶嵌（0.2.1 起）

桌面端 0.2.1-rc.2 把窗口 chrome 交给主进程与 preload 协同完成。插件没有为此增加分支，但改样式时要避开这些前提：

| 机制 | 0.2.1 的实现 | 对本插件意味着什么 |
| --- | --- | --- |
| Windows 标题栏 | 主窗口 `titleBarStyle:"hidden"` + 40px `titleBarOverlay`；preload 用 `--dsw-specific-sidebar-fill` 采样底色，经 `windowsAppearance` IPC 交给主进程 `setTitleBarOverlay()` | 插件把该 token 改成半透明后，标题栏自动变成「壁纸 × 侧栏色」；原生背景模式下 token 为 transparent，标题栏也完全透明 |
| 标题栏占位 | `html[data-windows-titlebar]` 声明 `--dsh-windows-titlebar-height:40px`；布局框架用 `padding-top` 让出 40px，并用 `::before` 画标题栏底色 | 背景层是 `position:fixed` 的全视口层，壁纸仍覆盖标题栏区域，不会被 40px 占位切掉 |
| macOS | `data-platform=darwin`；`body{background:transparent;isolation:isolate}`；`body>:not(#root){-webkit-app-region:no-drag}`；窗口用 `hiddenInset` + `vibrancy` | 两个全屏层必须插在 `#root` **之前**（0.5.9 的拖拽修复），0.2.1 仍保持该规则 |
| 弹窗 | `[role=dialog]` 宿主 + 遮罩 `--dsw-alias-bg-mask-1`；0.2.1 的遮罩另带 `backdrop-filter:var(--dsw-mask-blur)` | 插件只覆盖 `bg-base`、`bg-layer-1/2`、侧栏 token；layer-3/4 在 0.2.1 里被当前景色与 hover 底色使用，不能全局透明化 |

升级桌面端后，先复核这四处：`--dsw-specific-sidebar-fill` 是否仍是标题栏采样源、`body>:not(#root)` 规则是否还在、`[role=dialog]` 是否仍是设置弹窗宿主、`[data-composer-seat]` 是否还在（原生背景模式依赖它给输入框补半透明底色）。

### 右侧详情栏「全屏」

右栏顶部那颗 `⛶` 是**纯 CSS 布局态**，不是 Fullscreen API：面板被挂上 `[data-sidebar-right-panel="fullscreen"]` 并把宽度撑到 `100vw`，DSH 客户端全程不调用 `requestFullscreen`（`document.fullscreenElement` 一直是 `null`）。它和窗口全屏（`html[data-fullscreen]`，来自 preload 的 `dsh-desktop:window-fullscreen`）是两套完全不同的机制，别混用选择器。

全屏时面板铺满视口，链路里每一层自带的底色（`[data-dockkit-surface]` / `-cell` / `-host` / `-pane` / `-empty`）都会叠在壁纸之上；插件在 `lib/client.js` 的 `CSS_TEXT` 末段把这条链路的 `background-color` 清成 `transparent`，壁纸才能照常透出。升级 DSH 后如果这些属性名变了，全屏会重新变黑——按 `docs/analysis-2026-11-19-issue5-panel-fullscreen.md` 的验证命令复查。

### 弹窗遮罩与 40px 标题栏

设置弹窗的遮罩（`.wCInkW_mask`）写作 `inset:var(--dsh-frame-chrome-top,0px) 0 0`：DSH 有意让它从 Windows 原生标题栏（40px）之下开始，窗口全屏（`html[data-fullscreen]`）时该令牌本身就被置 0。原生背景模式把 `--dsw-specific-sidebar-fill` 改成 `transparent` 之后，那条 40px 带子成为整屏唯一既没被 `--dsw-alias-bg-mask-1` 压暗、也没被 `var(--dsw-mask-blur)` 模糊的区域，壁纸于是在 y=40 处出现一倍的亮度台阶。

插件在 `CSS_TEXT` 里给 `body[data-dshw-native-bg="true"]:has([role="dialog"][aria-modal="true"])` 设 `--dsh-frame-chrome-top:0px`，让遮罩一并盖住标题栏。这个令牌目前只有上述遮罩一个消费者（`dsh-client-ui-layout` 只负责在 `html` 上定义它），改它是安全的；如果以后 DSH 给别的浮层也接上它，需要重新评估。

## 仓库结构速览

| 路径 | 说明 |
| --- | --- |
| `lib/host.js` | 宿主半：同源路由 |
| `lib/client.js` | 浏览器半：单文件 bundle（背景层 + 设置选项卡 + 左侧栏「壁纸」页面） |
| `bin/` | `dsh-wallpaper-bg` CLI（`install` / `status` / `uninstall`） |
| `cordis.patch.yml` | `dsh.bundle` 补丁，插入 profile 组合 |
| `install-local.ps1` | 本地 checkout 链接安装 |
| `dsh-wallpaper-engine-api` / `wallpaper-engine-api` | 已拆为独立仓库：WE 壁纸库插件（[dsh-wallpaper-engine-api](https://github.com/nishuoyang/dsh-wallpaper-engine-api)）与手动部署的只读服务（[wallpaper-engine-api](https://github.com/nishuoyang/wallpaper-engine-api)） |
| `verify-host.mjs` / `verify-integration.mjs` / `verify-service.mjs` | 宿主半 / 端到端发现链路 / 旧 WE 服务的验证脚本 |
| `legacy/` | v0.1.0 之前动态插件（Cordis dynamic package）时代源码，仅作归档 |

---

相关：[安装与升级](installation.md) · [设置与用法](configuration.md) · [WE 壁纸库服务](we-library-service.md) · [发布流程](releasing.md)
