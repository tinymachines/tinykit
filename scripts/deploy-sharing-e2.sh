#!/usr/bin/env bash
# The sharing engine's E2, TinyKit's deploy (the kit's docs/sharing-engine.md): TinyKit on the kit tag with one-tap
# Share by vignette and the template's /vignette/ rule (kit v0.3.218, Brad's go of 2026-11-23; v0.3.219, one tap on
# Share copies the vignette's link, Brad's word of 2026-11-24), its live NGINX file
# brought to that template. Run it after the kit's scripts/deploy-sharing-e2.sh --live has put the box's agent list in
# (/etc/nginx/conf.d/kit-agents.conf) and turned kit-cdn's previews on: this file's new lines read $kit_agent, which
# nginx -t refuses without the list. It stops at the first error.
#
#   scripts/deploy-sharing-e2.sh --dry-run [v0.3.219]   changes nothing; checks what it can, says whether the box's two
#                                                       parts are in, and prints the live NGINX file's exact diff
#   scripts/deploy-sharing-e2.sh [v0.3.219]             the real run, on Brad's word only
#
# The real run, in order:
#   1. the pin: kit pin <tag>, kit nginx (the repo's copy of the site file, from the new template), scripts/commit.sh on
#      those files alone (kit check on that commit, the push only on ALL OK). Nothing live yet.
#   2. the site: its folder copied to ~/.local/state/kit-deploys/<host>/<stamp>, then kit deploy (the build, the copy,
#      the API restarted and healthy, the live sw.js against the build). Share now makes vignettes (one tap copies the link).
#   3. NGINX: the live file copied to /etc/nginx/backups/, then kit setup --nginx (the template in, nginx -t, certbot
#      puts the certificate back, the old file back by itself if nginx or certbot refuse; only then the reload), then
#      kit nginx --diff --strict.
#   4. what each visitor gets now: a person at /vignette/ the app; a preview crawler kit-cdn's answer; a search crawler
#      and kit-cdn's own fetch the app; the old short links as before. Then one test vignette end to end (made, read as
#      a crawler and as a person, taken down, read as gone, its picture deleted), so none is left up.
#   5. kit live.
# A failure after step 2 or 3 puts back what changed by itself: the NGINX file (and a reload on it), and the site's
# folder. The pin commit stays pushed; TinyKit's API keeps the new kitapi, whose code is v0.3.217's (v0.3.219 changes only its version).
set -euo pipefail
cd "$(dirname "$0")/.."
DRY=""; [[ "${1:-}" == --dry-run ]] && { DRY=1; shift; }
TAG="${1:-v0.3.219}"
HOST=tinykit.tinymachines.ai
SITE="https://$HOST"
ROOT="/var/www/$HOST"
LIVE="/etc/nginx/sites-enabled/$HOST.nginx"
BACKUPS="$HOME/.local/state/kit-deploys/$HOST"
AGENTS=/etc/nginx/conf.d/kit-agents.conf
KITDIR="$HOME/projects/kit"
CDN=https://cdn.tinymachines.ai
KEYFILE="$HOME/.config/kit/cdn.key"
KIT=node_modules/.bin/kit
PREVIEW_UA="facebookexternalhit/1.1 Facebot Twitterbot/1.0"
SEARCH_UA="Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"
PERSON_UA="Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1"
put_back() {
  if [[ -n "${NGX:-}" ]]; then
    echo "deploy-sharing-e2: putting the NGINX file back from $NGX" >&2
    sudo cp -p "$NGX" "$LIVE" && sudo nginx -t && sudo systemctl reload nginx && echo "deploy-sharing-e2: the NGINX file is as it was, and nginx is back on it" >&2 \
      || echo "deploy-sharing-e2: the NGINX file could not be put back cleanly: look now (sudo nginx -t; the copy is $NGX)" >&2
  fi
  if [[ -n "${STAMP:-}" ]]; then
    echo "deploy-sharing-e2: putting the site's folder back from $BACKUPS/$STAMP" >&2
    rsync -a --delete "$BACKUPS/$STAMP/" "$ROOT/" && echo "deploy-sharing-e2: the site's folder is as it was" >&2
  fi
  [[ -n "${VID:-}" ]] && echo "deploy-sharing-e2: the test vignette $VID may still be up: take it down in Links" >&2
  return 0
}
die() { echo "deploy-sharing-e2: $*" >&2; [[ -n "${ARMED:-}" ]] && put_back; exit 1; }
step() { printf '\n== %s\n' "$*"; }
# a check can land during nginx's reload (mathematics' run, 2026-11-21): two more tries, two seconds apart
curl() { command curl --retry 2 --retry-all-errors --retry-delay 2 "$@"; }
# a status and kit-cdn's mark (x-kit-engine) as "200 preview"; this box's curl (7.81) cannot print a header with -w
answer() { command curl -s -o /dev/null -D - "$@" | tr -d '\r' | awk 'NR==1{c=$2} tolower($1)=="x-kit-engine:"{e=$2} END{print c, e}'; }
[[ "$TAG" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]] || die "give the kit tag, e.g. v0.3.219"

