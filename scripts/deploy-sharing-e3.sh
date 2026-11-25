#!/usr/bin/env bash
# The sharing engine's E3, TinyKit's deploy (the kit's docs/sharing-engine.md): TinyKit as the first app whose share
# pictures are drawn from its own card template (sharing/card.svg; home's agent section is sharing/home.html), whose
# pages' words for the agent page are the ones kit check sees them show (kit v0.3.222), and whose live NGINX file gains the
# template's search rule, so a search or AI crawler at one of its pages gets the agent page from kit-cdn. The pin to
# the kit tag and those files are already one checked, pushed commit (kit check ALL OK on it). Run it after the kit's
# scripts/deploy-sharing-e3.sh --live has started kit-render and turned kit-cdn's templates and agent pages on. It
# stops at the first error.
#
#   scripts/deploy-sharing-e3.sh --dry-run [v0.3.220]   changes nothing; checks what it can, says whether the box's two
#                                                       parts are in, and prints the live NGINX file's exact diff
#   scripts/deploy-sharing-e3.sh [v0.3.220]             the real run, on Brad's word only
#
# The real run, in order:
#   1. the site: its folder copied to ~/.local/state/kit-deploys/<host>/<stamp>, then kit deploy (the build with
#      /sharing/ and the copy files, the copy, the API restarted and healthy, the live sw.js against the build).
#   2. NGINX: the live file copied to /etc/nginx/backups/, then kit setup --nginx (the template in, nginx -t, certbot
#      puts the certificate back, the old file back by itself if nginx or certbot refuse; only then the reload), then
#      kit nginx --diff --strict.
#   3. what each visitor gets: a person and a preview crawler at a page the app; a search crawler at a page the agent
#      page, its words held to the copy files; at a file and an address not in the table the app's files. Then one test
#      vignette end to end with its card drawn by the template (made, read as a crawler, a search crawler and a person,
#      taken down, read as gone, its picture deleted), so none is left up.
#   4. kit live.
# A failure after step 1 or 2 puts back what changed by itself: the NGINX file (and a reload on it), and the site's
# folder.
set -euo pipefail
cd "$(dirname "$0")/.."
DRY=""; [[ "${1:-}" == --dry-run ]] && { DRY=1; shift; }
TAG="${1:-v0.3.222}"
HOST=tinykit.tinymachines.ai
SITE="https://$HOST"
ROOT="/var/www/$HOST"
LIVE="/etc/nginx/sites-enabled/$HOST.nginx"
BACKUPS="$HOME/.local/state/kit-deploys/$HOST"
KITDIR="$HOME/projects/kit"
CDN=https://cdn.tinymachines.ai
KEYFILE="$HOME/.config/kit/cdn.key"
KIT=node_modules/.bin/kit
PREVIEW_UA="facebookexternalhit/1.1 Facebot Twitterbot/1.0"
SEARCH_UA="Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"
PERSON_UA="Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1"
put_back() {
  if [[ -n "${NGX:-}" ]]; then
    echo "deploy-sharing-e3: putting the NGINX file back from $NGX" >&2
    sudo cp -p "$NGX" "$LIVE" && sudo nginx -t && sudo systemctl reload nginx && echo "deploy-sharing-e3: the NGINX file is as it was, and nginx is back on it" >&2 \
      || echo "deploy-sharing-e3: the NGINX file could not be put back cleanly: look now (sudo nginx -t; the copy is $NGX)" >&2
  fi
  if [[ -n "${STAMP:-}" ]]; then
    echo "deploy-sharing-e3: putting the site's folder back from $BACKUPS/$STAMP" >&2
    rsync -a --delete "$BACKUPS/$STAMP/" "$ROOT/" && echo "deploy-sharing-e3: the site's folder is as it was" >&2
  fi
  [[ -n "${VID:-}" ]] && echo "deploy-sharing-e3: the test vignette $VID may still be up: take it down in Links" >&2
  return 0
}
die() { echo "deploy-sharing-e3: $*" >&2; [[ -n "${ARMED:-}" ]] && put_back; exit 1; }
step() { printf '\n== %s\n' "$*"; }
curl() { command curl --retry 2 --retry-all-errors --retry-delay 2 "$@"; }
# a status and one header (x-kit-engine unless named) as "200 agent"; this box's curl (7.81) cannot print a header with -w
answer() { local h=x-kit-engine; [[ "${1:-}" == --header ]] && { h="$2"; shift 2; }; command curl -s -o /dev/null -D - "$@" | tr -d '\r' | awk -v h="$h:" 'NR==1{c=$2} tolower($1)==h{e=$2} END{print c, e}'; }
[[ "$TAG" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]] || die "give the kit tag, e.g. v0.3.220"

