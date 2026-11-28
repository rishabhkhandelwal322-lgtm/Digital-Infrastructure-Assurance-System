"""DIA backend - FastAPI.  Run:  uvicorn main:app --reload --port 8000   (docs at /docs)"""
from functools import lru_cache
from typing import List, Optional

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

import analyzer
from simulator import InfrastructureModel

app = FastAPI(title="Digital Infrastructure Assurance (DIA) API", version="1.0.0",
              description="Simulates failures in ILLUSTRATIVE global digital infrastructure.")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
model = InfrastructureModel()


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
        return analyzer.analyze(model, _spec(req))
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
    scores = [analyzer.analyze(model, {"failed_edges": [eid]})["threat"]["score"] for eid in model.edges]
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
            "scenarios": len(model.scenarios), "resilience_score": _baseline()["resilience_score"]}
