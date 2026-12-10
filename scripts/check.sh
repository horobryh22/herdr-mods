#!/usr/bin/env bash
# Checks before finishing: herdr-app check per installed mod, unit tests, icon paths, app status.
# Run scripts/sync.sh first: herdr-app check reads the installed copy.
set -uo pipefail

repo=$(cd "$(dirname "$0")/.." && pwd)
home=${HERDR_APP_HOME:-$HOME/.config/herdr-app}
fail=0

for d in "$repo"/*/mods/*/; do
  d=${d%/}; m=$(basename "$d")
  if ! out=$(herdr-app check "$home/mods/$m" 2>&1) || ! grep -q "check passed" <<<"$out"; then
    echo "FAIL herdr-app check $m"; echo "$out" | tail -5; fail=1
  fi
  if ! diff -rq -x '*.d.ts' -x jsconfig.json -x .DS_Store "$d" "$home/mods/$m" >/dev/null 2>&1; then
    echo "FAIL $m: installed copy differs from repo (run scripts/sync.sh)"; fail=1
  fi
  # Literal mods/<name>/....svg paths must exist in the app home.
  for p in $(grep -rhoE 'mods/[a-z0-9-]+/[A-Za-z0-9_./-]+\.svg' "$d" --include='*.js' | sort -u); do
    [ -f "$home/$p" ] || { echo "FAIL $m: missing icon $p"; fail=1; }
  done
done

command -v node >/dev/null || { echo "FAIL node not on PATH (load nvm or add it)"; fail=1; }
if command -v node >/dev/null && ls "$repo"/tests/*.test.mjs >/dev/null 2>&1; then
  node --test "$repo"/tests/*.test.mjs 2>&1 | tail -15 | grep -qE '^# fail 0' || { echo "FAIL unit tests"; node --test "$repo"/tests/*.test.mjs 2>&1 | tail -30; fail=1; }
fi

status=$(herdr-app status 2>&1)
python3 -c 'import json,sys; s=json.loads(sys.argv[1]); sys.exit(1 if s.get("errors") else 0)' "$status" \
  || { echo "FAIL herdr-app status has errors"; echo "$status" | tail -20; fail=1; }
ls "$home"/*.error "$home"/layouts/*.error >/dev/null 2>&1 && { echo "FAIL refused files:"; ls "$home"/*.error "$home"/layouts/*.error 2>/dev/null; fail=1; }

[ $fail -eq 0 ] && echo "all checks passed"
exit $fail
