---
id: deploy-001-mac-mini-backend
title: 后端部署手册 — Mac mini（Docker Compose）
type: reference
related: [platform-001-repository-architecture]
as_of: 2026-08-17
---

# 后端部署手册 — Mac mini（Docker Compose）

> 目标机器：**Apple Mac mini**，IP `10.2.130.9`，用户 `qkaibo`。
> 部署内容：**Multica 后端（Go）+ PostgreSQL + BspBuddy 后端（FastAPI）**，全部 Docker 化。
> 本文档配套脚本在 `scripts/deploy/`，可直接跑；也可按步骤手工操作。

相关：[平台仓库架构](../tech-spec/platform-001-repository-architecture.md)

## 部署拓扑

```
┌────────────────── Windows 构建机（WSL） ──────────────────┐
│ docker buildx (--platform linux/arm64)                     │
│   multica-backend:arm64   ← multica-fork + goproxy.cn      │
│   bspbuddy-backend:arm64  ← BspBuddy/backend + 清华 PyPI   │
└──────────────────────┬─────────────────────────────────────┘
                       │ docker save → scp
                       ▼
┌────────────────── Mac mini (10.2.130.9) ──────────────────┐
│ ~/tsbuddy-backend/                                         │
│   docker-compose.deploy.yml   .env.multica   .env.bspbuddy │
│   docker load → docker compose up -d                       │
│                                                            │
│  postgres (5432) ← multica-backend (8080)   bspbuddy (52020)│
└────────────────────────────────────────────────────────────┘
```

| 服务 | 镜像 | 容器端口 | 数据卷 |
|------|------|---------|--------|
| postgres | `pgvector/pgvector:pg17` | 5432（内部） | `pgdata` |
| multica-backend | `multica-backend:arm64` | 8080 | `multica_uploads` |
| bspbuddy-backend | `bspbuddy-backend:arm64` | 52020 | `bspbuddy_data` |

## 前置条件

1. WSL 已启用 Docker + buildx multi-arch（qemu binfmt 交叉编译，见下方「交叉构建」）。
2. 本机已配置到 Mac mini 的 SSH 免密登录（`ssh qkaibo@10.2.130.9`）。
3. 源码位置（构建机）：
   - Multica：`/mnt/d/work/multica-fork`（**fork 分支**，含 Portal SSO 定制提交）
   - BspBuddy：`/mnt/d/work/BspBuddy/backend`
4. 网络限制：本网络无法直连 Docker Hub 与 `proxy.golang.org`，构建时需走镜像加速（见下）。

## 一键部署

```bash
# WSL 内执行
bash scripts/deploy/deploy.sh                     # 构建 + 部署全部
bash scripts/deploy/deploy.sh --skip-build        # 复用本地镜像，只重发/重启
bash scripts/deploy/deploy.sh --only bspbuddy     # 只部署 BspBuddy
bash scripts/deploy/deploy.sh --only multica      # 只部署 Multica
```

脚本流程：`docker buildx build` → `docker save` → `scp` → `docker load` → `docker compose up -d` → 健康检查（`/healthz` 与 `/api/health`）。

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
bash scripts/deploy/build-multica-arm64.sh    # → multica-backend:arm64
bash scripts/deploy/build-bspbuddy-arm64.sh   # → bspbuddy-backend:arm64
```

源码路径可用环境变量覆盖：`MULTICA_REPO`、`BSPBUDDY_REPO`。

### 2. 导出并传输镜像

```bash
docker save multica-backend:arm64 -o out/multica-backend-arm64.tar
docker save bspbuddy-backend:arm64 -o out/bspbuddy-backend-arm64.tar
scp out/*.tar qkaibo@10.2.130.9:~/tsbuddy-backend/
```

> `out/` 已加入 `.gitignore`，镜像 tar 不入库。

### 3. Mac 上加载镜像并启动

```bash
ssh qkaibo@10.2.130.9
cd ~/tsbuddy-backend
docker load -i multica-backend-arm64.tar
docker load -i bspbuddy-backend-arm64.tar
docker compose -f docker-compose.deploy.yml up -d
```

> 注意：macOS 非交互 SSH 会话默认 PATH 不含 `/usr/local/bin`，脚本内需先
> `export PATH=/usr/local/bin:/usr/bin:/bin:$PATH`。

### 4. 首次部署的环境变量

Mac 上需准备 `.env.multica` 与 `.env.bspbuddy`（模板在 `scripts/deploy/`）：

```bash
cp multica.env.example .env.multica   # 按需改密钥/邮件
cp bspbuddy.env.example .env.bspbuddy
```

首次可用 `setup-env-on-mac.sh` 的思路：随机生成 `POSTGRES_PASSWORD`、`APP_SECRET` 等并写入。
**务必修改默认密钥**（compose 对 `POSTGRES_PASSWORD` 使用 `:?` 校验，未设置会直接报错）。

### 5. 验证

```bash
ssh qkaibo@10.2.130.9 "docker compose -f ~/tsbuddy-backend/docker-compose.deploy.yml ps"

# 从本机访问
curl http://10.2.130.9:8080/healthz        # Multica
curl http://10.2.130.9:52020/api/health    # BspBuddy
```

## 故障排查速查

| 现象 | 原因 | 处理 |
|------|------|------|
| `docker buildx` 拉取 base 镜像超时 | Docker Hub 不可达 | `buildkitd.toml` 配 daocloud 镜像加速并重建 builder |
| `go mod download` 超时 | `proxy.golang.org` 不可达 | Dockerfile 已设 `ENV GOPROXY=https://goproxy.cn,direct` |
| `exec /app/.venv/bin/uvicorn: no such file or directory` | 从 builder 阶段 COPY venv 会破坏符号链接 | 使用单阶段 Dockerfile（venv 建在最终镜像内） |
| SSH 内 `docker: command not found` | macOS 非交互 shell PATH 不全 | 脚本内显式 `export PATH=/usr/local/bin:...` |
| PowerShell 下执行 `.sh` 变量被展开 | `$PATH` 等被 PowerShell 解析 | 用 `wsl -d ... -- bash script.sh` 或本地脚本文件避免内联 |
| compose 启动报 `POSTGRES_PASSWORD` 未设置 | env 文件缺失/变量名不一致 | 检查 `.env.multica` 存在且 compose 同名引用 |

## 常用文件清单

| 文件 | 作用 |
|------|------|
| `scripts/deploy/deploy.sh` | 一键部署入口（构建/传输/启动/验证） |
| `scripts/deploy/build-multica-arm64.sh` | 构建 Multica arm64 镜像 |
| `scripts/deploy/build-bspbuddy-arm64.sh` | 构建 BspBuddy arm64 镜像 |
| `scripts/deploy/multica-Dockerfile.arm64` | Multica 自定义 Dockerfile（goproxy.cn） |
| `scripts/deploy/bspbuddy-Dockerfile.arm64` | BspBuddy 单阶段 Dockerfile（清华 PyPI） |
| `scripts/deploy/docker-compose.deploy.yml` | 目标机编排（postgres+multica+bspbuddy） |
| `scripts/deploy/multica.env.example` | Multica 环境变量模板 |
| `scripts/deploy/bspbuddy.env.example` | BspBuddy 环境变量模板 |
| `scripts/deploy/buildkitd.toml` | BuildKit registry 镜像加速配置 |
| `~/tsbuddy-backend/`（Mac） | 部署目录：compose + env + 镜像 tar |
