import { useEffect, useState } from "react";
import { api, LEVEL_STYLE } from "../api.js";

const Card = ({ title, sub, children, right }) => (
  <section className="rounded-xl border border-line bg-panel p-4">
    <div className="mb-3 flex items-start justify-between gap-3">
      <div><h3 className="font-semibold text-white">{title}</h3>{sub && <p className="text-xs text-slate-400">{sub}</p>}</div>
      {right}
    </div>
    {children}
  </section>
);

const levelBar = (score) => (score >= 75 ? "bg-red-500" : score >= 50 ? "bg-orange-500" : score >= 25 ? "bg-yellow-500" : "bg-emerald-500");

function MonteCarlo() {
  const [k, setK] = useState(2);
  const [trials, setTrials] = useState(200);
  const [kind, setKind] = useState("");
  const [mc, setMc] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const run = async () => {
    setBusy(true); setErr("");
    try { setMc(await api.monteCarlo({ trials, k, kind })); } catch (e) { setErr(e.message); }
    setBusy(false);
  };
  useEffect(() => { run(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const peak = Math.max(1, ...(mc?.histogram || []).map((h) => h.count));
  const sel = "rounded-md border border-line bg-ink px-2 py-1.5 text-sm";
  return (
    <Card title="Monte Carlo stress test" sub="Cut random links many times and see how bad it usually gets, and how bad it can get.">
      <div className="flex flex-wrap items-end gap-3 text-xs text-slate-400">
        <label className="flex flex-col gap-1">Links cut per trial
          <select className={sel} value={k} onChange={(e) => setK(+e.target.value)}>{[1, 2, 3, 4, 5, 6].map((v) => <option key={v}>{v}</option>)}</select>
        </label>
        <label className="flex flex-col gap-1">Trials
          <select className={sel} value={trials} onChange={(e) => setTrials(+e.target.value)}>{[100, 200, 500].map((v) => <option key={v}>{v}</option>)}</select>
        </label>
        <label className="flex flex-col gap-1">Link type
          <select className={sel} value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="">Any</option><option value="submarine">Submarine only</option><option value="terrestrial">Terrestrial only</option>
          </select>
        </label>
        <button onClick={run} disabled={busy} className="rounded-md bg-accent px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50">{busy ? "Running…" : "Run stress test"}</button>
      </div>
      {err && <p className="mt-3 text-sm text-red-300">{err}</p>}
      {mc && (
        <div className="mt-4 grid gap-4 md:grid-cols-5">
          <div className="md:col-span-3">
            <div className="flex h-40 items-stretch gap-1 border-b border-line">
              {mc.histogram.map((h, i) => (
                <div key={h.range} className="group relative flex h-full flex-1 flex-col items-center justify-end">
                  <span className="mb-1 text-[10px] text-slate-400 opacity-0 group-hover:opacity-100">{h.count}</span>
                  <div className={`w-full rounded-t ${levelBar(i * 10 + 5)}`} style={{ height: `${(h.count / peak) * 100}%`, minHeight: h.count ? 2 : 0 }} />
                </div>
              ))}
            </div>
            <div className="mt-1 flex gap-1 text-[10px] text-slate-500">{mc.histogram.map((h) => <span key={h.range} className="flex-1 text-center">{h.range.split("-")[0]}</span>)}</div>
            <p className="mt-1 text-center text-[11px] text-slate-500">Threat score (0–100) across {mc.trials} random trials</p>
          </div>
          <div className="space-y-2 text-sm md:col-span-2">
            {[["Mean score", mc.mean], ["90th percentile", mc.p90], ["Worst case", mc.max], ["Chance a node is isolated", `${Math.round(mc.prob_isolation * 100)}%`]].map(([l, v]) => (
              <div key={l} className="flex justify-between rounded-md bg-ink px-3 py-1.5"><span className="text-slate-400">{l}</span><b className="text-white">{v}</b></div>
            ))}
            <div className="flex overflow-hidden rounded-md text-[10px] font-semibold text-ink">
              {Object.entries(mc.level_share).filter(([, v]) => v > 0).map(([lvl, v]) => (
                <div key={lvl} className={`${LEVEL_STYLE[lvl].bg} px-1 py-1 text-center`} style={{ width: `${v * 100}%` }}>{lvl} {Math.round(v * 100)}%</div>
              ))}
            </div>
          </div>
          <div className="md:col-span-5">
            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">Links that appear most often in the worst 10% of trials</h4>
            <div className="flex flex-wrap gap-2">
              {mc.links_in_worst_10pct.map((l) => (
                <span key={l.id} className="rounded-full border border-orange-500/40 bg-orange-500/10 px-2.5 py-1 text-xs text-orange-200">{l.name} · {l.appearances}×</span>
              ))}
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}

function NodeRanking() {
  const [rows, setRows] = useState(null);
  useEffect(() => { api.nodeRanking().then(setRows).catch(() => setRows([])); }, []);
  return (
    <Card title="Hub criticality ranking" sub="The threat score if each hub alone went offline.">
      {!rows ? <p className="text-sm text-slate-500">Computing…</p> : (
        <div className="max-h-[420px] space-y-1.5 overflow-y-auto pr-1">
          {rows.map((r, i) => (
            <div key={r.id} className="grid grid-cols-[1.5rem_1fr_3rem] items-center gap-2 text-xs">
              <span className="text-slate-500">{i + 1}</span>
              <div>
                <div className="flex justify-between text-slate-300"><span>{r.name}</span><span className="text-slate-500">{r.region}{r.satellite_backup ? " · sat" : ""}</span></div>
                <div className="mt-0.5 h-1.5 rounded-full bg-ink"><div className={`h-full rounded-full ${levelBar(r.threat_score)}`} style={{ width: `${r.threat_score}%` }} /></div>
              </div>
              <b className={`text-right ${LEVEL_STYLE[r.level].text}`}>{r.threat_score}</b>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

function Baseline() {
  const [b, setB] = useState(null);
  useEffect(() => { api.baseline().then(setB).catch(() => {}); }, []);
  if (!b) return <Card title="Structural weak points"><p className="text-sm text-slate-500">Loading…</p></Card>;
  return (
    <Card title="Structural weak points" sub="Graph analysis of the healthy network.">
      <div className="grid grid-cols-3 gap-2 text-center">
        {[["Resilience", `${b.resilience_score}/100`], ["Avg degree", b.avg_node_degree], ["Single points of failure", b.articulation_points.length + b.bridges.length]].map(([l, v]) => (
          <div key={l} className="rounded-lg bg-ink p-2"><p className="text-lg font-bold text-white">{v}</p><p className="text-[11px] text-slate-400">{l}</p></div>
        ))}
      </div>
      <h4 className="mb-1 mt-4 text-xs font-semibold uppercase tracking-wider text-slate-400">Most central links (betweenness)</h4>
      <ul className="space-y-1 text-sm">{b.most_critical_links.map((l) => <li key={l.id} className="flex justify-between text-slate-300"><span>{l.name}</span><span className="text-slate-500">{l.centrality}</span></li>)}</ul>
      <h4 className="mb-1 mt-4 text-xs font-semibold uppercase tracking-wider text-slate-400">Worst single-link failures</h4>
      <ul className="space-y-1 text-sm">{b.worst_single_failures.map((l) => <li key={l.id} className="flex justify-between text-slate-300"><span>{l.name}</span><span className="text-slate-500">{l.threat_score}</span></li>)}</ul>
    </Card>
  );
}

function Compare() {
  const [rows, setRows] = useState(null);
  const [withIncidents, setWithIncidents] = useState(false);
  useEffect(() => {
    setRows(null);
    (async () => {
      const scen = (await api.scenarios()).map((s) => s.id);
      const inc = withIncidents ? (await api.incidents()).incidents.filter((i) => i.replay).map((i) => i.id) : [];
      setRows((await api.compare(scen, inc)).rows);
    })().catch(() => setRows([]));
  }, [withIncidents]);
  return (
    <Card title="Scenario comparison" sub="Every preset scored on the same scale."
      right={<label className="flex items-center gap-2 text-xs text-slate-400"><input type="checkbox" checked={withIncidents} onChange={(e) => setWithIncidents(e.target.checked)} />Include incident replays</label>}>
      {!rows ? <p className="text-sm text-slate-500">Scoring…</p> : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead className="text-slate-400"><tr className="border-b border-line">
              {["Scenario", "Threat", "Users hit", "Capacity lost", "Isolated", "Flows re-routed / lost", "Restoration"].map((h) => <th key={h} className="py-2 pr-3 font-medium">{h}</th>)}
            </tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-line/60 text-slate-300">
                  <td className="py-2 pr-3 text-slate-100">{r.name}</td>
                  <td className="py-2 pr-3"><div className="flex items-center gap-2"><div className="h-1.5 w-16 rounded-full bg-ink"><div className={`h-full rounded-full ${levelBar(r.score)}`} style={{ width: `${r.score}%` }} /></div><b className={LEVEL_STYLE[r.level].text}>{r.score}</b></div></td>
                  <td className="py-2 pr-3">{r.users_impacted_millions}M</td>
                  <td className="py-2 pr-3">{r.lost_capacity_tbps} Tbps</td>
                  <td className="py-2 pr-3">{r.isolated_nodes}</td>
                  <td className="py-2 pr-3">{r.flows_rerouted} / {r.flows_lost}</td>
                  <td className="py-2 pr-3">{r.restoration}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

export default function Lab() {
  return (
    <main className="mx-auto max-w-7xl space-y-5 px-4 py-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Resilience lab</h1>
        <p className="mt-1 text-sm text-slate-400">Find weak points before anything breaks: structural analysis, hub ranking, random stress tests and scenario comparison.</p>
      </div>
      <MonteCarlo />
      <div className="grid gap-5 lg:grid-cols-2"><NodeRanking /><Baseline /></div>
      <Compare />
    </main>
  );
}
