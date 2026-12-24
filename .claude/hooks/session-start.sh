#!/usr/bin/env bash
# Runs when a Claude Code session starts (local or cloud): installs
# dependencies once so lint, check, unit and e2e tests work immediately.
set -euo pipefail
cd "$(git rev-parse --show-toplevel 2>/dev/null || pwd)"

# npm writes this file last: an install cut short leaves the folder without it.
if [ ! -f node_modules/.package-lock.json ]; then
	npm ci --no-audit --no-fund >/dev/null
	echo "tempra: npm ci done"
fi
