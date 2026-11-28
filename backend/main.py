"""DIA backend - FastAPI.  Run:  uvicorn main:app --reload --port 8000   (docs at /docs)"""
from functools import lru_cache
from typing import List, Optional

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import PlainTextResponse
from pydantic import BaseModel, Field

import analyzer
import insights
from simulator import InfrastructureModel

app = FastAPI(title="Digital Infrastructure Assurance (DIA) API", version="2.0.0",
              description="Simulates failures in ILLUSTRATIVE global digital infrastructure, "
                          "with replays of REAL historical incidents.")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
model = InfrastructureModel()
INCIDENT_NOTE, INCIDENTS = insights.load_incidents()


class Center(BaseModel):
    lat: float
    lon: float


class SimulationRequest(BaseModel):
    scenario_id: Optional[str] = Field(None, description="Use a predefined scenario id")
    name: Optional[str] = None
    type: Optional[str] = Field(None, description="cable_cut | natural_disaster | cyberattack | power_outage | node_outage")
    failed_nodes: List[str] = []
    failed_edges: List[str] = []
    region: Optional[str] = None
    center: Optional[Center] = None
    radius_km: Optional[float] = None


def _spec(req: SimulationRequest):
    d = req.model_dump(exclude_none=True)
    return d


@app.get("/")
def health():
    return {"status": "ok", "service": "DIA API", "nodes": len(model.nodes), "edges": len(model.edges),
            "disclaimer": model.disclaimer}


@app.get("/api/infrastructure")
def infrastructure():
    return {"disclaimer": model.disclaimer, "nodes": list(model.nodes.values()), "edges": list(model.edges.values()),
            "regions": sorted({n["region"] for n in model.nodes.values()})}


@app.get("/api/scenarios")
def scenarios():
    return list(model.scenarios.values())


@app.post("/api/simulate")
def simulate(req: SimulationRequest):
    if not (req.scenario_id or req.failed_nodes or req.failed_edges or req.region or req.center):
        raise HTTPException(400, "Provide a scenario_id or at least one failure (nodes, edges, region or center+radius).")
    try:
        return analyzer.analyze(model, _spec(req), INCIDENTS)
    except KeyError as e:
        raise HTTPException(404, str(e).strip("'\""))


@app.post("/api/threat-score")
def threat_score(req: SimulationRequest):
    r = simulate(req)
    return {"scenario": r["scenario"], "threat": r["threat"], "regions": r["regions"]}


@app.post("/api/recommendations")
def recommendations(req: SimulationRequest):
    r = simulate(req)
    return {"scenario": r["scenario"], "threat": {"score": r["threat"]["score"], "level": r["threat"]["level"]},
            "recommendations": r["recommendations"]}


@app.get("/api/routes")
def routes(source: str, target: str, failed_nodes: List[str] = Query(default=[]),
           failed_edges: List[str] = Query(default=[]), k: int = Query(3, ge=1, le=5)):
    for n in (source, target):
        if n not in model.nodes:
            raise HTTPException(404, f"Unknown node '{n}'")
    return {"source": source, "target": target,
            "baseline": model.alternative_routes(source, target, k=1),
            "alternatives": model.alternative_routes(source, target, failed_nodes, failed_edges, k)}


@lru_cache(maxsize=1)
def _baseline():
    risk = model.baseline_risk()
    # resilience = 100 - average threat across every single-link failure
    scores = [analyzer.threat_score(model, model.simulate({"failed_edges": [eid]}))["score"] for eid in model.edges]
    worst = sorted(zip(model.edges, scores), key=lambda t: t[1], reverse=True)[:5]
    risk["resilience_score"] = round(100 - sum(scores) / len(scores) * 3, 1)
    risk["worst_single_failures"] = [dict(id=i, name=model.edges[i]["name"], threat_score=s) for i, s in worst]
    return risk


@app.get("/api/risk/baseline")
def baseline():
    return _baseline()


