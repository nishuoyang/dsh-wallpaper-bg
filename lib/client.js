/**
 * dsh-wallpaper-bg v0.8.0 — 浏览器半（单文件 client bundle）
 * ==========================================================
 * 以 DSH 客户端模块系统的工厂形式注册：window.__ModuleLoader__.load({id, factory})。
 * 仅 require 平台种子 'react'；宿主交互全部走同源路由 /dsh-wallpaper-bg/*。
 */
window.__ModuleLoader__.load({
  id: 'dsh-wallpaper-bg',
  factory(require) {
    var module = { exports: {} }
    var exports = module.exports
    var React = require('react')

    // ---------- 常量与内置壁纸 ----------
    var SETTINGS_KEY = 'dsh-wallpaper-bg:settings:v1'
    var DEFAULTS = {
      // 界面配色：'azureRose' / 'violetTeal' / 'amberRose' = 三套固定预设；'classic' = 跟随 DSH 原生主色；
      // 'custom' = 使用下面的 paletteStop 在整条全色相光谱上连续取色。
      palette: 'azureRose',
      // 自定义配色的滑块位置：0–100（0.1 步进）走完整条全色相光谱（红、橙、黄、绿、青、蓝、紫、玫红）。
      paletteStop: 50,
      source: 'builtin',
      wallpaperId: 'builtin-1',
      weBase: 'http://127.0.0.1:8088',
      syncDesktop: false,
      // 跟随哪台显示器：'auto' = 由 WE API 服务自动判定（多屏别盲取 Monitor0）；'MonitorN' = 显式指定
      syncMonitor: 'auto',
      overlayOpacity: 40,
      lightFog: 55,
      // 原生背景：临时清掉雾层 / 遮罩与页面表面覆盖，完整露出壁纸（输入框与弹窗仍保留可读底色）
      nativeBackground: false,
      // 设置页是否透出壁纸：默认关（与其它设置页一样用实底）；打开后只让带壁纸面板的设置弹窗退回透明底板
      panelTranslucent: false,
      // 外观侧栏宽度（折叠线拖出来的值）：240–460，默认 300
      sideWidth: 300,
      // 外观侧栏开合：默认展开（双栏）；收起只收起侧栏、网格占满宽度，弹窗宽度不变（右边界不许跳）
      sideOpen: true,
      // 标题区快捷开关：默认关（设置 →「壁纸」→「外观」里可打开），避免在聊天标题区常驻控件
      headerQuickToggle: false,
      blur: 0,
      brightness: 100,
      safeZoom: 0,
      customQueue: [],       // 播放队列：已上传图片壁纸的 id 列表（顺序即播放顺序）
      queueEnabled: false,   // 队列循环播放开关
      queueIndex: 0,         // 队列当前播放到的下标
      queueDurationMin: 5,   // 每张壁纸播放时长（分钟，1–10，自定义与 WE 两个队列共用）
      weQueue: [],           // WE 壁纸库播放队列：壁纸 id 列表
      weQueueEnabled: false, // WE 队列循环播放开关
      weQueueIndex: 0,       // WE 队列当前播放到的下标
    }
    var BUILTIN = [
      { id: 'builtin-1', title: '山峦日落', photo: 'photo-1506905925346-21bda4d32df4' },
      { id: 'builtin-2', title: '晨雾山丘', photo: 'photo-1470071459604-3b5ec3a7fe05' },
      { id: 'builtin-3', title: '林间阳光', photo: 'photo-1441974231531-c6227db76b6e' },
      { id: 'builtin-4', title: '湖畔暮色', photo: 'photo-1501785888041-af3ef285b470' },
      { id: 'builtin-5', title: '星空雪山', photo: 'photo-1519681393784-d120267933ba' },
      { id: 'builtin-6', title: '原野日出', photo: 'photo-1472214103451-9374bd1c798e' },
      { id: 'builtin-7', title: '山谷光束', photo: 'photo-1469474968028-56623f02e42e' },
      { id: 'builtin-8', title: '彩丘', photo: 'photo-1493246507139-91e8fad9978e' },
      { id: 'builtin-9', title: '深空星云', photo: 'photo-1462331940025-496dfbfc7564' },
      { id: 'builtin-10', title: '极光', photo: 'photo-1519904981063-b0cf448d479e' },
    ]
    function unsplashUrl(photo, w, q) {
      return 'https://images.unsplash.com/' + photo + '?auto=format&fit=crop&w=' + w + '&q=' + (q || 80)
    }
    var BUILTIN_THUMB_BASE = '/dsh-wallpaper-bg/builtin/'
    function builtinAssetFile(index, prefix) {
      var n = index + 1
      return BUILTIN_THUMB_BASE + prefix + '-' + (n < 10 ? '0' + n : String(n)) + '.webp'
    }
    function builtinThumbFile(index) { return builtinAssetFile(index, 'thumb') }
    function builtinFullFile(index) { return builtinAssetFile(index, 'full') }
    var BUILTIN_ITEMS = BUILTIN.map(function (w, index) {
      return {
        id: w.id,
        title: w.title,
        kind: 'image',
        // 完整 1920w 背景也随包内置；Unsplash 只在本地文件缺失时回退
        url: builtinFullFile(index),
        remoteUrl: unsplashUrl(w.photo, 1920, 80),
        // 网格缩略图走包内 WebP（宿主半同源静态路由），远程 URL 只作加载失败时的回退
        thumbnail: builtinThumbFile(index),
        remoteThumbnail: unsplashUrl(w.photo, 400, 60),
      }
    })
    var FALLBACK_ITEM = BUILTIN_ITEMS[0]

    // ---------- 蓝粉配色（azure × rose） ----------
    // 只覆盖 DSH 的 alias 层令牌：深浅外观切换、桌面端标题栏采样（preload 读
    // --dsw-specific-sidebar-fill）和网页端都走同一套 CSS 变量，因此两端天然一致。
    // 不碰 bg-layer-3/4（0.2.1 里它们被当作前景文字色 / hover 底色）与错误、成功、
    // 警告等语义色；文字色只做色相偏移，对比度不低于 DSH 原值。
    var AZURE_ROSE = {
      light: {
        // 主色 / 按钮 / 交互
        '--dsw-alias-brand-primary': '#3b5bdb',
        '--dsw-alias-brand-primary-new-colorprimary-new-color': '#3d6bff',
        '--dsw-alias-brand-text': '#2b4ac7',
        '--dsw-alias-button-primary-fill': '#3b5bdb',
        '--dsw-alias-button-primary-hover': '#3049b8',
        '--dsw-alias-button-primary-dimmed': '#e3e9ff',
        '--dsw-alias-button-info-fill': '#3d6bff',
        '--dsw-alias-button-info-hover': '#2f5ae6',
        '--dsw-alias-state-business-primary': '#2f5ce0',
        '--dsw-alias-link': '#c2255c',
        '--dsw-alias-interactive-bg-hover': '#3457d50f',
        '--dsw-alias-interactive-bg-active': '#3457d51f',
        '--dsw-alias-interactive-bg-hover-accent': '#3d6bff1a',
        // 表面（bg-layer-1/2 与侧栏在 applySurfaceMode 里按壁纸模式单独铺）
        '--dsw-alias-bg-document-preview': '#f2f6fd',
        '--dsw-alias-label-document-preview': '#3a4560',
        '--dsw-alias-bg-module-platform': '#f1f6fe',
        '--dsw-alias-bg-multi-select': '#f3f6ff',
        '--dsw-alias-bg-overlay': '#e8eefa',
        '--dsw-alias-bg-skeleton': '#3457d512',
        '--dsw-specific-bubble': '#fceff6',
        '--dsw-specific-bubble-highlight': '#f9dceb',
        '--dsw-specific-input-major': '#ffffff',
        '--dsw-specific-menu': '#f6f9ff94',
        '--dsw-specific-selector': '#f2f6ff',
        '--dsw-specific-sidebar-nav-item-active-accent': '#ffe1ee',
        '--dsw-specific-tip': '#f1f6ff',
        '--dsw-alias-menu-group-header-fill': '#f4f8fff0',
        '--dsw-alias-markdown-citation': '#fce7f1',
        // 文字 / 图标 / 边框 / 滚动条
        '--dsw-alias-label-primary': '#18213a',
        '--dsw-alias-label-primary-bluish': '#16336e',
        '--dsw-alias-label-primary-dimmed': '#0c1428',
        '--dsw-alias-label-secondary': '#4c5872',
        '--dsw-alias-label-tertiary': '#6a7690',
        '--dsw-alias-label-caption': '#78839b',
        '--dsw-alias-label-dimmed': '#d8e0ee',
        '--dsw-alias-menu-icon': '#2c3752',
        '--dsw-alias-border-l1': '#26428c1a',
        '--dsw-alias-border-l2': '#26428c29',
        '--dsw-alias-border-l3': '#26428c38',
        '--dsw-alias-border-l4': '#26428c47',
        // 滚动条滑块只挂一条三段渐变（蔚蓝→玫粉→蔚蓝）：平时露上半段，hover 由
        // CSS 把背景上滑 100% 露出下半段，蓝粉互换时才滑得动（换图片是没法过渡的）。
        '--dsw-alias-scrollbar-bg-l1': 'var(--wbg-scrollbar)',
        '--dsw-alias-scrollbar-bg-l2': 'var(--wbg-scrollbar)',
        '--dsw-alias-scrollbar-hover-l1': 'var(--wbg-scrollbar)',
        '--dsw-alias-scrollbar-hover-l2': 'var(--wbg-scrollbar)',
        '--dsw-alias-state-idle-primary': '#b7c4e0',
        '--dsw-alias-tooltip-bg': '#1d2742',
        '--dsw-alias-toast-bg': '#1d2742',
      },
      dark: {
        '--dsw-alias-brand-primary': '#9cc0ff',
        '--dsw-alias-brand-primary-new-colorprimary-new-color': '#6fa0ff',
        '--dsw-alias-brand-text': '#bbd4ff',
        '--dsw-alias-button-primary-fill': '#9cc0ff',
        '--dsw-alias-button-primary-hover': '#bcd5ff',
        '--dsw-alias-button-primary-dimmed': '#2a3550',
        '--dsw-alias-button-info-fill': '#6fa0ff',
        '--dsw-alias-button-info-hover': '#8fb8ff',
        '--dsw-alias-state-business-primary': '#7fa8ff',
        '--dsw-alias-link': '#ff8fbf',
        '--dsw-alias-interactive-bg-hover': '#9cc0ff1a',
        '--dsw-alias-interactive-bg-active': '#9cc0ff2e',
        '--dsw-alias-interactive-bg-hover-accent': '#7fa8ff29',
        '--dsw-alias-bg-document-preview': '#141a29',
        '--dsw-alias-label-document-preview': '#c3cee6',
        '--dsw-alias-bg-module-platform': '#242c40',
        '--dsw-alias-bg-multi-select': '#262e44',
        '--dsw-alias-bg-overlay': '#3a4763',
        '--dsw-alias-bg-skeleton': '#ffffff14',
        '--dsw-specific-bubble': '#33202c',
        '--dsw-specific-bubble-highlight': '#442a3a',
        '--dsw-specific-input-major': '#1c2436',
        '--dsw-specific-menu': '#2b3349a6',
        '--dsw-specific-selector': '#242c40',
        '--dsw-specific-sidebar-nav-item-active-accent': '#ff8fbf29',
        '--dsw-specific-tip': '#252e44',
        '--dsw-alias-menu-group-header-fill': '#2a3247f0',
        '--dsw-alias-markdown-citation': '#38222f',
        '--dsw-alias-label-primary': '#eef2ff',
        '--dsw-alias-label-primary-bluish': '#dee9ff',
        '--dsw-alias-label-primary-dimmed': '#f7f9ff',
        '--dsw-alias-label-secondary': '#b6c1d9',
        '--dsw-alias-label-tertiary': '#97a3bd',
        '--dsw-alias-label-caption': '#8792ac',
        '--dsw-alias-label-dimmed': '#3c4763',
        '--dsw-alias-menu-icon': '#cbd6f0',
        '--dsw-alias-border-l1': '#8caae624',
        '--dsw-alias-border-l2': '#8caae633',
        '--dsw-alias-border-l3': '#8caae642',
        '--dsw-alias-border-l4': '#8caae657',
        // 滚动条滑块只挂一条三段渐变（蔚蓝→玫粉→蔚蓝）：平时露上半段，hover 由
        // CSS 把背景上滑 100% 露出下半段，蓝粉互换时才滑得动（换图片是没法过渡的）。
        '--dsw-alias-scrollbar-bg-l1': 'var(--wbg-scrollbar)',
        '--dsw-alias-scrollbar-bg-l2': 'var(--wbg-scrollbar)',
        '--dsw-alias-scrollbar-hover-l1': 'var(--wbg-scrollbar)',
        '--dsw-alias-scrollbar-hover-l2': 'var(--wbg-scrollbar)',
        '--dsw-alias-state-idle-primary': '#4b5b7c',
        '--dsw-alias-tooltip-bg': '#232d46',
        '--dsw-alias-toast-bg': '#232d46',
      },
    }
    // ---------- 紫青配色（violet × teal） ----------
    // 第二套色相：暮紫负责主操作 / 焦点 / 选中，青绿负责链接、激活 chip、滑杆与 logo 收尾。
    // 令牌位与蓝粉完全一致，只是色相不同；classic 仍不覆盖任何令牌。
    var VIOLET_TEAL = {
      light: {
        '--dsw-alias-brand-primary': '#5b4bd6',
        '--dsw-alias-brand-primary-new-colorprimary-new-color': '#6d5ce8',
        '--dsw-alias-brand-text': '#4436b8',
        '--dsw-alias-button-primary-fill': '#5b4bd6',
        '--dsw-alias-button-primary-hover': '#4a3ac4',
        '--dsw-alias-button-primary-dimmed': '#e8e4ff',
        '--dsw-alias-button-info-fill': '#6d5ce8',
        '--dsw-alias-button-info-hover': '#5a49d8',
        '--dsw-alias-state-business-primary': '#5a49d8',
        '--dsw-alias-link': '#0f766e',
        '--dsw-alias-interactive-bg-hover': '#5b4bd60f',
        '--dsw-alias-interactive-bg-active': '#5b4bd61f',
        '--dsw-alias-interactive-bg-hover-accent': '#0f766e1a',
        '--dsw-alias-bg-document-preview': '#f3f1fd',
        '--dsw-alias-label-document-preview': '#3b3a56',
        '--dsw-alias-bg-module-platform': '#f3f1fd',
        '--dsw-alias-bg-multi-select': '#f5f3ff',
        '--dsw-alias-bg-overlay': '#e9e6f9',
        '--dsw-alias-bg-skeleton': '#5b4bd612',
        '--dsw-specific-bubble': '#e8f6f4',
        '--dsw-specific-bubble-highlight': '#d5f0ec',
        '--dsw-specific-input-major': '#ffffff',
        '--dsw-specific-menu': '#f7f5ff94',
        '--dsw-specific-selector': '#f4f2ff',
        '--dsw-specific-sidebar-nav-item-active-accent': '#d9f2ee',
        '--dsw-specific-tip': '#f3f1ff',
        '--dsw-alias-menu-group-header-fill': '#f5f3fff0',
        '--dsw-alias-markdown-citation': '#e5f4f1',
        '--dsw-alias-label-primary': '#1a1730',
        '--dsw-alias-label-primary-bluish': '#241a5e',
        '--dsw-alias-label-primary-dimmed': '#0e0b1c',
        '--dsw-alias-label-secondary': '#504b66',
        '--dsw-alias-label-tertiary': '#6d6880',
        '--dsw-alias-label-caption': '#7b768f',
        '--dsw-alias-label-dimmed': '#ddd9ec',
        '--dsw-alias-menu-icon': '#322c4a',
        '--dsw-alias-border-l1': '#3b2f8c1a',
        '--dsw-alias-border-l2': '#3b2f8c29',
        '--dsw-alias-border-l3': '#3b2f8c38',
        '--dsw-alias-border-l4': '#3b2f8c47',
        '--dsw-alias-scrollbar-bg-l1': 'var(--wbg-scrollbar)',
        '--dsw-alias-scrollbar-bg-l2': 'var(--wbg-scrollbar)',
        '--dsw-alias-scrollbar-hover-l1': 'var(--wbg-scrollbar)',
        '--dsw-alias-scrollbar-hover-l2': 'var(--wbg-scrollbar)',
        '--dsw-alias-state-idle-primary': '#c2bdda',
        '--dsw-alias-tooltip-bg': '#211c33',
        '--dsw-alias-toast-bg': '#211c33',
      },
      dark: {
        '--dsw-alias-brand-primary': '#b3a6ff',
        '--dsw-alias-brand-primary-new-colorprimary-new-color': '#9c8cff',
        '--dsw-alias-brand-text': '#cfc6ff',
        '--dsw-alias-button-primary-fill': '#b3a6ff',
        '--dsw-alias-button-primary-hover': '#c8bdff',
        '--dsw-alias-button-primary-dimmed': '#2a2440',
        '--dsw-alias-button-info-fill': '#9c8cff',
        '--dsw-alias-button-info-hover': '#b3a6ff',
        '--dsw-alias-state-business-primary': '#a493ff',
        '--dsw-alias-link': '#5eead4',
        '--dsw-alias-interactive-bg-hover': '#b3a6ff1a',
        '--dsw-alias-interactive-bg-active': '#b3a6ff2e',
        '--dsw-alias-interactive-bg-hover-accent': '#5eead429',
        '--dsw-alias-bg-document-preview': '#16131f',
        '--dsw-alias-label-document-preview': '#cdc7e4',
        '--dsw-alias-bg-module-platform': '#262233',
        '--dsw-alias-bg-multi-select': '#282438',
        '--dsw-alias-bg-overlay': '#3b3550',
        '--dsw-alias-bg-skeleton': '#ffffff14',
        '--dsw-specific-bubble': '#1c2b29',
        '--dsw-specific-bubble-highlight': '#24403b',
        '--dsw-specific-input-major': '#1d1a29',
        '--dsw-specific-menu': '#2a2639a6',
        '--dsw-specific-selector': '#262233',
        '--dsw-specific-sidebar-nav-item-active-accent': '#5eead429',
        '--dsw-specific-tip': '#252136',
        '--dsw-alias-menu-group-header-fill': '#2b2740f0',
        '--dsw-alias-markdown-citation': '#263e3a',
        '--dsw-alias-label-primary': '#f0edff',
        '--dsw-alias-label-primary-bluish': '#e0d9ff',
        '--dsw-alias-label-primary-dimmed': '#f8f6ff',
        '--dsw-alias-label-secondary': '#bcb6d0',
        '--dsw-alias-label-tertiary': '#9c96b0',
        '--dsw-alias-label-caption': '#8b85a0',
        '--dsw-alias-label-dimmed': '#403a55',
        '--dsw-alias-menu-icon': '#d2cce8',
        '--dsw-alias-border-l1': '#b3a6ff24',
        '--dsw-alias-border-l2': '#b3a6ff33',
        '--dsw-alias-border-l3': '#b3a6ff42',
        '--dsw-alias-border-l4': '#b3a6ff57',
        '--dsw-alias-scrollbar-bg-l1': 'var(--wbg-scrollbar)',
        '--dsw-alias-scrollbar-bg-l2': 'var(--wbg-scrollbar)',
        '--dsw-alias-scrollbar-hover-l1': 'var(--wbg-scrollbar)',
        '--dsw-alias-scrollbar-hover-l2': 'var(--wbg-scrollbar)',
        '--dsw-alias-state-idle-primary': '#4d4665',
        '--dsw-alias-tooltip-bg': '#242033',
        '--dsw-alias-toast-bg': '#242033',
      },
    }
    // ---------- 琥珀配色（amber × rose） ----------
    // 第三套色相：落日方向——金黄经琥珀、橙、红收到玫红。深色档才是真正的亮黄（#fbbf24）；
    // 浅色档第一颗「金」只落在鲸鱼身上（0–16%），字标从 16% 起已经压到琥珀 / 砖红，
    // 保证 24px 字标在浅底上仍有 ≥3:1 的大字对比，不至于糊在背景里。
    var AMBER_ROSE = {
      light: {
        '--dsw-alias-brand-primary': '#b45309',
        '--dsw-alias-brand-primary-new-colorprimary-new-color': '#c2610c',
        '--dsw-alias-brand-text': '#92400e',
        '--dsw-alias-button-primary-fill': '#b45309',
        '--dsw-alias-button-primary-hover': '#92400e',
        '--dsw-alias-button-primary-dimmed': '#fdeecd',
        '--dsw-alias-button-info-fill': '#c2610c',
        '--dsw-alias-button-info-hover': '#b45309',
        '--dsw-alias-state-business-primary': '#b45309',
        '--dsw-alias-link': '#9d174d',
        '--dsw-alias-interactive-bg-hover': '#b453090f',
        '--dsw-alias-interactive-bg-active': '#b453091f',
        '--dsw-alias-interactive-bg-hover-accent': '#9d174d1a',
        '--dsw-alias-bg-document-preview': '#fdf7ef',
        '--dsw-alias-label-document-preview': '#4a3a2a',
        '--dsw-alias-bg-module-platform': '#fdf7ef',
        '--dsw-alias-bg-multi-select': '#fdf4e3',
        '--dsw-alias-bg-overlay': '#f5e9d7',
        '--dsw-alias-bg-skeleton': '#b4530912',
        '--dsw-specific-bubble': '#fdf2f8',
        '--dsw-specific-bubble-highlight': '#fce7f3',
        '--dsw-specific-input-major': '#ffffff',
        '--dsw-specific-menu': '#fdf9f294',
        '--dsw-specific-selector': '#fdf6ea',
        '--dsw-specific-sidebar-nav-item-active-accent': '#fce7f3',
        '--dsw-specific-tip': '#fdf7ef',
        '--dsw-alias-menu-group-header-fill': '#fdf8f0f0',
        '--dsw-alias-markdown-citation': '#fce7f3',
        '--dsw-alias-label-primary': '#2a1c10',
        '--dsw-alias-label-primary-bluish': '#4a2a12',
        '--dsw-alias-label-primary-dimmed': '#1a0f06',
        '--dsw-alias-label-secondary': '#5b4a38',
        '--dsw-alias-label-tertiary': '#76634e',
        '--dsw-alias-label-caption': '#85725c',
        '--dsw-alias-label-dimmed': '#e8dccb',
        '--dsw-alias-menu-icon': '#3d2b1a',
        '--dsw-alias-border-l1': '#8a5a1024',
        '--dsw-alias-border-l2': '#8a5a1033',
        '--dsw-alias-border-l3': '#8a5a1042',
        '--dsw-alias-border-l4': '#8a5a1057',
        '--dsw-alias-scrollbar-bg-l1': 'var(--wbg-scrollbar)',
        '--dsw-alias-scrollbar-bg-l2': 'var(--wbg-scrollbar)',
        '--dsw-alias-scrollbar-hover-l1': 'var(--wbg-scrollbar)',
        '--dsw-alias-scrollbar-hover-l2': 'var(--wbg-scrollbar)',
        '--dsw-alias-state-idle-primary': '#cdbda6',
        '--dsw-alias-tooltip-bg': '#2a1f14',
        '--dsw-alias-toast-bg': '#2a1f14',
      },
      dark: {
        '--dsw-alias-brand-primary': '#fbbf24',
        '--dsw-alias-brand-primary-new-colorprimary-new-color': '#f59e0b',
        '--dsw-alias-brand-text': '#fcd34d',
        '--dsw-alias-button-primary-fill': '#fbbf24',
        '--dsw-alias-button-primary-hover': '#fcd34d',
        '--dsw-alias-button-primary-dimmed': '#3a2c12',
        '--dsw-alias-button-info-fill': '#f59e0b',
        '--dsw-alias-button-info-hover': '#fbbf24',
        '--dsw-alias-state-business-primary': '#fbbf24',
        '--dsw-alias-link': '#fda4af',
        '--dsw-alias-interactive-bg-hover': '#fbbf241a',
        '--dsw-alias-interactive-bg-active': '#fbbf242e',
        '--dsw-alias-interactive-bg-hover-accent': '#fda4af29',
        '--dsw-alias-bg-document-preview': '#1d1712',
        '--dsw-alias-label-document-preview': '#e8dccb',
        '--dsw-alias-bg-module-platform': '#2b231a',
        '--dsw-alias-bg-multi-select': '#2e251b',
        '--dsw-alias-bg-overlay': '#453829',
        '--dsw-alias-bg-skeleton': '#ffffff14',
        '--dsw-specific-bubble': '#2b1a22',
        '--dsw-specific-bubble-highlight': '#3b2130',
        '--dsw-specific-input-major': '#221b13',
        '--dsw-specific-menu': '#2e251ba6',
        '--dsw-specific-selector': '#2b231a',
        '--dsw-specific-sidebar-nav-item-active-accent': '#fda4af29',
        '--dsw-specific-tip': '#2a2219',
        '--dsw-alias-menu-group-header-fill': '#2c231bf0',
        '--dsw-alias-markdown-citation': '#3a2230',
        '--dsw-alias-label-primary': '#fdf3e7',
        '--dsw-alias-label-primary-bluish': '#fde8c8',
        '--dsw-alias-label-primary-dimmed': '#fffaef',
        '--dsw-alias-label-secondary': '#d8c8b4',
        '--dsw-alias-label-tertiary': '#b8a894',
        '--dsw-alias-label-caption': '#a89478',
        '--dsw-alias-label-dimmed': '#4a3c2c',
        '--dsw-alias-menu-icon': '#e8d8c4',
        '--dsw-alias-border-l1': '#fbbf2424',
        '--dsw-alias-border-l2': '#fbbf2433',
        '--dsw-alias-border-l3': '#fbbf2442',
        '--dsw-alias-border-l4': '#fbbf2457',
        '--dsw-alias-scrollbar-bg-l1': 'var(--wbg-scrollbar)',
        '--dsw-alias-scrollbar-bg-l2': 'var(--wbg-scrollbar)',
        '--dsw-alias-scrollbar-hover-l1': 'var(--wbg-scrollbar)',
        '--dsw-alias-scrollbar-hover-l2': 'var(--wbg-scrollbar)',
        '--dsw-alias-state-idle-primary': '#5c4a35',
        '--dsw-alias-tooltip-bg': '#332a20',
        '--dsw-alias-toast-bg': '#332a20',
      },
    }
    // 半透明表面按配色做一点色相偏移（alpha 不变，壁纸可见度与色调补偿都不受影响）
    var PALETTE_SURFACES = {
      azureRose: {
        light: { layer1: 'rgba(244,248,255,0.55)', layer2: 'rgba(255,249,253,0.62)', sidebar: 'rgba(238,245,255,0.5)' },
        dark: { layer1: 'rgba(17,23,40,0.55)', layer2: 'rgba(30,22,38,0.62)', sidebar: 'rgba(12,17,30,0.5)' },
      },
      violetTeal: {
        light: { layer1: 'rgba(246,244,255,0.55)', layer2: 'rgba(250,248,255,0.62)', sidebar: 'rgba(242,238,255,0.5)' },
        dark: { layer1: 'rgba(20,17,30,0.55)', layer2: 'rgba(24,20,34,0.62)', sidebar: 'rgba(14,12,24,0.5)' },
      },
      amberRose: {
        light: { layer1: 'rgba(255,251,245,0.55)', layer2: 'rgba(253,247,238,0.62)', sidebar: 'rgba(252,245,235,0.5)' },
        dark: { layer1: 'rgba(24,18,12,0.55)', layer2: 'rgba(29,23,18,0.62)', sidebar: 'rgba(19,14,9,0.5)' },
      },
    }
    var PALETTE_TOKENS = { azureRose: AZURE_ROSE, violetTeal: VIOLET_TEAL, amberRose: AMBER_ROSE }
    /** 把某套配色的令牌展开成 overrideTokens 需要的 { light, dark } 结构；classic 返回 null */
    function paletteTokens(name) {
      var src = PALETTE_TOKENS[name]
      if (!src) return null
      var out = {}
      Object.keys(src.light).forEach(function (tokenName) {
        out[tokenName] = { light: src.light[tokenName], dark: src.dark[tokenName] }
      })
      return out
    }

    // >>> 自定义主题配色（全色相光谱）纯色计算 >>>
    // 滑块 0–100（0.1 步进）沿一条贯穿 OKLCH 色空间的开放光谱运动：从红出发，经过橙、黄、绿、
    // 青、蓝、紫，最后停在玫红；明度与彩度也随色相起伏（亮黄、浅青、深蓝、深靛等），不是
    // 固定明度 / 饱和度的色环，首尾也刻意不同。每一档再生成一对互补主辅色和一条六段彩色渐变，
    // 让整套主题不只覆盖全部色相，也不会退化成同一色相的近似重复。这里的函数不接触 DOM，
    // 构建样式与验证脚本都走同一份实现。
    function clampThemeUnit(value) {
      return Math.max(0, Math.min(1, Number(value) || 0))
    }
    function lerpThemeNumber(from, to, amount) {
      return from + (to - from) * amount
    }
    function parseThemeHex(value) {
      if (typeof value !== 'string') return null
      var body = value.trim().replace(/^#/, '')
      if (!/^[0-9a-f]+$/i.test(body) || [3, 4, 6, 8].indexOf(body.length) < 0) return null
      if (body.length < 5) {
        body = body.split('').map(function (part) { return part + part }).join('')
      }
      return {
        r: parseInt(body.slice(0, 2), 16),
        g: parseInt(body.slice(2, 4), 16),
        b: parseInt(body.slice(4, 6), 16),
        a: body.length === 8 ? parseInt(body.slice(6, 8), 16) / 255 : 1,
      }
    }
    function themeHexByte(value) {
      return ('0' + Math.max(0, Math.min(255, Math.round(value))).toString(16)).slice(-2)
    }
    function formatThemeColor(rgb) {
      var alpha = rgb.a === undefined ? 1 : clampThemeUnit(rgb.a)
      var alphaHex = rgb.a === undefined || alpha >= 0.9995 ? '' : ('0' + Math.round(alpha * 255).toString(16)).slice(-2)
      return '#' + themeHexByte(rgb.r) + themeHexByte(rgb.g) + themeHexByte(rgb.b) + alphaHex
    }
    function withThemeAlpha(hex, alpha) {
      var color = parseThemeHex(hex)
      if (!color) return hex
      var normalized = alpha > 1 ? alpha / 255 : alpha
      return formatThemeColor({ r: color.r, g: color.g, b: color.b, a: clampThemeUnit(normalized) })
    }
    function rgbaFromThemeHex(hex, alpha) {
      var color = parseThemeHex(hex)
      return color ? 'rgba(' + color.r + ',' + color.g + ',' + color.b + ',' + alpha + ')' : hex
    }
    function rgbTripletFromThemeHex(hex) {
      var color = parseThemeHex(hex)
      return color ? color.r + ',' + color.g + ',' + color.b : hex
    }
    function srgbUnitToLinear(unit) {
      return unit <= 0.04045 ? unit / 12.92 : Math.pow((unit + 0.055) / 1.055, 2.4)
    }
    function linearUnitToSrgb(unit) {
      return unit <= 0.0031308 ? 12.92 * unit : 1.055 * Math.pow(unit, 1 / 2.4) - 0.055
    }
    function rgbBytesToOklab(rgb) {
      var r = srgbUnitToLinear(rgb.r / 255)
      var g = srgbUnitToLinear(rgb.g / 255)
      var b = srgbUnitToLinear(rgb.b / 255)
      var l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
      var m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
      var s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
      return {
        L: 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
        A: 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
        B: 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s,
        a: rgb.a === undefined ? 1 : rgb.a,
      }
    }
    function rgbBytesToOklch(rgb) {
      var lab = rgbBytesToOklab(rgb)
      var chroma = Math.sqrt(lab.A * lab.A + lab.B * lab.B)
      return {
        L: lab.L,
        C: chroma,
        h: chroma < 1e-7 ? 0 : (Math.atan2(lab.B, lab.A) * 180 / Math.PI + 360) % 360,
        a: lab.a,
      }
    }
    function oklabToLinearRgb(L, A, B) {
      var l = Math.pow(L + 0.3963377774 * A + 0.2158037573 * B, 3)
      var m = Math.pow(L - 0.1055613458 * A - 0.0638541728 * B, 3)
      var s = Math.pow(L - 0.0894841775 * A - 1.2914855480 * B, 3)
      return {
        r: 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
        g: -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
        b: -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s,
      }
    }
    function linearRgbInThemeGamut(rgb) {
      return rgb.r >= -1e-7 && rgb.r <= 1 + 1e-7 && rgb.g >= -1e-7 && rgb.g <= 1 + 1e-7 && rgb.b >= -1e-7 && rgb.b <= 1 + 1e-7
    }
    function linearRgbToThemeBytes(rgb, alpha) {
      return {
        r: Math.round(clampThemeUnit(linearUnitToSrgb(clampThemeUnit(rgb.r))) * 255),
        g: Math.round(clampThemeUnit(linearUnitToSrgb(clampThemeUnit(rgb.g))) * 255),
        b: Math.round(clampThemeUnit(linearUnitToSrgb(clampThemeUnit(rgb.b))) * 255),
        a: clampThemeUnit(alpha),
      }
    }
    function oklabToThemeColor(L, A, B, alpha) {
      L = clampThemeUnit(L)
      var linear = oklabToLinearRgb(L, A, B)
      if (!linearRgbInThemeGamut(linear)) {
        // 保持明度与色相，只把彩度压到 sRGB 色域内（色域映射，不是硬裁 RGB 通道）。
        var lo = 0
        var hi = 1
        for (var i = 0; i < 18; i++) {
          var mid = (lo + hi) / 2
          if (linearRgbInThemeGamut(oklabToLinearRgb(L, A * mid, B * mid))) lo = mid
          else hi = mid
        }
        linear = oklabToLinearRgb(L, A * lo, B * lo)
      }
      return linearRgbToThemeBytes(linear, alpha)
    }
    function oklchToThemeColor(L, C, hue, alpha) {
      L = clampThemeUnit(L)
      C = Math.max(0, C)
      var rad = hue * Math.PI / 180
      var A = C * Math.cos(rad)
      var B = C * Math.sin(rad)
      var linear = oklabToLinearRgb(L, A, B)
      if (!linearRgbInThemeGamut(linear)) {
        var lo = 0
        var hi = C
        for (var i = 0; i < 18; i++) {
          var mid = (lo + hi) / 2
          var midRad = hue * Math.PI / 180
          if (linearRgbInThemeGamut(oklabToLinearRgb(L, mid * Math.cos(midRad), mid * Math.sin(midRad)))) lo = mid
          else hi = mid
        }
        linear = oklabToLinearRgb(L, lo * Math.cos(rad), lo * Math.sin(rad))
      }
      return linearRgbToThemeBytes(linear, alpha)
    }
    /** 两色沿 OKLCH 最短色相弧插值。 */
    function mixThemeOklch(from, to, amount) {
      var t = clampThemeUnit(amount)
      if (from === to || t <= 0) return from
      if (t >= 1) return to
      var a = parseThemeHex(from)
      var b = parseThemeHex(to)
      if (!a || !b) return from
      var A = rgbBytesToOklch(a)
      var B = rgbBytesToOklch(b)
      var hue
      if (A.C < 0.002 && B.C < 0.002) hue = 0
      else if (A.C < 0.002) hue = B.h
      else if (B.C < 0.002) hue = A.h
      else {
        var delta = ((B.h - A.h + 540) % 360) - 180
        hue = (A.h + delta * t + 360) % 360
      }
      var color = oklchToThemeColor(
        lerpThemeNumber(A.L, B.L, t),
        lerpThemeNumber(A.C, B.C, t),
        hue,
        lerpThemeNumber(A.a, B.a, t)
      )
      return formatThemeColor(color)
    }
    /** 两色在 OKLab 里混合；用于给近中性表面 / 正文染上主题色，不会保留原来的蓝色底。 */
    function mixThemeOklab(from, to, amount) {
      var t = clampThemeUnit(amount)
      if (from === to || t <= 0) return from
      if (t >= 1) return to
      var a = parseThemeHex(from)
      var b = parseThemeHex(to)
      if (!a || !b) return from
      var A = rgbBytesToOklab(a)
      var B = rgbBytesToOklab(b)
      var color = oklabToThemeColor(
        lerpThemeNumber(A.L, B.L, t),
        lerpThemeNumber(A.A, B.A, t),
        lerpThemeNumber(A.B, B.B, t),
        lerpThemeNumber(A.a, B.a, t)
      )
      return formatThemeColor(color)
    }

    /**
     * 用一个主题主色 / 互补辅色与明暗档，生成与现有固定预设完全同构的 47 个 alias 令牌。
     * 严格不改错误 / 成功 / 警告语义色，也不碰 bg-layer-3/4。
     */
    function makeThemeAnchorPalette(roles) {
      var light = roles.scheme === 'light'
      var primary = roles.primary
      var primaryHover = roles.primaryHover
      var primaryBright = roles.primaryBright
      var primaryText = roles.primaryText
      var link = roles.link
      var tint = mixThemeOklab
      var tokens = {}
      function put(name, value) { tokens[name] = value }

      put('--dsw-alias-brand-primary', primary)
      put('--dsw-alias-brand-primary-new-colorprimary-new-color', primaryBright)
      put('--dsw-alias-brand-text', primaryText)
      put('--dsw-alias-button-primary-fill', primary)
      put('--dsw-alias-button-primary-hover', primaryHover)
      put('--dsw-alias-button-primary-dimmed', light ? tint('#ffffff', primary, 0.14) : tint('#272434', primary, 0.18))
      put('--dsw-alias-button-info-fill', primaryBright)
      put('--dsw-alias-button-info-hover', primaryHover)
      put('--dsw-alias-state-business-primary', primary)
      put('--dsw-alias-link', link)
      put('--dsw-alias-interactive-bg-hover', withThemeAlpha(primaryBright, light ? 0x0f : 0x1a))
      put('--dsw-alias-interactive-bg-active', withThemeAlpha(primaryBright, light ? 0x1f : 0x2e))
      put('--dsw-alias-interactive-bg-hover-accent', withThemeAlpha(link, light ? 0x1a : 0x29))

      if (light) {
        put('--dsw-alias-bg-document-preview', tint('#f8f9fc', primary, 0.045))
        put('--dsw-alias-label-document-preview', tint('#3c4358', primary, 0.06))
        put('--dsw-alias-bg-module-platform', tint('#f8f9fc', primary, 0.06))
        put('--dsw-alias-bg-multi-select', tint('#f7f8fc', primary, 0.075))
        put('--dsw-alias-bg-overlay', tint('#eceef4', primary, 0.075))
        put('--dsw-alias-bg-skeleton', withThemeAlpha(primaryBright, 0x12))
        put('--dsw-specific-bubble', tint('#fbf8fb', link, 0.055))
        put('--dsw-specific-bubble-highlight', tint('#f6eaf1', link, 0.11))
        put('--dsw-specific-input-major', '#ffffff')
        put('--dsw-specific-menu', withThemeAlpha(tint('#f8f9fc', primary, 0.04), 0x94))
        put('--dsw-specific-selector', tint('#f8f9fc', primary, 0.05))
        put('--dsw-specific-sidebar-nav-item-active-accent', tint('#f7edf3', link, 0.13))
        put('--dsw-specific-tip', tint('#f8f9fc', primary, 0.05))
        put('--dsw-alias-menu-group-header-fill', withThemeAlpha(tint('#f8f9fc', primary, 0.04), 0xf0))
        put('--dsw-alias-markdown-citation', tint('#f8edf5', link, 0.08))
        put('--dsw-alias-label-primary', tint('#1b1d25', primary, 0.07))
        put('--dsw-alias-label-primary-bluish', tint('#1c2131', primary, 0.18))
        put('--dsw-alias-label-primary-dimmed', tint('#11131a', primary, 0.05))
        put('--dsw-alias-label-secondary', tint('#4e5361', primary, 0.07))
        put('--dsw-alias-label-tertiary', tint('#6b7081', primary, 0.06))
        put('--dsw-alias-label-caption', tint('#7a7f91', primary, 0.055))
        put('--dsw-alias-label-dimmed', tint('#dfe1ea', primary, 0.07))
        put('--dsw-alias-menu-icon', tint('#2e3342', primary, 0.09))
        put('--dsw-alias-state-idle-primary', tint('#b9bdc9', primary, 0.16))
        put('--dsw-alias-tooltip-bg', tint('#1d202a', primary, 0.16))
        put('--dsw-alias-toast-bg', tint('#1d202a', primary, 0.16))
      } else {
        put('--dsw-alias-bg-document-preview', tint('#12141c', primary, 0.045))
        put('--dsw-alias-label-document-preview', tint('#d2d4e2', primary, 0.065))
        put('--dsw-alias-bg-module-platform', tint('#1b1c27', primary, 0.075))
        put('--dsw-alias-bg-multi-select', tint('#1d1e2a', primary, 0.08))
        put('--dsw-alias-bg-overlay', tint('#2e2f3d', primary, 0.08))
        put('--dsw-alias-bg-skeleton', '#ffffff14')
        put('--dsw-specific-bubble', tint('#20212b', link, 0.065))
        put('--dsw-specific-bubble-highlight', tint('#2b2736', link, 0.12))
        put('--dsw-specific-input-major', tint('#191a24', primary, 0.04))
        put('--dsw-specific-menu', withThemeAlpha(tint('#1d1e29', primary, 0.055), 0xa6))
        put('--dsw-specific-selector', tint('#1c1d28', primary, 0.06))
        put('--dsw-specific-sidebar-nav-item-active-accent', withThemeAlpha(link, 0x29))
        put('--dsw-specific-tip', tint('#1b1c27', primary, 0.055))
        put('--dsw-alias-menu-group-header-fill', withThemeAlpha(tint('#1c1d28', primary, 0.055), 0xf0))
        put('--dsw-alias-markdown-citation', tint('#252332', link, 0.10))
        put('--dsw-alias-label-primary', tint('#f6f4fc', primary, 0.05))
        put('--dsw-alias-label-primary-bluish', tint('#e6e2f6', primary, 0.12))
        put('--dsw-alias-label-primary-dimmed', tint('#fcfaff', primary, 0.03))
        put('--dsw-alias-label-secondary', tint('#c2c1d4', primary, 0.075))
        put('--dsw-alias-label-tertiary', tint('#a2a1b7', primary, 0.07))
        put('--dsw-alias-label-caption', tint('#9392a9', primary, 0.07))
        put('--dsw-alias-label-dimmed', tint('#414154', primary, 0.10))
        put('--dsw-alias-menu-icon', tint('#d0cfe3', primary, 0.075))
        put('--dsw-alias-state-idle-primary', tint('#4d5060', primary, 0.13))
        put('--dsw-alias-tooltip-bg', tint('#23222f', primary, 0.13))
        put('--dsw-alias-toast-bg', tint('#23222f', primary, 0.13))
      }

      put('--dsw-alias-border-l1', withThemeAlpha(primaryBright, light ? 0x1a : 0x24))
      put('--dsw-alias-border-l2', withThemeAlpha(primaryBright, light ? 0x29 : 0x33))
      put('--dsw-alias-border-l3', withThemeAlpha(primaryBright, light ? 0x38 : 0x42))
      put('--dsw-alias-border-l4', withThemeAlpha(primaryBright, light ? 0x47 : 0x57))
      put('--dsw-alias-scrollbar-bg-l1', 'var(--wbg-azure)')
      put('--dsw-alias-scrollbar-bg-l2', 'var(--wbg-azure)')
      put('--dsw-alias-scrollbar-hover-l1', 'var(--wbg-azure)')
      put('--dsw-alias-scrollbar-hover-l2', 'var(--wbg-azure)')
      return tokens
    }

    // 18 个 OKLCH 锚点：色相从红到玫红单调走完近一圈，明度 / 彩度刻意有高有低。
    // 黄、青更亮；靛蓝、宝蓝更深；青绿与青色更柔和，紫与洋红更浓，避免“同一饱和度换色相”。
    var CUSTOM_THEME_ANCHORS = [
      { at: 0, L: 0.54, C: 0.21, h: 20 },    // 红
      { at: 5, L: 0.62, C: 0.19, h: 35 },    // 朱红
      { at: 11, L: 0.70, C: 0.18, h: 52 },   // 橙
      { at: 17, L: 0.77, C: 0.15, h: 70 },   // 琥珀
      { at: 23, L: 0.83, C: 0.15, h: 86 },   // 金
      { at: 29, L: 0.88, C: 0.17, h: 100 },  // 黄
      { at: 35, L: 0.83, C: 0.19, h: 122 },  // 黄绿 / 青柠
      { at: 41, L: 0.68, C: 0.17, h: 144 },  // 绿
      { at: 47, L: 0.63, C: 0.145, h: 158 }, // 翠绿
      { at: 53, L: 0.68, C: 0.12, h: 176 },  // 青绿
      { at: 60, L: 0.77, C: 0.115, h: 200 }, // 青
      { at: 67, L: 0.72, C: 0.14, h: 224 },  // 天蓝
      { at: 74, L: 0.62, C: 0.18, h: 246 },  // 湖蓝 / 蔚蓝
      { at: 81, L: 0.52, C: 0.22, h: 264 },  // 宝蓝
      { at: 87, L: 0.50, C: 0.215, h: 283 }, // 靛蓝
      { at: 92, L: 0.55, C: 0.225, h: 302 }, // 紫
      { at: 96, L: 0.63, C: 0.23, h: 322 },  // 洋红 / 品红
      { at: 100, L: 0.69, C: 0.20, h: 345 }, // 玫红（与起点的红刻意不同）
    ]
    var CUSTOM_THEME_LINK_OFFSET = 150
    var CUSTOM_THEME_LIGHT_TARGET = 4.65
    var CUSTOM_THEME_DARK_TARGET = 6.5
    var CUSTOM_THEME_LIGHT_BG = '#ffffff'
    var CUSTOM_THEME_DARK_BG = '#151517'

    function relativeThemeLuminance(hex) {
      var color = parseThemeHex(hex)
      if (!color) return 0
      return 0.2126 * srgbUnitToLinear(color.r / 255) +
        0.7152 * srgbUnitToLinear(color.g / 255) +
        0.0722 * srgbUnitToLinear(color.b / 255)
    }
    function themeContrastRatio(first, second) {
      var a = relativeThemeLuminance(first)
      var b = relativeThemeLuminance(second)
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
    }
    function themeHexOklch(hex) {
      return rgbBytesToOklch(parseThemeHex(hex))
    }
    function themeOklchHex(lightness, chroma, hue) {
      return formatThemeColor(oklchToThemeColor(lightness, chroma, hue, 1))
    }

    /** 用平滑 Hermite 插值走完整条光谱：L / C 连续且不越出相邻锚点范围，色相保持单调递增。 */
    function themeSpectrumPositionAt(stop) {
      var raw = Number(stop)
      var s = Math.max(0, Math.min(100, isFinite(raw) ? raw : 0))
      var anchors = CUSTOM_THEME_ANCHORS
      var index = 0
      while (index < anchors.length - 2 && s > anchors[index + 1].at) index++
      var a = anchors[index]
      var b = anchors[index + 1]
      var span = b.at - a.at
      var t = (s - a.at) / span
      var t2 = t * t
      var t3 = t2 * t
      function channel(key) {
        var p0 = anchors[Math.max(0, index - 1)]
        var p3 = anchors[Math.min(anchors.length - 1, index + 2)]
        var m0 = index === 0 ? (b[key] - a[key]) / span : (b[key] - p0[key]) / (b.at - p0.at)
        var m1 = index + 2 >= anchors.length ? (b[key] - a[key]) / span : (p3[key] - a[key]) / (p3.at - a.at)
        var value = (2 * t3 - 3 * t2 + 1) * a[key] +
          (t3 - 2 * t2 + t) * span * m0 +
          (-2 * t3 + 3 * t2) * b[key] +
          (t3 - t2) * span * m1
        var lower = Math.min(a[key], b[key])
        var upper = Math.max(a[key], b[key])
        return Math.max(lower, Math.min(upper, value))
      }
      return {
        L: clampThemeUnit(channel('L')),
        C: Math.max(0, channel('C')),
        h: lerpThemeNumber(a.h, b.h, t),
      }
    }
    function themeSpectrumColor(stop) {
      var position = themeSpectrumPositionAt(stop)
      return themeOklchHex(position.L, position.C, position.h)
    }

    /** 浅色主题：在不超过原明度的前提下压暗到 AA 对比度，保留色相与彩度差异。 */
    function themeToneForContrast(lightness, chroma, hue, background, target, minimumL) {
      function passes(value) {
        return themeContrastRatio(themeOklchHex(value, chroma, hue), background) >= target
      }
      if (passes(lightness)) return themeOklchHex(lightness, chroma, hue)
      var low = Math.min(minimumL, lightness)
      if (!passes(low)) low = 0.03
      if (!passes(low)) return themeOklchHex(low, chroma, hue)
      var high = lightness
      for (var i = 0; i < 20; i++) {
        var mid = (low + high) / 2
        if (passes(mid)) low = mid
        else high = mid
      }
      return themeOklchHex(low, chroma, hue)
    }
    /** 深色主题：保留原色能够通过时不动它，不够亮才抬到所需的最低明度。 */
    function themeLiftForContrast(lightness, chroma, hue, background, target) {
      function passes(value) {
        return themeContrastRatio(themeOklchHex(value, chroma, hue), background) >= target
      }
      if (passes(lightness)) return themeOklchHex(lightness, chroma, hue)
      var low = lightness
      var high = 0.97
      if (!passes(high)) return themeOklchHex(high, chroma, hue)
      for (var i = 0; i < 20; i++) {
        var mid = (low + high) / 2
        if (passes(mid)) high = mid
        else low = mid
      }
      return themeOklchHex(high, chroma, hue)
    }
    function themeAdjustTone(hex, lightnessDelta, chromaScale) {
      var color = themeHexOklch(hex)
      return themeOklchHex(
        Math.max(0, Math.min(1, color.L + lightnessDelta)),
        Math.max(0, color.C * chromaScale),
        color.h
      )
    }
    function normalizeThemeStop(value) {
      var stop = value === null || value === undefined || value === '' ? NaN : Number(value)
      if (!isFinite(stop)) stop = DEFAULTS.paletteStop
      return Math.max(0, Math.min(100, Math.round(stop * 10) / 10))
    }

    /**
     * 计算滑块任意一档的完整配色：
     * - preview：选择器轨道 / 拇指 / 色点显示的纯光谱色（明度、彩度随色相变化）；
     * - tokens：47 个 alias 令牌 × 明暗档，供主题覆盖层使用；
     * - modes：应用到界面后的主色、互补辅色、变体、表面与弹窗底色。
     * 每档的辅色取主色相 +150°，主色与辅色各自按明暗背景校准对比度，因此一套主题内也有
     * 两个清晰不同、互相平衡的色相；但文件索引、链接及其图标和悬停 / 聚焦下划线统一取所选主色，
     * 不再沿用 DSH 默认链接色。所有视觉反馈都直接取用纯色，不再生成渐变中间色。
     */
    function buildCustomTheme(stop) {
      var position = themeSpectrumPositionAt(normalizeThemeStop(stop))
      var preview = themeOklchHex(position.L, position.C, position.h)
      var base = themeHexOklch(preview)
      var tokens = { light: {}, dark: {} }
      var modes = {}
      var modeNames = ['light', 'dark']
      modeNames.forEach(function (mode) {
        var light = mode === 'light'
        var background = light ? CUSTOM_THEME_LIGHT_BG : CUSTOM_THEME_DARK_BG
        var target = light ? CUSTOM_THEME_LIGHT_TARGET : CUSTOM_THEME_DARK_TARGET
        var linkHue = (base.h + CUSTOM_THEME_LINK_OFFSET) % 360
        var primary = light
          ? themeToneForContrast(base.L, base.C, base.h, background, target, 0.16)
          : themeLiftForContrast(base.L, base.C, base.h, background, target)
        var link = light
          ? themeToneForContrast(base.L, base.C, linkHue, background, target, 0.16)
          : themeLiftForContrast(base.L, base.C, linkHue, background, target)
        var primaryBright = light ? themeAdjustTone(primary, 0, 1.06) : themeAdjustTone(primary, 0.03, 1.03)
        var primaryHover = light ? themeAdjustTone(primary, -0.05, 1.02) : themeAdjustTone(primary, 0.045, 1)
        var primaryText = light ? themeAdjustTone(primary, -0.065, 1) : themeAdjustTone(primary, 0.055, 1)
        var surfaces = light
          ? {
              layer1: rgbaFromThemeHex(mixThemeOklab('#f4f6fb', primary, 0.035), 0.55),
              layer2: rgbaFromThemeHex(mixThemeOklab('#fbf7fb', link, 0.04), 0.62),
              sidebar: rgbaFromThemeHex(mixThemeOklab('#eff2f8', primary, 0.05), 0.5),
            }
          : {
              layer1: rgbaFromThemeHex(mixThemeOklab('#11141c', primary, 0.05), 0.55),
              layer2: rgbaFromThemeHex(mixThemeOklab('#1c1825', link, 0.045), 0.62),
              sidebar: rgbaFromThemeHex(mixThemeOklab('#0e1018', primary, 0.04), 0.5),
            }
        modes[mode] = {
          primary: primary,
          link: link,
          primaryBright: primaryBright,
          primaryHover: primaryHover,
          primaryText: primaryText,
          surfaces: surfaces,
          dialogRgb: rgbTripletFromThemeHex(light ? mixThemeOklab('#fff9fb', link, 0.035) : mixThemeOklab('#1d1924', link, 0.04)),
          onAccent: light ? '#ffffff' : '#201217',
          onRose: light ? '#ffffff' : '#201217',
        }
        tokens[mode] = makeThemeAnchorPalette({
          scheme: mode,
          primary: primary,
          primaryHover: primaryHover,
          primaryBright: primaryBright,
          primaryText: primaryText,
          link: link,
        })
        // 文件索引 / Markdown 链接 / 链接图标及 hover、focus 下的虚线下划线都消费 --dsw-alias-link。
        // 自定义档让它跟随用户选中的主色，而不是 +150° 的互补辅色，避免绿色方案里仍出现蓝紫色链接。
        tokens[mode]['--dsw-alias-link'] = primary
      })
      return { preview: preview, tokens: tokens, modes: modes }
    }

    // 0–100（0.1 步进）共 1001 档，按需缓存；拖动时命中缓存，一帧只需写入已算好的变量。
    var customThemeCache = []
    function customThemeForStop(stop) {
      var normalized = normalizeThemeStop(stop)
      var index = Math.round(normalized * 10)
      if (!customThemeCache[index]) customThemeCache[index] = buildCustomTheme(normalized)
      return customThemeCache[index]
    }
    function customThemeSpectrumCss() {
      var stops = []
      for (var i = 0; i <= 40; i++) {
        var at = i * 2.5
        stops.push(themeSpectrumColor(at).toUpperCase() + ' ' + at + '%')
      }
      return 'linear-gradient(90deg,' + stops.join(',') + ')'
    }
    var CUSTOM_THEME_SPECTRUM = customThemeSpectrumCss()
    // 47 个 alias 令牌名与固定预设完全一致；用一份中性示例生成稳定索引，映射到 --wbg-cp-t0…t46。
    var CUSTOM_THEME_TOKEN_NAMES = Object.keys(makeThemeAnchorPalette({
      scheme: 'light',
      primary: '#8a8a8a',
      primaryHover: '#767676',
      primaryBright: '#9a9a9a',
      primaryText: '#666666',
      link: '#7a7a7a',
    }))
    function customThemeTokenRefs() {
      var out = {}
      CUSTOM_THEME_TOKEN_NAMES.forEach(function (name, index) {
        var ref = 'var(--wbg-cp-t' + index + ')'
        out[name] = { light: ref, dark: ref }
      })
      return out
    }
    // <<< 自定义主题配色（全色相光谱）纯色计算 <<<

    // 仅三套固定渐变预设（不含 custom / classic）使用原生的渐变滚动条脚本层。
    // DSH 0.4 把滚动条颜色令牌注册为 <color>，渐变令牌会被拒绝；这里只对这三套预设
    // 额外用 background-image 消费 --wbg-scrollbar。经典档继续用 DSH 原生的单色滚动条，
    // 全色相自定义配色继续走它自己的纯色令牌。
    var PRESET_GRADIENT_SCOPE = 'body:is([data-dshw-palette="azureRose"],[data-dshw-palette="violetTeal"],[data-dshw-palette="amberRose"])'

    var CSS_TEXT =
      '#dsh-wallpaper-bg{position:fixed;top:0;left:0;width:100%;height:100%;z-index:-1;overflow:hidden;pointer-events:none;background-color:#0b1020;background-position:center center;background-size:cover;background-repeat:no-repeat;transition:transform .2s ease;}' +
      // 切换壁纸用「双层交叉淡入淡出」：新壁纸先离屏解码 / 起播，再与旧壁纸叠化，避免中途空窗闪黑
      // 视频层内是 <video object-fit:cover>（由合成器缩放，避免 canvas 每帧重绘在 4K 下拖慢帧率）
      // 关键：近黑底色 #0b1020 挂在**容器**上，不能挂在图层上——图层带不透明底色时，
      // 只要它自己的内容还没画出来（视频首帧尤其慢），叠化期间露出的就是这块近黑，
      // 「两个视频之间切换」最明显。底色留在容器上，图层全透明，旧壁纸就能一直透在下面。
      '#dsh-wallpaper-bg>.wbg-layer{position:absolute;top:0;left:0;width:100%;height:100%;opacity:0;transition:opacity .42s ease;background-position:center center;background-size:cover;background-repeat:no-repeat;}' +
      '#dsh-wallpaper-bg>.wbg-layer>video{position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;display:block;}' +
      '#dsh-wallpaper-overlay{position:fixed;top:0;left:0;width:100%;height:100%;z-index:-1;pointer-events:none;background:rgba(0,0,0,0.4);transition:background .2s ease;}' +
      // 壁纸设置页是双栏：左栏「来源页签 + 操作行 / 筛选 + 壁纸网格」，右栏一条常驻的「外观」侧栏。
      // 断点用容器查询而不是视口——设置弹窗多宽由宿主决定，查视口会在窄弹窗里误判成宽屏。
      // container-type 只放 inline-size：只参与横向测算，不裁高度，也不会把面板变成滚动容器。
      // 基准字号钉在面板上：不管宿主怎么改弹窗宽度 / 继承什么字号，插件里的字都不跟着变。
      // text-size-adjust 也钉住——移动端 / 触屏设备上浏览器会「自动放大」窄容器里的文字，那正是
      // 「同一页在两种宽度下字突然变大」的来源之一。
      '.wbg-panel{padding:4px 2px 24px;container-type:inline-size;font-size:13px;-webkit-text-size-adjust:100%;text-size-adjust:100%;}' +
      // 布局：左网格 + 一条可拖拽的「折叠线」+ 右侧栏。用 flex 而不是 grid —— 侧栏宽度由折叠线直接给，
      // 拖拽时只改一个变量，主栏自动吃掉剩下的宽度。
      '.wbg-cols{display:flex;align-items:flex-start;gap:0;}' +
      '.wbg-main{display:flex;flex-direction:column;gap:14px;min-width:0;flex:1 1 auto;}' +
      // 折叠线：11px 的拖拽带，中间一条 1px 竖线；hover / 拖动时变主题色并加粗
      '.wbg-split{flex:0 0 11px;align-self:stretch;position:relative;background:none;border:0;padding:0;cursor:col-resize;touch-action:none;}' +
      '.wbg-split::before{content:"";position:absolute;top:8px;bottom:8px;left:5px;width:1px;border-radius:1px;background:var(--dsw-alias-border-l1);transition:background .15s ease,transform .15s ease;}' +
      // 中间那颗小把手：让「这条线能拖」看得出来，不用靠 hover 才发现
      '.wbg-split::after{content:"";position:absolute;top:50%;left:3px;width:5px;height:26px;margin-top:-13px;border-radius:3px;background:var(--dsw-alias-border-l1);opacity:.75;transition:opacity .15s ease,background .15s ease;}' +
      '.wbg-split:hover::after,.wbg-split[data-dragging="1"]::after{background:var(--wbg-azure);opacity:1;}' +
      '.wbg-split:hover::before,.wbg-split[data-dragging="1"]::before{background:var(--wbg-azure);transform:scaleX(2);}' +
      '.wbg-split:focus-visible{outline:2px solid var(--wbg-rose);outline-offset:-3px;border-radius:6px;}' +
      '.wbg-panel[data-side="closed"] .wbg-split{cursor:pointer;}' +
      // 侧栏：外层只管宽度与裁剪，卡片在内层（卡片宽度固定，文字不会因为折叠而重新折行）。
      // 折叠时整个外层直接不参与布局，弹窗同步收窄同样多的宽度 —— 主栏（网格）位置一点不动。
      '.wbg-side{flex:0 0 var(--wbg-side-w,300px);min-width:0;overflow:hidden;}' +
      // 卡片表面：半透明 layer-2 + 1px 描边，与筛选项同一套
      '.wbg-side-in{display:flex;flex-direction:column;gap:14px;box-sizing:border-box;width:var(--wbg-side-w,300px);padding:14px 14px 16px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-2);}' +
      '.wbg-side-head{display:flex;align-items:center;justify-content:space-between;gap:8px;}' +
      // 设置列表用细分割线：三行开关各自收一条底边，底部按钮区收一条顶边，不靠留白硬猜分组
      '.wbg-side-in>.wbg-setting-row{padding-bottom:14px;border-bottom:1px solid var(--dsw-alias-border-l2);}' +
      '.wbg-side-in>.wbg-actions{margin-top:2px;padding-top:14px;border-top:1px solid var(--dsw-alias-border-l2);}' +
      // 窄面板（<720px）：上下堆叠，折叠线隐藏，侧栏整宽。设置弹窗里的侧栏刻意不 sticky：它比弹窗滚动区还高，
      // 一旦吸顶，底部的「恢复默认 / 检查更新」会被卡在视口外永远滚不到（独立页面的吸顶规则见 .wbg-page 那段）。
      '@container (max-width:719px){.wbg-cols{flex-direction:column;align-items:stretch;gap:16px;}.wbg-split{display:none;}.wbg-side{flex:0 0 auto;width:100%;}.wbg-side-in{width:100%;}}' +
      // 收起态：侧栏不参与布局（折叠线仍留在最右侧，点一下就能展开）
      '.wbg-panel[data-side="closed"] .wbg-side{display:none;}' +
      // 蓝粉配色变量挂在 body 上：设置面板、原生开关、队列取同一组值，网页端与桌面端表现一致。
      // 亮色 = 蔚蓝主色 + 玫粉高亮，深色 = 提亮后的同色相；--wbg-on-* 是对应底色上的可读文字色。
      // 三套固定预设继续使用原来的色带 / 渐变反馈；只有全色相自定义配色会在后面覆盖为单一纯色。
      'body{--wbg-azure:#2f5ce0;--wbg-rose:#c2255c;--wbg-on-accent:#ffffff;--wbg-on-rose:#ffffff;' +
        '--wbg-brand-1:#2f5ce0;--wbg-brand-2:#674bdd;--wbg-brand-3:#8b3cca;--wbg-brand-4:#a62eab;--wbg-brand-5:#b82585;--wbg-brand-6:#c2255c;--wbg-scrollbar:linear-gradient(180deg,var(--wbg-azure) 0%,var(--wbg-rose) 50%,var(--wbg-azure) 100%);--wbg-ramp-90:linear-gradient(90deg,var(--wbg-brand-1) 0%,var(--wbg-brand-2) 16%,var(--wbg-brand-3) 38%,var(--wbg-brand-4) 60%,var(--wbg-brand-5) 81%,var(--wbg-brand-6) 100%);--wbg-ramp-135:linear-gradient(135deg,var(--wbg-brand-1) 0%,var(--wbg-brand-2) 16%,var(--wbg-brand-3) 38%,var(--wbg-brand-4) 60%,var(--wbg-brand-5) 81%,var(--wbg-brand-6) 100%);--wbg-dialog-surface:rgba(255,249,253,var(--wbg-dialog-alpha));--wbg-dialog-solid:rgba(255,249,253,0.97);}' +
      'body[data-ds-dark-theme]{--wbg-azure:#7fa8ff;--wbg-rose:#ff8fbf;--wbg-on-accent:#151021;--wbg-on-rose:#2a1420;' +
        '--wbg-brand-1:#7fa8ff;--wbg-brand-2:#a0a1ff;--wbg-brand-3:#be99fe;--wbg-brand-4:#d993ef;--wbg-brand-5:#ef8fd9;--wbg-brand-6:#ff8fbf;--wbg-dialog-surface:rgba(30,22,38,var(--wbg-dialog-alpha));--wbg-dialog-solid:rgba(30,22,38,0.97);}' +
      // 经典配色：两色都退回 DSH 品牌主色，渐变自然变成纯色。色带 6 个点也要一起退回，
      // 否则 logo / 强调色里还会留一段彩虹。这条必须排在深色规则之后（同优先级取后者）。
      'body[data-dshw-palette="classic"]{--wbg-azure:var(--dsw-alias-brand-primary);--wbg-rose:var(--dsw-alias-brand-primary);--wbg-on-accent:var(--dsw-alias-label-primary-inverted);--wbg-on-rose:var(--dsw-alias-label-primary-inverted);' +
        '--wbg-brand-1:var(--dsw-alias-brand-primary);--wbg-brand-2:var(--dsw-alias-brand-primary);--wbg-brand-3:var(--dsw-alias-brand-primary);--wbg-brand-4:var(--dsw-alias-brand-primary);--wbg-brand-5:var(--dsw-alias-brand-primary);--wbg-brand-6:var(--dsw-alias-brand-primary);}' +
      // 紫青：整条色带（logo / 滚动条 / 强调色）一起换成暮紫→青绿；深色档提亮成薰衣草→薄荷。
      // 与 classic 同权重，必须排在深色 body 规则之后；深色版本再单独压一层。
      'body[data-dshw-palette="violetTeal"]{--wbg-azure:#5b4bd6;--wbg-rose:#0f766e;--wbg-on-accent:#ffffff;--wbg-on-rose:#ffffff;' +
        '--wbg-brand-1:#5b4bd6;--wbg-brand-2:#275dcf;--wbg-brand-3:#006cbc;--wbg-brand-4:#0075a1;--wbg-brand-5:#007885;--wbg-brand-6:#0f766e;--wbg-dialog-surface:rgba(250,248,255,var(--wbg-dialog-alpha));--wbg-dialog-solid:rgba(250,248,255,0.97);}' +
      'body[data-dshw-palette="violetTeal"][data-ds-dark-theme]{--wbg-azure:#b3a6ff;--wbg-rose:#5eead4;--wbg-on-accent:#14101f;--wbg-on-rose:#062a26;' +
        '--wbg-brand-1:#b3a6ff;--wbg-brand-2:#96b6ff;--wbg-brand-3:#73c7ff;--wbg-brand-4:#4fd6ff;--wbg-brand-5:#41e2ef;--wbg-brand-6:#5eead4;--wbg-dialog-surface:rgba(24,20,34,var(--wbg-dialog-alpha));--wbg-dialog-solid:rgba(24,20,34,0.97);}' +
      // 琥珀：落日色带（金→琥珀→橙→红→玫）。滚动条单独覆盖 --wbg-scrollbar，让金黄真正出现在滑块上；
      // 浅色档的 --wbg-azure 仍用深琥珀（#b45309），保证 chip 边框 / 输入框焦点环有 ≥5:1 的可见度。
      'body[data-dshw-palette="amberRose"]{--wbg-azure:#b45309;--wbg-rose:#9d174d;--wbg-on-accent:#ffffff;--wbg-on-rose:#ffffff;' +
        '--wbg-brand-1:#e6a800;--wbg-brand-2:#cf7f00;--wbg-brand-3:#c2410c;--wbg-brand-4:#b91c1c;--wbg-brand-5:#a3164a;--wbg-brand-6:#8e0f4a;--wbg-scrollbar:linear-gradient(180deg,#e6a800 0%,#9d174d 50%,#e6a800 100%);--wbg-dialog-surface:rgba(255,251,245,var(--wbg-dialog-alpha));--wbg-dialog-solid:rgba(255,251,245,0.97);}' +
      'body[data-dshw-palette="amberRose"][data-ds-dark-theme]{--wbg-azure:#fbbf24;--wbg-rose:#fda4af;--wbg-on-accent:#201400;--wbg-on-rose:#3b0a1e;' +
        '--wbg-brand-1:#fbbf24;--wbg-brand-2:#ffb341;--wbg-brand-3:#ffaa61;--wbg-brand-4:#ffa57e;--wbg-brand-5:#ffa399;--wbg-brand-6:#fda4af;--wbg-scrollbar:linear-gradient(180deg,#fbbf24 0%,#fda4af 50%,#fbbf24 100%);--wbg-dialog-surface:rgba(24,18,12,var(--wbg-dialog-alpha));--wbg-dialog-solid:rgba(24,18,12,0.97);}' +
      // 自定义配色（全色相光谱）：所有固定令牌只指向稳定的 --wbg-cp-* 变量；拖动滑块时只更新这些变量的值，
      // 不重建主题覆盖层。每一档的主色与互补辅色、半透明表面和弹窗底色都来自同一组变量；下面再把它
      // 对 logo / 激活控件 / 数值滑杆 / 滚动条的反馈覆盖为单一纯色（固定预设仍走上面的渐变）。
      // 链接 / 图标 / 焦点环令牌再用 !important 兜底：其他主题插件可能在 body 或 [data-presented-file]
      // 以普通优先级重写 --dsw-alias-link / state-business-primary；自定义档必须仍跟随所选主色。
      'body[data-dshw-palette="custom"]{--wbg-azure:var(--wbg-cp-azure);--wbg-rose:var(--wbg-cp-rose);--wbg-on-accent:var(--wbg-cp-on-accent);--wbg-on-rose:var(--wbg-cp-on-rose);' +
        '--wbg-dialog-surface:rgba(var(--wbg-cp-dialog-rgb),var(--wbg-dialog-alpha));--wbg-dialog-solid:rgba(var(--wbg-cp-dialog-rgb),0.97);' +
        '--dsw-alias-link:var(--wbg-azure)!important;--dsw-alias-state-business-primary:var(--wbg-azure)!important;}' +
      'body[data-dshw-palette="custom"] [data-presented-file]{--dsw-alias-link:var(--wbg-azure)!important;}' +
      // 通用设置 → 外观 之后的「主题配色」行：沿用 DSH 外观卡片的排版（标题 + 方块），
      // 这样它看起来就是外观设置的一部分，而不是壁纸插件的私有开关。
      '.wbg-theme-row{display:flex;flex-direction:column;gap:8px;padding:16px 0;border-bottom:.5px solid var(--dsw-alias-border-l2);}' +
      '.wbg-theme-title{color:var(--dsw-alias-label-primary);font-size:14px;font-weight:400;line-height:22px;}' +
      // 自定义配色块：左边全色相光谱滑杆，右边是当前颜色预览（色点 + HEX）；窄容器时预览自动折到下一行。
      // 轨道、拇指与色点共用同一份纯光谱色（明度、彩度随色相变化）；应用令牌按明暗背景校准对比度。
      '.wbg-theme-custom{display:flex;flex-direction:column;gap:9px;box-sizing:border-box;padding:12px 14px;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-xl,12px);background:var(--dsw-alias-bg-layer-2);}' +
      '.wbg-theme-custom-head{display:flex;align-items:center;justify-content:space-between;gap:12px;}' +
      '.wbg-theme-custom-title{font-size:13px;font-weight:500;line-height:20px;color:var(--dsw-alias-label-primary);}' +
      '.wbg-theme-custom-state{font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary);white-space:nowrap;}' +
      '.wbg-theme-custom-body{display:flex;align-items:center;gap:14px;flex-wrap:wrap;}' +
      '.wbg-theme-custom-slider{display:flex;flex-direction:column;gap:2px;flex:1 1 210px;min-width:0;}' +
      '.wbg-theme-spectrum{display:block;box-sizing:border-box;width:100%;height:24px;margin:0;padding:0;border:0;background:transparent;-webkit-appearance:none;appearance:none;cursor:pointer;--wbg-theme-spectrum:' + CUSTOM_THEME_SPECTRUM + ';}' +
      '.wbg-theme-spectrum::-webkit-slider-runnable-track{height:10px;border-radius:999px;background:var(--wbg-theme-spectrum);box-shadow:inset 0 0 0 1px rgba(0,0,0,.18);}' +
      '.wbg-theme-spectrum::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:22px;height:22px;margin-top:-6px;border-radius:50%;border:2px solid #fff;background:var(--wbg-theme-thumb,var(--wbg-azure));box-shadow:0 0 0 1px rgba(0,0,0,.28),0 2px 5px rgba(0,0,0,.3);transition:transform .1s ease,box-shadow .12s ease;}' +
      '.wbg-theme-spectrum:hover::-webkit-slider-thumb{transform:scale(1.07);box-shadow:0 0 0 4px color-mix(in srgb,var(--wbg-theme-thumb,var(--wbg-azure)) 24%,transparent),0 0 0 1px rgba(0,0,0,.28),0 2px 5px rgba(0,0,0,.3);}' +
      '.wbg-theme-spectrum:focus-visible{outline:2px solid var(--wbg-azure);outline-offset:3px;border-radius:999px;}' +
      '.wbg-theme-spectrum::-moz-range-track{height:10px;border-radius:999px;background:var(--wbg-theme-spectrum);box-shadow:inset 0 0 0 1px rgba(0,0,0,.18);}' +
      '.wbg-theme-spectrum::-moz-range-progress{background:transparent;}' +
      '.wbg-theme-spectrum::-moz-range-thumb{width:22px;height:22px;border-radius:50%;border:2px solid #fff;background:var(--wbg-theme-thumb,var(--wbg-azure));box-shadow:0 0 0 1px rgba(0,0,0,.28),0 2px 5px rgba(0,0,0,.3);}' +
      '.wbg-theme-ends{display:flex;justify-content:space-between;padding:0 2px;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary);}' +
      '.wbg-theme-preview{display:inline-flex;align-items:center;gap:7px;flex:none;padding:4px 9px 4px 4px;border:1px solid var(--dsw-alias-border-l2);border-radius:999px;background:var(--dsw-alias-bg-layer-1);}' +
      '.wbg-theme-preview-dot{display:block;flex:none;width:24px;height:24px;border-radius:50%;border:1px solid rgba(0,0,0,.16);box-shadow:inset 0 0 0 1px rgba(255,255,255,.28);}' +
      '.wbg-theme-preview-code{font-size:12px;font-weight:500;line-height:20px;letter-spacing:.01em;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums;}' +
      '@media (prefers-reduced-motion:reduce){.wbg-theme-spectrum::-webkit-slider-thumb{transition:none;}.wbg-theme-spectrum:hover::-webkit-slider-thumb{transform:none;}}' +
      // 四块配色用 grid 而不是 flex：同一行的卡片宽高、内容基线由网格统一，不会被单个按钮的内容/继承样式顶歪
      '.wbg-theme-cubes{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));align-items:stretch;gap:8px;}' +
      '.wbg-theme-cube{box-sizing:border-box;border:.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-xl,12px);font:inherit;color:var(--dsw-alias-label-primary);cursor:pointer;background:0 0;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:6px;min-height:96px;height:100%;padding:14px 8px;font-size:14px;line-height:22px;}' +
      '.wbg-theme-cube:hover{background:var(--dsw-alias-interactive-bg-hover);}' +
      '.wbg-theme-cube.wbg-theme-cube-selected{background:var(--dsw-alias-bg-module-platform);border-color:var(--wbg-azure);}' +
      'body[data-dshw-palette="classic"] .wbg-theme-cube.wbg-theme-cube-selected{border-color:var(--dsw-static-neutral-bluish-400);}' +
      '.wbg-theme-swatch{display:block;flex:none;width:28px;height:28px;border-radius:9px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.06);}' +
      '.wbg-theme-swatch-azure{background:linear-gradient(135deg,#2f5ce0,#c2255c);}' +
      '.wbg-theme-swatch-violet{background:linear-gradient(135deg,#5b4bd6,#0f766e);}' +
      '.wbg-theme-swatch-amber{background:linear-gradient(135deg,#e6a800,#9d174d);}' +
      '.wbg-theme-swatch-classic{background:linear-gradient(135deg,var(--dsw-alias-brand-primary),var(--dsw-alias-bg-layer-2));}' +
      // 侧栏 logo：三套固定预设继续用原来的六段色带；HARNESS 徽标保持原来的反色底，
      // 只给 path 上渐变（徽标是 rect，HARNESS 字母是 inverted 填充，都不受影响）。
      '.wbg-brand-grad-mark path[fill="currentColor"]{fill:url(#wbg-brand-grad-mark);}' +
      '.wbg-brand-grad-name path[fill="currentColor"]{fill:url(#wbg-brand-grad-name);}' +
      '.wbg-brand-stop-1{stop-color:var(--wbg-brand-1);}' +
      '.wbg-brand-stop-2{stop-color:var(--wbg-brand-2);}' +
      '.wbg-brand-stop-3{stop-color:var(--wbg-brand-3);}' +
      '.wbg-brand-stop-4{stop-color:var(--wbg-brand-4);}' +
      '.wbg-brand-stop-5{stop-color:var(--wbg-brand-5);}' +
      '.wbg-brand-stop-6{stop-color:var(--wbg-brand-6);}' +
      // 仅「全色相自定义配色」覆盖为单一主色；固定预设的渐变规则完全保留。
      'body[data-dshw-palette="custom"] span[class*="brandMark"] svg path[fill="currentColor"],body[data-dshw-palette="custom"] span[class*="brandName"] svg path[fill="currentColor"]{fill:var(--wbg-azure);}' +
      // 滚动条：三套固定预设保留原来的 200% 高纵向渐变 + hover 上滑反馈。DSH 0.4 把 --dsh-scrollbar-thumb 注册为 <color>，
      // 所以这里直接用 background-image 消费 --wbg-scrollbar，确保渐变在原生滚动条规则下也能画出来；
      // 作用域只命中 azureRose / violetTeal / amberRose：经典档用 DSH 原生单色滚动条，自定义配色用纯色令牌。
      'html:has(' + PRESET_GRADIENT_SCOPE + ') ::-webkit-scrollbar-thumb,html:has(' + PRESET_GRADIENT_SCOPE + ')::-webkit-scrollbar-thumb,' + PRESET_GRADIENT_SCOPE + ' ::-webkit-scrollbar-thumb{background-image:var(--wbg-scrollbar)!important;background-color:transparent!important;background-size:100% 200%!important;background-position:0 0!important;background-repeat:no-repeat!important;transition:background-position .26s cubic-bezier(.33,0,.2,1);}' +
      'html:has(' + PRESET_GRADIENT_SCOPE + ') ::-webkit-scrollbar-thumb:hover,html:has(' + PRESET_GRADIENT_SCOPE + ')::-webkit-scrollbar-thumb:hover,' + PRESET_GRADIENT_SCOPE + ' ::-webkit-scrollbar-thumb:hover{background-image:var(--wbg-scrollbar)!important;background-position:0 100%!important;}' +
      '@media (prefers-reduced-motion:reduce){html:has(' + PRESET_GRADIENT_SCOPE + ') ::-webkit-scrollbar-thumb,html:has(' + PRESET_GRADIENT_SCOPE + ')::-webkit-scrollbar-thumb,' + PRESET_GRADIENT_SCOPE + ' ::-webkit-scrollbar-thumb{transition:none;}}' +
      '.wbg-seg{display:flex;gap:8px;}' +
      '.wbg-seg-btn{flex:1;padding:8px 12px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);border-radius:8px;cursor:pointer;font-size:13px;}' +
      '.wbg-seg-btn.wbg-active{background:var(--wbg-ramp-135);color:var(--wbg-on-accent);border-color:transparent;}' +
      // 工具栏：三个来源页签继续平分，右端是「外观侧栏」开关（方形图标按钮，不抢页签的视觉权重）
      '.wbg-toolbar{display:flex;align-items:stretch;gap:8px;}' +
      '.wbg-toolbar .wbg-seg{flex:1 1 auto;min-width:0;}' +
      '.wbg-icon-btn{flex:none;width:38px;display:inline-flex;align-items:center;justify-content:center;padding:0;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);border-radius:8px;cursor:pointer;}' +
      '.wbg-icon-btn:hover{border-color:var(--wbg-azure);color:var(--dsw-alias-label-primary);}' +
      '.wbg-icon-btn.wbg-active{background:var(--wbg-ramp-135);color:var(--wbg-on-accent);border-color:transparent;}' +
      // 全色相自定义配色例外：激活反馈覆盖为单一主色；上面的渐变仍供三套固定预设使用。
      'body[data-dshw-palette="custom"] .wbg-seg-btn.wbg-active,body[data-dshw-palette="custom"] .wbg-icon-btn.wbg-active{background:var(--wbg-azure);}' +
      '.wbg-icon-btn svg{width:16px;height:16px;display:block;}' +
      '.wbg-icon-btn:focus-visible,.wbg-link-btn:focus-visible{outline:2px solid var(--wbg-rose);outline-offset:2px;}' +
      '.wbg-link-btn{padding:0;border:0;background:none;color:var(--dsw-alias-label-secondary);font-size:12px;cursor:pointer;}' +
      '.wbg-link-btn:hover{color:var(--dsw-alias-label-primary);}' +
      // 卡片按「最小 116px + 等分剩余」排：列数随栏宽增减（收起 4 列；展开 3–4 列），卡片只在 127–147px
      // 这个很窄的区间里变——原来写死 repeat(4,1fr)，主栏一窄四张卡片就整体缩水一成多。
      '.wbg-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(116px,1fr));gap:10px;}' +
      '.wbg-tile{position:relative;aspect-ratio:16/10;border-radius:10px;overflow:hidden;border:2px solid var(--dsw-alias-border-l1);cursor:pointer;background:var(--dsw-alias-bg-layer-2);}' +
      '.wbg-tile img{width:100%;height:100%;object-fit:cover;display:block;}' +
      '.wbg-tile.wbg-selected{border-color:var(--wbg-azure);}' +
      '.wbg-tile-ph{width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:20px;color:var(--dsw-alias-label-secondary);}' +
      // 内置壁纸：本地缩略图加载前先显示首字 + 微光骨架，图片到达后淡入（不再是一块空白卡片）
      '.wbg-tile-ph.wbg-ph-abs{position:absolute;inset:0;background:linear-gradient(100deg,var(--dsw-alias-bg-skeleton) 0%,transparent 45%,var(--dsw-alias-bg-skeleton) 70%);background-size:200% 100%;animation:wbg-shimmer 1.4s linear infinite;}' +
      '@keyframes wbg-shimmer{0%{background-position:100% 0;}100%{background-position:-100% 0;}}' +
      '@media (prefers-reduced-motion: reduce){.wbg-tile-ph.wbg-ph-abs{animation:none;}}' +
      '.wbg-tile img.wbg-fade-img{position:absolute;inset:0;opacity:0;transition:opacity .18s ease;}' +
      '.wbg-tile img.wbg-img-ready{opacity:1;}' +
      '.wbg-tile img.wbg-img-failed{display:none;}' +
      '.wbg-tile-name{position:absolute;left:0;right:0;bottom:0;padding:16px 6px 4px;font-size:11px;color:#fff;background:linear-gradient(transparent,rgba(0,0,0,.72));white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
      '.wbg-tile-badge{position:absolute;top:6px;right:6px;padding:2px 6px;border-radius:6px;font-size:10px;color:#fff;background:rgba(0,0,0,.55);}' +
      '.wbg-tile-badge2{position:absolute;top:6px;left:6px;padding:2px 6px;border-radius:6px;font-size:10px;color:#fff;background:rgba(224,64,64,.85);}' +
      '.wbg-tile-del{position:absolute;top:4px;left:4px;width:20px;height:20px;line-height:16px;border:none;border-radius:6px;background:rgba(0,0,0,.6);color:#fff;font-size:14px;cursor:pointer;}' +
      '.wbg-row{display:flex;align-items:center;gap:12px;}' +
      '.wbg-row label{width:88px;font-size:13px;color:var(--dsw-alias-label-secondary);flex:none;}' +
      // 数值滑杆：固定预设保留原来的「蔚蓝→玫粉」已填充渐变与白底玫粉描边拇指；
      // 全色相自定义配色在下方覆盖成单一主色填充 / 滑块（仍是独立的 --wbg-range-p 实心层）。
      // 输入控件叠在填充层上方并保留原生拖动 / 键盘交互。
      '.wbg-range{position:relative;flex:1;min-width:0;height:20px;}' +
      '.wbg-range::before{content:"";position:absolute;left:0;right:0;top:7px;height:6px;border-radius:999px;background:var(--dsw-alias-bg-overlay);pointer-events:none;}' +
      '.wbg-range-fill{position:absolute;left:0;top:7px;z-index:1;height:6px;width:var(--wbg-range-p,50%);border-radius:999px;background:linear-gradient(90deg,var(--wbg-azure),var(--wbg-rose));pointer-events:none;}' +
      '.wbg-row input[type=range]{position:relative;z-index:2;display:block;width:100%;height:20px;margin:0;padding:0;background:transparent;-webkit-appearance:none;appearance:none;cursor:pointer;}' +
      '.wbg-row input[type=range]::-webkit-slider-runnable-track{height:6px;border-radius:999px;background:transparent;}' +
      '.wbg-row input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:16px;height:16px;margin-top:-5px;border-radius:50%;border:2px solid var(--wbg-rose);background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.28);transition:box-shadow .15s ease;}' +
      '.wbg-row input[type=range]:hover::-webkit-slider-thumb{box-shadow:0 0 0 4px color-mix(in srgb,var(--wbg-rose) 18%,transparent),0 1px 3px rgba(0,0,0,.28);}' +
      '.wbg-row input[type=range]:focus-visible{outline:2px solid var(--wbg-rose);outline-offset:3px;border-radius:999px;}' +
      '.wbg-row input[type=range]::-moz-range-track{height:6px;border-radius:999px;background:transparent;}' +
      '.wbg-row input[type=range]::-moz-range-progress{height:6px;border-radius:999px;background:transparent;}' +
      '.wbg-row input[type=range]::-moz-range-thumb{width:16px;height:16px;border-radius:50%;border:2px solid var(--wbg-rose);background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.28);}' +
      // 全色相自定义配色例外：滑杆填充与拇指统一单一主色；固定预设继续使用上面的渐变。
      'body[data-dshw-palette="custom"] .wbg-range-fill{background:var(--wbg-azure);}' +
      'body[data-dshw-palette="custom"] .wbg-row input[type=range]::-webkit-slider-thumb{border-color:#fff;background:var(--wbg-azure);}' +
      'body[data-dshw-palette="custom"] .wbg-row input[type=range]:hover::-webkit-slider-thumb{box-shadow:0 0 0 4px color-mix(in srgb,var(--wbg-azure) 22%,transparent),0 1px 3px rgba(0,0,0,.28);}' +
      'body[data-dshw-palette="custom"] .wbg-row input[type=range]:focus-visible{outline-color:var(--wbg-azure);}' +
      'body[data-dshw-palette="custom"] .wbg-row input[type=range]::-moz-range-thumb{border-color:#fff;background:var(--wbg-azure);}' +
      '.wbg-val{width:52px;text-align:right;font-size:12px;color:var(--dsw-alias-label-secondary);}' +
      // 侧栏 300px 宽时，「88px 标签 + 轨道 + 52px 数值」会把轨道挤到 120px，改成一上一下。
      // 选择器比 .wbg-row label 多一级，不依赖两条规则谁先谁后。
      '.wbg-row-stacked{flex-direction:column;align-items:stretch;gap:6px;}' +
      '.wbg-row-stacked .wbg-row-head{display:flex;align-items:baseline;justify-content:space-between;gap:10px;}' +
      '.wbg-row.wbg-row-stacked label{width:auto;flex:1 1 auto;min-width:0;}' +
      '.wbg-row-stacked .wbg-val{width:auto;flex:none;font-variant-numeric:tabular-nums;}' +
      '.wbg-actions{display:flex;gap:8px;align-items:center;flex-wrap:wrap;}' +
      '.wbg-filters{display:flex;flex-direction:column;gap:8px;padding:10px 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-layer-2);}' +
      '.wbg-filter-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;}' +
      '.wbg-filter-label{flex:none;width:34px;font-size:12px;color:var(--dsw-alias-label-secondary);}' +
      '.wbg-chip{padding:4px 10px;border:1px solid var(--dsw-alias-border-l1);background:transparent;color:var(--dsw-alias-label-secondary);border-radius:999px;cursor:pointer;font-size:12px;}' +
      '.wbg-chip:hover{border-color:var(--wbg-azure);color:var(--dsw-alias-label-primary);}' +
      '.wbg-chip.wbg-active{background:var(--wbg-rose);color:var(--wbg-on-rose);border-color:transparent;}' +
      '.wbg-filter-count{margin-left:auto;font-size:12px;color:var(--dsw-alias-label-secondary);}' +
      '.wbg-btn{padding:8px 14px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);border-radius:8px;cursor:pointer;font-size:13px;}' +
      '.wbg-btn:hover{border-color:var(--wbg-azure);}' +
      '.wbg-btn:disabled{opacity:.55;cursor:default;}' +
      // 外观卡片底部的全宽按钮式链接（Star / 提交建议）：整行、14px 小图标、比普通按钮轻一档
      '.wbg-star-btn{display:flex;align-items:center;justify-content:center;gap:6px;box-sizing:border-box;width:100%;padding:8px 10px;font-size:12px;line-height:1.5;text-align:center;text-decoration:none;color:var(--dsw-alias-label-secondary);}' +
      '.wbg-star-btn:hover{color:var(--dsw-alias-label-primary);border-color:var(--wbg-azure);}' +
      '.wbg-star-btn:focus-visible{outline:2px solid var(--wbg-rose);outline-offset:2px;}' +
      '.wbg-star-btn svg{flex:none;width:14px;height:14px;display:block;}' +
      '.wbg-upload{cursor:pointer;}' +
      '.wbg-input{flex:1;min-width:160px;padding:7px 10px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);border-radius:8px;font-size:12px;}' +
      '.wbg-input:focus,.wbg-sync select:focus{border-color:var(--wbg-azure);outline:none;box-shadow:0 0 0 2px color-mix(in srgb,var(--wbg-azure) 22%,transparent);}' +
      '.wbg-switch{display:inline-flex;align-items:center;gap:6px;cursor:pointer;font-size:13px;color:var(--dsw-alias-label-primary);}' +
      '.wbg-switch input{accent-color:var(--wbg-rose);}' +
      // 胶囊开关（原生背景行、标题区快捷开关行共用）：DSH 主题令牌 + 完整胶囊圆角（corner-shape 是渐进增强，老内核忽略）。
      // 三套固定预设开启态继续用原来的渐变轨道与白拇指（淡色阴影保证可见）。
      // 全色相自定义配色例外：开启态用单一主色 --wbg-azure，拇指改用 --wbg-on-accent 保证对比度。
      // 注意：不能依赖不存在的 --dsw-alias-switch-thumb；关闭态始终用内置静态白色兜底。
      '.wbg-toggle{position:relative;display:inline-flex;align-items:center;width:44px;height:24px;flex:none;padding:0;border:0;border-radius:999px;corner-shape:round;background:var(--dsw-alias-state-idle-primary);cursor:pointer;transition:background .18s ease;}' +
      '.wbg-toggle[aria-checked="true"]{background:var(--wbg-ramp-90);}' +
      '.wbg-toggle:focus-visible{outline:2px solid var(--wbg-rose);outline-offset:3px;}' +
      '.wbg-toggle-thumb{position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;corner-shape:round;background:var(--dsw-static-neutral-00,#fff);box-shadow:0 1px 2px rgba(0,0,0,.2);transition:transform .18s ease,background .18s ease;}' +
      '.wbg-toggle[aria-checked="true"] .wbg-toggle-thumb{transform:translateX(20px);}' +
      'body[data-ds-dark-theme] .wbg-toggle[aria-checked="true"] .wbg-toggle-thumb{background:#fff;box-shadow:0 1px 3px rgba(10,16,32,.35);}' +
      'body[data-dshw-palette="custom"] .wbg-toggle[aria-checked="true"]{background:var(--wbg-azure);}' +
      'body[data-dshw-palette="custom"] .wbg-toggle[aria-checked="true"] .wbg-toggle-thumb,body[data-dshw-palette="custom"][data-ds-dark-theme] .wbg-toggle[aria-checked="true"] .wbg-toggle-thumb{background:var(--wbg-on-accent);box-shadow:0 1px 3px rgba(10,16,32,.2);}' +
      '@media (prefers-reduced-motion:reduce){.wbg-toggle,.wbg-toggle-thumb{transition:none;}}' +
      // 设置面板「外观」组：小标题 + 原生背景行（标题 / 说明在左，胶囊开关在右）
      '.wbg-group-title{font-size:12px;font-weight:600;color:var(--dsw-alias-label-secondary);letter-spacing:.02em;}' +
      '.wbg-setting-row{display:flex;align-items:flex-start;justify-content:space-between;gap:14px;}' +
      '.wbg-setting-text{display:flex;flex-direction:column;gap:4px;min-width:0;}' +
      '.wbg-setting-title{font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary);}' +
      '.wbg-setting-text .wbg-hint{line-height:1.5;}' +
      // 原生背景开启时雾层 / 遮罩是空操作：滑杆置灰并禁用，避免「拖了没反应」的误解
      '.wbg-row[data-disabled="true"] label,.wbg-row[data-disabled="true"] .wbg-val{opacity:.45;}' +
      '.wbg-row[data-disabled="true"] input[type=range]{opacity:.4;cursor:default;}' +
      '.wbg-row[data-disabled="true"] .wbg-range::before,.wbg-row[data-disabled="true"] .wbg-range-fill{opacity:.4;}' +
      // 原生背景模式下的表面：全局令牌转透明后，只给输入框座位与弹窗补回半透明底色，保证细字可读
      'body[data-dshw-native-bg="true"] [data-composer-seat],body[data-dshw-native-bg="true"] [role="dialog"],body[data-dshw-native-bg="true"] [role="alertdialog"]{--dsw-alias-bg-base:transparent;--dsw-alias-bg-layer-1:rgba(255,255,255,0.55);--dsw-alias-bg-layer-2:rgba(255,255,255,0.62);--dsw-specific-sidebar-fill:rgba(255,255,255,0.5);}' +
      'body[data-dshw-native-bg="true"][data-ds-dark-theme] [data-composer-seat],body[data-dshw-native-bg="true"][data-ds-dark-theme] [role="dialog"],body[data-dshw-native-bg="true"][data-ds-dark-theme] [role="alertdialog"]{--dsw-alias-bg-layer-1:rgba(16,20,28,0.55);--dsw-alias-bg-layer-2:rgba(22,27,36,0.62);--dsw-specific-sidebar-fill:rgba(10,13,19,0.5);}' +
      // 设置弹窗对比度：只命中包含壁纸面板的设置弹窗，其他 dialog / 菜单 / 第三方插件表面保持原样。
      // 0.86 是「没有亮度图 / 极端壁纸」时的保底 alpha；有亮度图时由 applyDialogTone() 按弹窗
      // 下方壁纸的亮度把 --wbg-dialog-alpha 往下调（0.82–0.90），在可读的前提下尽量保留透感。
      // [data-wbg-settings] 是不支持 :has() 的浏览器（以及面板挂载时）的回退；两条规则不要合并成
      // 逗号选择器——否则不识别 :has 的浏览器会把整条规则一起丢掉。
      '[role="dialog"][data-wbg-settings]{--wbg-dialog-alpha:.86;--dsw-alias-bg-layer-2:var(--wbg-dialog-surface);--dsw-alias-label-tertiary:#4f5b73;--dsw-alias-label-caption:#525d75;}' +
      '[role="dialog"]:has(.wbg-panel){--wbg-dialog-alpha:.86;--dsw-alias-bg-layer-2:var(--wbg-dialog-surface);--dsw-alias-label-tertiary:#4f5b73;--dsw-alias-label-caption:#525d75;}' +
      'body[data-ds-dark-theme] [role="dialog"][data-wbg-settings]{--wbg-dialog-alpha:.86;--dsw-alias-bg-layer-2:var(--wbg-dialog-surface);--dsw-alias-label-tertiary:#a3aec7;--dsw-alias-label-caption:#b3bed6;}' +
      'body[data-ds-dark-theme] [role="dialog"]:has(.wbg-panel){--wbg-dialog-alpha:.86;--dsw-alias-bg-layer-2:var(--wbg-dialog-surface);--dsw-alias-label-tertiary:#a3aec7;--dsw-alias-label-caption:#b3bed6;}' +
      // 原生背景模式会把 dialog 的 bg-layer-2 改成 0.55 / 0.62（选择器优先级 (0,2,1)），高于上面的设置弹窗
      // 规则 (0,2,0) —— 开关现在就在设置弹窗里，点开它会让正在看的弹窗自己掉到 0.62（浅色明显；深色两条
      // 规则打平、后写的设置规则赢，反而不受影响）。这里用 (0,3,1) 把设置弹窗的表面钉回面板设计的可读 alpha。
      'body[data-dshw-native-bg="true"] [role="dialog"][data-wbg-settings]{--dsw-alias-bg-layer-2:var(--wbg-dialog-surface);}' +
      'body[data-dshw-native-bg="true"] [role="dialog"]:has(.wbg-panel){--dsw-alias-bg-layer-2:var(--wbg-dialog-surface);}' +
      'body[data-dshw-native-bg="true"][data-ds-dark-theme] [role="dialog"][data-wbg-settings]{--dsw-alias-bg-layer-2:var(--wbg-dialog-surface);}' +
      'body[data-dshw-native-bg="true"][data-ds-dark-theme] [role="dialog"]:has(.wbg-panel){--dsw-alias-bg-layer-2:var(--wbg-dialog-surface);}' +
      // 弹窗底板：dsh-lite-memory 这类插件拿 --dsw-alias-bg-base 当弹窗表面色，而本插件为了露出壁纸把
      // bg-base 设成了 transparent —— 于是整块弹窗连底板一起透明，文字直接压在壁纸与聊天内容上。
      // 这里给所有 [role=dialog] 恢复 DSH 原本的静态底色（浅色 bluish-00 / 深色 bluish-950），并把直接
      // 父级（遮罩层）一起恢复——那层用 bg-base 调 58% 压暗。以前用 :not(:has(.wbg-panel)) 把壁纸设置页
      // 排除在外，结果只有那一页没有底板、比其它设置页透明一大截；现在不再排除，面板卡片仍用上面
      // 0.82–0.90 的 tint，层级对比保留。
      'body [role="dialog"]{--dsw-alias-bg-base:var(--dsw-static-neutral-bluish-00);}' +
      'body[data-ds-dark-theme] [role="dialog"]{--dsw-alias-bg-base:var(--dsw-static-neutral-bluish-950);}' +
      'body[data-dshw-native-bg="true"] [role="dialog"]{--dsw-alias-bg-base:var(--dsw-static-neutral-bluish-00);}' +
      'body[data-dshw-native-bg="true"][data-ds-dark-theme] [role="dialog"]{--dsw-alias-bg-base:var(--dsw-static-neutral-bluish-950);}' +
      'body div:has(> [role="dialog"]){--dsw-alias-bg-base:var(--dsw-static-neutral-bluish-00);}' +
      'body[data-ds-dark-theme] div:has(> [role="dialog"]){--dsw-alias-bg-base:var(--dsw-static-neutral-bluish-950);}' +
      // 壁纸设置页的底板：DSH 2.x 的设置弹窗本身就是 [role=dialog]，它那块 .panel 用
      // --dsw-alias-bg-layer-2 当背景。所以不能只改 bg-base（那层不画东西），要直接在这个元素上
      // 用 background-color 覆盖。默认实底（0.97 的配色 tint）；开关「设置页透出壁纸」打开后退回
      // 0.82–0.90 的半透明 tint，壁纸重新透出来。其它设置页 / 弹窗不受影响。
      'body [role="dialog"]:has(.wbg-panel){background-color:var(--wbg-dialog-solid);}' +
      'body[data-dshw-panel-translucent="true"] [role="dialog"]:has(.wbg-panel){background-color:var(--wbg-dialog-surface);}' +
      // 双栏要宽度：侧栏展开时把弹窗放宽，折叠时靠过渡收回去 —— 是「折叠」，不是「保持宽、网格填满」。
      // 加宽不能让左侧导航栏整体左移：宿主把弹窗水平居中，宽度 +Δ 会让左边界左移 Δ/2，所以同时给
      // left / margin-left 加 Δ/2 的补偿（见 anchorDialogLeft）。宽度和补偿用同一条 transition，
      // 动画过程中每一帧都满足「左边界不动」，不会先横移再变窄。
      'body [role="dialog"][data-wbg-wide]{width:var(--wbg-dlg-w,min(1120px,94vw))!important;max-width:var(--wbg-dlg-w,min(1120px,94vw))!important;}' +
      // 弹窗宽度与侧栏同帧变化；侧栏重现时给一点淡入，别显得生硬。
      '.wbg-panel[data-side="open"] .wbg-side-in{animation:wbg-side-in .16s ease-out;}' +
      '@keyframes wbg-side-in{from{opacity:0;transform:translateX(10px);}to{opacity:1;transform:translateX(0);}}' +
      '@media (prefers-reduced-motion:reduce){.wbg-panel[data-side="open"] .wbg-side-in{animation:none!important;}}' +
      // 同步状态行里的「跟随显示器」：不能用 .wbg-row 里的 <label> 包（那条 CSS 把 label
      // 钉成 width:88px / flex:none，select 会溢出到「立即刷新」底下——0.5.1 初版就这么重叠了）。
      // 这里用 div.wbg-sync：整块可伸缩（flex:1 1 auto）且 min-width:0，select 也 min-width:0，
      // 位置不够时一起收缩而不是压住按钮；选项文案保持短（完整标题在上面的状态行里）。
      '.wbg-sync{display:flex;align-items:center;gap:8px;flex:1 1 auto;min-width:0;}' +
      '.wbg-sync>span{flex:none;}' +
      '.wbg-sync select{flex:1 1 auto;min-width:0;max-width:100%;padding:6px 8px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);border-radius:8px;font-size:12px;}' +
      '.wbg-sync select:disabled{opacity:.6;}' +
      '.wbg-hint{font-size:12px;line-height:1.5;color:var(--dsw-alias-label-secondary);text-wrap:pretty;}' +
      '.wbg-link{margin-left:8px;color:var(--wbg-azure);text-decoration:none;}' +
      '.wbg-link:hover{text-decoration:underline;}' +
      '.wbg-error{font-size:12px;color:var(--dsw-alias-state-error-primary);}' +
      // 服务「曾经连上过、后来断掉」（列表还在缓存里）时的横幅。旧行为只在 weError && !list
      // 时提示，于是这次断线在界面上完全看不出来，用户以为壁纸库还是好的——不能因为「有列表」
      // 就把错误吞掉。这里如实说明缓存可能过期，并给出最省事的一步。
      '.wbg-stale{display:flex;gap:8px;align-items:flex-start;padding:8px 10px;border:1px solid var(--dsw-alias-state-error-primary);border-radius:8px;background:var(--dsw-alias-bg-layer-2);font-size:12px;line-height:1.5;color:var(--dsw-alias-label-primary);}' +
      '.wbg-queue{display:flex;flex-direction:column;gap:10px;padding:12px;border:1px dashed var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-layer-2);}' +
      '.wbg-queue.wbg-q-over{border-color:var(--wbg-azure);background:var(--dsw-alias-bg-layer-1);}' +
      '.wbg-queue-head{display:flex;align-items:center;gap:10px;flex-wrap:wrap;}' +
      '.wbg-queue-title{font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary);}' +
      '.wbg-queue-strip{display:flex;gap:8px;overflow-x:auto;padding:2px;}' +
      '.wbg-qitem{position:relative;flex:none;width:84px;aspect-ratio:16/10;border-radius:8px;overflow:hidden;border:2px solid var(--dsw-alias-border-l1);cursor:pointer;background:var(--dsw-alias-bg-layer-2);}' +
      '.wbg-qitem img{width:100%;height:100%;object-fit:cover;display:block;}' +
      '.wbg-qitem.wbg-q-cur{border-color:var(--wbg-rose);}' +
      '.wbg-qitem-idx{position:absolute;bottom:4px;right:4px;min-width:16px;height:16px;line-height:16px;text-align:center;border-radius:8px;font-size:10px;color:#fff;background:rgba(0,0,0,.6);}' +
      '.wbg-qitem-del{position:absolute;top:3px;left:3px;width:18px;height:18px;line-height:15px;border:none;border-radius:5px;background:rgba(0,0,0,.6);color:#fff;font-size:12px;cursor:pointer;}' +
      '.wbg-q-gap{flex:none;width:8px;border-radius:4px;background:var(--wbg-rose);opacity:.75;align-self:stretch;}' +
      // 播放队列（自定义上传 / WE 壁纸库）：粘在面板顶部，浏览长网格时始终可见、随时可拖入（毛玻璃背景避免压住网格内容）
      '.wbg-queue.wbg-q-sticky{position:sticky;top:0;z-index:6;backdrop-filter:blur(10px);box-shadow:0 4px 16px rgba(0,0,0,.15);}' +
      // 会话右侧详情栏的「全屏」（[data-sidebar-right-panel=fullscreen]）是**纯 CSS 布局态**，不是
      // Fullscreen API：面板被撑到 100vw 盖住整个视口（issue #5）。壁纸是 #root 之外 z-index:-1
      // 的固定底层，而面板链路里每一层自带的底色都会在整屏上叠起来——frame 50% × surface × pane
      // 之后只剩几个百分点的透光，深色主题下看上去就是「壁纸消失、背景纯黑」。
      // 这里把面板 → dockkit 表面 → pane 这条链路**自身**的底色清零，壁纸照常透出；卡片、终端、
      // 编辑器等内容都画在自己的背景上，不受影响。用 #root 抬优先级并用 !important 压过 CSS Modules，
      // 避免以后 DSH 调整模块样式时这条规则被无意盖掉。
      '#root [data-sidebar-right-panel="fullscreen"],' +
      '#root [data-sidebar-right-panel="fullscreen"]>div,' +
      '#root [data-sidebar-right-panel="fullscreen"] [data-dockkit-surface],' +
      '#root [data-sidebar-right-panel="fullscreen"] [data-dockkit-cell],' +
      '#root [data-sidebar-right-panel="fullscreen"] [data-dockkit-host],' +
      '#root [data-sidebar-right-panel="fullscreen"] [data-dockkit-pane],' +
      '#root [data-sidebar-right-panel="fullscreen"] [data-dockkit-empty]{background-color:transparent!important;}' +
      // 左侧栏「壁纸」入口打开的主区域页面：整页滚动 + 标题，外壳留白对齐宿主的 pageHead（插件 / 定时任务页）。
      // 自带滚动容器（主区域本身 overflow:hidden）；容器查询仍挂在 .wbg-panel 上，按面板自身宽度决定单栏 / 双栏。
      // 桌面端 macOS 没有 40px 标题栏占位，顶部要让出 --dsh-frame-top-clearance，和宿主主页面一致。
      '.wbg-page{box-sizing:border-box;height:100%;overflow:auto;padding:0 clamp(24px,4vw,48px) 48px;color:var(--dsw-alias-label-primary);}' +
      '.wbg-page-head{box-sizing:border-box;padding-top:28px;display:flex;align-items:flex-start;justify-content:space-between;gap:16px;}' +
      '[data-platform=darwin] .wbg-page-head{padding-top:calc(28px + var(--dsh-frame-top-clearance,0px));}' +
      '.wbg-page-title{margin:0;font-size:20px;font-weight:500;line-height:28px;}' +
      '.wbg-page-intro{margin:4px 0 0;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:20px;}' +
      '.wbg-page-body{margin-top:16px;}' +
      // 独立页面里的外观侧栏吸顶：和播放队列同一手法（position: sticky），浏览长壁纸网格时位置不变。
      // 只挂在 .wbg-page 下，设置弹窗里的壁纸页保持原来的不吸顶行为。
      // 卡片按可视区限高并在卡片内部滚动：矮窗口下「恢复默认 / 检查更新」仍然滚得到，不会重演弹窗里吸顶卡死的问题。
      '.wbg-page .wbg-side{position:sticky;top:16px;z-index:5;align-self:flex-start;}' +
      '.wbg-page .wbg-side-in{max-height:calc(100vh - var(--dsh-frame-top-clearance,0px) - 32px);overflow-y:auto;overflow-x:hidden;}' +
      // 窄面板退回上下堆叠时取消吸顶与限高，外观卡片恢复整宽跟在网格下面。
      '@container (max-width:719px){.wbg-page .wbg-side{position:static;align-self:stretch;}.wbg-page .wbg-side-in{max-height:none;overflow:visible;}}' +
      // Windows 标题栏那条 40px 带子与设置弹窗遮罩的错层：设置弹窗的遮罩是
      // `.wCInkW_mask{inset:var(--dsh-frame-chrome-top,0px) 0 0}`，DSH 有意让它从原生标题栏之下
      // 开始（窗口全屏时该令牌本身就被归零）。原生背景模式下插件把 --dsw-specific-sidebar-fill
      // 改成 transparent，那条带子就成了整屏唯一既没被 --dsw-alias-bg-mask-1 压暗、也没被
      // var(--dsw-mask-blur) 模糊的区域——壁纸在 y=40 处亮度直接砍半，看上去像贴在另一层上。
      // 弹窗期间把 chrome-top 归零，让遮罩连标题栏一起压暗 + 模糊。该令牌只有这一个消费者
      // （layout 只负责定义），所以影响面就是一个 mask；不支持 :has() 的内核整条规则丢弃，
      // 退回当前行为（原生背景下仍会有这条接缝，但不会更糟）。
      'body[data-dshw-native-bg="true"]:has([role="dialog"][aria-modal="true"]){--dsh-frame-chrome-top:0px;}'

    function guessMimeClient(p) {
      var clean = String(p).split(/[?#]/)[0].toLowerCase()
      var ext = clean.includes('.') ? (clean.split('.').pop() || '') : ''
      var map = {
        jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp',
        gif: 'image/gif', bmp: 'image/bmp', avif: 'image/avif',
        mp4: 'video/mp4', webm: 'video/webm', mkv: 'video/x-matroska',
        avi: 'video/x-msvideo', mov: 'video/quicktime', m4v: 'video/mp4',
      }
      return map[ext] || 'application/octet-stream'
    }

    /** 自定义上传是否为视频：mime 前缀判断优先，再按扩展名兜底（部分浏览器 file.type 为空，直接按图片渲染会黑屏） */
    function isVideoUpload(rec) {
      var m = String((rec && rec.mime) || '')
      if (m.indexOf('video/') === 0) return true
      return guessMimeClient((rec && rec.name) || '').indexOf('video/') === 0
    }

    function assetUrlOf(p) {
      if (!p) return ''
      if (/^https?:\/\//i.test(p)) return p
      if (/^[a-zA-Z]:[\\/]/.test(p) || p.startsWith('/')) {
        return '/dsh-wallpaper-bg/asset?path=' + encodeURIComponent(p) +
          '&mime=' + encodeURIComponent(guessMimeClient(p))
      }
      return p
    }

    var inject = ['slots', 'theme']

    function apply(ctx) {
      var slots = ctx.slots
      var theme = ctx.theme

      // ---------- 样式注入（fiber 卸载时移除） ----------
      var styleTag = document.createElement('style')
      styleTag.dataset.plugin = 'dsh-wallpaper-bg'
      styleTag.textContent = CSS_TEXT
      document.head.appendChild(styleTag)

      // ---------- 主题表面：常态半透明以透出壁纸，原生背景模式临时清掉表面覆盖 ----------
      // overrideTokens 同 source 重复调用 = 整层替换并重新置顶，所以开关 / 固定预设切换时直接再调一次即可。
      // 自定义全色相配色在覆盖层里只写稳定的 var(--wbg-cp-*) 引用；拖动滑块时只改 body 上的变量值，
      // 不重复走主题服务，因此既不会闪，也不会每帧重建整套主题快照。
      var themeOverrideDispose = null
      var CUSTOM_THEME_EXTRA_VARS = ['--wbg-cp-azure', '--wbg-cp-rose', '--wbg-cp-on-accent', '--wbg-cp-on-rose', '--wbg-cp-dialog-rgb', '--wbg-cp-layer1', '--wbg-cp-layer2', '--wbg-cp-sidebar']

      /** 把某一档、当前明暗档的颜色写入 body 的 --wbg-cp-* 变量（拖动的快路径）。 */
      function applyCustomThemeVars(stop) {
        var body = document.body
        var model = customThemeForStop(stop)
        var modeKey = isDarkTheme() ? 'dark' : 'light'
        var mode = model.modes[modeKey]
        var tokens = model.tokens[modeKey]
        if (!body) return model
        CUSTOM_THEME_TOKEN_NAMES.forEach(function (name, index) {
          body.style.setProperty('--wbg-cp-t' + index, tokens[name])
        })
        body.style.setProperty('--wbg-cp-azure', mode.primary)
        body.style.setProperty('--wbg-cp-rose', mode.link)
        body.style.setProperty('--wbg-cp-on-accent', mode.onAccent)
        body.style.setProperty('--wbg-cp-on-rose', mode.onRose)
        body.style.setProperty('--wbg-cp-dialog-rgb', mode.dialogRgb)
        body.style.setProperty('--wbg-cp-layer1', mode.surfaces.layer1)
        body.style.setProperty('--wbg-cp-layer2', mode.surfaces.layer2)
        body.style.setProperty('--wbg-cp-sidebar', mode.surfaces.sidebar)
        return model
      }
      /** 卸载 / 清理时把本插件写进 body 的临时主题变量全部拿掉。 */
      function clearCustomThemeVars() {
        var body = document.body
        if (!body) return
        for (var i = 0; i < CUSTOM_THEME_TOKEN_NAMES.length; i++) body.style.removeProperty('--wbg-cp-t' + i)
        CUSTOM_THEME_EXTRA_VARS.forEach(function (name) { body.style.removeProperty(name) })
      }

      function applySurfaceMode() {
        var native = !!(state && state.nativeBackground)
        var palette = (state && state.palette) || DEFAULTS.palette
        var custom = palette === 'custom'
        var stop = normalizeThemeStop(state && state.paletteStop)
        if (custom) applyCustomThemeVars(stop)
        // 只有登记过的配色才带表面 tint；classic 走中性表面（与加配色之前的原版一致）
        var presetTints = PALETTE_SURFACES[palette] || null
        if (document.body) {
          document.body.setAttribute('data-dshw-palette', custom || presetTints ? palette : 'classic')
          if (native) document.body.setAttribute('data-dshw-native-bg', 'true')
          else document.body.removeAttribute('data-dshw-native-bg')
          if (state && state.panelTranslucent) document.body.setAttribute('data-dshw-panel-translucent', 'true')
          else document.body.removeAttribute('data-dshw-panel-translucent')
        }
        if (!theme || typeof theme.overrideTokens !== 'function') return
        var tokens = {
          '--dsw-alias-bg-base': { light: 'transparent', dark: 'transparent' },
        }
        if (native) {
          tokens['--dsw-alias-bg-layer-1'] = { light: 'transparent', dark: 'transparent' }
          tokens['--dsw-alias-bg-layer-2'] = { light: 'transparent', dark: 'transparent' }
          tokens['--dsw-specific-sidebar-fill'] = { light: 'transparent', dark: 'transparent' }
        } else if (custom) {
          // 表面也在拖动时连续变化，所以同样走变量引用（数值由 applyCustomThemeVars 更新）。
          tokens['--dsw-alias-bg-layer-1'] = { light: 'var(--wbg-cp-layer1)', dark: 'var(--wbg-cp-layer1)' }
          tokens['--dsw-alias-bg-layer-2'] = { light: 'var(--wbg-cp-layer2)', dark: 'var(--wbg-cp-layer2)' }
          tokens['--dsw-specific-sidebar-fill'] = { light: 'var(--wbg-cp-sidebar)', dark: 'var(--wbg-cp-sidebar)' }
        } else {
          tokens['--dsw-alias-bg-layer-1'] = {
            light: presetTints ? presetTints.light.layer1 : 'rgba(255,255,255,0.55)',
            dark: presetTints ? presetTints.dark.layer1 : 'rgba(16,20,28,0.55)',
          }
          tokens['--dsw-alias-bg-layer-2'] = {
            light: presetTints ? presetTints.light.layer2 : 'rgba(255,255,255,0.62)',
            dark: presetTints ? presetTints.dark.layer2 : 'rgba(22,27,36,0.62)',
          }
          tokens['--dsw-specific-sidebar-fill'] = {
            light: presetTints ? presetTints.light.sidebar : 'rgba(255,255,255,0.5)',
            dark: presetTints ? presetTints.dark.sidebar : 'rgba(10,13,19,0.5)',
          }
        }
        var paletteToken = custom ? customThemeTokenRefs() : paletteTokens(palette)
        if (paletteToken) {
          Object.keys(paletteToken).forEach(function (name) { tokens[name] = paletteToken[name] })
        }
        themeOverrideDispose = theme.overrideTokens('dsh-wallpaper-bg', tokens)
      }

      // ---------- 侧栏 logo 渐变（三套固定预设；自定义配色由 CSS 覆盖为纯色） ----------
      // 侧栏 logo 是 DSH 自己渲染的两个内联 SVG（sidebar.brand.mark / .name）。
      // 用 slot 覆盖会丢掉原字标的字形，这里只往 SVG 里补一个 linearGradient，
      // 再把 path 的 currentColor 填充指过去；HARNESS 徽标（rect）与字母
      // （--dsw-alias-label-primary-inverted）保持原样，对比度不变。
      //
      // 这两块其实是同一件 logo 被拆开渲染的（mark 的 viewBox 是 0..23.16，
      // name 的 viewBox 从 26 起）。各铺一条 0→100% 的渐变会在拼接处重新起一段
      // 彩虹，看着碎；这里先量两块墨迹在屏幕上的并集，再把同一条色带的端点换算回
      // 各自的用户坐标系——整条色带只铺一次，鲸鱼是开头那段蓝，字标接着走到粉。
      // React 在折叠/展开或重渲染时会换掉 SVG，所以用 MutationObserver + rAF 合并补一次。
      var SVG_NS = 'http://www.w3.org/2000/svg'
      var brandPaintRaf = 0
      // 只有「新插入的 SVG」和「窗口尺寸变了」才重新量；平时的 DOM 变动走
      // 「渐变都在就返回」的快路径，不让 getBBox 参与每一帧的布局。
      var brandNeedsMeasure = true
      var brandRetryTimer = 0
      var brandRetryLeft = 3
      // 色带停靠点：位置不等距——前四成留给蓝，粉只在字标尾部收口，
      // 观感更像「蓝慢慢晕开成粉」，而不是两段等长色块硬接。
      var BRAND_STOPS = [
        { at: 0, cls: 'wbg-brand-stop-1' },
        { at: 16, cls: 'wbg-brand-stop-2' },
        { at: 38, cls: 'wbg-brand-stop-3' },
        { at: 60, cls: 'wbg-brand-stop-4' },
        { at: 81, cls: 'wbg-brand-stop-5' },
        { at: 100, cls: 'wbg-brand-stop-6' },
      ]
      // 量不到几何（隐藏 / 老内核）时的兜底：直接退回 DSH 自己的坐标。
      var BRAND_FALLBACK = {
        'wbg-brand-grad-mark': { x1: 0, y1: 0, x2: 23.16, y2: 17.04 },
        'wbg-brand-grad-name': { x1: 26, y1: 0, x2: 182, y2: 24 },
      }
      function brandGradientTargets() {
        return [
          { sel: 'span[class*="brandMark"] svg', id: 'wbg-brand-grad-mark', cls: 'wbg-brand-grad-mark' },
          { sel: 'span[class*="brandName"] svg', id: 'wbg-brand-grad-name', cls: 'wbg-brand-grad-name' },
        ]
      }
      /** 墨迹在屏幕坐标系里的包围盒；布局没就绪（宽高为 0）时返回 null。 */
      function brandScreenBox(svg) {
        try {
          var box = svg.getBBox()
          var m = svg.getScreenCTM && svg.getScreenCTM()
          if (!box || !m || !(box.width > 0) || !(box.height > 0)) return null
          var pt = svg.createSVGPoint()
          pt.x = box.x
          pt.y = box.y
          var a = pt.matrixTransform(m)
          pt.x = box.x + box.width
          pt.y = box.y + box.height
          var b = pt.matrixTransform(m)
          return {
            x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x),
            y0: Math.min(a.y, b.y), y1: Math.max(a.y, b.y),
          }
        } catch (e) {
          return null
        }
      }
      /** 把屏幕上的色带端点换算回某个 SVG 自己的用户坐标系。 */
      function brandGradientGeometry(svg, span) {
        try {
          var m = svg.getScreenCTM().inverse()
          // 轻微斜向：右高左低约 4°，比纯水平多一点方向感，又不至于像两个色块。
          var rise = Math.min(16, Math.max(5, (span.x1 - span.x0) * 0.075))
          var mid = (span.y0 + span.y1) / 2
          var pt = svg.createSVGPoint()
          pt.x = span.x0
          pt.y = mid + rise / 2
          var a = pt.matrixTransform(m)
          pt.x = span.x1
          pt.y = mid - rise / 2
          var b = pt.matrixTransform(m)
          return { x1: a.x, y1: a.y, x2: b.x, y2: b.y }
        } catch (e) {
          return null
        }
      }
      function ensureBrandGradient() {
        var targets = []
        brandGradientTargets().forEach(function (t) {
          var svg = document.querySelector(t.sel)
          if (!svg) return
          targets.push({ t: t, svg: svg })
        })
        if (!targets.length) return
        var missing = targets.filter(function (it) { return !it.svg.querySelector('#' + it.t.id) })
        // 渐变都已就位：只补 class 就走，不量几何、不触发 layout。
        if (!missing.length && !brandNeedsMeasure) {
          targets.forEach(function (it) {
            if (!it.svg.classList.contains(it.t.cls)) it.svg.classList.add(it.t.cls)
          })
          return
        }

        // 任何一块量不到就整组退回固定几何：两半各用一套端点反而更花。
        var boxes = targets.map(function (it) { return brandScreenBox(it.svg) })
        var span = null
        if (boxes.every(Boolean)) {
          span = {
            x0: Math.min.apply(null, boxes.map(function (b) { return b.x0 })),
            x1: Math.max.apply(null, boxes.map(function (b) { return b.x1 })),
            y0: Math.min.apply(null, boxes.map(function (b) { return b.y0 })),
            y1: Math.max.apply(null, boxes.map(function (b) { return b.y1 })),
          }
          if (!(span.x1 > span.x0)) span = null
        }

        targets.forEach(function (it) {
          var grad = it.svg.querySelector('#' + it.t.id)
          if (!grad) {
            var defs = document.createElementNS(SVG_NS, 'defs')
            grad = document.createElementNS(SVG_NS, 'linearGradient')
            grad.setAttribute('id', it.t.id)
            grad.setAttribute('gradientUnits', 'userSpaceOnUse')
            BRAND_STOPS.forEach(function (s) {
              var stop = document.createElementNS(SVG_NS, 'stop')
              stop.setAttribute('offset', s.at + '%')
              stop.setAttribute('class', s.cls)
              grad.appendChild(stop)
            })
            defs.appendChild(grad)
            it.svg.insertBefore(defs, it.svg.firstChild)
          }
          var geom = (span && brandGradientGeometry(it.svg, span)) || BRAND_FALLBACK[it.t.id]
          grad.setAttribute('x1', String(geom.x1))
          grad.setAttribute('y1', String(geom.y1))
          grad.setAttribute('x2', String(geom.x2))
          grad.setAttribute('y2', String(geom.y2))
          // class 放在渐变建好之后再挂：中途出问题时字标仍是 currentColor，不会变成空填充。
          if (!it.svg.classList.contains(it.t.cls)) it.svg.classList.add(it.t.cls)
        })
        // 量成功就不再重复量；量不到（布局还没就绪）隔一拍重试，最多三次。
        brandNeedsMeasure = !span
        if (span) {
          brandRetryLeft = 3
          return
        }
        if (brandRetryLeft > 0 && !brandRetryTimer) {
          brandRetryLeft--
          brandRetryTimer = window.setTimeout(function () {
            brandRetryTimer = 0
            brandNeedsMeasure = true
            scheduleBrandGradient()
          }, 240)
        }
      }
      function scheduleBrandGradient() {
        if (brandPaintRaf) return
        brandPaintRaf = window.requestAnimationFrame(function () {
          brandPaintRaf = 0
          ensureBrandGradient()
        })
      }
      var brandObserver = null
      if (document.body) {
        brandObserver = new MutationObserver(scheduleBrandGradient)
        brandObserver.observe(document.body, { childList: true, subtree: true })
      }
      ensureBrandGradient()

      // ---------- 背景层 ----------

      var bgEl = document.createElement('div')
      bgEl.id = 'dsh-wallpaper-bg'
      var overlayEl = document.createElement('div')
      overlayEl.id = 'dsh-wallpaper-overlay'
      // 两个全屏层必须插在 #root **之前**，不能 append 到 body 末尾。
      // DSH 桌面端（macOS）的基础样式里有
      //   html[data-platform=darwin] body>:not(#root){-webkit-app-region:no-drag}
      // 于是这两个「body 的直接子元素、且不是 #root」各自成为一块覆盖整窗的 no-drag
      // 区域；而 Electron 合成窗口拖拽区域时是「有序矩形列表里靠后的覆盖靠前的」
      // （electron/shell/browser/ui/drag_util.cc），矩形列表按文档顺序收集。append 到
      // 末尾就排在所有 [data-window-drag] 标题行之后 —— 整窗拖拽区被抹掉，窗口拖不动、
      // 双击也不放大（双击缩放依赖同一套区域）。插到 #root 之前，靠后的标题行就能反向
      // 覆盖它们。注意：给这两个层声明 -webkit-app-region:none 实测**无效**，别用那条路。
      // 视觉与功能不变：两层仍是 position:fixed; z-index:-1，仍在所有 UI 之下。
      var anchor = document.getElementById('root') || document.body.firstChild
      document.body.insertBefore(bgEl, anchor)
      document.body.insertBefore(overlayEl, anchor)

      // ---------- 主题跟随：浅色雾层 / 深色遮罩自动切换 ----------
      var themeObserver = null
      if (document.body) {
        themeObserver = new MutationObserver(function () {
          applyOverlay()
          // 自定义配色在同一组 body 变量上切换浅 / 深两套数值；切换明暗后主题令牌会选定另一档，
          // 这里只要重写变量即可，不需要重新 overrideTokens。
          if (state && state.palette === 'custom') applyCustomThemeVars(state.paletteStop)
        })
        themeObserver.observe(document.body, { attributes: true, attributeFilter: ['data-ds-dark-theme'] })
      }
      // 窗口尺寸变化 = 背景层的可见裁剪区变了 → 重算雾层 alpha，让界面色调保持恒定。
      // （用 rAF 合帧：一次拖动会触发几十次 resize，实际只算最后那几帧。）
      // logo 渐变的端点是按屏幕坐标量的，窗口/侧栏宽度一变就要重新量一次。
      var onWindowResize = function () { scheduleTone(); brandNeedsMeasure = true; scheduleBrandGradient(); reanchorWideDialog() }
      window.addEventListener('resize', onWindowResize)

      var activeKind = 'none'
      var lastObjectUrl = null
      var shimHinted = false   // 旧版 WE API 服务的提示只打一次

      // ---------- 交叉淡入淡出（切换壁纸不闪黑的关键） ----------
      // 旧壁纸留在原位，新壁纸在自己的图层里「先就绪、后显示」：
      //   图片 → 预加载 + decode 完成；视频 → loadeddata 且首帧可显示（<video> 直接铺满）；
      //   网页 → iframe 画出内容（垫片 painted 上报）后立刻叠化；场景走工坊预览图（applyScene）。
      // 就绪后两层叠化，旧层淡出结束才移除，因此全程没有任何一帧是空背景。
      var FADE_MS = 420
      var layers = new Map()      // layer -> 清理函数（仅用于卸载时兜底释放）
      var activeLayer = null
      var applySeq = 0            // 每次应用自增：晚到的旧壁纸不会再抢镜
      var fadeTimers = new Set()

      // ---------- 下一张预热（让叠化几乎立刻开始） ----------
      // 队列停留期间就把下一张拉好：图片提前取到并解码、视频提前把数据取进缓存、
      // 自定义上传提前读 IndexedDB 并建好 objectURL（切换时直接复用，不重新读库）。
      // 预热窗口取「下一张切换前 30 秒」，既给网络留足时间，又不让解码结果过期。
      var PRELOAD_AHEAD_MS = 30000
      var preloadSeq = 0
      var preloadCache = new Map()   // key -> { url, objectUrl }（objectUrl=需要由插件释放）
      var preloadPending = new Map() // key -> Promise
      var videoSkipAt = new Map()    // 视频 url -> 跳过白场片头的起始秒数
      var activeVideoEl = null       // 当前正在显示的 <video>（首屏探测出白场时用来直接跳过）
      var warmAheadTimer = null      // 停留期开头的「拉取」预热
      var warmDecodeTimer = null     // 切换前 30 秒的「解码 / 复用」预热

      function clearWarmTimers() {
        if (warmAheadTimer) { window.clearTimeout(warmAheadTimer); warmAheadTimer = null }
        if (warmDecodeTimer) { window.clearTimeout(warmDecodeTimer); warmDecodeTimer = null }
      }

      function clearPreload() {
        clearWarmTimers()
        preloadSeq += 1
        preloadPending.clear()
        preloadCache.forEach(function (entry) { disposePreloadEntry(entry) })
        preloadCache.clear()
      }

      /** 预取一张壁纸：ready 回调给出立即可用的 url（自定义上传为 objectURL），失败返回 null */
      function preloadWallpaper(source, id, ready) {
        if (!id) return Promise.resolve(null)
        var key = source + ':' + id
        var hit = preloadCache.get(key)
        if (hit) { if (ready) ready(hit); return Promise.resolve(hit) }
        var waiting = preloadPending.get(key)
        if (waiting) {
          if (ready) waiting.then(function (entry) { if (entry) ready(entry) }, function () { /* 忽略 */ })
          return waiting
        }
        preloadCache.forEach(function (entry, k) {
          if (k !== key) disposePreloadEntry(entry)
        })
        preloadCache.clear()
        var seq = preloadSeq
        var p
        if (source === 'builtin') {
          var w = BUILTIN_ITEMS.find(function (x) { return x.id === id })
          if (!w) return Promise.resolve(null)
          p = loadImage(w.url)
            .then(function () { return { url: w.url, objectUrl: false } })
            .catch(function () {
              // 本地 full 缺失（旧包）时回退 Unsplash；再失败就交给调用方忽略
              return loadImage(w.remoteUrl).then(function () { return { url: w.remoteUrl, objectUrl: false } })
            })
        } else if (source === 'custom') {
          p = idbGet(id).then(function (rec) {
            if (!rec) return null
            var url = URL.createObjectURL(rec.blob)
            var vid = isVideoUpload(rec)
            var entry = { url: url, objectUrl: true, isVideo: vid }
            // 视频：用真实的 <video> 元素预热（浏览器会缓冲数据），切换时连元素一起复用
            if (vid) return warmVideoElement(url).then(function (el) { entry.videoEl = el; return entry })
            return loadImage(url).then(function () { return entry })
          })
        } else {
          var list = weCache.list || []
          var item = list.find(function (x) { return String(x.id) === String(id) })
          if (!item) return Promise.resolve(null)   // 列表未就绪：留给切换时的正常路径
          if (item.kind === 'video') {
            var vu = assetUrlOf(item.filepath)
            p = vu
              ? warmVideoElement(vu).then(function (el) { return { url: vu, objectUrl: false, videoEl: el } })
              : Promise.resolve(null)
          } else if (item.kind === 'image') {
            var iu = assetUrlOf(item.filepath || item.thumbnail)
            p = iu ? loadImage(iu).then(function () { return { url: iu, objectUrl: false } }) : Promise.resolve(null)
          } else if (item.kind === 'scene') {
            // 场景不本地渲染：手动选中显示 WE 自带的工坊预览图（preview.gif/jpg）
            var su = assetUrlOf(item.previewFile || item.thumbnail)
            p = su ? loadImage(su).then(function () { return { url: su, objectUrl: false } }) : Promise.resolve(null)
          } else {
            p = Promise.resolve(null)   // 网页由 iframe 自己加载
          }
        }
        p = p.then(function (entry) {
          if (seq !== preloadSeq) {
            disposePreloadEntry(entry)
            return null
          }
          if (entry) preloadCache.set(key, entry)
          return entry
        }, function () { return null })
        preloadPending.set(key, p)
        p.then(function () { if (preloadPending.get(key) === p) preloadPending.delete(key) })
        if (ready) p.then(function (entry) { if (entry) ready(entry) }, function () { /* 忽略 */ })
        return p
      }

      /** 建一个离屏 <video> 把数据缓冲好（真实元素预热；fetch 无法命中 <video> 的媒体缓存） */
      function warmVideoElement(url) {
        return new Promise(function (resolve) {
          var el = document.createElement('video')
          el.muted = true
          el.loop = true
          el.setAttribute('playsinline', '')
          el.setAttribute('preload', 'auto')
          var settled = false
          var done = function () {
            if (settled) return
            settled = true
            el.removeEventListener('loadeddata', done)
            el.removeEventListener('error', done)
            // 部分壁纸视频开头是纯白片头（例如《明日方舟》喧闹法则前 2 秒、MIKU 开头 1 秒亮白），
            // 顺手探一下正片起点，切换时直接从正片开始播，避免看到一大片白。
            if (el.videoWidth) {
              probeVideoContentStart(el).then(function (skip) {
                if (skip > 0) {
                  videoSkipAt.set(url, skip)
                  // 首屏没有预热阶段，可能已经在播白场片头了：直接跳到正片，用户只看到画面切一下
                  if (el === activeVideoEl && !el.__wbgSkipDone) {
                    el.__wbgSkipDone = true
                    try { el.currentTime = skip } catch (e) { /* 忽略 */ }
                  }
                }
                resolve(el)
              }, function () { resolve(el) })
              return
            }
            resolve(el)   // 加载失败也返回元素，切换时走正常加载路径
          }
          el.addEventListener('loadeddata', done)
          el.addEventListener('error', done)
          later(done, 60000)   // 超大文件兜底
          el.src = url
          try { el.load() } catch (e) { /* 忽略 */ }
        })
      }

      /** 判断一帧是不是「以纯白为主」：白像素占比 ≥70% 即认为还在白场里。
       *  用占比而不是平均亮度，避免误伤「亮但画面有内容」的壁纸（例如 MIKU 开头是亮天幕）。 */
      function frameLooksWhite(ctx, w, h) {
        try {
          var sw = Math.min(w, 64)
          var sh = Math.min(h, 36)
          if (sw < 2 || sh < 2) return false
          var d = ctx.getImageData(0, 0, sw, sh).data
          var n = 0
          var white = 0
          for (var i = 0; i < d.length; i += 4) {
            n++
            if (d[i] > 246 && d[i + 1] > 246 && d[i + 2] > 246) white++
          }
          return n > 0 && white / n >= 0.7
        } catch (e) {
          return false
        }
      }

      /** 探出视频里「第一帧不是纯白」的时间点；开头不是白场就直接返回 0（不做无谓 seek） */
      function probeVideoContentStart(el) {
        var c = document.createElement('canvas')
        var cx = c.getContext('2d', { willReadFrequently: true })
        if (!cx) return Promise.resolve(0)
        var seekTo = function (t) {
          return new Promise(function (resolve) {
            var ok = false
            var fin = function () {
              if (ok) return
              ok = true
              el.removeEventListener('seeked', fin)
              el.removeEventListener('error', fin)
              resolve()
            }
            el.addEventListener('seeked', fin)
            el.addEventListener('error', fin)
            later(fin, 3000)
            try { el.currentTime = t } catch (e) { fin() }
          })
        }
        var sample = function (t) {
          var w = el.videoWidth
          var h = el.videoHeight
          if (!w || !h) return false
          c.width = Math.min(w, 64)
          c.height = Math.min(h, 36)
          try { cx.drawImage(el, 0, 0, c.width, c.height) } catch (e) { return false }
          return frameLooksWhite(cx, c.width, c.height)
        }
        return seekTo(0).then(function () {
          if (!sample(0)) return 0
          var probes = [0.6, 1.2, 1.8, 2.4, 3.0, 3.8, 4.6]
          var i = 0
          var step = function () {
            if (i >= probes.length) return Promise.resolve(0)
            var t = probes[i++]
            return seekTo(t).then(function () {
              if (!sample(t)) return t
              return step()
            })
          }
          return step().then(function (skip) {
            return seekTo(0).then(function () { return skip })   // 复位，播放时从头开始
          })
        })
      }

      /** 跳过白场片头：seek 到正片起点，seek 完成后 resolve（调用方据此恢复播放） */
      function applyVideoSkip(el, url) {
        var skip = videoSkipAt.get(url) || 0
        if (skip <= 0) return Promise.resolve()
        return new Promise(function (resolve) {
          var ok = false
          var fin = function () {
            if (ok) return
            ok = true
            el.removeEventListener('seeked', fin)
            resolve()
          }
          el.addEventListener('seeked', fin)
          try { el.currentTime = skip } catch (e) { fin() }
          later(fin, 1200)   // 兜底：seek 失败也要恢复播放
        })
      }

      /** 丢弃一条预取结果（含预热用的 <video> 元素）；正在使用的 objectURL 不释放 */
      function disposePreloadEntry(entry) {
        if (!entry) return
        if (entry.objectUrl && entry.url !== lastObjectUrl) {
          try { URL.revokeObjectURL(entry.url) } catch (e) { /* 忽略 */ }
        }
        releaseVideo(entry.videoEl)
      }

      /** 取已预热的条目（自定义上传的 objectURL / 预热好的 <video> 可直接复用）；未命中则丢弃其它预取 */
      function takePreload(source, id) {
        var key = source + ':' + id
        var entry = preloadCache.get(key)
        if (!entry) {
          // 不是这次要显示的那张：预取结果作废，避免长期占着内存 / 带宽
          preloadCache.forEach(function (e) { disposePreloadEntry(e) })
          preloadCache.clear()
          return { url: null, objectUrl: false }
        }
        preloadCache.delete(key)
        return entry
      }

      function later(fn, ms) {
        var id = window.setTimeout(function () { fadeTimers.delete(id); fn() }, ms)
        fadeTimers.add(id)
        return id
      }

      /** 彻底释放一个视频：暂停 + 断开媒体资源（仅 pause() 不释放解码器，会拖慢后续播放） */
      function releaseVideo(el) {
        if (!el) return
        try { el.pause() } catch (e) { /* 忽略 */ }
        try { el.srcObject = null } catch (e) { /* 忽略 */ }
        try { el.removeAttribute('src'); el.load() } catch (e) { /* 忽略 */ }
      }

      /** 移除图层时兜底释放其中的视频（任何漏调的 dispose 都不会再留下后台解码） */
      function purgeVideosIn(node) {
        if (!node || !node.querySelectorAll) return
        var vs = node.querySelectorAll('video')
        for (var i = 0; i < vs.length; i++) releaseVideo(vs[i])
      }

      /** 退场图层「只暂停、不断源」：暂停不会丢帧，也不再解码，最后一帧继续参与叠化。
       *  旧实现在叠化一开始就 dispose（releaseVideo：pause + 摘掉 src + load()），那一瞬间
       *  <video> 已经没有任何可画的帧，图层只剩自己的底色 —— 旧视频淡出期间画面直接塌成近黑。
       *  所以真正释放推迟到图层被移除之后（见 fadeOutLayer 的 drop）。 */
      function quiesceLayer(layer) {
        if (!layer || !layer.querySelectorAll) return
        var vs = layer.querySelectorAll('video')
        for (var i = 0; i < vs.length; i++) {
          // 旧层不再参与「白场片头探测」的即时 seek
          if (vs[i] === activeVideoEl) activeVideoEl = null
          try { vs[i].pause() } catch (e) { /* 忽略 */ }
        }
      }

      /** 旧图层淡出后移除；未接入 DOM 的图层直接丢弃 */
      function fadeOutLayer(layer) {
        if (!layer) return
        // 注意（历史坑）：这里把 dispose 摘出来单独释放，是为了避免「图层已移除但视频元素还在后台解码」。
        // 但释放时机必须是移除时，不能是淡出开始时：先释放会让旧画面在叠化途中变空。
        var cleanup = layers.get(layer) || null
        if (layers.has(layer)) layers.delete(layer)
        var release = function () {
          if (cleanup) { try { cleanup() } catch (e) { /* 忽略 */ } }
          purgeVideosIn(layer)
        }
        if (!layer.parentNode) {
          // 从未入 DOM：没有画面要保，直接释放（否则会留下后台解码）
          release()
          return
        }
        quiesceLayer(layer)   // 只暂停：保留最后一帧，且立刻停掉解码
        layer.style.opacity = '0'
        var gone = false
        var onEnd = function (e) {
          if (e.target !== layer || e.propertyName !== 'opacity') return
          layer.removeEventListener('transitionend', onEnd)
          drop()
        }
        var drop = function () {
          if (gone) return
          gone = true
          release()
          if (layer.parentNode) layer.parentNode.removeChild(layer)
        }
        layer.addEventListener('transitionend', onEnd)
        later(drop, FADE_MS + 200)
      }

      function clearActive() {
        // 让所有在途的 apply 立刻作废：视频入 DOM 后还要等「首帧已呈现」才进场（可能几百毫秒），
        // 等待期间若整个背景被清掉，那次 apply 不能再把图层挂回来。
        applySeq += 1
        activeKind = 'none'
        // 背景已清空：旧的亮度图不再代表屏幕上的画面，别拿它继续补偿
        toneMap = null
        toneSeq += 1
        fadeTimers.forEach(function (id) { window.clearTimeout(id) })
        fadeTimers.clear()
        var all = []
        layers.forEach(function (fn, layer) { all.push({ fn: fn, layer: layer }) })
        layers.clear()
        all.forEach(function (x) {
          if (x.fn) { try { x.fn() } catch (e) { /* 忽略 */ } }
          if (x.layer.parentNode) x.layer.parentNode.removeChild(x.layer)
        })
        if (activeLayer) {
          if (activeLayer.parentNode) activeLayer.parentNode.removeChild(activeLayer)
          activeLayer = null
        }
        if (lastObjectUrl) {
          // 若这个 URL 正躺在预热缓存里等待复用，就留给 clearPreload 统一释放，避免提前失效
          var stillWanted = false
          preloadCache.forEach(function (entry) { if (entry && entry.url === lastObjectUrl) stillWanted = true })
          if (!stillWanted) {
            try { URL.revokeObjectURL(lastObjectUrl) } catch (e) { /* 忽略 */ }
          }
          lastObjectUrl = null
        }
        clearPreload()
      }

      /** 新图层入栈：先透明就位，下一帧再淡入，同时把旧图层淡出。
       *  两个要点：
       *  1. 这里绝不能写 layers.set(layer, null)——视频路径是「先注册清理函数、再调 crossfade」，
       *     覆盖成 null 会让旧层的 dispose 永远丢失。
       *  2. 改 opacity 之前必须先强制结算一次样式。否则 `appendChild` 与「opacity 改 1」会被浏览器
       *     并成同一帧：没有 before-change 样式，过渡根本不会产生 —— 新壁纸是「跳进来」的，
       *     叠化（以及它用来掩盖解码延迟的作用）全部失效；反过来，叠化真的跑起来以后，
       *     旧层又必须保住画面（见 fadeOutLayer），两件事要一起成立才不闪黑。 */
      function crossfade(layer, kind) {
        var previous = activeLayer
        if (!layers.has(layer)) layers.set(layer, null)
        // 视频 / 网页壁纸没有可用的亮度图（逐帧变化、跨域页面拿不到像素）：清掉旧的，
        // 让色调补偿退回「不介入」，避免拿上一张图片的亮度去调当前的雾层。
        if (kind !== 'image' && toneMap) {
          toneMap = null
          toneSeq += 1
          paintOverlay()
        }
        // 允许调用方先把图层挂进 DOM（网页 / 视频要在可见上下文里解码首帧）
        if (!layer.parentNode) bgEl.appendChild(layer)
        activeLayer = layer
        activeKind = kind
        if (!previous || previous === layer) {
          // 没有可叠化的旧层（首次进入 / 旧层刚被清理）：直接显示。
          // 这里若也走过渡，首屏就会凭空多出 0.42s 的「从容器底色淡入」，看着同样像闪黑。
          layer.style.transition = 'none'
          layer.style.opacity = '1'
          void layer.offsetWidth
          layer.style.transition = ''   // 恢复 .wbg-layer 的过渡，留给这张将来淡出用
          return
        }
        void layer.offsetWidth   // 强制样式 / 布局结算：让 opacity:0 成为过渡的起始样式
        window.requestAnimationFrame(function () {
          if (activeLayer !== layer) return
          layer.style.opacity = '1'
          fadeOutLayer(previous)
        })
      }

      /** 预解码图片：缓存命中时几乎立即 resolve，未缓存时等真正解码完成，杜绝「换 url 到画出像素」的空窗。
       *  resolve 时把已解码的 img 一并交出去（调用方可以用来建亮度图，见 buildToneMap）。 */
      function loadImage(url) {
        return new Promise(function (resolve, reject) {
          var img = new Image()
          img.onload = function () {
            if (img.decode) {
              img.decode().then(function () { resolve(img) }, function () { resolve(img) })
            } else resolve(img)
          }
          img.onerror = function () { reject(new Error('图片加载失败: ' + url)) }
          img.src = url
        })
      }

      function applyImage(url, preloaded) {
        if (!url) { clearActive(); return }
        var seq = ++applySeq
        return loadImage(url).then(function (img) {
          if (seq !== applySeq) return
          // 刷新色调补偿基准：这里拿到的就是背景层即将显示的那张图，共用同一份解码结果
          toneMap = buildToneMap(img)
          paintOverlay()
          var layer = document.createElement('div')
          layer.className = 'wbg-layer'
          layer.style.backgroundImage = 'url("' + url.replace(/"/g, '%22') + '")'
          crossfade(layer, 'image')
          if (!preloaded) warmNextInQueue()
        })
      }

      /** 一次性探测正在播放的视频首帧是否白场（仅在「首次加载、没有预热结果」时调用一次）。
       *  注意：从 4K 视频取一帧的 drawImage 约 28ms，因此**绝不能每帧做**，只在首帧判断一次；
       *  只有首帧确实是白场才继续找正片起点（≤8 次 seek + 采样）。 */
      function probeStartupWhite(el, url) {
        var c = document.createElement('canvas')
        var cx = c.getContext('2d', { willReadFrequently: true })
        if (!cx || !el.videoWidth) return
        var w = Math.min(el.videoWidth, 64)
        var h = Math.min(el.videoHeight, 36)
        c.width = w
        c.height = h
        var sample = function () {
          try { cx.drawImage(el, 0, 0, w, h) } catch (e) { return false }
          return frameLooksWhite(cx, w, h)
        }
        if (!sample()) return   // 首帧有内容：无需探测，零后续开销
        probeVideoContentStart(el).then(function (skip) {
          if (skip > 0) {
            videoSkipAt.set(url, skip)
            try { el.currentTime = skip } catch (e) { /* 忽略 */ }
          }
          // 探测过程反复 seek 会暂停播放，务必恢复（否则画面停在首帧不动）
          try { el.play() } catch (e) { /* 忽略 */ }
        }, function () { try { el.play() } catch (e) { /* 忽略 */ } })
      }

      function applyVideo(url, preloaded, warmVideo) {
        if (!url) { clearActive(); return }
        var seq = ++applySeq
        // 队列预热时已经建好的 <video> 直接复用：它已经缓冲好数据，切换几乎立刻出画面
        var video = warmVideo || document.createElement('video')
        video.muted = true
        video.autoplay = true
        video.loop = true
        video.setAttribute('playsinline', '')
        video.setAttribute('preload', 'auto')
        // 用 <video> + object-fit: cover 直接铺满，把缩放 / 裁剪交给合成器（GPU）：
        // 之前用 canvas 每帧 drawImage 缩放，1080p 尚可（约 2ms/帧），但 4K 视频单帧要 20–40ms，
        // 帧率被压到 24–28fps；改由合成器处理后，4K 也能跑满 50–60fps。
        video.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;display:block;'
        var live = false
        var layer = null
        var layerInDom = false
        var dispose = function () {
          live = false
          if (activeVideoEl === video) activeVideoEl = null
          releaseVideo(video)
        }
        return new Promise(function (resolve, reject) {
          var onReady = function () {
            video.removeEventListener('loadeddata', onReady)
            video.removeEventListener('error', onFail)
            if (seq !== applySeq) { dispose(); return }
            activeVideoEl = video
            layer = document.createElement('div')
            layer.className = 'wbg-layer'
            layer.appendChild(video)
            layers.set(layer, dispose)
            // 白场片头已探明时先从正片起点开始；seek 会暂停播放，因此 seek 结束后统一起播。
            // 预热用的 <video> 一直是暂停的（预热只缓冲数据、不起播），这里必须显式 play()，
            // 否则复用预热元素时画面会停在首帧不动。
            var kick = function () { try { video.play() } catch (e) { /* 忽略 */ } }
            applyVideoSkip(video, url).then(function () { if (seq === applySeq) kick() })
            // readyState 只说明「数据到了」，不代表合成器手里已经有一帧可以画：
            // 4K / 大文件从 attach + play() 到真正出画面可能要几百毫秒，这段时间露出的
            // 是图层底色（近黑）——这正是「切换时闪一会黑屏、两个视频之间最明显」的主因。
            // 这里等 requestVideoFrameCallback（真的呈现了一帧）再叠化；拿不到就退回计时兜底。
            var firstFrame = function () {
              return new Promise(function (done) {
                var ok = false
                var once = function () { if (ok) return; ok = true; done() }
                if (typeof video.requestVideoFrameCallback !== 'function') { later(once, 260); return }
                try { video.requestVideoFrameCallback(function () { once() }) } catch (e) { later(once, 260) }
                later(once, 1500)   // 兜底：迟迟没有呈现回调也不能让旧壁纸一直挂着
              })
            }
            var enter = function () {
              if (seq !== applySeq || !layers.has(layer)) {
                // 已经被更晚的一次切换（或 clearActive）顶掉：撤掉这个还没进场的图层，
                // 别留下不可见的解码负担，更不能把已清掉的背景重新挂回来
                if (layers.has(layer)) layers.delete(layer)
                if (layerInDom && layer && layer.parentNode) layer.parentNode.removeChild(layer)
                dispose()
                return
              }
              crossfade(layer, 'video')
              if (!preloaded) warmNextInQueue()
            }
            // 先以 opacity:0 入 DOM（视频必须在可见上下文里才会解码 / 呈现首帧），起播，等首帧呈现再进场。
            if (!layerInDom) { bgEl.appendChild(layer); layerInDom = true }
            kick()
            firstFrame().then(function () {
              // 首次加载（没有预热结果）时顺手探一下白场片头，探完再进场
              if (!preloaded && seq === applySeq) probeStartupWhite(video, url)
              enter()
            })
            live = true
            resolve()
          }
          var onFail = function () {
            video.removeEventListener('loadeddata', onReady)
            video.removeEventListener('error', onFail)
            if (layerInDom && layer && layer.parentNode) layer.parentNode.removeChild(layer)
            dispose()
            reject(new Error('视频加载失败: ' + url))
          }
          if (video.readyState >= 2) {
            onReady()
            return
          }
          video.addEventListener('loadeddata', onReady)
          video.addEventListener('error', onFail)
          if (!warmVideo) video.src = url
        })
      }

      /** 场景预览图地址：优先工坊预览图（preview.gif 会动），退回缩略图 */
      function scenePreviewUrlOf(item) {
        if (!item) return ''
        return assetUrlOf(item.previewFile || item.thumbnail)
      }

      /** 场景壁纸（手动选中 / 队列 / 桌面同步）：不做本地渲染，一律显示 WE 自带的工坊预览图
       *  （preview.gif 会动 / preview.jpg）。想要 100% 保真的动态场景：用 WE 的屏幕录制（或
       *  OBS）录成 MP4 再从「自定义上传」导入播放——不采样桌面、不产生任何缓存文件。 */
      function applyScene(item) {
        if (!item) { clearActive(); return }
        var preview = scenePreviewUrlOf(item)
        if (preview) applyImage(preview)
        else clearActive()
      }

      function applyWeb(item) {
        if (!item) { clearActive(); return }
        var entry = String(item.entry || '')
        if (!entry) {
          var fp = String(item.filepath || '')
          var idx = Math.max(fp.lastIndexOf('\\'), fp.lastIndexOf('/'))
          entry = idx >= 0 ? fp.slice(idx + 1) : ''
        }
        if (!entry) return applyImage(assetUrlOf(item.thumbnail))
        var rel = entry.split(/[\\/]/).filter(Boolean).map(function (s) { return encodeURIComponent(s) }).join('/')
        // 网页壁纸的 iframe 必须用**实际**服务地址：配套插件在 8088 被占用时可能
        // 换到别的端口，宿主半会自动发现它并把实际 weBase 放进响应里。
        var base = String(weCache.baseUsed || state.weBase || DEFAULTS.weBase).replace(/\/+$/, '')
        return applyFrame(
          base + '/files/' + item.id + '/' + rel,
          'Wallpaper Engine 网页壁纸 ' + (item.title || item.id),
          'web',
        )
      }

      /** iframe 类壁纸（网页）：插入 DOM 后再设 src，等「已画出内容」的信号再叠化入场。
       *  两个要点：
       *  1. 未插入文档的 iframe 没有浏览上下文——设了 src 也不会加载、load 永不触发、
       *     contentDocument 为 null。旧实现先设 src、等 load 时才插入，于是只能靠 4 秒
       *     兜底定时器插入后才开始加载（网页壁纸因此要等 4 秒以上，且插入瞬间就叠化，
       *     第三方页面还没画出第一帧 → 黑屏）。现在先入 DOM 再设 src，加载零延迟；
       *     图层 opacity 仍为 0，所以提前入 DOM 不会提前露出内容。
       *  2. 网页壁纸的 WE 兼容垫片（由 WE API 的 /files 路由注入）在真正画出内容时
       *     postMessage 上报，此时立刻叠化最准；没有垫片时退化为 load + 500ms。 */
      function applyFrame(url, title, kind) {
        var seq = ++applySeq
        var origin = ''
        try { origin = new URL(url, location.href).origin } catch (e) { origin = '' }
        var iframe = document.createElement('iframe')
        iframe.setAttribute('scrolling', 'no')
        iframe.setAttribute('title', title)
        // 网页壁纸常自带 BGM / 音效，没有 autoplay 授权时 play() 被拒，部分壁纸会卡在初始化
        iframe.setAttribute('allow', 'autoplay; fullscreen')
        iframe.setAttribute('allowfullscreen', '')
        Object.assign(iframe.style, {
          position: 'absolute', top: '0', left: '0',
          width: '100%', height: '100%', border: '0',
        })
        var layer = document.createElement('div')
        layer.className = 'wbg-layer'
        layer.appendChild(iframe)
        var detach = null   // 移除垫片消息监听（图层被清理时也要摘掉，否则快速切换会累积监听器）
        layers.set(layer, function () {
          if (detach) detach()
          try { iframe.setAttribute('src', 'about:blank') } catch (e) { /* 忽略 */ }
        })
        return new Promise(function (resolve) {
          var done = false
          var onMessage = null
          var gotShim = false
          detach = function () {
            if (onMessage) { window.removeEventListener('message', onMessage); onMessage = null }
          }
          var finish = function () {
            if (done) return
            done = true
            detach()
            if (seq !== applySeq) {
              try { iframe.setAttribute('src', 'about:blank') } catch (e) { /* 忽略 */ }
              return
            }
            crossfade(layer, kind)
            resolve()
            warmNextInQueue()   // 叠化已开始，顺手把下一张也预热好
          }
          onMessage = function (ev) {
            if (origin && ev.origin !== origin) return
            var d = ev.data
            if (!d || d.__wbg !== 1) return
            gotShim = true
            if (d.type === 'painted') finish()
            else if (d.type === 'error' && d.payload) {
              // 壁纸自身脚本报错（跨域页面只能靠垫片转发），留在控制台便于排查黑屏
              try { console.warn('[dsh-wallpaper-bg] 网页壁纸 ' + title + ' 报错：' + d.payload.message) } catch (e) { /* 忽略 */ }
            }
          }
          window.addEventListener('message', onMessage)
          // 先入 DOM（此时图层透明）再设 src：iframe 立刻开始加载
          bgEl.appendChild(layer)
          // 没有垫片（旧版 WE API 服务 / 第三方页面）时的兜底：load 后再留一点渲染时间
          iframe.addEventListener('load', function () { later(finish, 500) })
          iframe.setAttribute('src', url)
          later(finish, 8000)   // 总兜底：绝不让旧壁纸一直挂着
          // 一条 __wbg 消息都收不到 → WE API 服务多半还是旧版（没有属性垫片与 ../ 路径兜底），
          // 这正是网页壁纸黑屏 / 只剩角色像竖屏壁纸的常见原因，提示一次便于用户自查
          later(function () {
            if (gotShim || shimHinted || !/\/files\/\d+\//.test(url)) return
            shimHinted = true
            try {
              console.info('[dsh-wallpaper-bg] 未收到网页壁纸兼容垫片上报：WE API 服务可能是旧版本，'
                + '网页壁纸可能黑屏或缺少背景。升级到新版 dsh-wallpaper-engine-api 插件，或在 '
                + 'https://github.com/nishuoyang/wallpaper-engine-api 更新后重启旧服务即可。')
            } catch (e) { /* 忽略 */ }
          }, 2500)
          // 网页壁纸的帧率由页面自身控制（宿主无法限帧）；背景层 pointer-events:none 不拦截交互
        })
      }

      function isDarkTheme() {
        return !!(document.body && document.body.hasAttribute('data-ds-dark-theme'))
      }

      // ---------- 视口色调补偿（窗口缩放时界面颜色不跟着漂移） ----------
      // 背景层是 background-size:cover：窗口尺寸一变，可见裁剪区就换成另一块源图；
      // 而本插件把 DSH 的表面全改成了半透明（bg-base 全透明，layer-1/2 与侧栏 0.5–0.62），
      // 于是界面的实际颜色 = 表面色 × α + 壁纸可见区均值 × (1−α)，会跟着裁剪区的平均亮度
      // 一起漂移：窗口缩小时界面略微变暗、拉回原尺寸又精确复原（裁剪复原 → 颜色复原）。
      // 修法不是把界面糊成不透明，而是给壁纸算一张 32×32 的亮度图，按当前视口把「可见
      // 裁剪区」的均值积出来，反推雾层 / 遮罩的 alpha，使合成结果恒等于「整张壁纸都可见」
      // 时的色调。只改一个 background-color 的 alpha（合成器层面），不碰背景层的像素、
      // 不给它挂 filter，画质与视频帧率都不受影响。
      var TONE_GRID = 32
      var TONE_MAX_ADJUST = 0.22   // 雾层 alpha 最大补偿量；正常壁纸需要 < 0.15，超出就不追了
      var toneMap = null           // { w, h, lum: Float32Array, all: number }
      var toneRaf = 0
      var toneSeq = 0              // 异步补算的作废标记（换壁纸 / 清空背景时作废在途结果）

      /** 把已解码的图缩到 32×32 取亮度；画布被跨域图污染时抛 → 返回 null */
      function toneMapFrom(img) {
        try {
          var w = img.naturalWidth || img.width
          var h = img.naturalHeight || img.height
          if (!w || !h) return null
          var c = document.createElement('canvas')
          c.width = TONE_GRID
          c.height = TONE_GRID
          var cx = c.getContext('2d', { willReadFrequently: true })
          if (!cx) return null
          cx.drawImage(img, 0, 0, TONE_GRID, TONE_GRID)
          var data = cx.getImageData(0, 0, TONE_GRID, TONE_GRID).data
          var lum = new Float32Array(TONE_GRID * TONE_GRID)
          var sum = 0
          for (var i = 0, p = 0; i < lum.length; i++, p += 4) {
            // Rec.709 亮度：与半透明表面相混时，决定「看起来多亮」的就是这个量
            var v = 0.2126 * data[p] + 0.7152 * data[p + 1] + 0.0722 * data[p + 2]
            lum[i] = v
            sum += v
          }
          return { w: w, h: h, lum: lum, all: sum / lum.length }
        } catch (e) {
          return null
        }
      }

      /** 壁纸解码后建一次亮度图。
       *  同源（/asset、blob、本地）一次就成；跨域的内置 Unsplash 图会把 canvas 标脏，
       *  这时再取一份带 CORS 的副本补算一次（同一 URL，命中 HTTP 缓存，不会真的多下一遍）。
       *  该源不支持 CORS 就放弃补偿，行为与旧版完全一致。 */
      function buildToneMap(img) {
        var tm = toneMapFrom(img)
        if (tm) return tm
        var url = (img && img.src) || ''
        if (!url) return null
        var seq = ++toneSeq
        var probe = new Image()
        probe.crossOrigin = 'anonymous'
        probe.onload = function () {
          if (seq !== toneSeq) return    // 已经换过壁纸 / 清空过背景
          var tm2 = toneMapFrom(probe)
          if (!tm2) return
          toneMap = tm2
          paintOverlay()
        }
        probe.onerror = function () { /* 该源没有 CORS 头：这条壁纸不补偿 */ }
        probe.src = url
        return null
      }

      /** 按 cover 的映射关系，积出「当前视口能看见的那块源图」的平均亮度 */
      function visibleMean(tm) {
        // clientWidth/Height 与 position:fixed 元素的包含块一致（都扣掉经典滚动条），
        // innerWidth 会把滚动条算进来，宽高比偏一点就会让补偿量算错。
        var de = document.documentElement
        var fw = (de && de.clientWidth) || window.innerWidth || 1   // 背景层自己的盒子 = 整个视口
        var fh = (de && de.clientHeight) || window.innerHeight || 1
        // cover 用「层的盒子」算缩放比；「安全放大」把整层 scale 了 (1+z)（origin 居中），
        // 可见区域同比缩小，所以可见源区域要按缩小后的尺寸积。
        var z = Math.min(10, Math.max(0, Number(state && state.safeZoom) || 0)) / 100
        var vw = fw / (1 + z)
        var vh = fh / (1 + z)
        var k = Math.max(fw / tm.w, fh / tm.h)   // cover 缩放比
        var sw = vw / k                          // 可见源区域（源图像素）
        var sh = vh / k
        var x0 = (tm.w - sw) / 2                 // background-position:center center
        var y0 = (tm.h - sh) / 2
        var cw = tm.w / TONE_GRID
        var ch = tm.h / TONE_GRID
        var sum = 0
        var weight = 0
        for (var gy = 0; gy < TONE_GRID; gy++) {
          var oy = Math.min(gy * ch + ch, y0 + sh) - Math.max(gy * ch, y0)
          if (oy <= 0) continue
          for (var gx = 0; gx < TONE_GRID; gx++) {
            var ox = Math.min(gx * cw + cw, x0 + sw) - Math.max(gx * cw, x0)
            if (ox <= 0) continue
            var wgt = ox * oy
            sum += tm.lum[gy * TONE_GRID + gx] * wgt
            weight += wgt
          }
        }
        return weight > 0 ? sum / weight : tm.all
      }

      // ---------- 设置弹窗自适应表面（P2） ----------
      // P0 给弹窗固定 0.86 的 alpha，能覆盖纯黑/纯白极端，但中间调壁纸本可以更透。
      // 这里复用上面的 32×32 亮度图，按弹窗矩形取「最不利的 10% 分位」（浅色取最暗、深色取最亮），
      // 反推仍满足 4.6:1 的最小 alpha（0.82–0.90）；没有亮度图（视频 / 网页 / 跨域）时保持 .86。
      var DIALOG_ALPHA_MIN = 0.82
      var DIALOG_ALPHA_MAX = 0.90
      var DIALOG_TARGET_CONTRAST = 4.6
      // 壁纸设置页加宽的上限 / 右侧留白（anchorDialogLeft 用）
      var DIALOG_WIDE_MAX = 1400
      // 折叠线（.wbg-split）占的宽度：算加宽量时要一起算，主栏才不会差这 11px
      var SPLIT_W = 11
      var DIALOG_GUTTER = 16
      // 弹窗下面还垫着 DSH 的 --dsw-alias-bg-mask-1（浅色约 23.5% 黑、深色 50% 黑）；
      // 面板实际压的是「被遮罩压暗后的壁纸」，算 alpha 时先按这个比例把亮度折掉。
      var DIALOG_MASK_ALPHA = { light: 0.235, dark: 0.5 }
      var dialogToneRaf = 0
      var reanchorRaf = 0
      var DIALOG_SURFACE = { light: [255, 249, 253], dark: [30, 22, 38] }
      var DIALOG_TEXTS = {
        light: [[79, 91, 115], [82, 93, 115], [76, 88, 114]],   // tertiary / caption / secondary
        dark: [[163, 174, 199], [179, 190, 214], [182, 193, 217]],
      }

      function srgbToLinear(v) {
        v = Math.min(255, Math.max(0, v)) / 255
        return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
      }
      function relativeLuminance(rgb) {
        return 0.2126 * srgbToLinear(rgb[0]) + 0.7152 * srgbToLinear(rgb[1]) + 0.0722 * srgbToLinear(rgb[2])
      }
      function contrastRatio(a, b) {
        var la = relativeLuminance(a)
        var lb = relativeLuminance(b)
        return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
      }

      /** 把弹窗的视口矩形映射回源图网格；与 visibleMean 一样按 cover + 安全放大换算。 */
      function dialogSourceRect(tm, rect) {
        var de = document.documentElement
        var fw = (de && de.clientWidth) || window.innerWidth || 1
        var fh = (de && de.clientHeight) || window.innerHeight || 1
        var z = Math.min(10, Math.max(0, Number(state && state.safeZoom) || 0)) / 100
        var scale = 1 + z
        var k = Math.max(fw / tm.w, fh / tm.h)
        var ox = (fw - tm.w * k) / 2
        var oy = (fh - tm.h * k) / 2
        function sx(x) { var lx = (x - fw / 2) / scale + fw / 2; return (lx - ox) / k }
        function sy(y) { var ly = (y - fh / 2) / scale + fh / 2; return (ly - oy) / k }
        return {
          x0: Math.max(0, Math.min(tm.w, Math.min(sx(rect.left), sx(rect.right)))),
          x1: Math.max(0, Math.min(tm.w, Math.max(sx(rect.left), sx(rect.right)))),
          y0: Math.max(0, Math.min(tm.h, Math.min(sy(rect.top), sy(rect.bottom)))),
          y1: Math.max(0, Math.min(tm.h, Math.max(sy(rect.top), sy(rect.bottom)))),
        }
      }

      /** 弹窗覆盖区域的加权分位亮度：浅色取 p10（最暗），深色取 p90（最亮）。 */
      function dialogLumaStat(tm, rect, dark) {
        var src = dialogSourceRect(tm, rect)
        if (src.x1 - src.x0 < 1 || src.y1 - src.y0 < 1) return tm.all
        var cw = tm.w / TONE_GRID
        var ch = tm.h / TONE_GRID
        var gx0 = Math.max(0, Math.floor(src.x0 / cw))
        var gx1 = Math.min(TONE_GRID - 1, Math.ceil(src.x1 / cw) - 1)
        var gy0 = Math.max(0, Math.floor(src.y0 / ch))
        var gy1 = Math.min(TONE_GRID - 1, Math.ceil(src.y1 / ch) - 1)
        var vals = []
        for (var gy = gy0; gy <= gy1; gy++) {
          for (var gx = gx0; gx <= gx1; gx++) {
            var ox = Math.min(gx * cw + cw, src.x1) - Math.max(gx * cw, src.x0)
            var oy = Math.min(gy * ch + ch, src.y1) - Math.max(gy * ch, src.y0)
            if (ox > 0 && oy > 0) vals.push({ v: tm.lum[gy * TONE_GRID + gx], w: ox * oy })
          }
        }
        if (!vals.length) return tm.all
        vals.sort(function (a, b) { return a.v - b.v })
        var total = 0
        vals.forEach(function (x) { total += x.w })
        var target = (dark ? 0.9 : 0.1) * total
        var sum = 0
        for (var i = 0; i < vals.length; i++) {
          sum += vals[i].w
          if (sum >= target) return vals[i].v
        }
        return vals[vals.length - 1].v
      }

      /** 在 0.82–0.90 里找满足 4.6:1 的最小 alpha；都不过就取 0.90。 */
      function dialogAlphaFor(bgLum, dark) {
        var surface = dark ? DIALOG_SURFACE.dark : DIALOG_SURFACE.light
        var texts = dark ? DIALOG_TEXTS.dark : DIALOG_TEXTS.light
        for (var i = 0; i <= 16; i++) {
          var a = DIALOG_ALPHA_MIN + (DIALOG_ALPHA_MAX - DIALOG_ALPHA_MIN) * i / 16
          var comp = surface.map(function (v) { return Math.round(v * a + bgLum * (1 - a)) })
          var ok = texts.every(function (t) { return contrastRatio(t, comp) >= DIALOG_TARGET_CONTRAST })
          if (ok) return Math.round(a * 100) / 100
        }
        return DIALOG_ALPHA_MAX
      }

      function settingsDialogNode() {
        var dlg = document.querySelector('[role="dialog"][data-wbg-settings]')
        if (dlg) return dlg
        // 只在弹窗里找面板：同一个 .wbg-panel 现在也会出现在左侧栏「壁纸」主页面里，
        // 不能把主页面误当成设置弹窗去加宽 / 调对比度。
        var panel = document.querySelector('[role="dialog"] .wbg-panel')
        return panel && typeof panel.closest === 'function' ? panel.closest('[role="dialog"]') : null
      }

      // ---------- 壁纸设置页加宽：折叠会收回宽度，展开只往右长 ----------
      // 宿主把设置弹窗水平居中。直接加宽 Δ 会让左边界左移 Δ/2 —— 左侧导航跟着挪，切到别的设置页
      // 又要挪回来，鼠标得来回跑。所以分两步：
      //   1) 加宽量先被「视口右边界 − 宿主原本的左边界 − 16」夹住，往右长也不会顶出屏幕；
      //      这条夹取同时保证 margin 补偿不会把外框撑宽过视口（grow ≤ 原左边界 − 16）。
      //   2) 用 margin-left 记补偿：居中布局里 margin 只顶一半（m = grow），absolute/fixed 里全额生效
      //      （m = grow/2），两种都恰好把左边界钉住。margin 与 width 共用一条过渡，动画每一帧都成立。
      // 不用 position:relative + left：那会给弹窗里的 fixed 弹层再造一个包含块，属副作用。
      function resetWideDialog(dlg) {
        if (!dlg) return
        dlg.removeAttribute('data-wbg-wide')
        dlg.style.removeProperty('--wbg-dlg-w')
        dlg.style.removeProperty('margin-left')
        dlg.style.removeProperty('left')
      }

      /** 以折叠线为折痕加宽：只加「侧栏 + 折叠线」那么多，主栏宽度在展开 / 折叠两个状态下完全一致 */
      function anchorDialogLeft(dlg, extra) {
        if (!dlg) return false
        resetWideDialog(dlg)
        if (!(extra >= 24)) return false
        var natural = dlg.getBoundingClientRect()
        var room = Math.min(DIALOG_WIDE_MAX, window.innerWidth - natural.left - DIALOG_GUTTER) - natural.width
        var grow = Math.min(extra, room)
        if (grow < 24) return false
        // 居中布局：left = (C − W − m)/2 + m = (C − W)/2 + m/2，所以 m = grow 时左边界恰好回到 (C − W0)/2；
        // absolute 布局：m 全额生效，取 grow/2。两个值都能直接算，过渡期间不用再量（量到的也是中间值）。
        var cs = window.getComputedStyle(dlg)
        var positioned = cs.position === 'absolute' || cs.position === 'fixed'
        var shift = positioned ? Math.round(grow / 2) : Math.round(grow)
        dlg.setAttribute('data-wbg-wide', '')
        // 取整：半分位会让中文落到半像素上（Chromium 下看着发虚、像小了一号）
        dlg.style.setProperty('--wbg-dlg-w', Math.round(natural.width + grow) + 'px')
        dlg.style.setProperty('margin-left', shift + 'px')
        return true
      }

      /** 窗口尺寸变化后重算一次（加宽量按视口右边界夹过，窗口一变就得重来） */
      // 拖拽窗口时 resize 会连着来几十次，而 anchorDialogLeft 要读好几次布局：合到一帧里只算最后一次。
      function reanchorWideDialog() {
        if (reanchorRaf) return
        reanchorRaf = window.requestAnimationFrame(function () {
          reanchorRaf = 0
          var dlg = settingsDialogNode()
          if (dlg && dlg.getAttribute('data-wbg-wide') !== null) anchorDialogLeft(dlg)
        })
      }
      function applyDialogTone() {
        dialogToneRaf = 0
        var dlg = settingsDialogNode()
        if (!dlg) return
        if (!toneMap) {
          // 视频 / 网页 / 跨域图没有亮度图：退回 CSS 的 .86 保底
          dlg.style.removeProperty('--wbg-dialog-alpha')
          return
        }
        var rect = dlg.getBoundingClientRect()
        if (!rect.width || !rect.height) return
        var dark = isDarkTheme()
        var bgLum = dialogLumaStat(toneMap, rect, dark) * (1 - (dark ? DIALOG_MASK_ALPHA.dark : DIALOG_MASK_ALPHA.light))
        dlg.style.setProperty('--wbg-dialog-alpha', String(dialogAlphaFor(bgLum, dark)))
      }

      function scheduleDialogTone() {
        if (dialogToneRaf) return
        dialogToneRaf = window.requestAnimationFrame(applyDialogTone)
      }

      /** 名义浓度（0–100）→ 实际用于合成的 alpha（0–1）；需要时按可见裁剪区补偿 */
      function overlayAlpha(base, dark) {
        var a = Math.min(1, Math.max(0, base / 100))
        // 原生背景模式（用户要的就是完整露出的壁纸）与无亮度图（视频 / 网页 / 跨域）不补偿
        if (!toneMap || (state && state.nativeBackground)) return a
        // 「背景亮度」是挂在背景层上的 brightness()，会等比缩放可见亮度；
        // 参考值与可见值一起乘，补偿量才不会被这个滑杆带偏（blur 不改变均值，不影响）。
        var b = Math.min(150, Math.max(50, Number(state && state.brightness) || 100)) / 100
        var m = visibleMean(toneMap) * b
        var all = toneMap.all * b
        var next
        if (dark) {
          // 深色：黑色遮罩压暗壁纸 → 合成亮度 = (1−a)·m
          if (m < 0.5) return a
          next = 1 - ((1 - a) * all) / m
        } else {
          // 浅色：白色雾层提亮壁纸 → 合成亮度 = a·255 + (1−a)·m
          var target = a * 255 + (1 - a) * all
          if (255 - m < 0.5) return a
          next = (target - m) / (255 - m)
        }
        if (!isFinite(next)) return a
        var out = Math.min(Math.min(1, a + TONE_MAX_ADJUST), Math.max(Math.max(0, a - TONE_MAX_ADJUST), next))
        // 收一下小数位：拖动窗口时每帧写一次 style，避免长尾浮点数白白触发样式失效
        return Math.round(out * 1000) / 1000
      }

      function paintOverlay() {
        if (!state) return
        var dark = isDarkTheme()
        var base = state.nativeBackground
          ? 0
          : Math.min(100, Math.max(0, Number(dark ? state.overlayOpacity : state.lightFog) || 0))
        overlayEl.style.background = (dark ? 'rgba(0,0,0,' : 'rgba(255,255,255,') + overlayAlpha(base, dark) + ')'
        // 壁纸 / 主题 / 窗口尺寸 / 亮度变化后，重算一次弹窗的自适应 alpha（rAF 合帧）
        scheduleDialogTone()
      }

      /** 缩放 / 拖动窗口时按帧合并重算：一次只积 32×32 个格子，开销可忽略 */
      function scheduleTone() {
        if (!toneMap || toneRaf) return
        toneRaf = window.requestAnimationFrame(function () {
          toneRaf = 0
          paintOverlay()
        })
      }

      function applyOverlay() {
        // 深色外观 → 黑色压暗遮罩；浅色外观 → 半透明白色雾层（类侧边栏雾感，垫在背景与内容之间提升细字可读性）。
        // 实际 alpha 由 overlayAlpha 补偿：窗口缩放改变可见裁剪区时，界面的合成色调保持不变。
        paintOverlay()
      }
      function setFilter(blurPx, brightnessPct) {
        var blur = Math.min(20, Math.max(0, Number(blurPx) || 0))
        var brightness = Math.min(150, Math.max(50, Number(brightnessPct) || 100))
        // 关键：恒等滤镜（blur(0px) brightness(100%)）并不是「无操作」——它会让背景层无法走
        // GPU 合成，4K 视频实测从 60fps 掉到 22fps。只有真的需要模糊 / 调亮度时才挂 filter。
        bgEl.style.filter = (blur === 0 && brightness === 100)
          ? ''
          : 'blur(' + blur + 'px) brightness(' + brightness + '%)'
        // 亮度会等比缩放背景的可见亮度 → 补偿量要跟着重算（blur 不改均值，无需重算）
        paintOverlay()
      }
      function setZoom(v) {
        var z = Math.min(10, Math.max(0, Number(v) || 0))
        bgEl.style.transform = z > 0 ? 'scale(' + (1 + z / 100) + ')' : ''
        // 放大改变了可见裁剪区 → 顺便重算一次补偿
        paintOverlay()
      }
      function disposeLayer() {
        clearActive()
        clearPreload()
        overlayEl.remove()
        bgEl.remove()
      }

      // ---------- 状态（localStorage 持久化） ----------
      var state = loadState()
      applySurfaceMode()   // 首帧就按持久化的原生背景开关铺好表面覆盖
      var listeners = new Set()
      function loadState() {
        try {
          var raw = localStorage.getItem(SETTINGS_KEY)
          var parsed = raw ? JSON.parse(raw) : {}
          var merged = Object.assign({}, DEFAULTS, parsed)
          // 迁移：旧默认端口 8080（被 Jenkins 占用）→ 新默认 8088
          if (merged.weBase === 'http://127.0.0.1:8080') merged.weBase = DEFAULTS.weBase
          // 配色只认登记过的三档固定预设、classic 与 custom；旧存档 / 手改出来的未知值退回默认
          if (!PALETTE_TOKENS[merged.palette] && merged.palette !== 'classic' && merged.palette !== 'custom') merged.palette = DEFAULTS.palette
          merged.paletteStop = normalizeThemeStop(merged.paletteStop)
          return merged
        } catch (e) {
          return Object.assign({}, DEFAULTS)
        }
      }
      function saveState() {
        try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(state)) } catch (e) { /* 忽略 */ }
      }
      function emit() { listeners.forEach(function (fn) { fn() }) }
      function subscribe(fn) {
        listeners.add(fn)
        return function () { listeners.delete(fn) }
      }
      function setState(patch) {
        var wasNativeBackground = !!state.nativeBackground
        var wasPalette = state.palette
        var wasPaletteStop = normalizeThemeStop(state.paletteStop)
        var wasPanelTranslucent = !!state.panelTranslucent
        if (Object.prototype.hasOwnProperty.call(patch, 'paletteStop')) {
          patch = Object.assign({}, patch, { paletteStop: normalizeThemeStop(patch.paletteStop) })
        }
        var patchKeys = Object.keys(patch)
        // 只动外观 / 纯界面开关的控件直接改当前图层；applyNow 会重新加载壁纸并交叉淡入，拖滑杆或开「标题区快捷开关」时会闪。
        // headerQuickToggle 只影响标题区渲不渲染胶囊开关，跟壁纸无关，必须留在这条快路径里。
        var appearanceOnlyKeys = ['palette', 'paletteStop', 'nativeBackground', 'headerQuickToggle', 'panelTranslucent', 'sideOpen', 'sideWidth', 'overlayOpacity', 'lightFog', 'blur', 'brightness', 'safeZoom']
        var appearanceOnly = patchKeys.length > 0 && patchKeys.every(function (key) {
          return appearanceOnlyKeys.indexOf(key) >= 0
        })
        state = Object.assign({}, state, patch)
        // 自定义配色且仍是 custom：只换 body 变量；首次从预设切到 custom 时交给 applySurfaceMode 一次完成。
        if (wasPalette === 'custom' && state.palette === 'custom' && wasPaletteStop !== state.paletteStop) {
          applyCustomThemeVars(state.paletteStop)
        }
        if (wasNativeBackground !== !!state.nativeBackground || wasPalette !== state.palette || wasPanelTranslucent !== !!state.panelTranslucent) applySurfaceMode()
        saveState()
        emit()
        if (appearanceOnly) {
          if (patchKeys.some(function (key) {
            return key === 'nativeBackground' || key === 'overlayOpacity' || key === 'lightFog'
          })) applyOverlay()
          if (patchKeys.indexOf('blur') >= 0 || patchKeys.indexOf('brightness') >= 0) {
            setFilter(state.blur, state.brightness)
          }
          if (patchKeys.indexOf('safeZoom') >= 0) setZoom(state.safeZoom)
          return
        }
        applyNow().catch(function () { /* 保持当前背景 */ })
      }

      // ---------- 宿主代理调用（同源 fetch） ----------
      function weApiCall(args) {
        var q = new URLSearchParams()
        q.set('action', args.endpoint === 'current' ? 'current' : 'wallpapers')
        if (args.base) q.set('base', args.base)
        if (args.refresh) q.set('refresh', '1')
        // 跟随哪台显示器（设置面板的「跟随显示器」）：auto 就交给服务端判定，别把 auto 传下去
        if (args.monitor && String(args.monitor) !== 'auto') q.set('monitor', String(args.monitor))
        return fetch('/dsh-wallpaper-bg/we?' + q.toString()).then(function (r) { return r.json() })
      }

      /** 拉取一次当前桌面壁纸（只读），并记录到 weCache（供同步状态行 / 显示器下拉显示）
       *  服务端 0.5.1 起会返回 monitor / monitorSource / monitors[]（旧服务只有 current，此时
       *  monitors 为空数组 → 面板不显示显示器下拉，行为与旧版一致）。 */
      function syncCurrent(refresh) {
        return weApiCall({
          endpoint: 'current', base: state.weBase, refresh: refresh, monitor: state.syncMonitor,
        }).then(function (res) {
          if (res && res.ok) {
            if (typeof res.weBase === 'string' && res.weBase) weCache.baseUsed = res.weBase
            weCache.monitor = res.monitor || ''
            weCache.monitorSource = res.monitorSource || ''
            weCache.monitors = Array.isArray(res.monitors) ? res.monitors : []
            if (res.current) {
              weCache.current = res.current
              weCache.currentAt = Date.now()
            }
            emit()   // 状态行 / 显示器下拉随同步结果刷新（面板读的是 weCache）
          }
          return res && res.ok && res.current ? res.current : null
        })
      }

      // ---------- IndexedDB（自定义上传持久化） ----------
      var dbPromise = null
      function openDb() {
        if (dbPromise) return dbPromise
        dbPromise = new Promise(function (resolve, reject) {
          // v2：新增 thumbs 仓（视频首帧缩略图）。缩略图只影响面板网格的显示尺寸，
          // 存的是同一张 320px JPEG —— 落库只是省掉「每次刷新重新解码整个视频」的重复劳动。
          var req = indexedDB.open('dsh-wallpaper-bg', 2)
          req.onupgradeneeded = function () {
            var db = req.result
            if (!db.objectStoreNames.contains('uploads')) db.createObjectStore('uploads', { keyPath: 'id' })
            if (!db.objectStoreNames.contains('thumbs')) db.createObjectStore('thumbs', { keyPath: 'id' })
          }
          req.onsuccess = function () { resolve(req.result) }
          req.onerror = function () { reject(req.error || new Error('IndexedDB 打开失败')) }
        })
        return dbPromise
      }
      async function idbList() {
        var db = await openDb()
        return new Promise(function (resolve, reject) {
          var tx = db.transaction('uploads', 'readonly')
          var rq = tx.objectStore('uploads').getAll()
          rq.onsuccess = function () { resolve((rq.result || []).sort(function (a, b) { return b.createdAt - a.createdAt })) }
          rq.onerror = function () { reject(rq.error) }
        })
      }
      async function idbGet(id) {
        var db = await openDb()
        return new Promise(function (resolve, reject) {
          var tx = db.transaction('uploads', 'readonly')
          var rq = tx.objectStore('uploads').get(id)
          rq.onsuccess = function () { resolve(rq.result || null) }
          rq.onerror = function () { reject(rq.error) }
        })
      }
      async function idbPut(rec) {
        var db = await openDb()
        return new Promise(function (resolve, reject) {
          var tx = db.transaction('uploads', 'readwrite')
          tx.objectStore('uploads').put(rec)
          tx.oncomplete = function () { resolve() }
          tx.onerror = function () { reject(tx.error) }
        })
      }
      async function idbRemove(id) {
        var db = await openDb()
        return new Promise(function (resolve, reject) {
          var tx = db.transaction('uploads', 'readwrite')
          tx.objectStore('uploads').delete(id)
          tx.oncomplete = function () { resolve() }
          tx.onerror = function () { reject(tx.error) }
        })
      }

      // ---------- 缩略图持久化（thumbs 仓）：生成一次，之后刷新直接复用 ----------
      async function idbGetThumb(id) {
        try {
          var db = await openDb()
          return await new Promise(function (resolve, reject) {
            var tx = db.transaction('thumbs', 'readonly')
            var rq = tx.objectStore('thumbs').get(id)
            rq.onsuccess = function () {
              var rec = rq.result
              resolve(rec && rec.blob ? rec.blob : null)
            }
            rq.onerror = function () { reject(rq.error) }
          })
        } catch (e) {
          return null   // 读库失败按「没有缩略图」处理，退回重新生成
        }
      }
      async function idbPutThumb(id, blob) {
        try {
          var db = await openDb()
          await new Promise(function (resolve, reject) {
            var tx = db.transaction('thumbs', 'readwrite')
            tx.objectStore('thumbs').put({ id: id, blob: blob, createdAt: Date.now() })
            tx.oncomplete = function () { resolve() }
            tx.onerror = function () { reject(tx.error) }
          })
        } catch (e) { /* 落库失败不影响本次显示 */ }
      }
      async function idbRemoveThumb(id) {
        try {
          var db = await openDb()
          await new Promise(function (resolve, reject) {
            var tx = db.transaction('thumbs', 'readwrite')
            tx.objectStore('thumbs').delete(id)
            tx.oncomplete = function () { resolve() }
            tx.onerror = function () { reject(tx.error) }
          })
        } catch (e) { /* 忽略 */ }
      }

      // ---------- 播放队列：定时切到下一张（循环，自定义与 WE 两个队列共用） ----------
      var queueTimer = null
      function clearQueueTimer() {
        if (queueTimer) {
          window.clearTimeout(queueTimer)
          queueTimer = null
        }
      }
      /** 当前来源对应的队列快照（无队列则返回 null） */
      function queueStateFor(source) {
        if (source === 'custom') {
          return { enabled: !!state.queueEnabled, list: state.customQueue || [], index: Number(state.queueIndex) || 0, indexKey: 'queueIndex' }
        }
        if (source === 'we') {
          return { enabled: !!state.weQueueEnabled, list: state.weQueue || [], index: Number(state.weQueueIndex) || 0, indexKey: 'weQueueIndex' }
        }
        return null
      }
      function scheduleQueueNext() {
        clearQueueTimer()
        clearWarmTimers()
        var source = state.source
        var qs = queueStateFor(source)
        if (!qs || !qs.enabled || qs.list.length < 2) return
        var durMin = Math.min(10, Math.max(1, Number(state.queueDurationMin) || 5))
        var indexKey = qs.indexKey
        // 停留期一开始先「拉取」预热：网络大图 / 视频有几分钟时间慢慢下载
        warmQueueNext(source, qs)
        // 切换前 30 秒再预热一次：这次带着解码 / 复用，保证叠化几乎立刻开始
        var aheadIn = durMin * 60000 - PRELOAD_AHEAD_MS
        if (aheadIn > 1000) {
          warmDecodeTimer = window.setTimeout(function () {
            warmDecodeTimer = null
            if (state.source !== source) return
            var qs3 = queueStateFor(source)
            if (!qs3 || !qs3.enabled || qs3.list.length < 2) return
            warmQueueNext(source, qs3)
          }, aheadIn)
        }
        queueTimer = window.setTimeout(function () {
          queueTimer = null
          if (state.source !== source) return
          var qs2 = queueStateFor(source)
          if (!qs2 || !qs2.enabled || qs2.list.length < 2) return
          var patch = {}
          patch[indexKey] = (qs2.index + 1) % qs2.list.length
          setState(patch)
        }, durMin * 60000)
      }

      /** 预热当前队列的下一张（非队列场景调用无副作用） */
      function warmNextInQueue() {
        var source = state.source
        var qs = queueStateFor(source)
        if (!qs || !qs.enabled || qs.list.length < 2) return
        warmQueueNext(source, qs)
      }

      /** 把队列里「下一个」壁纸预取好；已在预热中 / 已预热则直接复用 */
      function warmQueueNext(source, qs) {
        var nextIdx = (qs.index + 1) % qs.list.length
        var nextId = qs.list[nextIdx]
        if (nextId === undefined || nextId === null || nextId === '') return
        preloadWallpaper(source, String(nextId))
      }

      // ---------- 背景应用（解析来源 → 驱动渲染层） ----------
      var weCache = { list: null, current: null, currentAt: 0, monitor: '', monitorSource: '', monitors: [], baseUsed: '', lastRequestedBase: '', discovered: false }
      // 宿主半能力（一次性探测）：/health 的 monitorForward = 宿主半会不会把 monitor 透传给
      // WE API 服务。宿主半随 dsh 启动加载，改完需要重启 dsh 才生效——探测到不支持时就如实提示，
      // 而不是让用户点了下拉却毫无反应。
      var hostCaps = { monitorForward: false, probed: false }
      function probeHostCaps() {
        if (hostCaps.probed) return
        hostCaps.probed = true
        fetch('/dsh-wallpaper-bg/health').then(function (r) { return r.json() }).then(function (res) {
          hostCaps.monitorForward = !!(res && res.monitorForward)
          emit()
        }).catch(function () { /* 探测失败按「不支持」处理（旧宿主半没有该路由） */ })
      }
      /** 吸收一次 WE 列表响应：缓存列表与实际基地址（宿主半可能经插件自动发现换了端口） */
      function noteWeList(res) {
        if (!res || !res.ok) return
        weCache.list = res.wallpapers || []
        weCache.discovered = res.discovered === true
        if (typeof res.weBase === 'string' && res.weBase) weCache.baseUsed = res.weBase
      }
      var applyToken = 0
      async function applyNow() {
        var token = ++applyToken
        clearQueueTimer()
        // 注意：这里不能清掉预热结果——队列推进常常先触发一次无关的 setState（同样会走到本函数），
        // 预热好的「下一张」必须留到真正被消费时才作废，否则每张都要重新下载 / 解码。
        applyOverlay()
        setFilter(state.blur, state.brightness)
        setZoom(state.safeZoom)
        if (state.source === 'builtin') {
          var w = BUILTIN_ITEMS.find(function (x) { return x.id === state.wallpaperId }) || FALLBACK_ITEM
          if (token === applyToken) {
            applyImage(w.url).catch(function () {
              // 本地 full 缺失（旧包 / 资源未发布）时回退 Unsplash
              if (token !== applyToken) return
              applyImage(w.remoteUrl).catch(function () { /* 保持当前背景 */ })
            })
          }
          return
        }
        if (state.source === 'custom') {
          var q = state.customQueue || []
          if (state.queueEnabled && q.length) {
            var qIdx = Math.min(Math.max(0, Number(state.queueIndex) || 0), q.length - 1)
            var qid = q[qIdx]
            if (qid) {
              // 队列项：优先用停留期已经预热好的 objectURL（省掉读库 + 建 URL + 下载解码的等待）
              var preC = takePreload('custom', qid)
              var qUrl = preC.url
              if (!qUrl) {
                var qrec = await idbGet(qid).catch(function () { return null })
                if (token !== applyToken) return
                if (qrec) {
                  qUrl = URL.createObjectURL(qrec.blob)
                  if (isVideoUpload(qrec)) applyVideo(qUrl)
                  else applyImage(qUrl)
                  lastObjectUrl = qUrl
                  scheduleQueueNext()
                  return
                }
              } else {
                if (preC.objectUrl) lastObjectUrl = qUrl
                if (preC.isVideo) applyVideo(qUrl, true, preC.videoEl)
                else applyImage(qUrl, true)
                scheduleQueueNext()
                return
              }
              // 队列项已不存在（极端情况）：退回普通单选逻辑
            }
          }
          if (!state.wallpaperId) {
            if (token === applyToken) applyImage(FALLBACK_ITEM.url)
            return
          }
          var rec = await idbGet(state.wallpaperId).catch(function () { return null })
          if (token !== applyToken) return
          if (!rec) {
            applyImage(FALLBACK_ITEM.url)
            return
          }
          var objUrl = URL.createObjectURL(rec.blob)
          if (isVideoUpload(rec)) {
            applyVideo(objUrl)
            lastObjectUrl = objUrl
          } else {
            applyImage(objUrl)
            lastObjectUrl = objUrl
          }
          return
        }
        // WE 壁纸库：按 kind 分发渲染（队列 / 单张 / 桌面同步共用）
        function applyWeItem(item) {
          if (!item) {
            applyImage(FALLBACK_ITEM.url)
            return
          }
          if (item.kind === 'video') {
            var preV = takePreload('we', item.id)
            var u = preV.url || assetUrlOf(item.filepath)
            if (u) applyVideo(u, !!preV.url, preV.videoEl)
            else applyImage(assetUrlOf(item.thumbnail))
            return
          }
          if (item.kind === 'scene') {
            applyScene(item)
            return
          }
          if (item.kind === 'web') {
            applyWeb(item)
            return
          }
          var preI = takePreload('we', item.id)
          var u2 = preI.url || assetUrlOf(item.filepath || item.thumbnail)
          if (u2) applyImage(u2, !!preI.url)
          else applyImage(FALLBACK_ITEM.url)
        }
        // WE 壁纸库
        var item = null
        var wq = state.weQueue || []
        if (state.weQueueEnabled && wq.length) {
          var wqIdx = Math.min(Math.max(0, Number(state.weQueueIndex) || 0), wq.length - 1)
          var wqId = String(wq[wqIdx])
          var listQ = weCache.list
          if (!listQ) {
            var resQ = await weApiCall({ endpoint: 'wallpapers', base: state.weBase })
            if (token !== applyToken) return
            if (resQ && resQ.ok) {
              noteWeList(resQ)
              listQ = weCache.list
            }
          }
          item = (listQ || []).find(function (x) { return String(x.id) === wqId }) || null
          if (item) {
            if (token !== applyToken) return
            applyWeItem(item)
            scheduleQueueNext()
            return
          }
          // 队列项不在当前列表（极端情况）：退回单张 / 桌面同步逻辑
        }
        if (state.syncDesktop) {
          // 桌面同步 = 只读跟随桌面当前壁纸，再走下面统一的「按类型渲染」：
          // 场景 → 工坊预览图（preview.gif / preview.jpg）、视频 → 视频、图片 → 图片、网页 → iframe。
          // 不采样桌面画面、不本地渲染、不产生任何缓存文件；取到的壁纸同时供同步状态行显示。
          var cur = await syncCurrent(false)
          if (token !== applyToken) return
          item = cur || null
        } else if (state.wallpaperId) {
          var list = weCache.list
          if (!list) {
            var res2 = await weApiCall({ endpoint: 'wallpapers', base: state.weBase })
            if (token !== applyToken) return
            if (res2 && res2.ok) {
              list = res2.wallpapers || []
              weCache.list = list
            }
          }
          item = (list || []).find(function (x) { return String(x.id) === String(state.wallpaperId) }) || null
        }
        if (token !== applyToken) return
        applyWeItem(item)
      }

      // ---------- 桌面壁纸同步轮询（30 秒；页面不可见时停表） ----------
      // 旧实现在后台 / 最小化时照样每 30 秒发一次请求（每个标签页每天约 2880 次），
      // 而且每次都 emit() 触发一次面板重渲染。hidden 时停表、visible 时立刻同步并重新起表：
      // 既省掉无用请求，又保住「切回页签立即跟随」这个既有行为（见下面的 onVisible）。
      var syncIv = null
      var SYNC_POLL_MS = 30000
      function stopSyncPolling() {
        if (syncIv) { window.clearInterval(syncIv); syncIv = null }
      }
      function startSyncPolling() {
        stopSyncPolling()
        if (document.visibilityState === 'hidden') return
        syncIv = window.setInterval(function () {
          if (state.source !== 'we' || !state.syncDesktop) return
          syncCurrent(true).then(function (item) {
            if (!item) return
            emit() // 同步状态行：标题 / 上次同步时间（即使壁纸没变也刷新时间戳）
            if (String(state.wallpaperId) !== String(item.id)) {
              state.wallpaperId = item.id
              saveState()
              applyNow().catch(function () { /* 忽略 */ })
            }
          }).catch(function () { /* 忽略 */ })
        }, SYNC_POLL_MS)
      }
      startSyncPolling()

      /** 立即检查一次桌面壁纸（手动「立即刷新」/ 页面重新可见时触发），变化则跟随 */
      function syncNow(refresh) {
        if (state.source !== 'we' || !state.syncDesktop) return Promise.resolve(null)
        return syncCurrent(!!refresh).then(function (item) {
          if (!item) return null
          var id = String(item.id)
          if (String(state.wallpaperId) !== id) {
            state.wallpaperId = id
            saveState()
            return applyNow().then(function () { return item }, function () { return item })
          }
          // 壁纸没变也刷新一次状态行（「立即刷新」要有即时反馈：上次同步时间 / 标题）
          emit()
          return item
        }).catch(function () { return null })
      }
      // 页面重新可见时立刻跟一次并重新起表；切到后台则停表（见 startSyncPolling 的注释）
      var onVisible = function () {
        if (document.visibilityState === 'visible') {
          startSyncPolling()
          syncNow(true)
        } else {
          stopSyncPolling()
        }
      }
      document.addEventListener('visibilitychange', onVisible)

      // ---------- 设置面板 ----------
      var objUrlCache = new Map()

      // ---------- 视频首帧缩略图（内存缓存，刷新后重新生成；并发受限，失败不重试） ----------
      var vidThumbCache = new Map()   // id -> objectURL（本次会话）
      var vidThumbQueue = []          // 待生成的记录
      var vidThumbFailed = new Set()  // 生成失败的 id
      var vidThumbLoading = new Set() // 正在读库 / 生成中的 id（去重，避免重复排队）
      var vidThumbRunning = 0
      var vidThumbNotify = null       // 当前面板挂载的重渲染回调（thumb 生成完成后调用）
      var VID_THUMB_MAX_RUNNING = 3
      function vidThumbUrlOf(u) {
        return u ? (vidThumbCache.get(u.id) || '') : ''
      }
      /** 缩略图三级取用：内存 → IndexedDB（刷新后直接复用）→ 都没有才重新解码视频生成。
       *  旧实现只有内存一级，于是每次刷新页面都要把每个视频重新读一遍 + 解码首帧（实测 2 s/个）。 */
      function ensureVideoThumbs(list, notify) {
        if (typeof notify === 'function') vidThumbNotify = notify
        ;(list || []).forEach(function (u) {
          if (!isVideoUpload(u) || vidThumbCache.has(u.id) || vidThumbFailed.has(u.id)) return
          if (vidThumbLoading.has(u.id)) return
          vidThumbLoading.add(u.id)
          enqueueVideoThumb(u, true)
        })
      }
      /** 先查库；库里有就直接建 objectURL 显示，省掉「读整个视频 + 解码首帧」的重复开销 */
      function enqueueVideoThumb(u, fromStore) {
        var start = function () {
          if (vidThumbQueue.some(function (x) { return x.id === u.id })) { pumpVideoThumbs(); return }
          vidThumbQueue.push(u)
          pumpVideoThumbs()
        }
        if (!fromStore) { start(); return }
        idbGetThumb(u.id).then(function (blob) {
          if (blob && blob.size > 0) {
            vidThumbCache.set(u.id, URL.createObjectURL(blob))
            if (vidThumbNotify) vidThumbNotify()
            return
          }
          start()
        }, function () { start() })   // 读库失败也照常生成
      }
      function pumpVideoThumbs() {
        while (vidThumbRunning < VID_THUMB_MAX_RUNNING && vidThumbQueue.length) {
          var u = vidThumbQueue.shift()
          vidThumbRunning++
          generateVideoThumb(u).finally(function () {
            vidThumbRunning--
            pumpVideoThumbs()
          })
        }
      }
      function generateVideoThumb(u) {
        return new Promise(function (resolve) {
          var url = URL.createObjectURL(u.blob)
          var video = document.createElement('video')
          video.muted = true
          video.setAttribute('playsinline', '')
          video.setAttribute('preload', 'auto')
          var done = function () {
            try { URL.revokeObjectURL(url) } catch (e) { /* 忽略 */ }
            try { video.removeAttribute('src'); video.load() } catch (e) { /* 忽略 */ }
            resolve()
          }
          video.onloadeddata = function () {
            try {
              var w = video.videoWidth
              var h = video.videoHeight
              if (!w || !h) { done(); return }
              var scale = Math.min(1, 320 / Math.max(w, h))
              var c = document.createElement('canvas')
              c.width = Math.max(1, Math.round(w * scale))
              c.height = Math.max(1, Math.round(h * scale))
              c.getContext('2d').drawImage(video, 0, 0, c.width, c.height)
              c.toBlob(function (blob) {
                if (blob && blob.size > 0) {
                  vidThumbCache.set(u.id, URL.createObjectURL(blob))
                  idbPutThumb(u.id, blob)   // 落库：下次刷新直接复用，不再解码整个视频
                  if (vidThumbNotify) vidThumbNotify() // 生成完成 → 重渲染网格 / 队列
                }
                done()
              }, 'image/jpeg', 0.8)
            } catch (e) {
              vidThumbFailed.add(u.id)
              done()
            }
          }
          video.onerror = function () { vidThumbFailed.add(u.id); done() }
          video.src = url
        })
      }

      // ---------- 设置面板「外观」组：胶囊开关 + 原生背景行 + 标题区快捷开关行 ----------
      function ToggleSwitch(props) {
        var enabled = !!props.checked
        return React.createElement('button', {
          type: 'button',
          className: 'wbg-toggle',
          role: 'switch',
          'aria-checked': enabled,
          'aria-label': props.label,
          title: props.title,
          onClick: props.onClick,
        }, React.createElement('span', { className: 'wbg-toggle-thumb' }))
      }

      // 侧栏开关图标：三条滑杆 —— 与「外观」的含义对齐，不用齿轮（齿轮会被读成「设置」而不是「外观」）
      function SideIcon() {
        return React.createElement('svg', { viewBox: '0 0 16 16', 'aria-hidden': 'true', focusable: 'false' },
          React.createElement('path', { d: 'M2 4h12M2 8h12M2 12h12', stroke: 'currentColor', strokeWidth: '1.4', strokeLinecap: 'round', fill: 'none' }),
          React.createElement('circle', { cx: '5', cy: '4', r: '1.9', fill: 'currentColor' }),
          React.createElement('circle', { cx: '11', cy: '8', r: '1.9', fill: 'currentColor' }),
          React.createElement('circle', { cx: '7', cy: '12', r: '1.9', fill: 'currentColor' }),
        )
      }

      // Star 按钮里的小星星：与文字同色
      function StarIcon() {
        return React.createElement('svg', { viewBox: '0 0 16 16', 'aria-hidden': 'true', focusable: 'false' },
          React.createElement('path', {
            d: 'M8 1.7l1.93 3.9 4.3.63-3.11 3.04.73 4.29L8 11.53 4.15 13.56l.73-4.29L1.77 6.23l4.3-.63z',
            fill: 'currentColor',
          }),
        )
      }

      // 建议按钮里的小对话框：与文字同色，延续底部支持链接的 14px 线性图标
      function FeedbackIcon() {
        return React.createElement('svg', { viewBox: '0 0 16 16', 'aria-hidden': 'true', focusable: 'false' },
          React.createElement('path', {
            d: 'M2.25 3.25h11.5v7.5H7.15L4.1 13.1V10.75H2.25z',
            fill: 'none',
            stroke: 'currentColor',
            strokeWidth: '1.35',
            strokeLinejoin: 'round',
          }),
          React.createElement('path', {
            d: 'M5 5.8h6M5 8.15h4.2',
            fill: 'none',
            stroke: 'currentColor',
            strokeWidth: '1.2',
            strokeLinecap: 'round',
          }),
        )
      }

      function NativeBackgroundRow() {
        var snapshotState = React.useState(Object.assign({}, state))
        var snap = snapshotState[0]
        var setSnap = snapshotState[1]
        React.useEffect(function () {
          return subscribe(function () { setSnap(Object.assign({}, state)) })
        }, [])
        var enabled = !!snap.nativeBackground
        return React.createElement('div', { className: 'wbg-setting-row' },
          React.createElement('div', { className: 'wbg-setting-text' },
            React.createElement('div', { className: 'wbg-setting-title' }, '原生背景'),
            React.createElement('div', { className: 'wbg-hint' },
              '清除雾层 / 遮罩与界面表面覆盖，完整露出壁纸；输入框与弹窗保留可读底色。'),
          ),
          React.createElement(ToggleSwitch, {
            checked: enabled,
            label: '原生背景',
            title: enabled ? '原生背景：开（点击恢复雾层 / 遮罩）' : '原生背景：关（点击完整露出壁纸）',
            onClick: function () { setState({ nativeBackground: !enabled }) },
          }),
        )
      }

      function HeaderQuickToggleRow() {
        var snapshotState = React.useState(Object.assign({}, state))
        var snap = snapshotState[0]
        var setSnap = snapshotState[1]
        React.useEffect(function () {
          return subscribe(function () { setSnap(Object.assign({}, state)) })
        }, [])
        var enabled = !!snap.headerQuickToggle
        return React.createElement('div', { className: 'wbg-setting-row' },
          React.createElement('div', { className: 'wbg-setting-text' },
            React.createElement('div', { className: 'wbg-setting-title' }, '在标题区显示快捷开关'),
            React.createElement('div', { className: 'wbg-hint' },
              '在会话标题区常驻一个「原生背景」胶囊开关，方便随手切换；默认关闭，减少对聊天界面的侵入。'),
          ),
          React.createElement(ToggleSwitch, {
            checked: enabled,
            label: '在标题区显示快捷开关',
            title: enabled ? '标题区快捷开关：开（点击隐藏）' : '标题区快捷开关：关（点击显示）',
            onClick: function () { setState({ headerQuickToggle: !enabled }) },
          }),
        )
      }

      // 「设置页透出壁纸」开关：默认关，与其它设置页一样实底；打开后只让壁纸设置页退回透明底板。
      function PanelTranslucentRow() {
        var snapshotState = React.useState(Object.assign({}, state))
        var snap = snapshotState[0]
        var setSnap = snapshotState[1]
        React.useEffect(function () {
          return subscribe(function () { setSnap(Object.assign({}, state)) })
        }, [])
        var enabled = !!snap.panelTranslucent
        return React.createElement('div', { className: 'wbg-setting-row' },
          React.createElement('div', { className: 'wbg-setting-text' },
            React.createElement('div', { className: 'wbg-setting-title' }, '设置页透出壁纸'),
            React.createElement('div', { className: 'wbg-hint' },
              '默认关闭：壁纸设置页与其它设置页一样用实底。打开后这一页会透出壁纸，面板卡片仍是半透明底。'),
          ),
          React.createElement(ToggleSwitch, {
            checked: enabled,
            label: '设置页透出壁纸',
            title: enabled ? '设置页透出壁纸：开（点击改为实底）' : '设置页透出壁纸：关（点击透出壁纸）',
            onClick: function () { setState({ panelTranslucent: !enabled }) },
          }),
        )
      }

      // 标题区里的快捷开关：只在设置里打开 headerQuickToggle 时渲染，关掉即从标题区消失（不残留节点）。
      function HeaderQuickToggle() {
        var snapshotState = React.useState(Object.assign({}, state))
        var snap = snapshotState[0]
        var setSnap = snapshotState[1]
        React.useEffect(function () {
          return subscribe(function () { setSnap(Object.assign({}, state)) })
        }, [])
        if (!snap.headerQuickToggle) return null
        var enabled = !!snap.nativeBackground
        return React.createElement(ToggleSwitch, {
          checked: enabled,
          label: '原生背景',
          title: enabled ? '原生背景：开（点击恢复雾层 / 遮罩）' : '原生背景：关（点击完整露出壁纸）',
          onClick: function () { setState({ nativeBackground: !enabled }) },
        })
      }

      // ---------- 通用设置 → 外观区：全局主题配色（固定预设 + 全色相连续滑块） ----------
      // 与 浅色 / 深色 / 跟随系统 并列，而不是藏在壁纸面板里。配色与明暗是两条轴：
      // 明暗仍由 DSH 的外观决定，这里只决定「用哪套色相」。
      function PaletteRow() {
        var snapState = React.useState(state)
        var snap = snapState[0]
        var setSnap = snapState[1]
        React.useEffect(function () {
          return subscribe(function () { setSnap(Object.assign({}, state)) })
        }, [])
        var current = snap.palette || DEFAULTS.palette
        var customActive = current === 'custom'
        var stop = normalizeThemeStop(snap.paletteStop)
        // 轨道、拇指与色点共用这条纯光谱色（本身已经带明度 / 彩度变化）；应用令牌再按明暗背景校准，
        // 主色与相差约 150° 的互补辅色一起构成每档的多样配色。
        var preview = customThemeForStop(stop).preview
        var previewHex = preview.toUpperCase()
        function setStopFromSlider(event) {
          var next = normalizeThemeStop(event.target.value)
          if (state.palette === 'custom' && normalizeThemeStop(state.paletteStop) === next) return
          // 拖动时直接写入当前主题（快路径），但绝不重新加载壁纸或触发淡入淡出。
          setState({ palette: 'custom', paletteStop: next })
        }
        function ensureCustomOnPointerDown() {
          if (state.palette !== 'custom') setState({ palette: 'custom' })
        }
        function cube(value, label, swatchClass) {
          return React.createElement('button', {
            type: 'button',
            className: 'wbg-theme-cube' + (current === value ? ' wbg-theme-cube-selected' : ''),
            'aria-pressed': current === value,
            onClick: function () { setState({ palette: value }) },
          },
            React.createElement('span', { className: 'wbg-theme-swatch ' + swatchClass }),
            label,
          )
        }
        return React.createElement('div', { className: 'wbg-theme-row' },
          React.createElement('div', { className: 'wbg-theme-title' }, '主题配色'),
          React.createElement('div', { className: 'wbg-theme-custom', 'data-wbg-theme-custom': customActive ? 'active' : 'idle' },
            React.createElement('div', { className: 'wbg-theme-custom-head' },
              React.createElement('span', { className: 'wbg-theme-custom-title' }, '自定义配色'),
              React.createElement('span', { className: 'wbg-theme-custom-state' }, customActive ? '当前生效' : '拖动后切换到自定义'),
            ),
            React.createElement('div', { className: 'wbg-theme-custom-body' },
              React.createElement('div', { className: 'wbg-theme-custom-slider' },
                React.createElement('input', {
                  type: 'range',
                  min: 0,
                  max: 100,
                  step: 0.1,
                  value: stop,
                  className: 'wbg-theme-spectrum',
                  'data-wbg-theme-slider': 'true',
                  'data-theme-stop': stop,
                  'aria-label': '主题配色，全色相连续调节',
                  'aria-valuemin': 0,
                  'aria-valuemax': 100,
                  'aria-valuenow': stop,
                  'aria-valuetext': stop + '，主题色 ' + preview,
                  title: '拖动选择红、橙、黄、绿、青、蓝、紫等全色相主题色，自动保存',
                  style: { '--wbg-theme-thumb': preview },
                  onPointerDown: ensureCustomOnPointerDown,
                  onChange: setStopFromSlider,
                }),
                React.createElement('div', { className: 'wbg-theme-ends', 'aria-hidden': 'true' },
                  React.createElement('span', null, '红'),
                  React.createElement('span', null, '玫红'),
                ),
              ),
              React.createElement('div', {
                className: 'wbg-theme-preview',
                'aria-label': '当前颜色预览 ' + previewHex,
                title: customActive ? '当前自定义主题色 ' + previewHex : '自定义配色预览 ' + previewHex + '（当前仍使用固定预设）',
              },
                React.createElement('span', { className: 'wbg-theme-preview-dot', style: { background: preview }, 'aria-hidden': 'true' }),
                React.createElement('span', { className: 'wbg-theme-preview-code', 'data-wbg-theme-preview': 'true' }, previewHex),
              ),
            ),
            React.createElement('div', { className: 'wbg-hint' }, '全色相（红、橙、黄、绿、青、蓝、紫、玫红）连续调节，明暗与彩度自然变化，并自动搭配互补辅色；实时生效并自动保存。'),
          ),
          React.createElement('div', { className: 'wbg-theme-cubes' },
            cube('azureRose', '蓝粉', 'wbg-theme-swatch-azure'),
            cube('violetTeal', '紫青', 'wbg-theme-swatch-violet'),
            cube('amberRose', '琥珀', 'wbg-theme-swatch-amber'),
            cube('classic', '经典', 'wbg-theme-swatch-classic'),
          ),
        )
      }

      /** 版本比较：只比 x.y.z 的数字段；带预发布后缀的版本低于同号正式版（0.8.0-rc.1 < 0.8.0） */
      function compareVersions(a, b) {
        function core(v) {
          return String(v || '').trim().replace(/^v/i, '').split(/[-+]/)[0]
        }
        var pa = core(a).split('.')
        var pb = core(b).split('.')
        for (var i = 0; i < 3; i++) {
          var x = parseInt(pa[i], 10) || 0
          var y = parseInt(pb[i], 10) || 0
          if (x !== y) return x > y ? 1 : -1
        }
        var preA = /-/.test(String(a || ''))
        var preB = /-/.test(String(b || ''))
        if (preA !== preB) return preA ? -1 : 1
        return 0
      }

      function WallpaperPanel(props) {
        // 同一块面板同时用于设置弹窗（'dialog'）与左侧栏「壁纸」主页面（'page'）。
        // 弹窗加宽 / 弹窗对比度只属于 dialog；页面模式下折叠线只改页内两栏，不碰窗口或页面尺寸。
        var inDialog = !props || props.mode !== 'page'
        var snapState = React.useState(state)
        var snap = snapState[0]
        var setSnap = snapState[1]
        var uploadsState = React.useState([])
        var uploads = uploadsState[0]
        var setUploads = uploadsState[1]
        var uploadErrorState = React.useState('')
        var uploadError = uploadErrorState[0]
        var setUploadError = uploadErrorState[1]
        var uploadsVersionState = React.useState(0)
        var uploadsVersion = uploadsVersionState[0]
        var setUploadsVersion = uploadsVersionState[1]
        var weListState = React.useState(null)
        var weList = weListState[0]
        var setWeList = weListState[1]
        var weErrorState = React.useState(null)
        var weError = weErrorState[0]
        var setWeError = weErrorState[1]
        var weLoadingState = React.useState(false)
        var weLoading = weLoadingState[0]
        var setWeLoading = weLoadingState[1]
        var weBaseDraftState = React.useState(state.weBase)
        var weBaseDraft = weBaseDraftState[0]
        var setWeBaseDraft = weBaseDraftState[1]
        var weTypeFilterState = React.useState('all')
        var weTypeFilter = weTypeFilterState[0]
        var setWeTypeFilter = weTypeFilterState[1]
        var weRatingFilterState = React.useState(state.source === 'we' ? 'safe' : 'all')
        var weRatingFilter = weRatingFilterState[0]
        var setWeRatingFilter = weRatingFilterState[1]
        var queueOverState = React.useState(false)
        var queueOver = queueOverState[0]
        var setQueueOver = queueOverState[1]
        var reorderFromState = React.useState(null)   // 正在拖拽排序的队列项下标（null = 非排序拖拽）
        var reorderFrom = reorderFromState[0]
        var setReorderFrom = reorderFromState[1]
        var reorderTargetState = React.useState(null) // 当前插入间隙下标（0..len，显示指示条）
        var reorderTarget = reorderTargetState[0]
        var setReorderTarget = reorderTargetState[1]
        // 面板当前查看的来源页签（与 state.source 解耦：切页签只换视图，不换背景）
        var panelSourceState = React.useState(state.source)
        var panelSource = panelSourceState[0]
        var setPanelSource = panelSourceState[1]
        // 外观侧栏开合（持久化）：只在设置弹窗里生效；左侧栏「壁纸」独立页面固定常驻、不参与收起 / 展开。
        // 渲染用 sidePhase 比 sideOpen 慢一拍：收起时先让侧栏在 open 态滑出去（closing），滑完再真正折叠；
        // 展开则立刻进入 open 态滑进来。这样「滑动」只发生在侧栏这块，弹窗宽度仍是一步到位。
        var sideOpen = inDialog ? !!snap.sideOpen : true
        // 折叠线拖出来的侧栏宽度（持久化），限制在 240–460，并给主栏至少留 360
        var sideWidth = Math.max(240, Math.min(460, Number(snap.sideWidth) || 300))
        function splitMax() {
          var panel = panelRef.current
          var w = panel ? panel.getBoundingClientRect().width : 900
          return Math.max(240, Math.min(460, w - 360))
        }
        function onSplitDown(e) {
          if (e.button != null && e.button !== 0) return
          var panel = panelRef.current
          if (!panel) return
          e.preventDefault()
          var right = panel.getBoundingClientRect().right
          var grip = e.currentTarget
          var latest = 0
          grip.setAttribute('data-dragging', '1')
          function onMove(ev) {
            latest = Math.round(Math.max(240, Math.min(splitMax(), right - ev.clientX)))
            panel.style.setProperty('--wbg-side-w', latest + 'px')
            // 弹窗模式：拖的同时把弹窗宽度也跟上（折痕就是指针位置，页面右边随手伸缩，网格不动）；
            // 主页面没有弹窗，只改页内分栏宽度。
            if (inDialog) anchorDialogLeft(settingsDialogNode(), latest + SPLIT_W)
          }
          function onUp() {
            window.removeEventListener('pointermove', onMove)
            window.removeEventListener('pointerup', onUp)
            grip.removeAttribute('data-dragging')
            if (latest) setState({ sideWidth: latest })
          }
          window.addEventListener('pointermove', onMove)
          window.addEventListener('pointerup', onUp)
        }
        function onSplitKey(e) {
          if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
          e.preventDefault()
          var next = sideWidth + (e.key === 'ArrowLeft' ? 16 : -16)
          setState({ sideWidth: Math.max(240, Math.min(splitMax(), next)) })
        }
        function toggleSide() { if (!inDialog) return; setState({ sideOpen: !sideOpen }) }
        // 检查更新：null = 还没点过；其余为 { status: 'checking' | 'latest' | 'newer' | 'error', ... }
        var updateState = React.useState(null)
        var updateInfo = updateState[0]
        var setUpdateInfo = updateState[1]
        var panelRef = React.useRef(null)

        // ---------- 网格记忆化 ----------
        // setState 无条件 emit()，而面板订阅了它 —— 于是「拖动外观滑杆」（雾层 / 遮罩 / 模糊 /
        // 亮度 / 安全放大）每一次 onChange 都会让整个面板重渲染一次。不做记忆化的话，WE 页签下
        // 每一帧都会把网格里几百个 tile 全部重建（实测 314 张 = 10 ms/帧，且随壁纸库规模线性变差）。
        // 这里按「真正影响网格内容」的字段缓存节点：外观字段不进依赖，拖滑杆时节点引用不变，
        // React 直接跳过整棵子树的 diff，而滑杆本身的数值显示照常刷新。
        // 注意：依赖必须列全网格渲染真正读到的 snap 字段，漏一个就会显示陈旧的高亮态。
        var weGridNode = React.useMemo(function () {
          return weGrid()
          // eslint-disable-next-line react-hooks/exhaustive-deps
        }, [weList, weLoading, weError, weTypeFilter, weRatingFilter, snap.wallpaperId, snap.syncDesktop, snap.weQueueEnabled, snap.weBase])
        var customGridNode = React.useMemo(function () {
          return customGrid()
          // eslint-disable-next-line react-hooks/exhaustive-deps
        }, [uploads, uploadsVersion, snap.wallpaperId])
        var builtinGridNode = React.useMemo(function () {
          return builtinGrid()
          // eslint-disable-next-line react-hooks/exhaustive-deps
        }, [snap.wallpaperId])

        React.useEffect(function () {
          probeHostCaps()   // 显示器下拉要不要可用，取决于宿主半版本（只探测一次）
          return subscribe(function () { setSnap(Object.assign({}, state)) })
        }, [])

        // 设置弹窗对比度：标记包含壁纸面板的 dialog，供不支持 :has() 的浏览器回退使用。
        // 只影响这个弹窗；面板卸载（切到其他设置页）时移除标记，表面恢复原值。
        React.useEffect(function () {
          if (!inDialog) return
          var node = panelRef.current
          var dlg = node && typeof node.closest === 'function' ? node.closest('[role="dialog"]') : null
          if (!dlg) return
          dlg.setAttribute('data-wbg-settings', '')
          scheduleDialogTone()
          return function () {
            dlg.removeAttribute('data-wbg-settings')
            resetWideDialog(dlg)
            dlg.style.removeProperty('--wbg-dialog-alpha')
          }
        }, [inDialog])

        // 弹窗加宽量 = 侧栏宽度 + 折叠线宽度：折叠时收掉同样多，所以主栏（壁纸网格）在两种状态下宽度一致。
        // 拖折叠线时也跟着重算 —— 折痕一直在侧栏左边缘，页面右边随之伸缩，网格本身不动。
        React.useEffect(function () {
          if (!inDialog) return
          var dlg = settingsDialogNode()
          if (!dlg) return
          if (sideOpen) anchorDialogLeft(dlg, sideWidth + SPLIT_W)
          else resetWideDialog(dlg)
          scheduleDialogTone()
        }, [inDialog, sideOpen, sideWidth])

        // 侧栏宽度写进 CSS 变量（拖拽时是直接写，松手后由这里对齐到持久化值）
        React.useEffect(function () {
          var panel = panelRef.current
          if (panel) panel.style.setProperty('--wbg-side-w', sideWidth + 'px')
        }, [sideWidth])

        React.useEffect(function () {
          if (panelSource !== 'custom') return
          var alive = true
          idbList().then(function (rows) {
            if (!alive) return
            setUploads(rows)
            // 异步生成视频首帧缩略图，生成完成回调触发重渲染
            ensureVideoThumbs(rows, function () { setUploadsVersion(function (v) { return v + 1 }) })
          }).catch(function () { if (alive) setUploads([]) })
          return function () { alive = false }
        }, [panelSource, uploadsVersion])

        React.useEffect(function () {
          if (panelSource !== 'we') return
          var alive = true
          loadWe(snap.weBase, false).catch(function () {})
          return function () { alive = false }
        }, [panelSource, snap.weBase])

        async function loadWe(base, force) {
          weCache.lastRequestedBase = String(base || '').replace(/\/+$/, '') || DEFAULTS.weBase
          weCache.discovered = false
          setWeLoading(true)
          setWeError(null)
          try {
            var res = await weApiCall({ endpoint: 'wallpapers', base: base, refresh: force === true })
            if (!res || !res.ok) {
              setWeError(String((res && res.error) || 'Wallpaper Engine API 不可达'))
              return
            }
            noteWeList(res)
            setWeList(weCache.list)
          } catch (error) {
            setWeError(String((error && error.message) || error))
          } finally {
            setWeLoading(false)
          }
        }

        function selectWallpaper(source, id) {
          // 点击某张壁纸才应用背景：同步面板页签、退出两个队列的循环（队列只影响对应来源）
          setPanelSource(source)
          setState({ source: source, wallpaperId: id, syncDesktop: false, queueEnabled: false, weQueueEnabled: false })
        }

        // ---------- WE 筛选（类型 + 分级） ----------
        function weTypeOf(item) {
          var k = item.kind
          if (k === 'video' || k === 'scene' || k === 'image' || k === 'web') return k
          return 'other'
        }
        function weIsMature(item) {
          var r = String(item.rating || '').toLowerCase()
          return r === 'mature' || r === 'questionable'
        }
        function weMatchesFilters(item) {
          if (weTypeFilter !== 'all' && weTypeOf(item) !== weTypeFilter) return false
          if (weRatingFilter === 'mature' && !weIsMature(item)) return false
          if (weRatingFilter === 'safe' && weIsMature(item)) return false
          return true
        }
        function weChip(active, label, onClick, title) {
          return React.createElement('button', {
            type: 'button',
            className: 'wbg-chip' + (active ? ' wbg-active' : ''),
            title: title || undefined,
            onClick: onClick,
          }, label)
        }

        /** 上传前先让浏览器真正解码一次：损坏 / 编码不受支持的文件在这里拦下，而不是存进去后黑屏 */
        function probeUpload(file, isVideo) {
          return new Promise(function (resolve) {
            var url = URL.createObjectURL(file)
            var el = null
            var settled = false
            var timer = setTimeout(function () { finish(false) }, isVideo ? 10000 : 8000)
            function finish(ok) {
              if (settled) return
              settled = true
              clearTimeout(timer)
              try { URL.revokeObjectURL(url) } catch (e) { /* 忽略 */ }
              el = null
              resolve(ok)
            }
            if (isVideo) {
              el = document.createElement('video')
              el.preload = 'metadata'
              el.onloadedmetadata = function () { finish(el.videoWidth > 0 && el.videoHeight > 0) }
              el.onerror = function () { finish(false) }
            } else {
              el = new Image()
              el.onload = function () { finish(true) }
              el.onerror = function () { finish(false) }
            }
            el.src = url
          })
        }

        async function onFiles(event) {
          var input = event.target
          var files = input.files
          if (!files || !files.length) return
          var accepted = []
          var rejected = []
          Array.from(files).forEach(function (file) {
            var mime = String(file.type || '').toLowerCase()
            var name = String(file.name || '')
            var isImage = mime.indexOf('image/') === 0 || /\.(jpe?g|png|gif|webp|bmp|avif|ico)$/i.test(name)
            var isVideo = mime.indexOf('video/') === 0 || /\.(mp4|webm|mkv|mov|m4v|avi|ogv)$/i.test(name)
            if (!isImage && !isVideo) { rejected.push(name || '(未命名文件)'); return }
            if (!file.size) { rejected.push((name || '(未命名文件)') + '（空文件）'); return }
            accepted.push({ file: file, isVideo: isVideo })
          })
          for (var i = 0; i < accepted.length; i++) {
            var item = accepted[i]
            var ok = await probeUpload(item.file, item.isVideo)
            if (!ok) {
              rejected.push(item.file.name + '（无法解码，文件可能损坏或编码不受支持）')
              continue
            }
            try {
              await idbPut({
                id: 'up-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8),
                name: item.file.name,
                mime: item.file.type || 'application/octet-stream',
                blob: item.file,
                createdAt: Date.now(),
              })
            } catch (e) {
              rejected.push(item.file.name + '（写入本地库失败）')
            }
          }
          setUploadError(rejected.length
            ? '已跳过这些文件：' + rejected.join('、') + '。只收浏览器能直接解码的图片 / 视频。'
            : '')
          setUploadsVersion(function (v) { return v + 1 })
          input.value = ''
        }

        function thumbOfUpload(u) {
          if (!u.mime || u.mime.indexOf('image/') !== 0) return ''
          var cached = objUrlCache.get(u.id)
          if (!cached) {
            cached = URL.createObjectURL(u.blob)
            objUrlCache.set(u.id, cached)
          }
          return cached
        }

        // 从队列中移除一个 id，返回要合并进 state 的补丁（含下标修正 / 清空时自动关闭循环）；kind: 'custom' | 'we'
        function queuePatchRemove(kind, q, id, idx) {
          var pos = q.indexOf(id)
          if (pos < 0) return null
          var listKey = kind === 'we' ? 'weQueue' : 'customQueue'
          var idxKey = kind === 'we' ? 'weQueueIndex' : 'queueIndex'
          var enKey = kind === 'we' ? 'weQueueEnabled' : 'queueEnabled'
          var newQ = q.slice(0, pos).concat(q.slice(pos + 1))
          var patch = {}
          patch[listKey] = newQ
          if (!newQ.length) {
            patch[idxKey] = 0
            patch[enKey] = false
          } else {
            if (pos < idx) idx -= 1
            patch[idxKey] = Math.min(Math.max(0, idx), newQ.length - 1)
          }
          return patch
        }

        function onDeleteUpload(id) {
          var url = objUrlCache.get(id)
          if (url) {
            try { URL.revokeObjectURL(url) } catch (e) { /* 忽略 */ }
            objUrlCache.delete(id)
          }
          var vurl = vidThumbCache.get(id)
          if (vurl) {
            try { URL.revokeObjectURL(vurl) } catch (e) { /* 忽略 */ }
            vidThumbCache.delete(id)
          }
          vidThumbFailed.delete(id)
          vidThumbLoading.delete(id)
          idbRemoveThumb(id)   // 落库的缩略图跟着一起删，避免留孤儿记录
          var qi = vidThumbQueue.findIndex(function (x) { return x.id === id })
          if (qi >= 0) vidThumbQueue.splice(qi, 1)
          idbRemove(id).then(function () {
            setUploadsVersion(function (v) { return v + 1 })
            var patch = {}
            if (state.source === 'custom' && state.wallpaperId === id) patch.wallpaperId = null
            var q = state.customQueue || []
            if (q.indexOf(id) >= 0) {
              var qp = queuePatchRemove('custom', q, id, Number(state.queueIndex) || 0)
              if (qp) patch = Object.assign(patch, qp)
            }
            if (Object.keys(patch).length) setState(patch)
          }).catch(function () {})
        }

        function resetAll() {
          setWeBaseDraft(DEFAULTS.weBase)
          setPanelSource(DEFAULTS.source)
          setState(Object.assign({}, DEFAULTS))
        }

        /** 检查更新：只问宿主半「npm 上 latest 是哪个版本」，不下载、不安装、不改 profile。
         *  宿主半查询失败（离线 / 代理）时如实显示原因；旧宿主半没有该路由（404）时提示重启 DSH。 */
        function checkUpdate() {
          if (updateInfo && updateInfo.status === 'checking') return
          setUpdateInfo({ status: 'checking' })
          fetch('/dsh-wallpaper-bg/update', { headers: { accept: 'application/json' } })
            .then(function (res) {
              if (res.status === 404) throw new Error('当前宿主半是旧版，重启 DSH 后再试')
              return res.json().catch(function () { throw new Error('HTTP ' + res.status) })
            })
            .then(function (payload) {
              if (!payload || payload.ok !== true) throw new Error((payload && payload.error) || '未知错误')
              var current = String(payload.current || '')
              var latest = String(payload.latest || '')
              if (!latest) throw new Error('没有拿到最新版本号')
              var diff = compareVersions(latest, current)
              if (diff > 0) {
                setUpdateInfo({ status: 'newer', current: current, latest: latest, url: payload.url || '' })
              } else if (diff < 0) {
                // 本地版本比 npm 还新（开发中 / checkout 安装）：别误报成「已是最新」
                setUpdateInfo({ status: 'ahead', current: current, latest: latest })
              } else {
                setUpdateInfo({ status: 'latest', current: current, latest: latest })
              }
            })
            .catch(function (error) {
              setUpdateInfo({ status: 'error', error: String((error && error.message) || error) })
            })
        }

        /** 检查更新的结果行：只说结果（版本号 / 失败原因），更新命令与细节留在文档里 */
        function updateStatusNode() {
          if (!updateInfo) return null
          if (updateInfo.status === 'checking') {
            return React.createElement('span', { className: 'wbg-hint' }, '正在查询 npm 上的最新版本…')
          }
          if (updateInfo.status === 'latest') {
            return React.createElement('span', { className: 'wbg-hint' }, '已是最新版本 ' + updateInfo.current)
          }
          if (updateInfo.status === 'ahead') {
            return React.createElement('span', { className: 'wbg-hint' },
              '当前版本 ' + updateInfo.current + ' 高于 npm 上的 ' + updateInfo.latest + '（开发版 / 本地安装）')
          }
          if (updateInfo.status === 'newer') {
            return React.createElement('span', { className: 'wbg-hint' },
              '发现新版本 ' + updateInfo.latest + '（当前 ' + updateInfo.current + '）',
              updateInfo.url
                ? React.createElement('a', {
                    className: 'wbg-link',
                    href: updateInfo.url,
                    target: '_blank',
                    rel: 'noreferrer',
                  }, '发布说明')
                : null,
            )
          }
          return React.createElement('span', { className: 'wbg-error' }, '检查失败：' + updateInfo.error)
        }

        function sourceButton(value, label) {
          return React.createElement('button', {
            type: 'button',
            className: 'wbg-seg-btn' + (panelSource === value ? ' wbg-active' : ''),
            // 只切换面板视图（网格/筛选），不切换背景；点某张壁纸时才真正应用
            onClick: function () {
              setPanelSource(value)
              // 每次进入「WE 壁纸库」页签，分级筛选默认回到「非18+」
              if (value === 'we') setWeRatingFilter('safe')
            },
          }, label)
        }

        function tile(cfg) {
          var children = []
          // 内置壁纸的占位层：本地缩略图到达前也有内容，不再是一块空白卡片
          if (cfg.placeholder) {
            children.push(React.createElement('div', { className: 'wbg-tile-ph wbg-ph-abs', 'aria-hidden': 'true' }, cfg.placeholder))
          }
          if (cfg.thumb) {
            var imgProps = {
              src: cfg.thumb,
              alt: cfg.title,
              draggable: 'false',
              loading: cfg.loading || 'lazy',
              decoding: 'async',
            }
            if (cfg.fade) {
              imgProps.className = 'wbg-fade-img'
              imgProps.onLoad = function (e) { e.currentTarget.classList.add('wbg-img-ready') }
              imgProps.onError = function (e) {
                var img = e.currentTarget
                // 本地缩略图缺失（旧包 / 资源未发布）时回退到 Unsplash；再失败就保留占位层
                if (!img.dataset.wbgFallback && cfg.thumbFallback) {
                  img.dataset.wbgFallback = '1'
                  img.src = cfg.thumbFallback
                  return
                }
                img.classList.add('wbg-img-failed')
              }
            }
            children.push(React.createElement('img', imgProps))
          } else {
            children.push(React.createElement('div', { className: 'wbg-tile-ph' }, cfg.title.slice(0, 1)))
          }
          children.push(React.createElement('div', { className: 'wbg-tile-name' }, cfg.title))
          if (cfg.badge) children.push(React.createElement('span', { className: 'wbg-tile-badge' }, cfg.badge))
          if (cfg.badge2) children.push(React.createElement('span', { className: 'wbg-tile-badge2' }, cfg.badge2))
          if (cfg.onDelete) {
            children.push(React.createElement('button', {
              type: 'button',
              className: 'wbg-tile-del',
              title: '删除',
              onClick: function (e) { e.stopPropagation(); cfg.onDelete() },
            }, '×'))
          }
          var tileProps = {
            key: cfg.key,
            className: 'wbg-tile' + (cfg.selected ? ' wbg-selected' : ''),
            onClick: cfg.onSelect,
          }
          if (cfg.draggable) tileProps.draggable = true
          if (cfg.onDragStart) tileProps.onDragStart = cfg.onDragStart
          return React.createElement('div', tileProps, children)
        }

        function sliderRow(opts) {
          // 已填充比例：驱动一层纯色实心条在拇指处结束，右侧保留中性轨道底色（没有渐变）。
          var span = Number(opts.max) - Number(opts.min)
          var pct = span > 0 ? ((Number(opts.value) - Number(opts.min)) / span) * 100 : 0
          pct = Math.max(0, Math.min(100, pct))
          // 原生背景开启时雾层 / 遮罩不参与合成：真禁用，而不是只置灰——键盘与读屏也不该拿到「拖了没用」的控件
          var disabled = !!opts.disabled
          // stacked：侧栏里的紧凑版（标签与数值同一行，轨道独占一行）
          var stacked = !!opts.stacked
          return React.createElement('div', { className: 'wbg-row' + (stacked ? ' wbg-row-stacked' : ''), 'data-disabled': disabled ? 'true' : undefined },
            stacked
              ? React.createElement('div', { className: 'wbg-row-head' },
                  React.createElement('label', null, opts.label),
                  React.createElement('span', { className: 'wbg-val' }, opts.value + opts.unit),
                )
              : React.createElement('label', null, opts.label),
            React.createElement('div', { className: 'wbg-range', style: { '--wbg-range-p': pct.toFixed(2) + '%' } },
              React.createElement('span', { className: 'wbg-range-fill', 'aria-hidden': 'true' }),
              React.createElement('input', {
                type: 'range',
                min: opts.min,
                max: opts.max,
                step: 1,
                value: opts.value,
                disabled: disabled,
                'aria-label': opts.label,
                onChange: function (e) { opts.onChange(Number(e.target.value)) },
              }),
            ),
            stacked ? null : React.createElement('span', { className: 'wbg-val' }, opts.value + opts.unit),
          )
        }

        function builtinGrid() {
          return React.createElement('div', { className: 'wbg-grid' },
            BUILTIN_ITEMS.map(function (w, index) {
              return tile({
                key: w.id,
                title: w.title,
                thumb: w.thumbnail || w.url,
                thumbFallback: w.remoteThumbnail,
                placeholder: w.title.slice(0, 1),
                fade: true,
                loading: index < 4 ? 'eager' : 'lazy',
                selected: snap.wallpaperId === w.id,
                onSelect: function () { selectWallpaper('builtin', w.id) },
              })
            }),
          )
        }

        function customGrid() {
          var items = uploads.map(function (u) {
            return tile({
              key: u.id,
              title: u.name,
              thumb: thumbOfUpload(u) || vidThumbUrlOf(u),
              badge: isVideoUpload(u) ? '视频' : undefined,
              selected: snap.wallpaperId === u.id,
              onSelect: function () { selectWallpaper('custom', u.id) },
              onDelete: function () { onDeleteUpload(u.id) },
              draggable: true,
              onDragStart: function (e) {
                e.dataTransfer.setData('text/plain', u.id)
                e.dataTransfer.effectAllowed = 'copy'
              },
            })
          })
          if (!items.length) {
            return React.createElement('div', { className: 'wbg-hint' }, '还没有自定义壁纸，点击上方「上传自定义壁纸」添加图片或视频。')
          }
          return React.createElement('div', { className: 'wbg-grid' }, items)
        }

        // ---------- 播放队列（自定义上传 / WE 壁纸库，kind: 'custom' | 'we'） ----------
        function queueList(kind) {
          return kind === 'we' ? (snap.weQueue || []) : (snap.customQueue || [])
        }
        function queueIndex(kind) {
          return kind === 'we' ? (Number(snap.weQueueIndex) || 0) : (Number(snap.queueIndex) || 0)
        }
        function queueEnabled(kind) {
          return kind === 'we' ? !!snap.weQueueEnabled : !!snap.queueEnabled
        }
        /** 当前面板页签对应的队列 kind（队列区块只在它自己的页签里渲染） */
        function activeQueueKind() {
          return panelSource === 'we' ? 'we' : 'custom'
        }
        function onQueueRemove(kind, id) {
          var p = queuePatchRemove(kind, queueList(kind), id, queueIndex(kind))
          if (p) setState(Object.assign({ source: kind }, p))
        }
        /** 根据鼠标落点算出插入间隙下标（0..len）；落在队列项左半 → 该项前，右半 → 该项后，空白 → 末尾 */
        function queueGapFromEvent(e, len) {
          var el = e.target && e.target.closest ? e.target.closest('.wbg-qitem') : null
          if (el && el.dataset) {
            var idx = Number(el.dataset.idx)
            if (!isNaN(idx) && idx >= 0 && idx < len) {
              var rect = el.getBoundingClientRect()
              return e.clientX < rect.left + rect.width / 2 ? idx : idx + 1
            }
          }
          return len
        }
        /** 提交排序：把 from 下标项移到 to 间隙，并保持当前播放项不跳变 */
        function commitReorder(kind, from, to) {
          var q = queueList(kind)
          if (from < 0 || from >= q.length) return
          var idxKey = kind === 'we' ? 'weQueueIndex' : 'queueIndex'
          var listKey = kind === 'we' ? 'weQueue' : 'customQueue'
          var curIdx = Math.min(Math.max(0, queueIndex(kind)), q.length - 1)
          var arr = q.slice()
          var moved = arr.splice(from, 1)[0]
          if (to > from) to -= 1
          to = Math.min(Math.max(0, to), arr.length)
          arr.splice(to, 0, moved)
          var patch = {}
          patch[listKey] = arr
          // 修正当前播放下标：当前播放的那一张尽量保持不动
          if (curIdx === from) patch[idxKey] = to
          else if (from > curIdx) patch[idxKey] = to <= curIdx ? curIdx + 1 : curIdx
          else patch[idxKey] = to <= curIdx - 1 ? curIdx : curIdx - 1
          patch[idxKey] = Math.min(Math.max(0, patch[idxKey]), arr.length - 1)
          setState(patch)
          setReorderFrom(null)
          setReorderTarget(null)
        }
        function onQueueItemDragStart(e, i) {
          e.stopPropagation()
          var kind = activeQueueKind()
          e.dataTransfer.setData('text/plain', queueList(kind)[i] || '')
          e.dataTransfer.setData('application/x-wbg-reorder', String(i))
          e.dataTransfer.effectAllowed = 'move'
          setReorderFrom(i)
          setReorderTarget(null)
        }
        function onQueueDragOver(e) {
          e.preventDefault()
          var kind = activeQueueKind()
          var reorder = reorderFrom !== null
          e.dataTransfer.dropEffect = reorder ? 'move' : 'copy'
          if (reorder) setReorderTarget(queueGapFromEvent(e, queueList(kind).length))
          if (!queueOver) setQueueOver(true)
        }
        function onQueueDragLeave(e) {
          if (!e.currentTarget.contains(e.relatedTarget)) setQueueOver(false)
        }
        function onQueueDragEnd() {
          setReorderFrom(null)
          setReorderTarget(null)
        }
        function onQueueDrop(e) {
          e.preventDefault()
          setQueueOver(false)
          var kind = activeQueueKind()
          var q = queueList(kind)
          if (reorderFrom !== null) { // 队列内排序
            commitReorder(kind, reorderFrom, queueGapFromEvent(e, q.length))
            return
          }
          var id = e.dataTransfer.getData('text/plain') // 从上方网格拖入
          if (!id) return
          if (q.indexOf(id) >= 0) return // 已在队列中，不重复添加
          var patch = { source: kind }
          if (kind === 'custom') {
            var up = uploads.find(function (u) { return u.id === id })
            if (!up) return
            patch.customQueue = q.concat([id])
          } else {
            patch.weQueue = q.concat([id])
            patch.syncDesktop = false // 队列优先于桌面同步
          }
          setState(patch) // 往队列里放壁纸是显式操作：来源切到该队列才会真正应用
        }

        function queueSection(kind) {
          var isWe = kind === 'we'
          var q = queueList(kind)
          var qIdx = q.length ? Math.min(Math.max(0, queueIndex(kind)), q.length - 1) : -1
          var listKey = isWe ? 'weQueue' : 'customQueue'
          var idxKey = isWe ? 'weQueueIndex' : 'queueIndex'
          var enKey = isWe ? 'weQueueEnabled' : 'queueEnabled'
          var stripChildren = []
          q.forEach(function (id, i) {
            if (reorderFrom !== null && reorderTarget === i) {
              stripChildren.push(React.createElement('div', { key: 'gap-' + i, className: 'wbg-q-gap' }))
            }
            var up = isWe
              ? (weList || []).find(function (x) { return String(x.id) === id })
              : uploads.find(function (u) { return u.id === id })
            var thumb = isWe ? assetUrlOf(up && up.thumbnail) : (up ? (thumbOfUpload(up) || vidThumbUrlOf(up)) : '')
            var isVid = isWe
              ? !!(up && up.kind === 'video')
              : !!isVideoUpload(up)
            var title = up ? (up.title || up.name || id) : '（已删除的壁纸）'
            stripChildren.push(React.createElement('div', {
              key: id,
              className: 'wbg-qitem' + (queueEnabled(kind) && i === qIdx ? ' wbg-q-cur' : ''),
              title: title,
              'data-idx': String(i),
              draggable: true,
              onClick: function () {
                var patch = {}
                patch.source = isWe ? 'we' : 'custom'
                if (isWe) patch.syncDesktop = false // 队列优先于桌面同步
                patch[idxKey] = i
                patch[enKey] = true
                setState(patch)
              },
              onDragStart: function (e) { onQueueItemDragStart(e, i) },
            },
              thumb
                ? React.createElement('img', { src: thumb, alt: title, draggable: 'false' })
                : React.createElement('div', { className: 'wbg-tile-ph' }, isVid ? '▶' : '?'),
              React.createElement('span', { className: 'wbg-qitem-idx' }, String(i + 1)),
              React.createElement('button', {
                type: 'button',
                className: 'wbg-qitem-del',
                title: '移出队列',
                onClick: function (e) { e.stopPropagation(); onQueueRemove(kind, id) },
              }, '×'),
            ))
          })
          if (reorderFrom !== null && reorderTarget === q.length) {
            stripChildren.push(React.createElement('div', { key: 'gap-end', className: 'wbg-q-gap' }))
          }
          return React.createElement('div', {
            className: 'wbg-queue wbg-q-sticky' + (queueOver ? ' wbg-q-over' : ''),
            onDragOver: onQueueDragOver,
            onDragLeave: onQueueDragLeave,
            onDragEnd: onQueueDragEnd,
            onDrop: onQueueDrop,
          },
            React.createElement('div', { className: 'wbg-queue-head' },
              React.createElement('span', { className: 'wbg-queue-title' }, '播放队列'),
              React.createElement('label', { className: 'wbg-switch' },
                React.createElement('input', {
                  type: 'checkbox',
                  checked: !!queueEnabled(kind),
                  disabled: !q.length,
                  onChange: function (e) {
                    var patch = {}
                    patch.source = isWe ? 'we' : 'custom'
                    if (isWe) patch.syncDesktop = false // 队列优先于桌面同步
                    patch[enKey] = e.target.checked
                    setState(patch)
                  },
                }),
                '循环播放',
              ),
              React.createElement('button', {
                type: 'button',
                className: 'wbg-btn',
                disabled: !q.length,
                onClick: function () {
                  var patch = {}
                  patch.source = isWe ? 'we' : 'custom'
                  if (isWe) patch.syncDesktop = false // 队列优先于桌面同步
                  patch[listKey] = []
                  patch[idxKey] = 0
                  patch[enKey] = false
                  setState(patch)
                },
              }, '清空'),
            ),
            q.length
              ? React.createElement('div', { className: 'wbg-queue-strip' }, stripChildren)
              : React.createElement('div', { className: 'wbg-hint' }, isWe
                  ? '把下方 WE 壁纸库里的壁纸拖到这里，加入循环播放队列（视频 / 场景 / 网页 / 图片均可）；队列会一直停在顶部，随时可拖入。'
                  : '把下方已上传的图片 / 视频壁纸拖到这里，加入循环播放队列；队列会一直停在顶部，随时可拖入。'),
            sliderRow({ label: '每张时长', value: snap.queueDurationMin, min: 1, max: 10, unit: ' 分钟', onChange: function (n) { setState({ queueDurationMin: n }) } }),
            React.createElement('div', { className: 'wbg-hint' }, '开启「循环播放」后按顺序循环切换，每张停留上方设定时长（1–10 分钟）；拖拽队列项可调整播放顺序。'),
          )
        }

        /** 服务连不上时的基准地址：优先显示本次实际请求的地址；与上次成功地址不同时一并说明 */
        function weBaseUrl() {
          var requested = weCache.lastRequestedBase || snap.weBase || DEFAULTS.weBase
          var used = weCache.baseUsed
          if (used && used !== requested) return requested + '，上次成功 ' + used
          return requested
        }

        function statusPathNode() {
          return React.createElement('code', null, '/dsh-wallpaper-engine-api/status')
        }

        /**
         * 服务曾经连上过、之后断掉，列表还在缓存里时的横幅。
         * 优先引导装插件（一条命令、随 DSH 启停），不再让人 clone / npm install / 配开机自启。
         */
        function weStaleBar() {
          if (!weError || !weList) return null
          return React.createElement('div', { className: 'wbg-stale' },
            React.createElement('span', null, '⚠'),
            React.createElement('span', null,
              '连不上 WE API 服务（' + weBaseUrl() + '）——下方列表是上次的缓存，可能已过期。'
              + '装过 dsh-wallpaper-engine-api 插件的话，先打开 ',
              statusPathNode(),
              ' 看 base / error，再点「刷新」；'
              + '还没装的话，在「设置 → 插件」里安装 dsh-wallpaper-engine-api（或命令行 '
              + 'dsh plugin --profile <你的 profile> add dsh-wallpaper-engine-api）后重启 DSH。'))
        }

        function weGrid() {
          var list = weList
          if (weLoading && !list) return React.createElement('div', { className: 'wbg-hint' }, '正在从 Wallpaper Engine 读取壁纸库…')
          if (weError && !list) {
            // 从没成功加载过 → 按「最常见到最少见」给三步，且默认只需要装一个插件：
            // ① 没装插件（最常见）② 装了但启动失败 / 没启用 ③ 仍连不上时的排查入口
            return React.createElement('div', { className: 'wbg-error' },
              weError + '。',
              React.createElement('br'),
              '① 没装（最常见）：打开「设置 → 插件」，安装 dsh-wallpaper-engine-api 后重启 DSH；'
              + '命令行等价于 dsh plugin --profile web add dsh-wallpaper-engine-api（桌面端用 --profile desktop）。'
              + '装好后不需要 clone 仓库、npm install、启动 .bat 或设置开机自启——服务随 DSH 启停。',
              React.createElement('br'),
              '② 装了但连不上：打开 ',
              statusPathNode(),
              ' 看 error；端口被无关程序占用时插件会自动换端口，主插件也会自动发现，一般只需点「刷新」。',
              React.createElement('br'),
              '③ 仍不行：确认该插件在当前 profile 已启用；或把上方基地址显式指向旧的手动服务（默认 http://127.0.0.1:8088）。'
              + '（不需要 WE 壁纸库可以忽略本提示：内置壁纸与自定义上传都不依赖它。）')
          }
          if (!list || !list.length) return React.createElement('div', { className: 'wbg-hint' }, '壁纸库为空。')
          var shown = list.filter(weMatchesFilters)
          if (!shown.length) {
            return React.createElement('div', { className: 'wbg-hint' }, '当前筛选条件下没有壁纸，试试切换上方「类型 / 分级」筛选按钮。')
          }
          return React.createElement('div', { className: 'wbg-grid' },
            shown.map(function (item) {
              return tile({
                key: String(item.id),
                title: item.title,
                thumb: assetUrlOf(item.thumbnail),
                badge: item.kind === 'video' ? '视频' : item.kind === 'scene' ? '场景' : item.kind === 'image' ? '图片' : item.kind === 'web' ? '网页' : undefined,
                badge2: weIsMature(item) ? '18+' : undefined,
                selected: !snap.syncDesktop && !snap.weQueueEnabled && String(snap.wallpaperId) === String(item.id),
                onSelect: function () { selectWallpaper('we', String(item.id)) },
                draggable: true,
                onDragStart: function (e) {
                  e.dataTransfer.setData('text/plain', String(item.id))
                  e.dataTransfer.effectAllowed = 'copy'
                },
              })
            }),
          )
        }

        /** 类型中文名（WE 的 type / 插件 kind 共用一份词表） */
        function kindLabelOf(kind) {
          var k = String(kind || '').toLowerCase()
          if (k === 'video') return '视频'
          if (k === 'scene') return '场景'
          if (k === 'web') return '网页'
          if (k === 'image') return '图片'
          return '未知'
        }

        /** 服务端 monitorSource → 为什么跟的是这台显示器（多屏时用户最需要看到的信息） */
        function monitorSourceLabel(source) {
          if (source === 'manual') return '手动指定'
          if (source === 'changed') return '自动：最近换过壁纸的那台'
          if (source === 'live') return '自动：正在被读取 / 播放的那台'
          if (source === 'first') return '自动：默认第一台'
          return ''
        }

        /** 同步状态行（「同步桌面壁纸」开启时在 WE 页签显示）：正在跟随的桌面壁纸 / 类型 /
         *  跟随的显示器与判定依据 / 上次同步时间；跟随到场景时说明页面显示的是工坊预览图 */
        function syncStatusLine() {
          var cur = weCache.current
          var parts = []
          if (cur) {
            parts.push('正在跟随桌面：' + (cur.title || cur.id) + '（' + kindLabelOf(cur.kind) + '）')
          } else {
            parts.push('尚未获取到当前桌面壁纸（WE 未运行或桌面未设置壁纸）')
          }
          if (weCache.monitor) {
            var src = monitorSourceLabel(weCache.monitorSource)
            parts.push('显示器 ' + weCache.monitor + (src ? '（' + src + '）' : ''))
          }
          if (weCache.currentAt) {
            var d = new Date(weCache.currentAt)
            parts.push('上次同步 ' + [d.getHours(), d.getMinutes(), d.getSeconds()].map(function (n) { return n < 10 ? '0' + n : n }).join(':'))
          }
          var children = [
            React.createElement('span', { className: 'wbg-hint', style: { flexBasis: '100%' } }, parts.join(' · ')),
          ]
          // 跟随到场景壁纸：如实说明页面显示的是工坊预览图（动态的只有 preview.gif），不是实时画面；
          // 预览图本身很小（常见 192×192）时点明实际像素，免得被当成「缓存里的旧图 / 没生效」
          // 跟随到场景壁纸：如实说明页面显示的是工坊预览图（动态的只有 preview.gif），不是实时画面；
          // 预览图本身很小（常见 192×192）时点明实际像素，免得被当成「缓存里的旧图 / 没生效」。
          // 保真方案（WE 录屏 / OBS → MP4 → 自定义上传）属于背景知识，放文档，不在面板里讲
          if (cur && cur.kind === 'scene') {
            var ps = cur.previewSize
            var sizeNote = ps ? '实测 ' + ps.w + '×' + ps.h + ' 像素，全屏放大后必然发虚。' : ''
            children.push(React.createElement('span', { className: 'wbg-hint', style: { flexBasis: '100%' } },
              '场景壁纸不做本地渲染：页面显示它的工坊预览图（preview.gif 会动 / preview.jpg）。' + sizeNote))
          }
          // 跟随显示器：服务端 0.5.1 起返回 monitors[]（多显示器用户可显式指定，避免跟到另一台屏的旧壁纸）
          if (weCache.monitors.length > 1) {
            var known = weCache.monitors.map(function (m) { return String(m.key) })
            var picked = String(snap.syncMonitor || 'auto')
            // 选项文案保持短（只放键 + 类型 + 是否正在播放）：完整标题在下方的状态行里，
            // 选项里塞长标题会把 <select> 撑宽、压住同一行的按钮
            var options = [React.createElement('option', { key: 'auto', value: 'auto' }, '自动（推荐）')]
            if (picked !== 'auto' && known.indexOf(picked) < 0) {
              options.push(React.createElement('option', { key: picked, value: picked }, picked + '（当前不可用）'))
            }
            weCache.monitors.forEach(function (m) {
              options.push(React.createElement('option', { key: String(m.key), value: String(m.key) },
                String(m.key) + '（' + kindLabelOf(m.type) + '）' + (m.live ? ' · 正在播放' : '')))
            })
            children.push(React.createElement('div', { className: 'wbg-sync' },
              React.createElement('span', { className: 'wbg-hint' }, '跟随显示器'),
              React.createElement('select', {
                value: picked,
                disabled: !hostCaps.monitorForward,
                title: '自动 = 按「最近换过壁纸的那台 / 正在播放的那台」判定；也可显式指定某台显示器',
                onChange: function (e) {
                  var v = e.target.value
                  setState({ syncMonitor: v })
                  syncNow(true)   // 立刻按新选择同步一次，不用等 30 秒轮询
                },
              }, options),
            ))
            // 宿主半（随 dsh 启动加载）还是旧版 → monitor 参数不会被透传，选择不生效，如实说明
            if (!hostCaps.monitorForward) {
              children.push(React.createElement('span', { className: 'wbg-hint', style: { flexBasis: '100%' } },
                '（当前 dsh 里加载的宿主半是旧版：指定显示器需要重启 dsh 后才生效；在此之前一律按「自动」跟随）'))
            }
          }
          children.push(React.createElement('button', {
            type: 'button', className: 'wbg-btn', style: { flex: '0 0 auto' },
            onClick: function () { syncNow(true) },
          }, '立即刷新'))
          return React.createElement('div', { className: 'wbg-row', style: { flexWrap: 'wrap', gap: '8px' } }, children)
        }

        return React.createElement('div', { className: 'wbg-panel', ref: panelRef, 'data-side': sideOpen ? 'open' : 'closed' },
          React.createElement('div', { className: 'wbg-cols' },
            // 左栏：来源页签 + 该来源的操作行 / 筛选 + 壁纸网格
            React.createElement('div', { className: 'wbg-main' },
              React.createElement('div', { className: 'wbg-toolbar' },
                React.createElement('div', { className: 'wbg-seg' },
                  sourceButton('builtin', '内置壁纸'),
                  sourceButton('custom', '自定义上传'),
                  sourceButton('we', 'WE 壁纸库'),
                ),
                // 收起 / 展开只属于设置弹窗；独立页面里外观侧栏固定常驻，不放开关按钮。
                inDialog
                  ? React.createElement('button', {
                      type: 'button',
                      className: 'wbg-icon-btn' + (sideOpen ? ' wbg-active' : ''),
                      'aria-pressed': sideOpen,
                      'aria-expanded': sideOpen,
                      'aria-controls': 'wbg-side',
                      title: sideOpen ? '收起外观侧栏（壁纸网格占满宽度）' : '展开外观侧栏（原生背景 / 雾层 / 模糊…）',
                      onClick: toggleSide,
                    }, React.createElement(SideIcon))
                  : null,
              ),

              panelSource === 'custom'
                ? React.createElement('div', { className: 'wbg-actions' },
                    React.createElement('label', { className: 'wbg-btn wbg-upload' },
                      '上传自定义壁纸',
                      React.createElement('input', {
                        type: 'file',
                        accept: 'image/*,video/*',
                        multiple: true,
                        style: { display: 'none' },
                        onChange: onFiles,
                      }),
                    ),
                    React.createElement('span', { className: 'wbg-hint' }, '图片 / 视频存入 IndexedDB，刷新后保留'),
                  )
                : null,

              panelSource === 'custom' && uploadError
                ? React.createElement('div', { className: 'wbg-error', style: { marginTop: '8px' } }, uploadError)
                : null,

              panelSource === 'we'
                ? React.createElement('div', { className: 'wbg-actions' },
                    React.createElement('input', {
                      className: 'wbg-input',
                      value: weBaseDraft,
                      placeholder: 'http://127.0.0.1:8088（装 WE API 插件时保持默认）',
                      onChange: function (e) { setWeBaseDraft(e.target.value) },
                    }),
                    React.createElement('button', {
                      type: 'button',
                      className: 'wbg-btn',
                      onClick: function () { setState({ weBase: weBaseDraft || DEFAULTS.weBase }) },
                    }, '应用地址'),
                    React.createElement('button', {
                      type: 'button',
                      className: 'wbg-btn',
                      disabled: weLoading,
                      onClick: function () { loadWe(weBaseDraft || snap.weBase, true) },
                    }, weLoading ? '刷新中…' : '刷新'),
                    weCache.discovered && weCache.baseUsed && weCache.baseUsed !== (weBaseDraft || snap.weBase || DEFAULTS.weBase)
                      ? React.createElement('span', { className: 'wbg-hint' }, '已自动发现实际服务：' + weCache.baseUsed)
                      : null,
                    React.createElement('label', { className: 'wbg-switch' },
                      React.createElement('input', {
                        type: 'checkbox',
                        checked: snap.syncDesktop,
                        // 开启同步属于「WE 壁纸库」的显式操作：来源切到 we、退出 WE 队列才会生效
                        onChange: function (e) { setState({ source: 'we', syncDesktop: e.target.checked, weQueueEnabled: false }) },
                      }),
                      '同步桌面壁纸',
                    ),
                    snap.syncDesktop ? syncStatusLine() : null,
                  )
                : null,

              panelSource === 'we'
                ? React.createElement('div', { className: 'wbg-filters' },
                    React.createElement('div', { className: 'wbg-filter-row' },
                      React.createElement('span', { className: 'wbg-filter-label' }, '类型'),
                      weChip(weTypeFilter === 'all', '全部', function () { setWeTypeFilter('all') }),
                      weChip(weTypeFilter === 'video', '视频', function () { setWeTypeFilter('video') }),
                      weChip(weTypeFilter === 'scene', '场景', function () { setWeTypeFilter('scene') }),
                      weChip(weTypeFilter === 'web', '网页', function () { setWeTypeFilter('web') }),
                    ),
                    React.createElement('div', { className: 'wbg-filter-row' },
                      React.createElement('span', { className: 'wbg-filter-label' }, '分级'),
                      weChip(weRatingFilter === 'all', '全部', function () { setWeRatingFilter('all') }),
                      weChip(weRatingFilter === 'safe', '非18+', function () { setWeRatingFilter('safe') }, 'Everyone / 未标注分级'),
                      weChip(weRatingFilter === 'mature', '18+', function () { setWeRatingFilter('mature') }, 'Mature / Questionable'),
                      (function () {
                        var total = (weList || []).length
                        if (!total) return null
                        var count = (weList || []).filter(weMatchesFilters).length
                        return React.createElement('span', { className: 'wbg-filter-count' }, '共 ' + total + ' · 筛选出 ' + count)
                      })(),
                    ),
                  )
                : null,

              panelSource === 'builtin' ? builtinGridNode : null,
              panelSource === 'custom'
                ? React.createElement(React.Fragment, null, queueSection('custom'), customGridNode)
                : null,
              panelSource === 'we'
                ? React.createElement(React.Fragment, null, queueSection('we'), weStaleBar(), weGridNode)
                : null,

            ),

            // 折叠线：设置弹窗里拖动调宽度、双击折叠 / 展开；独立页面里它只是分隔线，只拖宽度，不能折叠。
            React.createElement('div', {
              className: 'wbg-split',
              role: 'separator',
              'aria-orientation': 'vertical',
              'aria-label': inDialog ? '折叠线：拖动调整外观侧栏宽度，双击折叠' : '分隔线：拖动调整外观侧栏宽度',
              tabIndex: 0,
              title: inDialog ? '拖动调整宽度 · 双击折叠' : '拖动调整宽度',
              onPointerDown: onSplitDown,
              onDoubleClick: inDialog ? toggleSide : undefined,
              onKeyDown: onSplitKey,
            }),

            // 右栏：外观侧栏（原生背景 / 标题区快捷开关 / 设置页透出壁纸 + 五个滑杆 + 底部按钮）
            React.createElement('aside', { className: 'wbg-side', id: 'wbg-side', 'aria-label': '外观设置' },
              React.createElement('div', { className: 'wbg-side-in' },
              React.createElement('div', { className: 'wbg-side-head' },
                React.createElement('div', { className: 'wbg-group-title' }, '外观'),
                inDialog
                  ? React.createElement('button', {
                      type: 'button',
                      className: 'wbg-link-btn',
                      onClick: toggleSide,
                      title: '收起外观侧栏（壁纸网格占满宽度）',
                    }, '收起')
                  : null,
              ),
              React.createElement(NativeBackgroundRow),
              React.createElement(HeaderQuickToggleRow),
              React.createElement(PanelTranslucentRow),
              sliderRow({ stacked: true, label: '浅色雾层', value: snap.lightFog, min: 0, max: 100, unit: '%', disabled: !!snap.nativeBackground, onChange: function (n) { setState({ lightFog: n }) } }),
              sliderRow({ stacked: true, label: '深色遮罩', value: snap.overlayOpacity, min: 0, max: 100, unit: '%', disabled: !!snap.nativeBackground, onChange: function (n) { setState({ overlayOpacity: n }) } }),
              sliderRow({ stacked: true, label: '背景模糊度', value: snap.blur, min: 0, max: 20, unit: 'px', onChange: function (n) { setState({ blur: n }) } }),
              sliderRow({ stacked: true, label: '背景亮度', value: snap.brightness, min: 50, max: 150, unit: '%', onChange: function (n) { setState({ brightness: n }) } }),
              sliderRow({ stacked: true, label: '安全放大', value: snap.safeZoom, min: 0, max: 10, unit: '%', onChange: function (n) { setState({ safeZoom: n }) } }),

              React.createElement('div', { className: 'wbg-actions' },
                React.createElement('button', { type: 'button', className: 'wbg-btn', onClick: resetAll }, '恢复默认'),
                React.createElement('button', {
                  type: 'button',
                  className: 'wbg-btn',
                  disabled: !!(updateInfo && updateInfo.status === 'checking'),
                  onClick: checkUpdate,
                }, updateInfo && updateInfo.status === 'checking' ? '检查中…' : '检查更新'),
                updateStatusNode(),
              ),
              // 支持插件 / 征集建议：打开 GitHub 仓库点 Star 或新建 Issue（外观卡片在设置弹窗与独立页面共用）
              React.createElement('a', {
                className: 'wbg-btn wbg-star-btn',
                href: 'https://github.com/nishuoyang/dsh-wallpaper-bg',
                target: '_blank',
                rel: 'noopener noreferrer',
                title: '在 GitHub 打开仓库',
              },
                React.createElement(StarIcon),
                React.createElement('span', null, '如果觉得插件有用，欢迎给仓库点个 Star'),
              ),
              // 征集建议 / 想法：直接打开仓库的新建 Issue 功能建议模板；桌面端由宿主交给系统默认浏览器。
              React.createElement('a', {
                className: 'wbg-btn wbg-star-btn wbg-feedback-btn',
                href: 'https://github.com/nishuoyang/dsh-wallpaper-bg/issues/new?template=feature_request.yml',
                target: '_blank',
                rel: 'noopener noreferrer',
                title: '在 GitHub 新建 Issue，提出建议或想法',
              },
                React.createElement(FeedbackIcon),
                React.createElement('span', null, '因为开发者没有idea了，所以大家对插件有什么建议或者想法都可以提'),
              ),
              ),
            ),
          ),
        )
      }

      // ---------- 左侧栏「壁纸」入口的主页面 ----------
      // 图标：Wallpaper Engine 2.0 标志的造型（两片圆角壁纸卡片 + 齿轮中孔），做成侧栏可用的单色版；
      // 上层卡片用同色半透明叠出层次，避免深色 / 浅色主题下两片卡片糊成一团。
      // 直接返回 SVG 根节点（侧栏 panel row 把它放在 glyph 槽里，不套 wrapper 才不会基线偏移）。
      function WallpaperPanelIcon(props) {
        var size = props && props.size ? props.size : 16
        return React.createElement('svg', {
          width: size, height: size, viewBox: '0 0 145 144', fill: 'none',
          'aria-hidden': 'true', focusable: 'false',
        },
          React.createElement('path', {
            d: 'M22.34,139.89h69a18.83,18.83,0,0,0,18.84-18.84v-1H99.81v1a8.51,8.51,0,0,1-8.51,8.51h-69a8.51,8.51,0,0,1-8.5-8.51V52.18a8.51,8.51,0,0,1,8.5-8.51H71.55c15.1.34,27.78,12.26,28.17,27.43a28.1,28.1,0,0,1-8,20.41h11.62a4.38,4.38,0,0,0,4-2.46A39.9,39.9,0,0,0,110,81.61h8a2.83,2.83,0,0,0,2.82-2.82V64.9a2.82,2.82,0,0,0-2.82-2.82h-8a39.37,39.37,0,0,0-4.37-10.5L111.25,46a2.82,2.82,0,0,0,0-4l-9.81-9.82a2.82,2.82,0,0,0-4,0l-5.63,5.63A39.58,39.58,0,0,0,81.31,33.4V25.46a2.82,2.82,0,0,0-2.82-2.82H64.61a2.82,2.82,0,0,0-2.82,2.82v6.72H22.34A18.85,18.85,0,0,0,3.5,51v70A18.84,18.84,0,0,0,22.34,139.89Z',
            fill: 'currentColor',
          }),
          React.createElement('circle', { cx: '71.55', cy: '71.84', r: '15.7', fill: 'currentColor' }),
          React.createElement('path', {
            d: 'M120.76,3.79h-69A18.84,18.84,0,0,0,33,22.64v1H43.3v-1a8.5,8.5,0,0,1,8.5-8.51h69a8.5,8.5,0,0,1,8.5,8.51V91.51a8.5,8.5,0,0,1-8.5,8.51H72.19l-.64,0c-15.1-.33-27.78-12.26-28.17-27.42a28.1,28.1,0,0,1,8-20.41H39.79a4.38,4.38,0,0,0-3.95,2.46,39.65,39.65,0,0,0-2.71,7.45h-8a2.82,2.82,0,0,0-2.82,2.82V78.79a2.83,2.83,0,0,0,2.82,2.82h8a39.37,39.37,0,0,0,4.37,10.5l-5.63,5.63a2.82,2.82,0,0,0,0,4l9.81,9.82a2.82,2.82,0,0,0,4,0l5.63-5.63a39.55,39.55,0,0,0,10.51,4.36v8a2.82,2.82,0,0,0,2.82,2.82H78.49a2.82,2.82,0,0,0,2.82-2.82V111.5h39.45A18.84,18.84,0,0,0,139.6,92.66v-70A18.85,18.85,0,0,0,120.76,3.79Z',
            fill: 'currentColor', fillOpacity: '0.55',
          }),
        )
      }

      // 主页面外壳：主区域（#root .centerCol）给页面铺满高度，页面自己滚动。
      // 内容就是设置弹窗里的同一块 WallpaperPanel，只是去掉弹窗专用行为（见 inDialog）。
      function WallpaperPage() {
        return React.createElement('section', { className: 'wbg-page', 'data-wbg-page': 'true' },
          React.createElement('header', { className: 'wbg-page-head', 'data-window-drag': 'true' },
            React.createElement('div', null,
              React.createElement('h1', { className: 'wbg-page-title' }, '壁纸'),
              React.createElement('p', { className: 'wbg-page-intro' },
                '壁纸来源、播放队列与外观设置；与「设置 → 壁纸」共用同一套配置。'),
            ),
          ),
          React.createElement('div', { className: 'wbg-page-body' },
            React.createElement(WallpaperPanel, { mode: 'page' }),
          ),
        )
      }

      // ---------- 注册标题区快捷开关（conversation.header.leading：根作用域，空白首页与会话页都可见） ----------
      // 默认不渲染（headerQuickToggle=false）；在设置 →「壁纸」→「外观」里打开后，标题区才出现胶囊开关。
      slots.inject('conversation.header.leading', function () {
        return slots.register(
          { name: 'conversation.header.leading', priority: -1 },
          function () { return React.createElement(HeaderQuickToggle) },
        )
      })

      // ---------- 注册设置选项卡 ----------
      slots.inject('settings.section', function () {
        return slots.register(
          { name: 'settings.section', id: 'wallpaper', order: 30, label: '壁纸' },
          function (props) {
            return React.createElement(WallpaperPanel, {
              close: props && props.close ? props.close : undefined,
              mode: 'dialog',
            })
          },
        )
      })

      // ---------- 注册「通用设置 → 外观」之后的主题配色行 ----------
      // order 10.5：外观是 10、字体大小是 11，插在两者之间，视觉上属于外观区。
      slots.inject('settings.general.item', function () {
        return slots.register(
          { name: 'settings.general.item', id: 'wallpaper-palette', order: 10.5 },
          function () { return React.createElement(PaletteRow) },
        )
      })

      // ---------- 注册左侧栏「壁纸」独立页面 ----------
      // 主区域 main 是 keyed slot：入口点击时宿主调 layout.selectPanel(id)，再按这个 key 找页面；
      // 侧栏入口 sidebar.panellist 在「新会话」下方，与内置「插件」(order 0)、「定时任务」(order 10) 并列，
      // 新条目排在它们之后。两处用同一个 id，设置弹窗里的「壁纸」选项卡保留不动、共用同一份状态。
      var PANEL_ID = 'wallpaper'
      slots.inject('main', function () {
        return slots.register(
          { name: 'main', key: PANEL_ID },
          function () { return React.createElement(WallpaperPage) },
        )
      })
      slots.inject('sidebar.panellist', function () {
        return slots.register(
          { name: 'sidebar.panellist', id: PANEL_ID, order: 20, label: '壁纸' },
          WallpaperPanelIcon,
        )
      })

      // ---------- 清理与启动 ----------
      ctx.effect(function () {
        return function () {
          stopSyncPolling()
          window.removeEventListener('resize', onWindowResize)
          if (toneRaf) { window.cancelAnimationFrame(toneRaf); toneRaf = 0 }
          document.removeEventListener('visibilitychange', onVisible)
          clearQueueTimer()
          if (themeOverrideDispose) { themeOverrideDispose(); themeOverrideDispose = null }
          clearCustomThemeVars()
          if (themeObserver) themeObserver.disconnect()
          if (brandObserver) brandObserver.disconnect()
          if (brandPaintRaf) { window.cancelAnimationFrame(brandPaintRaf); brandPaintRaf = 0 }
          if (brandRetryTimer) { window.clearTimeout(brandRetryTimer); brandRetryTimer = 0 }
          if (document.body) {
            document.body.removeAttribute('data-dshw-native-bg')
            document.body.removeAttribute('data-dshw-palette')
            document.body.removeAttribute('data-dshw-panel-translucent')
          }
          disposeLayer()
          // 面板侧的两个 objectURL 缓存必须显式释放：它们各自把一份 blob 钉在内存里，
          // 旧实现只在「删除单张壁纸」时 revoke，卸载 / 关面板时全部泄漏。
          // （正在当背景显示的那一个由 disposeLayer → clearActive 处理，这里只收面板网格的。）
          objUrlCache.forEach(function (url) { try { URL.revokeObjectURL(url) } catch (e) { /* 忽略 */ } })
          objUrlCache.clear()
          vidThumbCache.forEach(function (url) { try { URL.revokeObjectURL(url) } catch (e) { /* 忽略 */ } })
          vidThumbCache.clear()
          if (styleTag && styleTag.parentNode) styleTag.remove()
        }
      })
      applyNow().catch(function () { /* 保持默认 */ })
    }

    exports.apply = apply
    exports.inject = inject
    return module.exports
  },
})
