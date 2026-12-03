// The front door: what the kit is, the apps built on it, and the ways in.
import { onLink } from "@tinymachines/kit/lib/router";
import { ShareButton } from "@tinymachines/kit/components/ShareButton";
import { ReadAloud } from "@tinymachines/kit/components/ReadAloud";
import { BUILT_IN } from "@tinymachines/kit/lib/theme";
import { Hero } from "@tinymachines/kit/components/Hero";
import { AppPlate, FamilyChip, ThemeChip } from "@tinymachines/kit/components/AppPlate";
import { app } from "@tinymachines/kit/app";
import { useCopy } from "@tinymachines/kit/lib/copy";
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
  const t = useCopy();
  const name = app().name;
  const list = useApps();
  const here = app().site;
  return (
    <article className="tk-home">
      <p className="kicker">{name} · <b>{t("home.kicker")}</b></p>
      <Hero>
        <h1>{name}</h1>
        <p className="lede">{t("home.lede")}</p>
      </Hero>
      <p className="controls">
        <a className="btn" href="/zoo" onClick={onLink}>{t("home.links.zoo")}</a>
        <a className="btn quiet" href="/zoo/widgets" onClick={onLink}>{t("home.links.bench")}</a>
        <a className="btn quiet" href="/sensors" onClick={onLink}>{t("home.links.sensors")}</a>
        <a className="btn quiet" href="/look" onClick={onLink}>{t("home.links.look")}</a>
        <a className="btn quiet" href="/scan" onClick={onLink}>{t("home.links.scan")}</a>
        <ShareButton label={t("home.links.share")} />
      </p>
      <ReadAloud />

      <section className="panel tk-sec">
        <h2>{t("home.get.title")}</h2>
        {/* A link that ends its entry is a target of its own (the kit's link rule, a.standalone; kit v0.3.268 fails a
            short one): at a phone's width "Point it at one." wrapped onto a line to itself, 20 px tall, and which of
            the five does so turns on the words and the language. Each stands on its own line under its text
            (styles/tinykit.css). A link with words after it is in a sentence, and is as it was. */}
        <dl className="kv">
          <dt>{t("home.get.look.term")}</dt><dd>{t("home.get.look.text")} <a href="/zoo" onClick={onLink}>{t("home.get.look.link")}</a> {t("home.get.look.after")}</dd>
          <dt>{t("home.get.frame.term")}</dt><dd>{t("home.get.frame.text")}</dd>
          <dt>{t("home.get.themes.term")}</dt><dd>{t("home.get.themes.text", { n: BUILT_IN.length })} <a className="standalone" href="/theme" onClick={onLink}>{t("home.get.themes.link")}</a></dd>
          <dt>{t("home.get.install.term")}</dt><dd>{t("home.get.install.text")} <a href="/app" onClick={onLink}>{t("home.get.install.link")}</a> {t("home.get.install.after")}</dd>
          <dt>{t("home.get.sharing.term")}</dt><dd>{t("home.get.sharing.text")}</dd>
          <dt>{t("home.get.signin.term")}</dt><dd>{t("home.get.signin.text")} <a href="/account" onClick={onLink}>{t("home.get.signin.link")}</a>{t("home.get.signin.after")}</dd>
          <dt>{t("home.get.lookAround.term")}</dt><dd>{t("home.get.lookAround.text")} <a className="standalone" href="/look" onClick={onLink}>{t("home.get.lookAround.link")}</a></dd>
          <dt>{t("home.get.scan.term")}</dt><dd>{t("home.get.scan.text")} <a className="standalone" href="/scan" onClick={onLink}>{t("home.get.scan.link")}</a></dd>
          <dt>{t("home.get.speech.term")}</dt><dd>{t("home.get.speech.text")} <a className="standalone" href="/zoo#read-aloud" onClick={onLink}>{t("home.get.speech.link")}</a></dd>
          <dt>{t("home.get.notifications.term")}</dt><dd>{t("home.get.notifications.text")} <a href="/account#notifications" onClick={onLink}>{t("home.get.notifications.link")}</a>{t("home.get.notifications.after")}</dd>
          <dt>{t("home.get.files.term")}</dt><dd>{t("home.get.files.text")} <a className="standalone" href="/files" onClick={onLink}>{t("home.get.files.link")}</a></dd>
          <dt>{t("home.get.widgets.term")}</dt><dd>{t("home.get.widgets.text")} <a href="/sensors" onClick={onLink}>{t("home.get.widgets.sensors")}</a>{t("home.get.widgets.between")} <a href="/zoo/widgets" onClick={onLink}>{t("home.get.widgets.bench")}</a>{t("home.get.widgets.after")}</dd>
        </dl>
      </section>

      <section className="panel tk-sec">
        <h2>{t("home.apps.title")}</h2>
        <ul className="grid3 tk-cards">
          {list?.apps.map((a) => {
            if (!a.site) return (
              <li key={a.id}>
                <div className="card">
                  <b>{a.name}</b>
                  <span className="tk-what">{a.what}</span>
                  <small>{a.last ? t("home.apps.devLast", { date: a.last }) : t("home.apps.dev")}</small>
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
                  <small>{a.kit ? t("home.apps.commitsKit", { n: a.commits60, tag: a.kit }) : t("home.apps.commits", { n: a.commits60 })}</small>
                  <Badge a={a} />
                </a>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="panel tk-sec">
        <h2>{t("home.start.title")}</h2>
        <p>{t("home.start.text")} <a href="/start" onClick={onLink}>{t("home.start.link")}</a>{t("home.start.after")}</p>
        <pre className="code">cd ~/projects/kit && ./scripts/new-app.sh myapp ~/projects/myapp https://myapp.example.com</pre>
      </section>

      <p className="src">{t("home.src.before", { name })} <a href="https://sysforge.ai/#tinykit" translate="no">SysForge</a>{t("home.src.after", { name })} <code>@tinymachines/kit</code> {t("home.src.kit")} {list?.kit ? <>{t("home.src.tag", { tag: list.kit })}</> : null} {t("home.src.data")}</p>
    </article>
  );
}
