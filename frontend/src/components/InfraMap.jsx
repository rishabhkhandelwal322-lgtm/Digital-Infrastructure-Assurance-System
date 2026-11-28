import { MapContainer, TileLayer, CircleMarker, Polyline, Tooltip } from "react-leaflet";

const HEAT = (u) => (u > 0.9 ? "#ef4444" : u > 0.7 ? "#f59e0b" : "#38bdf8");

export default function InfraMap({ infra, result, highlightRoute, onNodeClick, selected = [] }) {
  const nodes = Object.fromEntries(infra.nodes.map((n) => [n.id, n]));
  const failedN = new Set(result?.failed_nodes || []);
  const isoN = new Set(result?.isolated_nodes || []);
  const impE = new Set(result?.impacted_edges || []);
  const newEdges = new Set((result?.flows || []).filter((f) => f.status === "rerouted").flatMap((f) => f.new_edges || []));
  const hl = new Set(highlightRoute?.edges || []);

  const edgeStyle = (e) => {
    if (impE.has(e.id)) return { color: "#ef4444", weight: 3, dashArray: "6 6", opacity: 0.95, className: "failed-line" };
    if (hl.has(e.id)) return { color: "#22c55e", weight: 5, opacity: 1 };
    if (result && newEdges.has(e.id)) return { color: HEAT(result.utilization[e.id] ?? 0), weight: 3, opacity: 0.9 };
    return { color: e.kind === "submarine" ? "#3b82f6" : "#64748b", weight: 1.5, opacity: result ? 0.35 : 0.6 };
  };
  const nodeStyle = (n) => {
    if (failedN.has(n.id)) return { fill: "#ef4444", r: 10 };
    if (isoN.has(n.id)) return { fill: "#f59e0b", r: 9 };
    return { fill: selected.includes(n.id) ? "#22c55e" : "#e2e8f0", r: 4 + n.criticality };
  };

  return (
    <div className="relative">
      <MapContainer center={[22, 30]} zoom={2} minZoom={2} worldCopyJump className="h-[520px] w-full">
        <TileLayer attribution="&copy; OpenStreetMap &copy; CARTO"
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" />
        {infra.edges.map((e) => {
          const a = nodes[e.source], b = nodes[e.target];
          return (
            <Polyline key={e.id} positions={[[a.lat, a.lon], [b.lat, b.lon]]} pathOptions={edgeStyle(e)}>
              <Tooltip sticky>{e.name} · {e.kind} · {e.capacity_tbps} Tbps{result?.utilization?.[e.id] != null ? ` · load ${Math.round(result.utilization[e.id] * 100)}%` : ""}{impE.has(e.id) ? " · FAILED" : ""}</Tooltip>
            </Polyline>
          );
        })}
        {infra.nodes.map((n) => {
          const s = nodeStyle(n);
          return (
            <CircleMarker key={n.id} center={[n.lat, n.lon]} radius={s.r}
              pathOptions={{ color: "#0b1220", weight: 1.5, fillColor: s.fill, fillOpacity: 1 }}
              eventHandlers={{ click: () => onNodeClick?.(n.id) }}>
              <Tooltip>{n.name} · {n.region}{failedN.has(n.id) ? " · OFFLINE" : isoN.has(n.id) ? " · ISOLATED" : ""}</Tooltip>
            </CircleMarker>
          );
        })}
      </MapContainer>
      <div className="pointer-events-none absolute bottom-3 left-3 z-[500] rounded-lg border border-line bg-ink/90 p-3 text-xs">
        {[["#e2e8f0", "Healthy node"], ["#ef4444", "Offline node / failed link"], ["#f59e0b", "Isolated node"],
          ["#38bdf8", "Re-routed link"], ["#22c55e", "Selected route"]].map(([c, l]) => (
          <div key={l} className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: c }} />{l}</div>
        ))}
      </div>
    </div>
  );
}
