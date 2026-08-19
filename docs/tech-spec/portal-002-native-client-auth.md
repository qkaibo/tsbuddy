---
id: portal-002-native-client-auth
title: 统一入口扩展 — Native 客户端（kilocode IDE）飞书授权
type: tech-spec
related: [portal-001-unified-entry, portal-01-sso-ticket-exchange, portal-001-feishu-redirect-uris, portal-001-multica-integration]
---

# 统一入口扩展 — Native 客户端（kilocode IDE）飞书授权

## 概述

`portal-001` 的「一次飞书登录」目前只覆盖两类客户端：**Web surface**（浏览器 cookie）与 **Desktop**（自定义协议深链）。本 Spec 把 **kilocode（TsCoder IDE 扩展）** 作为第三类客户端接入同一入口：kilocode 走飞书授权 → **同时**换 Multica JWT + BspBuddy token → 任务与专家共用同一登录态。

**核心判断：不另搞一套飞书应用，不复用 PAT。** 飞书 OAuth 的权威实现唯一在 Portal，Multica 后端只是「收 code 换 JWT」的被动方。kilocode 复用这条既有链路，Multica 侧**零改动**。

## 设计目标

| 目标 | 约束 |
|------|------|
| 唯一 IdP = 飞书 | kilocode 不新增 Google / 密码 / PAT 作为主入口 |
| 复用 Portal 作为 OAuth 权威 | 飞书应用、`app_id`/`app_secret`、redirect URI 仍只在 Portal 维护 |
| Multica 零改动 | 复用已就绪的 `POST /auth/portal`（返回可作 Bearer 的 JWT） |
| Native 客户端语义 | 用 `redirect_uri` 白名单 + 一次性短命 code；PKCE 留作 P2 加固 |

## 现状（代码事实）

### 1. 飞书 OAuth 只在 Portal

```11:18:D:\work\TsCoder\portal\lib\feishu.js
  function authorizeUrl(state) {
    if (mode === 'prod') {
      const p = new URLSearchParams({ app_id: appId, redirect_uri: redirectUri, state });
      return `https://open.feishu.cn/open-apis/authen/v1/authorize?${p.toString()}`;
    }
    const p = new URLSearchParams({ redirect_uri: redirectUri, state });
    return `${config.baseUrl}/mock/feishu/authorize?${p.toString()}`;
  }
