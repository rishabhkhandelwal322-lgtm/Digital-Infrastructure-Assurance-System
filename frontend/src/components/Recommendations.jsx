const COLOR = { Critical: "bg-red-500", High: "bg-orange-500", Medium: "bg-yellow-500", Low: "bg-emerald-500" };

export default function Recommendations({ recs }) {
  return (
    <div className="rounded-xl border border-line bg-panel p-4">
      <h3 className="mb-3 font-semibold text-white">Recommended recovery actions</h3>
      <ul className="space-y-3">
        {recs.map((r, i) => (
          <li key={i} className="flex gap-3">
            <span className={`mt-0.5 h-fit shrink-0 rounded px-2 py-0.5 text-[10px] font-bold text-ink ${COLOR[r.priority]}`}>{r.priority.toUpperCase()}</span>
            <div><p className="text-sm font-medium text-slate-100">{r.action}</p>
              <p className="text-xs text-slate-400">{r.category} · {r.reason}</p></div>
          </li>))}
      </ul>
    </div>
  );
}
