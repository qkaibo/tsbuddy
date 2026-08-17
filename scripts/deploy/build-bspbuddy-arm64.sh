#!/usr/bin/env bash
# Build BspBuddy backend arm64 image.
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
REPO="${BSPBUDDY_REPO:-/mnt/d/work/BspBuddy/backend}"
DFILE="$HERE/bspbuddy-Dockerfile.arm64"
cd "$REPO"

docker buildx build \
  --platform linux/arm64 \
  -f "$DFILE" \
  -t bspbuddy-backend:arm64 \
  -o type=docker .
