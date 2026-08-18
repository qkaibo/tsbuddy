#!/usr/bin/env bash
# 一键部署 TsBuddy 后端到 Mac mini（qkaibo@10.2.130.9）
#
# 前置条件:
#   1. WSL 中已启用 buildx multi-arch builder + qemu binfmt（arm64 交叉构建）
#   2. 本机已配置到 Mac mini 的 SSH 密钥免密登录
#   3. 需要跨平台构建时，buildkitd.toml 已在 buildx builder 上生效（Docker Hub 不可达时走 daocloud 镜像加速）
#
# 流程: 构建 arm64 镜像 → save 成 tar → scp 到 Mac → docker load → compose up → 健康检查
#
# 注意:
#   - multica-web 必须从 multica-fork 构建（官方 ghcr.io 镜像不含 portal_embed 修复，
#     嵌入 Portal 时会错误提示「下载桌面版」）。构建入口: build-web-arm64.sh。
#   - WSL 内 scp 走 /mnt/d 读大镜像 tar 会极慢/卡死；本脚本特意先用 docker save 到
#     WSL 内 $OUT，再通过 Windows 侧 scp（cmd 调用）直传，避开 9P 挂载瓶颈。
#
# 用法:
#   bash scripts/deploy/deploy.sh            # 构建 + 部署全部
#   bash scripts/deploy/deploy.sh --skip-build  # 跳过构建，直接用现有本地镜像
#   bash scripts/deploy/deploy.sh --only bspbuddy   # 只部署 BspBuddy
#   bash scripts/deploy/deploy.sh --only multica    # 只部署 Multica backend + web
#   bash scripts/deploy/deploy.sh --only web        # 只部署 Multica Web
set -euo pipefail

MAC="qkaibo@10.2.130.9"
DEPLOY_DIR="/Users/qkaibo/tsbuddy-backend"
HERE="$(cd "$(dirname "$0")" && pwd)"
OUT="$HERE/out"
SKIP_BUILD=0
ONLY=""

for arg in "$@"; do
  case "$arg" in
    --skip-build) SKIP_BUILD=1 ;;
    --only=*) ONLY="${arg#--only=}" ;;
    --only) echo "--only 需要一个值: multica|web|bspbuddy|all" >&2; exit 1 ;;
  esac
done

# 从 WSL 内把镜像传到 Windows 侧的 out/（避免 WSL scp 经 /mnt/d 卡死）
# 返回镜像 tar 在 Windows 侧路径（如 /mnt/d/...，供后续 scp 用）
save_image() {
  local name="$1" dest="$OUT/${name}.tar"
  mkdir -p "$OUT"
  docker save "${name}:arm64" -o "$dest"
  ls -lh "$dest"
  echo "$dest"
}

deploy_one() {
  local name="$1" dfile="$2"
  local tar_in_wsl="$OUT/${name}.tar"

  if [ "$SKIP_BUILD" -ne 1 ]; then
    echo "==> 构建 ${name} (arm64)..."
    case "$name" in
      multica-backend)
        ( cd "${MULTICA_REPO:-/mnt/d/work/multica-fork}" && docker buildx build --platform linux/arm64 -f "$dfile" -t "${name}:arm64" -o type=docker . )
        ;;
      multica-web)
        ( cd "${MULTICA_REPO:-/mnt/d/work/multica-fork}" && docker buildx build --builder multi-arch --platform linux/arm64 -f "$dfile" -t "${name}:arm64" --build-arg NEXT_PUBLIC_APP_VERSION="$(git describe --tags 2>/dev/null || echo dev)" --progress=plain -o type=docker . )
        ;;
      bspbuddy-backend)
        ( cd "${BSPBUDDY_REPO:-/mnt/d/work/BspBuddy/backend}" && docker buildx build --platform linux/arm64 -f "$dfile" -t "${name}:arm64" -o type=docker . )
        ;;
    esac
  else
    echo "==> 跳过构建，使用本地 ${name}:arm64"
  fi

  echo "==> 导出 ${name} 镜像..."
  save_image "$name"

  echo "==> 传输到 $MAC ..."
  # WSL 内 scp 经 /mnt/d 读 tar 很慢；改用 cmd 调 Windows 原生 scp
  local win_path
  win_path=$(wslpath -w "$tar_in_wsl" 2>/dev/null || echo "$tar_in_wsl")
  cmd.exe /c "scp \"${win_path}\" ${MAC}:${DEPLOY_DIR}/ 2>nul" || scp "$tar_in_wsl" "$MAC:$DEPLOY_DIR/"

  echo "==> Mac 上 load 并重启 ${name} 容器..."
  ssh "$MAC" "bash -lc '
    set -euo pipefail
    export PATH=/usr/local/bin:/usr/bin:/bin:\$PATH
    cd \$HOME/tsbuddy-backend
    docker load -i ${name}-arm64.tar
    docker compose -f docker-compose.deploy.yml up -d --no-deps ${name}
  '"
  echo "==> ${name} 部署完成"
}

ssh "$MAC" "mkdir -p $DEPLOY_DIR"

# 传输 compose 与环境模板（首次部署时覆盖）
scp "$HERE/docker-compose.deploy.yml" "$MAC:$DEPLOY_DIR/"
scp "$HERE/multica.env.example" "$MAC:$DEPLOY_DIR/"
scp "$HERE/bspbuddy.env.example" "$MAC:$DEPLOY_DIR/"

# multica-web 与 multica-backend 用同一 fork 仓库与各自 Dockerfile
MULTICA_DFILE="$HERE/multica-Dockerfile.arm64"
WEB_DFILE="/mnt/d/work/multica-fork/Dockerfile.web"

case "$ONLY" in
  multica)
    deploy_one multica-backend "$MULTICA_DFILE"
    deploy_one multica-web "$WEB_DFILE"
    ;;
  web)
    deploy_one multica-web "$WEB_DFILE"
    ;;
  bspbuddy)
    deploy_one bspbuddy-backend "$HERE/bspbuddy-Dockerfile.arm64"
    ;;
  ""|all)
    deploy_one multica-backend "$MULTICA_DFILE"
    deploy_one multica-web "$WEB_DFILE"
    deploy_one bspbuddy-backend "$HERE/bspbuddy-Dockerfile.arm64"
    ;;
  *) echo "未知 --only 值: $ONLY" >&2; exit 1 ;;
esac

echo ""
echo "==> 验证健康状态..."
ssh "$MAC" "bash -lc '
  export PATH=/usr/local/bin:/usr/bin:/bin:\$PATH
  cd \$HOME/tsbuddy-backend
  docker compose -f docker-compose.deploy.yml ps
  echo
  curl -sS -m 10 http://127.0.0.1:8080/healthz || true
  echo
  curl -sS -m 10 -o /dev/null -w \"web_http=%{http_code}\n\" http://127.0.0.1:3000 || true
  echo
  curl -sS -m 10 http://127.0.0.1:52020/api/health || true
'"
echo ""
echo "全部完成。"
