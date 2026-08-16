---
id: portal-001-unified-entry
title: 统一入口（Portal）——登录一次，分别进入 Multica / BspBuddy
type: tech-spec
related: [portal-01-sso-ticket-exchange, portal-001-feishu-redirect-uris, portal-002-shell-ui, portal-002-design-tokens]
---

# 统一入口（Portal）

## 概述

不合并 Multica 与 BspBuddy 的代码与文档，也不做一个包含两套完整 UI 的「超级 App」。目标是**一个入口、一次登录**，之后可无缝在 Multica（AI 协作看板）与 BspBuddy（企业 AI 工作台 / 治理中心）之间切换。

模式参考：DeepSeek Harness（`dsh`）的「**一个壳 + 可插拔 UI 表面**」——产品表面是插件 bundle 的组合，UI 通过命名 slot 挂载，切换表面不触碰业务内核。我们把「壳 = 身份与入口」、「表面 = Multica / BspBuddy」。

### 图示

| 图 | 说明 |
|----|------|
| [架构图](../assets/portal-001-architecture.html) | 壳 / 两个产品表面 / 独立 JWT 与数据 |
| [登录时序](../assets/portal-001-login-sequence.html) | 首次登录 → 进入 Multica → 静默切 BspBuddy |
| [壳层 UI PRD](../prd/portal-002-shell-ui.md) | 页面 / Desktop 顶栏 / 视觉原则（已采纳） |
| [设计 Token](../reference/portal-002-design-tokens.md) | 色板 / 间距 / 布局常量 |

```text
        ┌────────────────────────────┐
        │  Portal（壳：身份 + 入口）   │
        │  登录一次 → 两个入口卡片      │
        └───────┬──────────┬─────────┘
                │          │
        ┌───────▼───┐  ┌───▼────────┐
        │  Multica   │  │  BspBuddy   │
        │ surface    │  │ surface     │
        │ (自己会话)  │  │ (自己会话)   │
        └────────────┘  └─────────────┘
```

## 设计目标

| 目标 | 约束 |
|------|------|
| 一个入口，一次登录 | **仅飞书**登录；产品各自发行会话 JWT |
| 无缝切换 | 单窗三表面切换 + 深链上下文，不要求重登 |
| 不合并业务 | 不共用业务用户表；不写死一套 UI |
| 各自演进 | Multica / BspBuddy 独立发布、独立 UI、独立会话 |

## 分层

| 层 | 职责 | 归属 |
|----|------|------|
| IdP | 谁是用户（飞书 `union_id` / `open_id` + 可选 email） | **仅飞书**开放平台 OAuth（企业自建应用） |
| Portal | 登录后展示两个入口；发「产品跳转」请求 | **独立 Web 小站**（主入口）；桌面可打开同一入口或深链拉起 |
| Multica | 自己的认证与会话（`multica_auth` JWT + workspace） | 现有产品 |
| BspBuddy | 自己的认证与会话（FastAPI JWT + tenant/roles） | 现有产品 |

## 关键流程：登录与静默换票

```text
用户 → Portal → 飞书 OAuth 登录
     → Portal 拿到身份 (union_id / open_id, 可选 email)
     → 点「进入 Multica」→ code 换 Multica JWT（现有 user/workspace）
     → 点「进入 BspBuddy」→ code 换 Buddy JWT（现有 tenant/roles）
     → 飞书会话未过期时，产品间互跳 = 静默换票，无感
```

- **唯一登录方式：飞书。** 不做 Google / 密码 / 通用 OIDC 作为 Portal 入口（产品内既有本地登录可保留作运维后门，但不进统一入口主路径）。
- 账户关联键：飞书 **`union_id`（优先）或同应用 `open_id`**；有通讯录权限时再附带 `email`（小写）。**不合并** Multica `users` 与 BspBuddy `User` 表。
- 飞书会话过期 → 统一回 Portal 再走飞书授权。
- **换票走 Portal BFF**（签发短命一次性 `portal_code`），不依赖浏览器隐藏 iframe / 第三方 cookie。
- 注意：Multica / BspBuddy 现有「飞书/Lark」多为**渠道 Bot 接入**，与本 Spec 的**用户登录 SSO** 不是同一条链路；SSO 为新增能力。