step "the tree is clean"
[[ -z "$(git status --porcelain)" ]] || { git status --short >&2; die "uncommitted changes here"; }

step "HEAD is pushed, pinned to $TAG, and the check passed on it"
git fetch -q
[[ "$(git rev-parse HEAD)" == "$(git rev-parse '@{u}')" ]] || die "HEAD is not its remote branch (push it, or bring it up to date)"
HEAD=$(git rev-parse --short HEAD)
[[ -f out/check-ok && "$(cat out/check-ok)" == "$HEAD" ]] || die "out/check-ok says $(cat out/check-ok 2>/dev/null || echo nothing), not $HEAD"
grep -qE "\"@tinymachines/kit\": \"[^\"]*#$TAG\"" package.json || die "package.json does not pin the kit at $TAG"
[[ "v$(sed -nE 's/^  "version": "([0-9.]+)",?$/\1/p' node_modules/@tinymachines/kit/package.json)" == "$TAG" ]] || die "node_modules has another kit than $TAG (bun install)"
grep -q '@kit_search' "deploy/$HOST.nginx" || die "deploy/$HOST.nginx has no search rule (kit nginx)"
[[ -f sharing/card.svg ]] || die "no sharing/card.svg"
grep -q 'sharing: { method: "template"' src/app.config.ts || die "src/app.config.ts does not draw by template"

step "the kit's $TAG is on origin, and the kit's checkout has its bin/ and src/ (the dry run writes the template from there)"
[[ -n "$(git ls-remote --tags git@github.com:tinymachines/kit.git "refs/tags/$TAG")" ]] || die "the kit has no $TAG on origin (the kit's scripts/deploy-sharing-e3.sh tags it)"
git -C "$KITDIR" fetch -q --tags origin
git -C "$KITDIR" rev-parse -q --verify "refs/tags/$TAG^{commit}" >/dev/null || die "$KITDIR has no tag $TAG"
[[ -z "$(git -C "$KITDIR" diff --name-only "$TAG" HEAD -- bin/ src/ package.json)" ]] || die "$KITDIR's bin/ or src/ is not $TAG's: the template it would write is not the tag's"

