# Digital Infrastructure Assurance (DIA)

AI-powered prototype that **simulates failures in global digital infrastructure, identifies affected regions, finds alternative connectivity routes, calculates threat scores and recommends recovery actions.**

> **Important:** DIA is a working prototype built on **illustrative infrastructure data**. It does **not** monitor live global infrastructure. City locations are real; capacities, cable names, user counts and criticality values are invented for demonstration.

## Architecture
```
React + Tailwind + Leaflet  --HTTP/JSON-->  FastAPI  -->  simulator.py (NetworkX graph)
   (frontend/)                              (main.py)  -->  analyzer.py (threat score + recommendations)
                                                       -->  infrastructure.json (dataset)
```
| Layer | Files | What it does |
|---|---|---|
| Dataset | `backend/infrastructure.json`, `build_dataset.py` | 29 nodes, 52 links, 9 regions, 6 scenarios |
| Simulation | `backend/simulator.py` | Weighted graph (latency ms, capacity Tbps); removes failed nodes/links; reroutes 91 traffic flows; computes link load |
| Analysis | `backend/analyzer.py` | Threat score (0-100), regional scores, rule-based recommendations |
| API | `backend/main.py` | REST endpoints, CORS enabled, Swagger at `/docs` |
| UI | `frontend/src/**` | Home page, dashboard, global map, simulator, threat cards, routes, recommendations |

## Quick start
**Backend** (Python 3.10+)
```bash
cd backend
python -m venv venv && source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
python build_dataset.py                              # optional: regenerate infrastructure.json
uvicorn main:app --reload --port 8000                # API docs: http://127.0.0.1:8000/docs
pytest -q                                            # 5 tests
```
**Frontend** (Node 18+)
```bash
cd frontend
cp .env.example .env        # VITE_API_URL=http://127.0.0.1:8000
npm install
npm run dev                 # http://localhost:5173
```

## How the simulation works
1. **Graph**: nodes (landing stations, IXPs, data centres, hubs) and links (subsea + terrestrial). Link latency = distance x route factor / 200 km/ms + 0.5 ms.
2. **Traffic model**: a flow between every pair of critical nodes (criticality >= 4); demand = 0.05 x crit_a x crit_b Tbps. Flows use the shortest-latency path, which gives per-link load and utilisation.
3. **Failure**: remove failed nodes, failed links, a whole region, or everything within a radius of an epicentre. Nodes cut off from the main component are *isolated*.
4. **Re-route**: flows whose path broke are recomputed on the surviving graph -> new path, latency increase %, peak link utilisation. Flows with no path are *lost*.
5. **Threat score** = 100 x 2.6 x sum(weight x factor), capped at 100:

| Factor | Weight |
|---|---|
| Capacity lost | 0.25 |
| Users impacted (offline + isolated) | 0.20 |
| Traffic lost (no path) | 0.20 |
| Traffic disrupted (path broke) | 0.15 |
| Latency penalty (demand-weighted) | 0.10 |
| Newly congested links (>70% load) | 0.10 |

Levels: Low < 25, Moderate < 50, High < 75, Critical >= 75. Regional scores use users hit, regional capacity lost and latency increase.
6. **Recommendations**: explainable rules - satellite backup for isolated nodes, scenario-specific response (cyber / cable / disaster / power), top re-routes, traffic engineering on hot links, long-term diverse paths.

## Demo scenarios
| Scenario | Type | Typical result |
|---|---|---|
| Red Sea Corridor Cut | cable_cut | Moderate (~40), Cairo isolated, Europe-Asia traffic detours via Pacific/Eurasia |
| Pacific Earthquake | natural_disaster | Moderate (~31), Tokyo + Seoul offline |
| Atlantic Cable Severance | cable_cut | Moderate (~35) |
| European IXP Cyberattack | cyberattack | High (~56) |
| South Asia Grid Blackout | power_outage | High (~52) |
| Singapore Hub Failure | node_outage | Moderate (~46) |

## Limitations (be honest in the demo)
Illustrative data; one cable per city pair; static shortest-path routing (no BGP policy); demand is a simple model; weights are hand-calibrated, not learned. Future work: real datasets (e.g. public cable maps), ML-based anomaly/threat prediction, time-based repair simulation.
