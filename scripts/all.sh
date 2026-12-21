#!/usr/bin/env bash
# CI gate used on Linux/macOS: build, validate, execute examples, render checks.
set -euo pipefail
cd "$(dirname "$0")/.."
node build/v3-merge.mjs
node build/v3-validate.mjs
node build/v3-progress.mjs
node build/v3-scorecard.mjs
node build/v3-preview.mjs
node tests/v3-examples.mjs
node tests/v3-static.mjs --all
echo "all gates passed"
