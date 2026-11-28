#!/usr/bin/env bash
set -e
cd -- "$(dirname -- "$0")/.."
if ! command -v node >/dev/null 2>&1; then
  echo 'Install Node.js 24 LTS from https://nodejs.org/ and run this script again.'
  exit 1
fi
exec node scripts/start-local.mjs "$@"
