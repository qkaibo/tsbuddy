# tsbuddy-portal · 本地自包含实现

`portal-001`（统一入口）P1 的**本地自包含版**：一套能跑起来的 Portal，走通
「飞书登录 → 一次性 `portal_code` 静默换票 → 分别进入 Multica / BspBuddy」。

**设计已落档（accepted）**：

- 壳层 UI / 交互：[docs/prd/portal-002-shell-ui.md](../docs/prd/portal-002-shell-ui.md)
- Token / 布局常量：[docs/reference/portal-002-design-tokens.md](../docs/reference/portal-002-design-tokens.md)

**BspBuddy 真仓对接**（`BSPBUDDY_MODE=real`）：

```bash
# Portal .env
BSPBUDDY_MODE=real
BSPBUDDY_BASE_URL=http://127.0.0.1:52020
# Native IDE 不在 Portal 本机：不填则把 127.0.0.1 改写成 PORTAL_BASE_URL 主机名
# BSPBUDDY_PUBLIC_BASE_URL=http://10.2.130.9:52020
BSPBUDDY_LAUNCH=embed          # Desktop 单窗嵌入完整 UI（默认）
# BSPBUDDY_ROOT=D:\work\BspBuddy

# BspBuddy backend .env
PORTAL_INTROSPECT_URL=http://127.0.0.1:3100/api/portal/codes/introspect
# 仅服务端种子组织 ID（本地单租户）。正式环境用飞书企业→租户映射。
# 禁止 IDE / 客户端把该值写死为产品默认。契约：docs/tech-spec/auth-001-tenant-binding.md
PORTAL_DEFAULT_TENANT_ID=tenant_demo
# 飞书企业 → 租户映射（P1）。演示：alice/org_acme→tenant_demo，bob/org_beta→tenant_beta
# FEISHU_ORG_TO_TENANT_JSON={"org_acme":"tenant_demo","org_beta":"tenant_beta"}
# BspBuddy 侧亦可配 PORTAL_ORG_TENANT_MAP_JSON（DB binding 优先）
```

**Desktop 单窗嵌入（推荐）**：

1. 在 BspBuddy 仓执行 `npm run build`（产出 `out/main/embed.js` + renderer）
2. Portal：`npm start` 与 `npm run desktop`
3. **不要**同时再开独立 BspBuddy Desktop（会抢 FastAPI 端口）
4. 顶栏 `Portal | Multica | BspBuddy` 在同一窗口切换；进入 BspBuddy 为完整 UI

> ⚠️ **改了 BspBuddy `src/main` 源码后，必须重新 `npm run build`**。Portal 加载的是编译产物 `out/main/embed.js`，不是源码——源码改了不 rebuild，Portal 里跑的还是旧逻辑（曾因此出现过 `AUTH_ME` 丢失「FastAPI/飞书会话优先」分支，重启后 BspBuddy 回落成本地默认 `User` 的 bug）。

**BspBuddy 会话与自动换票**：

- BspBuddy 的 JWT 存在 Electron main 进程**内存**里，Desktop 重启即丢。
- 顶栏切到 BspBuddy 时，若本次进程尚未换过票，Portal 会用**当前 Portal 飞书登录态自动签 `portal_code` 换票**（`showBspbuddySurface` → `issuePortalCodeForBspbuddy`），无需重新登录；签不到 code（Portal 未登录）则回 Portal 登录页，换票失败（code 无效 / API 不可达）则显示 embed-error 页——都不会回落显示错误的本地默认账号。

Web 浏览器无法嵌入 Electron IPC；完整 UI 请用 Portal Desktop。`BSPBUDDY_LAUNCH=http` 仅网页换票页；`protocol` 为旧的外开桌面端路径。

**Multica 真仓对接**（`MULTICA_MODE=real`）：

```bash
# Portal .env
MULTICA_MODE=real
MULTICA_BASE_URL=http://127.0.0.1:8080
MULTICA_WEB_URL=http://127.0.0.1:3000   # 只写 origin；Desktop 会自动拼 /login
MULTICA_LAUNCH=embed                    # Desktop 单窗嵌 Multica Web（产品入口，非宣传页）

# Multica server .env（先跑仓内 Portal 相关 migrate，fork 多为 319/320）
PORTAL_INTROSPECT_URL=http://127.0.0.1:3100/api/portal/codes/introspect
PORTAL_BASE_URL=http://127.0.0.1:3100
PORTAL_ALLOW_CREATE_USER=true
```

**Desktop 嵌 Multica 怎么做（本仓实现约定）**：

1. 换票：`POST {MULTICA_BASE_URL}/auth/portal` → 拿到 `token`
2. 在 **Web origin** 种 `multica_auth` / `multica_csrf`（`:8080` 换票的 Set-Cookie 不会落到 `:3000`）
3. 打开 **`{MULTICA_WEB_URL}/login`**，并写 `localStorage.multica_token` → Multica 应跳进工作台 / onboarding
4. **不要** `loadURL(MULTICA_WEB_URL)` 根路径：`/` 是 Multica **营销宣传页**，不是看板
5. 顶栏来回切换时，若 Multica view 已停在产品页就**复用显示，不重载 `/login`**（避免闪登录框）

联调文档（Portal + Multica 双边）：  
[docs/reference/portal-001-multica-integration.md](../docs/reference/portal-001-multica-integration.md)

