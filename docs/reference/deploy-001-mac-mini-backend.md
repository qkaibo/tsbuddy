---
id: deploy-001-mac-mini-backend
title: 后端部署手册 — Mac mini（Docker Compose）
type: reference
related: [platform-001-repository-architecture, portal-001-multica-integration]
as_of: 2026-08-18
---

# 后端部署手册 — Mac mini（Docker Compose）

> 目标机器：**Apple Mac mini**，IP `10.2.130.9`，用户 `qkaibo`。
> 部署内容：**Portal BFF（Node）+ Multica 后端（Go）+ Multica Web（Next.js）+ PostgreSQL + BspBuddy 后端（FastAPI）**，全部 Docker 化。
> 本文档配套脚本在 `scripts/deploy/`，可直接跑；也可按步骤手工操作。
>
> **本文是操作手册（怎么跑）；「为什么这么部署、各部件怎么连」见
> [部署机制规格 deploy-002](../tech-spec/deploy-002-deployment-mechanism.md)。**

相关：[平台仓库架构](../tech-spec/platform-001-repository-architecture.md) · [Multica × Portal 对接指南](./portal-001-multica-integration.md)

## 部署拓扑

```
┌────────────────── Windows 构建机（WSL） ──────────────────┐
│ docker buildx (--platform linux/arm64)                     │
│   multica-backend:arm64   ← multica-fork + goproxy.cn      │
│   multica-web:arm64       ← multica-fork（portal_embed 修复）│
│   bspbuddy-backend:arm64  ← BspBuddy/backend + 清华 PyPI   │
└──────────────────────┬─────────────────────────────────────┘
                       │ docker save → scp（Windows 侧直传）
                       ▼
┌────────────────── Mac mini (10.2.130.9) ──────────────────┐
│ ~/tsbuddy-backend/                                         │
│   docker-compose.deploy.yml   .env.multica   .env.bspbuddy │
│   portal-bff/  (server.js + lib + node_modules)            │
│   docker load → docker compose up -d                       │
│                                                            │
│  postgres (5432) ← multica-backend (8080)                  │
│       ↑              multica-web (3000, REMOTE_API_URL→backend)│
│  portal-bff (3100)    bspbuddy (52020)                     │
└────────────────────────────────────────────────────────────┘
```

| 服务 | 镜像 | 容器端口 | 数据卷 |
|------|------|---------|--------|
| postgres | `pgvector/pgvector:pg17` | 5432（内部） | `pgdata` |
| portal-bff | `node:22-alpine`（挂载 `./portal-bff`） | 3100 | — |
| multica-backend | `multica-backend:arm64` | 8080 | `multica_uploads` |
| multica-web | `multica-web:arm64`（**必须 fork 构建**） | 3000 | — |
| bspbuddy-backend | `bspbuddy-backend:arm64` | 52020 | `bspbuddy_data` |

> **为什么 multica-web 必须用 fork 镜像？**
> 官方镜像 `ghcr.io/multica-ai/multica-web:latest` **不含** Portal Desktop 嵌入所需的
> `portal_embed=1` 处理（登录/onboarding 会错误提示「下载桌面版」）。fork
> （`multica-fork`，提交 `586430990` / `daac9efde`）合入了该能力。详见
> [portal-001-multica-integration](./portal-001-multica-integration.md)。

## 前置条件

1. WSL 已启用 Docker + buildx multi-arch（qemu binfmt 交叉编译，见下方「交叉构建」）。
2. 本机已配置到 Mac mini 的 SSH 免密登录（`ssh qkaibo@10.2.130.9`）。
3. 源码位置（构建机）：
   - Multica：`/mnt/d/work/multica-fork`（**fork 分支**，含 Portal SSO + portal_embed 定制提交）
   - BspBuddy：`/mnt/d/work/BspBuddy/backend`
4. 网络限制：本网络无法直连 Docker Hub 与 `proxy.golang.org`，构建时需走镜像加速（见下）。

## 一键部署

```bash
# WSL 内执行
bash scripts/deploy/deploy.sh                     # 构建 + 部署全部（含 multica-web）
bash scripts/deploy/deploy.sh --skip-build        # 复用本地镜像，只重发/重启
bash scripts/deploy/deploy.sh --only bspbuddy     # 只部署 BspBuddy
bash scripts/deploy/deploy.sh --only multica      # 只部署 Multica backend + web
bash scripts/deploy/deploy.sh --only web          # 只部署 Multica Web（改前端最快路径）
```

脚本流程：`docker buildx build` → `docker save` → **scp（Windows 侧直传）** → `docker load` → `docker compose up -d` → 健康检查（`/healthz`、`web_http`、`/api/health`）。

> **坑位提醒**：WSL 内 `scp` 从 `/mnt/d` 读大镜像 tar 会极慢甚至卡死（9P 挂载瓶颈）。
> `deploy.sh` / `deploy-web-arm64.sh` 已内置用 `cmd.exe /c scp` 走 Windows 原生 scp 直传。
> 若手工操作，请同样用 Windows 侧 `scp`，不要用 WSL 内 `scp`。

