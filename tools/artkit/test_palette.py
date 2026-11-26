"""artkit with another project's palette (--palette), run as that project runs it: a palette need not have a colour
called cream. Sprites' lamp (2026-11-25) stopped on KeyError 'cream' in stage_simplify, and the day render and a
rig's eye read it too; all three now take the paper's colour, the palette's ground when it has no cream.

    uv run --with pytest pytest -q test_palette.py
"""
from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

import pytest

HERE = Path(__file__).resolve().parent
PAL = json.loads((HERE / "palette.json").read_text())
SPEC = json.loads((HERE / "cels" / "oriole.json").read_text())
SHIPPED = (HERE / SPEC["out"]).resolve()


def _abs(rel: str) -> Path:
    p = Path(rel).expanduser()
    return p if p.is_absolute() else (HERE / p).resolve()


@pytest.mark.skipif(not _abs(PAL["pages"]).is_dir(), reason="no amy-io checkout beside this one (the board pages)")
def test_a_palette_with_no_cream_builds_the_oriole_as_shipped(tmp_path: Path) -> None:
    # the oriole's own project, moved: its palette without cream (the ground is the same colour), its spec, its pages
    pal = {**PAL, "pages": str(_abs(PAL["pages"])), "art": str(_abs(PAL["art"])),
           "colors": {k: v for k, v in PAL["colors"].items() if k != "cream"}}
    assert PAL["ground"]["day"] == PAL["colors"]["cream"]["day"]
    (tmp_path / "palette.json").write_text(json.dumps(pal))
    (tmp_path / "cels").mkdir()
    spec = {**SPEC, "behaviour": str((HERE / SPEC["behaviour"]).resolve()), "out": "oriole.cel.json"}
    (tmp_path / "cels" / "oriole.json").write_text(json.dumps(spec))

    run = subprocess.run([sys.executable, str(HERE / "artkit.py"), "--palette", str(tmp_path / "palette.json"), "cel", "oriole"],
                         cwd=HERE, capture_output=True, text=True, timeout=300, check=False)
    assert run.returncode == 0, run.stderr[-2000:]
    built, shipped = json.loads((tmp_path / "oriole.cel.json").read_text()), json.loads(SHIPPED.read_text())
    # the same rigs as the shipped file: the eye and the previews took the ground, which is the cream's colour
    assert built["rigs"] == shipped["rigs"]
    assert any((tmp_path / "out" / "preview").glob("cel-oriole-*/3-simple*"))