step "the tree is clean"
[[ -z "$(git status --porcelain)" ]] || { git status --short >&2; die "uncommitted changes here"; }

step "HEAD is pushed, and the check passed on it"
git fetch -q
[[ "$(git rev-parse HEAD)" == "$(git rev-parse '@{u}')" ]] || die "HEAD is not its remote branch (push it, or bring it up to date)"
HEAD=$(git rev-parse --short HEAD)
[[ -f out/check-ok && "$(cat out/check-ok)" == "$HEAD" ]] || die "out/check-ok says $(cat out/check-ok 2>/dev/null || echo nothing), not $HEAD"
grep -q '^data: strict$' app.yaml || die "app.yaml does not say data: strict"
grep -q '^nginx:' app.yaml || die "app.yaml has no nginx section"

step "the kit's $TAG is on origin, and the kit's checkout has its bin/ and src/ (the dry run writes the template from there)"
[[ -n "$(git ls-remote --tags git@github.com:tinymachines/kit.git "refs/tags/$TAG")" ]] || die "the kit has no $TAG on origin (the kit's scripts/deploy-sharing-e2.sh tags it)"
git -C "$KITDIR" fetch -q --tags origin
git -C "$KITDIR" rev-parse -q --verify "refs/tags/$TAG^{commit}" >/dev/null || die "$KITDIR has no tag $TAG"
[[ -z "$(git -C "$KITDIR" diff --name-only "$TAG" HEAD -- bin/ src/ package.json)" ]] || die "$KITDIR's bin/ or src/ is not $TAG's: the template it would write is not the tag's"
grep -q 'location ^~ /vignette/' "$KITDIR/bin/nginxconf.ts" || die "$KITDIR's template has no /vignette/ rule: it is not E2's"

