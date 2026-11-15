"""TinyKit's API, with the account service played by kitapi.testing (no network, no real accounts).
uv run --directory api pytest
"""
import pytest
from fastapi.testclient import TestClient
from kitapi.testing import Accounts

from app import app

client = TestClient(app, base_url="https://tinykit.tinymachines.ai")


@pytest.fixture(autouse=True)
def accounts(monkeypatch):
    return Accounts({"ka=good": ("u_123", "brad")}, site="https://tinykit.tinymachines.ai").install(monkeypatch)


def test_the_base_routes():
    assert client.get("/api/v1/health").json() == {"ok": True, "app": "tinykit"}
    a = client.get("/api/v1/about").json()
    assert (a["id"], a["name"], a["site"], a["api"]) == ("tinykit", "TinyKit", "https://tinykit.tinymachines.ai", {"port": 8150})
    assert client.get("/api/v1/whoami").json() == {"signed_in": False}
    assert client.get("/api/v1/whoami", headers={"cookie": "ka=good"}).json()["handle"] == "brad"


def test_off_the_mesh_without_a_site_key(monkeypatch, tmp_path):
    from kitapi import mesh
    monkeypatch.delenv("KIT_SITE_KEY", raising=False)
    monkeypatch.setenv("STATE_DIRECTORY", str(tmp_path))
    assert not mesh.on()
    with TestClient(app) as c:   # the app starts and stops with no pulse and no line
        assert c.get("/api/v1/health").status_code == 200


def test_the_pulse_says_how_many_pages_when_it_changes(accounts, monkeypatch):
    import app as tk
    monkeypatch.setenv("KIT_SITE_KEY", "ks_test")
    n = tk.pulse(None)
    assert n == 0 and accounts.mesh[-1]["to"] == "topic:test.pulse" and accounts.mesh[-1]["kind"] == "pulse" and accounts.mesh[-1]["body"] == {"pages": 0}
    assert tk.pulse(n) == 0 and len(accounts.mesh) == 1   # nothing changed: nothing said


def test_a_readers_note_is_answered_to_the_reader(accounts, monkeypatch):
    import app as tk
    monkeypatch.setenv("KIT_SITE_KEY", "ks_test")
    tk.heard({"seq": 41, "from": "user:u_123", "kind": "note", "body": {"text": "hello"}})
    assert accounts.mesh[-1]["to"] == "user:u_123" and accounts.mesh[-1]["kind"] == "heard" and accounts.mesh[-1]["body"] == {"text": "hello", "by": "TinyKit's server"}
    assert accounts.mesh[-1]["id"] == "heard-41"
    tk.heard({"seq": 42, "from": "server:world", "kind": "note", "body": {}})   # not a reader: not answered
    tk.heard({"seq": 43, "from": "user:u_123", "kind": "other", "body": {}})
    assert len(accounts.mesh) == 1
