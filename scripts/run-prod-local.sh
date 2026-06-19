#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"

echo "Building frontend..."
cd "$ROOT/frontend"
npm install
npm run build

echo "Starting server on http://localhost:5001"
cd "$ROOT/backend"
FRONTEND_DIST="$ROOT/frontend/out" PORT=5001 python server.py
