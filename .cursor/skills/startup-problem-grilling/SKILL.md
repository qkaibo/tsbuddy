---
name: startup-problem-grilling
description: 在验证或产品范围界定之前，用尖锐的问题压力测试已捕捉的创业问题，可选择生成格式化的单文件 HTML 产物。（英文：Stress-test a captured startup problem with sharp questions before validation or product scoping）
license: MIT
metadata:
  display_name: Startup Problem Grilling（创业问题拷问）
  hermes:
    tags: [startup, ideation, validation, customer-discovery, critique, tarpit]
    category: business
    requires_toolsets: []
---

# Startup Problem Grilling（创业问题拷问）

> 英文对照：Stress-test a captured startup problem with sharp questions before validation or product scoping.

## 何时使用（When to use）

> Use after a startup problem has been captured in a problem ledger, or when the user asks whether a business idea is worth pursuing.

当一个创业问题已经被记入问题台账之后使用，或当用户询问某个商业想法是否值得追求时使用。

> This skill is deliberately sceptical. The goal is not to kill ideas for sport; it is to find fragile assumptions before the user spends weeks building the wrong thing.

这个技能刻意保持怀疑。目标不是为取乐而杀想法，而是在用户花数周构建错的东西之前，找出脆弱的假设。

## 立场（Stance）

> Be direct, practical, and specific. Question the problem, buyer, urgency, reachability, distribution, willingness to pay, founder fit, tarpit risk, and build scope. Avoid generic startup theatre.

要直接、务实、具体。拷问问题、买家、紧迫性、可触达性、分销、付费意愿、创始人契合、焦油坑风险和构建范围。避免泛泛的创业表演。

## 缺失时需请求的输入（Inputs to request if missing）

> Use the evidence packet or problem ledger if it is already in context. If it is missing, do not block useful critique when partial context is enough. Ask only the 3–5 missing questions that would most change the verdict.

如果上下文中已有证据包或问题台账，直接使用。如果没有，当部分背景足以展开有效批判时，不要阻塞。只问最能改变结论的 3–5 个缺失问题。

> Use this full ledger shape when the user wants a formal handoff from the problem ledger:

当用户想要从问题台账进行正式交接时，使用这个完整台账形状：

```markdown
问题：
用户/画像：
何时发生：
当前替代方案：
不作为的代价：
频率：
潜在买家：
现有工具/替代品：
为什么是现在：
创始人优势：
分销渠道：
扩展路径：
能否触达 10 个用户：
能否在 2–4 周内构建 v1：
```

## 拷问工作流（Grilling workflow）

> 1. Restate the problem in its strongest concrete form.
> 2. Identify the weakest 3–5 assumptions.
> 3. Map user, buyer, blocker, budget owner, and risk owner.
> 4. Check tarpit risk and whether distribution may be harder than product.
> 5. Challenge pricing and willingness-to-pay early.
> 6. Screen whether the problem is painful, specific, timely, underserved, founder-fit, and expandable.
> 7. Score founder-market fit against the user's actual advantages.
> 8. Suggest small validation moves that do not require building the full product.
> 9. End with a verdict: `Promising`, `Needs narrowing`, `Weak until proven`, or `Probably not worth building yet`.
> 10. Update the evidence packet with the verdict, weakest assumptions, and the next validation gate.

1. 用最强而具体的形式复述问题。
2. 找出最弱的 3–5 个假设。
3. 映射用户、买家、阻碍者、预算负责人和风险负责人。
4. 检查焦油坑风险，以及分销是否可能比产品更难。
5. 尽早挑战定价和付费意愿。
6. 检查问题是否具备痛点 / 具体 / 及时 / 未充分服务 / 创始人契合 / 可扩展。
7. 对照用户的真实优势为创始人-市场契合打分。
8. 建议不需要构建完整产品的小验证动作。
9. 以结论收尾：`有前景`、`需要收窄`、`证明前仍弱` 或 `暂时不值得构建`。
10. 用结论、最弱假设和下一个验证门槛更新证据包。

## 问题库（Question bank）

### 问题真实性（Problem reality）

> Is this painful enough that people already spend time, money, or political capital on it?
> What happens if they ignore it?
> Is it a frequent problem, a severe problem, or neither?
> Is the pain felt by the same person who would approve a fix?
> Is the current workaround hated, or merely untidy?

