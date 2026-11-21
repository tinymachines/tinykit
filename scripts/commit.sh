#!/usr/bin/env bash
# TinyKit's commit script (the kit's docs/sharing-engine.md, Commit scripts): kit commit, from the kit this app pins.
# The named paths committed, bun run check (kit check) on that commit, the push only on ALL OK; anything else changed
# in the tree refuses it.
#   scripts/commit.sh -m "what changed" -- PATH...
exec "$(dirname "$0")/../node_modules/.bin/kit" commit "$@"
