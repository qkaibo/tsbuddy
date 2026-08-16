---
id: platform-001-code-index
title: Multica 代码定位索引
type: reference
related: []
---

# Multica 代码定位索引

纯路径索引。架构说明见 [platform-001-repository-architecture](../tech-spec/platform-001-repository-architecture.md)。

## 后端入口

| 问题 | 路径 |
|------|------|
| 路由总表 | `server/cmd/server/router.go` |
| 进程启动 / workers | `server/cmd/server/main.go` |
| CLI 入口 | `server/cmd/multica/main.go` |
| Migration runner | `server/cmd/migrate/` |
| 事件名常量 | `server/pkg/protocol/events.go` |
| Daemon 消息形状 | `server/pkg/protocol/messages.go` |
| sqlc 配置 | `server/sqlc.yaml` |
| 手写 SQL | `server/pkg/db/queries/*.sql` |
| 生成模型 | `server/pkg/db/generated/` |
| Migrations | `server/migrations/` |

## 领域 Handler / Service

| 域 | Handler | Service / 其它 |
|----|---------|----------------|
| Issue | `server/internal/handler/issue.go` | `internal/service/issue.go` |
| Task 队列 | `handler/daemon.go`（生命周期） | `internal/service/task.go` |
| Agent | `handler/agent.go` | — |
| Daemon 本机 | — | `internal/daemon/daemon.go` |
| Daemon WS | — | `internal/daemonws/` |
| Chat | `handler/chat.go` | — |
| Autopilot | `handler/autopilot*.go` | `internal/service/autopilot.go` |
| Squad | `handler/squad.go` | — |
| Inbox | `handler/inbox.go` | notification listeners |
| Skills | skill handlers | `pkg/skillbundle/` |
| 浏览器 realtime | — | `internal/realtime/` |
| 事件 bus | — | `internal/events/bus.go` |
| WS fanout listeners | — | `cmd/server/listeners.go` |
| Agent CLI runners | — | `server/pkg/agent/` |
| Workspace 中间件 | — | `internal/middleware/workspace.go` |
| Auth | — | `internal/auth/`、`middleware` Auth/DaemonAuth |

## Daemon API（前缀 `/api/daemon`）

| 能力 | 路径模式 |
|------|----------|
| 注册 / 心跳 | `POST /register`、`/heartbeat`、`/deregister` |
| 控制面 WS | `GET /ws` |
| Claim | `POST /tasks/claim`、`/claim`、`/runtimes/{id}/tasks/claim` |
| 生命周期 | `.../tasks/{id}/start\|progress\|complete\|fail\|usage` |
| Skills / lease | `prepare-lease`、`skill-bundles/resolve` |

## 前端 core

| 问题 | 路径 |
|------|------|
| Core 启动 | `packages/core/platform/core-provider.tsx` |
| API 单例 | `packages/core/api/index.ts`、`client.ts` |
| 解析边界 | `packages/core/api/schema.ts`、`schemas.ts` |
| QueryClient 默认 | `packages/core/query-client.ts` |
| WS 传输 | `packages/core/api/ws-client.ts` |
| WS → Query | `packages/core/realtime/use-realtime-sync.ts` |
| Issues Query/Mut | `packages/core/issues/queries.ts`、`mutations.ts` |
| Issues WS patch | `packages/core/issues/ws-updaters.ts` |
| Issue 缓存协调 | `packages/core/issues/cache-coordinator.ts` |
| Chat Query / pending | `packages/core/chat/queries.ts`、`pending.ts` |
| Agents / 在场 | `packages/core/agents/queries.ts`、`derive-presence.ts` |
| Inbox | `packages/core/inbox/` |
| 当前 workspace 镜像 | `packages/core/platform/workspace-storage.ts` |
| 权限（含派 agent） | `packages/core/permissions/` |

## 前端 views / ui

| 问题 | 路径 |
|------|------|
| 导航契约 | `packages/views/navigation/` |
| Dashboard 壳 / Guard | `packages/views/layout/` |
| Issues 列表引擎 | `packages/views/issues/surface/issue-surface.tsx` |
| Issue 详情路由 | `packages/views/issues/issue-detail-route.tsx` |
| Assignee 选择 | `packages/views/issues/components/pickers/assignee-picker.tsx` |
| Chat 页 / 控制器 | `packages/views/chat/chat-page.tsx`、`components/use-chat-controller.ts` |
| Agents 创建流 | `packages/views/agents/create/` |
| Design tokens | `packages/ui/styles/tokens.css` |
| UI 原语 | `packages/ui/components/ui/` |

## Apps

| 问题 | 路径 |
|------|------|
| Web providers | `apps/web/components/web-providers.tsx` |
| Web 导航适配 | `apps/web/platform/navigation.tsx` |
| Web proxy | `apps/web/proxy.ts` |
| Web dashboard 布局 | `apps/web/app/[workspaceSlug]/(dashboard)/layout.tsx` |
| Desktop routes | `apps/desktop/src/renderer/src/routes.tsx` |
| Desktop tabs | `apps/desktop/src/renderer/src/stores/tab-store.ts` |
| Desktop overlays | `.../stores/window-overlay-store.ts` |
| Desktop daemon | `apps/desktop/src/main/daemon-manager.ts` |
| Mobile 强制规则 | `apps/mobile/CLAUDE.md` |
| Mobile API / Query | `apps/mobile/data/` |
| Mobile 路由 | `apps/mobile/app/` |

## 测试与部署

| 问题 | 路径 |
|------|------|
| E2E | `e2e/*.spec.ts`、`playwright.config.ts` |
| TS 单测 | `packages/core|views/**/*.test.ts(x)` |
| Go 测试 | `server/` → `make test` |
| 真 agent smoke | `agentintegration` + `MULTICA_RUN_REAL_AGENT_SMOKE=1` |
| 本地 PG | `docker-compose.yml` |
| 自托管 | `docker-compose.selfhost.yml`、`SELF_HOSTING.md` |
| Helm | `deploy/helm/multica/` |

## 状态 / 事件速查

| 名 | 值 / 位置 |
|----|-----------|
| Task 状态 | `queued` → `dispatched` → `running` → `completed\|failed\|cancelled`（可选 `waiting_local_directory`） |
| WS 事件目录 | `server/pkg/protocol/events.go` |
| 前端 WS 处理 | `packages/core/realtime/use-realtime-sync.ts` |
