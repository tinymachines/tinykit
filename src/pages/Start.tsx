// /start: the path from nothing to a live app, the kit's docs/new-app.md as one drawing (the kit's Plan); the steps
// were written a second time as panels under it until 2026-11-05, and the two drifted (tinykit issue 3).
import { onLink } from "@tinymachines/kit/lib/router";
import { app } from "@tinymachines/kit/app";
import { Plan } from "@tinymachines/kit/components/Plan";
import type { Plan as PlanData } from "@tinymachines/kit/lib/plan";
import { useMemo } from "react";
import { lang, useCopy } from "@tinymachines/kit/lib/copy";

// the same path as one drawing (the kit's lib/plan.ts; docs/new-app.plan.ts in the kit is the same data), its words
// from the copy containers (the commands stay as they are)
const plan = (t: ReturnType<typeof useCopy>): PlanData => ({
  title: t("start.plan.title"),
  subtitle: t("start.plan.subtitle"),
  lanes: { you: t("start.plan.lanes.you"), kit: t("start.plan.lanes.kit"), host: t("start.plan.lanes.host") },
  steps: [
    { title: t("start.plan.make.title"), detail: t("start.plan.make.detail"), lane: "kit", code: "./scripts/new-app.sh myapp ~/projects/myapp https://myapp.example.com" },
    { id: "write", title: t("start.plan.write.title"), detail: t("start.plan.write.detail"), lane: "you" },
    { title: t("start.plan.register.title"), detail: t("start.plan.register.detail"), lane: "host", code: "python -m accounts site add myapp --name \"My app\" --origin https://myapp.example.com" },
    { title: t("start.plan.api.title"), detail: t("start.plan.api.detail"), lane: "kit", code: "./scripts/new-api.sh ~/projects/myapp 8130" },
    { title: t("start.plan.check.title"), detail: t("start.plan.check.detail"), lane: "kit", code: "bun run check", gate: { pass: t("start.plan.check.pass"), fail: t("start.plan.check.fail"), back: "write" } },
    { title: t("start.plan.host.title"), parallel: [
      { title: t("start.plan.host.nginx.title"), lane: "kit", code: "bun run nginx" },
      { title: t("start.plan.host.dns.title"), detail: t("start.plan.host.dns.detail"), lane: "host", code: "bun run dns" },
      { title: t("start.plan.host.setup.title"), detail: t("start.plan.host.setup.detail"), lane: "host", code: "bun run setup" },
    ] },
    { title: t("start.plan.deploy.title"), detail: t("start.plan.deploy.detail"), lane: "kit", code: "bun run deploy" },
    { title: t("start.plan.live.title"), detail: t("start.plan.live.detail"), lane: "you", code: "bun run scripts/check-site.ts https://myapp.example.com\ngit push" },
  ],
});

export default function Start() {
  const t = useCopy();
  // one plan a language: the kit's Plan redraws when the object changes
  const l = lang();
  const drawn = useMemo(() => plan(t), [t, l]);   // eslint-disable-line react-hooks/exhaustive-deps -- l: t reads the language
  return (
    <article>
      <p className="kicker">{app().name} · <b>{t("start.kicker")}</b></p>
      <h1>{t("start.title")}</h1>
      <p className="lede">{t("start.lede")}</p>
      <Plan plan={drawn} />
      <section className="panel">
        <h2>{t("start.rules.title")}</h2>
        <p>{t("start.rules.text")}</p>
      </section>
      <p className="src">{t("start.src.guide")} <code>docs/new-app.md</code>{t("start.src.guideAfter")} {t("start.src.see")} <a href="/zoo" onClick={onLink}>{t("start.src.zoo")}</a>{t("start.src.seeAfter")}</p>
    </article>
  );
}
