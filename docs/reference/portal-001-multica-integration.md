---
id: portal-001-multica-integration
title: Multica × Portal 对接指南（给 Multica 仓 / Agent）
type: reference
related: [portal-001-unified-entry, portal-01-sso-ticket-exchange, portal-002-shell-ui]
audience: multica-main maintainers / agents
---

# Multica × Portal 对接指南

> **本文写给 Multica 仓**（`multica-main`）的人与 Agent。  
> 权威契约在 [portal-001](../tech-spec/portal-001-unified-entry.md)；本地 Portal 实现在 `tsbuddy/portal/`。  
> **可复制**：需要落档到 Multica 仓时，把本文件拷到例如 `docs/integrations/portal-sso.md`，并改相对链接即可。本工作区规则默认不直接改 `multica-main`。

## 一句话

Portal 只做**飞书登录 + 一次性 `portal_code`**；Multica 负责**验 code → 映射/建用户 → 发自己的 JWT**，并保证 **Web（:3000）可被 Portal Desktop 单窗嵌入**。

```text
用户 → Portal（飞书）→ 进入 Multica
     → Portal 签发 portal_code（target=multica, TTL≤60s, 一次性）
     → Multica POST /auth/portal 内省 Portal → JWT + cookie
     → Portal Desktop 打开 Multica `{WEB}/login` + 注入 localStorage.multica_token → 进工作台
```

## 已完成（Multica 仓现状，勿重复造）

| 项 | 位置 | 说明 |
|----|------|------|
| `POST /auth/portal` | `server/internal/handler/auth_portal.go` | 内省 Portal → `issueJWT` → `SetAuthCookies` → `LoginResponse{token,user}` |
| `GET /auth/sso` | 同上 `PortalSSOPage` | 最小换票 HTML；`return_url` 仅允许相对路径 |
| 路由注册 | `server/cmd/server/router.go` | `/auth/portal`、`/auth/sso` |
| `feishu_union_id` 列 | migration `315_user_feishu_union_id` | 可空；Portal 用户写入 |
| 索引 | migration `316_user_feishu_union_id_index` | 查询映射 |
| Web token 模式 | `packages/core/auth/store.ts` | `localStorage.multica_token` + `loginWithToken` |
| Desktop 深链登录 | `apps/desktop` | `multica://auth/callback?token=`（与 Portal 嵌入路径不同） |

**不要**把飞书**渠道 Bot**（`integrations/lark`）当成 Portal 登录 SSO。

## Multica 必须保证（运行时 checklist）

### 1. 环境变量（server）

| 变量 | 必填 | 说明 |
|------|:----:|------|
| `PORTAL_INTROSPECT_URL` | ✅ | 例：`http://127.0.0.1:3100/api/portal/codes/introspect` |
| `PORTAL_BASE_URL` | 建议 | 例：`http://127.0.0.1:3100`（SSO 页「返回 Portal」） |
| `PORTAL_ALLOW_CREATE_USER` | 联调建议 `true` | 无映射用户时是否自动建号；生产按策略收紧 |

迁移：先跑 **315、316**，再启 API。

### 2. 契约（不要改破）

**内省（Multica → Portal）**

```http
POST {PORTAL_INTROSPECT_URL}
Content-Type: application/json
{ "code": "<portal_code>", "target": "multica" }
```

成功时 Portal 返回大致：

```json
{
  "valid": true,
  "target": "multica",
  "identity": {
    "union_id": "...",
    "open_id": "...",
    "email": "...",
    "name": "..."
  },
  "return_url": "/"
}
```

**兑换（Portal / 浏览器 → Multica）**

```http
POST /auth/portal
{ "code": "..." }
→ { "token": "<jwt>", "user": { "id", "name", "email", ... } }
```

约束：

- `code` **一次性**；重复兑换必须 4xx
- 关联键优先 **`union_id`**，其次同应用 `open_id`
- 响应必须带 **`token` 字符串**（Portal Desktop embed 依赖它写 `multica_token`）
- Cookie 可继续种；embed 路径主要用 token

### 3. 本地联调进程

