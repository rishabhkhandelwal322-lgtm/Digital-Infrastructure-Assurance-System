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

## Member 2 - Backend + AI (Python, FastAPI, NetworkX)  [DONE]
- [x] FastAPI service, CORS, Swagger docs - `main.py`
- [x] Infrastructure graph + failure simulation (nodes, links, region, radius) - `simulator.py`
- [x] Alternative route calculation (shortest-latency + k-alternatives) - `simulator.py`
- [x] Risk/threat analysis (global + regional, explainable weights) - `analyzer.py`
- [x] Recovery recommendations (rule-based) - `analyzer.py`
- [x] Baseline structural risk (betweenness, bridges, resilience score)
- [x] Automated tests - `test_dia.py` (5 passing)

## Member 3 - Research + Integration  [DONE / to review]
- [x] Illustrative dataset (29 nodes, 52 links, 6 scenarios) - `build_dataset.py`
- [x] Scenario verification + dataset notes - `docs/DATASET_NOTES.md`
- [x] Integration contract (API doc) - `docs/API.md`
- [x] Presentation + demo script - `docs/PRESENTATION.md`
- [ ] Final dry run of the demo on the presentation laptop (see checklist in PRESENTATION.md)
