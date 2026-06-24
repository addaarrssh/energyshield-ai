#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

PYTHON_BIN="python3"
CODEX_PYTHON="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin/python3"
if [ -x "$CODEX_PYTHON" ]; then
  PYTHON_BIN="$CODEX_PYTHON"
fi

if [ ! -d ".venv" ]; then
  "$PYTHON_BIN" -m venv .venv
fi

.venv/bin/pip install -r backend/requirements.txt >/dev/null
if [ ! -d "node_modules" ]; then
  npm install >/dev/null
fi

cleanup() {
  jobs -p | while read -r pid; do
    kill "$pid" 2>/dev/null || true
  done
}
trap cleanup EXIT

echo "Starting EnergyShield AI API at http://127.0.0.1:8000"
PYTHONPATH=backend .venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000 &

echo "Starting EnergyShield AI dashboard at http://127.0.0.1:5173"
npm run dev -- --host 127.0.0.1 --port 5173
