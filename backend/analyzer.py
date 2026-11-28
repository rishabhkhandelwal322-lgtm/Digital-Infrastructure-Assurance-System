"""Risk & threat analysis + recovery recommendations (rule-based, explainable)."""
from collections import defaultdict

WEIGHTS = {            # contribution of each factor to the 0-100 threat score
    "capacity_loss": 0.25,
    "users_impacted": 0.20,
    "traffic_lost": 0.20,
    "traffic_disrupted": 0.15,
    "latency_penalty": 0.10,
    "congestion": 0.10,
}
CONGESTED = 0.70       # link utilisation treated as congested
SCORE_GAIN = 2.6       # calibration so a severe multi-failure reaches High/Critical
LEVELS = [(25, "Low"), (50, "Moderate"), (75, "High"), (101, "Critical")]


def level(score):
    return next(name for limit, name in LEVELS if score < limit)


def threat_score(model, sim):
    dead = set(sim["failed_nodes"])
    lost_cap = sum(model.edges[e]["capacity_tbps"] for e in sim["impacted_edges"])
    users = sum(model.nodes[n]["users_millions"] for n in dead | set(sim["isolated_nodes"]))
    base_hot = {e for e, u in sim["baseline_utilization"].items() if u > CONGESTED}
    new_hot = {e for e, u in sim["utilization"].items() if u > CONGESTED}
    congested = len(new_hot - base_hot) / len(model.edges)   # newly congested links
    factors = {
        "capacity_loss": lost_cap / model.total_capacity,
        "users_impacted": users / model.total_users,
        "traffic_lost": sim["unreachable_demand"] / model.total_demand,
        "traffic_disrupted": sim["disrupted_demand"] / model.total_demand,
        "latency_penalty": min(sim["avg_latency_increase_pct"] / 100.0, 1.0),
        "congestion": congested,
    }
    score = min(100.0, 100 * SCORE_GAIN * sum(WEIGHTS[k] * v for k, v in factors.items()))
    return dict(score=round(score, 1), level=level(score),
                breakdown=[dict(factor=k, value=round(v, 3), weight=WEIGHTS[k],
                                contribution=round(min(100.0, 100 * SCORE_GAIN * WEIGHTS[k] * v), 1))
                           for k, v in factors.items()],
                lost_capacity_tbps=lost_cap, users_impacted_millions=users)


def region_analysis(model, sim):
    dead, iso = set(sim["failed_nodes"]), set(sim["isolated_nodes"])
    impacted_edges = set(sim["impacted_edges"])
    by_region = defaultdict(list)
    for n in model.nodes.values():
        by_region[n["region"]].append(n["id"])
    inc = defaultdict(list)
    for f in sim["flows"]:
        if f["status"] == "rerouted":
            for end in (f["source"], f["target"]):
                inc[model.nodes[end]["region"]].append(f["latency_increase_pct"])
    out = []
    for region, ids in by_region.items():
        users = sum(model.nodes[i]["users_millions"] for i in ids)
        hit = sum(model.nodes[i]["users_millions"] for i in ids if i in dead or i in iso)
        cap = sum(e["capacity_tbps"] for e in model.edges.values()
                  if model.nodes[e["source"]]["region"] == region or model.nodes[e["target"]]["region"] == region)
        lost = sum(model.edges[e]["capacity_tbps"] for e in impacted_edges
                   if model.nodes[model.edges[e]["source"]]["region"] == region
                   or model.nodes[model.edges[e]["target"]]["region"] == region)
        lat = min((sum(inc[region]) / len(inc[region])) / 100, 1.0) if inc[region] else 0.0
        score = round(min(100.0, 100 * (0.45 * hit / users + 0.30 * (lost / cap if cap else 0) + 0.25 * lat) * 1.3), 1)
        out.append(dict(region=region, score=score, level=level(score),
                        offline_nodes=[i for i in ids if i in dead], isolated_nodes=[i for i in ids if i in iso],
                        users_impacted_millions=hit, capacity_lost_tbps=lost,
                        avg_latency_increase_pct=round(sum(inc[region]) / len(inc[region]), 1) if inc[region] else 0.0))
    return sorted(out, key=lambda r: r["score"], reverse=True)


