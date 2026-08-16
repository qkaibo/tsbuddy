---
id: portal-002-design-tokens
title: Portal 壳层设计 Token 与布局常量
type: reference
related: [portal-002-shell-ui, portal-001-unified-entry]
as_of: 2026-08-15
source: portal/public/styles.css
---

# Portal 壳层设计 Token 与布局常量

> 纯数据参考。语义与交互见 PRD [`portal-002-shell-ui`](../prd/portal-002-shell-ui.md)。  
> **真相源代码**：`portal/public/styles.css` 的 `:root`；改 token 先改 CSS，再同步本表。

## 颜色

| Token | 值 | 用途 |
|-------|-----|------|
| `--ink` | `#1a1a1a` | 主文字 / 主按钮底 |
| `--muted` | `#666666` | 次要说明 |
| `--faint` | `#999999` | 技术注、页脚 |
| `--accent` | `#ea580c` | 飞书 CTA、链接、品牌点、顶栏选中底部条 |
| `--accent-soft` | `#fff4ec` | 飞书模拟授权用户选项 hover/selected 浅底 |
| `--bg` | `#fafafa` | 页面底 |
| `--surface` | `#ffffff` | 卡片 / 顶栏 |
| `--border` | `#e5e5e5` | 分割线、描边 |
| `--ok` / `--ok-bg` | `#16a34a` / `#f0fdf4` | 成功态 |
| `--warn` / `--warn-bg` | `#d97706` / `#fef9c3` | 警告徽标（本地模拟飞书） |
| `--err` / `--err-bg` | `#dc2626` / `#fef2f2` | 错误态 |

暗色：跟随 `prefers-color-scheme: dark` 覆盖 ink/bg/surface/border（见 CSS）。

## 间距（4px 基准）

| Token | 值 |
|-------|-----|
| `--space-1` | 4px |
| `--space-2` | 8px |
| `--space-3` | 12px |
| `--space-4` | 16px |
| `--space-6` | 24px |
| `--space-8` | 32px |
| `--space-12` | 48px |

## 圆角 / 字体 / 动效

| Token | 值 |
|-------|-----|
| `--radius` | 8px（卡片） |
| `--radius-sm` | 4px（按钮、徽标） |
| `--font-sans` | PingFang SC / Microsoft YaHei / Segoe UI / system-ui |
| `--font-serif` | Source Han Serif SC / Songti SC / Noto Serif SC / Georgia |
| `--font-mono` | Cascadia Mono / ui-monospace / SF Mono / Consolas |
| 正文 | 16px / line-height 1.75 |
| H1 | `clamp(1.9rem, 3.4vw + 0.6rem, 2.6rem)` 衬线 |
| 过渡 | 0.2s `cubic-bezier(0.4, 0, 0.2, 1)` |

## 布局常量

| 项 | 值 |
|----|-----|
| 内容最大宽 `.wrap` | 960px |
| 登录卡最大宽 `.login-card` | 420px |
| 入口网格 | `repeat(2, minmax(0, 1fr))`；≤640px 单列 |
| 入口卡 | `height: 100%`；按钮 `width: 100%; margin-top: auto` |
| 网格内相邻 card | `margin-top: 0`（覆盖全局 `.card + .card`） |
| Desktop 顶栏高 | `env(titlebar-area-height, 36px)`；Electron `TITLEBAR_HEIGHT = 36` |
| Desktop 窗控避让 | `padding-right` 用 `titlebar-area-*` env |
| 顶栏菜单选中态 | `.titlebar-menu button.is-active`：字 `--ink` + 加粗 600 + 浅灰底 `#f4f4f5` + 底部 2px 橙条 `--accent` |

## 组件 class 清单

| Class | 角色 |
|-------|------|
| `.topbar` | 顶栏 / Desktop 拖拽标题行 |
| `.titlebar-menu` | Desktop 内联窗口菜单 |
| `.brand` | 品牌字 |
| `.badge` / `.badge-warn` | 模式徽标 |
| `.card` / `.login-card` / `.entry-card` | 交互容器 |
| `.entry-grid` | 两列入口 |
| `.btn` / `.btn-primary` / `.btn-accent` / `.btn-sm` | 按钮 |
| `.user-chip` / `.user-avatar` | 已登录身份 |
| `.state-box` + `.state-loading\|ok\|error` | 产品落地状态条 |
| `.endpoint` | 技术 endpoint 徽标 |

## Electron 窗体（与 UI 配套）

| 项 | 值 |
|----|-----|
| Portal 默认尺寸 | 1080 × 760（min 720 × 520） |
| 产品窗默认尺寸 | 1180 × 800 |
| Windows | `titleBarStyle: hidden` + `titleBarOverlay` |
| macOS | `titleBarStyle: hiddenInset` |
| 菜单栏 | `autoHideMenuBar: true`（不占第二行） |
