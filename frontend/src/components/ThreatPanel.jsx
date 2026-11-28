import { LEVEL_STYLE } from "../api.js";

const LABELS = {
  capacity_loss: "Capacity lost",
  users_impacted: "Users impacted",
  traffic_lost: "Traffic lost",
  traffic_disrupted: "Traffic disrupted",
  latency_penalty: "Latency penalty",
  congestion: "New congestion",
};

const LEVEL_COLOR = {
  Low: "#34d399",
  Moderate: "#eab308",
  High: "#f97316",
  Critical: "#ef4444",
};

export default function ThreatPanel({ result }) {
  if (!result) {
    return (
      <div className="rounded-xl border border-dashed border-line p-8 text-center text-sm text-slate-500">
        Run a simulation to see the threat score, affected regions and recovery actions.
      </div>
    );
  }

  const t = result.threat;
  const st = LEVEL_STYLE[t.level] || LEVEL_STYLE.Moderate;
  const score = Math.max(0, Math.min(100, Number(t.score) || 0));
  const color = LEVEL_COLOR[t.level] || LEVEL_COLOR.Moderate;
  const regions = [...(result.regions || [])].sort((a, b) => b.score - a.score);

  return (
    <div className="space-y-4">
      <section className={`rounded-xl border ${st.ring} bg-panel p-5`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-400">Scenario assessment</p>
            <h3 className="mt-1 text-base font-semibold text-white">{result.scenario?.name || "Simulation result"}</h3>
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-bold text-ink ${st.bg}`}>
            {(t.level || "Unknown").toUpperCase()} RISK
          </span>
        </div>

        <div className="mt-5 flex flex-col items-center gap-4 sm:flex-row sm:items-center">
          <div
            className="relative grid h-36 w-36 shrink-0 place-items-center rounded-full"
            style={{ background: `conic-gradient(${color} ${score * 3.6}deg, #1e293b 0deg)` }}
            role="img"
            aria-label={`Threat score ${score} out of 100`}
          >
            <div className="grid h-28 w-28 place-content-center rounded-full bg-panel text-center">
              <span className={`text-4xl font-extrabold tabular-nums ${st.text}`}>{Math.round(score)}</span>
              <span className="text-[10px] uppercase tracking-widest text-slate-500">of 100</span>
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-white">Infrastructure threat index</p>
            <p className="mt-1 text-xs leading-6 text-slate-400">{result.summary}</p>
            <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500">
              <span>Lower impact</span><span>Higher impact</span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink">
              <div className="h-full rounded-full" style={{ width: `${score}%`, backgroundColor: color }} />
            </div>
          </div>
        </div>

        <div className="mt-5 border-t border-line pt-4">
          <div className="mb-3 flex items-center justify-between">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">Threat factor breakdown</h4>
            <span className="text-[10px] text-slate-500">Normalized factor · score contribution</span>
          </div>
          <div className="space-y-3">
            {(t.breakdown || []).map((b) => {
              const value = Math.max(0, Math.min(1, Number(b.value) || 0));
              return (
                <div key={b.factor} className="text-xs">
                  <div className="mb-1 flex items-center justify-between gap-3">
                    <span className="text-slate-400">{LABELS[b.factor] || b.factor.replaceAll("_", " ")}</span>
                    <span className="shrink-0 tabular-nums text-slate-300">{Math.round(value * 100)}% <span className="text-slate-500">· +{b.contribution}</span></span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-ink">
                    <div className="h-full rounded-full bg-accent" style={{ width: `${value * 100}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h4 className="text-sm font-semibold text-white">Regional threat monitoring</h4>
          <span className="text-[10px] text-slate-500">Highest score first</span>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {regions.map((r) => {
            const regionalStyle = LEVEL_STYLE[r.level] || LEVEL_STYLE.Moderate;
            const regionalColor = LEVEL_COLOR[r.level] || LEVEL_COLOR.Moderate;
            return (
              <div key={r.region} className={`rounded-lg border ${r.score >= 20 ? regionalStyle.ring : "border-line"} bg-panel p-3`}>
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-medium text-slate-300">{r.region}</p>
                  <span className={`text-[10px] font-semibold ${regionalStyle.text}`}>{r.level}</span>
                </div>
                <div className="mt-2 flex items-end justify-between">
                  <p className={`text-2xl font-bold tabular-nums ${regionalStyle.text}`}>{Math.round(r.score)}</p>
                  {Number(r.users_impacted_millions) > 0 && (
                    <p className="text-[10px] text-slate-500">{r.users_impacted_millions}M users impacted</p>
                  )}
                </div>
                <div className="mt-2 h-1 overflow-hidden rounded-full bg-ink">
                  <div className="h-full rounded-full" style={{ width: `${Math.max(0, Math.min(100, r.score))}%`, backgroundColor: regionalColor }} />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
