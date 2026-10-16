# CLAUDE.md: tinykit

The TinyKit demo, <https://tinykit.tinymachines.ai>: a whole app on `@tinymachines/kit` that shows every piece of the kit
working. Repo `tinymachines/tinykit` (private). Started 2026-10-14 from the kit's `scripts/new-app.sh`. The kit is Brad's
repo (`tinymachines/kit`, `~/projects/kit`); this app is its showcase and the reference for new apps.

## Start here

1. `README.md`: what is on the site, how to run, check and deploy it, how it is hosted.
2. `src/app.config.ts` (who the app is) and `src/App.tsx` (the routes).
3. The kit's own `README.md` and `CLAUDE.md` (`~/projects/kit`): the kit's rules hold here.
4. `git log --oneline | head`.

## Rules

- **`bun run check` (the kit's `kit check`) must end in `ALL OK`** before a commit that changes `src/`, and `bun run deploy` (`kit deploy`)
  refuses without a pass on HEAD (it reads `out/check-ok`). The check drives the built site in headless Chrome: every
  page, the Menu, the zoo's specimens and their markup, the busy portal settling, every widget defined, the scrubber's
  data, the sensors, sign-in answering, a theme surviving a reload, offline.
- **Nothing may cover the page once it has loaded.** The kit's busy cover is `position: fixed` across the whole pane.
  A specimen that shows it must do so on a button press and clear itself (the busy face shipped permanently once and
  blocked the zoo; the check now fails on that).
- **The kit's rules:** bun only, no CDN at runtime, large type and high contrast, themes checked for contrast, colours
  from the tokens only, `defineApp()` first (`src/app.ts`), `app.config.ts` is plain data. A fix that belongs to every
  app goes in the kit, checked and tagged there, then the tag is bumped here. Never patch the kit inside this app.
- **Real data only.** The numbers on the site (commits a day, the kit's tag, the tag each app pins) come from git logs
  and checkouts at build time (`scripts/data.sh`). Nothing is typed in or made up for the demo.
- **The apps on the kit are `apps/*.yaml`**, kept with `bun run scripts/apps.ts` (list, show, add, set, rm). A new app
  on the kit gets a manifest there; nothing else lists them. A project still in development (tinybrain) leaves out
  `site`: Home lists it without a link, as "In development, no site yet", and its path needs no package.json.
- **No em dashes in shipped text.** Plain English in commits; stage explicit paths; end commit messages with the
  trailer lines the harness gives you.
- **Deploy scripts are approved** to run after the check passes (Brad, 2026-10-14). Verify on the live site afterwards
  (`bun run scripts/check-site.ts https://tinykit.tinymachines.ai`).

## The host

- Static root `/var/www/tinykit.tinymachines.ai`, owned by the deploying user; nginx site in
  `/etc/nginx/sites-enabled/tinykit.tinymachines.ai.nginx` (a real file, certbot-managed; the template is
  `deploy/tinykit.tinymachines.ai.nginx`, which has no 443 lines). Keep nginx backups in `/etc/nginx/backups/`, never in
  `sites-enabled` (nginx reads every file there).
- `/api/` goes to the kit's shared account service (`kit-accounts` on `127.0.0.1:8120`, accounts.tinymachines.ai)
  with `proxy_pass http://127.0.0.1:8120/;` (the trailing slash strips `/api`); the host names the site
  (`tinykit`). Its code is the kit's (`~/projects/kit/server`, `docs/accounts.md`); changes go there. The old
  `tinykit-api.service` is retired (2026-10-14), its database kept in `/var/lib/tinykit-api`.
- DNS: `tinykit` A records in both BIND views (`/etc/bind/zones/tinymachines.ai.zone` and `.../internal/...`); the SOA
  serial sits on its own line under the SOA record.
- Ports: dev 4440; the check takes a free one; account service 8120 (shared).

## Where things came from

- The zoo's idea: tinychase's widget zoo. The pages are the kit's since v0.2.0 (`pages/ZooPage`, `pages/WidgetBenchPage`);
  `src/pages/Zoo.tsx` feeds them this demo's commits a day.
- The widget bench: tinychase's skunkworks page, on the kit's widgets.
- The host pattern: AstroStack's and hotbits' site scripts, now the kit's `kit` command (check, deploy, nginx, dns, setup;
  since kit v0.3.5 an app's own API too: `scripts/new-api.sh`, `APP.api`, Gopher first).

## Open

- The zoo and the account service moved into the kit on 2026-10-14 (Brad: "consolidate all shared functionality into the
  kit. same user base"); this app uses the kit's.
