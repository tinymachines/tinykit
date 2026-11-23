#!/usr/bin/env bash
# The sharing engine's E1, TinyKit's deploy (the kit's docs/sharing-engine.md): TinyKit on the kit tag with the router
# for vignette links (kit v0.3.216, lib/vignette.ts, with v0.3.217's fix to the check's vignette step; Brad's go of
# 2026-11-22): at /vignette/<id> the shell asks the
# engine in kit-cdn which page the link stands for and opens it as shared, the address bar keeping the link's address.
# kit check and kit live open every TinyKit page by a vignette link, the engine's answer played by the check. Until
# kit-cdn's own part runs (on Brad's word) the engine has no vignettes, so a real link says it was never made here;
# none has been shared, since the Share panel keeps today's short links until E2.
# Run it after the kit's scripts/deploy-sharing-e1.sh has pushed the tag and the pin is committed and pushed (by
# scripts/commit.sh, which checks it). It stops at the first error.
#
# One live thing changes, copied first and the way back printed if a later step fails: the site's folder,
# /var/www/tinykit.tinymachines.ai (kit deploy: the pin's build), copied to
# ~/.local/state/kit-deploys/tinykit.tinymachines.ai/<stamp>, the newest three kept. The NGINX file is not changed:
# it is only read (kit nginx --diff --strict, which since v0.3.214 also fails on a location the template would lose).
# It ends with the headers and kit live.
# --dry-run stops before the first live change, having checked everything above it.
#   scripts/deploy-sharing-e1.sh [--dry-run] [v0.3.217]
set -euo pipefail
cd "$(dirname "$0")/.."
DRY=""; [[ "${1:-}" == --dry-run ]] && { DRY=1; shift; }
TAG="${1:-v0.3.217}"
HOST=tinykit.tinymachines.ai
SITE="https://$HOST"
ROOT="/var/www/$HOST"
BACKUPS="$HOME/.local/state/kit-deploys/$HOST"
KIT=node_modules/.bin/kit
back() {
  [[ -n "${STAMP:-}" ]] && echo "deploy-sharing-e1: the site folder before this deploy is in $BACKUPS/$STAMP; rsync -a --delete $BACKUPS/$STAMP/ $ROOT/ puts it back" >&2
  return 0
}
die() { echo "deploy-sharing-e1: $*" >&2; back; exit 1; }
step() { printf '\n== %s\n' "$*"; }
# a header check can land during nginx's reload (mathematics' run, 2026-11-21): two more tries, two seconds apart
curl() { command curl --retry 2 --retry-all-errors --retry-delay 2 "$@"; }
[[ "$TAG" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]] || die "give the kit tag, e.g. v0.3.217"

step "the tree is clean"
[[ -z "$(git status --porcelain)" ]] || { git status --short >&2; die "uncommitted changes here"; }

step "HEAD is pushed"
git fetch -q
[[ "$(git rev-parse HEAD)" == "$(git rev-parse '@{u}')" ]] || die "HEAD is not its remote branch (push it, or bring it up to date)"

step "the installed kit is $TAG, and the check passed on HEAD"
[[ "v$(sed -nE 's/^  "version": "([0-9.]+)",?$/\1/p' node_modules/@tinymachines/kit/package.json)" == "$TAG" ]] || die "node_modules has another kit (kit pin $TAG, then scripts/commit.sh)"
grep -q "kit.git#$TAG" package.json || die "package.json does not pin $TAG"
HEAD=$(git rev-parse --short HEAD)
[[ -f out/check-ok && "$(cat out/check-ok)" == "$HEAD" ]] || die "out/check-ok says $(cat out/check-ok 2>/dev/null || echo nothing), not $HEAD"
grep -q '^copy: strict$' app.yaml || die "app.yaml does not say copy: strict"
grep -q '^data: strict$' app.yaml || die "app.yaml does not say data: strict"
[[ -f node_modules/@tinymachines/kit/bin/vignette.ts && -f node_modules/@tinymachines/kit/src/lib/vignette.ts ]] || die "the installed kit has no vignette router: it is not E1's"

step "the NGINX file, read only: the template, the repo's copy and the live file say the same, nothing lost"
$KIT nginx --diff --strict | tail -3

[[ -n "$DRY" ]] && { echo; echo "deploy-sharing-e1: --dry-run, stopped before the first live change ($HEAD)"; exit 0; }

step "copy the live site's folder"
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
mkdir -p "$BACKUPS"
rsync -a "$ROOT/" "$BACKUPS/$STAMP/"
ls -1d "$BACKUPS"/*/ | sort | head -n -3 | xargs -r rm -rf --
echo "copied to $BACKUPS/$STAMP"
trap 'echo "deploy-sharing-e1: stopped" >&2; back' ERR

step "deploy the site (kit deploy: build, the copy files written out, copy, the API restarted and healthy, the live sw.js against the build)"
bun run deploy

step "a vignette link gets the app's shell as HTML, with a 200 (no redirect, no 404); the pages of their own answer as pages; /seo.json is still no-cache"
H=$(curl -sS -o /dev/null -D - "$SITE/vignette/kc000000/q") || die "could not read $SITE/vignette/kc000000/q"
grep -qE '^HTTP/[0-9.]+ 200' <<<"$H" || die "$SITE/vignette/kc000000/q did not answer 200: $(head -1 <<<"$H")"
grep -qi '^content-type: text/html' <<<"$H" || die "$SITE/vignette/kc000000/q is not served as HTML"
N=0
for f in $(cd dist && find . -name '*.html' ! -path ./index.html | sed 's#^\.##' | sort); do
  H=$(curl -fsS -o /dev/null -D - "$SITE$f") || die "could not read $SITE$f"
  grep -qi '^content-type: text/html' <<<"$H" || die "$SITE$f is not served as HTML"
  N=$((N+1))
done
H=$(curl -fsS -o /dev/null -D - "$SITE/seo.json") || die "could not read $SITE/seo.json"
grep -qi '^cache-control: no-cache' <<<"$H" || die "$SITE/seo.json is not sent no-cache"
echo "$N pages of their own answer as HTML; /seo.json is no-cache"

step "the live check (kit live, with the vignette step)"
bun run live
trap - ERR
echo; echo "deploy-sharing-e1: TinyKit on $TAG, live ($HEAD); NGINX and kit-cdn unchanged"
