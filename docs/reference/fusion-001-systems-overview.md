---
id: fusion-001-systems-overview
title: 四系统概要功能总览
type: reference
related: [portal-001-unified-entry, platform-001-repository-architecture]
---

# 四系统概要功能总览

外包软件开发公司场景下的四个核心系统及其融合关系。融合框架图见：
[archify 交互版](../assets/fusion-001-four-systems-archify.html) · [diagram-design 静态版](../assets/fusion-001-four-systems-architecture.html)

## 系统定位

| 系统 | 层 | 一句话定位 | 面向谁 |
|------|----|-----------|--------|
| Portal | 统一入口 | **飞书登录一次**，分别进入 Multica / BspBuddy；不合并业务 | 全员 |
| Multica | 项目管理中枢 | **项目信息唯一真相源**：项目 / 需求 / 里程碑 / 任务 / 验收 | 项目管理者 |
| 前端 IDE | 使用面 | 研发工作台：**内含任务列表**、写码、执行、订阅专家、安装 SkillHub 技能 | 研发 |
| BspBuddy | 治理与知识面 | 专家系统前端 + **内含知识库** + **SkillHub 技能货架** | 研发 |
| 知识库 | （BspBuddy 内部组件） | BspBuddy 的知识底座：拉代码学习 → RAG 供给 | agent + 研发 |
| SkillHub | （BspBuddy 内部组件） | 企业技能商店：发布 / 授权 / 下载；IDE 侧边栏浏览安装 | 研发 |
| 规则策略包 | （BspBuddy 内部组件） | **项目 / 组织规则**录入与绑定下发；IDE 自动同步（非自选商店） | 管理员 / TL |

**角色分工：**

| 角色 | 使用的系统 | 职责 |
|------|-----------|------|
| 项目管理者 | Portal → Multica | 建项目、录需求、排里程碑、指派任务、盯进度、验收 |
| 研发 | Portal → IDE + BspBuddy | 领取任务、写码、执行、订阅专家、安装技能 |

## 各系统概要功能

### Portal（统一入口）

一次飞书登录，分别进入 Multica / BspBuddy；不合并两套业务与会话。详见 `portal-001-unified-entry`。

| # | 功能 | 说明 |
|---|------|------|
| 1 | 飞书 OAuth | 唯一登录方式；Portal 持飞书会话 |
| 2 | 双入口卡片 | 「进入 Multica」/「进入 BspBuddy」 |
| 3 | 静默换票 | BFF 签发短命 `portal_code`，各产品兑换自己的 JWT |
| 4 | 互跳无感 | 飞书会话有效期内产品间切换不重登 |

### Multica（项目管理中枢）

项目管理者的工作台，**整个项目的项目信息都来自 Multica**（经 Portal 进入）。

| # | 功能 | 说明 |
|---|------|------|
| 1 | 项目 / 客户管理 | 项目档案、客户信息、项目成员与角色（PM / 研发 / 只读） |
| 2 | 需求管理 | 客户需求录入 → 拆解为 Issue；需求状态可追踪 |
| 3 | 里程碑 / 迭代 | 按里程碑排期；迭代任务集划分 |
| 4 | Issue 管理 | 可分配、可评论、可审核的工作项；Backlog 停驻态 |
| 5 | 指派与执行 | 按 `assignee_type + assignee_id` 指派 Member / Agent；`TaskService.Enqueue*` → daemon |
| 6 | 进度看板 | Issue 状态流转（待办 / 进行中 / 审核 / 完成） |
| 7 | 验收 / 交付 | 结果 / diff 挂回 Issue，管理者验收后交付 |
| 8 | 进度报表 | 各项目 / 里程碑 / 成员维度的进度与工作量视图 |
| 9 | 结果回流 | Task 状态 / diff 实时挂回 Issue（daemon → WS → UI） |
| 10 | Workspace 隔离 | 业务数据按 `workspace_id` 隔离；租户边界 |
| 11 | 项目信息同步 | 项目信息 / git 地址同步给 BspBuddy 专家系统（统一入口，不直连知识库） |

