#!/usr/bin/env bash
# The sharing engine's chunk 5, TinyKit's deploy (the kit's docs/sharing-engine.md): TinyKit on the kit tag where each
# page declares its data and its default state (app.yaml data: strict), deployed; and, on Brad's go of 2026-11-21, the
# copy files asked for again each visit (app.yaml nginx no_cache: /copy/), which changes the live NGINX file as
# chunk 3's deploy did. Run it after the kit's scripts/deploy-sharing-5.sh has pushed the tag and the pin is committed
# and pushed (by scripts/commit.sh, which checks it). It stops at the first error.
#
# Two live things change, each copied first and the way back printed if a later step fails:
#   - the site's folder, /var/www/tinykit.tinymachines.ai (kit deploy: the pin's build), copied to
#     ~/.local/state/kit-deploys/tinykit.tinymachines.ai/<stamp>, the newest three kept;
#   - the NGINX file, /etc/nginx/sites-enabled/tinykit.tinymachines.ai.nginx, copied to /etc/nginx/backups/ (outside
#     sites-enabled: nginx reads every file there). kit setup --nginx then puts the template in, runs nginx -t, has
#     certbot put the certificate back on it, and puts the old file back itself if nginx or certbot refuse; only then
#     is nginx reloaded.
# It ends with kit nginx --diff --strict (the template, the repo's copy and the live file say the same), the headers,
# each page's reads in /seo.json as the engine gets them, and kit live (which opens every page at its default state).
# --dry-run stops before the first live change, having checked everything above it and printed the live file's diff.
#   scripts/deploy-sharing-5.sh [--dry-run] [v0.3.211]
set -euo pipefail
cd "$(dirname "$0")/.."
DRY=""; [[ "${1:-}" == --dry-run ]] && { DRY=1; shift; }
TAG="${1:-v0.3.211}"
HOST=tinykit.tinymachines.ai
SITE="https://$HOST"
ROOT="/var/www/$HOST"
LIVE="/etc/nginx/sites-enabled/$HOST.nginx"
BACKUPS="$HOME/.local/state/kit-deploys/$HOST"
KIT=node_modules/.bin/kit
back() {
  [[ -n "${STAMP:-}" ]] && echo "deploy-sharing-5: the site folder before this deploy is in $BACKUPS/$STAMP; rsync -a --delete $BACKUPS/$STAMP/ $ROOT/ puts it back" >&2
  [[ -n "${NGX:-}" ]] && echo "deploy-sharing-5: the NGINX file before this deploy is $NGX; sudo cp -p $NGX $LIVE && sudo nginx -t && sudo systemctl reload nginx puts it back" >&2
  return 0
}
die() { echo "deploy-sharing-5: $*" >&2; back; exit 1; }
step() { printf '\n== %s\n' "$*"; }
# a header check can land during nginx's reload (mathematics' run, 2026-11-21): two more tries, two seconds apart
curl() { command curl --retry 2 --retry-all-errors --retry-delay 2 "$@"; }
[[ "$TAG" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]] || die "give the kit tag, e.g. v0.3.211"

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

step "app.yaml's nginx section names /copy/, and deploy/$HOST.nginx is the template's"
grep -qE '^  no_cache: \[.*/copy/.*\]' app.yaml || die "app.yaml's nginx no_cache does not name /copy/"
DIFF=$($KIT nginx --diff 2>&1) || die "kit nginx --diff failed: $DIFF"
grep -q "deploy/$HOST.nginx -> the kit's template today (what kit nginx would change): the same" <<<"$DIFF" || { echo "$DIFF" >&2; die "deploy/$HOST.nginx is not the template's (kit nginx, then scripts/commit.sh)"; }
grep -q 'location /copy/ { add_header Cache-Control "no-cache" always;' "deploy/$HOST.nginx" || die "deploy/$HOST.nginx does not send /copy/ no-cache"

step "what the live file will change (the live file -> the template)"
sed -n "/^== .*sites-enabled.*template today/,/^\$/p" <<<"$DIFF" | cut -c1-220

[[ -n "$DRY" ]] && { echo; echo "deploy-sharing-5: --dry-run, stopped before the first live change ($HEAD)"; exit 0; }

step "copy the live site's folder"
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
mkdir -p "$BACKUPS"
rsync -a "$ROOT/" "$BACKUPS/$STAMP/"
ls -1d "$BACKUPS"/*/ | sort | head -n -3 | xargs -r rm -rf --
echo "copied to $BACKUPS/$STAMP"
trap 'echo "deploy-sharing-5: stopped" >&2; back' ERR

step "deploy the site (kit deploy: build, the copy files written out, copy, the API restarted and healthy, the live sw.js against the build)"
bun run deploy

step "copy the live NGINX file"
NGX="/etc/nginx/backups/$HOST.nginx.pre-sharing-5-$STAMP"
sudo mkdir -p /etc/nginx/backups
sudo cp -p "$LIVE" "$NGX"
echo "copied to $NGX"

step "the template in, nginx -t, the certificate back on it, the reload (kit setup --nginx)"
$KIT setup --nginx

step "the template, the repo's copy and the live file say the same (kit nginx --diff --strict)"
$KIT nginx --diff --strict

step "the headers: /copy/ and /data/ asked for again each visit, the rest as before"
for u in /copy/en.json /copy/es.json /data/apps.json; do
  H=$(curl -fsS -o /dev/null -D - "$SITE$u") || die "could not read $SITE$u"
  grep -qi '^cache-control: no-cache' <<<"$H" || die "$SITE$u is not sent no-cache"
done
H=$(curl -fsS -o /dev/null -D - "$SITE/assets/$(ls dist/assets | grep -m1 '\.js$')") || die "could not read a built file"
grep -qi '^cache-control: public, max-age=31536000, immutable' <<<"$H" || die "built files are no longer sent immutable"
GOT=$(curl -s -o /dev/null -w '%{http_code}' "$SITE/.well-known/acme-challenge/none")
[[ "$GOT" == 404 ]] || die "the challenge folder answered $GOT, not 404 from /var/www/html"
GOT=$(curl -s -o /dev/null -w '%{http_code} %{redirect_url}' "http://$HOST/")
[[ "$GOT" == "301 $SITE/" ]] || die "http://$HOST/ answered $GOT, not a 301 to $SITE/"
echo "/copy/ and /data/ are no-cache; built files immutable; the challenge folder is /var/www/html's; port 80 sends the rest to https"

step "each page's reads, as the engine gets them"
SEO=$(curl -fsS "$SITE/seo.json") || die "could not read $SITE/seo.json"
grep -q '"reads":\["/data/apps.json"\]' <<<"$SEO" || die "$SITE/seo.json does not carry the home page's reads"
grep -q '"reads":\["/data/activity.json","/api/v1/health"\]' <<<"$SEO" || die "$SITE/seo.json does not carry the zoo's reads"
echo "seo.json carries each page's reads"

step "the live check (kit live: every page at its default state, its reads declared)"
bun run live
trap - ERR
echo; echo "deploy-sharing-5: TinyKit on $TAG, live ($HEAD); its NGINX file is the template's with /copy/ no-cache; the old one is $NGX"
