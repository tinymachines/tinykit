// /start: the path from nothing to a live app, the kit's docs/new-app.md as one drawing (the kit's Plan); the steps
// were written a second time as panels under it until 2026-11-05, and the two drifted (tinykit issue 3).
import { onLink } from "@tinymachines/kit/lib/router";
import { app } from "@tinymachines/kit/app";
import { Plan } from "@tinymachines/kit/components/Plan";
import type { Plan as PlanData } from "@tinymachines/kit/lib/plan";

// the same path as one drawing (the kit's lib/plan.ts; docs/new-app.plan.ts in the kit is the same data)
const PLAN: PlanData = {
  title: "From nothing to a live app",
  subtitle: "the eight steps below, in the order they run",
  lanes: { you: "You", kit: "The kit", host: "The host" },
  steps: [
    { title: "Make the app", detail: "A copy of the example with the name and site filled in, the kit pinned to its newest tag, a git repository, the packages installed.", lane: "kit", code: "./scripts/new-app.sh myapp ~/projects/myapp https://myapp.example.com" },
    { id: "write", title: "Say who it is, write the pages", detail: "src/app.config.ts is plain data; pages go in src/pages/, in the kiosk vocabulary, colours from the tokens.", lane: "you" },
    { title: "Register the site", detail: "The shared account service learns the host, so sign-in and Your files answer there.", lane: "host", code: "python -m accounts site add myapp --name \"My app\" --origin https://myapp.example.com" },
    { title: "An API of its own, if the app needs one", detail: "A FastAPI service on a loopback port and its unit; api: { port } in the config, and the kit carries it.", lane: "kit", code: "./scripts/new-api.sh ~/projects/myapp 8130" },
    { title: "Commit, then check", detail: "Typecheck, lint, build, then the built site in headless Chrome.", lane: "kit", code: "bun run check", gate: { pass: "ALL OK, and out/check-ok names the commit", fail: "fix it", back: "write" } },
    { title: "The host", parallel: [
      { title: "The nginx site", lane: "kit", code: "bun run nginx" },
      { title: "DNS", detail: "tinymachines.ai names by the kit; another zone by hand.", lane: "host", code: "bun run dns" },
      { title: "Setup", detail: "The web root, the site, the certificate, the API's unit.", lane: "host", code: "bun run setup" },
    ] },
    { title: "Deploy", detail: "Build, rsync to the web root, compare the live service worker; restart the API and wait for its health.", lane: "kit", code: "bun run deploy" },
    { title: "Live check, then push", detail: "The same check against the live site, then the commit goes up and the app joins the list on this site.", lane: "you", code: "bun run scripts/check-site.ts https://myapp.example.com\ngit push" },
  ],
};

export default function Start() {
  return (
    <article>
      <p className="kicker">{app().name} · <b>start an app</b></p>
      <h1>Start an app</h1>
      <p className="lede">From nothing to a live app on the kit. AstroStack took an afternoon by hand; HotBits, this site, Amy.io and Gopher came out of the command below.</p>
      <Plan plan={PLAN} />
      <section className="panel">
        <h2>Keep to the rules</h2>
        <p>bun only, no CDN at runtime, large type and high contrast, themes checked for contrast, and a page's claims measured, never assumed. A fix every app needs goes in the kit, checked and tagged there, never patched in one app.</p>
      </section>
      <p className="src">The full guide is the kit's <code>docs/new-app.md</code>. See every piece working first in <a href="/zoo" onClick={onLink}>the zoo</a>.</p>
    </article>
  );
}
