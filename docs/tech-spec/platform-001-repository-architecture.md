---
id: platform-001-repository-architecture
title: Multica 仓库架构与主链路
type: tech-spec
related: [platform-001-code-index]
---

# Multica 仓库架构与主链路

## 概述

Multica 是 AI-native 团队工作区：人与 agent 共用看板；agent 在本机 daemon runtime 上执行。本文件记录从代码反推的分层、领域关系与一次执行的技术路径，供改代码时定位。

产品愿景见根目录 `VISION.md` / `VISION.zh.md`。工程硬规则见根目录 `CLAUDE.md`。命名与中文文案见 `apps/docs/.../developers/conventions.mdx`。

## 设计目标

| 目标 | 做法 |
|------|------|
| 人与 agent 同一协作模型 | Issue 多态 assignee；task 挂 issue/chat/autopilot |
| 代码不出执行机 | Daemon 本机 claim + 调起本地 agent CLI |
| Web/Desktop 业务不双写 | `packages/views` + `core` + `ui`；平台能力留在 app |
| Mobile 独立发布 | 只复用 core 的 type / 纯函数 |
| 多副本可扩展 | PG 权威；Redis 可选做 realtime relay |
| 桌面可连更新后端 | API 边界 zod + `parseWithFallback`，禁止 `as T` |

## 仓库分层

| 路径 | 职责 | 技术 |
|------|------|------|
| `server/` | API、认证、调度、集成、CLI、daemon | Go、Chi、sqlc、gorilla/websocket |
| `packages/core/` | API client、Query、Zustand、realtime | TanStack Query、Zustand、zod |
| `packages/ui/` | 原子组件 + tokens | shadcn / Base UI |
| `packages/views/` | Web/Desktop 共用业务页 | React |
| `apps/web/` | 浏览器端薄路由 | Next.js App Router |
| `apps/desktop/` | 桌面端 + 内置 daemon 管理 | Electron |
| `apps/mobile/` | 独立 iOS 客户端 | Expo / RN |
| `apps/docs/` | 对外多语言文档站 | Fumadocs |

依赖方向：`views → core + ui`；`core` 与 `ui` 互不依赖。

### 硬边界

- `core`：无 `react-dom` / `localStorage` / `process.env` / UI 库
- `ui`：无 `@multica/core`
- `views`：无 `next/*` / `react-router-dom` / stores；导航用 `NavigationAdapter` / `<AppLink>`
- Zustand 只放在 `packages/core/`

## 领域关系

```text
workspace
  ├─ member (user ↔ role)
  ├─ agent ──runtime_id──► agent_runtime ◄── daemon
  │    └─ skills / permissions
  ├─ issue
  │    ├─ assignee_type ∈ {member, agent} (+ squad 路径)
  │    └─ agent_task_queue (issue_id)
  ├─ squad (leader = agent) + members
  ├─ chat_session → tasks via chat_session_id
  ├─ autopilot → runs → issue + task
  └─ inbox_item
```

- **Workspace**：租户边界；查询几乎都带 `workspace_id`；请求头 `X-Workspace-ID` / slug 选区，不能替代成员鉴权。
- **Issue**：协作单元；`backlog` 不自动入队跑 agent。
- **Task (`agent_task_queue`)**：一次 agent 执行；可挂 issue / chat / autopilot。
- **Runtime / Daemon**：机器注册 runtime；按 runtime claim 任务。
- **Assignee**：多态，`assignee_type` + `assignee_id`。

## 后端

### 入口 (`server/cmd/`)

| 二进制 | 作用 |
|--------|------|
| `server` | HTTP + 用户 WS + daemon WS + scheduler + workers |
| `multica` | CLI + 本机 daemon |
| `migrate` | 执行 migration（支持 CONCURRENTLY，非单事务包全文件） |
| `backfill_*` | 运维回填 |

### 请求流

```text
router → middleware → handler → service → sqlc → PostgreSQL
         │
         └─ events.Bus → listeners → realtime Hub / inbox / activity
```

