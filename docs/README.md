# Multica 文档

本目录是**本工作区**的规格与代码地图真相源（PRD / Tech Spec / Plan / Reference / Discussions / 术语）。  
对外多语言产品文档在 `apps/docs/`；工程硬规则在根目录 `CLAUDE.md`。

## 文档类型说明

| 类型 | 目标读者 | 内容 |
|------|---------|------|
| PRD | 产品/用户 | 功能+页面+交互 |
| Tech Spec | 开发者 | API+数据+流程+分层 |
| Plan | 开发者 | 分期任务+改动范围+提交批次 |
| Reference | 全角色 | 清单/字典/路径索引 |
| Discussions | 全角色 | 头脑风暴 / 讨论纪要，非决策，可能随时废弃 |
| CONTEXT | 全角色 | 领域术语（Ubiquitous Language） |

规范：[STANDARD.md](./STANDARD.md) · 工作流：[WORKFLOW.md](./WORKFLOW.md) · 术语：[CONTEXT.md](./CONTEXT.md)

## Discussions

| ID | 标题 | 说明 |
|----|------|------|
| fusion-003 | [专家系统 / IDE / 知识库三系统搭配与 Token 成本模型](./discussions/fusion-003-expert-ide-knowledge-collab.md) | 头脑风暴，非决策，可能废弃 |
| fusion-004 | [Multica 与专家系统的项目同步关系](./discussions/fusion-004-multica-expert-project-sync.md) | 头脑风暴，非决策，可能废弃 |
| fusion-005 | [专家系统是否需要给专家分类](./discussions/fusion-005-expert-classification.md) | 头脑风暴，非决策，可能废弃 |
| fusion-006 | [外包场景下项目级专家授权（可见性×可用性×匹配）](./discussions/fusion-006-expert-project-authorization.md) | 头脑风暴，非决策，可能废弃 |
| fusion-007 | [PM 建项目后是否需「雇佣」专家、研发加入项目才可用](./discussions/fusion-007-expert-project-hiring.md) | 头脑风暴，非决策，可能废弃 |
| fusion-008 | [专家壳与模型资源分离——订阅粒度决定算力与费用归属](./discussions/fusion-008-expert-model-attribution.md) | 头脑风暴，非决策，可能废弃 |
| fusion-009 | [BYOK 技术实现——key 存哪、模型怎么传、执行在哪](./discussions/fusion-009-byok-technical-architecture.md) | 头脑风暴，非决策，可能废弃 |
| fusion-010 | [专家运行在哪——专家系统云端 LLM 还是研发本机 LLM](./discussions/fusion-010-expert-execution-location.md) | 头脑风暴，非决策，可能废弃 |

## Tech Spec

| ID | 标题 | 关联 |
|----|------|------|
| platform-001 | [仓库架构与主链路](./tech-spec/platform-001-repository-architecture.md) | platform-001-code-index |
| portal-001 | [统一入口（登录一次，分别进入 Multica/BspBuddy）](./tech-spec/portal-001-unified-entry.md) | portal-01 · portal-001-feishu-redirect-uris · portal-002 · **portal-001-multica-integration** |
| portal-002 | [统一入口扩展 — Native 客户端（kilocode IDE）飞书授权](./tech-spec/portal-002-native-client-auth.md) | portal-001 · portal-01 · portal-001-feishu-redirect-uris |
| auth-001 | [租户绑定与换票契约 — Portal/BspBuddy](./tech-spec/auth-001-tenant-binding.md) | 与 kilocode `auth-001` 同源；换票必含 tenant |
| deploy-002 | [部署机制规格 — TsBuddy 全链路](./tech-spec/deploy-002-deployment-mechanism.md) | 构建/搬运/编排/共享 BFF/桌面端自适应 机制层 |

## Reference

| ID | 标题 | 说明 |
|----|------|------|
| platform-001 | [代码定位索引](./reference/platform-001-code-index.md) | 按问题找路径 |
| fusion-001 | [四系统概要功能总览](./reference/fusion-001-systems-overview.md) | 前端 IDE / Multica / BspBuddy 专家系统 / 知识库 |
| fusion-002 | [架构图绘制约定](./reference/fusion-002-diagram-conventions.md) | 部署/架构图画法、工整性、知识库形态 |
| portal-001 | [飞书登录回调地址清单](./reference/portal-001-feishu-redirect-uris.md) | 飞书后台要登记哪些 URL |
| portal-001 | [**Multica × Portal 对接指南**](./reference/portal-001-multica-integration.md) | 给 Multica **与 Portal**：契约 / 嵌 `/login` 非宣传页 / 待办 |
| portal-002 | [Portal 壳层设计 Token 与布局常量](./reference/portal-002-design-tokens.md) | 色板 / 间距 / Desktop 顶栏常量 |
| deploy-001 | [后端部署手册 — Mac mini（Docker Compose）](./reference/deploy-001-mac-mini-backend.md) | Portal BFF + Multica(API/Web) + BspBuddy Docker 化部署 |
| pack-001 | [Portal 桌面端打包 — Windows NSIS（内置 BspBuddy）](./reference/pack-001-portal-desktop-windows.md) | 自包含安装包：Electron + embeddable Python 后端 |
| — | [database-index-audit](./database-index-audit.md) | 历史索引审计笔记 |

## Plans

| # | Plan | 状态 |
|---|------|:----:|
| portal-01 | [Portal 统一入口 — 飞书登录 + BFF 静默换票](./plans/portal-01-sso-ticket-exchange.md) | P1 已通；Multica 对接见 portal-001-multica-integration |
| auth-01 | [租户绑定 — Portal/BspBuddy](./plans/auth-01-tenant-binding.md) | P0 ✅ / P1 org 映射 ✅ |
| a2a-01 | [A2A 专家 UI 与主模型偏好注入](./plans/a2a-01-experts-ui.md) | 历史（TsCoder/Kilo） |
| skillhub-01 | [SkillHub 侧边栏列表与偏好注入](./plans/skillhub-01-kilo-skillhub.md) | 历史 |
| skillhub-02 | [Skill 本地安装与发现刷新](./plans/skillhub-02-local-install.md) | 历史 |
| policy-01 | [规则策略包绑定与同步](./plans/policy-01-rule-pack-sync.md) | 历史 |

## PRD

| ID | 标题 | 关联 |
|----|------|------|
| portal-002 | [Portal 壳层 UI（已采纳）](./prd/portal-002-shell-ui.md) | portal-001 · portal-002-design-tokens |
| marketing-001 | [官网落地页 — TsBuddy 统一入口与四系统协作](./prd/marketing-001-landing.md) | `website/`：Multica / BspBuddy / 知识库引擎 / TsCoder |
| a2a-001 | [Kilo 侧边栏选用 A2A 专家](./prd/a2a-001-experts-in-kilo-sidebar.md) | 历史 |
| skillhub-001 | [SkillHub 浏览可用技能](./prd/skillhub-001-kilo-skillhub.md) | 历史 |
| skillhub-002 | [Skill 安装到本地](./prd/skillhub-002-local-install.md) | 历史 |
| policy-001 | [规则策略包绑定](./prd/policy-001-rule-pack-binding.md) | 历史 |

## 历史 Tech Spec

| ID | 标题 | 说明 |
|----|------|------|
| skillhub-002 | [SkillHub 本地安装 Runtime/Download](./tech-spec/skillhub-002-package-install.md) | TsCoder/Kilo 遗留 |

> 标「历史」的文档来自先前工作区主题，**不描述 Multica 运行时行为**。新 Multica 需求按 STANDARD 在对应域编号新增，勿改写历史文件冒充现状。
