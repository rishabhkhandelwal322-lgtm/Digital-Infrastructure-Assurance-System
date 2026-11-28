# Team Responsibilities - Status

## Member 1 - Frontend (React, Tailwind, Leaflet)  [DONE]
- [x] Homepage (hero, capabilities, how-it-works) - `Home.jsx`
- [x] Dashboard with stat cards - `Dashboard.jsx`, `StatCards.jsx`
- [x] Global infrastructure map (nodes, subsea/terrestrial links, failure + re-route + load colouring, legend) - `InfraMap.jsx`
- [x] Crisis simulator (preset + custom failures, click map nodes to pick) - `Simulator.jsx`
- [x] Threat score gauge, factor breakdown, regional threat cards - `ThreatPanel.jsx`
- [x] Alternative routes panel with map highlight - `RoutesPanel.jsx`
- [x] Recommendations panel - `Recommendations.jsx`
- [x] Backend integration + error banner when API offline - `api.js`
- [x] v2: Incidents timeline with filters, sources and replay - `Incidents.jsx`
- [x] v2: Resilience lab (Monte Carlo histogram, hub ranking, weak points, comparison) - `Lab.jsx`
- [x] v2: Recovery timeline, comparable incidents, .md/.json export - `RecoveryTimeline.jsx`

## Member 2 - Backend + AI (Python, FastAPI, NetworkX)  [DONE]
- [x] FastAPI service, CORS, Swagger docs - `main.py`
- [x] Infrastructure graph + failure simulation (nodes, links, region, radius) - `simulator.py`
- [x] Alternative route calculation (shortest-latency + k-alternatives) - `simulator.py`
- [x] Risk/threat analysis (global + regional, explainable weights) - `analyzer.py`
- [x] Recovery recommendations (rule-based) - `analyzer.py`
- [x] Baseline structural risk (betweenness, bridges, resilience score)
- [x] v2: incident API + replay, compare, Monte Carlo, hub ranking, node detail, Markdown reports - `main.py`, `insights.py`
- [x] v2: research-calibrated recovery timeline + historical analogs on every simulation
- [x] Automated tests - `test_dia.py` (9 passing)

## Member 3 - Research + Integration  [DONE / to review]
- [x] Illustrative dataset (29 nodes, 52 links, 6 scenarios) - `build_dataset.py`
- [x] Scenario verification + dataset notes - `docs/DATASET_NOTES.md`
- [x] Integration contract (API doc) - `docs/API.md`
- [x] Presentation + demo script - `docs/PRESENTATION.md`
- [x] v2: 11 real incidents researched and cited - `backend/incidents.json`, `docs/RESEARCH.md`
- [ ] Spot-check every source link in RESEARCH.md before the demo
- [ ] Final dry run of the demo on the presentation laptop (see checklist in PRESENTATION.md)
