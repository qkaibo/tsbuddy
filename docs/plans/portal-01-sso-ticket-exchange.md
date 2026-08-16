---
id: portal-01-sso-ticket-exchange
title: Portal 统一入口 — 飞书登录 + BFF 静默换票
type: plan
related: [portal-001-unified-entry, portal-002-shell-ui, portal-002-design-tokens]
---

# Plan: Portal 统一入口 — 飞书登录 + BFF 静默换票

## 目标

落地 Tech Spec [`portal-001`](../tech-spec/portal-001-unified-entry.md)：**一个入口、一次飞书登录**，分别进入 Multica / BspBuddy；产品间互跳在飞书会话有效期内无感（静默换票）。

图示：[架构](../assets/portal-001-architecture.html) · [登录时序](../assets/portal-001-login-sequence.html) · [壳层 UI](../prd/portal-002-shell-ui.md) · [Token](../reference/portal-002-design-tokens.md)

## 范围

| 包含 | 不包含 |
|------|--------|
| **仅飞书** OAuth 登录 + Portal BFF 发一次性 code | Google / 密码 / 通用 OIDC 作为 Portal 入口 |
| Multica：`POST /auth/portal` 换 `multica_auth` | 合并业务用户表 / 单一业务 JWT |
| BspBuddy：`POST /api/auth/portal` 换 Buddy JWT | 深链 agent/issue 映射（P2） |
| 最小 Portal **独立 Web 小站**（桌面可打开同一入口） | Portal「最近项目」列表（P3） |
| 桌面单窗三表面切换 / focus 已有进程（P1 末） | 把两边重写成 dsh 插件 / 超级 App |
| 飞书开放平台应用配置与 redirect URI | 把现有「飞书渠道 Bot」当成登录 SSO |

## 设计决策（写死，避免返工）

1. **唯一 IdP = 飞书**（企业自建应用 OAuth）。Portal 主路径不提供其他登录方式。
2. **Portal 落点 = 独立 Web 小站为主入口**（未装桌面也能用）；桌面客户端打开同一 Portal URL，或换票后深链 focus/拉起本机 App。不把 Portal 做成「只能桌面用」的壳。
3. **换票走 Portal BFF，不走隐藏 iframe**  
   Portal 后端持有飞书用户会话，跳转时签发短命 `portal_code`，各产品后端兑换自己的 JWT。
4. **账户关联键** = 飞书 **`union_id`（优先）或同应用 `open_id`**；有通讯录权限时附带 `email`。**不合并** 两边用户表。  
   产品侧需落库 `feishu_union_id`（或等价字段）做映射；仅靠 email 不够稳（邮箱权限/别名）。
5. **复用现有发行路径（发行 JWT），新建飞书身份解析**  
   - Multica：解析飞书身份 → 映射/创建 user → `issueJWT` → `SetAuthCookies`（可参考 `GoogleLogin` 结构，但身份源是飞书，不是 Google）  
   - BspBuddy：解析飞书身份 → 映射/创建 User + 默认 tenant → `create_access_token`
6. **code 约束**：一次性、TTL ≤ 60s、绑定目标产品、绑定 `union_id`/`open_id`；用过即废。
7. **与渠道 Bot 分家**：Multica `internal/integrations/lark`、BspBuddy Feishu channel 是消息渠道；本 Plan 的登录 SSO 是另一条链路，可共用同一飞书应用或拆应用，但代码路径分开。

## 现有挂点（代码事实）

| 产品 | 现有登录 | 建议新增 | 路径 |
|------|----------|----------|------|
| Multica | `POST /auth/google`、email code（**非飞书**） | `POST /auth/portal` + `feishu_union_id` 映射 | `D:\work\multica-main\server\internal\handler\auth.go` |
| BspBuddy | `POST /api/auth/login`（password） | `POST /api/auth/portal` + 飞书身份映射 | `D:\work\BspBuddy\backend\app\api\auth.py` |
| 飞书渠道 | Lark/Feishu **Bot 接入**（非用户 SSO） | 不复用为登录入口 | Multica `integrations/lark`；BspBuddy `channels/feishu*` |
| Portal | 无 | **独立小站**（飞书 OAuth + BFF）；桌面内嵌/打开同一 URL 或深链 | 新仓或 `apps/portal` |

## 分期

### P0 — 契约与规格（本仓库）

| 批次 | 内容 | 状态 |
|------|------|:----:|
| 1 | Tech Spec `portal-001` + 架构/时序图 | ✅ |
| 2 | Plan `portal-01` + README 索引 | ✅ |
| 3 | 换票 API 契约写入 `portal-001` | ✅ |
| 4 | **IdP = 仅飞书**；[redirect URI 清单](../reference/portal-001-feishu-redirect-uris.md) | ✅ |
| 5 | 选定 Portal 落点：**独立小站为主**；桌面可打开同一入口 | ✅ |

### P1 — 飞书登录 + 静默换票（必须可演示）

