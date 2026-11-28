# DIA API Reference  (base URL `http://127.0.0.1:8000`, interactive docs at `/docs`)

| Method | Path | Purpose |
|---|---|---|
| GET | `/` | Health check |
| GET | `/api/infrastructure` | Nodes, links, regions (for the map) |
| GET | `/api/scenarios` | Predefined crisis scenarios |
| POST | `/api/simulate` | Run a simulation -> full result |
| POST | `/api/threat-score` | Threat score + regional scores only |
| POST | `/api/recommendations` | Recovery actions only |
| GET | `/api/routes?source=lon&target=bom&failed_edges=med-india-express&k=3` | Alternative paths (+ baseline) |
| GET | `/api/risk/baseline` | Structural weak points + resilience score |
| GET | `/api/stats` | Dashboard summary numbers |

## POST /api/simulate body
```json
{ "scenario_id": "red-sea-cut" }
```
or a custom failure (any combination):
```json
{ "name": "My test", "type": "cyberattack", "failed_nodes": ["fra","ams"], "failed_edges": ["india-sea"],
  "region": "Oceania", "center": {"lat": 35.68, "lon": 139.69}, "radius_km": 1000 }
```
`type` = `cable_cut | natural_disaster | cyberattack | power_outage | node_outage` (drives which recommendations appear).

## Response (abridged)
```json
{
  "scenario": {"id": "...", "name": "...", "type": "...", "description": "..."},
  "summary": "High threat (55.6/100). 3 nodes and 9 links affected...",
  "threat": {"score": 55.6, "level": "High", "breakdown": [{"factor": "capacity_loss", "value": 0.18, "weight": 0.25, "contribution": 11.9}],
             "lost_capacity_tbps": 640, "users_impacted_millions": 360},
  "regions": [{"region": "Europe", "score": 71.2, "level": "High", "offline_nodes": ["lon","fra","ams"], "...": "..."}],
  "failed_nodes": [], "failed_edges": [], "impacted_edges": [], "isolated_nodes": [], "affected_regions": [],
  "flows": [{"source": "bom", "target": "fra", "status": "rerouted", "baseline_path": [], "new_path": [], "new_edges": [],
             "baseline_latency_ms": 0, "new_latency_ms": 0, "latency_increase_pct": 0, "max_utilization": 0.6}],
  "utilization": {"link-id": 0.42},
  "recommendations": [{"priority": "Critical", "category": "Security", "action": "...", "reason": "...", "targets": []}]
}
```
Errors: `400` nothing to simulate, `404` unknown scenario/node/link id.
