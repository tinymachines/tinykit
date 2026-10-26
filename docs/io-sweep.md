# The wait face sweep: every app onto lib/io

Brad, 2026-10-26: "tee up a sweep of the TK apps to id wait face". Where a reader waits on a TinyKit app, the kit's
busy cover (the wait face) should say so, once, with what is being read; nothing else should spin. The kit's
`lib/io` does it (v0.3.65, finished in v0.3.68 from amy-io's move onto it). amy-io is done (`docs/io.md` there is the
model). This is the rest of the fleet, read from each app's source on 2026-10-26 by two read-only sweeps; file:line
references are as of that day.

## The rule, as amy-io settled it

- **A call the reader waits on, with nothing else to do until it is back** (a Send, a Save, a delete, a first page with
  nothing to show yet): `io()` / `ioJson()` with a `label`, written bare in the app's own voice ("Starting the scan");
  the cover adds the ellipsis.
- **A call nobody waits on** (a poll, a timer, a stream's snapshot, a prefetch, an autosave, a refresh after an
  action): `io(..., { quiet: true })`. One place, one timeout, no cover.
- **One cover, never two.** A read already under the page's own `BusyFace` or `BusyPortal` goes quiet. Several
  `BusyFace`s on one page are themselves two covers (tinychase's Blocks): those become `BusyLine`.
- **A long wait with its own progress stays its own** (a stack minutes long, a model's weights, a generator job, a
  chunked transfer): a cover would hide the progress and hold the page for minutes. `busy(label).progress()` only where
  the app has no progress of its own.
- **An upload on bytes:** `ioUpload()` (one body) or `busy().progress(sent/size)` (a chunked one).
- **A file made on request** (an export, a zip, a CSV): `download(url, { label })`. A file that already exists, or a
  blob made in the page, stays as it is.
- **Timeouts:** io gives up after 30 s. A call that can take longer says so (`timeout`), or `0` for never: snailmail's
  drafting and Send (its nginx gives 300 s), events' first `/events?limit=50000`, tinychase's capsules and the 176 MB
  probe weights.

## Decided (Brad, 2026-10-26)

1. **A WorkButton under the cover:** a press that changes something (send, delete, approve, make) takes the cover,
   and its button is a plain button again; a press that adds to what the reader is already reading (Show more, a
   newer window) keeps its WorkButton and goes quiet, since a cover would stop the reading. (Gopher's "every Show more
   is a WorkButton" holds.)
2. **First reads:** quiet, shown as the kit's `BusyLine` (amy-io's look: the small weave beside the line) in place of
   the `Waiting` line. snailmail's `components/LoadState.tsx` is one file for all its pages.

## Kit first (v0.3.69, mine)

- The kit's own calls (`lib/account.ts` load, prefs, push) through `io(..., { quiet: true })`, so every call in every
  app has one timeout.
- `download` is two things today: `lib/download`'s `download(blob, name)` (a blob made in the page, saved) and
  `lib/io`'s `download(url, opts)` (fetched under the cover). The root index exports io's. Rename io's to
  `downloadFrom(url, opts)`, keep `download` in lib/io as its old name a while (amy-io uses it), so an import cannot
  pick the wrong one.
- A note in WorkButton's comment and the zoo on decision 1.

## The apps, smallest first

| App | Waited (labelled) | Quiet | Own spinners and loading text to retire | Size | Who | Riskiest |
|---|---|---|---|---|---|---|
| tinypeek | 0 | 0 (only the kit's load) | none | none: the bump | tm protocol | nothing |
| tinykit | 0 | 2 (`activity.ts:13,26`) | none | small | me | its "nothing covers the page once loaded" check |
| beta.bradley.io | 0 | 3 sites (`activity.ts:13`, `data.ts:22`, `lib/json.ts:10` polls) | `S1Door.tsx:21`, `S4Parts.tsx:34` (could be BusyLine) | small | me (tell port-bradley) | the 30 s poll against io's 30 s timeout |
| astrostack | 1 (`stacker.ts:23` sample frames) | 1 | none to retire; the stack's own `<progress>` and log stay | small | me | `/advanced` must keep its ids and words (mirrored in `web/advanced.js`); 13-minute check |
| sprites | 2 (`Maker.tsx:22` opening a sprite; `generator.ts:47` the ask) | 4 | keep `Maker.tsx:150`'s job seconds (the job is minutes: not a cover) | small | me | whether the job wants the kit's JobProgress instead |
| scan | 5 presses (`Scanner.tsx:103,67` start, finish, undo, discard; `Scans.tsx:20` delete) | 4 | none; `Scanner.tsx:124` is live progress, keep | small | me | decision 1 for its WorkButtons |
| traffic | 8 re-reads (a window press, a new address) | 8 first reads + the kit's load | none | small (one file, `lib/api.ts`) | me | `useApi` must tell a first read (quiet) from a re-read (labelled); 90-day queries against 30 s |
| events | 1 (`pred/data.ts:149` a predicted track: "Asking the model for its track") | 8 paths; 2 WebSockets stay | 7 lines ("Asking.", "Listening.", "Asking the model.", "Reading.", "Bringing up the map.", "Connecting to the stream.") | small | me | `/events?limit=50000` needs its own timeout |
| hotbits | 6 game presses + 1 Resample (`busyWhile` at the page: "Flipping the coins", "Rolling the dice", ...) | 6 | 10 lines ("asking the instrument", "reading the day", "sampling", "drawing entropy", ...) | medium | me | `regenerate()` serves a press and a refill; inner seed and archive fetches must stay quiet under the page's busyWhile |
| tinychase | 13 (TryPage, Capsules list and delete, Label next 25, Mesh groups, invites, Files open, capsule copy and keep) | 21 | `TryPage:63`, `CapsulesPage:80-81`, `CapsulePage:194,201,229,305`, `Home:72,79`, `Leaderboard:31`; the probe's own bar stays | medium | me | timeouts on big files (`timeout: 0`), `Range` and `keepalive` kept; Blocks' several BusyFaces at once (a broken one-cover today) |
| snailmail | about 28 (verdicts, answers, projects, drafts, Send, notifications, sign out) | about 54 (`useLoad` first reads, reloads, the docket prefetch) | `App.tsx:62`, `TodayPage:137`, `DocketPage:33`, `Docket.tsx:71`, `QuestionsPage:74` and a dozen "…" | medium | me | timeouts (drafting, Send: nginx allows 300 s); keep `ApiError.detail`, the 401 redirect, agents' 503 as data; an Approve label never says Sending; a restart waits for ingest (deploy.sh does) |
| Gopher | 21 presses and re-reads (orders to gophers, Show more x5, filters, Corpus search, job submit) | about 43 first reads, 17 polls | `Home.tsx:32`, `Osint.tsx:187` | large | gopher-c5 | a bug first: `useApi` (`lib/api.ts:118`) blanks to Waiting on every poll tick (10 s on /gophers, 60 s on /vuln), unmounting the WorldMap and a WorkButton mid-press. Fix it before the io move, in the same pass |

Downloads to move to `download()`: snailmail's report CSV (`MoneyPage:62`) and vCard (`ContactsPage:97`). Left as
they are: scan's saved scans (existing files, possibly large TIFFs), every local blob (astrostack PNGs, sprites .chr,
tinychase capsule copies, Gopher's local saves).

Uploads: tinychase's capsule upload (chunked: `busy("Sending the capsule").progress(sent / size)` in place of its own
"Sending… N%"). The mesh transfer stays quiet (minutes, and a cover would block the chat).

## Done (2026-10-26)

| App | Commit | What moved |
|---|---|---|
| amy-io | d960111 (and v0.3.70 e91f039) | the pilot: every call, 66 labelled; ioUpload for manuscripts, downloadFrom for exports |
| tinykit | 74e7286 | its two reads quiet; the zoo's io cover checked |
| beta.bradley.io | 6907a74 | its reads and polls quiet (20 s inside their interval) |
| astrostack | afb1621 | fetching the sample frames under the cover with progress; the list quiet; /advanced untouched |
| scan | ab88fdc | Scan, Finish PDF, Remove last page, discard, delete: plain buttons under the cover; the status poll quiet |
| sprites | 2afbe16, 727d6c7 | Make it and opening a sprite labelled; Keep in Your files a plain button under the cover (Brad); the job's minutes keep their own line |
| traffic | 720d2b3 | useApi: a first read quiet (Waiting), a re-read with rows on screen under the cover; 45 s (nginx gives 30) |
| events | aad76b6 | the model's track on a tap under the cover ("Asking the model for its track"); the rest quiet; own loading words to Waiting or BusyLine, the streams' kept |
| hotbits | 07c3c65 | the six games and Resample/Pour under busyWhile ("Flipping the coins" ...), plain buttons; `regenerate(pressed)` keeps the refill quiet; inner seed and archive reads quiet; ten own loading words to BusyLine, the instrument's real states kept |
| snailmail | 7ed76de..e93f2fd | `call(..., { label, timeout })`: every changing press under the cover (Approve never says Sending), 60/120/240 s timeouts; reports CSV and vCard by downloadFrom; ApiError, the 401 redirect and agents' 503-as-data kept |
| tinychase | 1bf5693..f5ebc30 | 13 waits labelled; the capsule upload under busy() with progress; capsules read with timeout 0; one-cover fixed (Blocks, the Zoo and FilePreview now BusyLine); `scripts/check-io.ts` |
| Gopher | a0f6d6e..d834b64 (gopher-c5) | useApi keeps its rows through a poll (the blank-on-poll bug); every call through lib/io, 35 s; first reads quiet; a re-read over rows covered with the route's label; orders, the job submit and the channels' Search plain buttons under the cover (an OrderButton keeps "Queued (order N)"); the Show mores quiet WorkButtons; Home's and Osint's own lines BusyLine |

## Order

1. Kit v0.3.69 (the kit's own calls quiet, `downloadFrom`, the note).
2. Done: the small apps (above), each: bump to v0.3.69,
   the moves, the app's check plus one io case (a slowed waited-on call shows `.io-cover` with its label and clears; a
   quiet one never shows it), deploy, live check, push.
3. Done: hotbits, tinychase, snailmail (above).
4. Gopher by its own session, the useApi fix first. tinypeek's bump by its own.

Each app's wording rules stand (no em dashes anywhere; amy-io's word list; snailmail's LANGUAGE.md; Gopher's
LANGUAGE.md and nothing of cbcli on the page; events names the model as the model's).

## Found by the sweep, done (kit v0.3.71, 2026-10-26)

- `hint` on the cover (io, ioUpload, busy, busyWhile): a second, quieter line about the wait.
- `ioJson` refuses a 2xx that is not JSON (an IoError), where it handed the text back as data.
- `window.__io`: a check sees a call at once, before its cover.
- `BusyLine group`: lines on one read show one; hotbits uses it (e63f755: the archive's three views, the board's
  first poll).
- `downloadFrom` on a 401 sends the reader to sign in and back (`signIn: false` opts out); not yet driven in a browser.
- tinychase (215c138): Mesh's first read quiet; a capsule's slider runs its queries once, under the cover, when it is
  let go (a key or a value set from outside runs at once). The drag itself is not driven by a check yet.
- Still open: tinychase's `check-tryit` fails on a click after an answer, as it did before the sweep.

The sweep is done: every app is on lib/io. Kit v0.3.71 is on every app with a site (2026-10-26; tinypeek 0e5bc28
by its own session).

## Next for the kit (from Gopher and traffic)

- **useRead** (a hook): both traffic and Gopher wrote the same rule into their useApi: a first read quiet (Waiting),
  a poll keeps the rows (quiet, a failed poll too), a re-read over rows on screen under the cover with a label, a
  read that follows typing quiet. The next app should not write it a third time.
- **PressButton**: moving changing presses off WorkButton lost its done line; Gopher wrote an OrderButton (a plain
  button, disabled while its call is out, a status line that outlasts polls, no spinner of its own). The kit's would
  serve every app's changing presses.
