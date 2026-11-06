// /zoo and /zoo/widgets: the kit's widget zoo and widget bench (@tinymachines/kit pages/ZooPage and WidgetBenchPage,
// in the kit since v0.2.0; the idea and the Specimen are tinychase's widget zoo), fed this demo's own measured series:
// commits a day in the kit and its apps, from their git logs at build time (public/data/activity.json, scripts/data.sh).
import ZooPage, { type ZooData } from "@tinymachines/kit/pages/ZooPage";
import { Markdown } from "@tinymachines/kit/components/Markdown";
import { StreetMap } from "@tinymachines/kit/components/StreetMap";
import WidgetBenchPage from "@tinymachines/kit/pages/WidgetBenchPage";
import { useActivity, type Activity } from "../activity";
import { fromMarkdown } from "@tinymachines/kit/lib/reading";
import readme from "../../README.md?raw";
import { APP } from "../app.config";

// the bench's reader reads this app's own README as a book
const READING = fromMarkdown(readme, `${APP.name}'s README`);

function zooData(a: Activity | null): ZooData | null {
  if (!a) return null;
  return {
    days: a.days,
    unit: ["commit", "commits"],
    label: "Commits, last 60 days",
    across: "across the kit and its apps",
    source: `Commits from each repository's git log, read when this site was built (${a.generated.slice(0, 16).replace("T", " ")} UTC).`,
    stat: { k: "Apps on the kit", v: Object.keys(a.repos).length - 1, unit: "and the kit" },
  };
}

export default function Zoo() {
  // the demo shows every piece: the two specimens on the kit's optional peers (marked, maplibre-gl) are installed here
  return <ZooPage data={zooData(useActivity())} extras={{ Markdown, StreetMap }} />;
}

export function Widgets() {
  const a = useActivity();
  const lines = a ? Object.entries(a.repos).map(([k, r]) => `${k}: ${r.commits60} commits${r.tag ? `, at ${r.tag}` : ""}`) : [];
  return <WidgetBenchPage data={zooData(a)} ticker={lines} text={READING} />;
}