### 前端 IDE（研发执行载体）

| # | 功能 | 说明 |
|---|------|------|
| 1 | 任务列表 | IDE 内嵌任务列表；从 Multica 同步 / 领取 Issue，展示项目上下文 |
| 2 | Agent 面板 | 与 agent 对话、评审 diff、批准修改 |
| 3 | 专家订阅 | 浏览并订阅 BspBuddy 专家，使用其领域知识 |
| 4 | 知识注入 | 已订阅专家的知识注入对话上下文（注入式或查询式） |
| 5 | 执行呈现 | 承接 daemon 的本地执行，展示运行结果 |
| 6 | Skill 安装 | 从 SkillHub 浏览并安装技能包到本地 |
| 7 | 无业务状态 | 任务列表为 Multica 投影，不另建一套看板真相源 |

### BspBuddy（治理与知识面，内含知识库）

| # | 功能 | 说明 |
|---|------|------|
| 1 | 专家注册表 | `agent_id / name / description / skills`（A2A `GET /a2a/agents`） |
| 2 | 订阅关系 | 记录谁订阅了谁；订阅即授权 |
| 3 | 知识供给 | 按需向研发提供专家领域知识（经 tenant 授权过滤） |
| 4 | 治理与审计 | 专家列表、可调用范围、委托审计挂 tenant 边界 |
| 5 | A2A 委托 | 可按需 `a2a_delegate_task` 委托执行（SSE 流式） |
| 6 | 事件接收 | 订阅 Multica 进度事件，维护治理 / 客户视图投影 |
| 7 | 推送知识库 | 把 Multica 同步来的项目信息 / git 地址推送给知识库；知识库自行处理，专家系统不代为拉代码 |

### 知识库（BspBuddy 内部组件）

| # | 功能 | 说明 |
|---|------|------|
| 1 | 接收推送 | 接收专家系统推送的项目信息 / git 地址；不直接对接 Multica |
| 2 | 自行学习 | 收到推送后由知识库自行拉取代码 → 启动学习程序 → 建立索引 |
| 3 | 知识供给 | 学习后的代码上下文供 agent / 专家系统检索（RAG） |
| 4 | 知识沉淀 | 完成的 Task / Issue 受控提取可复用资产 |
| 5 | 可见性矩阵 | 每条资产带 `tenant / workspace + visibility`，服务端过滤 |
| 6 | 审核门槛 | 沉淀须过人工 / 半自动审核，防泄密 |

### SkillHub（BspBuddy 内部组件）

| # | 功能 | 说明 |
|---|------|------|
| 1 | 技能货架 | 企业 General Skill 的发布 / 版本 / 租户授权（`general-skills/store`） |
| 2 | 下载安装 | IDE SkillHub Tab 浏览后安装到工作区 `.kilo/skills/{slug}/` |
| 3 | 与专家并列 | Skill = 可安装能力包；专家 = 可订阅的人/Agent；货架不合并 |

### 规则策略包（BspBuddy 内部组件）

| # | 功能 | 说明 |
|---|------|------|
| 1 | 规则录入 | 单条 Rule（md/mdc）+ Rule Pack 编排；含 `project` 类型项目规则 |
| 2 | 绑定下发 | Pack 绑到租户 / 项目（repo）/ Mode / Expert；**不做 RD 自选 RulesHub** |
| 3 | IDE 同步 | 打开工程自动拉取生效集 → `.kilo/rules/`；见 `policy-001` |

## 核心交互链

