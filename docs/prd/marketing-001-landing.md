---
id: marketing-001
title: 官网落地页 — TsBuddy 统一入口与四系统协作
type: prd
related: [portal-001, fusion-001]
as_of: 2026-08-16
impl: website/
---

# 官网落地页 — TsBuddy 统一入口与四系统协作

## 1. 概述

为产品线提供对外叙事页（静态站），宣传 **TsBuddy 全家桶**：统一入口 + 四个协作系统。

| # | 产品 | 一句话 | 下载 |
|---|------|--------|------|
| 1 | **Multica** | 项目管理中枢：需求 / 里程碑 / 任务 / 验收 | Web 使用，登录即进 |
| 2 | **BspBuddy** | 专家系统工作台：专家 / SOP / Skill / 规则 | ⏳ 桌面版占位「即将发布」（`release/` 构建管线就绪） |
| 3 | **知识库引擎** | 独立知识底座：文档 → OKF 概念 → 分块索引 → RAG 检索；三层空间隔离 | 随 BspBuddy 提供 / 可独立部署 |
| 4 | **TsCoder** | 编码现场：VS Code 里的 AI coding agent | ✅ `.vsix` 真实可下载 |

> **TsBuddy 是统一入口与伞品牌，不是第五个系统。** 一次登录，进出四个系统。

> **核心叙事：单一系统无法工作，协作才是本体。** 统一入口负责登录，项目管理负责规划，专家与规则负责供给，知识库负责沉淀，编码现场负责执行——五者协作成一条工作流。

页面结构参考协作智能平台类落地页（Hero → 产品 → 知识 → 机制 → 能力 → 对比 → 生态 → 下载 → CTA）。

本页不做登录与业务功能；CTA 指向 vsix 下载与桌面版下载地址（占位）。

## 2. 用户场景

| 角色 | 场景 | 动机 |
|------|------|------|
| 领域工程师 | 打开官网理解产品是什么 | 确认是否适合 BSP / 充电等领域排障与适配 |
| 技术负责人 | 看接入面（入口 / 管理 / 专家 / 编码） | 评估能否接入现有仓库与知识引擎 |
| 研发 | 下载 IDE 立即开始用 | 拿到 `tsbuddy-code-*.vsix` 在 VS Code 安装 |
| 访客 | 对比「通用助手」与「领域专家」 | 快速抓住差异 |

## 3. 信息架构

| # | 区块 | 文案重心 |
|---|------|----------|
| 1 | Nav | 品牌 **TsBuddy**；产品 / 知识 / 下载 / 生态；CTA「下载 TsBuddy」 |
| 2 | Hero | 品牌 TsBuddy + 一句主张 + 双 CTA（下载 TsBuddy / 了解四系统）+ 四系统协作示意图（入口在上，四系统在下） |
| 3 | Products | **产品四卡**：Multica（项目管理中枢）· BspBuddy（专家工作台）· 知识库引擎（独立知识底座）· TsCoder（编码现场） |
| 4 | Knowledge | 知识库引擎（独立系统）：领域 / 基线 / 项目三层 + 引擎流水线（入库 → 概念化 → 索引 → 检索） |
| 5 | Mechanism | 四步：项目在 Multica 就绪 → 选专家 → 知识从引擎来 → 桌面/IDE 提问 → 引用与拍板 |
| 6 | Surfaces | 四系统分工：项目管理 · 专家工作台 · 知识库引擎 · 编码现场 |
| 7 | Capabilities | 专家绑定、SOP/Skill、MCP 检索、可见引用 |
| 8 | Compare | 通用 Chat vs 编码助手 vs TsBuddy（四系统协作） |
| 9 | Ecosystem | SOP / Skill / MCP / Knowledge Space / Team（规划） |
| 10 | Download | **下载区**：TsCoder `.vsix`（真实）· BspBuddy 桌面版（占位）· 知识库引擎（可独立部署）· Multica（登录即进） |
| 11 | CTA + Footer | 下载 / 文档 / MCP |

## 4. 核心主张（文案）

- **主标题：** 一套工作流，四个系统协作
- **副文：** TsBuddy 统一入口，一次登录进出四个系统。Multica 管项目，BspBuddy 带领域专家与规则，知识库引擎沉淀可复用资产，TsCoder 在编码现场执行——协作成一条工作流，缺一不可。
- **差异：** 不是更会聊天，而是更懂你的领域与基线。

### 4.1 产品卡文案

| 产品 | 标题 | 描述 | CTA 文案 |
|------|------|------|---------|
| Multica | 项目管理中枢 | 需求、里程碑、任务、验收看板；agent 结果与 diff 实时挂回，项目信息唯一真相源 | 了解机制 |
| BspBuddy | 专家系统工作台 | 领域专家注册、SOP / Skill / MCP 绑定、规则策略下发；召唤专家与任务编排主入口 | 了解机制 |
| 知识库引擎 | 独立知识底座 | 文档入库 → OKF 概念化 → 分块索引 → 语义检索；三层空间隔离，沉淀须过审核 | 了解分层知识 |
| TsCoder | 编码现场 | 对话生成代码、执行终端命令、内联补全、浏览器自动化、自动重构、自定义模式；支持 500+ 模型 | 下载 `.vsix`（v7.4.21） |

