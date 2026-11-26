# An app DSL for the kit: a scoping survey

Brad, 2026-11-25, on a voice call: the new TerraPulse UI built entirely from kit widgets, and beyond that an app DSL.
The DSL is a high-level script of an app (manifest, pages, widgets, their data bindings to API and mesh calls,
layout) that compiles down to React. The boilerplate is generated and only the interesting code is written by hand.
Later, boot would inject the compiled app into a running context, instead of the app being built and deployed whole.
It is the UI counterpart of Impera's Lean-to-Rust generator, built up one iteration at a time.

This is the first step: a read-only survey. Nothing was changed.

**What was surveyed:**
- the kit (`~/projects/kit` at v0.3.223) and TinyKit's extensions;
- the app manifests, the data paths and the mesh;
- boot (`~/projects/boot`);
- four apps: TinyKit, Apex, Links and Sprites;
- TerraPulse's live UI (`~/projects/terrapulse-ui`) and its API (`~/projects/terrapulse-api`).

Line references are to those checkouts on 2026-11-25.

## The short answer

- **Most of it is a generator over parts that already exist.** About 95% of the layer every app shares is identical
  or a name, colour and port substitution. A page's data already has a declared, checked form: the page table's
  `reads` and `state`.
- **Three things stand in the way:**
  - routing is hand-written code;
  - the widgets have no shared prop vocabulary;
  - TerraPulse needs widgets the kit lacks: a table paged by the server, a map that holds 20,000 points, and a
    chart on a real time axis.
- **Boot is a transport, not an app runtime yet.** Injecting a compiled app needs, at least: a content store,
  signed manifests, a loader that mounts and unmounts, a registry and a sandbox. None of these is designed yet.
- **Smallest first step:** six primitives (`page`, `state`, `data`, `widget`, `layout`, `code`). Enough to describe
  TerraPulse's dex page and compile it to one React page plus the entries an app now writes by hand.

## 1. What every app shares that is pure boilerplate

Every app starts as the kit's `example/` with `starter/` copied over it, edited by `scripts/new-app.sh:41-75`.
Compared across TinyKit, Apex, Links and Sprites:

| Layer | Across the four apps | Written by hand today |
|---|---|---|
| `eslint.config.js`, `postcss.config.js`, `src/app.ts` (`defineApp(APP)`) | identical | nothing |
| `tsconfig.json`, `src/main.tsx`, `src/sw.ts`, `globals.css` | identical but for 1 to 8 lines | almost nothing |
| `index.html`, `vite.config.ts`, `package.json` | identical but for name, colours, port, the kit's tag | substitutions |
| `src/theme.ts` | the same shape: two themes on the kit's 15 colour tokens | the colours |
| `api/app.py`, its `pyproject.toml`, `deploy/<id>-api.service` | `create_app()` gives health, about, whoami (`kit/py/src/kitapi/base.py:40-82`) | the app's own routes |
| `deploy/<host>.nginx` | written by `kit nginx` from `app.yaml` | nothing |
| `src/App.tsx` | about 30 identical lines (frame, account, head), then an `if (path === ...)` chain (21 branches in Apex) | one line and one import a page |
| `src/app.config.ts` | about half is the same standard pages, doors and build block | the rest |
| `scripts/check-site.ts` | the generic steps (frame, Menu, theme, offline) are the starter's 109 lines | 70 to 85%, the app's own steps |
| `src/copy/{en,es,ja}.json` | only `notHere.*` is shared | about 95% |

- **The shared layer:** about 250 to 300 lines an app, almost all of it mechanical.
- **What is hand-written:** the pages, their copy, the API routes and the app's own check steps:
  - Apex: about 1,650 lines of TS, 3,500 lines of copy and 570 of API.
  - Links: about 490 lines of TS.
  - Sprites: about 3,100 lines of TS.
- **Where a page is declared:** in four places, all by hand.
  1. its route in `App.tsx`;
  2. its entry in `APP.pages` (`PageInfo`: path, title, index, card, reads, state, compute, template, agent);
  3. its place in the Menu (`doors[].pages[]` and `shortcuts[]`, which repeat the path and title);
  4. its copy keys, which live only inside the page component.

  A DSL that writes all four from one declaration removes the commonest kind of drift between them.

