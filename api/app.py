"""TinyKit's own API: FastAPI on 127.0.0.1:8150 behind nginx, for tinykit.tinymachines.ai. kitapi (the kit's Python half) gives it the
base routes, /api/v1/health, /api/v1/about (app.yaml and the build answering) and /api/v1/whoami, and who is signed
in: member() and require_member() as a route's dependency. This app's own routes go under /api/v1/ (nginx keeps the
path; the kit's account service answers sign-in, the account, Your files and push instead).

On the mesh (kitapi.mesh, kit issue 70; the kit's docs/mesh.md), for /mesh to show it at work with nothing made up:
- the topic `tinykit.pulse` says how many of TinyKit's pages are on the mesh now, whenever that changes and at
  least every 30 seconds;
- a note a signed-in reader sends to this server is answered to that reader's own pages, saying it was heard.
With no site key (a check, a run by hand) the server is off the mesh and does neither.

Run by deploy/tinykit-api.service; by hand: uv run --directory api uvicorn app:app --host 127.0.0.1 --port 8150
"""
import asyncio
import logging
from contextlib import asynccontextmanager
from pathlib import Path

from kitapi import create_app, mesh

log = logging.getLogger("tinykit.mesh")
PULSE_EVERY, PULSE_LOOK = 30.0, 2.0

app = create_app(Path(__file__).parent)


def pulse(last: int | None = None) -> int:
    """Say how many pages are on the mesh, if that is not what was last said. Returns the count."""
    n = mesh.who("app:.")
    if n != last:
        mesh.send("topic:.pulse", "pulse", {"pages": n})
    return n


def heard(m: dict) -> None:
    """A note from a signed-in reader's page: answered to that reader's pages."""
    if m.get("kind") == "note" and str(m.get("from", "")).startswith("user:"):
        text = str(m.get("body", {}).get("text", ""))[:200]
        mesh.send(m["from"], "heard", {"text": text, "by": "TinyKit's server"}, id=f"heard-{m['seq']}")


async def _heard(m: dict) -> None:
    await asyncio.to_thread(heard, m)


async def _pulse() -> None:
    last, since = None, 0.0
    while True:
        try:
            if since >= PULSE_EVERY:
                last, since = None, 0.0   # said again though nothing changed, so a page that just came sees one soon
            last = await asyncio.to_thread(pulse, last)
        except Exception as e:   # noqa: BLE001 (the account service restarting: try again at the next look)
            log.info("pulse: %s", type(e).__name__)
        await asyncio.sleep(PULSE_LOOK)
        since += PULSE_LOOK


mesh.join(app, on=_heard)
_before = app.router.lifespan_context


@asynccontextmanager
async def _lifespan(a):
    async with _before(a) as st:
        task = asyncio.create_task(_pulse()) if mesh.on() else None
        try:
            yield st
        finally:
            if task:
                task.cancel()


app.router.lifespan_context = _lifespan
