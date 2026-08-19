---
id: deploy-002-deployment-mechanism
title: 部署机制规格 — TsBuddy 云端/桌面端全链路
type: tech-spec
related: [deploy-001-mac-mini-backend, portal-001-unified-entry, portal-001-multica-integration, pack-001-portal-desktop-windows]
as_of: 2026-08-18
---

# 部署机制规格 — TsBuddy 云端/桌面端全链路

> 本文讲**「怎么部署、为什么这么部署、各部件之间怎么连」**，是部署的操作手册
> [deploy-001-mac-mini-backend](./deploy-001-mac-mini-backend.md) 的**机制层规格**。
> 操作步骤看 deploy-001；本文回答「整个体系是怎么拼起来的」。

相关：[部署操作手册](./deploy-001-mac-mini-backend.md) · [统一入口 portal-001](../tech-spec/portal-001-unified-entry.md) · [Multica × Portal 对接](./portal-001-multica-integration.md) · [桌面端打包 pack-001](./pack-001-portal-desktop-windows.md)

## 一句话

TsBuddy = **一个 compose 编排（5 个容器跑在 Mac mini）+ 一个 Electron 桌面壳（Windows 本机）**。
所有业务镜像在 **Windows WSL 交叉编译成 arm64**，`docker save` → scp → `docker load` 搬运到 Mac mini；
桌面壳通过「先探活共享 Portal BFF，失败则本地起一个」的自适应机制决定连云端还是本地。

## 全局拓扑

```
┌────────────── Windows 构建机（开发 + 构建 + 桌面端） ──────────────┐
│                                                                   │
│  ① WSL (Ubuntu-20.04)                                            │
│     docker buildx --platform linux/arm64                          │
│       multica-backend:arm64    ← multica-fork (Dockerfile.arm64)  │
│       multica-web:arm64        ← multica-fork (Dockerfile.web)    │
│       bspbuddy-backend:arm64   ← BspBuddy/backend                │
│                                                                   │
│  ② TsBuddy.exe（Electron 桌面壳，本机直跑，不进 Docker）            │
│     ├─ Portal 单窗（chrome + 三表面切换）                           │
│     ├─ 内嵌 Portal BFF（云端不可达时本地起 server.js）               │
│     └─ 内嵌 BspBuddy FastAPI（embeddable Python，本机 :52020）     │
└───────────────┬──────────────────────────────────┬────────────────┘
                │ docker save → scp（Windows 直传） │ HTTP（内网 10.2.130.9）
                ▼                                  ▼
┌────────────── Mac mini（10.2.130.9，运行侧）────────────────────────┐
│  compose 项目 tsbuddy-backend · bridge 网络 tsbuddy-backend_default  │
│                                                                     │
│  postgres (:5432 内部) ── multica-backend (:8080)                    │
│       ▲                          │ REMOTE_API_URL                    │
│       │                          ▼                                   │
│       │                    multica-web (:3000)                       │
│       │                                                              │
│  portal-bff (:3100)  ←── multica-backend (PORTAL_INTROSPECT_URL)     │
│       ▲  │                                                            │
│       │  │ 桌面壳探活 / 飞书回调                                       │
│       └──┴───── 桌面端（HTTP 10.2.130.9）                             │
│                                                                     │
│  bspbuddy-backend (:52020)                                          │
└─────────────────────────────────────────────────────────────────────┘
```

## 部件清单

| 部件 | 运行位置 | 技术栈 | 端口 | 形态 |
|------|---------|--------|------|------|
| postgres | Mac mini | pgvector/pgvector:pg17 | 5432（仅内部） | 官方镜像 |
| multica-backend | Mac mini | Go API | 8080 | fork 构建 arm64 |
| multica-web | Mac mini | Next.js | 3000 | **fork 构建 arm64** |
| portal-bff | Mac mini | Node/Express | 3100 | 卷挂载源码，node:22-alpine |
| bspbuddy-backend | Mac mini | FastAPI | 52020 | fork 构建 arm64 |
| TsBuddy.exe | Windows 本机 | Electron | 3100(本地BFF)/52020(本地FastAPI) | NSIS 安装包 / 便携版 |
| TsCoder 插件（kilocode VSIX） | 同事 VS Code | TS | 随机本地 CLI 端口 + 共享服务地址 | `.vsix` 分发 |

