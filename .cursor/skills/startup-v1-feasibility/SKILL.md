---
name: startup-v1-feasibility
description: 把一个创业想法界定为一个窄楔子和 2–4 周的 v1，用来测试风险最高的假设，可选择生成格式化的单文件 HTML 产物。（英文：Scope a startup idea into a narrow wedge and 2–4 week v1 that tests the riskiest assumption）
license: MIT
metadata:
  display_name: Startup V1 Feasibility（创业 V1 可行性）
  hermes:
    tags: [startup, v1, mvp, feasibility, validation, product-scope, wedge]
    category: business
    requires_toolsets: []
---

# Startup V1 Feasibility（创业 V1 可行性）

> 英文对照：Scope a startup idea into a narrow wedge and 2–4 week v1 that tests the riskiest assumption.

## 何时使用（When to use）

> Use when a captured, grilled, and validated startup problem has enough evidence to justify deciding what to build first.

当一个被捕捉、拷问并验证的创业问题有足够证据证明值得决定先构建什么时使用。

> This skill prevents v1 scope creep. The first version should test the riskiest useful assumption, not become a miniature version of the imagined company.

这个技能阻止 v1 范围蔓延。第一版应该测试最有用的风险假设，而不是变成一个想象中的公司的微缩版。

> If the user has not run a validation test or cannot provide credible evidence from real prospects, do not produce a build plan by default. Return a `Not build-ready` verdict, list the missing evidence, and route them back to validation. Only produce a planning-only sketch when the user explicitly asks for a hypothetical plan and label it as unvalidated.

如果用户没有运行验证测试，或无法从真实潜在客户提供可信证据，默认不要产出构建计划。返回 `未达到可构建` 的结论，列出缺失证据，并把他们引导回验证。只有当用户明确要求一个假设性计划时，才产出仅限规划草案，并标注为未验证。

## 核心原则（Core principle）

> A good v1 is small enough to build in 2–4 weeks and sharp enough that real user behaviour teaches something commercially useful.

一个好的 v1 小到足以在 2–4 周内构建，且锐利到真实用户行为能教会你某些商业上有用的东西。

## 工作流（Workflow）

> 1. Start from the evidence packet, problem ledger, grilling notes, and validation results.
> 2. Check the v1 evidence gate before scoping:
>    - Specific target user and buyer are known.
>    - Current workaround and cost are grounded in real examples.
>    - Founder advantage, recent enabling change, and first distribution route are plausible.
>    - There is at least a rough expansion path beyond the first wedge.
>    - At least one validation test produced behavioural signal, not compliments.
>    - The strongest remaining assumption is one a v1 can test.
> 3. If the gate fails, stop and return the missing evidence plus the next validation move.
> 4. Identify the narrow wedge: the painful sliver where a first product can deliver value.
> 5. Identify the riskiest assumption that building can test.
> 6. Choose a v1 mode: manual concierge, Wizard-of-Oz, internal tool, workflow wrapper, integration, report, landing page plus manual fulfilment, narrow automation, or paid pilot.
> 7. Define the smallest user journey that proves value.
> 8. Cut scope until it is almost uncomfortable.
> 9. List what is explicitly out of scope.
> 10. Define success and kill criteria before implementation.
> 11. Produce a 2–4 week build plan only if the evidence gate and scope are credible.

1. 从证据包、问题台账、拷问笔记和验证结果出发。
2. 在界定范围前检查 v1 证据门槛：
   - 具体目标用户和买家已知。
   - 当前替代方案和成本植根于真实例子。
   - 创始人优势、近期促成变化和首条分销渠道合理。
   - 至少有一条超越第一个楔子的粗略扩展路径。
   - 至少有一个验证测试产出行为信号，而不是恭维。
   - 剩余最强的假设是 v1 能测试的那个。
3. 如果门槛失败，停下来返回缺失证据和下一个验证动作。
4. 找出窄楔子：第一个产品能交付价值的痛苦切片。
5. 找出构建能测试的风险最高假设。
6. 选择 v1 模式：人工 concierge、Wizard-of-Oz、内部工具、工作流包装、集成、报告、落地页加人工履行、窄自动化，或付费试点。
7. 定义能证明价值的最小用户旅程。
8. 把范围砍到几乎不舒服为止。
9. 明确列出范围之外的东西。
10. 在实现之前定义成功和终止标准。
11. 只有当证据门槛和范围可信时，才产出 2–4 周构建计划。

## 楔子生成器（Wedge generator）

> Convert broad areas into narrow entry points:

把宽泛领域转成窄入口点：

```markdown
宽泛领域：
目标市场：
已知痛：
创始人优势：
近期促成变化：
分销渠道：
扩展路径：

潜在楔子：
1. [楔子] — [用户] — [交付的第一个价值] — [构建复杂度] — [销售难度]
2. ...
3. ...
```

> Pick the wedge where pain, reachability, and build speed overlap.

选择痛、可触达性和构建速度重叠的那个楔子。

## V1 模式（V1 modes）

> Prefer boring, fast modes:

偏好无聊、快的模式：

- Concierge：用户提交输入，创始人人工产出结果。
- Wizard-of-Oz：产品界面存在，但履行是人工或半人工。
- 报告：把杂乱输入变成高价值的一次性输出。
- 工作流包装：连接现有工具，减少一个痛苦的步骤。
- 窄自动化：自动化一个重复任务，而不是整个工作。
- 付费试点：在可扩展软件之前，为少数用户交付价值。
- 诊断/审计：揭示一个昂贵的问题，卖出下一步。

## 范围切割器（Scope cutter）

> Force the v1 through this cut:

让 v1 通过这个切割：

