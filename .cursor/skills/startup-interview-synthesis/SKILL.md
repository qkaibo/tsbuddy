---
name: startup-interview-synthesis
description: 将创业客户访谈笔记、外联回复、验证通话和测试结果综合为证据、矛盾、信号强度和推进/搁置/放弃建议，在 v1 范围界定之前使用，可选择生成格式化的单文件 HTML 产物。（英文：Synthesize startup customer interview notes, outreach replies, validation calls, and test results into evidence, contradictions, signal strength, and a proceed/park/kill recommendation before v1 scoping）
license: MIT
metadata:
  display_name: Startup Interview Synthesis（创业访谈综合）
  hermes:
    tags: [startup, interviews, synthesis, validation, customer-discovery, evidence]
    category: business
    requires_toolsets: []
---

# Startup Interview Synthesis（创业访谈综合）

> 英文对照：Synthesize startup customer interview notes, outreach replies, validation calls, and test results into evidence, contradictions, signal strength, and a proceed/park/kill recommendation before v1 scoping.

## 何时使用（When to use）

> Use after interviews, outreach replies, paid-audit conversations, smoke-test responses, or validation-test notes have been collected, and before deciding whether to scope a v1.

在访谈、外联回复、付费审计对话、冒烟测试回应或验证测试笔记被收集之后，在决定是否界定 v1 范围之前使用。

> This skill turns messy qualitative evidence into a decision. It should not convert polite interest into validation.

这个技能把杂乱的定性证据变成一个决策。它不应该把礼貌的兴趣变成验证。

## 核心规则（Core rule）

> Separate observed behaviour from opinion, compliments, guesses, and founder interpretation. Treat contradictions as useful evidence, not noise to smooth away.

把观察到的行为与观点、恭维、猜测和创始人的解读分开。把矛盾当作有用的证据，而不是要抹平的噪音。

## 缺失时需请求的输入（Inputs to request if missing）

> Ask only for the missing inputs needed to make the synthesis credible:

只问让综合变得可信所需的缺失输入：

```markdown
问题陈述：
目标用户：
验证目标：
访谈笔记或外联回复：
测试设置：
成功 / 终止标准：
到目前为止的证据包：
```

> If the user has raw notes, synthesize from them. If they only have a summary, mark confidence lower and ask for exact quotes, commitments, and objections.

如果用户有原始笔记，基于它们综合。如果他们只有摘要，降低置信度，并索要原话、承诺和异议。

## 工作流（Workflow）

> 1. Normalize the notes by respondent, role, segment, source, and date if available.
> 2. Extract evidence as short claims tied to exact quotes or observed behaviour.
> 3. Classify each signal as `Strong`, `Mixed`, `Weak`, or `Noise`.
> 4. Separate problem reality, buyer/budget, urgency, workaround, reachability, willingness-to-pay, why-now, and behavioural commitment.
> 5. Look for contradictions between respondents, segments, and stated intent versus behaviour.
> 6. Identify the strongest evidence for and against the idea.
> 7. Decide whether the validation criteria were met, missed, or remain inconclusive.
> 8. Update the evidence packet with a proceed, narrow, retest, park, or kill gate.

1. 按受访者、角色、细分、来源和日期（如可用）对笔记归一化。
2. 把证据提取为绑定到原话或观察到的行为的简短主张。
3. 把每个信号分类为 `强`、`混合`、`弱` 或 `噪音`。
4. 分开处理：问题真实性、买家/预算、紧迫性、替代方案、可触达性、付费意愿、why-now 和行为承诺。
5. 寻找受访者之间、细分之间，以及陈述意图与行为之间的矛盾。
6. 找出支持和反对这个想法的最强证据。
7. 判断验证标准是达到、未达到，还是仍不确定。
8. 用推进、收窄、重测、搁置或放弃的门槛更新证据包。

## 证据质量量表（Evidence quality rubric）

> Strong signals: A respondent describes a recent real instance with cost, workaround, and consequences.

强信号：

- 受访者描述了一个近期的真实实例，带成本、替代方案和后果。
- 买家或预算负责人已被识别且可触达。
- 有人同意一个具体下一步：引荐、付费审计、试点、意向书、试用、数据共享或日历跟进。
- 同一个痛在几个相似用户之间未被提示地出现。
- 受访者已经在替代方案上花费时间、金钱、政治资本或风险预算。

> Weak signals: "That sounds useful" without a next step.

弱信号：

- 「听起来有用」但没有下一步。
- 假设性的付费意愿。
- 朋友或友善用户客气。
- 一个问题真实但罕见、低成本或无人拥有。
- 来自无法影响采用或支出用户的兴趣。