| 进程 | 默认地址 | 谁起 |
|------|----------|------|
| Portal BFF | `:3100` | `tsbuddy/portal` → `npm start` |
| Multica API | `:8080` | Multica `server` |
| Multica Web | `:3000` | Multica `apps/web` → `pnpm dev` |
| Portal Desktop | Electron 单窗 | `tsbuddy/portal` → `npm run desktop` |

Portal `.env` 对应项：

```bash
MULTICA_MODE=real
MULTICA_BASE_URL=http://127.0.0.1:8080
MULTICA_WEB_URL=http://127.0.0.1:3000
MULTICA_LAUNCH=embed
```

验证 API 换票（在 Portal 仓）：

```bash
cd portal && npm run check:multica
```

### 4. Portal Desktop 如何「嵌入」Multica（Portal 实现约定）

Portal **不** fork Multica Electron 主进程。当前嵌入方式（实现见 `portal/desktop/main.cjs` → `multicaAppEntryUrl` / `loadMulticaWebWithToken`）：

1. 主进程 `POST {MULTICA_BASE_URL}/auth/portal` 拿 `token`
2. 若 `{MULTICA_WEB_URL}` 可访问：在 **Web origin** 的 Electron session 种 `multica_auth` / `multica_csrf`（主进程对 `:8080` 换票的 Set-Cookie 不会落到 `:3000`），再打开 **`{MULTICA_WEB_URL}/login`**，并写入 `localStorage.multica_token`
3. Multica `/login` 发现已登录 → `resolvePostAuthDestination` → `/{slug}/issues`（或 `/onboarding` / `/workspaces/new`）
4. 若 Web 未就绪：打开 Portal 内 **`/multica-session.html`** 会话页（换票仍算成功）；「打开 Multica Web」也必须进 `/login`，不要进 `/`
5. 顶栏来回切换：若 Multica view 已停在产品页（`multicaViewReady()`：非 `/`、非 `/login`），**直接复用显示，不重载 `/login`**；只有首次进入 / 新换票 / 强制「打开 Web」才重新导航。判断只认 view 当前 URL，**不依赖内存态**（`persist:portal-multica` 的 cookie 登录路径不会置任何内存标记，依赖它会引入重启后每次切换都闪登录框的回归）

#### 硬规则（给改 Portal 的人 / Agent）

| 项 | 正确 | 错误 |
|----|------|------|
| `MULTICA_WEB_URL` | 只写 origin，如 `http://127.0.0.1:3000` | 不要把路径写进 env |
| 嵌入首屏 URL | `{MULTICA_WEB_URL}/login` | `{MULTICA_WEB_URL}/`（那是**营销宣传落地页**，不是工作台） |
| 鉴权 | Web origin 种 `multica_auth`（+ csrf）并写 `multica_token` | 只开根路径指望用户自己点「登录」；或假定 `:8080` 的 Set-Cookie 对 `:3000` 生效 |
| 切换 | view 已停产品页就复用，不重载 `/login` | 每次切回都 `loadURL('/login')`（闪登录框，体验差） |
| 健康检查 | `fetchOk(MULTICA_WEB_URL)` 探活根即可 | 探活成功后仍必须导航到 `/login` |

因此 Multica **必须**：

- Web 继续认 `localStorage.multica_token`（或提供等价、文档化的 handoff，且告知 Portal）
- `NEXT_PUBLIC_API_URL`（或运行时 api base）指向可被嵌入页访问的 Multica API（本机多为 `http://127.0.0.1:8080`）
- 嵌入页不要依赖「仅同站 HttpOnly cookie、且与 Web 不同源」才能登录
- `/login` 在已有 token 时能跳进工作区（官方已有此逻辑；Portal 负责落到正确入口）

## Multica 侧建议待办（按优先级）

### P0 — 保契约（已有则回归即可）

- [ ] CI / 本地：`POST /auth/portal` + 重复 code 4xx
- [ ] migrate 319/320（或仓内 Portal 相关 migration 号） 在新环境默认跑通
- [ ] README 或 `docs/integrations/portal-sso.md` 链到本文（或粘贴副本）