## 机制一：镜像构建 — WSL 交叉编译 arm64

**为什么不在 Mac 上构建？** 构建机是 Windows，Docker 只能跑在 WSL；Mac mini 是 arm64，本机 x64 的镜像不能用。所以用 **buildx 多架构交叉编译**。

```bash
# 启用 multi-arch 模拟（首次）
docker run --privileged --rm tonistiigi/binfmt --install all
docker buildx create --name multi --use --bootstrap
```

三个业务镜像的构建差异：

| 镜像 | 源 | Dockerfile | 特殊处理 |
|------|----|-----------|---------|
| multica-backend | `multica-fork` | `multica-Dockerfile.arm64` | `GOPROXY=https://goproxy.cn,direct`（本网络连不上 proxy.golang.org） |
| multica-web | `multica-fork` | 仓内 `Dockerfile.web` | `STANDALONE=true`；含 `portal_embed=1` 修复 |
| bspbuddy-backend | `BspBuddy/backend` | `bspbuddy-Dockerfile.arm64` | 单阶段（venv 在最终镜像内建，避免 COPY 破坏 symlink）；清华 PyPI |

> **网络约束**：本网络无法直连 Docker Hub 与 proxy.golang.org，构建时需在
> `scripts/deploy/buildkitd.toml` 配置 daocloud 镜像加速并挂到 builder。
> `multica-web` 的 next build 全量编译 + TS 类型检查 **20–30 分钟**，无输出不代表卡住。

## 机制二：镜像搬运 — save / scp / load

构建产物在 WSL 内，目标机在 Mac mini。搬运链路：

```
WSL: docker save multica-web:arm64 -o out/multica-web-arm64.tar
      └─ out/ 在 /mnt/d（Windows D: 挂载）
Windows: scp out/multica-web-arm64.tar qkaibo@10.2.130.9:~/tsbuddy-backend/
Mac: docker load -i multica-web-arm64.tar
     docker compose up -d
```

**关键坑位（实测踩过）**：WSL 内 `scp` 从 `/mnt/d` 读大 tar（268MB）会卡死（9P 挂载瓶颈，
20+ 分钟无进度）。正确做法是**用 Windows 原生 `scp` 直传**（2 分钟完成）。
`deploy.sh` / `deploy-web-arm64.sh` 已内置 `cmd.exe /c scp` 自动走 Windows 侧。

`out/` 已 gitignore，镜像 tar 不入库。

## 机制三：compose 编排 — 一个项目跑 5 个容器

`scripts/deploy/docker-compose.deploy.yml` 定义 compose 项目 `tsbuddy-backend`，
5 个服务共享一个内部 bridge 网络 `tsbuddy-backend_default`，服务间用**容器名**解析
（不依赖宿主 IP，DHCP 变化不影响内部互访）。

```
postgres (5432)  ◄── multica-backend (8080)  ◄── multica-web (3000, REMOTE_API_URL=http://multica-backend:8080)
     ▲                        │
     │                        └──► portal-bff (3100)  ◄── multica-backend (PORTAL_INTROSPECT_URL=http://portal-bff:3100/...)
     │
bspbuddy-backend (52020)
```

关键点：

- **数据持久化**：`pgdata`（postgres）、`multica_uploads`（multica）、`bspbuddy_data` 都是命名卷，
  `docker compose down` 不会丢数据；容器重建数据仍在。
- **健康检查**：每服务带 `healthcheck`；postgres 用 `pg_isready`，multica 用 `/healthz`，
  portal-bff 用 `/api/health`，bspbuddy 用 `/api/health`，web 用根路径 HTTP 200。
