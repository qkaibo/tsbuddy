---
id: fusion-009-byok-technical-architecture
title: BYOK 技术实现——key 存哪、模型怎么传、执行在哪（头脑风暴）
type: discussion
related: [fusion-008-expert-model-attribution, a2a-001-experts-in-kilo-sidebar, fusion-003-expert-ide-knowledge-collab]
---

# BYOK 技术实现（头脑风暴）

> **状态：头脑风暴 / 讨论纪要，非决策。** 本文件记录发散思考，结论可能随时废弃。后续若落地，需另立 PRD / Tech Spec。

## 一、核心问题

> fusion-008 确立「专家 = 壳，模型 = 资源，订阅粒度决定算力归属」。BYOK = Bring Your Own Key：调用专家时用的 LLM 是订阅者自己的账号/额度。技术实现最硬的三问：**key 存哪？执行在哪？A2A 委托时模型怎么传？**

## 二、现状基础

- A2A 现状：`GET /a2a/agents` 拉专家列表；`POST /a2a/agents/{id}/tasks`（SSE）委托执行；BspBuddy 持 `bspbuddy_token`。
- **模型执行在 BspBuddy 侧，但「用谁的模型 key」从未定义**——BYOK 要补的正是这个空白。
- 主模型在 Kilo 侧处理；委托经 `a2a_delegate_task` → BspBuddy SSE。

## 三、先定执行位置：三个架构方案

### 方案 A：BspBuddy 云端执行 + 托管 key

用户/PM 把 key 上传到 BspBuddy，加密存储，专家执行在云端。

- 优点：A2A 委托协议几乎不用改，实现最省事。
- 缺点：**公司服务器替用户保管 key**（泄露 = 用户损失）；个人 key 托管在组织服务器，合规风险高。
- 本质：**伪 BYOK**——key 是用户的，但保管是公司的。
- 适用：项目订阅（项目统一 key 由 PM 托管，像组织级 API 代理，合理）。

### 方案 B：key 留客户端，BspBuddy 透传调用

key 在 IDE 本地配置，委托请求带上（HTTP 头/请求体），BspBuddy **不落盘、用完即弃**，拿用户 key 调模型。

- 优点：无密钥存储责任；改造小。
- 缺点：key 每请求过 BspBuddy 网络（HTTPS 可接受）；须防日志泄露。
- 计费归属清晰：费用直接算用户 key 的账单——正好实现「个人订阅用个人模型」。

### 方案 C：壳下发、本地执行（真 BYOK）

BspBuddy 只下发「专家壳」（prompt + 工具定义 + 知识指针），**不执行 LLM**。IDE/daemon 本地拿壳，用本机配置的 key 调模型执行。

- 优点：**key 永不出设备**，最安全；最贴合「壳/资源」解耦。
- 缺点：执行能力从 BspBuddy 转移到本地——**不违反**「BspBuddy 管治理不执行」硬边界，反而是其本来形态。
- 关键洞察：**方案 C 与 SkillHub 高度同构**——SkillHub = 技能包从 BspBuddy 下载到本地安装运行；专家壳本地化 = 「专家包」，执行算力完全跟随订阅主体。

## 四、方案 C 重新定义「A2A 委托」

现状：主模型 → `a2a_delegate_task` → BspBuddy SSE 执行 → 结果回灌。

方案 C 后：主模型 → **本地专家壳执行**（本地模型/key）→ 结果回灌。BspBuddy 只保留四件事：

| BspBuddy 保留职责 | 说明 |
|---|---|
| 下发壳 | prompt / 工具定义 / 知识引用 |
| 授权校验 | 这个专家你有没有权用（fusion-006/007） |
| 审计记账 | 谁用了、用了多少次（可转嫁客户） |
| 知识检索服务 | RAG 服务端做，本地经 API 调 |

「委托」从「远端跑 agent」变成「**本地跑 agent，服务端管授权与知识**」。

## 五、key 存哪（方案 C 下）

| 存储位置 | 优点 | 缺点 |
|---|---|---|
| OS keychain（凭据管理器） | 安全，VSCode/OS 原生支持 | 每项目都要取 |
| IDE 配置（settings.json） | 简单 | 多项目共享、易泄露 |
| daemon 本地配置 | 若执行在 daemon 则自然 | 依赖 daemon 环境 |
| 项目 .env | 项目订阅时自然 | **key 不该进 repo**，用配置绑定而非分发 |

