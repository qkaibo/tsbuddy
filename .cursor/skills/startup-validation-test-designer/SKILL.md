---
name: startup-validation-test-designer
description: 在构建创业 v1 之前设计小型可信的需求测试、访谈、冒烟测试和终止标准，可选择生成格式化的单文件 HTML 产物。（英文：Design small credible demand tests, interviews, smoke tests, and kill criteria before building a startup v1）
license: MIT
metadata:
  display_name: Startup Validation Test Designer（创业验证测试设计器）
  hermes:
    tags: [startup, validation, customer-interviews, smoke-tests, demand-testing]
    category: business
    requires_toolsets: []
---

# Startup Validation Test Designer（创业验证测试设计器）

> 英文对照：Design small credible demand tests, interviews, smoke tests, and kill criteria before building a startup v1.

## 何时使用（When to use）

> Use after a startup problem has been captured and grilled, especially when the next question is “how do I test this before building?”

当一个创业问题被捕捉并拷问之后使用，尤其是当下一个问题是「我如何在不构建的情况下先测试这个？」时。

> This skill designs the smallest credible validation test. It should produce evidence from real people, not compliments about an idea.

这个技能设计最小可信的验证测试。它应该从真实的人身上产出证据，而不是对一个想法的恭维。

## 核心规则（Core rule）

> Test the riskiest assumption first. Prefer interviews, targeted outreach, paid audits, manual services, landing pages, fake doors, demo videos, and concierge delivery before building full software.

先测试风险最高的假设。在构建完整软件之前，优先访谈、定向外联、付费审计、人工服务、落地页、假门、演示视频和 concierge 交付。

## 缺失时需请求的输入（Inputs to request if missing）

> Problem:
> Target user:
> Likely buyer:
> Current workaround:
> Riskiest assumption:
> What the user can build or deliver manually:
> Existing network or channels:
> Founder advantage:
> Recent enabling change:
> Distribution route:

```markdown
问题：
目标用户：
可能的买家：
当前替代方案：
风险最高的假设：
用户能构建或人工交付什么：
现有网络或渠道：
创始人优势：
近期促成变化：
分销渠道：
```

## 工作流（Workflow）

> 1. Identify the riskiest assumption.
> 2. Choose the fastest credible test type.
> 3. Define the exact behaviour that would count as evidence.
> 4. Write non-leading interview questions if interviews are part of the test.
> 5. Define the target list and outreach angle.
> 6. Tie the test to why the problem is urgent or newly solvable now.
> 7. Set success, failure, and kill criteria before the test runs.
> 8. Keep the test timeboxed. Default to 48 hours to 2 weeks.
> 9. End with a clear evidence gate for whether v1 scoping is justified after the test.

1. 找出风险最高的假设。
2. 选择最快可信的测试类型。
3. 定义什么确切行为才算证据。
4. 如果测试包含访谈，写下非引导式访谈问题。
5. 定义目标名单和外联角度。
6. 把测试与问题为何紧迫或新近可解联系起来。
7. 在测试运行前设定成功、失败和终止标准。
8. 保持测试有时间盒。默认 48 小时到 2 周。
9. 以清晰的证据门槛收尾，说明测试后 v1 范围界定是否合理。

## 测试类型（Test types）

> Choose one or combine a small number:

选一种或少量组合：

- 客户访谈：了解工作流、成本、替代方案、紧迫性、预算和异议。
- 直接外联：测试狭窄的理想客户是否对痛陈述有回应。
- 落地页：测试人们是否理解并采取特定行动。
- 假门：测量对特定能力的点击或请求。
- 演示视频：测试承诺的工作流是否有说服力。
- 付费审计：在 SaaS 存在之前卖出人工诊断或审查。
- 人工服务：亲手为少数用户交付结果。
- Concierge / Wizard-of-Oz 原型：用人工履行给出产品式体验。
- 原型：只当行为无法用其他方式测试时构建。

## 非引导式访谈问题（Non-leading interview questions）

> Prefer questions about the past and current workflow:

优先问关于过去和当前工作流的问题：

> 1. Walk me through the last time this happened.
> 2. What triggered the issue?
> 3. Who was involved?
> 4. How long did it take?
> 5. What happened when it went wrong or took too long?
> 6. What tools or processes did you use?
> 7. Have you tried to fix this before?
> 8. Who owns this process?
> 9. Is there existing budget or spend around this?
> 10. What would make this urgent enough to change?