def recommendations(model, sim, threat):
    recs, name = [], lambda i: model.nodes[i]["name"]
    stype = sim["spec"].get("type", "custom")
    dead, iso = sim["failed_nodes"], sim["isolated_nodes"]

    # 1. isolated / offline nodes -> satellite or emergency capacity
    for n in iso:
        if model.nodes[n]["satellite_backup"]:
            recs.append(dict(priority="Critical", category="Connectivity",
                             action=f"Activate satellite backup at {name(n)}",
                             reason=f"{name(n)} is cut off from the main network; satellite gateway keeps essential services alive.",
                             targets=[n]))
        else:
            recs.append(dict(priority="Critical", category="Connectivity",
                             action=f"Request emergency transit capacity to {name(n)}",
                             reason=f"{name(n)} is isolated and has no satellite backup.", targets=[n]))

    # 2. scenario-specific response
    if stype == "cyberattack":
        recs.append(dict(priority="Critical", category="Security",
                         action="Isolate compromised exchanges and enable DDoS scrubbing",
                         reason="Attack targets exchange points; contain before traffic is re-homed.", targets=dead))
        recs.append(dict(priority="High", category="Security",
                         action="Shift peering to unaffected IXPs and rotate credentials/BGP sessions",
                         reason="Prevents the attacker from following traffic to alternate exchanges.", targets=[]))
    elif stype == "cable_cut":
        recs.append(dict(priority="High", category="Repair",
                         action="Dispatch cable repair vessels and notify marine authorities",
                         reason="Submarine cable repair typically takes days to weeks; start immediately.",
                         targets=sim["failed_edges"]))
    elif stype in ("natural_disaster", "power_outage"):
        label = "backup generators and fuel logistics" if stype == "power_outage" else "disaster-recovery teams"
        recs.append(dict(priority="High", category="Recovery",
                         action=f"Mobilise {label} for {', '.join(name(n) for n in dead[:3])}",
                         reason="Facilities are offline; restoring local power/site access is the fastest path to recovery.",
                         targets=dead))
        recs.append(dict(priority="High", category="Workloads",
                         action="Fail over data-centre workloads to unaffected regions",
                         reason="Protects critical services while facilities are down.", targets=dead))
    elif stype == "node_outage":
        recs.append(dict(priority="High", category="Recovery", action=f"Fail over traffic away from {name(dead[0])}" if dead else "Fail over traffic",
                         reason="Single hub outage - use pre-provisioned diverse routes.", targets=dead))

    # 3. re-routing of the biggest affected flows
    moved = sorted([f for f in sim["flows"] if f["status"] == "rerouted"], key=lambda f: f["demand_tbps"], reverse=True)[:3]
    for f in moved:
        recs.append(dict(priority="High", category="Routing",
                         action=f"Re-route {name(f['source'])} to {name(f['target'])} via {' > '.join(f['new_path'])}",
                         reason=f"Latency {f['baseline_latency_ms']} ms to {f['new_latency_ms']} ms (+{f['latency_increase_pct']}%).",
                         targets=f["new_path"]))

    # 4. congestion management
    hot = sorted(((u, e) for e, u in sim["utilization"].items() if u > CONGESTED), reverse=True)[:3]
    if hot:
        recs.append(dict(priority="High", category="Traffic engineering",
                         action="Apply traffic engineering on congested links: " + ", ".join(model.edges[e]["name"] for _, e in hot),
                         reason="Utilisation above 70% after re-routing - prioritise critical traffic, rate-limit bulk traffic.",
                         targets=[e for _, e in hot]))

    # 5. lost traffic -> long-term resilience
    lost = [f for f in sim["flows"] if f["status"] == "lost" and f["source"] not in dead and f["target"] not in dead]
    for f in lost[:2]:
        recs.append(dict(priority="Medium", category="Resilience",
                         action=f"Build a diverse path between {name(f['source'])} and {name(f['target'])}",
                         reason="No alternative route exists today.", targets=[f["source"], f["target"]]))
    if threat["score"] >= 50:
        recs.append(dict(priority="Medium", category="Communication",
                         action="Issue public status notice and coordinate with national CERTs / carriers",
                         reason=f"Threat level {threat['level']} - wide customer impact expected.", targets=[]))
    if not recs:
        recs.append(dict(priority="Low", category="Monitoring", action="Continue monitoring - no action required",
                         reason="Network absorbed the failure with negligible impact.", targets=[]))
    order = {"Critical": 0, "High": 1, "Medium": 2, "Low": 3}
    return sorted(recs, key=lambda r: order[r["priority"]])


def summarize(model, sim, threat, regions):
    affected = [r["region"] for r in regions if r["score"] >= 20]
    n_lost = sum(1 for f in sim["flows"] if f["status"] == "lost")
    n_rer = sum(1 for f in sim["flows"] if f["status"] == "rerouted")
    return (f"{threat['level']} threat ({threat['score']}/100). {len(sim['failed_nodes'])} nodes and "
            f"{len(sim['impacted_edges'])} links affected; {len(sim['isolated_nodes'])} nodes isolated. "
            f"{n_rer} traffic flows re-routed, {n_lost} lost. Regions impacted: {', '.join(affected) or 'none'}.")


def analyze(model, request, incidents=None):
    import insights  # local import: insights depends on this module
    sim = model.simulate(request)
    threat = threat_score(model, sim)
    regions = region_analysis(model, sim)
    spec = sim["spec"]
    return dict(
        recovery_timeline=insights.recovery_timeline(model, sim),
        historical_analogs=insights.historical_analogs(incidents, sim) if incidents else [],
        scenario=dict(id=spec.get("id"), name=spec.get("name", "Custom scenario"), type=spec.get("type", "custom"),
                      description=spec.get("description", "")),
        summary=summarize(model, sim, threat, regions),
        threat=threat, regions=regions,
        failed_nodes=sim["failed_nodes"], failed_edges=sim["failed_edges"],
        impacted_edges=sim["impacted_edges"], isolated_nodes=sim["isolated_nodes"],
        affected_regions=[r["region"] for r in regions if r["score"] >= 20],
        flows=sim["flows"], utilization=sim["utilization"],
        recommendations=recommendations(model, sim, threat),
    )
