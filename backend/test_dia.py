from fastapi.testclient import TestClient
import analyzer
from main import app, model

client = TestClient(app)


def test_graph_loads():
    assert len(model.nodes) == 29 and len(model.edges) == 52
    assert model.baseline_risk()["bridges"] == []          # fully redundant baseline


def test_all_scenarios_run_and_are_bounded():
    for sid in model.scenarios:
        r = analyzer.analyze(model, {"scenario_id": sid})
        assert 0 <= r["threat"]["score"] <= 100 and r["recommendations"]


def test_single_cable_cut_is_low_threat():
    r = analyzer.analyze(model, {"failed_edges": ["transatlantic-north"]})
    assert r["threat"]["level"] == "Low"


def test_cyberattack_worse_than_single_cut():
    a = analyzer.analyze(model, {"scenario_id": "euro-ixp-cyberattack"})["threat"]["score"]
    b = analyzer.analyze(model, {"failed_edges": ["transatlantic-north"]})["threat"]["score"]
    assert a > b


def test_api_endpoints():
    assert client.get("/").json()["status"] == "ok"
    assert len(client.get("/api/infrastructure").json()["nodes"]) == 29
    assert len(client.get("/api/scenarios").json()) == 6
    r = client.post("/api/simulate", json={"scenario_id": "red-sea-cut"}).json()
    assert r["threat"]["score"] > 0 and r["failed_edges"]
    assert client.post("/api/simulate", json={}).status_code == 400
    assert client.post("/api/simulate", json={"failed_nodes": ["zzz"]}).status_code == 404
    rt = client.get("/api/routes", params={"source": "lon", "target": "bom", "failed_edges": ["med-india-express"]}).json()
    assert rt["alternatives"] and rt["alternatives"][0]["latency_ms"] >= rt["baseline"][0]["latency_ms"]
    assert "resilience_score" in client.get("/api/risk/baseline").json()
    assert client.get("/api/stats").json()["nodes"] == 29