## 2. The widget set, and how standard it is

**Inventory:**
- 87 component files with about 114 React components (`src/components/`);
- 28 custom elements in 17 files (`src/widgets/tc-*.js`);
- 18 kit pages (`src/pages/`, 10 of them exported from `src/index.ts`);
- 5 more elements in TinyKit's `extensions/diagrams`.

The zoo shows 100 specimens in the six families of `lib/screens.ts:22-35` (foundations, controls, readouts,
reading, states, frame). The widget bench shows 14 custom elements.

**Not in the zoo or the bench:**
- Minimap and DebugConsole, which nothing imports;
- FilePreview, LookControls, Notifications, Tokens, PullToRefresh;
- `tc-look`, `tc-measure`, `tc-scan`, `tc-doors` and the 10 sensor elements, which are shown only on their own
  pages.

**What is standard:**
- **Loading, error and empty states.**
  - `useApi` returns a `Read<T>` (`{got: {data, at, path}, err, signIn, reload}`, `hooks/useApi.ts:21-83`).
  - `ReadState` turns it into SignInFirst, Waiting ("Looking for X.") or Fetched ("Read 3 minutes ago.").
  - Under them are `io()`'s busy cover after 300 ms, BusyPortal for a reload and `Table`'s `empty`.
  - A compiler can emit this for every binding with no choices to make.
- **Accessible names.** Most components take `label: string`.

**Gaps:**
1. **No shared prop vocabulary.** Values and callbacks are named differently:
   - `Seg {options:{id,label}[], value, onChange}`
   - `Window {choices:{value,label}[], value, onChange}`
   - `Tiles {options:{value,label}[], value, onPick}`
   - `Pills {items, picked, onToggle}`
   - `Grid {at, onTravel}`, `WorldMap {picked, onPick}`
   - `tc-param` takes a `"7=7 days|30=30 days"` string.

   Tones differ too: `Tag` has blue, ochre, teal..., `Meter` has brand, alert, teal, and charts take a series
   number. The nearest thing to a contract is the role props in `lib/wrap.ts:15-32`.
2. **Functions inside props:** `Table`'s `Column.cell`, `Grid`'s `render`, `Lines`' `fmt`, `Markdown`'s `link`.
   Plain data cannot say these. This is where the hand-written code goes in.
3. **Custom elements need imperative setup.** Properties are set from a `useEffect` (`cel.character = rig`,
   `scrub.data = days`, `pick.items`), and events are bare DOM names (`change`, `pick`, `reading`, `contact`)
   that bubble in some elements and not in others.
4. **Words are mixed:**
   - most callers pass strings they have already translated;
   - 24 components look up their own `kit.*` keys;
   - several still carry English defaults (`Confirm`'s "Yes", `Table`'s "Nothing to show.");
   - `ReadState` builds `` `Seeing ${what}` `` in English.
5. **Props can be read mechanically, but only with the TypeScript compiler.** The kit ships as `.tsx` source with
   no `.d.ts`, and only 7 `*Props` interfaces are exported. There are no runtime schemas. `widgets/jsx.ts` types
   every element's attributes as strings and is missing some events.

**What the DSL needs from the kit here:** a **widget registry**, one entry a widget. Each entry gives:
- its props and their types;
- which props take a binding (rows, value, points);
- which props take a hand-written function (cell, fmt);
- its events and what each one sets.

The compiler reads the registry instead of each widget's quirks. Standardising names can then follow one widget at
a time, without blocking the DSL.

## 3. What the manifest says, and what a page spec would add

