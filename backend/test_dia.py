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


# ---------------------------------------------------------------- v2 features
import insights


def test_incident_dataset_is_sourced_and_valid():
    _, inc = insights.load_incidents()
    assert len(inc) >= 10
    for i in inc.values():
        assert i["sources"] and all(s["url"].startswith("https://") for s in i["sources"])
        rp = i.get("replay")
        if rp:
            assert all(e in model.edges for e in rp.get("failed_edges", []))
            assert all(n in model.nodes for n in rp.get("failed_nodes", []))
        else:
            assert i.get("replay_note")


def test_recovery_timeline_matches_failure_kind():
    cable = analyzer.analyze(model, {"scenario_id": "red-sea-cut"})["recovery_timeline"]
    power = analyzer.analyze(model, {"scenario_id": "south-asia-blackout"})["recovery_timeline"]
    assert cable["full_restoration"]["high_days"] > power["full_restoration"]["high_days"]
    assert cable["phases"][0]["phase"] == "Detect & alert"


def test_monte_carlo_is_reproducible_and_monotonic():
    a = insights.monte_carlo(model, trials=60, k=1, seed=7)
    b = insights.monte_carlo(model, trials=60, k=1, seed=7)
    c = insights.monte_carlo(model, trials=60, k=4, seed=7)
    assert a == b
    assert sum(h["count"] for h in a["histogram"]) == 60
    assert c["mean"] > a["mean"]          # more simultaneous cuts -> higher average threat


def test_v2_api_endpoints():
    inc = client.get("/api/incidents").json()["incidents"]
    assert inc[0]["date"] >= inc[-1]["date"]                      # newest first
    r = client.post("/api/incidents/red-sea-2024/replay").json()
    assert r["incident"]["id"] == "red-sea-2024" and r["recovery_timeline"]["phases"]
    assert client.post("/api/incidents/fastly-2021/replay").status_code == 422   # logical outage
    assert client.post("/api/incidents/nope/replay").status_code == 404
    rows = client.post("/api/compare", json={}).json()["rows"]
    assert len(rows) == 6 and rows[0]["score"] >= rows[-1]["score"]
    rows = client.post("/api/compare", json={"incident_ids": ["west-africa-2024"]}).json()["rows"]
    assert len(rows) == 1
    mc = client.get("/api/risk/montecarlo", params={"trials": 40, "k": 2}).json()
    assert mc["trials"] == 40
    ranking = client.get("/api/risk/nodes").json()
    assert len(ranking) == 29 and ranking[0]["threat_score"] >= ranking[-1]["threat_score"]
    assert client.get("/api/nodes/sin").json()["failure_impact"]["id"] == "sin"
    md = client.post("/api/report", json={"scenario_id": "red-sea-cut"})
    assert md.status_code == 200 and md.text.startswith("# DIA Incident Report")
    sim = client.post("/api/simulate", json={"scenario_id": "red-sea-cut"}).json()
    assert any(a["id"] == "red-sea-2024" for a in sim["historical_analogs"])