关键区分：
- **个人 key** → OS keychain，全局，任何项目可用。
- **项目 key** → 多人共享怎么下发？仍是痛点。只能走 BspBuddy 托管（方案 A 变体）或 PM 在共享环境手动配。

## 六、A2A 协议层面「模型怎么传」

A2A 协议（Google 规范）**本身没有标准模型字段**，需自定义扩展：

| 方案 | 做法 | 适合 |
|---|---|---|
| 请求体扩展字段 | body 加 `model` / `apiKeyRef` | 方案 B |
| HTTP 头 | `X-Model-Provider` / `X-API-Key` | 方案 B，不污染 body |
| AgentCard 声明 | 专家卡声明 `execution` 模式（`local`/`remote`）+ 支持模型族 | 方案 C |
| 本地 runner 适配 | 专家壳声明「所需能力」，本地按用户模型做格式转换 | 方案 C |

## 七、安全风险（必泼冷水，未决）

1. **key 过 BspBuddy 的代价**：即使不落盘，网络审计/日志可能泄露——**日志脱敏是硬要求**。
2. **多租户 key 隔离**：BspBuddy 同时服务多项目/多客户的 key，中转必须严格隔离、互不可查。
3. **key 轮换/撤销**：个人/项目换 key，缓存、会话失效机制。
4. **计费归属证明**：若中转，如何证明「这个调用是你的 key 花的」？防他人冒用 key 造成你的账单。
5. **专家壳跨模型兼容**：prompt/工具调用格式未必适配任意模型（Claude vs OpenAI 工具调用差异）→ 需模型适配层，或专家绑定模型族。

## 八、收敛方向（倾向，未拍板）

**方案 C 为主（壳下发本地执行）+ 方案 B 兜底（透传）**：
- 默认「壳下发、本地执行」——key 永不出设备，个人 key 用 OS keychain，最安全、最贴合解耦。
- 项目 key / 无本地 key 场景：透传（方案 B）或 BspBuddy 托管（方案 A，需加密 + 严格隔离）。
- A2A 扩展：AgentCard 声明 `execution` 模式 + 所需模型能力。

## 九、未决问题

> 状态约定：`未决`=讨论过无结论；`部分收敛`=有倾向未拍板；`已搁置`=暂不讨论。讨论后回来更新本节。

1. **【部分收敛】执行位置三选一？**（倾向方案 C 壳下发本地执行 + 方案 B 透传兜底；未拍板）
2. **【未决】项目 key 多人共享怎么下发？**（托管 vs 共享环境手动配）
3. **【未决】A2A 模型扩展字段放哪？**（请求体 / HTTP 头 / AgentCard 声明）
4. **【未决】专家壳是否绑定模型族？**（纯壳随便配 vs 绑定，影响效果一致性）
5. **【未决】模型适配层怎么做？**（本地 runner 转换 vs 专家声明所需能力）
6. **【未决】日志脱敏与审计**：key 过 BspBuddy 时如何保证不落日志、可审计？
7. **【未决】与 daemon 的关系**：本地执行走 IDE 侧还是 Multica daemon 侧？（影响 key 存储位置）

### 本文件讨论记录

| 日期 | 讨论了什么 | 结论 / 倾向 |
|---|---|---|
| 2026-08-16 | BYOK 技术实现：key 存哪、执行在哪、A2A 模型怎么传 | 先定执行位置再定 key 位置；三方案（云端托管 / 客户端透传 / 壳下发本地执行）；倾向方案 C + B 兜底；方案 C 与 SkillHub 同构、重新定义 A2A 委托；个人 key 用 keychain、项目 key 是痛点；A2A 无标准模型字段需扩展。未拍板。 |

## 十、关联文档

- `fusion-008-expert-model-attribution` — 壳/资源解耦与订阅粒度，本文件是其技术落地
- `a2a-001-experts-in-kilo-sidebar` — 现有 A2A 委托链路（SSE + bspbuddy_token），本讨论挑战「执行在 BspBuddy」
- `fusion-003-expert-ide-knowledge-collab` — 钱包归属：BYOK 让算力跟随订阅主体，公司不再兜底
- `skillhub-001-kilo-skillhub` / `skillhub-002-local-install` — 方案 C 与技能包本地安装同构
