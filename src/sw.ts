/// <reference lib="webworker" />
// The service worker: the kit's, with this app's choices. The build fills in self.__WB_MANIFEST. /api and /data pass
// straight through; so do /extensions and /docs, plain pages beside the app (extensions/README.md), never the shell.
import { startWorker } from "@tinymachines/kit/sw";
declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: { url: string; revision: string | null }[] };
startWorker({ manifest: self.__WB_MANIFEST, prefix: "tinykit", pass: /^\/(api|data|extensions|docs)(\/|$)/, force: import.meta.env.VITE_FORCE_UPDATE === "1" });
