---
name: startup-problem-inventory
description: 从创始人的不公平优势、领域观察、工作流、客户投诉和近期促成变化中生成原始创业问题候选清单，在正式记录或验证任何单一想法之前使用，可选择生成格式化的单文件 HTML 产物。（英文：Generate a raw inventory of startup problem candidates from founder unfair access, domain observations, workflows, complaints, and recent enabling changes）
license: MIT
metadata:
  display_name: Startup Problem Inventory（创业问题清单）
  hermes:
    tags: [startup, ideation, problem-discovery, opportunity-discovery, founder-fit]
    category: business
    requires_toolsets: []
---

# Startup Problem Inventory（创业问题清单）

> 英文对照：Generate a raw inventory of startup problem candidates from founder unfair access, domain observations, workflows, complaints, and recent enabling changes before logging or validating any one idea.

## 何时使用（When to use）

> Use when the user asks for startup ideas, wants to run an ideation sprint, has several domains to explore, or needs to turn founder experience into a list of problem candidates.

当用户寻求创业想法、想进行一次想法发散冲刺、有多个领域要探索，或需要把创始人的经验转成一串候选问题清单时使用。

> Do not produce a list of polished product ideas by default. First identify arenas where the founder has access, then collect raw problems and choose candidates worth putting into `startup-problem-ledger`.

默认不要产出一串打磨好的产品想法。先识别创始人拥有「入场权」的领域，再收集原始问题，挑选值得写入 `startup-problem-ledger` 的候选。

## 核心规则（Core rule）

> Treat a strong startup idea as a painful problem noticed from an unfair vantage point, made newly solvable by a change in technology, regulation, behaviour, cost, or distribution.

把强创业想法视为：从一个不公平的观察位置上注意到的痛点问题，因为技术、监管、行为、成本或分发方式的变化而变得可解。

> Strong candidate = painful problem + specific customer + founder insight + recent enabling change + cheap validation path + expansion option

```text
强候选 = 痛点问题 + 具体客户 + 创始人洞察 + 近期促成变化 + 便宜的验证路径 + 扩展选项
```

## 缺失时需请求的输入（Inputs to request if missing）

> Ask only the 3-5 questions that most affect the inventory:

只问最影响清单产出的 3–5 个问题：

```markdown
创始人背景：
工作过的领域：
能触达的社群或客户群：
亲身经历过的工具、工作流或行业：
注意到的近期技术、监管或市场变化：
构建或人工交付首个方案的能力：
```

> If the user provides little context, still produce an inventory from stated experience and mark assumptions as `Unknown`.

如果用户提供的背景很少，仍要根据其所述经验产出清单，并把假设标记为 `Unknown`（未知）。

## 工作流（Workflow）

> 1. Identify 3-5 idea arenas where the founder has unfair access.
> 2. For each arena, list concrete workflows, recurring manual work, hated tools, compliance burdens, messy handoffs, spreadsheets, support complaints, or expensive services.
> 3. Capture raw problem candidates without designing products.
> 4. Screen each candidate for whether it is painful, specific, timely, underserved, founder-fit, and expandable.
> 5. Prefer boring, specific, reachable problems over broad market narratives.
> 6. Pick the best 3-5 candidates for `startup-problem-ledger`.
> 7. Create an evidence packet seed for the top candidate.

1. 识别 3–5 个创始人拥有不公平入场权的想法领域。
2. 为每个领域列出具体工作流、反复的手工劳动、遭人痛恨的工具、合规负担、混乱的交接、表格、客服投诉或昂贵服务。
3. 收集原始问题候选，不做产品设计。
4. 用「痛点 / 具体 / 及时 / 未充分服务 / 创始人契合 / 可扩展」逐一筛选候选。
5. 偏好枯燥、具体、可触达的问题，胜过宽泛的市场叙事。
6. 挑选最好的 3–5 个候选写入 `startup-problem-ledger`。
7. 为头号候选建立证据包种子。

## 机会属性（Opportunity properties）

> Painful: expensive, frequent, embarrassing, risky, or intensely annoying.
> Specific: exact customer and exact situation are nameable.
> Timely: a recent change makes solving it newly possible or urgent.
> Underserved: alternatives are absent, bloated, expensive, slow, or misaligned.
> Founder-fit: the founder has relevant skill, access, credibility, or obsession.
> Expandable: the first niche can grow into adjacent workflows, budgets, or markets.

