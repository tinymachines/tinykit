#!/usr/bin/env bash
# The sharing engine's chunk 2, TinyKit's deploy (the kit's docs/sharing-engine.md): TinyKit, the first app, moved to
# the kit tag that holds a vignette link on the cached shell, then deployed. Run it after the kit's own
# scripts/deploy-sharing-2.sh has pushed the tag. It stops at the first error.
# The one live thing it replaces is the site's folder, /var/www/tinykit.tinymachines.ai: it is copied first (the newest
# three copies kept), and the way back is printed if a later step fails. It changes no NGINX file, so there is no config
# to test; kit deploy waits for the API's health after restarting it, and checks the live sw.js against the build.
#   scripts/deploy-sharing-2.sh v0.3.208 [message-file]
set -euo pipefail
cd "$(dirname "$0")/.."
back() { [[ -n "${STAMP:-}" ]] && echo "deploy-sharing-2: the site folder before this deploy is in $BACKUPS/$STAMP; rsync -a --delete $BACKUPS/$STAMP/ $ROOT/ puts it back" >&2; return 0; }
die() { echo "deploy-sharing-2: $*" >&2; back; exit 1; }
step() { printf '\n== %s\n' "$*"; }
TAG="${1:-}"
[[ "$TAG" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]] || die "give the kit tag, e.g. v0.3.208"
MSG="${2:-}"
SITE=https://tinykit.tinymachines.ai
ROOT=/var/www/tinykit.tinymachines.ai
BACKUPS="$HOME/.local/state/kit-deploys/tinykit.tinymachines.ai"

step "the tree is clean"
[[ -z "$(git status --porcelain)" ]] || { git status --short >&2; die "uncommitted changes here"; }

step "HEAD is pushed"
git fetch -q
[[ "$(git rev-parse HEAD)" == "$(git rev-parse '@{u}')" ]] || die "HEAD is not its remote branch (push it, or bring it up to date)"

step "the kit has $TAG"
[[ -n "$(git ls-remote --tags git@github.com:tinymachines/kit.git "refs/tags/$TAG")" ]] || die "the kit has no tag $TAG (run the kit's scripts/deploy-sharing-2.sh first)"

step "move to $TAG (kit pin)"
node_modules/.bin/kit pin "$TAG"
mapfile -t CHANGED < <(git status --porcelain | cut -c4-)
if ((${#CHANGED[@]})); then
  step "commit, check and push the pin (scripts/commit.sh)"
  if [[ -n "$MSG" ]]; then scripts/commit.sh -F "$MSG" -- "${CHANGED[@]}"
  else scripts/commit.sh -m "The kit at $TAG (the sharing engine's chunk 2: kit commit, and a vignette link opens from the cached shell)" -- "${CHANGED[@]}"; fi
else
  echo "already on $TAG"
fi

step "the installed kit is $TAG, and the check passed on HEAD"
[[ "v$(sed -nE 's/^  "version": "([0-9.]+)",?$/\1/p' node_modules/@tinymachines/kit/package.json)" == "$TAG" ]] || die "node_modules has another kit"
HEAD=$(git rev-parse --short HEAD)
[[ -f out/check-ok && "$(cat out/check-ok)" == "$HEAD" ]] || die "out/check-ok says $(cat out/check-ok 2>/dev/null || echo nothing), not $HEAD"

step "copy the live site's folder"
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
mkdir -p "$BACKUPS"
rsync -a "$ROOT/" "$BACKUPS/$STAMP/"
ls -1d "$BACKUPS"/*/ | sort | head -n -3 | xargs -r rm -rf --
echo "copied to $BACKUPS/$STAMP"
trap 'echo "deploy-sharing-2: stopped" >&2; back' ERR

step "deploy (kit deploy: build, copy, the API restarted and healthy, the live sw.js against the build)"
bun run deploy

step "the live check (kit live)"
bun run live

step "the vignette rule is live"
SW=$(curl -fsS "$SITE/sw.js") || die "could not read $SITE/sw.js"
grep -q 'vignette' <<<"$SW" || die "the live sw.js has no vignette rule"
GOT=$(curl -s -o /dev/null -w '%{http_code} %{content_type}' "$SITE/vignette/check123")
[[ "$GOT" == "200 text/html"* ]] || die "$SITE/vignette/check123 answered $GOT, not 200 text/html"
echo "sw.js carries the rule; /vignette/check123 answers $GOT"
trap - ERR
echo; echo "deploy-sharing-2: TinyKit on $TAG, live ($HEAD)"
