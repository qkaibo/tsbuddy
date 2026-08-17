---
id: auth-001-tenant-binding
title: 租户绑定与换票契约（Portal / BspBuddy 实现规格）
type: tech-spec
related: [auth-001, portal-002-native-client-auth, portal-01-sso-ticket-exchange, policy-001, skillhub-001]
---

# 租户绑定与换票契约（Portal / BspBuddy）

> 与 kilocode 仓 `docs/tech-spec/auth-001-tenant-binding.md` **同一契约**。本文件面向 Portal / BspBuddy 实现方；IDE 透传细节以 kilocode 为准。

## 概述

正式需求：飞书登录换票后，BspBuddy 会话**必须**带租户。本地 `PORTAL_DEFAULT_TENANT_ID=tenant_demo` 只是**服务端种子组织名**，不是让 IDE 写死的演示逻辑。

## Portal 必做

| # | 任务 | 验收 |
|---|---|---|
| 1 | Native 回调继续下发 `code` + `bspbuddy_code` + `bspbuddy_url` / `bspbuddy_exchange` | IDE 能双换票 |
| 2 | `introspect` 返回稳定飞书身份，足够 BspBuddy 找/建用户并定租户（含 org 字段与 `bspbuddy_tenant_id`） | 换票可重复 |
| 3 | README / `.env.example` 注明：`PORTAL_DEFAULT_TENANT_ID` **仅服务端**；禁止客户端默认该值 | 文档审查 |
| 4 | P1：飞书企业/部门 → 租户映射配置（`FEISHU_ORG_TO_TENANT_JSON`） | ✅ 两组织隔离 |

## BspBuddy Auth 必做

| # | 任务 | 验收 |
|---|---|---|
| 1 | `POST /api/auth/portal` 200 体含 `tenant.id`（或 `tenant_id`）且非空 | 契约测试 |
| 2 | JWT payload 含相同 `tenant_id` | IDE 可回填会话 |
| 3 | 用户无租户绑定 → `400/403` + `error: tenant_unbound`（勿静默空租户） | 负例测试 |
| 4 | 与 Portal 种子：本地可用默认租户；正式用映射表（DB `tenant_org_bindings` + `PORTAL_ORG_TENANT_MAP_JSON`） | env 可切换 |
| 5 | Admin：`GET/PUT/DELETE /api/auth/org-bindings` | 管理员可改绑 |

**成功响应形状：**

```json
{
  "token": "<bearer>",
  "tenant": { "id": "<tenant_id>", "name": "<optional>" },
  "user": { "id": "<user_id>", "name": "<optional>" }
}
```

## BspBuddy Enterprise API 必做

| API | 正确行为 |
|---|---|
| `GET /api/enterprise/general-skills/store?tenant_id=` | 缺/非法租户 → 4xx 明确错误；合法租户无数据 → **空数组 200** |
| `GET /api/enterprise/policy/resolved?tenant_id=` | 同上：无绑定 → 空 packs/rules 或明确业务码，**不要**用「空 tenant」当 404 |

说明：此前 IDE 空 `tenant_id=` 打到后端出现 404，属于**缺字段**，应在 Auth/校验层挡住，而不是列表路由吞掉。

## 非目标

- 改 Multica 承担 BspBuddy 租户
- 让 IDE 配置 `tenant_demo`
- 恢复 PAT / `A2A_TOKEN` 为产品主路径

## 联调顺序

1. BspBuddy 换票响应带 tenant
2. Portal 文档标明种子仅服务端
3. IDE 清会话重新登录 → `~/.tscoder/config.json` 有 `bspbuddy_tenant`
4. SkillHub + 策略 Tab 验证

完整跨模块表见 kilocode：`docs/plans/auth-01-tenant-binding.md`。
