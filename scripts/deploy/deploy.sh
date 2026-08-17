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
# 用法:
#   bash scripts/deploy/deploy.sh            # 构建 + 部署全部
#   bash scripts/deploy/deploy.sh --skip-build  # 跳过构建，直接用现有本地镜像
#   bash scripts/deploy/deploy.sh --only bspbuddy   # 只部署 BspBuddy
#   bash scripts/deploy/deploy.sh --only multica    # 只部署 Multica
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
    --only) echo "--only 需要一个值: multica|bspbuddy|all" >&2; exit 1 ;;
  esac
done

deploy_one() {
  local name="$1" repo="$2" dfile="$3" tar="$OUT/${name}-arm64.tar"
  mkdir -p "$OUT"

  if [ "$SKIP_BUILD" -ne 1 ]; then
    echo "==> 构建 ${name} (arm64)..."
    ( cd "$repo" && docker buildx build --platform linux/arm64 -f "$dfile" -t "${name}:arm64" -o type=docker . )
  else
    echo "==> 跳过构建，使用本地 ${name}:arm64"
  fi

  echo "==> 导出 ${name} 镜像..."
  docker save "${name}:arm64" -o "$tar"
  ls -lh "$tar"

  echo "==> 传输到 $MAC ..."
  scp "$tar" "$MAC:$DEPLOY_DIR/"

  echo "==> Mac 上 load 并重启 ${name} 容器..."
  ssh "$MAC" "bash -c '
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

case "$ONLY" in
  multica) deploy_one multica-backend /mnt/d/work/multica-fork "$HERE/multica-Dockerfile.arm64" ;;
  bspbuddy) deploy_one bspbuddy-backend /mnt/d/work/BspBuddy/backend "$HERE/bspbuddy-Dockerfile.arm64" ;;
  ""|all)
    deploy_one multica-backend /mnt/d/work/multica-fork "$HERE/multica-Dockerfile.arm64"
    deploy_one bspbuddy-backend /mnt/d/work/BspBuddy/backend "$HERE/bspbuddy-Dockerfile.arm64"
    ;;
  *) echo "未知 --only 值: $ONLY" >&2; exit 1 ;;
esac

echo ""
echo "==> 验证健康状态..."
ssh "$MAC" "bash -c '
  export PATH=/usr/local/bin:/usr/bin:/bin:\$PATH
  cd \$HOME/tsbuddy-backend
  docker compose -f docker-compose.deploy.yml ps
  echo
  curl -sS -m 10 http://127.0.0.1:8080/healthz || true
  echo
  curl -sS -m 10 http://127.0.0.1:52020/api/health || true
'"
echo ""
echo "全部完成。"