### P1 — 嵌入体验（可选，改 Multica 仓）

- [ ] SSO 页成功后支持跳到 **Web 绝对 URL**（今日 `return_url` 仅相对路径，限制跨端口跳转）
- [ ] 或增加显式 handoff：`/auth/portal/handoff?token=…` → 写 token / 跳工作区首页（比依赖 localStorage 注入更干净）
- [x] Web：嵌入模式隐藏与 Portal 顶栏冲突的自有大标题栏（query 如 `?portal_embed=1`，对标 BspBuddy）— 已落地：onboarding 欢迎页按 `portal_embed=1` 省略「下载桌面端 / web 端继续」，默认走「开始探索」单按钮

### P2 — 完整 Desktop embed（可选，工作量大）

若要求与 BspBuddy 一样「Portal 进程内挂 Multica Electron IPC」：

- [ ] 提供 `apps/desktop` 的 **embed 入口**（`bootstrap` / `mountEmbedView` / `loginWithToken`）
- [ ] `electron` external，供 Portal `import` 同进程挂载
- [ ] 文档与 BspBuddy `apps/desktop/main/embed.ts` 对齐

**当前 Portal 不依赖 P2**；P1 Web 嵌入已够单窗切换。

### P3 — 深链上下文（portal-01 P2）

- [ ] 消费 Portal 带来的 `workspace` / `issue_id` / `agent_id` / `return_url`
- [ ] 无映射时进首页且保持已登录

## 明确不要做

| 不要 | 原因 |
|------|------|
| 合并 Multica / BspBuddy / Portal 用户表 | portal-001 硬约束 |
| 用渠道 Lark Bot OAuth 代替 Portal SSO | 两条链路 |
| 删掉 `token` 只留 cookie 且假定 Web 与 API 同站 | 会弄断 Portal Desktop embed |
| 抢注 `bspbuddy://` 或改 Portal 壳视觉体系 | 壳在 `portal/`；产品 UI 各自演进 |
| 在未约定前改 introspect 字段名 | Portal / BspBuddy / 联调脚本会一起炸 |

## 联调失败时怎么查

| 现象 | 先查 |
|------|------|
| Portal `check:multica` ECONNREFUSED :8080 | Multica API 未起 / 端口不对 |
| 换票 502 introspect | `PORTAL_INTROSPECT_URL`、Portal `:3100` |
| 换票 403 无法建用户 | `PORTAL_ALLOW_CREATE_USER` |
| Desktop 进 Multica **看到宣传/营销页** | 嵌了 `/`；应嵌 `{MULTICA_WEB_URL}/login`（见 `multicaAppEntryUrl`） |
| Desktop 进 Multica 空白 / 仍登录页 / Next 红屏 | Web `:3000` 运行时错误；或 `multica_auth`/`multica_token` 未进 **Web origin**（`:8080` Set-Cookie 无效）；或 AuthInitializer 失败 |
| 顶栏来回切换 Multica **总闪一下登录框** | 切换逻辑在重载 `/login`；应复用已停在产品页的 view（见 `multicaViewReady`） |
| 第二次进同一 code 失败 | 正常（一次性）；应从 Portal 再点「进入」 |
| `pnpm dev` 报 `'sh' 不是内部或外部命令`（Windows） | Multica `apps/web` 的 dev 脚本用 `sh -c`；Windows 无 sh。用 `node node_modules/next/dist/bin/next dev --webpack --port 3000` 直启，或装 Git Bash |

## 相关链接

| 文档 | 用途 |
|------|------|
| [portal-001 统一入口](../tech-spec/portal-001-unified-entry.md) | 总契约 |
| [portal-01 Plan](../plans/portal-01-sso-ticket-exchange.md) | 分期与仓库分工 |
| [portal-002 壳层 UI](../prd/portal-002-shell-ui.md) | 单窗顶栏交互 |
| [飞书 redirect URI](./portal-001-feishu-redirect-uris.md) | 飞书后台登记 |
| `tsbuddy/portal/README.md` | 本地怎么起 Portal |
| `tsbuddy/portal` → `npm run check:multica` | API 换票冒烟 |
