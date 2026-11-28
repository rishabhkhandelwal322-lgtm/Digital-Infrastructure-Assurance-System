# DIA - Presentation Kit

## Slide outline (8 slides, ~6 minutes)
1. **Title** - Digital Infrastructure Assurance: simulate, reroute, recover.
2. **Problem** - Subsea cables carry the vast majority of intercontinental internet traffic; a few cuts, outages or cyberattacks can disrupt millions of users. Operators need to ask "what if?" before it happens.
3. **Solution** - AI-assisted simulator: failure -> affected regions -> alternative routes -> threat score -> recovery actions.
4. **Architecture** - React/Tailwind/Leaflet <-> FastAPI <-> NetworkX graph + risk engine <-> illustrative dataset (diagram from README).
5. **How the engine works** - Latency/capacity-weighted graph, 91 traffic flows, shortest-path rerouting, link utilisation.
6. **Threat score** - six weighted factors, explainable (show the weights table).
7. **Live demo** - script below.
8. **Limitations & next steps** - illustrative data; next: real public datasets, ML threat prediction, repair-time simulation, live telemetry feeds.

## Live demo script (3 min)
1. Open Dashboard -> point out the map, resilience score and stats.
2. Pick **Red Sea Corridor Cut** -> Run. Narrate: red dashed links = failed, Cairo turns amber (isolated), blue/amber links carry the detour.
3. Click a route in *Alternative routes* -> green highlight; note latency increase %.
4. Read the top *Critical* recommendation (satellite/emergency capacity for Cairo).
5. Reset -> **European IXP Cyberattack** -> score jumps to High; show regional card for Europe and security recommendations.
6. Custom failure: click Singapore on the map -> Run -> show worldwide knock-on effects.

## Likely judge questions
- *Is this live data?* No - illustrative data by design; the engine works on any dataset in the same schema.
- *Where is the AI?* Graph algorithms + explainable risk model + rule-based decision support; architecture is ready for ML (anomaly detection, threat prediction) - transparent scoring was chosen so every number can be justified.
- *How is the score computed?* Six weighted factors (README table), calibrated so a single cable cut is Low and multi-hub attacks are High.
- *How would it scale?* NetworkX handles thousands of nodes; heavy cases move to cached/async jobs.

## Pre-demo checklist
- [ ] Backend running at :8000 and `/docs` opens
- [ ] Frontend `.env` points to the backend; dashboard loads the map (needs internet for map tiles)
- [ ] Run every preset once; take screenshots as backup
- [ ] Browser zoom 100%, full screen