@app.get("/api/stats")
def stats():
    return {"nodes": len(model.nodes), "links": len(model.edges),
            "submarine_links": sum(1 for e in model.edges.values() if e["kind"] == "submarine"),
            "total_capacity_tbps": model.total_capacity, "users_served_millions": model.total_users,
            "regions": len({n["region"] for n in model.nodes.values()}),
            "scenarios": len(model.scenarios), "incidents": len(INCIDENTS), "resilience_score": _baseline()["resilience_score"]}


# ------------------------------------------------------------------ v2: research + resilience lab
class CompareRequest(BaseModel):
    scenario_ids: List[str] = Field(default_factory=list, description="Preset scenario ids")
    incident_ids: List[str] = Field(default_factory=list, description="Historical incident ids to replay")


def _replay_spec(inc):
    if not inc.get("replay"):
        raise HTTPException(422, inc.get("replay_note", "This incident cannot be replayed on the physical model."))
    rp = {k: v for k, v in inc["replay"].items() if k != "note"}
    return dict(rp, id=inc["id"], name=f"Replay: {inc['title']}", description=inc["replay"]["note"])


def _incident(incident_id):
    if incident_id not in INCIDENTS:
        raise HTTPException(404, f"Unknown incident '{incident_id}'")
    return INCIDENTS[incident_id]


@app.get("/api/incidents")
def incidents():
    """Real historical incidents (researched, with sources), newest first."""
    return {"note": INCIDENT_NOTE,
            "incidents": sorted(INCIDENTS.values(), key=lambda i: i["date"], reverse=True)}


@app.get("/api/incidents/{incident_id}")
def incident(incident_id: str):
    return _incident(incident_id)


@app.post("/api/incidents/{incident_id}/replay")
def replay_incident(incident_id: str):
    """Run the incident's analogous failure on the illustrative network."""
    inc = _incident(incident_id)
    r = analyzer.analyze(model, _replay_spec(inc), INCIDENTS)
    r["incident"] = {k: inc[k] for k in ("id", "title", "date", "recovery", "recovery_days", "sources")}
    return r


@app.post("/api/compare")
def compare(req: CompareRequest):
    """Score several scenarios / incident replays side by side (empty body = every preset)."""
    specs = []
    for sid in req.scenario_ids or ([] if req.incident_ids else list(model.scenarios)):
        if sid not in model.scenarios:
            raise HTTPException(404, f"Unknown scenario '{sid}'")
        specs.append({"scenario_id": sid})
    for iid in req.incident_ids:
        specs.append(_replay_spec(_incident(iid)))
    return {"rows": insights.compare(model, specs)}


@lru_cache(maxsize=16)
def _mc(trials, k, seed, kind):
    return insights.monte_carlo(model, trials, k, seed, kind)


@app.get("/api/risk/montecarlo")
def montecarlo(trials: int = Query(200, ge=20, le=1000), k: int = Query(2, ge=1, le=6),
               seed: int = 42, kind: Optional[str] = Query(None, description="submarine | terrestrial")):
    """Random stress test: cut k random links, repeat `trials` times, report the threat distribution."""
    if kind not in (None, "submarine", "terrestrial"):
        raise HTTPException(400, "kind must be submarine or terrestrial")
    return _mc(trials, k, seed, kind)


@lru_cache(maxsize=1)
def _nodes_rank():
    return insights.node_criticality(model)


@app.get("/api/risk/nodes")
def node_ranking():
    """Every hub ranked by the threat score its single failure would cause."""
    return _nodes_rank()


@app.get("/api/nodes/{node_id}")
def node_detail(node_id: str):
    if node_id not in model.nodes:
        raise HTTPException(404, f"Unknown node '{node_id}'")
    links = [e for e in model.edges.values() if node_id in (e["source"], e["target"])]
    rank = next(r for r in _nodes_rank() if r["id"] == node_id)
    return {**model.nodes[node_id], "links": links, "failure_impact": rank}


@app.post("/api/report", response_class=PlainTextResponse)
def report(req: SimulationRequest):
    """Markdown incident report for a simulation (same body as /api/simulate)."""
    return insights.report_markdown(model, simulate(req))


@app.post("/api/incidents/{incident_id}/report", response_class=PlainTextResponse)
def incident_report(incident_id: str):
    return insights.report_markdown(model, replay_incident(incident_id))
