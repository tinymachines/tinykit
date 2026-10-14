// The front door: what the kit is, the apps built on it, and the ways in.
import { onLink } from "@tinymachines/kit/lib/router";
import { ShareButton } from "@tinymachines/kit/components/ShareButton";
import { current, isDark, useTheme } from "@tinymachines/kit/lib/theme";
import { app } from "@tinymachines/kit/app";
import { useActivity } from "../activity";

const APPS = [
  { name: "tinychase", href: "https://tinychase.com", what: "Storm chasing on measured data: the dexes, the kiosks, the mesh. The kit was carved out of it." },
  { name: "AstroStack", href: "https://astro.tinychase.com", what: "Stacks night photographs on your own phone, in WebAssembly. Nothing is uploaded." },
  { name: "hotbits", href: "https://hotbits.tinymachines.ai", what: "Random from radioactive decay: the instrument live, its bytes drawn, six games on real decay." },
  { name: "TinyKit", href: "/", what: "This site: the kit itself, every piece working." },
];

export default function Home() {
  useTheme();
  const mark = isDark(current()) && app().logoDark ? app().logoDark : app().logo;
  const act = useActivity();
  return (
    <article className="tk-home">
      <p className="kicker">TinyKit · <b>the app kit, shown working</b></p>
      <div className="tk-hero">
        <img src={mark} alt="" width={120} height={120} className="tk-mark" />
        <div>
          <h1>TinyKit</h1>
          <p className="lede">The kit every tinymachines app is built on. One package of TypeScript source that gives an app its look, its frame and Menu, themes checked for contrast, install and offline, sharing with a QR code, passkey sign-in, and every sensor a web page can read. This site is a whole app on it, so everything here works.</p>
        </div>
      </div>
      <p className="controls">
        <a className="btn" href="/zoo" onClick={onLink}>The widget zoo</a>
        <a className="btn quiet" href="/zoo/widgets" onClick={onLink}>Widget bench</a>
        <a className="btn quiet" href="/sensors" onClick={onLink}>Sensors</a>
        <ShareButton label="Share" />
      </p>

      <section className="panel tk-sec">
        <h2>What you get</h2>
        <dl className="tk-kv">
          <dt>The look</dt><dd>Large type and high contrast, on purpose: a primary reader has low vision. Kicker, title, lede, sheet, panel, buttons, toggles, segmented controls, chips, stats. <a href="/zoo" onClick={onLink}>The zoo</a> shows them all.</dd>
          <dt>The frame</dt><dd>One header with one Menu button, one footer with who is signed in and the build. The Menu opens doors to rooms of pages; a page you cannot use yet stays listed with what it takes.</dd>
          <dt>Themes</dt><dd>Four built in and any number made by the reader, every one checked for contrast (text 7:1, quiet text 4.5:1) before it can be kept or shared. <a href="/theme" onClick={onLink}>Try one.</a></dd>
          <dt>Install and offline</dt><dd>A service worker keeps every built file and waits for your Reload before updating. <a href="/app" onClick={onLink}>This app</a> reads what this device actually holds.</dd>
          <dt>Sharing</dt><dd>The phone's own Share menu, copy, save, every place a link can go, and a QR code written from the standard with no library.</dd>
          <dt>Sign-in</dt><dd>Passkeys, by hand (WebAuthn, no library), against an account service. <a href="/account" onClick={onLink}>Make one here</a>; it holds your name and preferences and nothing else.</dd>
          <dt>Sensors and widgets</dt><dd>Plain web components with no framework: compass, level, gyroscope, accelerometer, GPS, sound, light, battery, network, a ticker, a dial, a hold-to-confirm. <a href="/sensors" onClick={onLink}>Sensors</a>, <a href="/zoo/widgets" onClick={onLink}>the bench</a>.</dd>
        </dl>
      </section>

      <section className="panel tk-sec">
        <h2>Built on it</h2>
        <div className="tk-apps">
          {APPS.map((a) => (
            <a key={a.name} className="tk-app" href={a.href} onClick={a.href.startsWith("/") ? onLink : undefined}>
              <b>{a.name}</b>
              <span>{a.what}</span>
              {act?.repos[a.name.toLowerCase()] ? <small>{act.repos[a.name.toLowerCase()].commits60} commits in the last 60 days</small> : null}
            </a>
          ))}
        </div>
      </section>

      <section className="panel tk-sec">
        <h2>Start one</h2>
        <p>One command makes an app: a copy of the kit's example with your name in it, the kit pinned to its newest tag, a git repo, and its packages installed. <a href="/start" onClick={onLink}>The whole path</a>, from that to a live site.</p>
        <pre className="tk-code">cd ~/projects/kit && ./scripts/new-app.sh myapp ~/projects/myapp https://myapp.example.com</pre>
      </section>

      <p className="src">The kit is <code>@tinymachines/kit</code> (tinymachines/kit, private), TypeScript source for a Vite and React app with no build step of its own. {act ? <>This build carries the kit at {act.repos.kit?.tag ?? "its newest tag"}.</> : null} The commit counts are read from each repository's git log when this site is built.</p>
    </article>
  );
}
