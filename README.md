# TinyKit, the demo

The app kit every tinymachines app is built on, shown working: <https://tinykit.tinymachines.ai>.

This is a whole app on [`@tinymachines/kit`](https://github.com/tinymachines/kit) (the kit itself is a separate,
private repo, installed here over ssh). Everything on the site is the kit doing its job: the kiosk look, the frame and
Menu, themes checked for contrast, install and offline, sharing with a QR code, passkey sign-in, and every sensor a web
page can read. Use it to see a piece before you use it, and as the reference app when you start a new one.

## What is on it

| Address | What |
| --- | --- |
| `/` | What the kit is, and the apps built on it, each with its commits in the last 60 days |
| `/zoo` | The widget zoo: 22 live specimens of everything the kit ships, each with the markup that drew it, read back from the page |
| `/zoo/widgets` | The widget bench: the eight web components (ticker, day scrubber, dial, hold to confirm, compass, bubble level, gyroscope, accelerometer), each reporting what it read |
| `/sensors` | The kit's sensor wall |
| `/start` | How to start an app on the kit, in seven steps |
| `/theme`, `/app`, `/share`, `/account` | The kit's own pages: themes, install and offline, the share inbox, passkey sign-in |

The ticker, the scrubber and the per-day bars carry real data: commits a day in the kit and its apps over the last 60
days, read from their git logs when the site is built (`scripts/data.sh`, to `public/data/activity.json`).

## The apps on the kit

Each app built on the kit has a manifest, `apps/<id>.yaml`, and that folder is the only list of them. A manifest holds
what a person decides; the rest is read from the app's checkout at build time (`scripts/data.ts`, to
`public/data/apps.json`): its commits in the last 60 days (only those touching its folder), the kit tag it pins, its
last commit.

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
./scripts/check.sh          # data, typecheck, lint, build, then headless Chrome; ends ALL OK
./scripts/site-deploy.sh    # on the server, after the check passes on a clean tree
```

bun only (no npm, npx, yarn or pnpm). The check needs `/usr/bin/google-chrome` and the account service running on
`127.0.0.1:8114` (below); `scripts/serve.ts` serves `dist/` the way nginx does for it.

## How it is hosted

On the house server (impera), all of it local:

- **Static files** in `/var/www/tinykit.tinymachines.ai`, served by nginx (`deploy/tinykit.tinymachines.ai.nginx`,
  installed in `/etc/nginx/sites-enabled/`; certbot added the HTTPS lines).
- **Sign-in** is a separate copy of tinychase's account service (FastAPI, from `~/projects/tinychase/api`), run as
  `tinykit-api.service` (`deploy/tinykit-api.service`) on `127.0.0.1:8114` with its own database in
  `/var/lib/tinykit-api` and bound to this site. Nothing is shared with tinychase.com's accounts. nginx sends `/api/` to
  it. Passkeys only; the phone's passkey dialog says "tinychase", because that name is fixed in tinychase's code.
- **DNS:** `tinykit` A records in both views of the self-hosted BIND zone for tinymachines.ai.

## Where things are

```
src/app.config.ts     who the app is: pages, Menu doors, shortcuts (plain data; vite.config reads it)
src/App.tsx           the router between the kit's header and footer
src/pages/            Home, Zoo, Widgets, Start, NotHere (the kit's own pages are imported from the kit)
src/components/       Specimen: one zoo entry, live, with its markup (from tinychase's zoo)
src/activity.ts       reads public/data/activity.json and apps.json
apps/                 one manifest per app on the kit (scripts/apps.ts keeps them)
src/styles/           globals.css (the kit's sheets, in order) and tinykit.css (this app's own rules, tokens only)
src/sw.ts             the kit's service worker; /api and /data pass straight through
scripts/              apps.ts, data.sh (runs data.ts), check.sh, check-site.ts, serve.ts, site-deploy.sh
deploy/               the nginx site and the account-service unit
```

## Updating the kit

The kit is pinned to a tag in `package.json` (`git+ssh://git@github.com/tinymachines/kit.git#v0.1.8`). To move to a new
tag: change it, `bun pm cache rm`, `bun install`, `./scripts/check.sh`, deploy. A fix every app needs goes in the kit,
checked and tagged there, never patched here.
