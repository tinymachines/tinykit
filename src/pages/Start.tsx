// /start: the path from nothing to a live app, the kit's docs/new-app.md in eight steps.
import { onLink } from "@tinymachines/kit/lib/router";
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

const STEPS: { title: string; text: string; code?: string }[] = [
  { title: "Make the app", text: "One command copies the kit's example app, fills in your name (also the storage prefix and the install id) and your site, pins the kit to its newest tag, makes a git repository and installs the packages. bun only; the kit installs over ssh from a private repository.",
    code: "cd ~/projects/kit && ./scripts/new-app.sh myapp ~/projects/myapp https://myapp.example.com\ncd ~/projects/myapp && bun run dev" },
  { title: "Say who the app is", text: "src/app.config.ts is plain data: the name, the tagline, the site, the logo, every page with a title and a description, the Menu's doors, the shortcuts, and the theme a new reader sees. The tab's title, the share text and the install dialog all come from it. A theme of your own is checked for contrast, and refused if its text is too faint." },
  { title: "Write the pages", text: "src/App.tsx switches on the path between the header and the footer. The kit's pages (Themes, Sensors, Share, This app, Account) are imported by path; yours go in src/pages/. Use the kiosk vocabulary the zoo shows, and read colours from the tokens, never written in: a reader's theme has to reach everything." },
  { title: "Offline and install", text: "src/sw.ts is three lines. Name the paths the app must never answer itself (your API) in `pass`, and the service worker keeps every built file and waits for the reader's Reload before updating." },
  { title: "Check it", text: "Copy the kit's scripts/check-example.ts: it drives the built site in headless Chrome, every page with no error, the frame, the Menu, a theme that survives a reload, sharing with its QR code, the sensors, offline. Add what your app does. The deploy refuses without a pass on the commit." },
  { title: "Put it online", text: "The kit's own command, from the app's directory: kit nginx writes the site, kit dns the record (tinymachines.ai names; another zone's by hand), kit setup the web root, the site and its certificate, and kit deploy builds, rsyncs to the web root and compares the live service worker with the build. Amy.io and Gopher went up this way on 2026-10-16." },
  { title: "An API of its own, when the app needs one", text: "Most apps need no service: the site is static files and /api/ is the kit's shared account service. An app with data of its own gets a FastAPI service on a loopback port from one command, says its port in src/app.config.ts, and the kit carries it from there: kit nginx splits /api/ so sign-in and Your files stay the account service and the rest goes to the service, kit setup installs and starts its unit, kit deploy restarts it, and the check talks to it. Gopher was the first.",
    code: "cd ~/projects/kit && ./scripts/new-api.sh ~/projects/myapp 8130\n# src/app.config.ts: api: { port: 8130 }" },
  { title: "Keep to the rules", text: "bun only, no CDN at runtime, large type and high contrast, themes checked for contrast, and a page's claims measured, never assumed. A fix every app needs goes in the kit, checked and tagged there, never patched in one app." },
];

export default function Start() {
  return (
    <article>
      <p className="kicker">TinyKit · <b>start an app</b></p>
      <h1>Start an app</h1>
      <p className="lede">From nothing to a live app on the kit. AstroStack took an afternoon by hand; hotbits, this site, Amy.io and Gopher came out of the command below.</p>
      <Plan plan={PLAN} />
      <ol className="tk-steps">
        {STEPS.map((s, i) => (
          <li key={i} className="panel">
            <h2><span className="tk-n">{i + 1}</span>{s.title}</h2>
            <p>{s.text}</p>
            {s.code ? <pre className="tk-code">{s.code}</pre> : null}
          </li>
        ))}
      </ol>
      <p className="src">The full guide is the kit's <code>docs/new-app.md</code>. See every piece working first in <a href="/zoo" onClick={onLink}>the zoo</a>.</p>
    </article>
  );
}
