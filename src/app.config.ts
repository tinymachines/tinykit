// Who this app is: plain data, no kit code, so vite.config.ts can import it too (for the manifest and
// /seo.json). src/app.ts hands it to the kit; main.tsx imports that first.
import type { AppConfig } from "@tinymachines/kit/app";
import { THEMES } from "./theme";
import { WORDS } from "./words";
// the app's words (the kit's lib/copy, v0.3.138): English the source, Spanish in full
import en from "./copy/en.json";
import es from "./copy/es.json";
import ja from "./copy/ja.json";
// Common English (2026-11-14): the same pages in short sentences and everyday words; a key it lacks reads in English
import enPlain from "./copy/en-plain.json";

declare const __APP_VERSION__: string;
declare const __GIT_COMMIT__: string;
declare const __BUILD_DATE__: string;
const build = typeof __APP_VERSION__ === "string" ? { version: __APP_VERSION__, commit: __GIT_COMMIT__, date: __BUILD_DATE__ } : { version: "0.0.0", commit: "node", date: new Date().toISOString() };

// the app's name, typed once (app.yaml's name: says the same; kit check holds them together)
const NAME = "TinyKit";

export const APP: AppConfig = {
  name: NAME,
  tagline: "the app kit every tinymachines app is built on, shown working",
  site: "https://tinykit.tinymachines.ai",
  api: { port: 8150 },   // TinyKit's own API (api/, deploy/tinykit-api.service): FastAPI on the kit's kitapi, the base routes; sign-in stays the kit's
  prefix: "tinykit",
  yourFiles: "/files",
  // the mesh rides the boot line (kit #94, kit v0.3.196): one session above streamed HTTPS and a WebSocket, so a socket
  // that dies costs /mesh nothing. The gateway is boot.tinymachines.ai (app.yaml origins); the plain WebSocket where it is not.
  mesh: { line: "boot" },
  logo: "/logo.svg",
  logoDark: "/logo-dark.svg",
  protocol: "web+tinykit",
  build,
  copy: { en, "en-plain": enPlain, es, ja },
  theme: { default: "tinykit-paper", light: "tinykit-paper", dark: "tinykit-night", extra: THEMES },
  // each page's reads (kit v0.3.211, the sharing engine's chunk 5): every address on this host it asks for when opened,
  // which kit check holds to what it does (app.yaml data: strict), and the engine reads from /seo.json
  pages: [
    { path: "/", title: NAME, card: "home", index: true, words: WORDS["/"], kicker: "the app kit, shown working", reads: ["/data/apps.json"], agent: "home",
      description: "The kit every tinymachines app is built on: the kiosk look, the frame and Menu, themes checked for contrast, install and offline, sharing with a QR code, passkey sign-in, and every sensor a web page can read. This site is a whole app on it." },
    { path: "/zoo", title: "Widget zoo", card: "plain", index: true, words: WORDS["/zoo"], kicker: "every component", reads: ["/data/activity.json", "/api/v1/health"],
      description: "Every component in the kit, rendered live with the exact markup that produced it, and marked shipped, draft or idea." },
    { path: "/zoo/widgets", title: "Try the widgets", card: "plain", index: true, words: WORDS["/zoo/widgets"], kicker: "the web components", reads: ["/data/activity.json"],
      description: "The kit's interactive widgets, each one plain JavaScript file with no framework: ticker, day scrubber, dial, hold to confirm, compass, bubble level, gyroscope and accelerometer. Try them; each reports what it read." },
    { path: "/zoo/buttons", title: "Buttons", card: "plain", index: true, words: WORDS["/zoo/buttons"], kicker: "every button",
      description: "Every button in the kit, one model: solid, quiet and danger, every state from hover to busy, at least 44 pixels, in every theme, each measured where it stands." },
    { path: "/zoo/melt", title: "MeltKit", card: "plain", index: true, words: WORDS["/zoo/melt"], kicker: "melt and tie-dye",
      description: "The melt and the tie-dye ring from Grateful Pi: a player melted and ringed, a desk that tunes it live, where presses really land, and the settings to copy into an app." },
    { path: "/screens", title: "Screens", card: "plain", index: true, words: WORDS["/screens"], kicker: "one family a screen",
      description: "The kit's six families and this demo's four extensions, one a full screen each: a few of each family's pieces live, swipe or arrow between them, and a door into the zoo or the extension." },
    { path: "/sensors", title: "Sensors", card: "plain", index: true, words: WORDS["/sensors"], kicker: "sensors",
      description: "Everything your phone can sense that a web page may read, live: position, motion, sound, light, battery, network. Nothing is recorded or sent." },
    { path: "/look", title: "Look at the sky", card: "plain", index: true, words: WORDS["/look"], kicker: "look at the sky",
      description: "Augmented reality on the kit: the sky drawn on the camera's picture where it is for you now (the sun and its path today, the moon in its phase, the North Star), and a tape measure in AR on phones that have it." },
    { path: "/scan", title: "Scan a code", card: "plain", index: true, words: WORDS["/scan"], kicker: "scan",
      description: "Read a QR code with the camera or from a photo, on the phone, with a reader written from the standard, and see what it holds before anything opens." },
    { path: "/mesh", title: "The mesh", card: "plain", index: true, words: WORDS["/mesh"], kicker: "mesh",
      description: "The mesh at work: one line to the kit's gateway, how many of TinyKit's pages are on it now, a note to your own devices or to TinyKit's server, and what arrives." },
    { path: "/pad", title: "Apps", card: "plain", index: false, kicker: "every app",
      description: "Every app on the kit, full screen on black, nothing else: open it on your phone and add it to your home screen." },
    { path: "/start", title: "Start an app", card: "plain", index: true, words: WORDS["/start"], kicker: "start",
      description: "From nothing to a live app on the kit: one command makes it, one file says who it is, and a check and three host scripts put it online." },
    { path: "/theme", title: "Themes", card: "theme", index: true, words: WORDS["/theme"], kicker: "theme",
      description: "Pick, build and share a theme, set the text size and the font. Every theme is checked for contrast before it can be kept." },
    { path: "/app", title: "This app", card: "plain", index: true, words: WORDS["/app"], kicker: "app",
      description: `Install ${NAME} on your phone or computer. It works offline.` },
    { path: "/account", title: "Your account", card: "plain", index: false, kicker: "account", description: `Sign in to the ${NAME} demo with a passkey.` },
    { path: "/developers", title: "Use it from a program", card: "plain", index: true, words: WORDS["/developers"], kicker: "from a program", reads: ["/api/v1/about", "/api/openapi.json"],
      description: `An AI assistant (MCP), a script or a spreadsheet using ${NAME} as you, with a token: how to get one, how to connect, and every endpoint of its API.` },
    { path: "/files", title: "Your files", card: "plain", index: false, kicker: "files",
      description: "Your files, kept on this device and, signed in, in your account, so every device you sign in on has them." },
    { path: "/share", title: `Shared with ${NAME}`, card: "plain", index: false, kicker: "share",
      description: `What you have shared to ${NAME} from other apps. It stays on your device.` },
  ],
  // the share pictures (the kit's sharing engine, E3, kit v0.3.220): drawn by kit-cdn from sharing/card.svg, filled
  // with each page's own words and TinyKit's theme, never anything from a shared address
  sharing: { method: "template" },
  outside: /^\/(api|data)\//,
  frame: { pages: { "/pad": "none" } },   // kit #82: the full-screen app pad has no header or footer
  notHere: "the widget zoo, trying the widgets, the sensors, looking at the sky in AR, scanning a code, themes, sign-in and your files, all working.",
  account: { push: `${NAME} is a demo: it sends a notification only when you ask for a test.`, mail: "This is a demo: the account exists to show passkey sign-in working, and holds nothing but your name, your preferences and any files you add." },
  doors: [
    { id: "kit", title: "The kit", hint: "What it is, and every piece working.", pages: [
      { href: "/", title: "About", hint: "What the kit is and who uses it." },
      { href: "/zoo", title: "Widget zoo", hint: "Every component, live, with its markup." },
      { href: "/zoo/widgets", title: "Try the widgets", hint: "The web components: dial, hold, compass and more." },
      { href: "/zoo/buttons", title: "Buttons", hint: "Every button, every state, every theme." },
      { href: "/zoo/melt", title: "MeltKit", hint: "The melt and the tie-dye ring, tuned live." },
      { href: "/screens", title: "Screens", hint: "The families and the extensions, one a screen." },
      { href: "/sensors", title: "Sensors", hint: "Everything the phone can sense that a page may read." },
      { href: "/look", title: "Look at the sky", hint: "The sky on the camera's picture, and a tape measure in AR." },
      { href: "/scan", title: "Scan a code", hint: "A QR code, with the camera or from a photo." },
      { href: "/mesh", title: "The mesh", hint: "Messages between apps, servers and people, live." },
      { href: "/start", title: "Start an app", hint: "One command, one file, a check, a host." },
      { href: "/pad", title: "Apps, full screen", hint: "Every app, for your home screen." },
    ] },
    { id: "you", title: "You", hint: "Your account, how the app looks, this device.", pages: [
      { href: "/account", title: "Your account", hint: "A passkey.", me: true },
      { href: "/files", title: "Your files", hint: "Kept here and in your account." },
      { href: "/theme", title: "Themes", hint: "Colours, text size, the reading font." },
      { href: "/share", title: `Shared with ${NAME}`, hint: "What other apps sent here." },
      { href: "/app", title: "This app", hint: "Install it, and it works offline." },
      { href: "/developers", title: "Use it from a program", hint: "An AI assistant or a script, with a token." },
    ] },
  ],
  shortcuts: [
    { id: "zoo", label: "Zoo", href: "/zoo" },
    { id: "widgets", label: "Widgets", href: "/zoo/widgets" },
    { id: "screens", label: "Screens", href: "/screens" },
    { id: "sensors", label: "Sensors", href: "/sensors" },
    { id: "look", label: "Look at the sky", href: "/look" },
    { id: "scan", label: "Scan", href: "/scan" },
    { id: "start", label: "Start", href: "/start" },
    { id: "theme", label: "Themes", href: "/theme" },
    { id: "app", label: "This app", href: "/app" },
    { id: "account", label: "Account", href: "/account" },
  ],
  defaultShortcuts: ["zoo", "widgets", "sensors", "scan"],
};
