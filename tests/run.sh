#!/usr/bin/env sh
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
PORT=${PORT:-8765}
BROWSER=${BROWSER:-google-chrome}
SERVER_LOG=$(mktemp)
PROFILE=$(mktemp -d)

cleanup() {
  if [ -n "${SERVER_PID:-}" ]; then kill "$SERVER_PID" 2>/dev/null || true; fi
  rm -rf "$PROFILE" "$SERVER_LOG"
}
trap cleanup EXIT INT TERM

cd "$ROOT"
python3 -m http.server "$PORT" --bind 127.0.0.1 >"$SERVER_LOG" 2>&1 &
SERVER_PID=$!

attempt=0
until curl -sSf "http://127.0.0.1:$PORT/tests/core.html" >/dev/null 2>&1; do
  attempt=$((attempt + 1))
  if [ "$attempt" -gt 50 ]; then
    echo "server did not start" >&2
    cat "$SERVER_LOG" >&2
    exit 1
  fi
  sleep 0.1
done

status=0
run_suite() {
  name=$1
  page=$2
  budget=$3
  output=$("$BROWSER" --headless=new --disable-gpu --no-sandbox --user-data-dir="$PROFILE" \
    --virtual-time-budget="$budget" --dump-dom "http://127.0.0.1:$PORT/tests/$page" 2>/dev/null || true)
  summary=$(printf '%s' "$output" | grep -o 'data-pass="[0-9]*" data-fail="[0-9]*" data-total="[0-9]*"' | head -n 1)
  if [ -z "$summary" ]; then
    echo "$name: FAILED to run" >&2
    status=1
    return
  fi
  passed=$(printf '%s' "$summary" | sed -n 's/.*data-pass="\([0-9]*\)".*/\1/p')
  failed=$(printf '%s' "$summary" | sed -n 's/.*data-fail="\([0-9]*\)".*/\1/p')
  total=$(printf '%s' "$summary" | sed -n 's/.*data-total="\([0-9]*\)".*/\1/p')
  echo "$name: $passed/$total passed, $failed failed"
  if [ "$failed" != "0" ] || [ "$total" = "0" ]; then
    status=1
    printf '%s' "$output" | grep -o 'class="fail">[^<]*' | sed 's/class="fail">/  FAIL /' >&2
  fi
}

run_suite core core.html 12000
run_suite browser browser.html 25000

exit "$status"
