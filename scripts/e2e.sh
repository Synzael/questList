#!/usr/bin/env bash
set -euo pipefail

LOG_FILE="${TMPDIR:-/tmp}/questlist-e2e.log"

env \
  -u NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY \
  -u CLERK_SECRET_KEY \
  -u NEXT_PUBLIC_CLERK_SIGN_IN_URL \
  -u NEXT_PUBLIC_CLERK_SIGN_UP_URL \
  -u NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL \
  -u NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL \
  pnpm dev --hostname 0.0.0.0 --port 3100 >"$LOG_FILE" 2>&1 &

server_pid=$!

cleanup() {
  kill "$server_pid" >/dev/null 2>&1 || true
}

trap cleanup EXIT

for _ in $(seq 1 60); do
  if curl -fsS http://127.0.0.1:3100 >/dev/null 2>&1; then
    sleep 2
    PLAYWRIGHT_MANUAL_SERVER=1 pnpm exec playwright test
    exit $?
  fi

  sleep 1
done

echo "Timed out waiting for Next.js dev server. Recent log output:" >&2
tail -80 "$LOG_FILE" >&2
exit 1
