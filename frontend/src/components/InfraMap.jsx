import { MapContainer, TileLayer, CircleMarker, Polyline, Tooltip } from "react-leaflet";

const HEAT = (u) => (u >= 0.9 ? "#ef4444" : u >= 0.7 ? "#f59e0b" : "#38bdf8");

export default function InfraMap({ infra, result, highlightRoute, onNodeClick, selected = [] }) {
  const nodes = Object.fromEntries(infra.nodes.map((n) => [n.id, n]));
  const failedN = new Set(result?.failed_nodes || []);
  const isoN = new Set(result?.isolated_nodes || []);
  const impE = new Set(result?.impacted_edges || []);
  const newEdges = new Set(
    (result?.flows || [])
      .filter((f) => f.status === "rerouted")
      .flatMap((f) => f.new_edges || [])
  );
  const hl = new Set(highlightRoute?.edges || []);
  const utilization = result?.utilization || {};

  const edgeStyle = (e) => {
    // Failure and route highlighting take priority over utilization colouring.
    if (impE.has(e.id)) {
      return { color: "#ef4444", weight: 3.5, dashArray: "6 6", opacity: 1, className: "failed-line" };
    }
    if (hl.has(e.id)) return { color: "#22c55e", weight: 5, opacity: 1 };

    const load = utilization[e.id];
    if (Number.isFinite(load)) {
      return {
        color: HEAT(load),
        weight: newEdges.has(e.id) ? 3.5 : 2.5,
        dashArray: newEdges.has(e.id) ? "5 4" : undefined,
        opacity: 0.95,
      };
    }

    return {
      color: e.kind === "submarine" ? "#3b82f6" : "#64748b",
      weight: 1.5,
      opacity: result ? 0.35 : 0.6,
    };
  };

  const nodeStyle = (n) => {
    if (failedN.has(n.id)) return { fill: "#ef4444", r: 10 };
    if (isoN.has(n.id)) return { fill: "#f59e0b", r: 9 };
    return { fill: selected.includes(n.id) ? "#22c55e" : "#e2e8f0", r: 4 + n.criticality };
  };

  const legend = [
    { color: "#e2e8f0", label: "Healthy node", shape: "dot" },
    { color: "#ef4444", label: "Offline node / failed link", shape: "dot" },
    { color: "#f59e0b", label: "Isolated node", shape: "dot" },
    { color: "#38bdf8", label: "Low link load · <70%", shape: "line" },
    { color: "#f59e0b", label: "Elevated link load · 70–89%", shape: "line" },
    { color: "#ef4444", label: "Critical link load · ≥90%", shape: "line" },
    { color: "#22c55e", label: "Selected route", shape: "line" },
  ];

  return (
    <div className="relative">
      <MapContainer center={[22, 30]} zoom={2} minZoom={2} worldCopyJump className="h-[520px] w-full">
        <TileLayer
          attribution="&copy; OpenStreetMap &copy; CARTO"
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          className="dia-dark-tiles"
        />
        {infra.edges.map((e) => {
          const a = nodes[e.source], b = nodes[e.target];
          if (!a || !b) return null;
          const load = utilization[e.id];
          return (
            <Polyline key={e.id} positions={[[a.lat, a.lon], [b.lat, b.lon]]} pathOptions={edgeStyle(e)}>
              <Tooltip sticky>
                {e.name} · {e.kind} · {e.capacity_tbps} Tbps
                {Number.isFinite(load) ? ` · load ${Math.round(load * 100)}%` : ""}
                {newEdges.has(e.id) ? " · RE-ROUTED" : ""}
                {impE.has(e.id) ? " · FAILED" : ""}
              </Tooltip>
            </Polyline>
          );
        })}
        {infra.nodes.map((n) => {
          const s = nodeStyle(n);
          return (
            <CircleMarker
              key={n.id}
              center={[n.lat, n.lon]}
              radius={s.r}
              pathOptions={{ color: "#0b1220", weight: 1.5, fillColor: s.fill, fillOpacity: 1 }}
              eventHandlers={{ click: () => onNodeClick?.(n.id) }}
            >
              <Tooltip>
                {n.name} · {n.region}
                {failedN.has(n.id) ? " · OFFLINE" : isoN.has(n.id) ? " · ISOLATED" : ""}
              </Tooltip>
            </CircleMarker>
          );
        })}
      </MapContainer>
      <div className="pointer-events-none absolute bottom-3 left-3 z-[500] rounded-lg border border-line bg-ink/90 p-3 text-xs">
        <p className="mb-2 font-semibold uppercase tracking-wider text-slate-300">Map legend</p>
        {legend.map(({ color, label, shape }) => (
          <div key={label} className="flex items-center gap-2 py-0.5 text-slate-300">
            <span
              className={shape === "dot" ? "h-2.5 w-2.5 rounded-full" : "h-0.5 w-4 rounded"}
              style={{ background: color }}
            />
            {label}
          </div>
        ))}
        <p className="mt-2 border-t border-line pt-2 text-[10px] text-slate-500">
          Dashed links indicate newly re-routed paths
        </p>
      </div>
    </div>
  );
}
