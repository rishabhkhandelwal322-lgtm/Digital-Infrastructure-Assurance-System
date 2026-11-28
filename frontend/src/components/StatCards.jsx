export default function StatCards({ stats }) {
  if (!stats) return null;
  const items = [
    ["Infrastructure nodes", stats.nodes], ["Links", `${stats.links} (${stats.submarine_links} subsea)`],
    ["Capacity", `${stats.total_capacity_tbps} Tbps`], ["Users served", `${stats.users_served_millions}M`],
    ["Baseline resilience", `${stats.resilience_score}/100`],
  ];
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
      {items.map(([l, v]) => (
        <div key={l} className="rounded-xl border border-line bg-panel p-4">
          <p className="text-xs text-slate-400">{l}</p><p className="mt-1 text-xl font-bold text-white">{v}</p>
        </div>
      ))}
    </div>
  );
}
