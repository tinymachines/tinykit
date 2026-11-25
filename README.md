# TinyKit, the demo

The app kit every tinymachines app is built on, shown working: <https://tinykit.tinymachines.ai>.

This is a whole app on [`@tinymachines/kit`](https://github.com/tinymachines/kit) (the kit itself is a separate,
private repo, installed here over ssh). Everything on the site is the kit doing its job: the kiosk look, the frame and
Menu, themes checked for contrast, install and offline, sharing with a QR code, passkey sign-in, and every sensor a web
page can read. Use it to see a piece before you use it, and as the reference app when you start a new one.

## What is on it

| Address | What |
| --- | --- |
| `/` | What the kit is, and the apps built on it, each with its commits in the last 60 days, its mark on the theme it opens in, and its hue in the Meatball Labs family |
| `/zoo` | The widget zoo: 22 live specimens of everything the kit ships, each with the markup that drew it, read back from the page |
| `/zoo/widgets` | Try the widgets: the web components (ticker, day scrubber, dial, hold to confirm, compass, bubble level, gyroscope, accelerometer, and since kit v0.3.199 a Feynman diagram drawn from text), each reporting what it read |
| `/screens` | The kit's six families and this demo's six extensions (world, canvas, gamekit, bench, scratchkit, themekit), one a card each: a few of each family's pieces live, each extension's page shown small in its card, a door into the zoo or the extension (cards since kit v0.3.193) |
| `/sensors` | The kit's sensor wall |
| `/start` | How to start an app on the kit, in eight steps, the last an API of its own |
| `/zoo/buttons` | Every button in the kit, one model (solid, quiet, danger; rest, hover, focus, press, pressed, busy, dimmed), at least 44px, in every built-in theme, each measured with what a screen reader hears (the kit's ButtonsPage, kit #78, v0.3.153) |
| `/pad` | Every app on the kit, full screen on black with no header or footer, for the home screen: it installs as its own app, "Apps" (the kit's PadPage, kit #82, v0.3.150; icons and `pad.manifest.json` from the kit's `scripts/pad-icons.py`) |
| https://launch.tinymachines.ai | The same pad at a host's root, for an iPhone's home screen (iOS adds a web app only from a root): the same build and web root as this site (`deploy/launch.tinymachines.ai.nginx`, its own certificate); on that host `src/main.tsx` draws the pad at every path and installs it from `launch.manifest.json` (start and scope `/`) |
| `/theme`, `/app`, `/share`, `/account` | The kit's own pages: themes, install and offline, the share inbox, passkey sign-in |

The ticker, the scrubber and the per-day bars carry real data: commits a day in the kit and its apps over the last 60
days, read from their git logs when the site is built (`scripts/data.sh`, to `public/data/activity.json`).

## The apps on the kit

Each app built on the kit has a manifest, `apps/<id>.yaml`, and that folder is the only list of them. A manifest holds
what a person decides; the rest is read from the app's checkout at build time (`scripts/data.ts`, to
`public/data/apps.json`): its commits in the last 60 days (only those touching its folder), the kit tag it pins, its
last commit, its mark and the theme a new reader sees (`scripts/badge.ts`, from its `src/app.config.ts`; the mark is
copied to `public/data/apps/<id>/`), and its hue in the Meatball Labs family (the meatball-labs checkout's
`site/family/manifest.json`: the app's site, or that site's own `app.`, `beta.` or `www.` door).