### 4.2 下载区规则

- **TsBuddy 总入口**：桌面客户端（Windows / macOS）为占位「即将发布」，**不得链接到不存在的文件**；作为统一入口客户端，是首屏主 CTA「下载 TsBuddy」的落点。
- **TsCoder IDE**：真实文件 `website/downloads/tsbuddy-code-<version>.vsix`；页面标注版本号、兼容 `VS Code ^1.105`、跨平台；附安装指引（VS Code → 扩展 → 从 VSIX 安装）。
- **BspBuddy 桌面版**：Windows（`.exe`）/ macOS（`.dmg`）按钮为占位「即将发布」，**不得链接到不存在的文件**；`release/` 构建管线就绪，发布后替换为真实链接。
- **知识库引擎**：无独立安装包；说明「随 BspBuddy 桌面版提供，可独立部署」。
- **Multica**：无独立安装包；Web 使用，说明「登录 TsBuddy 后直接进入，无需单独安装」。

## 5. 视觉方向

- 深色工程风（非蓝紫渐变 SaaS 模板）
- 强调色：琥珀铜 `#c47a3a`；背景墨色 `#0b0d12`
- Hero 一屏：品牌 + 标题 + 一句支撑 + CTA + 一张主导产品图（无叠贴纸片）
- 字体：展示用衬线或几何无衬线组合，避免 Inter/系统默认栈独占

## 6. 交付物

| 路径 | 说明 |
|------|------|
| `website/index.html` | 单页落地 |
| `website/styles.css` | 样式 |
| `website/downloads/` | 下载产物（`tsbuddy-code-<version>.vsix`；gitignore 内可选） |
| `website/README.md` | 本地预览、下载产物与部署说明 |
| `website/Dockerfile` + `nginx.conf` | 容器化静态站（含 `downloads/`） |
| `website/pack.ps1` / `pack.sh` | 产出 `dist/` + zip（含 `downloads/`） |

## 7. 部署

静态站，无服务端构建依赖。支持：

1. **打包目录** — `website/pack.ps1`（或 `pack.sh`）→ 上传 `website/dist/`
2. **Docker** — `docker build -t tsbuddy-website:latest website` → `docker run -p 80:80 …`
3. **Pages / CDN** — 直接 Publish `website` 或 `website/dist`

### 已上线环境（内网 10.2.130.9，2026-08-18）

与 TsBuddy 后端同机，nginx 容器托管 `website/dist/`：

- 服务：`website-nginx`（`nginx:1.27-alpine`），映射宿主机 `80:80`
- 挂载：`website/nginx.conf` → `/etc/nginx/conf.d/default.conf`；`website/dist/` → `/usr/share/nginx/html`
- 访问：`http://10.2.130.9/`（宣传页）、`http://10.2.130.9/downloads/<file>`（下载产物）
- compose 片段：

```yaml
  website-nginx:
    image: nginx:1.27-alpine
    container_name: tsbuddy-website
    ports: ["80:80"]
    volumes:
      - ./website/nginx.conf:/etc/nginx/conf.d/default.conf:ro
      - ./website/dist:/usr/share/nginx/html:ro
    restart: unless-stopped
```

> nginx 语法校验：`docker run --rm -v ./website/nginx.conf:/etc/nginx/conf.d/default.conf:ro nginx:1.27-alpine nginx -t`

**发布更新：** `pack.ps1` 重新打包 → scp 上传 `website/dist/`（或 `website/nginx.conf`）到 `~/tsbuddy-backend/website/` → nginx 直接读宿主机文件，无需重建容器。

**发布下载产物：** 将新构建的 `tsbuddy-code-<version>.vsix` 放入 `website/downloads/` 并更新 `index.html` 中版本号与链接，再打包/部署。

## 8. 验收

- [ ] 首屏可读：品牌（TsBuddy）、主张、CTA、产品图
- [ ] Hero 主 CTA 为「下载 TsBuddy」（指向下载区总入口卡），不以 IDE 为唯一主角
- [ ] 讲清四件事：Multica / BspBuddy / 知识库引擎 / TsCoder
- [ ] 「下载 TsCoder IDE」指向 `downloads/` 真实存在的 `.vsix`
- [ ] BspBuddy 桌面版下载为占位「即将发布」，不指向失效链接
- [ ] 知识库引擎讲清引擎流水线（文档 → 概念 → 索引 → 检索），标注为独立系统、可独立部署
- [ ] 提及 MCP 与可私有部署（页脚或徽章）
- [ ] 桌面与移动宽度下不崩版
- [ ] 不出现 WorkBuddy 旧名
- [ ] `website:pack` 产出可独立托管的 `dist/`（含 `downloads/`）
- [ ] Docker 镜像监听 80 可打开首页
