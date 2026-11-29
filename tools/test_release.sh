#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
python3 tools/validate_release.py --site .
node tests/privacy-model.test.cjs
node tests/quiz-generator.test.cjs
node tests/play-limits.test.cjs
python3 tests/v401_interactions.py
python3 tests/v401_erase_failure.py
python3 tests/upgrade_from_v203.py
python3 tests/http_smoke.py --site .
node tests/service-worker.test.cjs
if [ "${RUN_NATIVE_BROWSER_TESTS:-0}" = "1" ]; then python3 tests/v401_native.py; fi