- **multica-web 依赖 backend**：`depends_on: multica-backend`，但真正接线靠 `REMOTE_API_URL`。
- **multica-web 必须 fork 镜像**（见机制五）。

## 机制四：共享 Portal BFF — 多用户登录/换票中枢

桌面端在 Windows、飞书回调从公网来、Multica 在 Mac mini——三方都需要一个**固定的登录/换票地址**。
方案是**把 Portal BFF 部署成共享服务**（Mac mini :3100），而非每台桌面各自本地起。

```
用户(任意桌面/浏览器) ──飞书 OAuth──► 飞书 ──回调──► portal-bff (:3100, PORTAL_BASE_URL=http://10.2.130.9:3100)
        │                                                          │
        │ 登录后请求 code                                            │
        ▼                                                          ▼
   portal-bff 签发 portal_code ──► 目标产品 introspect 验 code
```

### 各端指向关系

| 消费方 | 变量 | 值 | 含义 |
|--------|------|----|------|
| portal-bff 自身 | `PORTAL_BASE_URL` | `http://10.2.130.9:3100` | 飞书回调 / 签发 code 的 baseUrl |
| multica-backend | `PORTAL_INTROSPECT_URL` | `http://portal-bff:3100/api/portal/codes/introspect` | 容器名寻址，不写宿主 IP |
| multica-backend | `PORTAL_BASE_URL` | `http://10.2.130.9:3100` | SSO 页「返回 Portal」 |
| 桌面壳 | 外部 `.env` `PORTAL_BASE_URL` | `http://10.2.130.9:3100` | 探活云端 BFF；失败才本地起 |
| 飞书开放平台 | 回调白名单 | `http://10.2.130.9:3100/...` | 见 portal-001-feishu-redirect-uris |

### 换票契约（portal_code）

```http
# Portal 签发（需登录态）
POST /api/portal/codes
{ "target": "multica" | "bspbuddy", "return_url": "..." }
→ { "code": "...", "expires_in": 60 }

# 产品内省验 code（一次性消费）
POST {PORTAL_INTROSPECT_URL}
{ "code": "...", "target": "multica" }
→ { "valid": true, "target": "multica", "identity": { union_id, open_id, email, name } }
```

- `portal_code` **一次性**、**TTL 60s**（`codeTtlMs: 60_000`）、`target` 必须匹配。
- 用 `union_id`（优先）或同应用 `open_id` 关联用户；**不合并** Multica/BspBuddy 用户表。
- 共享 BFF 的好处：多用户各自在桌面端/浏览器登录，session 集中在 Mac mini；
  桌面端只需读 `/api/health` 拿到各产品真实地址，再换票嵌入。

## 机制五：为什么 multica-web 必须 fork 镜像

官方镜像 `ghcr.io/multica-ai/multica-web:latest` **不含** Portal Desktop 嵌入所需的
`portal_embed=1` 处理。fork（`multica-fork`，提交 `586430990` / `daac9efde`）的改动：

- `apps/web/lib/portal-embed.ts`：新增 `isPortalEmbedFlag` / `withPortalEmbed`
- `login/page.tsx`、`onboarding/page.tsx`、`workspaces/new/page.tsx`：登录跳转带上
  `portal_embed=1`；onboarding 欢迎页省略「下载桌面版」CTA，改走「开始探索」单按钮
- 桌面壳嵌入地址是 `{MULTICA_WEB_URL}/login?portal_embed=1`，不是 `/`

**所以**：web 镜像必须用 `multica-web:arm64`（fork 构建）。部署后验证：

```bash
curl -sS 'http://127.0.0.1:3000/login?portal_embed=1' | grep -c portal_embed
# ≥1 正常；=0 说明又用了官方镜像
```

## 机制六：桌面端自适应连接 — 探活云端 BFF，失败回退本地

`portal/desktop/main.cjs` 启动流程：

