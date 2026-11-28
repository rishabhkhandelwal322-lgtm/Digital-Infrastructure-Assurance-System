import { useEffect, useMemo, useState } from "react";
import { api, download, CATEGORY_LABEL } from "../api.js";

const CAT_COLOR = {
  cable_cut: "bg-sky-500/15 text-sky-300", natural_disaster: "bg-amber-500/15 text-amber-300",
  power_outage: "bg-yellow-500/15 text-yellow-300", cloud_outage: "bg-violet-500/15 text-violet-300",
  software_failure: "bg-fuchsia-500/15 text-fuchsia-300", routing_failure: "bg-pink-500/15 text-pink-300",
  sabotage_suspected: "bg-red-500/15 text-red-300",
};

const fmtDays = (d) => (d == null ? "not reported" : d < 1 ? `${Math.round(d * 24 * 10) / 10} h` : `${d} day${d === 1 ? "" : "s"}`);

export default function Incidents({ onReplay }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [openId, setOpenId] = useState(null);
  const [busy, setBusy] = useState("");

  useEffect(() => {
    api.incidents().then(setData).catch((e) => setError(`Cannot reach the DIA backend (${e.message}).`));
  }, []);

  const list = useMemo(() => (data?.incidents || []).filter((i) => filter === "all" || i.category === filter), [data, filter]);
  const cats = useMemo(() => [...new Set((data?.incidents || []).map((i) => i.category))], [data]);
  const maxDays = Math.max(1, ...(data?.incidents || []).map((i) => i.recovery_days || 0));

  const replay = async (id) => {
    setBusy(id); setError("");
    try { onReplay(await api.replay(id)); } catch (e) { setError(e.message); }
    setBusy("");
  };
  const report = async (id) => {
    try { download(`DIA-report-${id}.md`, await api.incidentReport(id)); } catch (e) { setError(e.message); }
  };

  if (!data) return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      {error ? <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-6 text-sm text-red-300">{error}</div>
        : <p className="text-slate-400">Loading incidents…</p>}
    </div>);

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-bold text-white">Real-world incident library</h1>
      <p className="mt-2 max-w-3xl text-sm text-slate-400">
        {data.incidents.length} researched outages, 2006–2025. Each card summarises public reports, with links to them. <b className="text-slate-300">Replay</b> runs
        a comparable failure on DIA's illustrative network: it is an analogy, not a re-creation of the real numbers.
      </p>

      <div className="mt-5 flex flex-wrap gap-2">
        {["all", ...cats].map((c) => (
          <button key={c} onClick={() => setFilter(c)}
            className={`rounded-full border px-3 py-1 text-xs ${filter === c ? "border-accent bg-accent/15 text-accent" : "border-line text-slate-400 hover:text-white"}`}>
            {c === "all" ? "All" : CATEGORY_LABEL[c] || c}
          </button>
        ))}
      </div>
      {error && <div className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">{error}</div>}

      <ol className="relative mt-6 border-l border-line pl-6">
        {list.map((i) => {
          const open = openId === i.id;
          return (
            <li key={i.id} className="mb-5">
              <span className="absolute -left-[7px] mt-5 h-3.5 w-3.5 rounded-full border-2 border-ink bg-accent" />
              <div className="rounded-xl border border-line bg-panel p-4">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono text-slate-400">{i.date}</span>
                  <span className={`rounded-full px-2 py-0.5 ${CAT_COLOR[i.category] || "bg-slate-500/15 text-slate-300"}`}>{CATEGORY_LABEL[i.category] || i.category}</span>
                  <span className="text-slate-500">{i.location.name}</span>
                </div>
                <h3 className="mt-1.5 text-lg font-semibold text-white">{i.title}</h3>
                <p className="mt-1 text-sm text-slate-300">{i.summary}</p>

                <div className="mt-3 flex items-center gap-3 text-xs text-slate-400">
                  <span className="w-28 shrink-0">Time to restore</span>
                  <div className="h-1.5 flex-1 rounded-full bg-ink">
                    <div className="h-full rounded-full bg-amber-400" style={{ width: `${i.recovery_days ? Math.max(2, Math.sqrt(i.recovery_days / maxDays) * 100) : 0}%` }} />
                  </div>
                  <span className="w-24 shrink-0 text-right text-slate-300">{fmtDays(i.recovery_days)}</span>
                </div>

                {open && (
                  <div className="mt-4 grid gap-4 text-sm md:grid-cols-2">
                    <div>
                      <h4 className="mb-1 text-xs font-semibold uppercase tracking-wider text-slate-400">Cause</h4>
                      <p className="text-slate-300">{i.cause}</p>
                      <h4 className="mb-1 mt-3 text-xs font-semibold uppercase tracking-wider text-slate-400">Impact</h4>
                      <ul className="list-disc space-y-1 pl-4 text-slate-300">{i.impact.map((x) => <li key={x}>{x}</li>)}</ul>
                      <h4 className="mb-1 mt-3 text-xs font-semibold uppercase tracking-wider text-slate-400">Recovery</h4>
                      <p className="text-slate-300">{i.recovery}</p>
                    </div>
                    <div>
                      <h4 className="mb-1 text-xs font-semibold uppercase tracking-wider text-slate-400">Lessons for resilience</h4>
                      <ul className="list-disc space-y-1 pl-4 text-slate-300">{i.lessons.map((x) => <li key={x}>{x}</li>)}</ul>
                      <h4 className="mb-1 mt-3 text-xs font-semibold uppercase tracking-wider text-slate-400">Sources</h4>
                      <ul className="space-y-1">
                        {i.sources.map((s) => (
                          <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer" className="text-accent hover:underline">{s.title} ↗</a></li>
                        ))}
                      </ul>
                      <h4 className="mb-1 mt-3 text-xs font-semibold uppercase tracking-wider text-slate-400">How DIA models it</h4>
                      <p className="text-slate-400">{i.replay ? i.replay.note : i.replay_note}</p>
                    </div>
                  </div>
                )}

                <div className="mt-4 flex flex-wrap gap-2">
                  <button onClick={() => setOpenId(open ? null : i.id)} className="rounded-md border border-line px-3 py-1.5 text-xs text-slate-300 hover:bg-ink">
                    {open ? "Hide details" : "Details & sources"}
                  </button>
                  {i.replay ? (
                    <>
                      <button disabled={busy === i.id} onClick={() => replay(i.id)}
                        className="rounded-md bg-red-500 px-3 py-1.5 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-50">
                        {busy === i.id ? "Simulating…" : "Replay on the map"}
                      </button>
                      <button onClick={() => report(i.id)} className="rounded-md border border-line px-3 py-1.5 text-xs text-slate-300 hover:bg-ink">Download report</button>
                    </>
                  ) : <span className="self-center text-xs text-slate-500">Logical outage, so there is no physical replay</span>}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </main>
  );
}
