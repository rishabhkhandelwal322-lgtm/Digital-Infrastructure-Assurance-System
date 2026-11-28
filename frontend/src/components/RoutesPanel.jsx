export default function RoutesPanel({ result, infra, onShow, shown }) {
  const name = (id) => infra.nodes.find((n) => n.id === id)?.name.replace(/ (Hub|IXP|Landing Station|Data Center|Gateway)$/, "") || id;
  const flows = (result?.flows || []).filter((f) => f.status === "rerouted")
    .sort((a, b) => b.demand_tbps - a.demand_tbps).slice(0, 8);
  const lost = (result?.flows || []).filter((f) => f.status === "lost").length;
  return (
    <div className="rounded-xl border border-line bg-panel p-4">
      <h3 className="mb-1 font-semibold text-white">Alternative connectivity routes</h3>
      <p className="mb-3 text-xs text-slate-400">{flows.length ? "Click a route to highlight it on the map." : "No re-routed flows."} {lost > 0 && `${lost} flows have no path.`}</p>
      <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
        {flows.map((f) => {
          const key = f.source + f.target, on = shown?.key === key;
          return (
            <button key={key} onClick={() => onShow(on ? null : { key, edges: f.new_edges })}
              className={`w-full rounded-lg border p-2 text-left text-xs ${on ? "border-emerald-500 bg-emerald-500/10" : "border-line hover:bg-ink"}`}>
              <div className="flex justify-between font-medium text-slate-100">
                <span>{name(f.source)} → {name(f.target)}</span>
                <span className="text-amber-400">+{f.latency_increase_pct}% latency</span>
              </div>
              <div className="mt-1 text-slate-400">{f.new_path.map((n) => n.toUpperCase()).join(" › ")}</div>
              <div className="mt-0.5 text-slate-500">{f.baseline_latency_ms} → {f.new_latency_ms} ms · peak load {Math.round(f.max_utilization * 100)}%</div>
            </button>);
        })}
      </div>
    </div>
  );
}
