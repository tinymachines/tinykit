// The front door: what the kit is, the apps built on it, and the ways in.
import { onLink } from "@tinymachines/kit/lib/router";
import { ShareButton } from "@tinymachines/kit/components/ShareButton";
import { ReadAloud } from "@tinymachines/kit/components/ReadAloud";
import { BUILT_IN, current, isDark, useTheme } from "@tinymachines/kit/lib/theme";
import { AppPlate, FamilyChip, ThemeChip } from "@tinymachines/kit/components/AppPlate";
import { app } from "@tinymachines/kit/app";
import { useApps, type KitApp } from "../activity";

// The app's badge: its mark on its own theme's ground (the kit's AppPlate, promoted from here), the theme it opens in
// and its hue in the Meatball Labs family as chips (ThemeChip, FamilyChip). Their colours are the app's own data.
function Badge({ a }: { a: KitApp }) {
  if (!a.logo && !a.theme && !a.family) return null;
  return (
    <>
      <AppPlate logo={a.logo} logoDark={a.logoDark} theme={a.theme} size={30} />
      <span className="tk-tags">
        {a.theme ? <ThemeChip swatch={a.theme} small /> : null}
        {a.family ? <FamilyChip family={a.family} small /> : null}
      </span>
    </>
  );
}

export default function Home() {
  useTheme();
  const mark = isDark(current()) && app().logoDark ? app().logoDark : app().logo;
  const list = useApps();
  const here = app().site;
  return (
    <article className="tk-home">
      <p className="kicker">TinyKit · <b>the app kit, shown working</b></p>
      <div className="tk-hero">
        <img src={mark} alt="" width={120} height={120} className="tk-mark" />
        <div>
          <h1>TinyKit</h1>
          <p className="lede">SysForge&rsquo;s app kit, the one every tinymachines app is built on. One package of TypeScript source that gives an app its look, its frame and Menu, themes checked for contrast, install and offline, sharing with a QR code, passkey sign-in, and every sensor a web page can read. This site is a whole app on it, so everything here works.</p>
        </div>
      </div>
      <p className="controls">
        <a className="btn" href="/zoo" onClick={onLink}>The widget zoo</a>
        <a className="btn quiet" href="/zoo/widgets" onClick={onLink}>Widget bench</a>
        <a className="btn quiet" href="/sensors" onClick={onLink}>Sensors</a>
        <a className="btn quiet" href="/look" onClick={onLink}>Look around</a>
        <a className="btn quiet" href="/scan" onClick={onLink}>Scan a code</a>
        <ShareButton label="Share" />
      </p>
      <ReadAloud />

      <section className="panel tk-sec">
        <h2>What you get</h2>
        <dl className="kv">
          <dt>The look</dt><dd>Large type and high contrast, on purpose: a primary reader has low vision. Kicker, title, lede, sheet, panel, buttons, toggles, segmented controls, chips, stats. <a href="/zoo" onClick={onLink}>The zoo</a> shows them all.</dd>
          <dt>The frame</dt><dd>One header with one Menu button, one footer with who is signed in and the build. The Menu opens doors to rooms of pages; a page you cannot use yet stays listed with what it takes.</dd>
          <dt>Themes</dt><dd>{BUILT_IN.length} built in and any number made by the reader, every one checked for contrast (text 7:1, quiet text 4.5:1) before it can be kept or shared. <a href="/theme" onClick={onLink}>Try one.</a></dd>
          <dt>Install and offline</dt><dd>A service worker keeps every built file and waits for your Reload before updating. <a href="/app" onClick={onLink}>This app</a> reads what this device actually holds.</dd>
          <dt>Sharing</dt><dd>The phone's own Share menu, copy, save, every place a link can go, and a QR code written from the standard with no library.</dd>
          <dt>Sign-in</dt><dd>Passkeys, by hand (WebAuthn, no library), against an account service. <a href="/account" onClick={onLink}>Make one here</a>; it holds your name, your preferences and any files you add.</dd>
          <dt>Look around</dt><dd>Augmented reality: the sky drawn on the camera&rsquo;s picture, the sun and its path today, the moon in its phase, the North Star, worked out on the phone from the time and where you stand. Works on iPhone too, where there is no WebXR; on Android phones that have WebXR, a tape measure. <a href="/look" onClick={onLink}>Hold your phone up.</a></dd>
          <dt>Scan a code</dt><dd>QR codes read with the camera or from a photo, on the phone: a reader written from the standard, like the QR maker, so iPhone reads them too (Android&rsquo;s own reader is used where it has one). It says what a code holds before anything opens: where a link goes, a Wi-Fi network and its password, a phone number. <a href="/scan" onClick={onLink}>Point it at one.</a></dd>
          <dt>Speech</dt><dd>The phone reads a page to you, a block at a time, marking where it is (the button above); and dictation, saying it instead of typing it, into any field. <a href="/zoo#read-aloud" onClick={onLink}>Both in the zoo.</a></dd>
          <dt>Notifications</dt><dd>Web Push to the devices you turn it on for, one app at a time, sent by the account service or by an app&rsquo;s own server. Signed in, <a href="/account#notifications" onClick={onLink}>turn it on and send yourself a test</a>. On iPhone, add the app to the Home Screen first.</dd>
          <dt>Your files</dt><dd>Kept on the device and mirrored to the account, so every device you sign in on has them; a change made on two devices before they sync keeps both. A picker for choosing, dropping or pasting files. <a href="/files" onClick={onLink}>Add one.</a></dd>
          <dt>Sensors and widgets</dt><dd>Plain web components with no framework: compass, level, gyroscope, accelerometer, GPS, sound, light, battery, network, the flashlight and NFC tags (Android), a ticker, a dial, a hold-to-confirm. <a href="/sensors" onClick={onLink}>Sensors</a>, <a href="/zoo/widgets" onClick={onLink}>the bench</a>.</dd>
        </dl>
      </section>

      <section className="panel tk-sec">
        <h2>Built on it, and in the works</h2>
        <ul className="grid3 tk-cards">
          {list?.apps.map((a) => {
            if (!a.site) return (
              <li key={a.id}>
                <div className="card">
                  <b>{a.name}</b>
                  <span className="tk-what">{a.what}</span>
                  <small>In development, no site yet{a.last ? ` · last commit ${a.last}` : ""}</small>
                  <Badge a={a} />
                </div>
              </li>
            );
            const href = a.site === here ? "/" : a.site;
            return (
              <li key={a.id}>
                <a className="card" href={href} onClick={href === "/" ? onLink : undefined}>
                  <b>{a.name}</b>
                  <span className="tk-what">{a.what}</span>
                  {a.card?.line ? <span className="tk-line">{a.card.line}</span> : null}
                  <small>{a.commits60} commits in the last 60 days{a.kit ? ` · kit ${a.kit}` : ""}</small>
                  <Badge a={a} />
                </a>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="panel tk-sec">
        <h2>Start one</h2>
        <p>One command makes an app: a copy of the kit's example with your name in it, the kit pinned to its newest tag, a git repo, and its packages installed. <a href="/start" onClick={onLink}>The whole path</a>, from that to a live site.</p>
        <pre className="code">cd ~/projects/kit && ./scripts/new-app.sh myapp ~/projects/myapp https://myapp.example.com</pre>
      </section>

      <p className="src">TinyKit is the front of the house of <a href="https://sysforge.ai/#tinykit">SysForge</a>, the platform as a whole: its services and connections are the back, and TinyKit is the part a person holds. The kit is <code>@tinymachines/kit</code> (tinymachines/kit, private), TypeScript source for a Vite and React app with no build step of its own. {list?.kit ? <>Its newest tag is {list.kit}.</> : null} The commit counts and the tag each app pins are read from its checkout when this site is built.</p>
    </article>
  );
}
