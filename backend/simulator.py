"""Infrastructure simulation engine (NetworkX).

Models global digital infrastructure as a weighted graph:
  nodes = landing stations / IXPs / data centers / hubs
  edges = submarine + terrestrial links (weight = latency in ms, attr = capacity in Tbps)
Traffic is modelled as flows between all pairs of critical nodes, routed on shortest-latency paths.
"""
import json
import math
from itertools import combinations
from pathlib import Path

import networkx as nx

DATA_FILE = Path(__file__).with_name("infrastructure.json")
FIBER_KM_PER_MS = 200.0          # light in fibre ~ 200 km/ms
ROUTE_FACTOR = {"submarine": 1.35, "terrestrial": 1.20}   # cable is longer than great-circle
EQUIPMENT_MS = 0.5               # per-link equipment delay
DEMAND_SCALE = 0.05              # Tbps per (criticality_a * criticality_b)
CRITICAL_MIN = 4                 # nodes with criticality >= this generate flows


def haversine_km(lat1, lon1, lat2, lon2):
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = p2 - p1, math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


class InfrastructureModel:
    def __init__(self, path=DATA_FILE):
        raw = json.loads(Path(path).read_text())
        self.disclaimer = raw.get("disclaimer", "")
        self.nodes = {n["id"]: n for n in raw["nodes"]}
        self.edges = {}
        for e in raw["edges"]:
            a, b = self.nodes[e["source"]], self.nodes[e["target"]]
            km = haversine_km(a["lat"], a["lon"], b["lat"], b["lon"]) * ROUTE_FACTOR[e["kind"]]
            e = dict(e, length_km=round(km), latency_ms=round(km / FIBER_KM_PER_MS + EQUIPMENT_MS, 2))
            self.edges[e["id"]] = e
        self.scenarios = {s["id"]: s for s in raw["scenarios"]}
        self.graph = self._build(set(), set())
        self.flows = self._make_flows()
        self.total_capacity = sum(e["capacity_tbps"] for e in self.edges.values())
        self.total_users = sum(n["users_millions"] for n in self.nodes.values())
        self.total_demand = sum(f["demand_tbps"] for f in self.flows)

    # ---------- graph helpers ----------
    def _build(self, dead_nodes, dead_edges):
        g = nx.Graph()
        for nid, n in self.nodes.items():
            if nid not in dead_nodes:
                g.add_node(nid, **n)
        for eid, e in self.edges.items():
            if eid in dead_edges or e["source"] in dead_nodes or e["target"] in dead_nodes:
                continue
            g.add_edge(e["source"], e["target"], **e)
        return g

    def _make_flows(self):
        hubs = [n for n, d in self.nodes.items() if d["criticality"] >= CRITICAL_MIN]
        return [dict(source=a, target=b,
                     demand_tbps=round(DEMAND_SCALE * self.nodes[a]["criticality"] * self.nodes[b]["criticality"], 2))
                for a, b in combinations(sorted(hubs), 2)]

    def route_flows(self, g):
        """Route every flow on shortest-latency path. Returns (paths, loads)."""
        paths, loads = {}, {eid: 0.0 for eid in self.edges}
        for f in self.flows:
            a, b = f["source"], f["target"]
            if a not in g or b not in g or not nx.has_path(g, a, b):
                paths[(a, b)] = None
                continue
            nodes = nx.shortest_path(g, a, b, weight="latency_ms")
            eids = [g[u][v]["id"] for u, v in zip(nodes, nodes[1:])]
            lat = sum(self.edges[i]["latency_ms"] for i in eids)
            for i in eids:
                loads[i] += f["demand_tbps"]
            paths[(a, b)] = dict(nodes=nodes, edges=eids, latency_ms=round(lat, 1))
        return paths, loads

    # ---------- failure resolution ----------
    def resolve_failures(self, spec):
        spec = dict(spec or {})
        if spec.get("scenario_id"):
            base = self.scenarios.get(spec["scenario_id"])
            if base is None:
                raise KeyError(f"Unknown scenario '{spec['scenario_id']}'")
            spec = {**base, **{k: v for k, v in spec.items() if v}}
        nodes = set(spec.get("failed_nodes") or [])
        edges = set(spec.get("failed_edges") or [])
        if spec.get("region"):
            nodes |= {i for i, n in self.nodes.items() if n["region"] == spec["region"]}
        c, r = spec.get("center"), spec.get("radius_km")
        if c and r:
            nodes |= {i for i, n in self.nodes.items() if haversine_km(c["lat"], c["lon"], n["lat"], n["lon"]) <= r}
            # cables with an end inside the blast radius are also lost (handled by node removal);
            # cables passing through the zone are approximated by their midpoint
            for eid, e in self.edges.items():
                a, b = self.nodes[e["source"]], self.nodes[e["target"]]
                mid = ((a["lat"] + b["lat"]) / 2, (a["lon"] + b["lon"]) / 2)
                if haversine_km(c["lat"], c["lon"], *mid) <= r:
                    edges.add(eid)
        bad_n = [n for n in nodes if n not in self.nodes]
        bad_e = [e for e in edges if e not in self.edges]
        if bad_n or bad_e:
            raise KeyError(f"Unknown ids: nodes={bad_n} edges={bad_e}")
        return nodes, edges, spec

    # ---------- main simulation ----------
    def simulate(self, request):
        dead_nodes, dead_edges, spec = self.resolve_failures(request)
        g = self._build(dead_nodes, dead_edges)
        impacted_edges = {eid for eid, e in self.edges.items()
                          if eid in dead_edges or e["source"] in dead_nodes or e["target"] in dead_nodes}

        isolated = set()
        if g.number_of_nodes():
            main = max(nx.connected_components(g), key=len)
            isolated = set(g.nodes) - main

        base_paths, base_loads = self.route_flows(self.graph)
        new_paths, new_loads = self.route_flows(g)

        rerouted, unreachable_demand, disrupted_demand, weighted_inc, rerouted_demand = [], 0.0, 0.0, 0.0, 0.0
        for f in self.flows:
            key = (f["source"], f["target"])
            bp, np_ = base_paths[key], new_paths[key]
            touched = (f["source"] in dead_nodes or f["target"] in dead_nodes or
                       (bp and (set(bp["edges"]) & impacted_edges)))
            if not touched:
                continue
            disrupted_demand += f["demand_tbps"]
            entry = dict(source=f["source"], target=f["target"], demand_tbps=f["demand_tbps"],
                         baseline_path=bp["nodes"], baseline_latency_ms=bp["latency_ms"])
            endpoint_down = f["source"] in dead_nodes or f["target"] in dead_nodes
            if endpoint_down or np_ is None:
                unreachable_demand += f["demand_tbps"]
                entry.update(status="lost", reason="endpoint offline" if endpoint_down else "no alternative path",
                             new_path=None, new_latency_ms=None, latency_increase_pct=None, max_utilization=None)
            else:
                inc = (np_["latency_ms"] - bp["latency_ms"]) / bp["latency_ms"] * 100
                util = max(new_loads[i] / self.edges[i]["capacity_tbps"] for i in np_["edges"])
                weighted_inc += inc * f["demand_tbps"]; rerouted_demand += f["demand_tbps"]
                entry.update(status="rerouted", new_path=np_["nodes"], new_edges=np_["edges"],
                             new_latency_ms=np_["latency_ms"], latency_increase_pct=round(inc, 1),
                             max_utilization=round(util, 2))
            rerouted.append(entry)

        utilization = {eid: round(new_loads[eid] / e["capacity_tbps"], 2)
                       for eid, e in self.edges.items() if eid not in impacted_edges}
        base_util = {eid: round(base_loads[eid] / e["capacity_tbps"], 2) for eid, e in self.edges.items()}
        return dict(
            spec=spec, failed_nodes=sorted(dead_nodes), failed_edges=sorted(dead_edges),
            impacted_edges=sorted(impacted_edges), isolated_nodes=sorted(isolated),
            flows=rerouted, unreachable_demand=unreachable_demand, disrupted_demand=disrupted_demand,
            avg_latency_increase_pct=(weighted_inc / rerouted_demand) if rerouted_demand else 0.0,
            utilization=utilization, baseline_utilization=base_util,
            remaining_graph=g,
        )

    # ---------- alternative route finder ----------
    def alternative_routes(self, source, target, failed_nodes=(), failed_edges=(), k=3):
        g = self._build(set(failed_nodes), set(failed_edges))
        if source not in g or target not in g or not nx.has_path(g, source, target):
            return []
        out = []
        for nodes in nx.shortest_simple_paths(g, source, target, weight="latency_ms"):
            eids = [g[u][v]["id"] for u, v in zip(nodes, nodes[1:])]
            out.append(dict(nodes=nodes, edges=eids,
                            latency_ms=round(sum(self.edges[i]["latency_ms"] for i in eids), 1),
                            bottleneck_tbps=min(self.edges[i]["capacity_tbps"] for i in eids),
                            hops=len(eids)))
            if len(out) >= k:
                break
        return out

    # ---------- baseline structural risk ----------
    def baseline_risk(self):
        g = self.graph
        bc = nx.edge_betweenness_centrality(g, weight="latency_ms")
        top = sorted(bc.items(), key=lambda kv: kv[1], reverse=True)[:5]
        edge_by_pair = {frozenset((e["source"], e["target"])): e for e in self.edges.values()}
        return dict(
            articulation_points=sorted(nx.articulation_points(g)),
            bridges=[edge_by_pair[frozenset(b)]["id"] for b in nx.bridges(g)],
            most_critical_links=[dict(id=edge_by_pair[frozenset(p)]["id"], name=edge_by_pair[frozenset(p)]["name"],
                                      centrality=round(v, 3)) for p, v in top],
            avg_node_degree=round(sum(d for _, d in g.degree()) / g.number_of_nodes(), 2),
            density=round(nx.density(g), 3),
        )
