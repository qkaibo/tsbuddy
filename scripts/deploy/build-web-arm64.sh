#!/usr/bin/env bash
# Build multica-web arm64 image from the fork checkout.
#
# 为什么必须从 fork 构建:
#   官方镜像 ghcr.io/multica-ai/multica-web:latest 不含 Portal Desktop 嵌入
#   所需的 portal_embed=1 处理（登录/onboarding 会错误提示「下载桌面版」）。
#   fork（multica-fork）的 586430990 / daac9efde 提交合入了该能力。
#
# 依赖:
#   - WSL 中已启用 buildx multi-arch builder + qemu binfmt
#   - multica-fork 位于 /mnt/d/work/multica-fork（可用 MULTICA_REPO 覆盖）
#
# 用法:
#   bash scripts/deploy/build-web-arm64.sh            # 构建
#   bash scripts/deploy/build-web-arm64.sh --skip-build # 跳过（仅打印结果）
set -euo pipefail

SKIP_BUILD=0
[ "${1:-}" = "--skip-build" ] && SKIP_BUILD=1

REPO="${MULTICA_REPO:-/mnt/d/work/multica-fork}"
cd "$REPO"

VERSION=$(git describe --tags 2>/dev/null || echo dev)
COMMIT=$(git rev-parse --short HEAD 2>/dev/null || echo unknown)
DATE=$(date -u '+%Y-%m-%dT%H:%M:%SZ')

echo "VERSION=$VERSION COMMIT=$COMMIT DATE=$DATE"
echo "REPO=$REPO"
echo "HEAD=$(git rev-parse --short HEAD 2>/dev/null || echo unknown)  $COMMIT"

if [ "$SKIP_BUILD" -eq 1 ]; then
  echo "==> 跳过构建，使用本地 multica-web:arm64"
else
  docker buildx build \
    --builder multi-arch \
    --platform linux/arm64 \
    -f Dockerfile.web \
    -t multica-web:arm64 \
    --build-arg NEXT_PUBLIC_APP_VERSION="$VERSION" \
    --progress=plain \
    -o type=docker \
    .
fi

echo "== build result =="
docker image inspect multica-web:arm64 --format '{{.Id}} {{.RepoTags}}' 2>&1 || true