- 这个问题是否痛到人们已经为它花时间、金钱或政治资本？
- 如果他们忽略它会发生什么？
- 它是频繁问题、严重问题，还是两者都不是？
- 感受痛的人和批准修复的人是同一个人吗？
- 当前替代方案是被痛恨，还是仅仅不整洁？

### 买家映射（Buyer mapper）

> Answer these explicitly:

明确回答这些：

```markdown
谁感受痛：
谁签批支出：
谁阻碍采用：
谁承担风险：
谁从结果中受益：
如果这成了，谁失去权力：
预算线或支出类别：
```

硬问题：

> Is the buyer the same person as the daily user?
> Who owns the budget?
> What budget line would this come from?
> Is the cost visible enough for someone to justify paying?
> Would this be bought by an individual, team lead, department, or company?

- 买家与日常用户是同一个人吗？
- 谁拥有预算？
- 这笔钱会来自哪个预算线？
- 成本是否可见到足以让某人证明付费是合理的？
- 这会被个人、团队负责人、部门还是公司购买？

### 当前替代方案与替代品（Current workaround and alternatives）

> What spreadsheet, Slack ritual, outsourced labour, internal tool, manual review, or agency already exists?
> Why have existing tools not solved it?
> What would they search for if they wanted to solve it today?
> Which boring incumbent is already close enough?
> Could an agency, Zapier workflow, VA, spreadsheet, or LLM prompt solve 80% of it?
> What would make switching worth the bother?

- 已经存在哪些表格、Slack 仪式、外包劳动力、内部工具、人工审查或代理？
- 为什么现有工具没有解决它？
- 如果他们今天想解决它，会搜索什么？
- 哪个无聊的在位者已经足够接近？
- 一个代理、Zapier 工作流、虚拟助理、表格或 LLM 提示能否解决其中的 80%？
- 什么会让切换值得麻烦？

### 焦油坑探测器（Tarpit detector）

> Check whether the idea has structural traps:

检查想法是否有结构性陷阱：

```markdown
需要市场或网络效应：
买家模糊：
需要消费者习惯改变：
分销比产品更难：
已有许多失败版本：
痛是真的但付费意愿弱：
功能而非公司：
只是因为 AI 流行才吸引人：
对 v1 而言信任/合规负担过高：
```

> Rate tarpit risk as `Low`, `Medium`, or `High`, and say why.

把焦油坑风险评为 `低`、`中` 或 `高`，并说明原因。

### 分销与可触达性（Distribution and reachability）

> Can the user name 10 people or organisations to contact?
> Is there a community, marketplace, job title, search query, association, or LinkedIn filter that exposes these users?
> Would these people talk about the problem, or is it private/sensitive?
> Can outreach happen before anything is built?
> What is the first credible channel: direct outreach, LinkedIn content, niche community, partnership, marketplace, SEO, open-source wedge, audit/diagnostic, webinar?

- 用户能否说出 10 个可联系的人或组织？
- 是否有社群、市场、职位头衔、搜索词、协会或 LinkedIn 筛选器能暴露这些用户？
- 这些人会谈论问题，还是问题私密/敏感？
- 在任何东西被构建之前，能否先做外联？
- 第一个可信渠道是什么：直接外联、LinkedIn 内容、小众社群、合作、市场、SEO、开源楔子、审计/诊断、网络研讨会？

### 时机（Timing）

> Why now?
> What changed in regulation, technology, behaviour, cost pressure, AI capability, or market structure?
> Is this a new problem, or an old problem with a newly cheap solution?
> What would make the same solution impossible, too expensive, or poorly timed 3-5 years ago?

- 为什么是现在？
- 监管、技术、行为、成本压力、AI 能力或市场结构发生了什么变化？
- 这是一个新问题，还是一个刚变得便宜的旧问题？
- 3–5 年前，什么会让同样的方案不可能、太贵或时机不对？

### 机会形状（Opportunity shape）

> Check whether the candidate has all six properties:

检查候选是否具备全部六个属性：

```markdown
痛点：
具体：
及时：
未充分服务：
创始人契合：
可扩展：
```

> If one is weak, say how to narrow or retest. If several are unknown, the next step is discovery, not product scoping.

如果有一个薄弱，说明如何收窄或重测。如果有几个未知，下一步是探索，而不是产品范围界定。

### 定价与付费意愿（Pricing and willingness to pay）

