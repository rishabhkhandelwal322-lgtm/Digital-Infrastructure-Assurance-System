import { useState } from "react";
import { api, download } from "../api.js";

// log-scale position: 0 h .. 180 days
const MAX_H = 180 * 24;
const pos = (h) => (Math.log10(1 + h) / Math.log10(1 + MAX_H)) * 100;
const TICKS = [[1, "1h"], [24, "1d"], [168, "1w"], [720, "1mo"], [2160, "3mo"]];
const COLORS = ["bg-sky-400", "bg-emerald-400", "bg-violet-400", "bg-amber-400"];

export default function RecoveryTimeline({ result, spec }) {
  const [busy, setBusy] = useState(false);
  const t = result.recovery_timeline;
  if (!t) return null;
  const slug = (result.scenario.id || "custom").replace(/[^a-z0-9-]/gi, "-");

  const exportMd = async () => {
    setBusy(true);
    try {
      const md = result.incident ? await api.incidentReport(result.incident.id) : await api.report(spec);
      download(`DIA-report-${slug}.md`, md);
    } catch (e) { alert(e.message); }
    setBusy(false);
  };

  return (
    <div className="rounded-xl border border-line bg-panel p-4">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold text-white">Recovery timeline</h3>
          <p className="text-xs text-slate-400">
            Full restoration est. <b className="text-amber-300">{t.full_restoration.label}</b> · {t.traffic_restored_by_rerouting_pct}% of disrupted traffic saved by re-routing
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={exportMd} disabled={busy} className="rounded-md border border-line px-3 py-1.5 text-xs text-slate-200 hover:bg-ink disabled:opacity-50">{busy ? "…" : "Report (.md)"}</button>
          <button onClick={() => download(`DIA-result-${slug}.json`, JSON.stringify(result, null, 2), "application/json")}
            className="rounded-md border border-line px-3 py-1.5 text-xs text-slate-200 hover:bg-ink">Data (.json)</button>
        </div>
      </div>

      <div className="relative mb-1 h-4 text-[10px] text-slate-500">
        {TICKS.map(([h, l]) => <span key={l} className="absolute -translate-x-1/2" style={{ left: `${pos(h)}%` }}>{l}</span>)}
      </div>
      <div className="space-y-2">
        {t.phases.map((p, i) => (
          <div key={p.phase}>
            <div className="relative h-3 rounded-full bg-ink">
              <div className={`absolute h-full rounded-full ${COLORS[i % COLORS.length]}`}
                style={{ left: `${pos(p.start_h)}%`, width: `${Math.max(1.5, pos(p.end_h) - pos(p.start_h))}%` }} />
            </div>
            <p className="mt-0.5 text-xs"><b className="text-slate-200">{p.phase}</b> <span className="text-slate-400">· {p.detail}</span></p>
          </div>
        ))}
      </div>

      {result.historical_analogs?.length > 0 && (
        <div className="mt-4 border-t border-line pt-3">
          <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">Comparable real incidents</h4>
          <ul className="space-y-1.5 text-xs">
            {result.historical_analogs.map((a) => (
              <li key={a.id}><b className="text-slate-200">{a.title}</b> <span className="text-slate-500">({a.date}, {a.match})</span>
                <p className="text-slate-400">{a.recovery}</p></li>
            ))}
          </ul>
        </div>
      )}
      <p className="mt-3 text-[11px] text-slate-500">{t.note}</p>
    </div>
  );
}
