---
name: startup-problem-ledger
description: 在提出产品之前，捕捉原始的创业痛点并把它们锐化成可测试的问题陈述，可选择生成格式化的单文件 HTML 产物。（英文：Capture raw startup pains and sharpen them into testable problem statements before proposing products）
license: MIT
metadata:
  display_name: Startup Problem Ledger（创业问题台账）
  hermes:
    tags: [startup, ideation, problem-discovery, customer-discovery, validation]
    category: business
    requires_toolsets: []
---

# Startup Problem Ledger（创业问题台账）

> 英文对照：Capture raw startup pains and sharpen them into testable problem statements before proposing products.

## 何时使用（When to use）

> Use when the user notices an annoyance, repeated manual task, customer complaint, internal workflow issue, market inefficiency, product idea, or asks whether something could be a business.

当用户注意到一个恼人之处、反复的手工任务、客户投诉、内部工作流问题、市场低效、产品想法，或询问某件事是否可能成为一个生意时使用。

> Do not start by designing the product. First log the observation, sharpen the problem, and check whether it is startup-shaped.

不要从设计产品开始。先记录观察，锐化问题，再检查它是否具备创业形状。

## 核心规则（Core rule）

> Keep the user anchored on the pain, the person feeling it, the moment it happens, the workaround, and the cost. Avoid turning every frustration into a SaaS idea by default.

让用户始终锚定在：痛、感受它的人、它发生的时刻、替代方案、以及代价。默认不要把所有挫败都变成 SaaS 想法。

## 工作流（Workflow）

> 1. Capture the raw observation in the user's words.
> 2. Fill the problem ledger using only known information.
> 3. Mark unknowns as `Unknown`, not guessed facts.
> 4. Sharpen the vague pain into one or more specific problem statements.
> 5. Screen for whether the problem is painful, specific, timely, underserved, founder-fit, and expandable.
> 6. Ask only the highest-value missing questions first. Prefer 3–5 questions, not a giant form.
> 7. Decide whether the entry is `Startup-shaped`, `Unclear`, or `Probably not`.
> 8. Suggest the next validation step, not a product roadmap.
> 9. Produce or update the shared evidence packet so later skills inherit the same facts, unknowns, and decision gate.

1. 用用户的原话捕捉原始观察。
2. 只用已知信息填写问题台账。
3. 把未知项标记为 `Unknown`（未知），而不是猜测事实。
4. 把模糊的痛锐化成一个或多个具体的问题陈述。
5. 检查问题是否具备痛点 / 具体 / 及时 / 未充分服务 / 创始人契合 / 可扩展。
6. 只优先问最有价值的缺失问题。偏好 3–5 个问题，而不是一张巨长的表单。
7. 判断该条目是 `具备创业形状`、`不明确` 还是 `大概不是`。
8. 建议下一个验证步骤，而不是产品路线图。
9. 产出或更新共享证据包，让后续技能继承相同的事实、未知项和决策门槛。

## 问题台账（Problem ledger）

> Use this format:

使用这个格式：

```markdown
原始观察：
背景：
谁经历了它：
在哪里/何时发生：
问题：
用户/画像：
他们想完成的活儿（job）：
障碍：
当前替代方案：
不作为的代价：
频率：
情绪强度：
潜在买家：
现有工具/替代品：
为什么是现在：
创始人优势：
分销渠道：
扩展路径：
能否触达 10 个用户：
能否在 2–4 周内构建 v1：
具备创业形状：是/否/不明确
下一个验证步骤：
```

## 机会筛选（Opportunity screen）

> Painful: expensive, frequent, embarrassing, risky, or intensely annoying.
> Specific: exact customer and exact situation are nameable.
> Timely: a recent change makes solving it newly possible or urgent.
> Underserved: alternatives are absent, bloated, expensive, slow, or misaligned.
> Founder-fit: the founder has relevant skill, access, credibility, or obsession.
> Expandable: the first niche can grow into adjacent workflows, budgets, or markets.

在称之为具备创业形状之前，检查这些属性：

```markdown
痛点：昂贵、频繁、令人难堪、有风险，或令人极度厌烦。
具体：能叫得出确切客户与确切情境。
及时：近期变化使其变得新近可解或紧迫。
未充分服务：替代品缺失、臃肿、昂贵、缓慢或错位。
创始人契合：创始人具备相关技能、入场渠道、信誉或痴迷。
可扩展：第一个利基能扩展进相邻工作流、预算或市场。
```