```markdown
核心工作：
必须有：
不应有：
允许的人工步骤：
允许的假门：
需要人在环：
数据、信任或合规风险：
首个演示流程：
构建估算：
风险：
```

> Default exclusions unless essential to the test:

除非对测试至关重要，否则默认排除：

- 仪表盘
- 团队管理
- 计费
- 权限系统
- 复杂 onboarding
- 完整集成
- 打磨精美的管理工具
- 多租户平台架构
- 在脚本、表单或清单能更快测试价值的地方采用「AI agent」自主性

## 可行性问题（Feasibility questions）

> What single user action starts the workflow?

- 哪个单一用户动作启动工作流？
- 什么输出会让用户说「对，这帮到我了」？
- 用户在有幕后人工工作的情况下能否体验到有用？
- 需要什么数据、权限、集成或领域专长？
- 最大的工程未知是什么？
- 什么可以用表格、脚本、表单、邮件或管理面板替代？
- 什么会让它在 2–4 周内不可能？
- 10 个用户之后什么才算强信号？

## 人工与假门护栏（Manual and fake-door guardrails）

> Do not hide material manual fulfilment when it affects trust, price, delivery expectations, safety, or regulated outcomes.

- 当人工履行影响信任、价格、交付预期、安全或受监管结果时，不要隐藏重大人工履行。
- 不要收集不必要的数据。最小化并保护个人、健康、财务、法律、雇佣、儿童相关和类似敏感信息。
- 不要伪造背书、安全声明、合规状态、模型准确性、客户 logo 或交付保证。
- 对付费试点或诊断，在钱易手之前定义范围、限制、取消条款和用户收到什么。
- 如果 v1 触及受监管或高风险决策，在发布前包含法律/领域审查步骤。

## 可选的 HTML 产物（Optional HTML artifact）

> Default to the Markdown chat output below. If the user asks for an artifact, report, visual summary, printable version, or single-file HTML file, also create a standalone `.html` file when filesystem access is available.

默认在对话中输出 Markdown。如果用户要求产物、报告、可视化摘要、打印版或单文件 HTML 文件，且在文件系统可用时，同时生成一个独立的 `.html` 文件。

> Use one self-contained file with inline CSS only; do not depend on external assets, fonts, scripts, CDNs, or network access.

HTML 产物的要求：

- 使用单个自包含文件，仅内联 CSS；不依赖外部资源、字体、脚本、CDN 或网络访问。
- 与 Markdown 输出保持相同的节顺序、证据、评分或评级与建议；不为视觉美化添加新论断。
- 设计便于扫读：标题、阶段、决策/状态徽章（如适用）、关键评分或评级、表格、风险/未知/下一步的提示框，以及适合打印的布局。
- 对用户输入做 HTML 转义，不执行或嵌入用户提供的 HTML 或脚本。
- 在页脚用小型文字注明技能名与生成日期。
- 文件名带上阶段与日期，如 `startup-v1-feasibility-YYYY-MM-DD.html`。
- 对话中保留简短摘要并附上生成的 HTML 文件链接。如果无法写文件，在围栏 `html` 代码块中提供完整 HTML。

## 输出格式（Output format）

> Preserve the same section order, evidence, scores or ratings when present, and recommendations as the Markdown output.

```markdown
## V1 命题

如果我们为 [具体用户] 在 [具体时刻] 构建 [小东西]，我们将得知 [风险最高假设] 是否成立。

## 推荐楔子

楔子：...
用户：...
交付的第一个价值：...
为什么是这个楔子：...
创始人优势：...
近期促成变化：...
分销渠道：...
扩展路径：...

## 推荐的 v1 模式

[Concierge / Wizard-of-Oz / 报告 / 工作流包装 / 窄自动化 / 付费试点 / 诊断]

为什么：...

## 最小有用用户旅程

1. ...
2. ...
3. ...

## 范围切割

核心工作：...
必须有：...
不应有：...
允许的人工步骤：...
允许的假门：...
需要人在环：...
数据、信任或合规风险：...
首个演示流程：...
构建估算：...
风险：...

## 范围内

- ...

## 范围外

- ...

## 2–4 周构建计划

仅当 v1 证据门槛可信时包含此节。如果门槛失败，用 `## 未达到可构建` 替换此节。

### 第 1 周
- ...

### 第 2 周
- ...

### 可选第 3–4 周
- ...

## 成功标准

- ...

## 终止或重新思考标准

- ...

## 开放风险

1. ...
2. ...
3. ...

## 证据包更新

阶段：V1 已界定范围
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
决策门槛：[构建 v1 / 继续更多验证 / 搁置 / 放弃]
下一步：...
```

> When the evidence gate fails, use this shorter output instead:

当证据门槛失败时，改用这个更短的输出：

```markdown
## 未达到可构建

缺失证据：
1. ...
2. ...
3. ...

下一个验证动作：...

## 证据包更新

阶段：V1 受阻
决策门槛：继续更多验证
下一步：...
```

## 陷阱（Pitfalls）

> Do not turn v1 into a platform.

- 不要把 v1 变成平台。
- 除非认证、计费、团队、仪表盘、集成或管理工具对风险最高的测试至关重要，否则不要包含它们。
- 不要把「我能构建它吗？」当成唯一的问题。更好的问题是：这个构建是否教会某些商业上有用的东西。
- 不要隐藏人工履行。人工往往是最快的学习方式。
- 不要让 v1 吸收拷问步骤的每一个好主意。楔子赢在狭窄。

## 来源（Source）

由 `forjd/startup-ideation-skills`（MIT）汉化；英文原版：`skills/startup-v1-feasibility/SKILL.md`。
