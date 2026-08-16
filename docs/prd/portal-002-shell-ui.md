---
id: portal-002-shell-ui
title: Portal 壳层 UI — 统一入口页面与 Desktop 顶栏
type: prd
related: [portal-001-unified-entry, portal-01-sso-ticket-exchange, portal-002-design-tokens]
status: accepted
as_of: 2026-08-15
impl: portal/
---

# Portal 壳层 UI — 统一入口页面与 Desktop 顶栏

> **落档状态：已采纳（accepted）**。对应本地实现 `portal/`（Web 小站 + Electron Launcher）。  
> 后续接真仓时：**壳层视觉与交互以本文为准**；业务产品 UI 仍归 Multica / BspBuddy 各自演进。  
> Token / 尺寸数据见 [`portal-002-design-tokens`](../reference/portal-002-design-tokens.md)。

## 1. 产品目标

| 目标 | 说明 |
|------|------|
| 一个入口 | 未登录只见飞书登录；已登录只见两张产品入口卡 |
| Web + Desktop 同构 | Desktop 加载同一套页面，不另做业务 UI |
| 克制、可读 | 反 slop：无蓝紫渐变、无堆叠卡片、无装饰性动效 |
| 状态齐全 | 加载 / 成功 / 错误 / 空引导均有文案与下一步 |

**不做：** 非飞书登录按钮；Portal 内嵌两套完整业务；用裸 UUID 当主路径绑定。

## 2. 信息架构与页面

```text
Portal 壳
├── /                      入口页（登录 / 选工作台）
├── /feishu.html           飞书授权（仅 FEISHU_MODE=dev）
├── /product.html?product=  Mock 产品落地（Multica | BspBuddy）
└── Desktop 壳             同一 URL + 标题栏菜单同行
```

### 2.1 入口页 `/`

**未登录**

```text
┌─ topbar: 品牌 · [Desktop?] · 模式徽标 ──────────────┐
│ PORTAL · UNIFIED ENTRY                              │
│ 一个入口，一次登录                                    │
│ 说明文案…                                            │
│ ┌─ login-card ─────────────────┐                    │
│ │ 登录仅支持飞书                 │                    │
│ │ [使用飞书登录]                 │                    │
│ │ 注：dev 走本地模拟授权          │                    │
│ └──────────────────────────────┘                    │
└─────────────────────────────────────────────────────┘
```

**已登录**

```text
┌─ topbar: 品牌 | Portal Multica BspBuddy | 徽标 | 退出 ┐
│ 用户头像字 + 姓名 + union_id / email / source            │
│ 选择要进入的工作台                                     │
│ ┌─ entry 等宽等高 ─┐  ┌─ entry 等宽等高 ─┐            │
│ │ endpoint 徽标     │  │ endpoint 徽标     │            │
│ │ Multica           │  │ BspBuddy          │            │
│ │ 短描述…           │  │ 短描述…           │            │
│ │ [进入 Multica]    │  │ [进入 BspBuddy]   │            │
│ │ status 行         │  │ status 行         │            │
│ └───────────────────┘  └───────────────────┘            │
└─────────────────────────────────────────────────────────┘
```

交互要点：

- 仅「使用飞书登录」一个主 CTA（强调色）。
- 「进入 *」：Web = 同页跳转 SSO；Desktop = **独立窗**打开，入口页保留，status 提示「已在独立窗口打开」。
- 两卡 **等宽、等高、顶齐、按钮贴底**；禁止第二张因相邻 margin 被顶歪。
- 签发中按钮禁用 +「签发中…」；失败可「重试」。

### 2.2 飞书模拟授权 `/feishu.html`（dev）

- 演示用户列表（姓名 + email），单选后「授权并继续」。
- 正式 `FEISHU_MODE=prod` 不出现此页（跳飞书开放平台）。

### 2.3 产品落地 `/product.html`

| 状态 | 表现 |
|------|------|
| 换票中 | `state-loading` |
| 成功 | `state-ok` + 用户 / workspace\|tenant +「返回 Portal」「再次进入」 |
| 已有会话 | 「已有登录态，无需重登（静默换票生效）」 |
| 未登录 / code 无效 | `state-error` + 引导从 Portal 进入 |
| Desktop 返回 | focus Portal 窗，**不关**产品窗 |

