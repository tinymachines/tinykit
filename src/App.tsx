import { useEffect, useMemo } from "react";
import { lang, useCopy } from "@tinymachines/kit/lib/copy";
import { usePath, navigate } from "@tinymachines/kit/lib/router";
import { useAccount } from "@tinymachines/kit/lib/account";
import { describe } from "@tinymachines/kit/lib/seo";
import { applyHead } from "@tinymachines/kit/lib/head";
import { SiteHeader } from "@tinymachines/kit/components/SiteHeader";
import { SiteFooter } from "@tinymachines/kit/components/SiteFooter";
import { UpdateBar } from "@tinymachines/kit/components/UpdateBar";
import { SharePanel } from "@tinymachines/kit/components/SharePanel";
import ThemePage from "@tinymachines/kit/pages/ThemePage";
import SensorsPage from "@tinymachines/kit/pages/SensorsPage";
import LookPage from "@tinymachines/kit/pages/LookPage";
import ScanPage from "@tinymachines/kit/pages/ScanPage";
import MeshPage from "@tinymachines/kit/pages/MeshPage";
import PadPage from "@tinymachines/kit/pages/PadPage";
import ButtonsPage from "@tinymachines/kit/pages/ButtonsPage";
import LinksPage from "@tinymachines/kit/pages/LinksPage";
import MeltPage from "@tinymachines/kit/pages/MeltPage";
import SharePage from "@tinymachines/kit/pages/SharePage";
import AppPage from "@tinymachines/kit/pages/AppPage";
import Account from "@tinymachines/kit/pages/Account";
import FilesPage from "@tinymachines/kit/pages/FilesPage";
import DevelopersPage from "@tinymachines/kit/pages/DevelopersPage";
import Home from "./pages/Home";
import Zoo, { Widgets } from "./pages/Zoo";
import Start from "./pages/Start";
import NotHerePage from "@tinymachines/kit/pages/NotHerePage";
import ScreensPage, { type ScreenExtra } from "@tinymachines/kit/pages/ScreensPage";

// /screens (kit #68; cards since kit v0.3.193): the kit's six families one a card, and this demo's seven extension
// families beside them (extensions/README.md), each its own page shown small in its card with a door to open it full.
const screensExtra = (t: ReturnType<typeof useCopy>): ScreenExtra[] => [
  { id: "world", title: t("screens.world.title"), kicker: t("screens.world.kicker"), href: "/extensions/world/", line: t("screens.world.line") },
  { id: "canvas", title: t("screens.canvas.title"), kicker: t("screens.canvas.kicker"), href: "/extensions/canvas/", line: t("screens.canvas.line") },
  { id: "gamekit", title: t("screens.gamekit.title"), kicker: t("screens.gamekit.kicker"), href: "/extensions/gamekit/", line: t("screens.gamekit.line") },
  { id: "bench", title: t("screens.bench.title"), kicker: t("screens.bench.kicker"), href: "/extensions/bench/", line: t("screens.bench.line") },
  { id: "scratchkit", title: t("screens.scratchkit.title"), kicker: t("screens.scratchkit.kicker"), href: "/extensions/scratchkit/", line: t("screens.scratchkit.line") },
  { id: "themekit", title: t("screens.themekit.title"), kicker: t("screens.themekit.kicker"), href: "/extensions/themekit/", line: t("screens.themekit.line") },
  { id: "diagrams", title: t("screens.diagrams.title"), kicker: t("screens.diagrams.kicker"), href: "/extensions/diagrams/", line: t("screens.diagrams.line") },
];

export function App() {
  const t = useCopy();
  // one list a language: ScreensPage lays out its cells again when `extra` changes
  const l = lang();
  const extra = useMemo(() => screensExtra(t), [t, l]);   // eslint-disable-line react-hooks/exhaustive-deps -- l: t reads the language
  const path = usePath();
  const load = useAccount((s) => s.load);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { if (path === "/open") navigate("/", { replace: true }); }, [path]);
  useEffect(() => { applyHead(describe(location.pathname, location.search)); }, [path]);
  let page: React.ReactNode;
  if (path === "/") page = <Home />;
  else if (path === "/zoo") page = <Zoo />;
  else if (path === "/zoo/widgets") page = <Widgets />;
  else if (path === "/zoo/links") page = <LinksPage />;   // kit #89, #90: one look for links, and panels that grow once and stay
  else if (path === "/zoo/buttons") page = <ButtonsPage />;   // kit #78: every button, every state, every theme
  else if (path === "/zoo/melt") page = <MeltPage />;   // tinykit #4: MeltKit, the melt and the tie-dye ring (kit v0.3.178)
  else if (path === "/screens") page = <ScreensPage extra={extra} />;
  else if (path === "/pad") page = <PadPage />;   // kit #82: every app, full screen, for the home screen (no frame)
  else if (path === "/start") page = <Start />;
  else if (path === "/theme") page = <ThemePage />;
  else if (path === "/sensors") page = <SensorsPage />;
  else if (path === "/look") page = <LookPage />;
  else if (path === "/scan") page = <ScanPage />;
  else if (path === "/mesh") page = <MeshPage topics={[".pulse"]} />;   // kit v0.3.186 (kit #70): TinyKit's server says how many pages are on the mesh
  else if (path === "/share") page = <SharePage />;
  else if (path === "/app") page = <AppPage />;
  else if (path === "/account") page = <Account />;
  else if (path === "/files") page = <FilesPage />;
  else if (path === "/developers") page = <DevelopersPage />;
  else page = <NotHerePage path={path} more={[{ href: "/zoo", label: t("notHere.zoo") }]} />;
  return (
    <>
      <SiteHeader path={path} />
      <UpdateBar />
      <main>{page}</main>
      <SiteFooter path={path} />
      <SharePanel />
    </>
  );
}