```markdown
痛点：昂贵、频繁、令人难堪、有风险，或令人极度厌烦。
具体：能叫得出确切客户与确切情境。
及时：近期变化使其变得新近可解或紧迫。
未充分服务：替代品缺失、臃肿、昂贵、缓慢或错位。
创始人契合：创始人具备相关技能、入场渠道、信誉或痴迷。
可扩展：第一个利基能扩展进相邻工作流、预算或市场。
```

## 问题来源（Problem sources）

> Mine from sources the user can realistically access:

从用户现实中能触达的来源挖掘：

- 自己的工作挫败与反复手工任务。
- 客户或顾客投诉。
- 支持论坛、GitHub issues、评价、Slack、Discord、Reddit 和小众社群。
- 揭示反复手工劳动的招聘启事。
- 昂贵的顾问、代理、审计和专业服务。
- 表格、邮件线程、PDF、门户、WhatsApp 和 Slack 仪式。
- 合规清单和报告负担。
- 新的 API、AI 能力、规则、平台迁移、成本曲线或买家行为变化。

> If browsing is available and the user explicitly asks for external research, collect raw signals from source material and communities before suggesting product concepts.

如果具备浏览能力且用户明确要求外部调研，先在源材料和社群中收集原始信号，再提出产品概念。

## 清单格式（Inventory format）

> For each candidate, capture:

为每个候选记录：

```markdown
问题候选：
领域：
客户：
情境：
当前替代方案：
可能的成本：
频率：
预算负责人：
创始人优势：
近期促成变化：
未被充分服务的替代品：
扩展路径：
可触达性：
最快的验证动作：
未知项：
```

## 快速评分（Fast score）

> When comparing many candidates, score each 0-5:

比较多个候选时，每项按 0–5 打分：

```markdown
痛苦强度：
频率：
现有支出：
可触达的理想客户：
创始人契合：
时机：
竞争空白：
窄楔子：
扩展性：
验证速度：
分发：
```

> `45-55`: serious candidate. / `35-44`: worth ledger and customer discovery. / `25-34`: needs a sharper customer, wedge, or why-now. / `Below 25`: park unless stronger evidence appears.

谨慎解读分数：

- `45-55`：严肃候选。
- `35-44`：值得写入台账并做客户探索。
- `25-34`：需要更锐利的客户、楔子或 why-now。
- `25 以下`：除非出现更强证据，否则搁置。

> Do not let scoring override concrete evidence from real buyers.

不要让打分凌驾于真实买家的具体证据之上。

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
- 文件名带上阶段与日期，如 `startup-problem-inventory-YYYY-MM-DD.html`。
- 对话中保留简短摘要并附上生成的 HTML 文件链接。如果无法写文件，在围栏 `html` 代码块中提供完整 HTML。

## 输出格式（Output format）

> Preserve the same section order, evidence, scores or ratings when present, and recommendations as the Markdown output.

```markdown
## 想法领域

1. ...
2. ...
3. ...

## 问题清单

| 候选 | 客户 | 情境 | 替代方案 | 为什么是现在 | 创始人优势 | 首次验证 |
| --- | --- | --- | --- | --- | --- | --- |
| ... | ... | ... | ... | ... | ... | ... |

## 最佳台账候选

1. ...
2. ...
3. ...

## 为什么是这些候选

- 痛点：...
- 具体：...
- 及时：...
- 未充分服务：...
- 创始人契合：...
- 可扩展：...

## 最大的未知项

1. ...
2. ...
3. ...

## 证据包种子

阶段：问题清单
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
决策门槛：[可进入问题台账 / 需补充创始人背景 / 搁置]
下一步：...
```

## 陷阱（Pitfalls）

> Do not brainstorm generic SaaS categories when the user needs problem discovery.

- 当用户需要问题发现时，不要发散通用 SaaS 品类清单。
- 不要把所有问题都变成 AI 产品。
- 不要编造创始人的入场权、可信度或买家网络。
- 不要只按市场规模给想法排名。早期可触达的痛胜过抽象 TAM。
- 不要仅仅因为候选听起来无聊、利基、运营混乱或不光鲜就丢弃它。

## 来源（Source）

由 `forjd/startup-ideation-skills`（MIT）汉化；英文原版：`skills/startup-problem-inventory/SKILL.md`。
