#!/usr/bin/env bash
set -euo pipefail

if [ -f package.json ]; then
  npm install
fi

if [ -f apps/api/go.mod ]; then
  (cd apps/api && go mod tidy)
fi

if [ -f apps/worker/go.mod ]; then
  (cd apps/worker && go mod tidy)
fi