### 换票 API 契约

#### Portal 签发

```http
POST /api/portal/codes
Authorization: Portal session
{ "target": "multica" | "bspbuddy", "return_url": "..." }
→ { "code": "...", "expires_in": 60, "redirect_url": "https://…/auth/sso?code=…" }
```

约束：`code` 一次性、TTL ≤ 60s、绑定 `target` + `union_id`/`open_id`；用过即废。  
验 code：产品回调 Portal **introspect**（优先），避免多处持共享密钥。

#### Multica 兑换（挂在现有 `POST /auth/google` 旁）

```http
POST /auth/portal
{ "code": "...", "redirect_uri": "..." }
→ { "token": "...", "user": { ... } }   // 同 LoginResponse；并 SetAuthCookies
```

实现挂点：`server/internal/handler/auth.go` · `findOrCreateUser` → `issueJWT`。

#### BspBuddy 兑换（挂在现有 `POST /api/auth/login` 旁）

```http
POST /api/auth/portal
{ "code": "...", "tenant_id": "..." }   // tenant 可缺省：用户默认租户
→ { "token": "...", "user": { ... } }   // 同 LoginResponse
```

实现挂点：`backend/app/api/auth.py` · `create_access_token`。

实现分期见 Plan [`portal-01`](../plans/portal-01-sso-ticket-exchange.md)。  
飞书后台要登记的回调地址见 [`portal-001-feishu-redirect-uris`](../reference/portal-001-feishu-redirect-uris.md)。  
**Multica 仓要维护什么**见 [`portal-001-multica-integration`](../reference/portal-001-multica-integration.md)。

## 无缝切换（体验）

| 方式 | 适用 |
|------|------|
| 单窗三表面（同一 BrowserWindow 顶栏切换 Portal / Multica / BspBuddy） | Desktop 为主 |
| Launcher 一键唤起（focus 已有进程，否则拉起并带登录态） | 想要总入口 |
| 深链上下文（`?from=bspbuddy&agent=…&issue=…`） | 从一端带上下文跳另一端 |

深链字段（少而精）：

- `workspace` / `tenant` → 目标空间映射
- `agent_id`（BspBuddy expert）→ Multica Agent
- `issue_id` / 任务引用 → 打开详情
- `return_url` → 原路返回

无映射则退化：进对方首页，但已登录。

## 借鉴 dsh 的具体映射

| dsh 概念 | 我们的 Portal 映射 |
|----------|--------------------|
| 壳 = 身份与入口 | Portal 只做身份与跳转，不承载业务 |
| 产品表面 = bundle / slot 组合 | Multica surface / BspBuddy surface = 两个独立挂载 |
| 共享 React / seed 模块 | Portal 内可共用一套基础组件与身份上下文 |
| 插件双面（host + browser） | 登录/鉴权在 host 层；UI 按 surface 隔离加载 |

## 明确不做

- 一个超级 App 内嵌两套完整 UI
- 共用业务用户表 / 单一业务 JWT
- Portal 直接当业务后端
- 把 Multica / BspBuddy 重写成 dsh 插件

## 落地优先级

1. **共享飞书登录 + 静默换票**（必须）
2. **桌面单窗切换 / Launcher focus**（立刻好用）
3. **深链上下文**（Agent / Issue / return_url）
4. 后续：Portal「最近项目」两边各露一条

## 验收标准

- [ ] 仅用飞书登录一次，即可分别进入 Multica 与 BspBuddy，无需重复登录
- [ ] 飞书会话有效期内，产品间互跳无感（静默换票）
- [ ] 桌面单窗切换或 Launcher 唤起均可秒切
- [ ] 深链能把 agent / issue 上下文带到另一端（无映射则回首页）
- [ ] Multica / BspBuddy 业务代码与文档未合并
- [ ] Portal 入口不提供非飞书登录选项