step "the box's two parts (the kit's scripts/deploy-sharing-e2.sh --live)"
LISTED=no; sudo test -f "$AGENTS" && sudo grep -q 'map $http_user_agent $kit_agent' "$AGENTS" && LISTED=yes
PREVIEWS=$(answer -H "Host: $HOST" -A "$PREVIEW_UA" http://127.0.0.1:8135/vignette/kc000000 || true)
echo "the agent list at $AGENTS: $LISTED"
echo "kit-cdn's preview at a vignette never made: ${PREVIEWS:-no answer} (on: 404 preview)"
if [[ -z "$DRY" ]]; then
  [[ "$LISTED" == yes ]] || die "the agent list is not in: the kit's scripts/deploy-sharing-e2.sh --live $TAG first (nginx -t refuses this file without it)"
  [[ "$PREVIEWS" == "404 preview" ]] || die "kit-cdn's previews are off: the kit's scripts/deploy-sharing-e2.sh --live $TAG first"
fi

if [[ -n "$DRY" ]]; then
  step "what the pin would change"
  $KIT pin "$TAG" --dry-run
  step "what the live NGINX file will change (the live file -> $TAG's template, for this app's app.yaml)"
  DIFF=$(bun "$KITDIR/bin/kit.ts" nginx --diff 2>&1) || die "kit nginx --diff from $KITDIR failed: $DIFF"
  sed -n "/^== .*sites-enabled.*template today/,/^\$/p" <<<"$DIFF"
  grep -q "LOST" <<<"$DIFF" && { echo "$DIFF" >&2; die "the template would lose a location the live file has"; }
  echo
  echo "nginx -t: the kit's test/nginxconf.test.ts runs it on this template with the agent list (and sees it refused without);"
  echo "the real run's kit setup --nginx runs it on the real file with certbot's lines, and puts the old file back on a refusal"
  echo; echo "deploy-sharing-e2: --dry-run, stopped before the first change ($HEAD)"; exit 0
fi

step "1. the pin: kit pin $TAG, the repo's copy of the site file from its template, then scripts/commit.sh (kit check, the push on ALL OK)"
$KIT pin "$TAG"
[[ "v$(sed -nE 's/^  "version": "([0-9.]+)",?$/\1/p' node_modules/@tinymachines/kit/package.json)" == "$TAG" ]] || die "node_modules has another kit after kit pin"
$KIT nginx
grep -q 'location ^~ /vignette/' "deploy/$HOST.nginx" || die "deploy/$HOST.nginx has no /vignette/ rule after kit nginx"
PINNED=$(git status --porcelain | awk '{print $2}' | tr '\n' ' ')
echo "changed: $PINNED"
# shellcheck disable=SC2086
scripts/commit.sh -m "The kit at $TAG: Share by vignette, and /vignette/ passes a preview crawler to kit-cdn (the sharing engine's E2)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- $PINNED
HEAD=$(git rev-parse --short HEAD)
[[ "$(cat out/check-ok)" == "$HEAD" ]] || die "the check did not pass on the pin ($HEAD)"

step "2. the site: its folder copied, then kit deploy"
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
mkdir -p "$BACKUPS"
rsync -a "$ROOT/" "$BACKUPS/$STAMP/"
ls -1d "$BACKUPS"/*/ | sort | head -n -3 | xargs -r rm -rf --
echo "copied to $BACKUPS/$STAMP"
ARMED=1
trap 'echo "deploy-sharing-e2: stopped" >&2; put_back' ERR
bun run deploy

step "3. NGINX: the live file copied, kit setup --nginx (nginx -t, certbot, the old file back on a refusal, the reload), then --strict"
NGX="/etc/nginx/backups/$HOST.nginx.pre-sharing-e2-$STAMP"
sudo mkdir -p /etc/nginx/backups
sudo cp -p "$LIVE" "$NGX"
echo "copied to $NGX"
$KIT setup --nginx
$KIT nginx --diff --strict | tail -3

step "4. what each visitor gets at a vignette link"
S=$(answer -A "$PERSON_UA" "$SITE/vignette/kc000000/q"); [[ "$S" == "200 " ]] || die "a person at /vignette/kc000000/q got '$S', not the app's 200"
S=$(answer -A "$SEARCH_UA" "$SITE/vignette/kc000000"); [[ "$S" == "200 " ]] || die "a search crawler at /vignette/kc000000 got '$S', not the app's 200"
S=$(answer -A "kit-cdn share" "$SITE/vignette/kc000000"); [[ "$S" == "200 " ]] || die "kit-cdn's own fetch at /vignette/kc000000 got '$S', not the app's 200"
S=$(answer -A "$PREVIEW_UA" "$SITE/vignette/kc000000"); [[ "$S" == "404 preview" ]] || die "a preview crawler at a vignette never made got '$S', not kit-cdn's '404 preview'"
S=$(answer -A "$PREVIEW_UA" "$SITE/zoo"); [[ "$S" == "200 " ]] || die "a preview crawler at a plain page got '$S', not the app's 200"
SLUG=$(command curl -fsS -X POST -H 'content-type: application/json' -d "{\"url\":\"$SITE/\",\"lang\":\"en\",\"channels\":[\"copy\"]}" "$CDN/api/v1/share" | python3 -c 'import json,sys; print(json.load(sys.stdin)["links"]["copy"].rsplit("/",1)[1])')
S=$(command curl -s -o /dev/null -I -w '%{http_code}' "$CDN/s/$SLUG"); [[ "$S" == 307 ]] || die "the old short link /s/$SLUG answered $S to HEAD, not 307"
echo "a person, a search crawler and kit-cdn's own fetch get the app; a preview crawler kit-cdn's answer; the old short link /s/$SLUG 307"

step "4. one test vignette, end to end, then taken down and its picture deleted"
[[ -r "$KEYFILE" ]] || die "no CDN key at $KEYFILE to take the test vignette down with"
VID=$(command curl -fsS -X POST -H 'content-type: application/json' -H "origin: $SITE" -d "{\"url\":\"$SITE/zoo/buttons\",\"lang\":\"en\"}" "$CDN/api/v1/vignettes" | python3 -c 'import json,sys; print(json.load(sys.stdin)["id"])')
echo "made $VID"
HTML=$(command curl -fsS -A "$PREVIEW_UA" "$SITE/vignette/$VID/c")
python3 - "$HTML" "$SITE" "$VID" <<'PY' || die "the crawler's card at /vignette/$VID/c is not the vignette's"
import re, sys
html, site, vid = sys.argv[1:4]
m = lambda p: (re.search(rf'<meta (?:property|name)="{p}" content="([^"]*)"', html) or [None, ""])[1]
assert m("og:url") == f"{site}/vignette/{vid}/c", m("og:url")
assert m("og:title").startswith("Buttons"), m("og:title")
assert m("twitter:card") == "summary_large_image" and m("og:image").endswith(f"/vignettes/{vid}/card.png"), m("og:image")
assert f'<link rel="canonical" href="{site}/zoo/buttons">' in html
print(f'  og:title "{m("og:title")}", og:image {m("og:image")}')
PY
PIC=$(command curl -fsS -o /dev/null -w '%{http_code} %{content_type}' "$CDN/vignettes/$VID/card.png"); [[ "$PIC" == "200 image/png" ]] || die "the vignette's picture answered '$PIC'"
S=$(answer -A "$PERSON_UA" "$SITE/vignette/$VID/c"); [[ "$S" == "200 " ]] || die "a person at /vignette/$VID/c got '$S', not the app"
AUTH="Authorization: Bearer $(cat "$KEYFILE")"
S=$(command curl -s -o /dev/null -w '%{http_code}' -X DELETE -H @<(echo "$AUTH") "$CDN/api/v1/vignettes/$VID"); [[ "$S" == 204 ]] || die "taking $VID down answered $S"
S=$(answer -A "$PREVIEW_UA" "$SITE/vignette/$VID"); [[ "$S" == "410 preview" ]] || die "a crawler at $VID taken down got '$S', not '410 preview'"
S=$(command curl -s -o /dev/null -w '%{http_code}' -X DELETE -H @<(echo "$AUTH") "$CDN/api/v1/files/public/vignettes/$VID/card.png"); [[ "$S" == 204 ]] || die "deleting $VID's picture answered $S"
unset AUTH
echo "$VID: a crawler read its card, a person got the app; taken down (a crawler now gets 410) and its picture deleted"
VID=""

step "5. the live check (kit live)"
bun run live
trap - ERR; ARMED=""
echo; echo "deploy-sharing-e2: TinyKit on $TAG, live ($HEAD); its NGINX file is the template's with /vignette/; the old one is $NGX"
