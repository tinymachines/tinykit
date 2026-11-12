import "./app.ts";   // first: defineApp() runs before any kit module reads its config
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";
import PadPage from "@tinymachines/kit/pages/PadPage";
import "./styles/globals.css";
import { registerSW } from "@tinymachines/kit/lib/pwa";
import { startTheme } from "@tinymachines/kit/lib/theme";

startTheme();
registerSW();

// launch.tinymachines.ai (kit #82, Brad 2026-11-07): the same build, but on that host every path is the full-screen
// app pad and nothing else, installed from the root, the only place iOS lets a web app be added to the home screen
// from. Its manifest starts and scopes at / (public/launch.manifest.json); TinyKit's own /pad keeps pad.manifest.json.
const launcher = /^launch\./.test(location.hostname);
createRoot(document.getElementById("root")!).render(<StrictMode>{launcher ? <PadPage manifest="/launch.manifest.json" /> : <App />}</StrictMode>);