## 分步流程

### 1. 交叉构建 arm64 镜像（x86_64 构建机）

首次需启用 multi-arch 模拟（WSL 中执行）：

```bash
docker run --privileged --rm tonistiigi/binfmt --install all
docker buildx create --name multi --use --bootstrap
```

> 若 Docker Hub 不可达，需在 `scripts/deploy/buildkitd.toml` 配置 `docker.m.daocloud.io` 镜像加速，
> 并让 buildx builder 使用该配置（参考 `docker buildx create --config`）。

构建脚本：

```bash
bash scripts/deploy/build-multica-arm64.sh    # → multica-backend:arm64（goproxy.cn）
bash scripts/deploy/build-web-arm64.sh        # → multica-web:arm64（Dockerfile.web，portal_embed 修复）
bash scripts/deploy/build-bspbuddy-arm64.sh   # → bspbuddy-backend:arm64（清华 PyPI）
```

源码路径可用环境变量覆盖：`MULTICA_REPO`、`BSPBUDDY_REPO`。

> **multica-web 构建较慢**：next build 全量编译 + TypeScript 类型检查约需 **20–30 分钟**，
> 期间无输出不代表卡住。可在 buildx `--progress=plain` 下观察 `next build` 阶段日志。

### 2. 导出并传输镜像

```bash
docker save multica-backend:arm64 -o out/multica-backend-arm64.tar
docker save multica-web:arm64 -o out/multica-web-arm64.tar
docker save bspbuddy-backend:arm64 -o out/bspbuddy-backend-arm64.tar
```

传输用 **Windows 侧 scp**（勿用 WSL 内 scp）：

```powershell
# Windows PowerShell / cmd
scp D:\work\tsbuddy\scripts\deploy\out\multica-backend-arm64.tar qkaibo@10.2.130.9:~/tsbuddy-backend/
scp D:\work\tsbuddy\scripts\deploy\out\multica-web-arm64.tar qkaibo@10.2.130.9:~/tsbuddy-backend/
scp D:\work\tsbuddy\scripts\deploy\out\bspbuddy-backend-arm64.tar qkaibo@10.2.130.9:~/tsbuddy-backend/
```

> `out/` 已加入 `.gitignore`，镜像 tar 不入库。

### 3. Mac 上加载镜像并启动

```bash
ssh qkaibo@10.2.130.9
cd ~/tsbuddy-backend
docker load -i multica-backend-arm64.tar
docker load -i multica-web-arm64.tar
docker load -i bspbuddy-backend-arm64.tar
docker compose -f docker-compose.deploy.yml up -d
```

> 注意：macOS 非交互 SSH 会话默认 PATH 不含 `/usr/local/bin`，脚本内需先
> `export PATH=/usr/local/bin:/usr/bin:/bin:$PATH`。

### 4. Portal BFF 首次部署

`portal-bff` 服务通过卷挂载运行 `./portal-bff/server.js`，首次需在 Mac 上放置该目录：

```bash
# Windows 侧（仓库内已有 build-portal-deploy.ps1 一键产出）
cd D:\work\tsbuddy\portal
powershell -ExecutionPolicy Bypass -File build-portal-deploy.ps1   # 产出 dist-out4\portal-bff.tar
scp dist-out4\portal-bff.tar qkaibo@10.2.130.9:~/tsbuddy-backend/
```

```bash
# Mac 上
cd ~/tsbuddy-backend
tar -x -f portal-bff.tar
cp portal-bff.env .env.portal-bff   # 模板在 scripts/deploy/ 或 dist-out4/ 下
```

`portal-bff` 使用共享配置（多用户）：`PORTAL_BASE_URL=http://10.2.130.9:3100`，
飞书回调统一走 `http://10.2.130.9:3100/api/portal/codes/introspect`。

### 5. 首次部署的环境变量

Mac 上需准备 `.env.multica` 与 `.env.bspbuddy`（模板在 `scripts/deploy/`）：

```bash
cp multica.env.example .env.multica   # 按需改密钥/邮件
cp bspbuddy.env.example .env.bspbuddy
```

首次可用 `setup-env-on-mac.sh` 的思路：随机生成 `POSTGRES_PASSWORD`、`APP_SECRET` 等并写入。
**务必修改默认密钥**（compose 对 `POSTGRES_PASSWORD` 使用 `:?` 校验，未设置会直接报错）。

Multica 与 BspBuddy 的 `PORTAL_INTROSPECT_URL` 都需指向共享 Portal BFF：

```ini
# .env.multica
PORTAL_INTROSPECT_URL=http://portal-bff:3100/api/portal/codes/introspect

# .env.bspbuddy（IDE 专家 / Skill 商店换票）
PORTAL_INTROSPECT_URL=http://portal-bff:3100/api/portal/codes/introspect
PORTAL_DEFAULT_TENANT_ID=tenant_demo
PORTAL_ALLOW_CREATE_USER=true
```

