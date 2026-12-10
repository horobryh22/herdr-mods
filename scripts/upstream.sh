#!/usr/bin/env bash
# Show what changed upstream in the shipped mods our clones come from.
# Baselines are in UPSTREAM.md ("| <clone> | <shipped> | <version> |" rows).
# Usage: scripts/upstream.sh [target-version]   (default: installed Herdr version)
set -euo pipefail

repo=$(cd "$(dirname "$0")/.." && pwd)
cache=${HERDR_UPSTREAM_CACHE:-$HOME/.cache/herdr-upstream}
target=${1:-$(plutil -extract CFBundleShortVersionString raw /Applications/Herdr.app/Contents/Info.plist)}

if [ -d "$cache/.git" ]; then git -C "$cache" fetch -q --tags origin; else git clone -q https://github.com/herdrdev/herdr-app.git "$cache"; fi

grep -E '^\| [a-z0-9-]+ \| [a-z0-9-]+ \| [0-9.]+ \|' "$repo/UPSTREAM.md" | while IFS='|' read -r _ clone shipped base _; do
  clone=$(xargs <<<"$clone"); shipped=$(xargs <<<"$shipped"); base=$(xargs <<<"$base")
  echo "== $clone (from $shipped $base -> $target)"
  if [ "$base" = "$target" ]; then echo "up to date"; continue; fi
  git -C "$cache" diff --stat "v$base" "v$target" -- "defaults/mods/$shipped" || echo "no tag v$base or v$target"
done