```
⓪ 统一入口      用户 → Portal（飞书登录一次）→ 进入 Multica 或 BspBuddy
① 建项目/需求   项目管理者 → Multica（项目信息唯一入口，含 git 地址）
② 任务列表      Multica → IDE 任务列表（同步 / 领取 Issue 与项目上下文）
③ 专家订阅      IDE → BspBuddy 专家系统
④ 知识回流      BspBuddy 专家系统 → IDE（订阅后使用专家知识）
⑤ 入队执行      Multica → daemon
⑥ 本地执行      daemon → IDE
⑦ 结果 / diff   daemon → Multica（挂回 Issue，供管理者验收）
⑧ 项目信息同步  Multica → BspBuddy 专家系统（项目信息 / git 地址，不直连知识库）
⑨ 推送知识库    BspBuddy 专家系统 → 知识库（推送 git / 项目信息；知识库自行拉代码学习）
⑩ 领域知识      知识库 → 专家系统（学习后的代码上下文供给检索）
⑪ 技能安装      BspBuddy SkillHub → IDE（浏览 / 安装技能包到本地）
⑫ 规则同步      BspBuddy 规则策略包 → IDE（项目/组织规则自动同步，非自选）
⑬ 治理投影      Multica → BspBuddy（治理 / 客户视图投影）
⑭ JIRA 同步     JIRA → Multica（只读同步 Issue / 状态；JIRA 为真源，Multica 投影）
⑮ JIRA 回写     Multica → JIRA（PM 验收后人工回写 comment / transition）
```

### JIRA 接入（公司既有系统）

公司已有 JIRA 时，采用 **JIRA 真源 + Multica 投影 + 人工回写** 的渐进方案：

| # | 项 | 说明 |
|---|----|------|
| 1 | 真源归属 | **JIRA 是项目信息真源**（历史数据 / 日常运营留在 JIRA）；Multica 不抢真源 |
| 2 | 只读同步 | `integration/jira` adapter 通过 webhook 幂等落库：Issue / 状态 / 评论 → 本地投影 |
| 3 | 身份映射 | `jira_accountId ↔ multica.member_id`（按 email 匹配） |
| 4 | 字段映射 | JIRA issue 类型 → Multica Issue；状态机映射表一次配置（To Do→待办 等） |
| 5 | 执行不受影响 | 投影 Issue 照常走 `TaskService.Enqueue*` → daemon → 结果挂回本地 Issue |
| 6 | 人工回写 | agent 结果经 PM 验收后**手动**回写 JIRA（comment / transition），不自动污染 JIRA |
| 7 | 演进方向 | 对选定项目可逐步切到 Multica 真源（JIRA 转镜像） |
| 8 | 硬边界 | 不做双向自动同步（状态漂移 / 死循环）；回写方向受 `sync_direction` 约束 |

## 硬边界

| 边界 | 规则 |
|------|------|
| 项目信息唯一真相源 | **所有项目信息都来自 Multica**；IDE / BspBuddy 不维护项目业务数据；项目信息经专家系统同步，不直连知识库 |
| 角色分工 | 管理者只用 Multica；研发只用 IDE + 专家系统；数据在 Multica 汇聚 |
| 知识库为 BspBuddy 内部组件 | 知识库不独立部署 / 不独立面对用户；只接收专家系统推送的项目信息，自行完成拉代码与学习 |
| 项目信息统一入口 | Multica → 专家系统 → 推送知识库；外部系统不直接与知识库交互；专家系统只推送、不代为处理 |
| 知识隔离链 | 知识库可见性矩阵贯通 tenant / workspace，服务端过滤，不靠 agent 自觉 |
| 单一执行真相源 | 执行真相源 = Multica Issue / Task；治理 / 客户真相源 = BspBuddy；事件同步不互写库 |
| IDE 无状态 | IDE 不持业务状态，不做第二个看板或知识库 |
| BspBuddy 管治理不执行 | 策略、订阅、审计在 BspBuddy；执行全部在 Multica 侧 |

## 术语对齐

- **Agent**：一等协作者（有名字、provider、指令、权限），见 `docs/CONTEXT.md`
- **Runtime / Daemon**：agent 执行工位与守护进程，见 `docs/CONTEXT.md`
- **专家系统**：BspBuddy 后台的知识提供者，研发的知识助手；非独立执行系统