### 2.4 Desktop 顶栏（标题 + 菜单同一行）

```text
┌─ 36px 拖拽顶栏 ──────────────────────────────── [─ □ ×] ─┐
│ 品牌  [Portal]  Multica  BspBuddy     Desktop  模式  [退出] │
└───────────────────────────────────────────────────────────┘
```

选中态：当前产品项为「黑字加粗 + 浅灰底 `#f4f4f5` + 底部 2px 橙条」，非选中项为次要灰字无底。

| 规则 | 说明 |
|------|------|
| 单行 | 无原生第二行菜单栏（`autoHideMenuBar` + `titleBarOverlay` / `hiddenInset`） |
| 菜单 | 内联：Portal / Multica / BspBuddy；**单窗切换内容区**（不新开产品窗） |
| 选中态 | `.is-active`：黑字加粗 + 浅灰底 + 底部橙条（一眼可见当前产品） |
| 拖拽 | 顶栏 `-webkit-app-region: drag`；按钮 / 链接 / 菜单 `no-drag` |
| 单窗 | 始终一个 BrowserWindow；chrome 顶栏 + 内容 WebContentsView；BspBuddy 为进程内完整 UI |
| 协议占位 | `multica-portal://` · `multica://`（冷启动可选；进入主路径为同窗切换） |

## 3. 视觉原则（冻结）

1. **品牌信号**：顶栏「Portal·统一入口」始终可见；H1 不压过品牌。
2. **配色**：墨色字 + 浅灰底 + **暖橙强调**（飞书 CTA）；语义绿/琥珀/红仅用于状态。
3. **字体**：正文无衬线；H1 衬线；徽标 / endpoint / 技术注等宽。
4. **圆角**：卡片 8px；按钮 / 徽标 4px。禁止 >12px。
5. **动效**：按钮 hover 轻抬升 + 0.2s；尊重 `prefers-reduced-motion`。
6. **卡片**：仅交互容器用 card；入口区两卡并排，**禁止**第三层套卡。
7. **禁止**：蓝紫渐变、发光、rounded-full 药丸堆、多阴影层、emoji 装饰。

完整 token 表 → [`portal-002-design-tokens`](../reference/portal-002-design-tokens.md)。  
实现源：`portal/public/styles.css`。

## 4. 文案与空态（中文）

| 场景 | 文案方向 |
|------|----------|
| Hero | 「一个入口，一次登录」 |
| 登录引导 | 「登录后即可选择要进入的工作台。登录仅支持飞书。」 |
| 选工作台 | 「选择要进入的工作台」 |
| 签发中 | 「正在签发一次性 portal_code…」 |
| Desktop 已切换 | 「已在当前窗口打开（可用顶栏切换）」 |
| 换票失败 | 「portal_code 无效、已使用或目标不符，请从 Portal 重新进入」 |
| 产品未登录 | 「尚未登录：请从 Portal 入口进入本产品」 |

## 5. 验收（壳层）

- [x] 未登录无非飞书登录入口
- [x] 已登录两卡等宽等高、按钮底齐
- [x] 加载 / 错误 / 成功态可见
- [x] Desktop 标题栏与菜单同一行；**单窗**切换 Portal / Multica / BspBuddy
- [x] BspBuddy real：同窗嵌入完整 UI（非独立 Electron / 非仅换票页）
- [x] Multica real：同窗嵌入 Multica Web **`/login`**（换票注入 `multica_token`；勿嵌宣传页 `/`；需 Web :3000）
- [x] Web / Desktop 共用同一套页面与样式

## 6. 实现对照

| 产物 | 路径 |
|------|------|
| 样式 / token | `portal/public/styles.css` |
| 入口 / 飞书 / 产品页 | `portal/public/{index,feishu,product}.html` |
| Desktop 顶栏脚本 | `portal/public/desktop-chrome.js` |
| Electron | `portal/desktop/{main,preload}.cjs` |
| 运行说明 | `portal/README.md` |
