#!/usr/bin/env bash
# Save multica-web arm64 image and ship to Mac mini.
#
# 注意:
#   - 构建请用 build-web-arm64.sh；本脚本只负责 save / 传输 / load / 重启。
#   - WSL 内 scp 经 /mnt/d 读大 tar 会卡死；优先用 cmd.exe 调 Windows 原生 scp。
#
# 用法:
#   bash scripts/deploy/deploy-web-arm64.sh   # save + 传输 + Mac 上 load 并重启
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
OUT="$HERE/out"
MAC="qkaibo@10.2.130.9"
NAME="multica-web"
TAR="$OUT/${NAME}-arm64.tar"

mkdir -p "$OUT"
echo "== save image =="
docker save "${NAME}:arm64" -o "$TAR"
ls -lh "$TAR"

echo "== scp to Mac =="
WIN_PATH=$(wslpath -w "$TAR" 2>/dev/null || echo "$TAR")
cmd.exe /c "scp \"${WIN_PATH}\" ${MAC}:/Users/qkaibo/tsbuddy-backend/ 2>nul" || scp "$TAR" "$MAC:/Users/qkaibo/tsbuddy-backend/"

echo "== load + recreate container on Mac =="
ssh "$MAC" "bash -lc '
  export PATH=/usr/local/bin:/usr/bin:/bin:\$PATH
  cd \$HOME/tsbuddy-backend
  docker load -i ${NAME}-arm64.tar
  docker compose -f docker-compose.deploy.yml up -d --no-deps --force-recreate ${NAME}
  sleep 10
  docker ps --filter name=tsbuddy-multica-web --format \"{{.Names}} | {{.Image}} | {{.Status}}\"
'"

echo "== health check =="
ssh "$MAC" "bash -lc '
  export PATH=/usr/local/bin:/usr/bin:/bin:\$PATH
  curl -sS -m 10 -o /dev/null -w \"web_http=%{http_code}\\n\" http://127.0.0.1:3000 || true
'"
echo "done"