```
whenReady
 ├─ loadExternalEnv()：读 exe 同级 .env / resources/app/.env，更新 BASE_URL
 ├─ ensureServer()：fetchOk(BASE_URL/api/health)
 │    ├─ 成功 → 用云端共享 BFF（Mac mini :3100），不本地起
 │    └─ 失败 → spawn 本地 server.js（ELECTRON_RUN_AS_NODE），BASE_URL=localhost:3100
 ├─ fetch(BASE_URL/api/health) → 读 bspbuddyMode/launch、multicaMode/launch/baseUrl/webUrl
 ├─ registerProtocols()：bspbuddy:// / multica://
 └─ createMainWindow()：chrome + shellView 三表面
```

关键行为：

1. **`.env` 注入**：打包产物不含密钥，`loadExternalEnv()` 从 exe 同级 `.env` 读
   `PORTAL_BASE_URL` 并更新 `BASE_URL`（本地/云端可切换）。server 子进程 env 合并注入。
2. **BspBuddy 回调跟随**：`loadBspbuddyEmbed()` 注入
   `PORTAL_INTROSPECT_URL = ${BASE_URL}/api/portal/codes/introspect`——BspBuddy FastAPI
   验 code 的目标就是当前 Portal（云端或本地），不再写死 localhost。
3. **Multica 嵌入**：`MULTICA_WEB_URL/login?portal_embed=1`，先种 Web origin cookie
   + `localStorage.multica_token`，再进工作区；已停在产品页时切回直接复用（不重载 /login）。
4. **BspBuddy 本机起**：无论云端还是本地 Portal，BspBuddy FastAPI 都在本机
   （embeddable Python，:52020），因为 agent 要在用户机器上执行任务。

### 桌面端本地链路（当云端不可达时的最小可用集）

```
TsBuddy.exe
 ├─ 本地 portal server (localhost:3100)
 ├─ 本地 BspBuddy FastAPI (127.0.0.1:52020)
 └─ Multica：仍指向 Mac mini (10.2.130.9:8080/3000)
```

即：Portal 壳和 BspBuddy 可完全离线，Multica 依赖云端可达。

## 机制八：TsCoder 插件构建期注入 — 生产/调试区分

**问题**：插件 `DEFAULT_PORTAL_BASE_URL` 曾是硬编码 `http://localhost:3100`。同事装了生产包后默认连本机，连不到共享 BFF，需要手工改配置，体验差。

**方案**：esbuild `define` 在**构建期**注入 `__TSCODER_PORTAL_URL__` 常量，运行时不再有写死的云端地址。

| 构建形态 | 触发条件 | 注入的 Portal 默认 |
|---------|---------|-------------------|
| 开发调试（`bun esbuild.js` / `--watch` / `bun run compile`） | 无 `--production` | `undefined` → `endpoints.ts` 回退 `http://localhost:3100` |
| 生产构建（`bun esbuild.js --production` / `bun run build:launch`） | 无 `TSCODER_PORTAL_URL` | `http://10.2.130.9:3100`（内网共享 BFF） |
| 生产构建 + 显式覆盖 | 设 `TSCODER_PORTAL_URL` 环境变量 | 使用该值（如正式域名 `https://portal.example.com`） |

**运行时优先级**（`config.ts` `readStoredEndpoints()`，高 → 低）：
1. 用户环境变量 `PORTAL_BASE_URL` / `TSCODER_PORTAL_URL`
2. `kilo.jsonc` → `multica.portalUrl`
3. 构建期注入的 `DEFAULT_PORTAL_BASE_URL`

**落地文件**（`kilocode-main/packages/kilo-vscode`）：
- `src/multica/endpoints.ts`：`DEFAULT_PORTAL_BASE_URL` 读 `declare const __TSCODER_PORTAL_URL__`，无注入时回退 localhost
- `esbuild.js`：`portalDefine` 按 `TSCODER_PORTAL_URL` 环境变量 / `--production` 生成 define，挂到 extension 配置
- `script/launch.ts`：dev 模式走 `bun run compile`（不注入）；vsix 模式走 `bun run build:launch`（注入）