| 包 | 职责 |
|----|------|
| `cmd/server/router.go` | 路由注册 |
| `internal/middleware/` | Auth、DaemonAuth、workspace、限流 |
| `internal/handler/` | HTTP；按域拆文件 |
| `internal/service/` | 跨查询业务与事务（Issue/Task/Autopilot…） |
| `internal/daemon/` | 本机 claim / 执行 / heartbeat |
| `internal/daemonws/` | Daemon 控制面 WS |
| `internal/realtime/` | 浏览器 WS + 可选 Redis relay |
| `internal/events/` | 进程内同步 bus |
| `internal/integrations/` | Slack / Lark / WeCom / DingTalk / VCS / Composio |
| `pkg/db/queries/` + `generated/` | sqlc |
| `pkg/agent/` | 各 provider CLI runner |
| `pkg/protocol/` | WS 事件名与消息形状 |

### 鉴权演员

JWT cookie / `mul_` PAT / `mcn_` cloud PAT / `mat_` 任务 token。  
任务 token 绑定 user/agent/task/workspace；敏感路由用 `RequireHumanActor`。

### 数据库硬规则

- 禁止新加 FK / cascade；关系与清理在应用层（需原子用事务）
- 每个索引 `CREATE [UNIQUE] INDEX CONCURRENTLY`，单独成单语句 migration
- 改 SQL 后 `make sqlc`

## 前端状态

| 层 | 归属 | 例子 |
|----|------|------|
| 服务端数据 | TanStack Query | issues、agents、inbox、chat messages |
| 客户端状态 | Zustand（仅 core） | 筛选、草稿、modal、Desktop tab |
| 平台 plumbing | React Context | WorkspaceId、NavigationAdapter |

规则：

- Query key 含 `wsId`
- WS 只 patch/invalidate Query，禁止把服务端对象镜像进 Zustand
- 乐观更新仅同屏可预测 patch；导航/删除等服务器成功
- Chat 发送用 pending-message，不是静默乐观
- API：`parseWithFallback` + zod（`packages/core/api/`）

### Web vs Desktop vs Mobile

| | Web | Desktop | Mobile |
|--|-----|---------|--------|
| 路由 | Next App Router | memory router + tab sessions | Expo Router |
| 预 workspace | 真实路由 | `WindowOverlay` | 自有 auth 流 |
| 业务 UI | views | 同 views | 自研，不引 views/ui |
| Daemon | 无 | Main 进程管理 | 无 |
| Auth | Cookie（+legacy token） | Token / IPC session | 自有 |

## 实时

两条 WS，勿混用：

1. **用户**：`GET /ws` → `internal/realtime/` — `issue:*` / `task:*` / `chat:*` / `inbox:*` …
2. **Daemon**：`GET /api/daemon/ws` → `internal/daemonws/` — wakeup、RPC claim

流水线：`Bus.Publish`（同步）→ subscriber → activity → notification → WS fanout。  
DB 仍是权威；重连后靠 Query 校准。Daemon 另保留轮询，避免断线卡死队列。

## 核心流程：一次 agent 执行

```text
1. 分配/@mention/chat/autopilot（issue 非 backlog）
2. TaskService.Enqueue* → agent_task_queue status=queued
3. task:queued + 唤醒 daemon（EmptyClaim bump 先于 WS notify）
4. Daemon claim → dispatched（签发 mat_ token）
5. start → running；（可选 waiting_local_directory）
6. pkg/agent 起 CLI；progress / messages / usage
7. complete | fail | cancel → 终端态 + task:* 事件
8. 前端 Query patch/invalidate → 看板 / 执行日志更新
```

状态机：`queued → dispatched → (waiting_local_directory) → running → completed|failed|cancelled`

## 安全（租户与执行）

- 成员角色：`owner` / `admin` / `member`；agent 另有可运行范围
- 业务读写必须 workspace 作用域 + 成员校验
- Agent 执行凭据是短命 task token，不是用户长期会话
- 上传走 `internal/storage/`（本地或 S3）

## 与 PRD 的差异

本文件由现有代码归纳，不是产品 PRD。若与 `apps/docs` 产品文档冲突，以代码与 `CLAUDE.md` 硬规则为准，并开 PR 修正文档漂移。

## 关键文件速查

详见 [platform-001-code-index](../reference/platform-001-code-index.md)。
