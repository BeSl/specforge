#!/usr/bin/env bash
set -euo pipefail

if [ -f apps/api/go.mod ]; then
  (cd apps/api && go test ./...)
fi

if [ -f apps/worker/go.mod ]; then
  (cd apps/worker && go test ./...)
fi