（compose 内服务名 `portal-bff` 在容器网络内可解析；不要写本机 IP，DHCP 可能变化。）

### 6. 验证

```bash
ssh qkaibo@10.2.130.9 "bash -lc 'export PATH=/usr/local/bin:/usr/bin:/bin:$PATH; cd ~/tsbuddy-backend && docker compose -f docker-compose.deploy.yml ps'"

# 从本机访问
curl http://10.2.130.9:8080/healthz        # Multica API
curl http://10.2.130.9:3000/login?portal_embed=1   # Multica Web（应 200 且 HTML 含 portal_embed）
curl http://10.2.130.9:3100/api/health     # Portal BFF
curl http://10.2.130.9:52020/api/health    # BspBuddy
```

**验证 portal_embed 修复**：Mac 上检查 web 响应 HTML 是否含 `portal_embed`：

```bash
curl -sS 'http://127.0.0.1:3000/login?portal_embed=1' | grep -c portal_embed
# 期望 ≥1；为 0 说明又用了官方镜像
```

## 故障排查速查

| 现象 | 原因 | 处理 |
|------|------|------|
| `docker buildx` 拉取 base 镜像超时 | Docker Hub 不可达 | `buildkitd.toml` 配 daocloud 镜像加速并重建 builder |
| `go mod download` 超时 | `proxy.golang.org` 不可达 | Dockerfile 已设 `ENV GOPROXY=https://goproxy.cn,direct` |
| `exec /app/.venv/bin/uvicorn: no such file or directory` | 从 builder 阶段 COPY venv 会破坏符号链接 | 使用单阶段 Dockerfile（venv 建在最终镜像内） |
| 任务已登录、专家/Skill 商店一直「凭证未同步」 | BspBuddy 容器 `PORTAL_INTROSPECT_URL` 为空（镜像默认空串），换票 503 | compose `environment` 设 `http://portal-bff:3100/api/portal/codes/introspect` 后 recreate |
| 飞书授权页报「你没有"XX"的使用权限，当前登录账号为…，下列账号均无权限」 | 飞书**自建应用有组织边界**：应用创建在某组织，登录账号属另一组织（或在测试中/未在可用范围） | 应用在开放平台「版本管理与发布」→ 发布到企业/加入测试人员；确认重定向 URL 含 `{PORTAL_BASE_URL}/auth/feishu/callback`；用户用应用所属组织的飞书账号授权。跨企业协作须：加外部成员 / 各公司独立建应用 / 走 ISV |
| PowerShell 下执行 `.sh` 变量被展开 | `$PATH` 等被 PowerShell 解析 | 用 `wsl -d ... -- bash script.sh` 或本地脚本文件避免内联 |
| WSL 内 scp 传镜像卡死 | `/mnt/d` 9P 挂载读大文件慢 | 用 Windows 侧 `scp` 直传（脚本已内置 `cmd.exe /c scp`） |
| compose 启动报 `POSTGRES_PASSWORD` 未设置 | env 文件缺失/变量名不一致 | 检查 `.env.multica` 存在且 compose 同名引用 |
| 嵌入 Multica 仍提示「下载桌面版」 | `multica-web` 用了官方镜像 | 重新 `build-web-arm64.sh` + 部署；确认 `multica-web:arm64` 且 HTML 含 `portal_embed` |
| `multica-web` 健康检查失败 | 首次启动 next standalone 慢 | `start_period: 20s` 不够时调大；看 `docker logs tsbuddy-multica-web` |

## 常用文件清单

| 文件 | 作用 |
|------|------|
| `scripts/deploy/deploy.sh` | 一键部署入口（backend+web 构建/传输/启动/验证） |
| `scripts/deploy/build-multica-arm64.sh` | 构建 Multica backend arm64 镜像 |
| `scripts/deploy/build-web-arm64.sh` | 构建 Multica Web arm64 镜像（fork，含 portal_embed 修复） |
| `scripts/deploy/deploy-web-arm64.sh` | 单独部署 Multica Web（save/传输/load/重启） |
| `scripts/deploy/build-bspbuddy-arm64.sh` | 构建 BspBuddy arm64 镜像 |
| `scripts/deploy/multica-Dockerfile.arm64` | Multica 自定义 Dockerfile（goproxy.cn） |
| `scripts/deploy/bspbuddy-Dockerfile.arm64` | BspBuddy 单阶段 Dockerfile（清华 PyPI） |
| `scripts/deploy/docker-compose.deploy.yml` | 目标机编排（postgres+portal-bff+multica+web+bspbuddy） |
| `scripts/deploy/multica.env.example` | Multica 环境变量模板 |
| `scripts/deploy/bspbuddy.env.example` | BspBuddy 环境变量模板 |
| `scripts/deploy/buildkitd.toml` | BuildKit registry 镜像加速配置 |
| `portal/build-portal-deploy.ps1` | 产出 portal-bff 部署目录并打 tar |
| `~/tsbuddy-backend/`（Mac） | 部署目录：compose + env + portal-bff + 镜像 tar |