**What exists today:**
- **`app.yaml`** (the app's own; loader `kit/py/src/kitapi/manifest.py:29-79`):
  - identity: `id`, `name`, `what`, `site`, `line`;
  - listing: `show`, `order`;
  - `api: {port}` and `origins` (the CSP);
  - `nginx` (logs, acme, no_cache, proxies, server);
  - the strict checks: `copy: strict`, `data: strict`;
  - `www`.

  `kit check` holds `name`, `site` and `api.port` equal to `app.config.ts`.
- **`apps/*.yaml`** (TinyKit's fleet list): `id`, `name`, `site`, `path`, `what`, `show`, `order`. Most hold only
  `id` and `path`; the app's own `app.yaml` wins.
- **`AppConfig`** (`kit/src/app.ts:14-145`):
  - identity and theme;
  - `pages: PageInfo[]` and app-wide `reads`;
  - the Menu (`doors`, `shortcuts`) and the frame (header, per-page modes);
  - the account, the mesh (`mesh: {line}`), sharing (`method`, `card`) and copy.

**What a page spec has to add:**
- **The component for the path.** No table links a path to a component today.
- **Page state:** the URL parameters it reads, with their defaults. Today this is `useSearch().get("id")` inside
  the component, and the page table's `state` holds only the default query string.
- **Data bindings:** what each widget shows and from where. Today `reads` lists addresses, but nothing links a read
  to the widget that shows it.
- **The widgets and their layout:** the kicker, title and lede skeleton, panels, split and rail.
- **Events:** what a tap or a choice changes (a URL parameter, a page to go to).
- **Links between pages**, built from state (`/run?id=...`).
- **Copy keys**, held to `copy: strict` in all three languages.

From the spec, the compiler can write what is now written by hand:
- the route;
- the `PageInfo` entry, including its `reads` and `state`;
- the doors and shortcuts;
- the stubs of the copy keys;
- the check step that proves the page renders.

## 4. How data reaches widgets today, and one binding shape

| Path | What it is | How a page calls it |
|---|---|---|
| Static | `/data/*.json` built from real sources at build time (TinyKit's `scripts/data.ts`) | a module-level promise in a hand-written hook (`src/activity.ts:14`) |
| The app's API | kitapi routes on the app's own host; the account service's routes on `ACCOUNT_PATHS` | `useApi<T>(path, {params, poll, label})`; types written by hand, no client generated from OpenAPI |
| Compute | `PageInfo.compute`, a route that works out a page from its query, for cards and agent pages | an ordinary API read; no app uses it yet |
| Mesh | the account service's WebSocket gateway, or boot's line (`mesh: {line: "boot"}`); topics `topic:<site>.<name>` | `useLatest(kind, topic)`, `on`, `send` (`lib/mesh.ts`) |
| Polled | `useApi`'s `poll`, `useLiveFleet`, `useJob` (submit, poll, keep) | hooks |
| On the device | sensors (DOM `reading` events), the shelf (IndexedDB), `lib/cache.ts` | hooks; held never to touch the network |

**The declared form already exists.** The page table's `reads` and `state` are exact addresses at the default
state, and `kit check` proves them in Chrome:
- `bin/pagedata.ts` records every fetch the page makes, and fails on a read that isn't declared and on one that
  is never made;
- `bin/sharingcheck.ts` resolves `{{data:/address#/pointer}}` (RFC 6901) against the answers.

So a binding can be checked against reality from day one.

**One shape covers every read:**

```yaml
roster:                       # the binding's id, which widgets name
  api: /api/v1/dex/{kind}     # or static: /data/x.json, or mesh: .pulse (with kind:)
  params: { limit: 50, offset: $offset, sort: $sort, desc: $desc }    # $name is page state
  pointer: /slots             # optional, RFC 6901
  refresh: once               # once | pull | poll 30s | live (mesh)
  as: dex.roster              # the copy key ReadState names it by
```

It compiles to `useApi` plus `ReadState`, or to `useLatest` for the mesh. The page table's `reads` and `state` are
then written from the bindings at their defaults, so pagedata and sharingcheck keep working unchanged.

**Where one shape does not cover it:**
- **Writes.** A POST, an upload, a download and a mesh `send` are actions, not reads. The second primitive is an
  `action`: method, body, busy label, and which bindings to read again after it succeeds. It is left out of the
  first DSL below.
- **Streams.** A mesh topic yields messages, not a document. "The last N" or "a running count" needs a reducer,
  which is code. pagedata cannot see mesh topics, so a mesh binding needs its own check (`kit check` can play the
  server with `KIT_MESH_KEY`, `docs/mesh.md:167-172`).
- **Paging by cursor.** kitapi's `Page[T]` gives `{items, next}`. Fetching one page is a binding; gathering pages
  together is state.
- **Who may read.** This lives on the server (`require_member`). The DSL should check against `/api/v1/about`'s
  list of routes, not repeat it.
- **Data that is not network data** (sensors, the shelf, `useJob`) stays a widget or a hook, not a binding.

## 5. Where boot stands, and what injecting an app would take

**What boot is:**
- **Spark:** plain JS inlined into the page. It opens streamed HTTPS and WSS together.
- **Kernel:** Rust built to WebAssembly, about 37 KB, with no I/O of its own.
- **Gateway:** a reference server in Rust's standard library only.

The spark imports the kernel and the app side by side, then calls `mount(B)` on the app (`web/spark.js:103-111`).
The app is any ES module that exports `mount`. Its URL is fixed when the page is built.

**Status:**
- Live at boot.tinymachines.ai (`boot-gateway.service`, 127.0.0.1:8350). Its check passed 2026-11-17: 17 Rust
  tests and 26 browser checks.
- Never tried on a phone, in Safari or Firefox, or on a real network. Nothing has landed in boot since 2026-11-17.

**In the kit and TinyKit:**
- It has landed only as the mesh's second line (kit v0.3.196). `src/boot/` vendors the kernel (`VERSION`: boot
  329791b), `lib/boot.ts` starts it as a library, and `scripts/boot-sync.sh` copies it from boot.
- There is no spark and no `mount()` hand-off in the kit.
- TinyKit sets `mesh: {line: "boot"}`, and `/mesh` is its only page on the line.
- Kit issue 94 ("Boot into the kit") is open with steps 1 and 2 of 5 done. Step 3, the spark inlined by the kit's
  build, is next.

**Injecting a compiled app into a running context:**

| Needed | Exists | Missing |
|---|---|---|
| Loading code over the line | the chunker: SHA-256-named chunks, six at a time, each checked in the kernel, kept in Cache Storage | a real content store and a route to publish to it (`/c/manifest` only makes test payloads); turning the Blob into a module (an `import()` of a blob URL, which the CSP must allow) |
| Trust | each chunk matches its manifest | a signed manifest; who may publish an app |
| A loader | one `import()` at a URL fixed at build time, then `mount(B)` | loading at runtime, `unmount`, switching apps, versions |
| A registry | none (`apps/*.yaml` is a fleet list) | apps and versions, and how a context finds them |
| A sandbox | none: the app runs in the page with all of `window` and `B` | an iframe, a worker or similar, with a `B` scoped to what it may do |
| Sign-in on the line | the mesh channel's ticket | the hello's `auth` field, which is still not read |

**What this means for the DSL now:** compile each page to a self-contained ES module that exports
`mount(el, ctx)`, as well as to a page in the app. Today the app imports it. Later, boot loads the same module.
Nothing else in boot is needed for the first iterations.

## 6. The smallest first DSL: six primitives, one TerraPulse page

**TerraPulse today:**
- The live UI is a Next.js 16 app (`terrapulse-ui`, server-rendered). It does not use the kit.
- The representative page is a dex kind (`app/dex/[kind]/page.tsx`): a hero with four stats, a globe of pins, and
  a roster of 50 a page with sort pills.
  - It reads `/dex/kinds`, `/dex/{kind}?limit&offset&sort&desc` and `/dex/{kind}/pins`.
  - Its URL state is `?page&sort&desc`.
- The slot page shows one slot's dossier.

**The primitives:**

| Primitive | Says | Compiles to |
|---|---|---|
| `page` | path, copy keys for kicker, title and lede, index, its place in the Menu | the route, the `PageInfo` entry, the door, the copy stubs |
| `state` | URL parameters with defaults | `useSearch` reads and `withQuery` writes; `PageInfo.state` |
| `data` | bindings as in section 4 (`static`, `api`, `mesh`) | `useApi` or `useLatest`, `ReadState`; `PageInfo.reads` |
| `widget` | a kit widget from the registry, its props: plain values, `binding#/pointer`, `$state`, or a `code` name | the JSX, the prop wiring, effects for custom elements |
| `layout` | `stack`, `split: {main, rail}`, `panel`, `stats` (the kit's own classes) | the article skeleton every page now writes by hand |
| `code` | a named, hand-written function for what data cannot say: a cell, a formatter | an import from the page's own `.ts` file, never generated over |

An event is a prop on a widget: `onPick: { set: { id: "{slot_id}" } }` or `onPick: { go: "/dex/slot?..." }`.
Nothing else is a primitive in the first iteration.

**The dex page, as written** (`pages/dex.page.yaml`):

```yaml
page: /dex
kicker: dex.kicker            # copy keys, in en, es and ja, held by copy: strict
title: dex.title
lede: dex.lede
index: true
door: data

state: { kind: earthquake, offset: 0, sort: time, desc: true }

data:
  roster: { api: /api/v1/dex/{kind}, params: { limit: 50, offset: $offset, sort: $sort, desc: $desc }, as: dex.roster }
  pins:   { api: /api/v1/dex/{kind}/pins, params: { limit: 20000 }, as: dex.pins }

layout:
  - stats:
      - { label: dex.slots,  value: roster#/total }
      - { label: dex.family, value: roster#/family }
  - split:
      main:
        - widget: Table
          rows: roster#/slots
          key: slot_id
          cols:
            - { key: name,  head: dex.col.name, link: "/dex/slot?kind=$kind&id={slot_id}" }
            - { key: time,  head: dex.col.when, cell: when }       # code: when() in dex.page.ts
            - { key: n_obs, head: dex.col.obs,  num: true }
          paging: { total: roster#/total, offset: $offset, limit: 50 }
          sort:   { by: $sort, desc: $desc, cols: [time, name, n_obs] }
      rail:
        - widget: WorldMap
          label: dex.map
          points: pins
          onPick: { go: "/dex/slot?kind=$kind&id={slot_id}" }
```

**The hand-written part** (`pages/dex.page.ts`): only `when()`, the date formatter. Everything else is generated.

**What it compiles to:**
- `src/pages/gen/Dex.tsx`, a page like those written by hand now (abridged):

  ```tsx
  // generated from pages/dex.page.yaml: do not edit; the hand-written code is in pages/dex.page.ts
  export default function Dex() {
    const q = useSearch(), kind = q.get("kind") ?? "earthquake", offset = Number(q.get("offset") ?? 0);
    const sort = q.get("sort") ?? "time", desc = q.get("desc") !== "false";
    const roster = useApi<Roster>(`/api/v1/dex/${kind}`, { params: { limit: 50, offset, sort, desc }, label: t("dex.roster") });
    const pins = useApi<Pin[]>(`/api/v1/dex/${kind}/pins`, { params: { limit: 20000 }, label: t("dex.pins") });
    return (
      <article>
        <p className="kicker">{t("dex.kicker")}</p><h1>{t("dex.title")}</h1><p className="lede">{t("dex.lede")}</p>
        <ReadState read={roster} what={t("dex.roster")}>{(r) => (<>
          <Stats items={[{ label: t("dex.slots"), value: r.total }, { label: t("dex.family"), value: r.family }]} />
          <div className="split"><div className="main">
            <Table rows={r.slots} rowKey={(s) => s.slot_id} cols={[ /* name with its link, when(), n_obs */ ]}
                   paging={{ total: r.total, offset, limit: 50, onPage: (o) => go(withQuery({ offset: o })) }} />
          </div><div className="rail">
            <ReadState read={pins} what={t("dex.pins")}>{(p) => (
              <WorldMap label={t("dex.map")} points={p} onPick={(s) => go(`/dex/slot?kind=${kind}&id=${s.slot_id}`)} />)}
            </ReadState>
          </div></div>
        </>)}</ReadState>
      </article>);
  }
  ```

- In `app.config.ts`'s generated part: the `PageInfo` entry, with `reads: ["/api/v1/dex/earthquake?desc=true&limit=50&offset=0&sort=time", "/api/v1/dex/earthquake/pins?limit=20000"]`
  and `state: "?kind=earthquake"`, plus the door entry.
- The route line in a generated route table, which replaces the `if (path === ...)` chain.
- Copy stubs `dex.*` in en, es and ja. `copy: strict` fails the build until they are real words.
- A check-site step: the page renders, both bindings answer, and the table and the map show.
- Later, the same page as a module that exports `mount(el, ctx)`, for boot.

**What this one page needs that does not exist yet:**
- **The kit:**
  - `Table` paged and sorted by the server: `total`, `offset` and `onPage`, sortable headers. Today it works only
    over rows the page holds (`Table.tsx:1`).
  - `WorldMap` holding 20,000 points: it draws one DOM node a point. It needs a canvas layer or sampling.
  - A widget registry entry for `Table`, `Stats` and `WorldMap`.
- **The DSL tooling:** a compiler command in the kit (`kit gen`). It belongs in the kit, checked and tagged there,
  never patched inside an app.
- **TerraPulse's API:** a plain HTTP filtered search and a describe-kind route. Today these exist only on its MCP
  surface (`mcp_server.py:318,341`); the HTTP roster has no filters. They come after this first page, which has no
  filters yet.

**Iterations, each one useful on its own:**
1. **A generated route table and page list.** `App.tsx`'s chain, `APP.pages` and the doors are written from one
   list. Every app gains, with no DSL for pages yet.
2. **`page`, `state`, `data` and `layout`, with `widget` limited to registered widgets.** The dex page above, in a
   scratch kit app against TerraPulse's API, proved by `data: strict`.
3. **The widget registry across the zoo,** standardising names one widget at a time.
4. **`action`, for writes,** with the mesh as a binding that has its own check.
5. **Pages as modules with `mount()`,** for boot, once boot has a loader, a store and signatures.

## 7. Risks and open questions for Brad

1. **The format of the script.** YAML (above), plain data in TypeScript checked by `tsc` (no parser to write, types
   free), or a grammar of its own (like Impera's Lean side). My recommendation is typed TS data first. A YAML or
   grammar surface can compile to it later.
2. **Where the hand-written code goes.** The rule proposed: generated files are never edited. Hand-written code
   lives beside the spec (`dex.page.ts`) and is named from it. Is that the line Brad wants? It is the same line
   as Lean-to-Rust's generated and hand-written halves.
3. **TerraPulse moves off Next.js.** Today it is rendered on the server, with about 60 MDX and article pages and a
   sitemap. A kit app is a static single-page app, with agent pages from kit-cdn for crawlers. The move changes
   how TerraPulse is found by search. The MDX pages need the kit's `Markdown`, or stay where they are for a time.
4. **Widgets the kit must grow first:** a server-paged table, a map for 20,000 points with tracks, a chart on a
   real time axis (`Lines` takes evenly spaced steps and three series at most), and a filter builder from a
   kind's columns. Each is kit work, checked and tagged, before the TerraPulse page can be all kit.
5. **TerraPulse's API needs two plain HTTP routes** (search with filters, describe a kind). They belong to its own
   repository and agent. The logic exists (`dex/search.py`, `_dossier_keys`).
6. **Words.** Every app string is in en, es and ja. TerraPulse today is English only, and a dataset's names (kinds,
   columns) come from data. Are column names copy, or data shown as it comes?
7. **Boot injection is the largest open item.** It needs: a content store, signed manifests, who may publish, a
   loader with `unmount`, a sandbox with a scoped `B`, and sign-in on the line. None is designed in boot's docs.
   It should wait for kit issue 94 steps 3 to 5 and a phone test of boot.
8. **The widget props differ.** A registry hides that from the DSL, but the registry is a second description of
   each widget that can drift. `kit check` would have to hold it against each widget's TypeScript props.
9. **Order with work in flight.** TinyKit pins v0.3.222. Apex and Sprites pin v0.3.202 and declare no `reads`. A
   scratch app on the latest kit is the safest place for iteration 2.
