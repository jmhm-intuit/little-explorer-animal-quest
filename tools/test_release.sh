#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
python3 tools/validate_release.py --site .
node tests/quiz-generator.test.cjs
python3 tests/v307_interactions.py
python3 tests/upgrade_from_v203.py
python3 tests/http_smoke.py --site .
node tests/service-worker.test.cjs
if [ "${RUN_NATIVE_BROWSER_TESTS:-0}" = "1" ]; then python3 tests/browser_smoke.py --site .; fi