**The list follows the manifests by itself** (kit #96, since 2026-11-17). Every minute `scripts/fleet.ts` (started by
`deploy/tinykit-fleet.timer`) hashes the manifests: `apps/*.yaml` here, and each app's own `app.yaml` and
`src/app.config.ts` in its checkout. When one has changed it builds the list again as a deploy does and puts it on
the live site: `data/apps.json` and the marks (Home, and the atlas every app's build reads), and `fleet.json` and its
marks (the pads, and https://launch.tinymachines.ai, which asks again by itself). A new app, a new name or a new mark
is on the launcher within about a minute, with no deploy. A manifest that is broken or half written, a list that
comes out empty, or one that has lost more than half its apps, is refused: the live list stays as it was, and the
reason is in `journalctl -u tinykit-fleet` (a line only when it rebuilt or refused).

```yaml
id: hotbits                          # the file name
name: hotbits                        # as the app writes it
site: https://hotbits.tinymachines.ai
path: ~/projects/hotbits             # the checkout: the folder with its package.json
what: "Random from radioactive decay: ..."   # the line Home shows
show: true                           # listed on Home
order: 30                            # place on Home, low first
```

```bash
bun run scripts/apps.ts list
bun run scripts/apps.ts show hotbits
bun run scripts/apps.ts add ~/projects/newapp [what=...]   # name, site, what start from its src/app.config.ts
bun run scripts/apps.ts set hotbits order=15 show=false
bun run scripts/apps.ts rm hotbits
```

The CLI refuses a manifest with a missing or unknown field, a site that is not `https://host`, an em dash, or a path
with no `package.json`; the data step refuses the same, so a bad hand edit fails the check.

## Run it

```bash
bun install                 # needs ssh access to github.com/tinymachines/kit (private)
bun run dev                 # http://localhost:4440
bun run check               # the kit's kit check: data, typecheck, lint, build, then headless Chrome; ends ALL OK
bun run deploy              # the kit's kit deploy: on the server, after the check passes on a clean tree
bun run live                # kit live: the site check against the live site (a commit of .md files only needs no deploy)
bun run serve               # kit serve: dist/ the way nginx serves it, with a copy of the API from this checkout
bun run lint                # eslint, zero warnings (typecheck, build are there too; the check runs them all)
```

bun only (no npm, npx, yarn or pnpm); uv for `api/`. The check needs `/usr/bin/google-chrome` and the kit's account
service on `127.0.0.1:8120` (below); `kit check` serves `dist/` the way nginx does for it, holds `app.yaml` to
`src/app.config.ts`, lints and tests `api/` and runs a copy of it from the checkout.

## How it is hosted

On the house server (impera), all of it local:

- **Static files** in `/var/www/tinykit.tinymachines.ai`, served by nginx (`deploy/tinykit.tinymachines.ai.nginx`,
  installed in `/etc/nginx/sites-enabled/`; certbot added the HTTPS lines).
- **Sign-in** is the kit's shared account service (tinymachines/kit `server/`, `kit-accounts` on `127.0.0.1:8120`,
  accounts.tinymachines.ai; kit `docs/accounts.md`), since 2026-10-14: one account and one passkey for every
  tinymachines app. nginx sends sign-in, the account, Your files and notifications under `/api/` to it. Passkeys only
  here; the phone's passkey dialog says "tinymachines".
- **TinyKit's own API** (`api/`, since 2026-10-18): FastAPI on the kit's `kitapi`, `tinykit-api.service` on
  `127.0.0.1:8150` (`deploy/tinykit-api.service`); nginx sends the rest of `/api/` to it, path kept. It answers the
  kit's base routes only: `/api/v1/health`, `/api/v1/about` (`app.yaml` and the commit it runs), `/api/v1/whoami`;
  docs at `/api/docs`. It is the reference for every app's API. The name was the demo's old account service's
  (retired 2026-10-14): that one's database and unit file are kept in `/var/lib/tinykit-api-retired`.
- **The launcher's trigger** (kit #96): `tinykit-fleet.timer` and `tinykit-fleet.service` (`deploy/`, installed in
  `/etc/systemd/system/`), a look at the manifests every minute and a rebuild of the app list when one changed
  (`scripts/fleet.ts`; its state is in `/var/lib/tinykit-fleet`). `systemctl list-timers tinykit-fleet.timer` says
  when it last ran; `sudo systemctl disable --now tinykit-fleet.timer` turns it off, and the list is then a deploy's.
- **DNS:** `tinykit` A records in both views of the self-hosted BIND zone for tinymachines.ai.

## Where things are

```
app.yaml              the manifest: id, name, site, the line Home shows, the API's port (the kit's kitapi reads it)
src/app.config.ts     who the app is: pages, Menu doors, shortcuts (plain data; vite.config reads it)
src/App.tsx           the router between the kit's header and footer
src/pages/            Home, Zoo, Widgets, Start, NotHere (the kit's own pages are imported from the kit)
src/activity.ts       reads public/data/activity.json and apps.json
src/words.ts          each page's words for its agent page, the copy keys it shows (the kit's sharing engine, E3);
                      `KIT_WORDS=1 bun run check` writes what each page shows to out/words.json to make it from
sharing/              the share card's template (card.svg) and Home's agent section (home.html), which the build
                      publishes at /sharing/ and kit-cdn fills from TinyKit's own words, pages and theme
apps/                 one manifest per app on the kit (scripts/apps.ts keeps them), and a link to each app's repo;
                      an app's own app.yaml wins over its file here
api/                  TinyKit's own API: app.py (kitapi's create_app), test_app.py; uv
src/styles/           globals.css (the kit's sheets, in order) and tinykit.css (this app's own rules, tokens only)
src/sw.ts             the kit's service worker; /api and /data pass straight through
scripts/              apps.ts, data.sh (runs data.ts), check-site.ts (kit check runs it)
deploy/               the nginx site and the API's systemd unit
extensions/           standalone experiments beside the demo, outside its bundle but copied into dist/ and live at
                      /extensions/<name>/ (extensions/README.md); canvas/ is the 8-bit theme zoo, world/ the
                      thumb-driven world grid (Cel Engine from docs/cel-engine, live at /docs/cel-engine/), bench/ the
                      instrument look of the mathematics exhibits (a stylesheet, a script, a specimen sheet), scratchkit/ a
                      scratch-off ticket modelled as a material (coating, coin, flakes, tilt, breath; seeds from HotBits), themekit/
                      the areas of a theme (backdrop, pool, hero, mark, panel) with the contrast rule that guards them
```

## Updating the kit

The kit is pinned to a tag twice, in `package.json` (`git+ssh://git@github.com/tinymachines/kit.git#vX.Y.Z`) and in
`api/pyproject.toml` (`kitapi @ git+ssh://...kit.git@vX.Y.Z#subdirectory=py`); `kit check` fails when they differ.
To move to a new tag: change both, `bun pm cache rm`, `bun install`, `uv lock --directory api --upgrade-package
kitapi`, `bun run check`, `bun run deploy`. A fix every app needs goes in the kit,
checked and tagged there, never patched here.
