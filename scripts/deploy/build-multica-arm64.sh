#!/usr/bin/env bash
# Build Multica backend arm64 image from the fork checkout.
# Uses a custom Dockerfile that routes go mod downloads through goproxy.cn
# because proxy.golang.org is unreachable from this network.
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
REPO="${MULTICA_REPO:-/mnt/d/work/multica-fork}"
DFILE="$HERE/multica-Dockerfile.arm64"
cd "$REPO"

VERSION=$(git describe --tags 2>/dev/null || echo dev)
COMMIT=$(git rev-parse --short HEAD 2>/dev/null || echo unknown)
DATE=$(date -u '+%Y-%m-%dT%H:%M:%SZ')

echo "VERSION=$VERSION COMMIT=$COMMIT DATE=$DATE"

docker buildx build \
  --platform linux/arm64 \
  -f "$DFILE" \
  -t multica-backend:arm64 \
  --build-arg VERSION="$VERSION" \
  --build-arg COMMIT="$COMMIT" \
  --build-arg DATE="$DATE" \
  -o type=docker .