1. 带我走一遍这件事上次发生的过程。
2. 什么触发了它？
3. 涉及了谁？
4. 花了多长时间？
5. 当它出错或耗时过长时发生了什么？
6. 你用了什么工具或流程？
7. 你以前尝试过修复它吗？
8. 谁拥有这个流程？
9. 围绕这个是否有现有预算或支出？
10. 什么会让它紧迫到足以改变？

> Block weak questions such as:

屏蔽弱问题，例如：

- 你会用这个吗？
- 你会为这个付费吗？
- 你喜欢我的想法吗？
- 这个会有用吗？

## 外联设计（Outreach design）

> When designing outreach, include:

设计外联时，包含：

```markdown
首批 10–20 个目标：
在哪里找到他们：
信息角度：
具体请求：
他们为什么现在可能在乎：
跟进计划：
```

> Keep outreach focused on the pain, not the imagined product.

保持外联聚焦痛，而不是想象的产品。

## 伦理、隐私与敏感领域护栏（Ethics, privacy, and sensitive-domain guardrails）

> Do not design deceptive tests. A fake door can test demand, but it must not claim a product, credential, endorsement, price, or delivery date that is not real.

- 不要设计欺骗性测试。假门可以测试需求，但不得声称一个不真实的产品、资质、背书、价格或交付日期。
- 只收集回答验证问题所需的最少数据。避免不必要的人、健康、财务、法律、雇佣、儿童相关或类似敏感数据。
- 在录音、引用或分享可识别客户细节之前获得许可。
- 对付费审计、人工服务、试点和 concierge 测试，明确范围、人工参与、限制以及退款或取消条款。
- 对受监管或高风险领域，先做风险检查，并在外联、数据收集或付费测试之前建议领域/法律审查。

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
- 文件名带上阶段与日期，如 `startup-validation-test-YYYY-MM-DD.html`。
- 对话中保留简短摘要并附上生成的 HTML 文件链接。如果无法写文件，在围栏 `html` 代码块中提供完整 HTML。

## 输出格式（Output format）

> Preserve the same section order, evidence, scores or ratings when present, and recommendations as the Markdown output.

```markdown
## 风险最高的假设

...

## 推荐测试

测试类型：[访谈 / 直接外联 / 落地页 / 假门 / 演示视频 / 付费审计 / 人工服务 / concierge 原型]

为什么是这个测试：...

## 假设

人们会 [做具体行为]，因为 [痛/当前成本]。

为什么是现在：...

## 目标用户

- ...

## 测试设置

需要的素材：
- ...

时间盒：...

## 访谈问题

仅当推荐测试包含访谈时包含此节。

1. ...
2. ...
3. ...

## 测试素材或脚本

仅当推荐测试需要落地页文案、假门文案、演示视频大纲、审计方案、人工服务脚本或 concierge 工作流时包含此节。

...

## 外联角度

...

分销渠道：...

## 成功标准

通过，如果：
- ...

## 终止或重新思考标准

终止/重新思考，如果：
- ...

## 要记录什么

- 原话引用
- 当前替代方案
- 频率
- 成本
- 买家/预算信号
- 行为承诺
- why-now 信号
- 异议
- 跟进承诺

## 证据包更新

阶段：验证测试已设计
问题陈述：...
目标用户：...
买家 / 预算负责人：...
当前替代方案：...
创始人优势：...
近期促成变化：...
分销渠道：...
扩展路径：...
待收集证据：...
最弱假设：...
决策门槛：[可执行测试 / 需要更窄的测试 / 搁置]
V1 门槛：在测试产出上述成功标准之前，不要界定构建范围。
下一步：...
```

## 强信号（Strong signals）

> Repeated pain across 5+ conversations.

- 5 次以上对话中反复出现同一痛。
- 清晰的预算负责人。
- 现有支出或难看的工作流。
- 买家问何时能试用。
- 有人接受付费审计、付费试点或人工服务。
- 用户能说出并触达接下来 10 个潜在客户。

## 弱信号（Weak signals）

> People say “that sounds useful” but will not take a next step.

- 人们说「听起来有用」但不采取下一步。
- 痛是真的但罕见。
- 用户不是买家，也无法引荐买家。
- 没人试过手工解决它。
- 测试只证明了好奇心，而不是意图。

## 陷阱（Pitfalls）

> Do not design tests that require a full build unless no cheaper test can answer the risk.

- 除非没有更便宜的测试能回答风险，否则不要设计需要完整构建的测试。
- 不要索要恭维。
- 不要把朋友客气当成验证。
- 在行为信号可得时，不要用虚荣指标。
- 没有明确通过/失败标准不要继续。

## 来源（Source）

由 `forjd/startup-ideation-skills`（MIT）汉化；英文原版：`skills/startup-validation-test-designer/SKILL.md`。
