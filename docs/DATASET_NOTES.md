# Dataset Notes (Member 3 - Research + Verification)

**Status: ILLUSTRATIVE.** Use this wording on slides: *"Illustrative infrastructure data - not live monitoring."*

## Schema (`backend/infrastructure.json`)
- `nodes[]`: `id, name, type (landing_station | ixp | data_center | hybrid), region, lat, lon, criticality (1-5), users_millions, satellite_backup (bool)`
- `edges[]`: `id (slug of name), name, source, target, kind (submarine | terrestrial), capacity_tbps` (+ `length_km`, `latency_ms` computed by the backend)
- `scenarios[]`: `id, name, type, description` + any of `failed_nodes`, `failed_edges`, `center + radius_km`

## What is real vs invented
| Field | Basis |
|---|---|
| City coordinates | Real (major interconnection cities) |
| Cable/link names | Invented generic names (no real cable is claimed) |
| Capacity (Tbps), users served, criticality | Invented; chosen to be plausible in relative terms |
| Route geometry | Straight lines between cities (cables are drawn as lines, not true seabed routes) |
| Scenarios | Inspired by well-known failure *types* (Red Sea/Suez cable cuts, Pacific seismic risk, IXP DDoS, grid blackouts) |

## Verification checklist for scenarios
- [x] Every link endpoint exists as a node (enforced by `build_dataset.py` asserts)
- [x] Every scenario id refers to existing nodes/links (asserted)
- [x] Baseline network has no bridges / articulation points (tested)
- [x] Scores bounded 0-100 and ordered sensibly (single cable cut = Low; IXP cyberattack = High)
- [ ] Team review of scenario descriptions before the demo
- [ ] Optional: replace invented capacities with ranges from public sources (e.g. TeleGeography public cable map, Cloudflare Radar, Internet Society Pulse) and cite them

## Real incidents (`backend/incidents.json`)
Unlike the network, these are **real** and cited. Schema: `id, title, date, category, location{name,lat,lon}, regions[], summary, cause, impact[], recovery, recovery_days (null = not reported), lessons[], sources[{title,url}], replay{type, failed_edges|failed_nodes, note} | null + replay_note`. See `docs/RESEARCH.md`.

## How to extend
Edit the `NODES`, `EDGES`, `SCENARIOS` tables in `backend/build_dataset.py`, run `python build_dataset.py`, restart the API. The frontend adapts automatically (no code change).
