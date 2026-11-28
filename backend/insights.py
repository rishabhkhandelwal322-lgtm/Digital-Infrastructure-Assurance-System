"""Research-backed insights layered on top of the simulation engine.

- recovery_timeline : phase-by-phase restoration estimate, calibrated on the real incidents in incidents.json
- historical_analogs: real incidents that resemble a simulated failure
- monte_carlo       : random multi-link failure stress test (distribution of threat scores)
- node_criticality  : rank every hub by the threat its loss would cause
- compare           : score several scenarios side by side
- report_markdown   : downloadable incident report
"""
import json
import random
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

import analyzer

INCIDENT_FILE = Path(__file__).with_name("incidents.json")


def load_incidents(path=INCIDENT_FILE):
    raw = json.loads(Path(path).read_text())
    return raw["note"], {i["id"]: i for i in raw["incidents"]}


# ---------------------------------------------------------------- recovery timeline
# Repair windows in days (low, high) per failure kind. Each range is anchored on real incidents:
#   subsea cable : West Africa 2024 ~3-9 weeks, Tonga 2022 ~38 days, Hengchun 2006 ~5 weeks,
#                  Red Sea 2024 ~4-5 months in a conflict zone (upper tail)
#   terrestrial  : land fibre is reachable by road crews -> typically days
#   power        : Iberia 2025 recovered within about a day as the grid came back
#   cyber/logical: Fastly 2021 < 1 h, Meta 2021 ~6 h, AWS 2025 ~14.5 h
REPAIR_DAYS = {
    "submarine": (14, 60, ["west-africa-2024", "tonga-2022", "hengchun-2006"]),
    "terrestrial": (1, 4, []),
    "power_outage": (0.5, 2, ["iberia-blackout-2025"]),
    "cyberattack": (0.25, 3, ["facebook-2021", "aws-us-east-1-2025"]),
    "node_outage": (0.5, 5, ["aws-us-east-1-2025"]),
    "natural_disaster": (7, 45, ["hengchun-2006", "tonga-2022"]),
}


def _fmt(days):
    hours = days * 24
    if hours < 1:
        return f"{max(1, round(hours * 60))} min"
    if hours < 48:
        return f"{round(hours)} h"
    if days < 21:
        return f"{round(days)} days"
    return f"{round(days / 7)} weeks"


def recovery_timeline(model, sim):
    stype = sim["spec"].get("type", "custom")
    kinds = {model.edges[e]["kind"] for e in sim["failed_edges"]}
    lost_flows = [f for f in sim["flows"] if f["status"] == "lost"]
    rerouted = [f for f in sim["flows"] if f["status"] == "rerouted"]
    isolated = sim["isolated_nodes"]

    phases = [dict(phase="Detect & alert", start_h=0, end_h=0.25,
                   detail="Monitoring flags loss of light / BGP session drops (Fastly detected its 2021 outage in 1 minute).")]
    if rerouted:
        phases.append(dict(phase="Automatic re-routing", start_h=0.1, end_h=24,
                           detail=f"{len(rerouted)} flows move to surviving paths via BGP / traffic engineering "
                                  "(in 2008 VSNL restored most connectivity within 24 h this way)."))
    if isolated:
        phases.append(dict(phase="Emergency capacity", start_h=24, end_h=24 * 7,
                           detail=f"Satellite / leased capacity for {len(isolated)} isolated node(s) "
                                  "(Tonga 2022 relied on satellite for ~5 weeks)."))

    # repair window = slowest component
    candidates = []
    if "submarine" in kinds:
        candidates.append(("Subsea cable repair", *REPAIR_DAYS["submarine"]))
    if "terrestrial" in kinds:
        candidates.append(("Terrestrial fibre repair", *REPAIR_DAYS["terrestrial"]))
    if sim["failed_nodes"]:
        key = stype if stype in REPAIR_DAYS else "node_outage"
        label = {"power_outage": "Power restoration", "cyberattack": "Attack containment & clean-up",
                 "natural_disaster": "Site recovery after disaster"}.get(key, "Facility restoration")
        candidates.append((label, *REPAIR_DAYS[key]))
    if not candidates:
        candidates.append(("Verification", 0.1, 0.5, []))
    label, lo, hi, refs = max(candidates, key=lambda c: c[2])
    phases.append(dict(phase=label, start_h=24, end_h=hi * 24,
                       detail=f"Estimated {_fmt(lo)} to {_fmt(hi)} based on comparable real incidents."))
    return dict(
        phases=phases,
        full_restoration=dict(low_days=lo, high_days=hi, label=f"{_fmt(lo)} - {_fmt(hi)}"),
        traffic_restored_by_rerouting_pct=round(100 * (1 - (sum(f["demand_tbps"] for f in lost_flows) /
                                                              sim["disrupted_demand"])) if sim["disrupted_demand"] else 100, 1),
        reference_incidents=refs,
        note="Ranges are calibrated on public incident reports (see /api/incidents); they are not a forecast.",
    )