```

飞书回调地址固定是 Portal 的 `/auth/feishu/callback`（登记 F1），登录只发生在 Portal。

### 2. Multica 换票已就绪，且返回可作 Bearer 的 JWT

```39:92:D:\work\multica-fork\server\internal\handler\auth_portal.go
func (h *Handler) PortalLogin(w http.ResponseWriter, r *http.Request) {
	var req PortalLoginRequest
	...
	identity, err := h.introspectPortalCode(r.Context(), code)
	...
	user, err := h.findOrCreatePortalUser(r.Context(), identity)
	...
	tokenString, err := h.issueJWT(user)
	...
	writeJSON(w, http.StatusOK, LoginResponse{
		Token: tokenString,
		User:  h.userToResponse(user),
	})
}
```

- `POST /auth/portal` 在 Auth 中间件**之外**（公开，仅受限流），不依赖 cookie。
- 返回的 `token` 就是标准 Multica JWT，可直接 `Authorization: Bearer` 调 API（与 Web 的 `localStorage.multica_token` 同源）。

### 3. kilocode 已能读落地的 token

```101:129:D:\work\kilocode-main\packages\kilo-vscode\src\multica\config.ts
function readCliProfile(): FileOpts | undefined {
  const home = os.homedir()
  const files = [
    path.join(home, ".multica", "config.json"),
    path.join(home, ".multica", "profiles", "default", "config.json"),
  ]
  ...
      return {
        baseUrl: ...,
        token: typeof data.token === "string" ? data.token : undefined,
```

kilocode 只要把换来的 JWT 写进 `~/.multica/config.json`，现有 `loadMulticaConfig()` 就能自动读到，client 代码一行不用改。

## 关键缺口：Portal 签发 code 绑着 cookie

```135:141:D:\work\TsCoder\portal\server.js
app.post('/api/portal/codes', (req, res) => {
  const s = portalSession(req);
  if (!s) return res.status(401).json({ error: 'unauthorized', message: '请先在 Portal 完成飞书登录' });
  const { target, return_url } = req.body ?? {};
```

`/api/portal/codes` 要求 `portalSession(req)`（Portal 的 cookie session）。kilocode 是 Native IDE 进程，没有浏览器 cookie，无法直接调它。这是唯一要补的环节。

## 方案：授权码 + redirect_uri 白名单 + VS Code URI handler

复用飞书 OAuth 完成身份确认，但把「签 code → 回传」这一步从「设 cookie 跳首页」改成「按白名单重定向到 Native 的 `vscode://` URI」。

```text
kilocode「飞书登录」按钮
  │  生成 state，打开系统浏览器
  ▼
Portal GET /auth/feishu/authorize
        ?client_id=TsCoder-ide
        &redirect_uri=vscode://tscoder.tscoder-code/multica/auth
        &state=…
  │  校验 client_id / redirect_uri 白名单 → 存 state
  ▼
飞书 OAuth（现有 authorizeUrl，state 透传）
  ▼
Portal /auth/feishu/callback（现有 F1）
  │  resolveIdentity(code) 拿 union_id / open_id / email
  ▼
Portal 校验 redirect_uri 白名单 → 签一次性 portal_code
  │  （不设 cookie）302 → redirect_uri?code=portal_code&state=…
  ▼
VS Code URI handler 唤醒扩展
  │  校验 state 回显一致
  ▼
kilocode 同时：
  POST Multica /auth/portal  { code }           → Multica JWT（任务）
  POST {bspbuddy_url}{bspbuddy_exchange} { bspbuddy_code } → BspBuddy Bearer（专家）
  ▼
写 ~/.tscoder/config.json（token + bspbuddy_token + bspbuddy_url）→ 任务 Tab 与专家 Tab 刷新
```

## 契约

### Portal 新增：`GET /auth/feishu/authorize`

Native 客户端授权发起端点（区别于现有直接跳飞书的 `/auth/feishu`）：

```http
GET /auth/feishu/authorize
    ?client_id=TsCoder-ide
    &redirect_uri=vscode://tscoder.tscoder-code/multica/auth
    &state=<opaque>
    &multica_api_url=<可选，kilocode 换票要打的 Multica API origin>
```

| 参数 | 说明 |
|------|------|
| `client_id` | 白名单内的 Native 客户端标识（首期：`TsCoder-ide`） |
| `redirect_uri` | **推荐** `http://127.0.0.1:<port>/multica/auth`（插件本机回环，跨 IDE 可靠）。仍兼容 `*://tscoder.tscoder-code/…` 自定义协议。拒绝非本机的 `http(s)` |
| `state` | 不透明回显值；Portal 透传并在回调原样返回，kilocode 校验防 CSRF |
| `multica_api_url` | 可选；kilocode 用它确定换票目标，写入本地配置 |

Portal 存 `state → { client_id, redirect_uri, multica_api_url, ts }`（TTL ≤ 10 min），随后 302 到飞书（沿用 `authorizeUrl`，飞书回调仍回 `/auth/feishu/callback`）。

### Portal 改造：`/auth/feishu/callback`

飞书授权成功后，除现有「设 cookie → 跳 `/`」路径外，**按 `state` 是否命中 Native 授权**分叉：

- 命中：不设 cookie，校验 `redirect_uri` 白名单 → 签一次性 `portal_code`（复用现有 `code:` store，**同时** `target=multica` 与 `target=bspbuddy`）+ 可续签的 `portal_grant` → 302 到 `redirect_uri?code=…&bspbuddy_code=…&portal_grant=…&bspbuddy_url=…&state=…`。
- `bspbuddy_url` 必须是 **IDE 能访问的地址**：Portal 本机 `127.0.0.1:52020` 对局域网里的 Qoder/VS Code 无效。实现上把 loopback 主机名改写成 `PORTAL_BASE_URL` 的主机名（可用 `BSPBUDDY_PUBLIC_BASE_URL` 覆盖）。
- 未命中：走现有 Web 路径（行为不变）。

### Multica：零改动

`POST /auth/portal { code }` 已是公开 code→JWT 兑换，返回 `{ token, user }`。kilocode 直接用，无需任何后端变更。

> 唯一约定：`/auth/portal` 返回的 token 落到本地后按 `multica-002` 弱官方契约用 `Authorization: Bearer <token>` + `X-Workspace-ID/Slug` 调 API；workpace 选择仍需在 kilocode 侧补 `GET /api/workspaces`（见下「kilocode 侧」）。

### kilocode 侧

| # | 内容 | 挂点 |
|---|------|------|
| 1 | 注册 URI handler：`window.registerUriHandler` 收 `vscode://tscoder.tscoder-code/multica/auth` | extension activate |
| 2 | 「登录」按钮 → 生成 `state` → `vscode.env.openExternal(portal authorize url)` | 任务 Tab 未登录态 |
| 3 | URI handler 校验 `state` 回显 → `POST {multicaApiUrl}/auth/portal {code}` → 拿 JWT | extension host |
| 4 | 写 `~/.multica/config.json`（`token` + `baseUrl`） | 复用 `readCliProfile` 读取路径 |
| 5 | 登录后 `GET /api/workspaces` 让用户选工作区（替代 config 里配死的单工作区） | 任务 Tab |
| 6 | 任务 Tab 接真实数据（`multica-02` P1） | webview |

`multica_api_url` 缺省时，kilocode 沿用 `loadMulticaConfig()` 的 baseUrl 解析（`kilo.jsonc` / `MULTICA_API_URL` / CLI profile / `https://api.multica.ai`）。

## 安全

| 项 | 措施 |
|----|------|
| redirect_uri | **优先本机回环** `http://127.0.0.1:<port>/multica/auth`；兼容扩展协议 host=`tscoder.tscoder-code`。拒绝外网 http(s) |
| code | 一次性、TTL ≤ 60s、绑定 `target=multica` + `union_id`/`open_id`（沿用现有机制） |
| state | 不透明回显 + kilocode 校验，防 CSRF 登录绑定 |
| PKCE | **P1 不做**；短命一次性 code + 白名单已覆盖 IDE 场景主风险。若需加固，P2 给 Portal 增 `code_challenge`/`code_verifier`（S256）并在换票侧校验 |
| 落盘 | token 写 `~/.multica/config.json`（用户目录，不进仓库）；401 时清空并回登录态 |

## 分期（三仓）

| 阶段 | 内容 | 仓库 |
|------|------|------|
| P1 | Portal：`/auth/feishu/authorize` + callback 分叉 + redirect_uri 白名单 | TsCoder/portal |
| P1 | kilocode：URI handler + 登录按钮 + 换票 + 落地 + 多工作区选择 | kilocode |
| P1 | Multica：**无改动**（联调验证 `/auth/portal` 对 Native 可用） | — |
| P2 | PKCE 加固；token 过期静默续期 / 回 Portal 重登 | 三仓 |

## 验收标准

- [ ] kilocode 点「飞书登录」→ 系统浏览器完成飞书授权 → 自动回到 IDE 并拿到 Multica JWT
- [ ] 登录后任务 Tab 能列「分配给我的 Issue」（`assignee_id=me`），无需再手动贴 PAT
- [ ] 未登录态有明确的「登录」指引，不静默空列表
- [ ] 非法 `redirect_uri` 被 Portal 拒绝（不会把 code 发给任意 URL）
- [ ] `state` 回显不一致时 kilocode 拒绝换票
- [ ] Multica 后端零改动；飞书应用仍只在 Portal 维护一套
- [ ] 多工作区用户可在 kilocode 内切换，不配死单工作区
