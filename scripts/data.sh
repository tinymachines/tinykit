#!/usr/bin/env bash
# public/data/: the site's real data, from the kit's and the apps' local git logs and checkouts, at build time
# (scripts/data.ts; the apps are apps/*.yaml). Run by the kit's kit check and kit deploy before the build.
set -euo pipefail
cd "$(dirname "$0")/.."
export PATH="$HOME/.bun/bin:$PATH"
exec bun run scripts/data.ts