step "the box's two parts (the kit's scripts/deploy-sharing-e3.sh --live)"
RENDERER=$(command curl -s -o /dev/null -w '%{http_code}' --max-time 3 http://127.0.0.1:8136/health || true)
AGENTPG=$(answer -H "Host: $HOST" -A "$SEARCH_UA" http://127.0.0.1:8135/_kit/agent/zoo || true)
echo "kit-render's health on 127.0.0.1:8136: ${RENDERER:-no answer} (on: 200)"
echo "kit-cdn's agent page of /zoo: ${AGENTPG:-no answer} (on: 200 agent)"
if [[ -z "$DRY" ]]; then
  [[ "$RENDERER" == 200 ]] || die "kit-render is not running: the kit's scripts/deploy-sharing-e3.sh --live $TAG first"
  [[ "$AGENTPG" == "200 agent" ]] || die "kit-cdn's agent pages are off: the kit's scripts/deploy-sharing-e3.sh --live $TAG first"
fi

if [[ -n "$DRY" ]]; then
  step "what the live site will change: the build's /sharing/ and copy files against what is served now"
  # the status and the type: today a missing file is answered by the app's shell (200 text/html), which is not the file
  for f in sharing/*; do
    S=$(command curl -s -o /dev/null -w '%{http_code} %{content_type}' "$SITE/$f"); echo "  /$f: now $S; after the deploy 200 with its own type"
  done
  step "what a search crawler gets now at a page (the app's shell, until this deploy)"
  S=$(answer -A "$SEARCH_UA" "$SITE/zoo"); echo "  $SITE/zoo as Googlebot: '$S' (after: '200 agent')"
  step "what the live NGINX file will change (the live file -> $TAG's template, for this app's app.yaml and page table)"
  DIFF=$(bun "$KITDIR/bin/kit.ts" nginx --diff 2>&1) || die "kit nginx --diff from $KITDIR failed: $DIFF"
  sed -n "/^== .*sites-enabled.*template today/,/^\$/p" <<<"$DIFF"
  grep -q "LOST" <<<"$DIFF" && { echo "$DIFF" >&2; die "the template would lose a location the live file has"; }
  step "nginx -t on the box's whole configuration with the new site file in (a copy; nothing under /etc changes)"
  T=$(mktemp -d)
  for f in /etc/nginx/*; do [[ "$(basename "$f")" == nginx.conf || "$(basename "$f")" == sites-enabled ]] || ln -s "$f" "$T/$(basename "$f")"; done
  mkdir "$T/sites-enabled"
  for f in /etc/nginx/sites-enabled/*; do [[ "$f" == "$LIVE" ]] || ln -s "$f" "$T/sites-enabled/$(basename "$f")"; done
  # the new file as kit setup --nginx would put it: the template, with the live file's certbot lines
  python3 - "$LIVE" "deploy/$HOST.nginx" "$T/sites-enabled/$HOST.nginx" <<'PY' || die "could not lay certbot's lines over the template"
import re, sys
live, repo, out = (open(sys.argv[1]).read() if False else None), open(sys.argv[2]).read(), sys.argv[3]
import subprocess
live = subprocess.run(["sudo", "cat", sys.argv[1]], capture_output=True, text=True, check=True).stdout
# certbot's lines in the live file: the 443 listens and the ssl lines of the first server, and its redirect server
cert = [l for l in live.splitlines() if "# managed by Certbot" in l and not l.strip().startswith(("if ", "return ", "}", "server", "listen 80", "server_name"))]
first = repo.index("server {") + len("server {")
new = repo[:first] + "\n" + "\n".join(cert) + repo[first:]
open(out, "w").write(new)
print(f"  {len(cert)} certbot lines laid in")
PY
  sed "s#/etc/nginx/sites-enabled/#$T/sites-enabled/#g" /etc/nginx/nginx.conf > "$T/nginx.conf"
  sudo nginx -t -c "$T/nginx.conf" 2>&1 | tail -2
  sudo nginx -t -c "$T/nginx.conf" >/dev/null 2>&1 || { rm -rf "$T"; die "nginx -t refuses the box's configuration with the new site file"; }
  rm -rf "$T"
  echo; echo "deploy-sharing-e3: --dry-run, stopped before the first change ($HEAD)"; exit 0
fi

step "1. the site: its folder copied, then kit deploy"
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
mkdir -p "$BACKUPS"
rsync -a "$ROOT/" "$BACKUPS/$STAMP/"
ls -1d "$BACKUPS"/*/ | sort | head -n -3 | xargs -r rm -rf --
echo "copied to $BACKUPS/$STAMP"
ARMED=1
trap 'echo "deploy-sharing-e3: stopped" >&2; put_back' ERR
bun run deploy
S=$(command curl -s -o /dev/null -w '%{http_code} %{content_type}' "$SITE/sharing/card.svg"); [[ "$S" == "200 image/svg+xml" ]] || die "/sharing/card.svg answered '$S' after the deploy, not the file"

step "2. NGINX: the live file copied, kit setup --nginx (nginx -t, certbot, the old file back on a refusal, the reload), then --strict"
NGX="/etc/nginx/backups/$HOST.nginx.pre-sharing-e3-$STAMP"
sudo mkdir -p /etc/nginx/backups
sudo cp -p "$LIVE" "$NGX"
echo "copied to $NGX"
$KIT setup --nginx
$KIT nginx --diff --strict | tail -3

step "3. what each visitor gets at a page"
S=$(answer -A "$PERSON_UA" "$SITE/zoo"); [[ "$S" == "200 " ]] || die "a person at /zoo got '$S', not the app's 200"
S=$(answer -A "$PREVIEW_UA" "$SITE/zoo"); [[ "$S" == "200 " ]] || die "a preview crawler at /zoo got '$S', not the app's 200"
S=$(answer -A "kit-cdn share" "$SITE/zoo"); [[ "$S" == "200 " ]] || die "kit-cdn's own fetch at /zoo got '$S', not the app's 200"
S=$(answer -A "$SEARCH_UA" "$SITE/zoo"); [[ "$S" == "200 agent" ]] || die "a search crawler at /zoo got '$S', not '200 agent'"
S=$(answer -A "$SEARCH_UA" "$SITE/"); [[ "$S" == "200 agent" ]] || die "a search crawler at / got '$S', not '200 agent'"
S=$(answer -A "$SEARCH_UA" "$SITE/account"); [[ "$S" == "200 " ]] || die "a search crawler at /account (not listed) got '$S', not the app's 200"
S=$(answer -A "$SEARCH_UA" "$SITE/seo.json"); [[ "$S" == "200 " ]] || die "a search crawler at /seo.json got '$S', not the file"
echo "a person, a preview crawler and kit-cdn's own fetch get the app; a search crawler the agent page at a listed page, the app's files elsewhere"

step "3. the agent page's words are the copy files' for the page and language (/zoo, en and es)"
for lg in en es; do
  Q=""; [[ "$lg" == en ]] || Q="?hl=$lg"
  command curl -fsS -A "$SEARCH_UA" "$SITE/zoo$Q" > "$BACKUPS/agent-zoo-$lg.html"
  python3 - "$BACKUPS/agent-zoo-$lg.html" "$SITE" "$lg" <<'PY' || die "the agent page of /zoo ($lg) is not the copy files' words"
import json, re, sys, urllib.request
html, site, lang = open(sys.argv[1]).read(), sys.argv[2], sys.argv[3]
seo = json.load(urllib.request.urlopen(f"{site}/seo.json"))
# since kit v0.3.222 the words are the ones kit check saw the page show, published as /words.json in their order
keys = json.load(urllib.request.urlopen(site + seo["words"]))["pages"]["/zoo"]
words = {}
for lg in ["en"] + ([lang] if lang != "en" else []):
    words.update(json.load(urllib.request.urlopen(site + seo["copy"][lg]))["words"])
want = [words[k] for k in keys if isinstance(words.get(k), str) and words[k].strip() and not re.search(r"\{[a-zA-Z_]\w*\}", words[k])]
assert len(want) > 100, len(want)
from html import unescape
main = re.search(r"<main>(.*)</main>", html, re.S)[1]
got = [unescape(x) for x in re.findall(r"<(?:h2|p)>(?:<small>)?(.*?)(?:</small>)?</(?:h2|p)>", main)]
assert got[:len(want)] == want, (len(got), len(want), got[:3], want[:3])
assert f'<html lang="{lang}">' in html and "<script" not in html
print(f"  /zoo ({lang}): {len(want)} words, the ones kit check saw it show, from the copy files in its order; no script")
PY
done

step "3. one test vignette with its card drawn by the template, end to end, then taken down and its picture deleted"
[[ -r "$KEYFILE" ]] || die "no CDN key at $KEYFILE to take the test vignette down with"
VID=$(command curl -fsS -X POST -H 'content-type: application/json' -H "origin: $SITE" -d "{\"url\":\"$SITE/zoo/buttons?e3=Zq7Marker\",\"lang\":\"en\"}" "$CDN/api/v1/vignettes" | python3 -c 'import json,sys; print(json.load(sys.stdin)["id"])')
echo "made $VID"
AUTH="Authorization: Bearer $(cat "$KEYFILE")"
METHOD=$(command curl -fsS -H @<(echo "$AUTH") "$CDN/api/v1/vignettes?site=tinykit" | python3 -c "import json,sys; print(next(v['method'] for v in json.load(sys.stdin)['vignettes'] if v['id']=='$VID'))")
[[ "$METHOD" == template ]] || die "$VID's card was drawn by '$METHOD', not the template (kit-cdn's log says why)"
command curl -fsS -o "$BACKUPS/vignette-$VID.png" "$CDN/vignettes/$VID/card.png"
file "$BACKUPS/vignette-$VID.png" | grep -q '1200 x 630' || die "the vignette's picture is not 1200 by 630"
HTML=$(command curl -fsS -A "$PREVIEW_UA" "$SITE/vignette/$VID/c")
grep -q "og:image\" content=\"[^\"]*/vignettes/$VID/card.png\"" <<<"$HTML" || die "the crawler's card at /vignette/$VID/c is not the vignette's"
grep -q Zq7Marker <<<"$HTML" && die "the marker in the shared address is printed in the preview"
AG=$(command curl -fsS -A "$SEARCH_UA" "$SITE/vignette/$VID")
grep -q "<img src=\"[^\"]*/vignettes/$VID/card.png\"" <<<"$AG" || die "the agent page at /vignette/$VID does not show its card"
grep -q Zq7Marker <<<"$AG" && die "the marker in the shared address is printed in the agent page"
S=$(answer -A "$PERSON_UA" "$SITE/vignette/$VID/c"); [[ "$S" == "200 " ]] || die "a person at /vignette/$VID/c got '$S', not the app"
S=$(command curl -s -o /dev/null -w '%{http_code}' -X DELETE -H @<(echo "$AUTH") "$CDN/api/v1/vignettes/$VID"); [[ "$S" == 204 ]] || die "taking $VID down answered $S"
S=$(answer -A "$PREVIEW_UA" "$SITE/vignette/$VID"); [[ "$S" == "410 preview" ]] || die "a crawler at $VID taken down got '$S', not '410 preview'"
S=$(command curl -s -o /dev/null -w '%{http_code}' -X DELETE -H @<(echo "$AUTH") "$CDN/api/v1/files/public/vignettes/$VID/card.png"); [[ "$S" == 204 ]] || die "deleting $VID's picture answered $S"
unset AUTH
echo "$VID: drawn by the template ($BACKUPS/vignette-$VID.png), its card read by a crawler and a search crawler, a person got the app; taken down and its picture deleted"
VID=""

step "4. the live check (kit live)"
bun run live
trap - ERR; ARMED=""
echo; echo "deploy-sharing-e3: TinyKit on $TAG, live ($HEAD): its cards drawn by its template, its agent pages answering; the old NGINX file is $NGX"
