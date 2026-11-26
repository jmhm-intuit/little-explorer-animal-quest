#!/bin/sh
set -eu
cd "$(dirname "$0")"
if ! command -v python3 >/dev/null 2>&1; then
  echo "Python 3 is required. See README.md."
  read answer
  exit 1
fi
exec python3 start-local.py
