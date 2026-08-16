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
| BspBuddy Auth | 换票响应必含 `tenant.id`；JWT `tenant_id` | ⬜ |
| BspBuddy Auth | 未绑定 → `tenant_unbound` | ⬜ |
| BspBuddy API | store/policy：空租户 4xx；无数据空列表 200 | ⬜ |
| Portal | README：`PORTAL_DEFAULT_TENANT_ID` 仅服务端种子 | ✅ 注释已补 |
| 文档 | `tech-spec/auth-001-tenant-binding.md` | ✅ |

## P1

| Owner | 任务 |
|---|---|
| Portal + BspBuddy | 飞书企业 → 租户映射 |

## 联调

清 IDE `~/.tsbuddy/config.json` → 重新飞书登录 → 确认 `bspbuddy_tenant` 非空 → SkillHub/策略。
