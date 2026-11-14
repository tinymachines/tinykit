# Open questions for Brad, 2026-11-14

**Answered 2026-11-14: "yes to all your recommendations, go". All five are live:**

1. `/brains` keeps the oldest run of a setup and seed (apex, d0f4542).
2. `cite_steps` is a factor with the pool inside it: none, any lemma, earlier lemmas only (same commit).
3. traffic's own lines no longer name the machine (f810336): the manifest line, the tagline, two page descriptions
   and the Menu hint, in three languages. It can join `tm://` once the session that runs it adds it.
4. Common English is tinykit's fourth language (62c50cc), 257 strings. Kit v0.3.185 renames the two places in every
   language: "Try the widgets" ("Try the parts" in Common English) and "Look at the sky".
5. Live panels are steady in hotbits (e7ca7f1) and aloft (f220c96); kit #90 is closed.

What follows is the doc as asked.

Five questions from the tinykit session, each with a recommendation, then three things that wait on a word from
you in other sessions. A short answer per number is enough ("1 yes, 2 yes, 3 reword, ...").

State behind them: kit v0.3.184 is tagged and pushed, and live on 19 apps. Nothing is running in the background.

## 1. `/brains`: which run to keep when two share a setup and a seed

The apex session relayed your words: "keep seed 0's original run as the paired one on /brains". The general rule
that follows is: when two runs share a setup and a seed, the oldest one is the paired run.

**Recommend: yes, keep the oldest.** The original run is the one earlier comparisons were made against, so
keeping it means no pair on the page changes under you when a rerun lands.

## 2. `/brains`: `cite_steps` and `cite_pool` as factors

The apex session asks for `cite_steps` to be a factor on `/brains`, with `cite_pool` inside it. `cite_recipes`,
`cite_k` and `cite_lemmas` would stay out of the pairing key.

**Recommend: yes to both.** They are the two settings its current batch varies, so without them the runs of that
batch would pair with each other as if they were repeats. I will not touch `~/projects/apex` while its batch
runs, and will tell the apex session your answer.

## 3. traffic: reword its description so it can join `tm://`

Traffic's manifest line reads: "Who is knocking on impera: every request nginx saw, every site, with history,
beside the router's drops." The `tm://` namespace is public, and this line names the machine.

**Recommend: reword, in the manifest line only.** Proposed: "Who is knocking: every request nginx saw, every
site, with history, beside the router's drops." The pages behind sign-in can keep "impera"; they are not
indexed. Say if you would rather keep the name and leave traffic out of `tm://`.

## 4. Common English: five choices before it goes on the site

The pilot rewrote Home (67 strings, reading grade 6.4 down to 1.6) and Buttons (167 strings, 5.7 down to 2.1).
Side by side: <https://claude.ai/artifact/DAQZQecwTYWTCtZ6Q2x1ZL>. Next step on your answers: a fourth language,
`en-plain`, in tinykit, with the reader and judge looped until the reader is not lost.

| Choice | Recommend | Why |
| --- | --- | --- |
| "widget" becomes "part" ("The parts zoo", "Parts bench") | Yes | The test reader did not know "widget". |
| Rename "Widget bench" | "Try the parts" | The reader was lost on "bench" twice, even as "Parts bench". |
| Rename "Look around" | "Look at the sky" | From the link alone the reader guessed a tour of the site. |
| American spelling (color, not colour) | Yes | The brief's reader is an average American adult. |
| What may be dropped | Engineering names on Home only (TypeScript, WebAuthn, WebXR, Web Push, web components) | The reader understood none of them, and each feature is still explained in plain words. |
| Developer pages (the zoo's markup, the bench's code) | Leave in current English | Their readers are builders; the plain version would lose the terms they search for. |

The two renames would change the place names in every language, in the Menu and on the pages together. If you
would rather not rename, the plain version keeps the current names and adds one sentence saying what each place
is for.

## 5. Steady panels (#90): where is the jumping worst?

The kit can now hold a live panel at the tallest size it has reached, so text that wraps no longer pushes the
page around. Each app has to mark its own live panels, and that is not done yet.

**Recommend: start with hotbits and aloft** unless you name a page. Both have the most live numbers above the
fold. If one page annoys you most, name it and it goes first.

## Waiting on you in other sessions

- **Grateful Pi:** pinned to v0.3.184 and its check passed (65dd20e). The deploy and the push are yours to call
  in its session.
- **tinynav:** still on v0.3.174. The roll needs your OK in the tinynav session, and maplibre 6 with it.
- **bradleyio:** still on v0.3.176. Eight uncommitted files from another session are in its tree, so I left it.

## Next, in order, once these are answered

1. Wire `en-plain` into tinykit (question 4).
2. Mark live panels steady in the apps (question 5).
3. About 2026-11-18: read the content policy reports; if empty, enforce the policy and close kit #74.
4. Kit #86 step 2: the solid button in the kit's own components.
5. Kit #85: sharing.
6. Kit #15: nginx from `app.yaml`.