# ---------------------------------------------------------------- historical analogs
def historical_analogs(incidents, sim, limit=3):
    failed_e, failed_n = set(sim["failed_edges"]), set(sim["failed_nodes"])
    stype = sim["spec"].get("type")
    scored = []
    for inc in incidents.values():
        rp = inc.get("replay") or {}
        overlap = len(failed_e & set(rp.get("failed_edges", []))) + len(failed_n & set(rp.get("failed_nodes", [])))
        same_type = stype is not None and (rp.get("type") == stype or inc["category"] == stype)
        score = overlap * 2 + (1 if same_type else 0)
        if score:
            scored.append((score, inc["date"], inc))
    scored.sort(key=lambda t: (t[0], t[1]), reverse=True)
    return [dict(id=i["id"], title=i["title"], date=i["date"], recovery=i["recovery"],
                 match="shares failed links/hubs" if s >= 2 else "same failure type") for s, _, i in scored[:limit]]


# ---------------------------------------------------------------- Monte Carlo stress test
def monte_carlo(model, trials=200, k=2, seed=42, kind=None):
    rng = random.Random(seed)
    pool = [e for e, d in model.edges.items() if kind is None or d["kind"] == kind]
    k = max(1, min(k, len(pool)))
    results = []
    for _ in range(trials):
        cut = rng.sample(pool, k)
        sim = model.simulate({"failed_edges": cut})
        t = analyzer.threat_score(model, sim)
        results.append((t["score"], cut, len(sim["isolated_nodes"])))
    scores = sorted(r[0] for r in results)
    pct = lambda p: scores[min(len(scores) - 1, int(p * len(scores)))]
    bins = [0] * 10
    for s in scores:
        bins[min(9, int(s // 10))] += 1
    worst = sorted(results, key=lambda r: r[0], reverse=True)
    tail = worst[: max(1, trials // 10)]
    freq = Counter(e for _, cut, _ in tail for e in cut)
    return dict(
        trials=trials, links_cut_per_trial=k, seed=seed, kind=kind or "any",
        mean=round(sum(scores) / len(scores), 1), median=pct(0.5), p90=pct(0.9), p99=pct(0.99), max=scores[-1],
        prob_isolation=round(sum(1 for r in results if r[2]) / trials, 3),
        level_share={lvl: round(sum(1 for s in scores if analyzer.level(s) == lvl) / trials, 3)
                     for lvl in ("Low", "Moderate", "High", "Critical")},
        histogram=[dict(range=f"{i * 10}-{i * 10 + 10}", count=c) for i, c in enumerate(bins)],
        worst_cases=[dict(links=cut, names=[model.edges[e]["name"] for e in cut], score=s, isolated=iso)
                     for s, cut, iso in worst[:5]],
        links_in_worst_10pct=[dict(id=e, name=model.edges[e]["name"], appearances=c) for e, c in freq.most_common(6)],
    )


# ---------------------------------------------------------------- node criticality
def node_criticality(model):
    out = []
    for nid, n in model.nodes.items():
        r = analyzer.analyze(model, {"failed_nodes": [nid], "type": "node_outage"})
        out.append(dict(id=nid, name=n["name"], region=n["region"], type=n["type"],
                        degree=model.graph.degree(nid), threat_score=r["threat"]["score"],
                        level=r["threat"]["level"], isolates=r["isolated_nodes"],
                        flows_lost=sum(1 for f in r["flows"] if f["status"] == "lost"),
                        satellite_backup=n["satellite_backup"]))
    return sorted(out, key=lambda d: d["threat_score"], reverse=True)


# ---------------------------------------------------------------- compare
def compare(model, specs):
    rows = []
    for spec in specs:
        r = analyzer.analyze(model, spec)
        rows.append(dict(
            id=r["scenario"]["id"], name=r["scenario"]["name"], type=r["scenario"]["type"],
            score=r["threat"]["score"], level=r["threat"]["level"],
            users_impacted_millions=r["threat"]["users_impacted_millions"],
            lost_capacity_tbps=r["threat"]["lost_capacity_tbps"],
            isolated_nodes=len(r["isolated_nodes"]),
            flows_rerouted=sum(1 for f in r["flows"] if f["status"] == "rerouted"),
            flows_lost=sum(1 for f in r["flows"] if f["status"] == "lost"),
            restoration=r["recovery_timeline"]["full_restoration"]["label"],
            top_region=r["regions"][0]["region"] if r["regions"] else None,
        ))
    return sorted(rows, key=lambda x: x["score"], reverse=True)


# ---------------------------------------------------------------- report
def report_markdown(model, r):
    name = lambda i: model.nodes[i]["name"] if i in model.nodes else model.edges.get(i, {}).get("name", i)
    t = r["threat"]
    lines = [
        f"# DIA Incident Report - {r['scenario']['name']}",
        f"_Generated {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')} · illustrative data, not live monitoring_",
        "", "## Summary", r["summary"], "",
        f"**Threat score:** {t['score']}/100 ({t['level']})  ",
        f"**Users impacted:** {t['users_impacted_millions']}M  ",
        f"**Capacity lost:** {t['lost_capacity_tbps']} Tbps  ",
        f"**Estimated full restoration:** {r['recovery_timeline']['full_restoration']['label']}", "",
        "## Threat score breakdown", "| Factor | Value | Weight | Contribution |", "|---|---|---|---|",
        *[f"| {b['factor'].replace('_', ' ')} | {round(b['value'] * 100, 1)}% | {b['weight']} | +{b['contribution']} |"
          for b in t["breakdown"]], "",
        "## Failed infrastructure",
        "- Nodes offline: " + (", ".join(name(n) for n in r["failed_nodes"]) or "none"),
        "- Links failed: " + (", ".join(name(e) for e in r["impacted_edges"]) or "none"),
        "- Nodes isolated: " + (", ".join(name(n) for n in r["isolated_nodes"]) or "none"), "",
        "## Regional impact", "| Region | Score | Level | Users hit (M) |", "|---|---|---|---|",
        *[f"| {g['region']} | {g['score']} | {g['level']} | {g['users_impacted_millions']} |" for g in r["regions"]], "",
        "## Recovery timeline",
        *[f"- **{p['phase']}** - {p['detail']}" for p in r["recovery_timeline"]["phases"]], "",
        "## Recommended actions",
        *[f"{i}. **[{x['priority']}] {x['action']}** - {x['reason']}" for i, x in enumerate(r["recommendations"], 1)], "",
    ]
    rer = sorted([f for f in r["flows"] if f["status"] == "rerouted"], key=lambda f: f["demand_tbps"], reverse=True)[:8]
    if rer:
        lines += ["## Top re-routed flows", "| Flow | New path | Latency | Peak load |", "|---|---|---|---|",
                  *[f"| {f['source'].upper()} → {f['target'].upper()} | {' › '.join(n.upper() for n in f['new_path'])} | "
                    f"{f['baseline_latency_ms']} → {f['new_latency_ms']} ms (+{f['latency_increase_pct']}%) | "
                    f"{round(f['max_utilization'] * 100)}% |" for f in rer], ""]
    if r.get("historical_analogs"):
        lines += ["## Comparable real incidents",
                  *[f"- **{a['title']}** ({a['date']}) - {a['recovery']}" for a in r["historical_analogs"]], ""]
    lines.append("> DIA prototype. Network data is illustrative; incident references are real and cited in docs/RESEARCH.md.")
    return "\n".join(lines)
