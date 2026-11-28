import { LEVEL_STYLE } from "../api.js";

const LABELS = {
  capacity_loss: "Capacity lost", users_impacted: "Users impacted", traffic_lost: "Traffic lost",
  traffic_disrupted: "Traffic disrupted", latency_penalty: "Latency penalty", congestion: "New congestion",
};

export default function ThreatPanel({ result }) {
  if (!result) return (
    <div className="rounded-xl border border-dashed border-line p-8 text-center text-sm text-slate-500">
      Run a simulation to see threat score, affected regions and recovery actions.
    </div>);
  const t = result.threat, st = LEVEL_STYLE[t.level];
  return (
    <div className="space-y-4">
      <div className={`rounded-xl border ${st.ring} bg-panel p-5`}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-400">{result.scenario.name}</p>
            <p className={`text-5xl font-extrabold ${st.text}`}>{t.score}<span className="text-lg text-slate-500">/100</span></p>
          </div>
          <span className={`rounded-full px-4 py-1 text-sm font-bold text-ink ${st.bg}`}>{t.level.toUpperCase()}</span>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-ink"><div className={`h-full ${st.bg}`} style={{ width: `${t.score}%` }} /></div>
        <p className="mt-3 text-sm text-slate-300">{result.summary}</p>
        <div className="mt-4 space-y-2">
          {t.breakdown.map((b) => (
            <div key={b.factor} className="text-xs">
              <div className="flex justify-between text-slate-400"><span>{LABELS[b.factor]}</span><span>{Math.round(b.value * 100)}% → +{b.contribution}</span></div>
              <div className="h-1.5 rounded-full bg-ink"><div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(100, b.value * 100)}%` }} /></div>
            </div>
          ))}
        </div>
      </div>
      <div>
        <h4 className="mb-2 text-sm font-semibold text-white">Regional threat monitoring</h4>
        <div className="grid grid-cols-2 gap-2">
          {result.regions.map((r) => {
            const s = LEVEL_STYLE[r.level];
            return (
              <div key={r.region} className={`rounded-lg border ${r.score >= 20 ? s.ring : "border-line"} bg-panel p-3`}>
                <p className="text-xs text-slate-400">{r.region}</p>
                <p className={`text-lg font-bold ${s.text}`}>{r.score} <span className="text-xs font-normal">{r.level}</span></p>
                {r.users_impacted_millions > 0 && <p className="text-[11px] text-slate-500">{r.users_impacted_millions}M users hit</p>}
              </div>);
          })}
        </div>
      </div>
    </div>
  );
}
