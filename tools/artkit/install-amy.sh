#!/usr/bin/env bash
# Put artkit's prints into Amy.io and check it. Run on the server, from anywhere:
#   bash ~/projects/tinykit/tools/artkit/install-amy.sh            # install and check; commit is yours
#   bash ~/projects/tinykit/tools/artkit/install-amy.sh --rebuild  # rebuild every print from cuts/ first
# It copies prints/*.svg into amy-io/public/art/, sets "file" and "night" in src/art.json for each, redraws the
# placeholders and docs/images.md, then runs amy-io's check. Nothing is committed or deployed.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
AMY="${AMY_IO:-$HOME/projects/amy-io}"
[ -d "$AMY/src" ] || { echo "no amy-io checkout at $AMY (set AMY_IO)"; exit 1; }
cd "$HERE"
if [ "${1:-}" = "--rebuild" ]; then
  uv run artkit.py build
fi
uv run artkit.py install "$AMY"
cd "$AMY"
python3 scripts/art-placeholders.py
git status --short public/art src/art.json docs/images.md | head -80
bun run check
echo "Installed. Look at the site (bun run dev), then commit public/art, src/art.json, public/art/ph and docs/images.md."