> 与桌面端不同，插件**不读 `.env`**——它拿的是构建期烧进去的默认值 + 登录回调后写入 `~/.tscoder/config.json` 的 `server_url` / `appUrl` / `bspbuddyUrl`。因此改共享地址 → 重新打包 VSIX，而不是改配置。

## 环境变量矩阵

### portal-bff（共享服务，Mac mini）

```ini
PORT=3100
PORTAL_BASE_URL=http://10.2.130.9:3100
SESSION_SECRET=<生产随机>
FEISHU_MODE=prod
FEISHU_APP_ID=cli_aac4c10078e1dbd7
FEISHU_APP_SECRET=<生产密钥>
BSPBUDDY_MODE=real  BSPBUDDY_BASE_URL=http://127.0.0.1:52020  BSPBUDDY_LAUNCH=embed
MULTICA_MODE=real   MULTICA_BASE_URL=http://10.2.130.9:8080   MULTICA_WEB_URL=http://10.2.130.9:3000  MULTICA_LAUNCH=embed
```

### multica-backend（.env.multica）

```ini
JWT_SECRET=<生产随机>
APP_ENV=production
PORTAL_INTROSPECT_URL=http://portal-bff:3100/api/portal/codes/introspect
PORTAL_BASE_URL=http://10.2.130.9:3100
PORTAL_ALLOW_CREATE_USER=true
```

### 桌面端（win-unpacked/.env，随安装包分发）

```ini
PORTAL_BASE_URL=http://10.2.130.9:3100
FEISHU_MODE=prod
FEISHU_APP_ID=cli_aac4c10078e1dbd7
FEISHU_APP_SECRET=<生产密钥>
BSPBUDDY_MODE=real  BSPBUDDY_BASE_URL=http://127.0.0.1:52020  BSPBUDDY_LAUNCH=embed
MULTICA_MODE=real   MULTICA_BASE_URL=http://10.2.130.9:8080   MULTICA_WEB_URL=http://10.2.130.9:3000  MULTICA_LAUNCH=embed
```

> 桌面端 `.env` 的 `PORTAL_BASE_URL` 决定连云端还是本地；删掉该项即强制本地起 BFF。

## 部署/更新矩阵（何时用哪个脚本）

| 场景 | 命令 | 说明 |
|------|------|------|
| 首次 / 全量 | `bash scripts/deploy/deploy.sh` | 构建全部 + 部署 |
| 只改前端 | `bash scripts/deploy/deploy.sh --only web` | 只构建/部署 multica-web |
| 只改 Go | `bash scripts/deploy/deploy.sh --only multica` | backend + web（web 不变可 `--skip-build`） |
| 只改 BspBuddy | `bash scripts/deploy/deploy.sh --only bspbuddy` | — |
| 已有镜像重发 | 加 `--skip-build` | 复用本地镜像 |
| 桌面端新包 | `portal/` → electron-builder（见 pack-001） | 独立于 Docker 部署 |

## 已知边界

- **多用户会话集中在 Mac mini**：portal-bff 用内存/文件 session；并发用户多时需评估持久化（Redis/DB）。
- **飞书回调地址依赖内网 IP** `10.2.130.9`：DHCP 变化需同步改 portal-bff env、
  multica env、桌面端 `.env`、**插件重新打包**、飞书开放平台白名单五处。
- **web 构建时间长**（20–30 分钟）：只改前端可考虑在 Mac mini 直接 `pnpm dev` 联调，
  但**生产镜像必须 fork 构建**（官方镜像缺修复）。
- **跨平台镜像只能 WSL 构建**：Mac mini 本身无 Node 构建链（除 portal-bff 源码挂载）。
- **BspBuddy 必须在用户本机**：agent 执行任务依赖本机 daemon/CLI，不进 Docker。
- **插件 Portal 默认是构建期注入**：改共享地址须重打包 VSIX；若将来换正式域名，打包时传
  `TSCODER_PORTAL_URL=https://portal.example.com` 即可，无需改代码。