> If more than two properties are `Unknown`, keep the entry as `Unclear` and ask the smallest set of questions needed to improve the screen.

如果有超过两个属性是 `Unknown`，把条目保留为 `不明确`，并问能改善筛选的最小子问题集。

## 痛点锐化（Pain sharpener）

> After capturing the ledger, produce a sharper version using this shape:

捕捉台账后，用这个形状产出更锐利的版本：

```text
对于 [具体用户]，
他需要 [活儿]，
但因为 [障碍] 而挣扎，
目前使用 [替代方案]，
代价是 [时间/金钱/风险/收入/压力/合规影响]。
```

> If the problem is still vague, split it into candidate problem statements instead of forcing one.

如果问题仍然模糊，把它拆成候选问题陈述，而不是强行塞成一个。

## 问题提示（Question prompts）

> Use plain, direct questions such as:

使用直白、直接的问题，例如：

- 到底谁有这个问题？如果可能，要比「行业」更窄。
- 问题出现时他们在做什么？
- 上一次真实发生是触发了什么？
- 他们今天用什么替代？
- 替代方案是被痛恨、昂贵、有风险，还是仅仅不整洁？
- 不作为的成本是多少：时间、金钱、风险、收入损失、压力或合规暴露？
- 每人、每团队或每企业多久发生一次？
- 谁有预算或权限为修复付费？
- 哪些工具、代理、表格、脚本或内部流程已经与之竞争？
- 为什么现在比两年前更紧迫？
- 什么创始人优势让这个问题更容易被发现、理解、触达或解决？
- 如果第一个利基成功，它能扩展进哪些相邻工作流、买家或预算？
- 你能否在未来两周现实地找到 10 个有这个问题的人交谈？
- 一个 v1 能否在不构建平台的情况下在 2–4 周内证明价值？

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
- 文件名带上阶段与日期，如 `startup-problem-ledger-YYYY-MM-DD.html`。
- 对话中保留简短摘要并附上生成的 HTML 文件链接。如果无法写文件，在围栏 `html` 代码块中提供完整 HTML。

## 输出格式（Output format）

> Preserve the same section order, evidence, scores or ratings when present, and recommendations as the Markdown output.

```markdown
## 问题台账条目

原始观察：...
背景：...
谁经历了它：...
在哪里/何时发生：...
问题：...
用户/画像：...
他们想完成的活儿：...
障碍：...
当前替代方案：...
不作为的代价：...
频率：...
情绪强度：...
潜在买家：...
现有工具/替代品：...
为什么是现在：...
创始人优势：...
分销渠道：...
扩展路径：...
能否触达 10 个用户：...
能否在 2–4 周内构建 v1：...
具备创业形状：是/否/不明确
下一个验证步骤：...

## 更锐化的问题陈述

对于 ...，他需要 ...，但因为 ... 而挣扎，目前使用 ...，代价是 ...

## 最大的未知项

1. ...
2. ...
3. ...

## 下一个问题

1. ...
2. ...
3. ...

## 证据包

阶段：问题台账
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
决策门槛：[可进入拷问 / 需更多问题细节 / 搁置]
下一步：...
```

## 质量线（Quality bar）

> A ledger entry is good enough to grill when:

一条台账条目在以下条件下才足以进入拷问：

- 用户细分足够具体，能找出真实的人。
- 触发情境是具体的。
- 当前替代方案已知或明确未知。
- 代价合理且可测试。
- 有可信的买家，或买家尚未知晓的明确原因。
- 创始人优势、时机和可触达性已知或明确未知。
- 下一个验证步骤能在完整构建之前进行。

## 陷阱（Pitfalls）

> Do not invent market size, pricing, or customer behaviour.

- 不要编造市场规模、定价或客户行为。
- 不要在问题清楚之前夸想法好。
- 不要为打磨精美的 Pitch 而优化。为可证伪而优化。
- 不要每次都问所有问题。只问会改变下一个决策的问题。
- 在触达、买家、紧迫性和付费意愿合理之前，不要把整洁的工作流改进当成创业。

## 来源（Source）

由 `forjd/startup-ideation-skills`（MIT）汉化；英文原版：`skills/startup-problem-ledger/SKILL.md`。