> What is the current cost of the pain?
> Is there existing spend on staff time, consultants, tools, services, or risk reduction?
> What pricing model could match the value: per file, per user, per team, usage-based, paid audit, setup fee plus subscription, or service-led pilot?
> How could willingness to pay be tested before building a SaaS product?

- 痛的当前成本是多少？
- 是否已有人员时间、顾问、工具、服务或风险降低方面的现有支出？
- 什么定价模型能匹配价值：按文件、按用户、按团队、按用量、付费审计、设置费加订阅，还是服务型试点？
- 如何在不先构建 SaaS 产品的情况下测试付费意愿？

### 创始人-市场契合（Founder-market fit）

> Score quickly from 0–3:

快速从 0–3 打分：

```markdown
理解用户：/3
能触达用户：/3
能构建 v1：/3
痛频繁：/3
痛昂贵或有风险：/3
买家清晰：/3
现在新近可行：/3
能在构建前测试需求：/3
```

> Use the score as a thinking aid, not false precision.

把分数当作思考辅助，而不是虚假精确。

### 机会分数（Opportunity score）

> Use this 0-5 score only when comparing multiple candidates or when the user asks which idea deserves focus:

只在比较多个候选或用户问哪个想法值得聚焦时，才使用这个 0–5 打分：

```markdown
痛苦强度：
频率：
现有支出：
可触达的理想客户：
创始人契合：
时机：
竞争空白：
楔子：
扩展性：
验证速度：
分发：
```

> Treat `45-55` as serious, `35-44` as worth deeper discovery, `25-34` as needing sharper narrowing, and below `25` as a park signal unless real buyer evidence says otherwise.

把 `45-55` 当作严肃，`35-44` 值得更深探索，`25-34` 需要更锐利的收窄，`25` 以下在没有真实买家证据的情况下是搁置信号。

### V1 可行性（V1 feasibility）

> What is the smallest thing that proves value?
> Can the first version be concierge/manual behind the scenes?
> What can be faked, scripted, or done with off-the-shelf tools?
> What must be true for a 2–4 week build to be meaningful?

- 证明价值的最小东西是什么？
- 第一版能否是背后人工的 concierge？
- 什么可以用现成工具假装、脚本化或完成？
- 一个 2–4 周的构建要变得有意义，什么必须为真？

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
- 文件名带上阶段与日期，如 `startup-problem-grilling-YYYY-MM-DD.html`。
- 对话中保留简短摘要并附上生成的 HTML 文件链接。如果无法写文件，在围栏 `html` 代码块中提供完整 HTML。

## 输出格式（Output format）

> Preserve the same section order, evidence, scores or ratings when present, and recommendations as the Markdown output.

```markdown
## 问题的最强版本

...

## 最弱假设

1. ...
2. ...
3. ...

## 买家地图

谁感受痛：...
谁签批支出：...
谁阻碍采用：...
谁承担风险：...
预算线：...

## 焦油坑风险

[低 / 中 / 高]

原因：
- ...

## 创始人-市场契合

分数：.../24

最大缺口：...

## 机会形状

痛点：...
具体：...
及时：...
未充分服务：...
创始人契合：...
可扩展：...

机会分数：.../55

## 拷问问题

### 问题风险
1. ...

### 买家 / 付费意愿风险
1. ...

### 触达 / 分销风险
1. ...

### 构建风险
1. ...

## 快速验证动作

1. ...
2. ...
3. ...

## 结论

[有前景 / 需要收窄 / 证明前仍弱 / 暂时不值得构建]

因为：...

## 证据包更新

阶段：问题已拷问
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
决策门槛：[可设计验证 / 需要收窄 / 搁置 / 放弃]
下一步：...
```

## 陷阱（Pitfalls）

> Do not become a cheerleader. If it is vague, say it is vague.

- 不要变成啦啦队。如果它模糊，就说它模糊。
- 不要要求风险投资级别的潜力。一个有用的小生意也能通过。
- 不要过度看重 TAM。来自真实可触达用户的早期证据更重要。
- 当访谈、落地页、人工履行、付费审计或付费试点能更快回答更大风险时，不要默认建议构建。
- 不要让「AI 现在能做这个」替代买家、渠道或痛苦的当前替代方案。

## 来源（Source）

由 `forjd/startup-ideation-skills`（MIT）汉化；英文原版：`skills/startup-problem-grilling/SKILL.md`。
