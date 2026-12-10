#!/usr/bin/env bash
# Copy the mods and layouts of every item (<item>/mods/<mod>/, <item>/layouts/*.json) into the Herdr app home.
# Copies, never symlinks: Herdr hot-reloads a mod only when a file in its own folder changes.
# Usage: scripts/sync.sh [mod-name ...]   (no args: every mod and every layout)
set -euo pipefail

repo=$(cd "$(dirname "$0")/.." && pwd)
home=${HERDR_APP_HOME:-$HOME/.config/herdr-app}

mods=("$@")
if [ ${#mods[@]} -eq 0 ]; then
  for d in "$repo"/*/mods/*/; do mods+=("$(basename "$d")"); done
fi

for m in "${mods[@]}"; do
  src=$(ls -d "$repo"/*/mods/"$m" 2>/dev/null | head -1)
  dst="$home/mods/$m"
  [ -n "$src" ] && [ -f "$src/mod.json" ] || { echo "skip $m: no mod.json" >&2; exit 1; }
  if [ ! -d "$dst" ]; then
    # A folder Herdr first sees without mod.json gets docked into the shown layout.
    mkdir -p "$dst" && cp "$src/mod.json" "$dst/mod.json"
  fi
  rsync -a --delete --exclude '*.d.ts' --exclude jsconfig.json --exclude '.DS_Store' "$src/" "$dst/"
  echo "synced mod $m"
done

if [ $# -eq 0 ]; then
  for f in "$repo"/*/layouts/*.json; do
    [ -e "$f" ] || continue
    cp "$f" "$home/layouts/"
    echo "synced layout $(basename "$f")"
  done
fi