**Multica Web 本地起 dev（Windows 注意）**：

Multica `apps/web` 的 dev 脚本是 `sh -c 'next dev ...'`，Windows 无 `sh` 时 `pnpm dev` 会直接 `ELIFECYCLE` 失败。改用 node 直启：

```bash
node node_modules/next/dist/bin/next dev --webpack --port 3000
```

注意：`next dev --webpack` 会持续吃内存（曾涨到 ~7.6GB 拖垮整机），画面卡死时先看 node 进程内存。

## 快速开始

```bash
cd portal
npm install
npm start          # → http://localhost:3100
```

**桌面 Launcher**（同一套后端；未起服务时 Electron 会自动拉起）：

```bash
npm run desktop          # Electron 单窗：顶栏 Portal | Multica | BspBuddy
npm run desktop:check    # 静态检查
npm run desktop:smoke    # 冒烟：单窗切换三表面后退出
npm run check:bspbuddy   # 真仓 BspBuddy 换票
npm run check:multica    # 真仓 Multica 换票（需 API :8080）
```

另一终端可跑主链路自检（需服务已启动）：

```bash
npm run self-check
```

默认 `FEISHU_MODE=dev`，登录走本地模拟的飞书授权界面（选演示用户），
不需要真实飞书应用。切到真实飞书：复制 `.env.example` 为 `.env`，
设 `FEISHU_MODE=prod` 并填 `FEISHU_APP_ID` / `FEISHU_APP_SECRET`，
同时在飞书开放平台登记 `{PORTAL_BASE_URL}/auth/feishu/callback`。

## 本地怎么走通

### Web

1. 打开 `http://localhost:3100` → 点「使用飞书登录」
2. 本地模拟授权页选一个演示用户 → 授权
3. 回到 Portal，出现两张入口卡片（Multica / BspBuddy）
4. 点「进入 Multica」→ 签发一次性 code → 跳到 mock 产品落地页 → 换得独立会话
5. 返回 Portal，再点「进入 BspBuddy」→ 同理换 Buddy 会话

### Desktop

1. `npm run desktop` → 单窗 Launcher（顶栏 `Portal | Multica | BspBuddy`）
2. 飞书登录（同 Web）
3. 点「进入 Multica」→ 同窗切到 Multica 表面：换票后嵌 **`{MULTICA_WEB_URL}/login`**（不是宣传页 `/`）
4. 点「进入 BspBuddy」→ 同窗切到 BspBuddy embed（需 BspBuddy 已 `npm run build`）
5. 顶栏随时切回 Portal；各产品持有**独立** JWT（不合并用户表）
6. 再次启动 `npm run desktop` → 单实例，focus 已有窗

## 接口清单

| 端点 | 说明 | 对应真实位置 |
|------|------|--------------|
| `GET /auth/feishu` | 发起飞书登录（dev 走本地模拟） | Portal 壳 |
| `GET /auth/feishu/callback` | 飞书授权回调，写 Portal 会话 | Portal 壳 |
| `POST /api/portal/codes` | 签发一次性 `portal_code`（60s、绑定 target+union_id） | Portal BFF |
| `POST /api/portal/codes/introspect` | 产品验 code（一次性，用过即废） | Portal BFF |
| `POST /mock/multica/exchange` | mock Multica 兑换 → token+workspace | 真实 `POST /auth/portal`（`multica-main/server/internal/handler/auth.go`） |
| `POST /mock/bspbuddy/exchange` | mock BspBuddy 兑换 → token+tenant | 真实 `POST /api/auth/portal`（`BspBuddy/backend/app/api/auth.py`） |
| `GET /mock/:product/auth/sso` | mock 产品落地页（= `/auth/sso` 页） | 各产品 `{product}/auth/sso?code=…` |
| `GET /mock/:product/me` | 查 mock 产品会话 | — |

## 结构

```
portal/
  server.js               # 所有路由（登录 / BFF / mock 产品）
  desktop/
    main.cjs              # Electron Launcher：单窗三表面（Portal/Multica/BspBuddy）/ 单实例 / 深链协议
    preload.cjs           # portalDesktop IPC bridge
  lib/config.js           # .env 加载与默认配置
  lib/store.js            # 内存 KV + 签名 cookie 会话（演示用）
  lib/feishu.js           # 飞书 OAuth（dev 模拟 / prod 真实）
  lib/mockProducts.js     # 演示用户 + 产品账户 find-or-create
  public/                 # 入口页 / 模拟授权页 / mock 产品落地页
  scripts/self-check.mjs  # Web 主链路自检
  scripts/desktop-check.mjs
```

## 说明与限制

- 会话与 code 都在**内存**中，重启服务即清空；生产换 Redis / 真 JWT。
- mock 产品会话是简化 cookie，真实产品发各自签名的 JWT。
- Desktop 是同一 Web 入口的壳：单窗在 Portal / Multica / BspBuddy 三表面间切换。BspBuddy 通过 `WebContentsView` 内嵌完整 UI（`out/main/embed.js`），Multica 嵌 Web（`MULTICA_WEB_URL`）。
- 深链协议本地注册：`multica-portal://` / `multica://` 始终注册；`bspbuddy://` 仅在非 real+embed 模式注册（单窗 embed 不抢注，见 `registerProtocols`）。
- P2 深链上下文字段与 Portal「最近项目」（P3）不在此实现。
