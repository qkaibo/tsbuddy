#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
OUT="$ROOT/dist"
STAMP="$(date +%Y%m%d)"
rm -rf "$OUT"
mkdir -p "$OUT/assets"
mkdir -p "$OUT/downloads"
cp "$ROOT/index.html" "$ROOT/styles.css" "$OUT/"
if [ -d "$ROOT/assets" ]; then
  cp -R "$ROOT/assets/." "$OUT/assets/"
fi
cp -R "$ROOT/downloads/." "$OUT/downloads/"
ZIP="$ROOT/tsbuddy-website-$STAMP.zip"
rm -f "$ZIP"
(cd "$OUT" && zip -r "$ZIP" .)
echo "[website] done: $OUT"
echo "[website] zip:  $ZIP"