> Mixed signals: Pain is real, but the buyer is different from the user.

混合信号：

- 痛是真的，但买家与用户不同。
- 紧迫性在各细分之间差异巨大。
- 现有工具为成熟团队解决了问题，但对小团队不行。
- 用户想要结果，但抗拒工作流、数据共享或信任负担。

## 偏见检查（Bias checks）

> Do not average away a strong negative signal from the actual buyer.

- 不要把反复的创始人解释当作客户证据。
- 不要把来自真实买家的强负面信号平均化掉。
- 不要把一个热情的离群值当作市场证明。
- 不要忽略那些控制预算、风险、合规、IT、采购或采用的非用户。
- 不要把隐私、安全、法律或监管担忧变成普通产品异议。

## 可选的 HTML 产物（Optional HTML artifact）

> Default to the Markdown chat output below. If the user asks for an artifact, report, visual summary, printable version, or single-file HTML file, also create a standalone `.html` file when filesystem access is available.

默认在对话中输出 Markdown。如果用户要求产物、报告、可视化摘要、打印版或单文件 HTML 文件，且在文件系统可用时，同时生成一个独立的 `.html` 文件。

> For the HTML artifact: use one self-contained file with inline CSS only; do not depend on external assets, fonts, scripts, CDNs, or network access.

HTML 产物的要求：

- 使用单个自包含文件，仅内联 CSS；不依赖外部资源、字体、脚本、CDN 或网络访问。
- 与 Markdown 输出保持相同的节顺序、证据、评分或评级与建议；不为视觉美化添加新论断。
- 设计便于扫读：标题、阶段、决策/状态徽章（如适用）、关键评分或评级、表格、风险/未知/下一步的提示框，以及适合打印的布局。
- 对用户输入做 HTML 转义，不执行或嵌入用户提供的 HTML 或脚本。
- 在页脚用小型文字注明技能名与生成日期。
- 文件名带上阶段与日期，如 `startup-interview-synthesis-YYYY-MM-DD.html`。
- 对话中保留简短摘要并附上生成的 HTML 文件链接。如果无法写文件，在围栏 `html` 代码块中提供完整 HTML。

## 输出格式（Output format）

> Preserve the same section order, evidence, scores or ratings when present, and recommendations as the Markdown output.

```markdown
## 验证综合

结论：[推进到 v1 范围界定 / 收窄重测 / 继续更多验证 / 搁置 / 放弃]

置信度：[高 / 中 / 低]

因为：...

## 证据摘要

强证据：
- ...

混合证据：
- ...

弱或噪音证据：
- ...

矛盾：
- ...

## 按假设的信号

问题真实性：[强 / 混合 / 弱 / 未知]
买家 / 预算：[强 / 混合 / 弱 / 未知]
紧迫性：[强 / 混合 / 弱 / 未知]
当前替代方案：[强 / 混合 / 弱 / 未知]
可触达性：[强 / 混合 / 弱 / 未知]
付费意愿：[强 / 混合 / 弱 / 未知]
为什么是现在：[强 / 混合 / 弱 / 未知]
创始人优势：[强 / 混合 / 弱 / 未知]
扩展路径：[强 / 混合 / 弱 / 未知]
行为承诺：[强 / 混合 / 弱 / 未知]
信任 / 合规风险：[低 / 中 / 高 / 未知]

## 证据表

| 受访者 / 来源 | 细分 | 原话或行为 | 信号 | 支持 | 担忧 |
| --- | --- | --- | --- | --- | --- |
| ... | ... | ... | ... | ... | ... |

## 跟进问题

1. ...
2. ...
3. ...

## 决策

建议：[推进 / 收窄 / 重测 / 搁置 / 放弃]

下一步：...

## 证据包更新

阶段：访谈综合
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
决策门槛：[可进入 v1 范围界定 / 收窄重测 / 继续更多验证 / 搁置 / 放弃]
下一步：...
```

## 陷阱（Pitfalls）

> Do not recommend v1 scoping unless behaviour and commitments justify it.

- 不要只总结正面评论。
- 不要编造样本量、受访者角色、定价或紧迫性。
- 不要在最强的异议外面埋一层长列表。
- 除非行为和承诺支持，否则不要建议 v1 范围界定。
- 不要把敏感数据或受监管领域的问题当作普通探索笔记。

## 来源（Source）

由 `forjd/startup-ideation-skills`（MIT）汉化；英文原版：`skills/startup-interview-synthesis/SKILL.md`。
