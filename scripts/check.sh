#!/usr/bin/env bash
# check.sh - the fast check the AQUA gate runs once every section 5 box is closed.
# Typecheck plus the static gates: about 15 seconds, no build and no browser, so it can run at every stop.
# The build, the bundle budgets and the browser shards stay in .github/workflows/ci.yml.
# Must work from a fresh clone.
set -euo pipefail
cd "$(dirname "$0")/../app"

node -e 'const [a,b]=process.versions.node.split(".").map(Number); if(a<22||(a===22&&b<18)){console.error("check.sh: Node "+process.versions.node+" is too old, the static gates need 22.18 or later");process.exit(1)}'
[ -d node_modules ] || npm ci --no-audit --no-fund

npm run typecheck
npm run verify:static
echo "check.sh: typecheck and static gates passed"
