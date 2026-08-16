# Multica

AI-native 团队工作区：人与 AI coding agent 共用看板；agent 在本机 daemon runtime 执行，进度与 diff 挂在同一 Issue / Chat / Autopilot 上。

## Language

**Workspace**：
租户与权限边界；几乎所有业务数据按 `workspace_id` 隔离。
_Avoid_: Team（口语可说团队，模型与 API 用 Workspace）、Tenant（实现别名，对外不用）

**Member**：
Workspace 内的人类成员，带 `owner` / `admin` / `member` 角色。
_Avoid_: User（User 是全局账号；进 Workspace 后是 Member）

**Issue**：
可分配、可评论、可进审核的工作项；看板主实体。
_Avoid_: Ticket、Task（Task 专指 agent 执行单元）

**Assignee**：
Issue 的多态负责人：`assignee_type` + `assignee_id`，可为 Member 或 Agent（另有 Squad 路径）。
_Avoid_: Owner（易与 workspace owner 角色混淆）

**Agent**：
一等协作者：有名字、provider、指令、权限，绑定 Runtime 后可被指派。
_Avoid_: Bot、Digital employee、专家（本产品不叫专家）

**Runtime**：
Agent 的执行工位（本机或云）；对应已注册的 daemon 侧 `agent_runtime`。
_Avoid_: Worker、Machine（口语可说机器，模型用 Runtime）

**Daemon**：
跑在执行电脑上的守护进程：注册 Runtime、claim Task、调起本地 agent CLI。
_Avoid_: Agent process（Agent 是配置实体；进程是 Daemon）

**Task**：
一次 agent 执行记录（表 `agent_task_queue`），可挂 Issue、Chat 或 Autopilot。
_Avoid_: Job、Run（产品文案里「运行/执行」可指 Task；代码实体名是 Task）

**Squad**：
人与 Agent 混编小队；Leader（通常为 Agent）负责路由工作。
_Avoid_: Team（保留给口语中的团队/Workspace）

**Skill**：
可复用的 agent 能力包（含文件/说明），挂到 Agent 上在执行前解析进环境。
_Avoid_: Plugin（Plugin 是另一套扩展契约）、Rule（不是本产品的规则包模型）

**Autopilot**：
按 cron / webhook / 手动触发的自动化，可创建 Issue 并入队 Task。
_Avoid_: Cron job（实现可走 scheduler；产品名是 Autopilot）

**Chat**：
工作区内与 Agent 的会话面；发消息可入队 Task，不一定先建 Issue。
_Avoid_: Thread（评论线程属于 Issue）

**Inbox**：
需要人拍板或关注的通知投影（非全量活动流）。
_Avoid_: Notification center（实现可叫 notification；产品面是 Inbox）

**Backlog**：
Issue 停驻态：已创建但**不**因指派 Agent 而自动入队执行。
_Avoid_: 用 backlog 表示「所有未完成工作」的泛称
