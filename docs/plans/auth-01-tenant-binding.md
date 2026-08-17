---
id: auth-01-tenant-binding
title: 租户绑定 — Portal/BspBuddy 落地清单
type: plan
related: [auth-001-tenant-binding, portal-002-native-client-auth]
---

# Plan: 租户绑定 — Portal / BspBuddy

对齐全量契约：kilocode `docs/plans/auth-01-tenant-binding.md`。本仓只列 **Portal + BspBuddy** 待办。

## P0

| Owner | 任务 | 状态 |
|---|---|---|
| BspBuddy Auth | 换票响应必含 `tenant.id`；JWT `tenant_id` | ✅ |
| BspBuddy Auth | 未绑定 / 空配置 → `tenant_unbound` | ✅ |
| BspBuddy API | 空 `tenant_id` → 400 `tenant_required`（不再假 404） | ✅ |
| Portal | README：`PORTAL_DEFAULT_TENANT_ID` 仅服务端种子；mock 带 `tenant_id` | ✅ |
| 文档 | `tech-spec/auth-001-tenant-binding.md` | ✅ |

## P1

| Owner | 任务 | 状态 |
|---|---|---|
| Portal | `FEISHU_ORG_TO_TENANT_JSON`；identity 带 `org_id`/`tenant_key` + `bspbuddy_tenant_id`；alice/bob 两 org | ✅ |
| BspBuddy | `tenant_org_bindings` + `PORTAL_ORG_TENANT_MAP_JSON`；解析顺序含 identity/org map；admin org-bindings API | ✅ |
| 文档 | 本 Plan + tech-spec 解析顺序 | ✅ |

## 解析顺序（BspBuddy）

1. 请求 `tenant_id` override  
2. identity `bspbuddy_tenant_id` / org map（DB → env）  
3. `PORTAL_DEFAULT_TENANT_ID`  
4. 空 → `403 tenant_unbound`

## 联调

清 IDE `~/.tscoder/config.json` → 重启 Portal/BspBuddy → 重新飞书登录（alice vs bob）→ 确认 `bspbuddy_tenant` 分别为 `tenant_demo` / `tenant_beta` → SkillHub/策略。
