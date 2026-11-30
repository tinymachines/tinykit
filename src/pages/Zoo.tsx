// /zoo and /zoo/widgets: the kit's widget zoo and widget bench (@tinymachines/kit pages/ZooPage and WidgetBenchPage,
// in the kit since v0.2.0; the idea and the Specimen are tinychase's widget zoo), fed this demo's own measured series:
// commits a day in the kit and its apps, from their git logs at build time (public/data/activity.json, scripts/data.sh).
import ZooPage, { type ZooData } from "@tinymachines/kit/pages/ZooPage";
import { Markdown } from "@tinymachines/kit/components/Markdown";
import { MarkdownEditor } from "@tinymachines/kit/components/MarkdownEditor";
import { StreetMap } from "@tinymachines/kit/components/StreetMap";
import { Notebook } from "@tinymachines/kit/components/Notebook";
import WidgetBenchPage from "@tinymachines/kit/pages/WidgetBenchPage";
import { useActivity, type Activity } from "../activity";
import { fromMarkdown } from "@tinymachines/kit/lib/reading";
import readme from "../../README.md?raw";
import { APP } from "../app.config";
import { useMemo } from "react";
import { t, useCopy } from "@tinymachines/kit/lib/copy";


function zooData(a: Activity | null): ZooData | null {
  if (!a) return null;
  return {
    days: a.days,
    unit: [t("zoo.unitOne"), t("zoo.unitOther")],
    label: t("zoo.label"),
    across: t("zoo.across"),
    source: t("zoo.source", { when: a.generated.slice(0, 16).replace("T", " ") }),
    stat: { k: t("zoo.statApps"), v: Object.keys(a.repos).length - 1, unit: t("zoo.statUnit") },
  };
}

export default function Zoo() {
  useCopy();   // zooData's words follow the reader's language
  // the demo shows every piece: the two specimens on the kit's optional peers (marked, maplibre-gl) are installed here
  return <ZooPage data={zooData(useActivity())} extras={{ Markdown, MarkdownEditor, StreetMap, Notebook }} />;
}

export function Widgets() {
  const tr = useCopy();
  const a = useActivity();
  const lines = a ? Object.entries(a.repos).map(([k, r]) => (r.tag ? tr("zoo.tickerTag", { repo: k, n: r.commits60, tag: r.tag }) : tr("zoo.ticker", { repo: k, n: r.commits60 }))) : [];
  // the bench's reader reads this app's own README as a book
  const title = tr("zoo.readme", { name: APP.name });
  const reading = useMemo(() => fromMarkdown(readme, title), [title]);
  return <WidgetBenchPage data={zooData(a)} ticker={lines} text={reading} />;
}