> **P1 现状**：Portal（Web + Desktop）已通；BspBuddy 真仓已对接；Multica 真仓换票已落地。  
> **给 Multica 仓的运行时 / 待办清单** → [`portal-001-multica-integration`](../reference/portal-001-multica-integration.md)（可复制进 `multica-main/docs`）。

| 批次 | 内容 | 仓库 | 状态 |
|------|------|------|:----:|
| 1 | Portal：飞书 OAuth（授权码）+ 会话；两个入口卡片；**无其他登录按钮** | `portal/` | ✅ |
| 2 | Portal BFF：`POST /api/portal/codes` 签发 `portal_code`（目标=`multica`\|`bspbuddy`） | `portal/` | ✅ |
| 3 | Multica：`POST /auth/portal` 验 code → 按 `union_id` 映射/建用户 → JWT + cookie | `multica-main` | ✅ |
| 4 | BspBuddy：`POST /api/auth/portal` 验 code → 按 `union_id` 映射/建 User + 默认 tenant → Buddy JWT | `BspBuddy` | ✅ |
| 5 | 入口跳转：`{product}/auth/sso?code=…&return_url=…` | 三端 | ✅（两边真仓均可；默认仍 mock） |
| 6 | 桌面：单窗三表面（`WebContentsView` embed，BspBuddy 完整 UI + Multica Web）+ Launcher focus | `portal/desktop` | ✅ |
| 7 | 联调 checklist（飞书一次登录进两边、互跳无重登） | `self-check` · `check:bspbuddy` · `check:multica` | ✅ |

### P2 — 深链上下文

| 批次 | 内容 | 状态 |
|------|------|:----:|
| 1 | 深链字段：`workspace`/`tenant`、`agent_id`、`issue_id`、`return_url`、`from` | ⏳ |
| 2 | Multica 消费 `issue_id` / `agent_id` | ⏳ |
| 3 | BspBuddy 消费 `agent_id`（expert） | ⏳ |
| 4 | 产品间互跳按钮（带 `return_url`） | ⏳ |

### P3 — 硬化与体验

| 批次 | 内容 | 状态 |
|------|------|:----:|
| 1 | Portal「最近项目」两边各露一条 | ⏳ |
| 2 | 飞书会话过期统一回 Portal；产品 JWT 对齐策略 | ⏳ |
| 3 | code 防重放、限流、错误文案 | ⏳ |
| 4 | 运维：飞书应用权限、redirect URI、环境变量清单 | ⏳ |

## API 契约草案

### Portal 签发

```http
POST /api/portal/codes
Authorization: Portal session（飞书登录后）
{ "target": "multica" | "bspbuddy", "return_url": "..." }
→ { "code": "...", "expires_in": 60, "redirect_url": "https://…/auth/sso?code=…" }
```

### Multica / BspBuddy 兑换

同 `portal-001`；introspect 返回至少：

```json
{ "union_id": "...", "open_id": "...", "email": "...", "name": "...", "target": "multica" }
```

验 code：优先 **Portal introspect**。

## 提交建议

| Commit | 仓 | 说明 |
|--------|-----|------|
| `docs(portal): feishu-only SSO plan` | tsbuddy | 本文档修订 |
| `feat(auth): portal feishu SSO exchange` | multica-main | `/auth/portal` + union_id 映射 |
| `feat(auth): portal feishu SSO exchange` | BspBuddy | `/api/auth/portal` |
| `feat(portal): feishu oauth shell and code issuer` | Portal | 壳 + BFF |
| `feat(desktop): launcher focus across products` | desktop | P1-6 |

## 验收指针

- [ ] **仅飞书**登录一次即可分别进入 Multica 与 BspBuddy
- [ ] 飞书会话有效期内互跳无感
- [ ] Portal 入口无非飞书登录选项
- [ ] 桌面单窗切换或 Launcher 可秒切
- [ ] （P2）深链；无映射回首页已登录
- [ ] 两边业务未合并；登录 SSO ≠ 渠道 Bot

## 依赖与风险

| 项 | 说明 |
|----|------|
| 飞书应用权限 | 需 `authen` 用户身份；email 需通讯录类权限，可能拿不到 → **必须以 union_id 为主键** |
| Multica 现有 Google/email 登录 | 可保留作运维/兼容，**不进 Portal 主路径** |
| BspBuddy tenant | 首次飞书换票的默认 tenant / 邀请策略仍需拍板 |
| Multica signup 门禁 | SSO 自动建号 vs 仅已存在用户 |
| 跨仓协调 | 先冻契约再并行 |

## 下一步（立即）

1. ~~P0-4 / URI 清单：仅飞书 + [回调地址表](../reference/portal-001-feishu-redirect-uris.md)~~  
2. ~~P0-5 Portal 落点：独立小站为主；桌面亦可打开同一入口~~  
3. ~~P1 本地自包含实现（`portal/`）~~：Web 自检 + 浏览器走查；Desktop Launcher（`npm run desktop`）
4. （可选）把表里的 `example.com` 换成真实域名，并在飞书后台登记 **F1**  
5. **接真仓**：BspBuddy ✅；下一步 Multica `POST /auth/portal`
