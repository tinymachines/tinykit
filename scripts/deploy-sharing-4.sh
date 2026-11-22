#!/usr/bin/env bash
# The sharing engine's chunk 4, TinyKit's deploy (the kit's docs/sharing-engine.md): TinyKit on the kit tag that
# writes the copy files out beside /seo.json, with every page's words in them (app.yaml copy: strict), deployed. Run
# it after the kit's scripts/deploy-sharing-4.sh has pushed the tag and the pin is committed and pushed (by
# scripts/commit.sh, which checks it). It stops at the first error.
#
# The one live thing it replaces is the site's folder, /var/www/tinykit.tinymachines.ai: it is copied first (the
# newest three copies kept), and the way back is printed if a later step fails. It changes no NGINX file, so there is
# no config to test; kit deploy waits for the API's health after restarting it, and checks the live sw.js against
# the build. It ends with the copy files as a visitor gets them, and kit live.
# --dry-run stops before the first live change, having checked everything above it.
#   scripts/deploy-sharing-4.sh [--dry-run] [v0.3.210]
set -euo pipefail
cd "$(dirname "$0")/.."
DRY=""; [[ "${1:-}" == --dry-run ]] && { DRY=1; shift; }
TAG="${1:-v0.3.210}"
HOST=tinykit.tinymachines.ai
SITE="https://$HOST"
ROOT="/var/www/$HOST"
BACKUPS="$HOME/.local/state/kit-deploys/$HOST"
back() { [[ -n "${STAMP:-}" ]] && echo "deploy-sharing-4: the site folder before this deploy is in $BACKUPS/$STAMP; rsync -a --delete $BACKUPS/$STAMP/ $ROOT/ puts it back" >&2; return 0; }
die() { echo "deploy-sharing-4: $*" >&2; back; exit 1; }
step() { printf '\n== %s\n' "$*"; }
# a header check can land during nginx's reload (mathematics' run, 2026-11-21): two more tries, two seconds apart
curl() { command curl --retry 2 --retry-all-errors --retry-delay 2 "$@"; }
[[ "$TAG" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]] || die "give the kit tag, e.g. v0.3.210"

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

[[ -n "$DRY" ]] && { echo; echo "deploy-sharing-4: --dry-run, stopped before the first live change ($HEAD)"; exit 0; }

step "copy the live site's folder"
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
mkdir -p "$BACKUPS"
rsync -a "$ROOT/" "$BACKUPS/$STAMP/"
ls -1d "$BACKUPS"/*/ | sort | head -n -3 | xargs -r rm -rf --
echo "copied to $BACKUPS/$STAMP"
trap 'echo "deploy-sharing-4: stopped" >&2; back' ERR

step "deploy (kit deploy: build, the copy files written out, copy, the API restarted and healthy, the live sw.js against the build)"
bun run deploy

step "the copy files, as a visitor gets them"
SEO=$(curl -fsS "$SITE/seo.json") || die "could not read $SITE/seo.json"
for l in en es ja en-plain; do
  grep -q "\"$l\":\"/copy/$l.json\"" <<<"$SEO" || die "$SITE/seo.json does not name /copy/$l.json"
  GOT=$(curl -s -o /dev/null -w '%{http_code} %{content_type}' "$SITE/copy/$l.json")
  [[ "$GOT" == "200 application/json"* ]] || die "$SITE/copy/$l.json answered $GOT, not 200 application/json"
done
ES=$(curl -fsS "$SITE/copy/es.json") || die "could not read $SITE/copy/es.json"
grep -q '"app.pages./zoo/melt.title":"MeltKit"' <<<"$ES" || die "$SITE/copy/es.json lacks the MeltKit page's title"
echo "seo.json names en, es, ja and en-plain; each answers 200 application/json; es carries the keys that were missing"

step "the live check (kit live)"
bun run live
trap - ERR
echo; echo "deploy-sharing-4: TinyKit on $TAG, live ($HEAD)"
