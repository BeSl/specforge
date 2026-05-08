#!/usr/bin/env bash
set -euo pipefail

if [ -f apps/api/go.mod ]; then
  (cd apps/api && go test ./...)
fi

if [ -f apps/worker/go.mod ]; then
  (cd apps/worker && go test ./...)
fi

if [ -f packages/sdd-core/go.mod ]; then
  (cd packages/sdd-core && go test ./...)
fi

if [ -f packages/sandbox-providers/go.mod ]; then
  (cd packages/sandbox-providers && go test ./...)
fi

if [ -f apps/web/package.json ] && [ -d apps/web/node_modules ]; then
  (cd apps/web && npm run build)
  (cd apps/web && npm run lint)
fi

if [ -f apps/api/cmd/specforge-api/main.go ]; then
  api_pid=""
  cleanup() {
    if [ -n "${api_pid}" ] && kill -0 "${api_pid}" 2>/dev/null; then
      kill "${api_pid}" 2>/dev/null || true
      wait "${api_pid}" 2>/dev/null || true
    fi
  }
  trap cleanup EXIT

  (
    cd apps/api
    SPECFORGE_API_PORT=18080 go run ./cmd/specforge-api
  ) >/tmp/specforge-api-healthcheck.log 2>&1 &
  api_pid=$!

  for _ in $(seq 1 20); do
    if curl --silent --fail --max-time 2 http://127.0.0.1:18080/healthz >/dev/null; then
      break
    fi
    sleep 1
  done

  curl --silent --fail --max-time 5 http://127.0.0.1:18080/healthz >/dev/null
fi
