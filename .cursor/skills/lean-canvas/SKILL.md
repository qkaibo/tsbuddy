---
name: lean-canvas
description: Generate a Lean Canvas with problem, solution, metrics, cost structure, UVP, unfair advantage, channels, segments, and revenue. Use when exploring a lean startup canvas, testing a business hypothesis, or modeling a new venture. 生成九格精益画布，梳理商业模式假设。
license: MIT
metadata:
  display_name: Lean Canvas
  hermes:
    tags: [startup, lean-canvas, business-model, hypothesis, strategy, ash-maurya]
    category: business
    requires_toolsets: []
---

# Lean Canvas（精益画布）

## 何时使用

当用户想用 Lean Canvas（Ash Maurya）梳理创业假设、验证业务想法、为新产品建模、或者处在 idea / pre-PMF / pivot 阶段需要一页纸的商业模式时使用。

Lean Canvas 是 Business Model Canvas 的创业版改编：用「问题 / 解决方案 / 关键指标 / 不公平优势」替换 BMC 的「关键资源 / 关键活动 / 合作伙伴 / 客户关系」。它是快速假设检验工具，不是策略文档。

## 输入要求

- 产品 / 功能描述
- 目标客户群体
- 市场背景与问题空间
- 任何已有的指标或业务约束

若信息不足，用 `Unknown` 标记，不编造。

## 流程

1. 定义要解决的核心问题。
2. 列出 2–3 个候选解决方案。
3. 打磨一个令人信服的独特卖点（UVP）。
4. 找出什么构成竞争优势。
5. 锁定 1–2 个客户群体。
6. 映射获客渠道。
7. 定义收入模型与定价。
8. 估算成本结构。
9. 确定 3–5 个关键指标。
10. 浮出关键假设与猜想。
11. 建议验证实验（落地页、访谈、MVP）。

## 九格画布模板

### 第 1 组：产品定义

**1. 问题（Problem）**
- 客户的 Top 3 问题 / 需求
- 客户的痛点与挫败感
- 现有不满意的解决方案

**2. 解决方案（Solution）**
- Top 3 功能 / 方法
- 每个功能如何对应问题
- 为什么这个方案更新颖或更好

**3. 独特卖点（Unique Value Proposition, UVP）**
- 简洁、有记忆点的一句话
- 客户为什么选你而不是替代方案
- 你与别人的不同（不只是「更好」）

**4. 不公平优势（Unfair Advantage）**
- 有什么可防御性？
- 竞争壁垒（网络效应、品牌、专利、转换成本）
- 竞争对手难以复制的东西

### 第 2 组：市场与牵引力

**5. 客户群体（Customer Segments）**
- 目标客户是谁？
- 早期采纳者与第一个切入的细分市场
- 客户画像 / 原型
- 可服务市场规模多大？

**6. 渠道（Channels）**
- 怎么触达客户？
- 主要获客渠道
- 分销与销售方式
- 客户如何找到你？

**7. 收入来源（Revenue Streams）**
- 怎么赚钱？
- 定价模型或每客户收入
- 客户生命周期价值（LTV）
- 收入增长假设

### 第 3 组：经济模型与验证

**8. 成本结构（Cost Structure）**
- 固定成本（薪资、基础设施、场地）
- 变动成本（COGS、交易成本、支持）
- 关键成本驱动因素
- 客户获取成本（CAC）

**9. 关键指标（Key Metrics）**
- 激活：用户如何快速获得价值？
- 留存：多少用户留下来了？
- 收入：如何衡量财务成功？
- 北极星指标

## 输出格式

```markdown
## Lean Canvas — [产品/项目名]

### 1. 问题
- ...
### 2. 解决方案
- ...
### 3. 独特卖点
- ...
### 4. 不公平优势
- ...
### 5. 客户群体
- ...
### 6. 渠道
- ...
### 7. 收入来源
- ...
### 8. 成本结构
- ...
### 9. 关键指标
- ...

## 关键假设（最需要验证的）
1. [假设] — 风险最高，建议优先验证
2. ...
3. ...

## 建议的验证实验
- [落地页 / 访谈 / MVP / 其他] — 目标、时间盒、通过标准

## 证据包更新
阶段：Lean canvas
问题陈述：...
目标用户：...
买家 / 预算负责人：...
当前替代方案：...
创始人优势：...
近期促成变化：...
分销渠道：...
扩展路径：...
已收集证据：...
最弱假设：...
决策门槛：[可开始验证 / 需更多细节 / 搁置]
下一步：...
```

若用户要求生成 HTML 产物（报告 / 打印版 / 可视化），且文件系统可用，同时生成自包含单文件 HTML：内联 CSS、不依赖外部资源、与 Markdown 输出同构、对用户输入做 HTML 转义、页脚注明技能名与日期，命名如 `lean-canvas-YYYY-MM-DD.html`。

## 领域提醒

**Lean Canvas vs Business Model Canvas vs Startup Canvas：**

Lean Canvas（Ash Maurya）快速、假设驱动，但有已知局限：

- **冗余**：「问题」与「客户群体」重叠（市场由问题 / JTBD 定义），「解决方案」与「价值主张」重叠。
- **缺少策略部分**：没有愿景、没有取舍（你选择不做什么）、没有相对成本定位。
- **防御性偏窄**：只聚焦单一防御要素，而强策略是作为一个整体难复制。
- **无一致性检查**：不检查各策略选择是否互相强化。

**用 Lean Canvas**：快速假设检验，需要速度胜过完整度时。作为头脑风暴工具，而非策略文档。

**考虑用 Startup Canvas**（Paweł Huryn）：需要同时具备策略清晰度 + 商业模型时，它把策略（9 节）与商业模型（成本 + 收入）分开。

## 注意事项

- Lean Canvas 为快速假设检验而设计
- 优先处理风险最高的假设
- 边学习边验证边更新画布
- 每个板块尽量具体、可度量
- 画布帮助创始团队对齐业务策略

## 来源

由 `phuryn/pm-skills`（MIT，Paweł Huryn）汉化，并适配本工作区创业技能流水线（证据包约定）。
