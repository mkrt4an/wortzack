#!/bin/sh
# Smoke tests with a stub DOM. Usage: sh tests/run.sh
set -e
ROOT=$(cd "$(dirname "$0")/.." && pwd)
TMP=$(mktemp -d)
cp "$ROOT/index.html" "$TMP/vt-p10.html"
# tests unlock the locked sections
sed 's/const LOCKED *= *{[^}]*};*/const LOCKED = {};/' "$ROOT/index.html" > "$TMP/vt-test.html"
cp "$ROOT"/tests/*.js "$TMP/"
cd "$TMP"
for f in smoke*.js check*.js; do
  echo "== $f"; node "$f" | tail -3
done
