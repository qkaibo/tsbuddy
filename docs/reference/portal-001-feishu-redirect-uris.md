---
id: portal-001-feishu-redirect-uris
title: 飞书登录回调地址清单（Portal）
type: reference
related: [portal-001-unified-entry, portal-01-sso-ticket-exchange]
---

# 飞书登录回调地址清单

给人看的配置表：飞书登录成功后，浏览器要跳回哪些地址。  
**域名先用占位符**，上线前换成真实域名；本地开发另有一列。

相关：[`portal-001`](../tech-spec/portal-001-unified-entry.md) · [`portal-01`](../plans/portal-01-sso-ticket-exchange.md)

## 先分清两类地址

| 类型 | 谁用 | 要不要填进飞书开放平台 |
|------|------|------------------------|
| **飞书 OAuth 回调** | 用户点飞书授权后，飞书把浏览器送回这里 | **要**（必须登记） |
| **产品换票落地页** | Portal 签发 code 后，跳进 Multica / BspBuddy 换自己的登录态 | **不要**填飞书（这是我们自己的跳转） |

只有「飞书 → Portal」这一跳必须在飞书后台登记。后面 Portal → 各产品，是我们系统内部的事。

## 占位域名（上线前替换）

| 角色 | 占位（生产） | 本地开发示例 |
|------|--------------|--------------|
| Portal 小站 | `https://portal.example.com` | `http://localhost:3100` |
| Multica Web | `https://app.example.com` | `http://localhost:3000` |
| Multica API | `https://api.example.com` | `http://localhost:8080` |
| BspBuddy（桌面为主） | 见自定义协议；若有 Web 再补 | 见下表 |
| BspBuddy API | `https://buddy-api.example.com` | `http://localhost:52020` |

> 把 `example.com` 换成公司真实域名后，同步改飞书后台 + 各服务环境变量。

---

## 一、必须登记到飞书开放平台的地址

飞书应用 → 安全设置 / 重定向 URL（名称以控制台为准）：

| # | 用途 | 地址（生产占位） | 本地开发 |
|---|------|------------------|----------|
| F1 | Portal 收到飞书授权码 | `https://portal.example.com/auth/feishu/callback` | `http://localhost:3100/auth/feishu/callback` |

说明：

- **通常只需要 F1 这一条**（登录只发生在 Portal）。
- Multica / BspBuddy **不要**各自再接一遍飞书 OAuth（避免多套回调、多套会话）。
- 若飞书要求「精确匹配」，生产与本地要**分别登记**；有的租户不允许 `localhost`，本地可用内网穿透域名并登记。

可选（仅当桌面壳自己也要直接走飞书授权时才加；默认不做）：

| # | 用途 | 地址 |
|---|------|------|
| F2 | 桌面自定义协议回调 | `multica-portal://auth/feishu/callback` |

默认方案：**桌面也打开 Portal 网页完成飞书登录**，则不需要 F2。

---

## 二、我们自己的跳转（不用填飞书）

Portal 登录成功后，用户点「进入 xxx」，浏览器（或桌面）走到：

| # | 用途 | 地址（生产占位） | 本地开发 |
|---|------|------------------|----------|
| P1 | 进入 Multica Web，带一次性 code | `https://app.example.com/auth/sso?code={code}&return_url=…` | `http://localhost:3000/auth/sso?code=…` |
| P2 | 进入 Multica Desktop（若已安装） | `multica://auth/sso?code={code}&return_url=…` | 同左（本机协议） |
| P3 | 进入 BspBuddy Desktop | `bspbuddy://auth/sso?code={code}&return_url=…` | 同左 |
| P4 | 进入 BspBuddy Web（若以后有） | `https://buddy.example.com/auth/sso?code=…` | 待定 |
| P5 | kilocode（IDE）飞书授权回传 | `vscode://tsbuddy.tsbuddy-code/multica/auth?code=…&state=…` | 同左（VS Code URI handler） |

产品页拿到 `code` 后，调自己的后端：

| # | API（服务端，不是浏览器回调） | 说明 |
|---|-------------------------------|------|
| A1 | Multica `POST /auth/portal` | 验 code → 发 Multica JWT |
| A2 | BspBuddy `POST /api/auth/portal` | 验 code → 发 Buddy JWT |
| A3 | Portal `POST /api/portal/codes/introspect`（或等价） | 产品后端问 Portal：这个 code 是否有效 |

A1–A3 **不是** redirect URI，列在这里避免和 F1 搞混。

---

## 三、飞书应用还要准备的信息（非 URI）

| 项 | 说明 | 状态 |
|----|------|:----:|
| App ID / App Secret | Portal BFF 换 `user_access_token` | ⏳ 填真实值 |
| 权限 | 用户身份（authen）；email 需通讯录类权限（可选） | ⏳ |
| 关联主键 | 业务用 `union_id`（优先），不是靠 email | ✅ 已定 |
| 应用类型 | 企业自建应用 | ✅ 预期 |

---

## 四、填写检查清单

上线 / 联调前勾一下：

- [ ] 飞书后台已登记 **F1**（生产）
- [ ] 本地需要时已登记 **F1 本地** 或穿透域名
- [ ] **未**误把 P1/P2/P3 填进飞书重定向（那些是我们自己的）
- [ ] Portal / Multica / BspBuddy 环境变量里的域名与上表一致
- [ ] 桌面自定义协议 `multica://`、`bspbuddy://` 已在安装包注册（做桌面拉起时）

---

## 五、和「第 2 步写代码」的关系

写代码时按这张表接路径即可：

1. Portal 实现 `GET /auth/feishu/callback`（对应 **F1**）
2. Multica 实现 `/auth/sso` 页 + `POST /auth/portal`（对应 **P1** + **A1**）
3. BspBuddy 实现协议/`/auth/sso` + `POST /api/auth/portal`（对应 **P3** + **A2**）

真实域名定下来后，只改本表占位符 + 飞书后台，不必改流程设计。
